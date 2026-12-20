#!/usr/bin/env python3
"""
Static data & code integrity checker for Probably Stolen Chemist Index.
Run from repo root: python scripts/check_data.py
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
ALLOWED_CONFIDENCE = {"tested", "wiki", "inferred", "disputed"}


def load_json(rel_path: str):
    p = ROOT / rel_path
    return json.loads(p.read_text(encoding="utf-8"))


def main() -> int:
    errors = []
    warnings = []

    cards = load_json("data/cards.json")
    tables = load_json("data/tables.json")
    recipes_doc = load_json("data/recipes.json")
    recipes = recipes_doc.get("recipes", {})

    planner_src = (ROOT / "scripts/planner.js").read_text(encoding="utf-8")
    icons_src = (ROOT / "scripts/icons.js").read_text(encoding="utf-8")
    sw_src = (ROOT / "sw.js").read_text(encoding="utf-8")

    # 1. Card ID uniqueness & basic structure
    card_ids = [c.get("id") for c in cards]
    if len(card_ids) != len(set(card_ids)):
        dups = sorted({x for x in card_ids if card_ids.count(x) > 1})
        errors.append(f"Duplicate card IDs in cards.json: {dups}")
    card_map = {c["id"]: c for c in cards}

    # 2. Check SUPPORTED_PLANNER_IDS matches recipes.json
    m = re.search(r"SUPPORTED_PLANNER_IDS\s*=\s*new Set\(\[(.*?)\]\)", planner_src, re.S)
    if not m:
        errors.append("Could not find SUPPORTED_PLANNER_IDS in scripts/planner.js")
    else:
        supported = set(re.findall(r'"([^"]+)"', m.group(1)))
        if supported != set(recipes.keys()):
            errors.append(
                f"SUPPORTED_PLANNER_IDS mismatch: planner={sorted(supported)} vs recipes={sorted(recipes.keys())}"
            )

    if re.search(r"\bRECIPES\b", planner_src):
        errors.append("Leftover hardcoded RECIPES reference in scripts/planner.js")

    # 3. Check recipes.json metadata, card links & tables.json priceRows sync
    for rid, r in recipes.items():
        if rid not in card_map:
            errors.append(f"Recipe '{rid}' missing from data/cards.json")
        conf = r.get("confidence")
        if conf not in ALLOWED_CONFIDENCE:
            errors.append(f"Recipe '{rid}' has invalid confidence: {conf!r}")
        if not r.get("sources"):
            errors.append(f"Recipe '{rid}' missing sources list")
        if not (r.get("packSize", 0) > 0):
            errors.append(f"Recipe '{rid}' must have packSize > 0")

    for row in tables.get("priceRows", []):
        rid, _name, pack_str, lab, med, street = row
        if rid not in recipes:
            errors.append(f"priceRow '{rid}' missing from data/recipes.json")
            continue
        r = recipes[rid]
        p = r.get("prices") or {}
        if (p.get("lab"), p.get("med"), p.get("street")) != (int(lab), int(med), int(street)):
            errors.append(
                f"Price mismatch for '{rid}': recipes={p} vs tables=({lab}, {med}, {street})"
            )
        pack_num = float(pack_str.split()[0])
        if abs(r["packSize"] - pack_num) > 1e-9:
            errors.append(
                f"PackSize mismatch for '{rid}': recipes={r['packSize']} vs tables={pack_num}"
            )

    # 4. Check icons referenced in cards.json exist in icons.js and assets/icons/
    m_icons = re.search(r"AVAILABLE_PNG_ICONS\s*=\s*new Set\(\[(.*?)\]\)", icons_src, re.S)
    if not m_icons:
        errors.append("Could not find AVAILABLE_PNG_ICONS in scripts/icons.js")
    else:
        registered_icons = set(re.findall(r'"([^"]+)"', m_icons.group(1)))
        ext_map = dict(re.findall(r'"([^"]+)"\s*:\s*"([^"]+)"', icons_src))
        for icon_id in registered_icons:
            ext = ext_map.get(icon_id, "png")
            if not (ROOT / "assets/icons" / f"{icon_id}.{ext}").exists():
                errors.append(f"Registered icon file missing: assets/icons/{icon_id}.{ext}")

        used_icons = set()
        for c in cards:
            if c.get("icon"):
                used_icons.add(c["icon"])
            for step in c.get("flow", []):
                if step.get("i"):
                    used_icons.add(step["i"])
                for sub in step.get("sub", []):
                    if sub.get("i"):
                        used_icons.add(sub["i"])
        missing_reg = sorted(used_icons - registered_icons)
        if missing_reg:
            warnings.append(f"Card icons not in AVAILABLE_PNG_ICONS: {missing_reg}")

    # 5. Check sw.js CORE_ASSETS exist on disk
    sw_assets = re.findall(r'"(\./[^"]+)"', sw_src)
    for asset in sw_assets:
        if asset == "./":
            continue
        if not (ROOT / asset[2:]).exists():
            errors.append(f"Service Worker CORE_ASSET missing: {asset}")

    # 6. Basic brace balance check on all JS files
    js_files = sorted((ROOT / "scripts").glob("*.js")) + [ROOT / "sw.js"]
    for js_file in js_files:
        txt = js_file.read_text(encoding="utf-8")
        if txt.count("{") != txt.count("}"):
            errors.append(f"Brace count mismatch in {js_file.relative_to(ROOT)}")

    if warnings:
        print("WARNINGS:")
        for w in warnings:
            print(f"  - {w}")

    if errors:
        print("FAILED:")
        for e in errors:
            print(f"  - {e}")
        return 1

    print(
        f"OK: {len(cards)} cards, {len(recipes)} recipes, "
        f"{len(tables.get('priceRows', []))} priceRows, {len(sw_assets)} SW assets verified."
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
