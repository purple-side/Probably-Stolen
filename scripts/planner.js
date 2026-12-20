/**
 * Interactive Recipe & Impurity Step-by-Step Guide Generator.
 * Driven by ./data/recipes.json (single source of truth synced with ./data/cards.json).
 */

export const SUPPORTED_PLANNER_IDS = new Set([
  "dream-dust",
  "nightmare-dust",
  "caffeine",
  "fentanyl",
  "oxy",
  "cyanide",
  "contraceptive",
  "gunpowder",
]);

let activeRecipes = {};

export const IMPURITY_FIELDS = [
  { key: "plant", label: "植物質／碎屑／菇糊" },
  { key: "fat", label: "脂肪／油脂" },
  { key: "protein", label: "蛋白質" },
  { key: "starch", label: "澱粉／糖" },
  { key: "physical", label: "物理污染／礦物質／微塑料" },
  { key: "microbe", label: "微生物" },
  { key: "chem", label: "化學污染" },
  { key: "heavyMetal", label: "重金屬" },
  { key: "solvent", label: "水／多餘酒精（殘留溶劑）" },
];

const fmt = (v) => {
  if (!Number.isFinite(v) || Math.abs(v) < 1e-9) return "0";
  const a = Math.abs(v);
  if (a >= 10) return String(Math.round(v * 100) / 100);
  if (a >= 0.001) return String(Math.round(v * 1000) / 1000);
  return String(Math.round(v * 10000) / 10000);
};
const TIER_NAMES = {
  99: "實驗室級（≥99%）",
  90: "藥用級（≥90%）",
  80: "80% 檔（≥80%）",
  60: "街頭標準（≥60%）",
  45: "火藥壓制（≥45%）",
};
const clampPct = (v, fallback) => {
  const n = parseFloat(v);
  if (!(n > 0) || n > 100) return fallback;
  return n;
};
const posNum = (v) => {
  const n = parseFloat(v);
  return n > 0 ? n : 0;
};

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const CONFIDENCE_META = {
  tested: { label: "✓ 已實測", cls: "tested" },
  wiki: { label: "📘 Wiki 整理", cls: "wiki" },
  inferred: { label: "⚠ 推算值", cls: "inferred" },
  disputed: { label: "⚠ 爭議待測", cls: "disputed" },
};

/**
 * Pure reverse calculator: given desired finished pack count, compute required active raw material(s).
 */
export function computeRequiredInputs(recipeId, rawTargetPacks, recipesMap = activeRecipes) {
  const r = recipesMap[recipeId];
  if (!r) return { valid: false, reason: "unknown_recipe" };
  const packs = parseFloat(rawTargetPacks);
  if (!Number.isFinite(packs) || !(packs > 0)) {
    return { valid: false, reason: "invalid_packs" };
  }
  const targetProductVol = packs * r.packSize;
  const round3 = (v) => Math.round(v * 1000) / 1000;

  if (recipeId === "gunpowder") {
    const stoich = r.stoichiometry || { nitre: 15, charcoal: 3, sulfur: 2, output: 20 };
    const units = targetProductVol / stoich.output;
    return {
      valid: true,
      targetPacks: packs,
      targetProductVol,
      fields: {
        nitre: round3(units * stoich.nitre),
        charcoal: round3(units * stoich.charcoal),
        sulfur: round3(units * stoich.sulfur),
      },
    };
  }

  const yieldRatio = r.yieldRatio > 0 ? r.yieldRatio : 1;
  return {
    valid: true,
    targetPacks: packs,
    targetProductVol,
    fields: {
      main: round3(targetProductVol / yieldRatio),
    },
  };
}

/**
 * Pure calculation engine returning summary KPIs, warnings, and ordered steps.
 */
export function buildPlan(recipeId, fieldVals, imp, reagentConc, targetTier = 99, recipesMap = activeRecipes) {
  const r = recipesMap[recipeId];
  if (!r) {
    throw new Error(`Unknown recipeId: ${recipeId}`);
  }
  const acidConc = clampPct(reagentConc.acidConc, 95);
  const lipidConc = clampPct(reagentConc.lipidConc, 95);
  const effectiveTarget = recipeId === "gunpowder" ? (r.minPurity ?? 45) : (TIER_NAMES[targetTier] ? targetTier : 99);

  const steps = [];
  const warnings = [];
  if (r.confidence === "disputed") {
    warnings.push("⚠ 此配方含來源爭議數值，結果僅供參考，請留意遊戲內實測變化。");
  } else if (r.confidence === "inferred") {
    warnings.push("⚠ 此配方含推算數值，尚未經遊戲內完整實測確認。");
  }
  const skipped = [];
  let curVol = 0;
  let peakVol = 0;
  let curTempCap = "";
  const pushStep = (id, tag, cls, title, body, warn = "", meta = null) => {
    if (curVol > peakVol) peakVol = curVol;
    const volVal = meta && meta.vol != null ? meta.vol : curVol;
    const tempVal = meta && meta.temp != null ? meta.temp : curTempCap;
    steps.push({ id, tag, cls, title, body, warn, volAfter: volVal, tempCap: tempVal });
  };

  let productVol = 0;
  let containerMin = 0;
  const impSum =
    imp.plant + imp.fat + imp.protein + imp.starch + imp.physical +
    imp.microbe + imp.chem + imp.heavyMetal + imp.solvent;
  let solventToEvap = imp.solvent;
  let coarseVol = imp.plant;
  let coarseReasons = [];
  if (imp.plant > 0) coarseReasons.push(`原料植物質／碎屑 ${fmt(imp.plant)} ml`);
  let estReagentImpVol = 0;
  const reagentImpuritySources = [];
  const isBioExtract = recipeId === "dream-dust" || recipeId === "nightmare-dust" || recipeId === "caffeine";
  let evapTempNote = "控制溶劑蒸發溫度，避免破壞成品。";
  let skipReactionPurify = false;
  let rawRemainingAfterEvap = 0; // Leftover solid reagents (e.g. gunpowder)

  // ---------- Phase 1: Recipe-specific prep & reaction ----------
  if (recipeId === "dream-dust" || recipeId === "nightmare-dust") {
    const isNightmare = recipeId === "nightmare-dust";
    const paste = posNum(fieldVals.main);
    const alcConc = clampPct(fieldVals.alcConc, 70);
    const alcNeed = paste * (r.alcoholRatio ?? 5);
    const alcPour = alcNeed / (alcConc / 100);
    const alcWater = alcPour - alcNeed;
    const genPlant = paste * (r.plantByproductRatio ?? 0.5);
    productVol = paste * (r.yieldRatio ?? 0.5);
    containerMin = paste + alcPour + impSum;
    curVol = containerMin;
    curTempCap = r.tempLimits?.capReact || (isNightmare ? "≤50°C（菇糊／萃取液紅線）" : "≤50°C（菇糊紅線）");
    solventToEvap += alcPour; // alcohol (unconsumed) + attached water
    coarseReasons.push(`萃取生成植物質 ${fmt(genPlant)} ml`);
    coarseVol += genPlant;
    evapTempNote = r.tempLimits?.evapNote || (isNightmare
      ? "全程守 ≤45°C（菇糊與萃取液 >50°C 都會分解損失）"
      : "蒸發建議 45–55°C（萃取液 >60°C 分解）");

    pushStep(
      "prep",
      "配料",
      "prep",
      `準備原料並按 ${fmt(alcConc)}% 濃度倒入酒精`,
      `有效${isNightmare ? "夢魘" : "夢"}帽菇糊 <b>${fmt(paste)} ml</b> + 需要有效酒精 <b>${fmt(alcNeed)} ml</b>（菇糊 : 酒精 = 1:${r.alcoholRatio ?? 5}，酒精不消耗）。<br>實際倒入 <b>${fmt(alcPour)} ml</b> 的 ${fmt(alcConc)}% 酒精溶液（其中附帶水 <b>${fmt(alcWater)} ml</b> 一起進容器）。`,
      paste > 25 ? "提示：若容器不足，可採分批投料法——先裝 100 ml 有效酒精，每次加 25 ml 菇糊、轉化完再加下一批。" : ""
    );
    pushStep(
      "react",
      "反應",
      "react",
      "恆溫萃取至菇糊耗盡",
      `控溫 <b>40–50°C，建議 45°C</b>。每秒轉化當前菇糊 10%（至少 2 ml），預計產出萃取液 <b>${fmt(productVol)} ml</b> + 植物質 <b>${fmt(genPlant)} ml</b>。`,
      isNightmare
        ? "紅線：菇糊與萃取液 >50°C 都損失，比夢塵更怕熱，全程守 45°C。"
        : "紅線：菇糊 >50°C 分解、萃取液 >60°C 分解。萃取完成前不要先過濾，會把菇糊濾掉。"
    );
    if (!isNightmare) curTempCap = r.tempLimits?.capAfterReact || "≤60°C（萃取液紅線）";
  } else if (recipeId === "caffeine") {
    const paste = posNum(fieldVals.main);
    const alcConc = clampPct(fieldVals.alcConc, 70);
    const alcNeed = paste * (r.alcoholRatio ?? 0.75);
    const alcPour = alcNeed / (alcConc / 100);
    const alcWater = alcPour - alcNeed;
    const genPlant = paste * (r.plantByproductRatio ?? 0.25);
    productVol = paste * (r.yieldRatio ?? 0.75);
    containerMin = paste + alcPour + impSum;
    curVol = containerMin;
    curTempCap = r.tempLimits?.capReact || "≤78°C（避酒精揮發）";
    solventToEvap += alcPour;
    coarseReasons.push(`萃取生成植物質 ${fmt(genPlant)} ml`);
    coarseVol += genPlant;
    evapTempNote = r.tempLimits?.evapNote || "咖啡因不怕熱，可加熱 >100°C 快速蒸乾溶劑。";

    pushStep(
      "prep",
      "配料",
      "prep",
      `準備咖啡豆糊並倒入 ${fmt(alcConc)}% 酒精`,
      `有效咖啡豆糊 <b>${fmt(paste)} ml</b> + 需要有效酒精 <b>${fmt(alcNeed)} ml</b>（豆糊 : 酒精 = 1:${r.alcoholRatio ?? 0.75}）。<br>實際倒入 <b>${fmt(alcPour)} ml</b> 的 ${fmt(alcConc)}% 酒精溶液（附帶水 <b>${fmt(alcWater)} ml</b>）。`
    );
    pushStep(
      "react",
      "反應",
      "react",
      "55°C 萃取，豆糊耗盡即停熱",
      `控溫 <b>≥50°C，建議 55°C</b>（酒精 78.37°C 揮發），預計產出咖啡因 <b>${fmt(productVol)} ml</b> + 植物質 <b>${fmt(genPlant)} ml</b>。`,
      "注意：部分舊影片寫 80°C、5 倍酒精與 Wiki 不符，以 Wiki（1:0.75、55°C）為準。"
    );
    curTempCap = r.tempLimits?.capAfterReact || "耐高溫（>100°C 可快蒸）";
  } else if (recipeId === "fentanyl") {
    const prec = posNum(fieldVals.main);
    const stab = posNum(fieldVals.stabilizer);
    const redConc = clampPct(fieldVals.redConc, 95);
    const redNeed = prec * (r.reducerRatio ?? 0.75);
    const redPour = redNeed / (redConc / 100);
    const redOther = redPour - redNeed;
    const yieldRatio = r.yieldRatio ?? 0.1;
    const genDebris = prec * (r.debrisByproductRatio ?? 0.2);
    productVol = prec * yieldRatio;
    containerMin = prec + stab + redPour + impSum;
    curVol = prec + stab + impSum;
    curTempCap = "常溫（去穩定劑）";
    solventToEvap += redOther;
    evapTempNote = r.tempLimits?.evapNote || "避免 ≥130°C（會造成芬太每秒損失 2%）。";

    warnings.push("⚠ 芬太中毒紅線：純度 ≥75% 中毒、100% 致死；60%（街頭級）為不中毒最高收入檔。");

    if (stab > 0) {
      reagentImpuritySources.push(`酸／鹼（${fmt(acidConc)}%）`);
      const estAcidEff = stab * (r.stabilizerAcidRatio ?? 0.1);
      const estAcidPour = estAcidEff / (acidConc / 100);
      estReagentImpVol += estAcidPour - estAcidEff;
      curVol += estAcidPour;
      pushStep(
        "stabilizer",
        "除雜",
        "purify",
        "常溫去除穩定劑（酸／鹼少量分次）",
        `目前穩定劑 <b>${fmt(stab)} ml</b>。維持容器內酸或鹼有效量 <b>1–2 ml</b>（省試劑法：每秒去 1 ml 穩定劑只耗 0.1 ml，全程約需有效酸/鹼 <b>${fmt(estAcidEff)} ml</b> ≈ 倒入 <b>${fmt(estAcidPour)} ml</b> 的 ${fmt(acidConc)}% 溶液）。`
      );
      curVol = Math.max(0, curVol - stab);
      pushStep(
        "stabilizer-filter",
        "粗濾",
        "filter",
        "韌棉粗濾穩定劑轉化的碎屑",
        "穩定劑完全轉為碎屑後粗濾移除，再以等有效量鹼／酸中和任何殘留餘酸／餘鹼（中和不產生新雜質）。"
      );
    }

    curVol += redPour;
    curTempCap = r.tempLimits?.capReact || "<130°C（芬太紅線）";
    pushStep(
      "prep",
      "配料",
      "prep",
      `加入 ${fmt(redConc)}% 還原劑`,
      `有效前體（N-羥甲基鹼）<b>${fmt(prec)} ml</b> + 需要有效還原劑 <b>${fmt(redNeed)} ml</b>（1:${r.reducerRatio ?? 0.75}）。<br>實際倒入 <b>${fmt(redPour)} ml</b> 的 ${fmt(redConc)}% 還原劑（附帶雜液 <b>${fmt(redOther)} ml</b>）。`
    );
    curVol = Math.max(0, curVol - prec - redNeed + productVol + genDebris);
    pushStep(
      "react",
      "反應",
      "react",
      "110–<130°C 高溫合成芬太",
      `加熱至 <b>110–&lt;130°C</b> 反應完成（1 ml 前體 → ${yieldRatio} ml 芬太）。預計生成約 <b>${fmt(productVol)} ml</b> 芬太（反應後體積大幅縮小，少量重金屬就會顯著拉低純度）。`,
      "紅線：≥130°C 停止生成，且已有芬太每秒僅保留 98%。"
    );
    coarseVol += genDebris;
    coarseReasons.push(`反應後生成的碎屑（估算 ${fmt(genDebris)} ml）`);
    estReagentImpVol += redOther;
    reagentImpuritySources.push(`還原劑（${fmt(redConc)}%）`);
  } else if (recipeId === "oxy") {
    const ext = posNum(fieldVals.main);
    const redConc = clampPct(fieldVals.redConc, 95);
    const lipConc = clampPct(fieldVals.lipConc, 95);
    const redNeed = ext * (r.reducerRatio ?? 1);
    const redPour = redNeed / (redConc / 100);
    const lipNeed = ext * (r.lipidCatalystRatio ?? 0.25);
    const lipPour = lipNeed / (lipConc / 100);
    const genDebris = ext * (r.debrisByproductRatio ?? 0.4);
    productVol = ext * (r.yieldRatio ?? 0.6);
    containerMin = ext + redPour + lipPour + impSum;
    curVol = ext + impSum;
    curTempCap = r.tempLimits?.capPreReact || "≤60°C（萃取液紅線）";
    solventToEvap += lipPour + (redPour - redNeed);
    coarseReasons.push(`反應生成碎屑 ${fmt(genDebris)} ml`);
    coarseVol += genDebris;
    estReagentImpVol += (redPour - redNeed) + (lipPour - lipNeed);
    reagentImpuritySources.push(`還原劑（${fmt(redConc)}%）`, `脂合劑（${fmt(lipConc)}%）`);
    evapTempNote = r.tempLimits?.evapNote || "控溫 ≤55°C（超過 55°C 脂合劑揮發，蒸發時一併除去脂合劑與殘留溶劑）。";

    if (imp.solvent > 0) {
      curVol = Math.max(0, curVol - imp.solvent);
      pushStep(
        "pre-evap",
        "蒸發",
        "evap",
        "反應前先蒸乾水與酒精",
        `目前殘留溶劑 <b>${fmt(imp.solvent)} ml</b>。奧克莫吸反應要求酒精占比 ≤10%，請先蒸乾再加還原劑與脂合劑（避免 >60°C 破壞萃取液）。`
      );
      solventToEvap = lipPour + (redPour - redNeed);
    }

    curVol += redPour + lipPour;
    curTempCap = r.tempLimits?.capReact || "≤55°C（脂合劑揮發紅線）";
    pushStep(
      "prep",
      "配料",
      "prep",
      "加入還原劑與催化用脂合劑",
      `有效夢帽菇萃取液 <b>${fmt(ext)} ml</b>：<br>` +
      `・還原劑 <b>1:${r.reducerRatio ?? 1}</b> → 需有效量 <b>${fmt(redNeed)} ml</b>（實際倒入 <b>${fmt(redPour)} ml</b> 的 ${fmt(redConc)}% 溶液）<br>` +
      `・脂合劑 <b>1/4 滿速催化</b> → 需有效量 <b>${fmt(lipNeed)} ml</b>（實際倒入 <b>${fmt(lipPour)} ml</b> 的 ${fmt(lipConc)}% 溶液，不消耗，多加只帶雜質）`,
      "重要：還原劑是最難清掉的殘留物，一開始寧可略少勿過量！"
    );
    curVol = Math.max(0, curVol - redNeed);
    pushStep(
      "react",
      "反應",
      "react",
      "45–55°C 反應合成奧克莫吸",
      `建議控溫 <b>50°C</b>（50–55°C 速度 10%/秒），預計產出奧克莫吸 <b>${fmt(productVol)} ml</b> + 碎屑 <b>${fmt(genDebris)} ml</b>。`,
      "紅線：>55°C 脂合劑會揮發；並注意奧克西莫注射器 ≠ 奧克莫吸。"
    );
  } else if (recipeId === "cyanide" || recipeId === "contraceptive") {
    const isCyanide = recipeId === "cyanide";
    const amt = posNum(fieldVals.main);
    productVol = amt * (r.yieldRatio ?? 1);
    containerMin = amt + impSum;
    curVol = containerMin;
    curTempCap = r.tempLimits?.capReact || "常溫～溫和蒸發";
    evapTempNote = r.tempLimits?.evapNote || "將水、酒精與脂合劑蒸至 ≤0.1 ml，避免微量溶劑稀釋純度。";

    pushStep(
      "prep",
      "配料",
      "prep",
      isCyanide ? "溶解現成山奈德片" : "溶解並合併多片避孕藥",
      `掃描確認有效成分 <b>${fmt(amt)} ml</b>（溶解不增減有效量，也不受攪拌機損耗影響）。`,
      isCyanide ? "" : "避孕藥單片僅 0.1 ml，微升取整與殘留溶劑對純度影響極大。"
    );
  } else if (recipeId === "gunpowder") {
    const stoich = r.stoichiometry || { nitre: 15, charcoal: 3, sulfur: 2, output: 20 };
    const n = posNum(fieldVals.nitre);
    const c = posNum(fieldVals.charcoal);
    const s = posNum(fieldVals.sulfur);
    const units = Math.min(n / stoich.nitre, c / stoich.charcoal, s / stoich.sulfur);
    productVol = units * stoich.output;
    const usedN = units * stoich.nitre;
    const usedC = units * stoich.charcoal;
    const usedS = units * stoich.sulfur;
    const remN = n - usedN;
    const remC = c - usedC;
    const remS = s - usedS;
    rawRemainingAfterEvap = remN + remC + remS;
    containerMin = n + c + s + impSum;
    curVol = containerMin;
    curTempCap = r.tempLimits?.capReact || "≤150°C（木炭紅線）";
    skipReactionPurify = false;
    evapTempNote = r.tempLimits?.evapNote || "乾燥混合物至溶劑 ≤0.1 ml（注意 >150°C 木炭燒損）。";

    let limitName = "比例剛好";
    if (n / stoich.nitre < c / stoich.charcoal || n / stoich.nitre < s / stoich.sulfur) limitName = "硝石不足（限制產量）";
    else if (c / stoich.charcoal < n / stoich.nitre || c / stoich.charcoal < s / stoich.sulfur) limitName = "木炭不足（限制產量）";
    else if (s / stoich.sulfur < n / stoich.nitre || s / stoich.sulfur < c / stoich.charcoal) limitName = "硫磺不足（限制產量）";

    pushStep(
      "prep",
      "配料",
      "prep",
      `依 ${stoich.nitre}:${stoich.charcoal}:${stoich.sulfur} 配比合成火藥（溫度不限）`,
      `硝石 <b>${fmt(n)} ml</b>・木炭 <b>${fmt(c)} ml</b>・硫磺 <b>${fmt(s)} ml</b> → <b>${limitName}</b>。<br>` +
      `消耗：硝石 ${fmt(usedN)} / 木炭 ${fmt(usedC)} / 硫磺 ${fmt(usedS)} → 生成火藥 <b>${fmt(productVol)} ml</b>。` +
      (rawRemainingAfterEvap > 0.01
        ? `<br>多餘原料留在混合物中拉低占比：硝石剩 <b>${fmt(remN)}</b>・木炭剩 <b>${fmt(remC)}</b>・硫磺剩 <b>${fmt(remS)} ml</b>。`
        : "")
    );
  }

  // ---------- Phase 2: Target-tier budget & minimal-necessary impurity removal ----------
  const impurityBudget =
    productVol > 0 ? productVol * ((100 - effectiveTarget) / effectiveTarget) : 0;
  const pctOfProd = (v) => (productVol > 0 ? (v / (productVol + v)) * 100 : 100);
  const unremovableStarch = !r.heatTolerant ? imp.starch : 0;
  const willEvapBase = solventToEvap > 0.1 || recipeId !== "gunpowder";
  const evapReserve = willEvapBase ? 0.1 : 0;
  let usedImp = unremovableStarch + rawRemainingAfterEvap + evapReserve;

  // Decide from highest-cost/hardest impurity first so we skip the most painful unnecessary steps
  let doHeavy = false;
  if (imp.heavyMetal > 0) {
    if (productVol > 0 && usedImp + imp.heavyMetal <= impurityBudget) {
      usedImp += imp.heavyMetal;
      skipped.push(
        `重金屬 ${fmt(imp.heavyMetal)} ml（佔成品約 ${fmt(pctOfProd(imp.heavyMetal))}%）— 在目標容錯內，免用羅非魚`
      );
    } else {
      doHeavy = true;
    }
  }

  let doChem = false;
  if (imp.chem > 0) {
    if (productVol > 0 && usedImp + imp.chem <= impurityBudget) {
      usedImp += imp.chem;
      skipped.push(
        `化學污染 ${fmt(imp.chem)} ml（佔成品約 ${fmt(pctOfProd(imp.chem))}%）— 在目標容錯內，免加淨水片／羅非魚`
      );
    } else {
      doChem = true;
    }
  }

  let doStarchChar = false;
  if (imp.starch > 0 && r.heatTolerant) {
    if (productVol > 0 && usedImp + imp.starch <= impurityBudget) {
      usedImp += imp.starch;
      skipped.push(
        `澱粉／糖 ${fmt(imp.starch)} ml（佔成品約 ${fmt(pctOfProd(imp.starch))}%）— 在目標容錯內，免高溫炭化`
      );
    } else {
      doStarchChar = true;
    }
  }

  let doFat = false;
  if (imp.fat > 0) {
    if (productVol > 0 && usedImp + imp.fat <= impurityBudget) {
      usedImp += imp.fat;
      skipped.push(
        `脂肪／油脂 ${fmt(imp.fat)} ml（佔成品約 ${fmt(pctOfProd(imp.fat))}%）— 在目標容錯內，免加脂合劑`
      );
    } else {
      doFat = true;
    }
  }

  let doProtein = false;
  if (imp.protein > 0) {
    if (productVol > 0 && usedImp + imp.protein <= impurityBudget) {
      usedImp += imp.protein;
      skipped.push(
        `蛋白質 ${fmt(imp.protein)} ml（佔成品約 ${fmt(pctOfProd(imp.protein))}%）— 在目標容錯內，免酸鹼沉澱與中和`
      );
    } else {
      doProtein = true;
    }
  }

  let doMicrobe = false;
  if (imp.microbe > 0) {
    if (productVol > 0 && usedImp + imp.microbe <= impurityBudget) {
      usedImp += imp.microbe;
      skipped.push(
        `微生物 ${fmt(imp.microbe)} ml（佔成品約 ${fmt(pctOfProd(imp.microbe))}%）— 在目標容錯內，免照紫外線`
      );
    } else {
      doMicrobe = true;
    }
  }

  if (doFat) {
    const lipNeed = imp.fat / 8;
    const lipPour = lipNeed / (lipidConc / 100);
    solventToEvap += lipPour;
    containerMin += lipPour;
    curVol += lipPour;
    coarseVol += imp.fat;
    estReagentImpVol += lipPour - lipNeed;
    reagentImpuritySources.push(`去脂肪脂合劑（${fmt(lipidConc)}%）`);
    coarseReasons.push(`脂肪沉澱碎屑 ${fmt(imp.fat)} ml`);
    pushStep(
      "imp-fat",
      "除雜",
      "purify",
      "去脂肪：加入脂合劑（8:1）",
      `脂肪 <b>${fmt(imp.fat)} ml</b> ÷ 8 = 需有效脂合劑 <b>${fmt(lipNeed)} ml</b>。<br>實際倒入 <b>${fmt(lipPour)} ml</b> 的 ${fmt(lipidConc)}% 脂合劑，反應後轉成碎屑，下一步粗濾移除。`,
      "脂合劑以 Wiki 8:1 為準；多加會殘留為溶劑，需在最後蒸發。"
    );
  }

  if (doProtein) {
    const acidNeed = imp.protein;
    const acidPour = acidNeed / (acidConc / 100);
    solventToEvap += acidPour - acidNeed;
    containerMin += acidPour;
    curVol += acidPour;
    coarseVol += imp.protein;
    estReagentImpVol += acidPour - acidNeed;
    reagentImpuritySources.push(`去蛋白／中和酸鹼（${fmt(acidConc)}%）`);
    coarseReasons.push(`蛋白質沉澱碎屑 ${fmt(imp.protein)} ml`);
    pushStep(
      "imp-protein",
      "除雜",
      "purify",
      "去蛋白質：酸或鹼 1:1 沉澱",
      `蛋白質 <b>${fmt(imp.protein)} ml</b> → 需有效酸或鹼 <b>${fmt(acidNeed)} ml</b>。<br>實際倒入 <b>${fmt(acidPour)} ml</b> 的 ${fmt(acidConc)}% 溶液（沉澱後轉碎屑）。`,
      imp.protein < 1
        ? "殘量 < 1 ml：建議先調「酒精 : 酸/鹼 = 9:1」稀釋液微調，避免倒過量。"
        : "提醒：酸或鹼若不小心倒過量，下一步直接用等有效量的另一種中和。"
    );
  }

  // Coarse filter decision
  if (coarseVol > 0 && !skipReactionPurify) {
    if (productVol > 0 && usedImp + coarseVol <= impurityBudget) {
      usedImp += coarseVol;
      skipped.push(
        `粗顆粒／植物質共 ${fmt(coarseVol)} ml — 在目標容錯內，可免韌棉粗濾`
      );
    } else {
      curVol = Math.max(0, curVol - coarseVol);
      pushStep(
        "coarse",
        "粗濾",
        "filter",
        "韌棉粗濾移除大顆粒雜質",
        coarseReasons.length
          ? `濾除：${coarseReasons.join("、")}。`
          : "以韌棉濾除植物質、碎屑、沉澱物。",
        "確認萃取／沉澱反應已完全結束再過濾，以免把尚未轉化的原料濾掉。"
      );
    }
  }

  if (doProtein) {
    pushStep(
      "neutralize",
      "除雜",
      "purify",
      "掃描並中和餘酸／餘鹼",
      "若掃描發現殘留餘酸或餘鹼，以<b>等有效量</b>的鹼／酸中和（中和不生成新雜質）。"
    );
  }

  if (imp.starch > 0) {
    if (r.heatTolerant) {
      if (doStarchChar) {
        curVol = Math.max(0, curVol - imp.starch * 0.5);
        pushStep(
          "imp-starch",
          "除雜",
          "purify",
          "乾燥後炭化去除澱粉／糖（≥130°C）",
          `澱粉／糖 <b>${fmt(imp.starch)} ml</b>（粒度 5，直接細濾會穿過濾材）。此成品耐高溫：先蒸乾溶劑至 ≤0.1 ml，再加熱 <b>130–150°C</b> 炭化成木炭（粒度 30），接著用細濾截留。`,
          "紅線：>150°C 木炭會燒損；建議守在 140°C。",
          { temp: "130–150°C（炭化上限 150°C）" }
        );
      }
    } else if (productVol > 0 && usedImp > impurityBudget) {
      warnings.push(
        `⚠ 澱粉／糖 ${fmt(imp.starch)} ml 無法移除：此成品怕高溫不能 ≥130°C 炭化，而澱粉粒度 5 會穿過濾材，已超過目標 ${effectiveTarget}% 的容錯上限（${fmt(impurityBudget)} ml）。`
      );
      pushStep(
        "imp-starch",
        "警告",
        "warn",
        `澱粉／糖 ${fmt(imp.starch)} ml（無法炭化除雜）`,
        "此成品耐熱低於 130°C，無法炭化轉木炭；濾材無法攔截澱粉（粒度 5）。若要達目標純度，需改挑較乾淨原料，或調降目標級別。"
      );
    } else {
      skipped.push(
        `澱粉／糖 ${fmt(imp.starch)} ml（佔成品約 ${fmt(pctOfProd(imp.starch))}%）— 雖無法移除，但仍在目標容錯內`
      );
    }
  }

  // Fine filter passes decision (0, 1, or 2 passes; each pass leaves ~0.16%)
  const charVol = doStarchChar ? imp.starch * 0.5 : 0;
  const fineVol = imp.physical + estReagentImpVol + charVol;
  let finePasses = 0;
  if (fineVol > 0) {
    const rem1 = fineVol * 0.0016;
    const rem2 = rem1 * 0.0016;
    if (productVol > 0 && usedImp + fineVol <= impurityBudget && !doStarchChar) {
      finePasses = 0;
      usedImp += fineVol;
      skipped.push(
        `細顆粒／試劑物理污染共約 ${fmt(fineVol)} ml — 不細濾仍達目標 ${effectiveTarget}%，免濾水器細濾`
      );
    } else if (productVol > 0 && usedImp + rem1 <= impurityBudget) {
      finePasses = 1;
      usedImp += rem1;
      skipped.push(
        `二次細濾 — 細濾 1 次後殘留僅約 ${fmt(rem1)} ml（${fmt(pctOfProd(rem1))}%），已足達標，免重複過濾`
      );
    } else {
      finePasses = 2;
      usedImp += rem2;
    }
  }

  if (finePasses > 0) {
    const fineTargets = [];
    if (imp.physical > 0) {
      fineTargets.push(`原料物理污染／礦物質／微塑料 <b>${fmt(imp.physical)} ml</b>`);
    }
    if (reagentImpuritySources.length) {
      fineTargets.push(
        `試劑自身帶入的物理污染（${reagentImpuritySources.join("、")}，估算 ≤${fmt(estReagentImpVol)} ml）`
      );
    }
    if (doStarchChar) {
      fineTargets.push(`炭化生成的木炭（約 ${fmt(charVol)} ml）`);
    }
    const remAfter = finePasses === 1 ? fineVol * 0.0016 : fineVol * 0.0016 * 0.0016;
    curVol = Math.max(0, curVol - (fineVol - remAfter));
    pushStep(
      "fine",
      "細濾",
      "filter",
      `濾水器細濾 ${finePasses} 次${finePasses === 1 ? "即可（免多餘過濾）" : "（高精度達標）"}`,
      `處理：${fineTargets.join("；")}。<br>細濾 <b>${finePasses} 次</b>後預估殘留僅 <b>${fmt(remAfter)} ml</b>（單次殘留約原量 0.16%）。`,
      finePasses === 1
        ? "按目標純度計算，細濾 1 次即已足夠，不必浪費濾材耐久再濾第 2 次。"
        : "因原料＋試劑細顆粒量高，1 次細濾殘留會超出目標容錯，建議連續細濾 2 次。"
    );
  }

  if (doMicrobe) {
    solventToEvap += imp.microbe;
    pushStep(
      "imp-microbe",
      "除雜",
      "purify",
      "去除微生物：紫外線燈或淨水片",
      `微生物 <b>${fmt(imp.microbe)} ml</b>（粒度 50，會穿過濾材）。使用<b>紫外線燈</b>會將其轉為等量水 <b>${fmt(imp.microbe)} ml</b>（已加計至後續蒸發量），或搭配淨水片處理。`,
      "務必在蒸發前照完紫外線，否則蒸乾後才照會重新產生水，必須二次蒸發。"
    );
  }

  if (doChem) {
    const needsWaterForCl = solventToEvap < 1;
    if (needsWaterForCl) {
      solventToEvap += 1;
      curVol += 1;
    }
    const clFloor = productVol > 0 ? Math.min(imp.chem, productVol * 0.007) : 0;
    const needsDeepForChem = productVol > 0 && usedImp + clFloor > impurityBudget;
    if (!needsDeepForChem) usedImp += clFloor;
    pushStep(
      "imp-chem",
      "除雜",
      "purify",
      "去除化學污染：淨水片（氯）",
      `化學污染 <b>${fmt(imp.chem)} ml</b>（粒度 2，濾材去不掉）。` +
      (needsWaterForCl ? `目前含水不足，請先加 <b>1 ml 純水</b>再丟淨水片。` : "確認容器內含 ≥1 ml 水後投入淨水片。") +
      `<br>氯只會處理超過總體積約 <b>0.7%</b> 的化學污染（殘留上限約 ${fmt(clFloor)} ml）。`,
      needsDeepForChem
        ? `氯處理後殘留的 ~0.7%（約 ${fmt(clFloor)} ml）仍超過目標容錯，需搭配陰溝羅非魚或稀釋分裝法。`
        : "氯處理後殘留的 ~0.7% 已在目標容錯內，不需額外羅非魚。"
    );
  }

  if (doHeavy) {
    const hmPct = pctOfProd(imp.heavyMetal);
    warnings.push(
      `⚠ 重金屬 ${fmt(imp.heavyMetal)} ml（佔成品約 ${fmt(hmPct)}%）超過目標 ${effectiveTarget}% 容錯上限（${fmt(impurityBudget)} ml）。濾材與氯都無法去除重金屬！`
    );
    curVol = Math.max(0, curVol - imp.heavyMetal);
    pushStep(
      "imp-heavy",
      "深度淨化",
      "deep",
      "重金屬清除：陰溝羅非魚淨化法",
      `濾材與氯都去不掉重金屬 <b>${fmt(imp.heavyMetal)} ml</b>（佔成品約 <b>${fmt(hmPct)}%</b>，已超出目標容錯上限 <b>${fmt(impurityBudget)} ml</b>）。<br>` +
      "做法：依魚體重補酒精到最低液體量（<b>只留 1–2 ml 水</b>，魚看重金屬在水成分的比例，不會被酒精毒死）→ 過夜淨化 → 細濾去礦物質 → 再蒸發溶劑。",
      "若無羅非魚且重金屬僅微量，可改試「1 ml 稀釋分裝法」（+20 ml 酒精稀釋後分裝挑乾淨份），或調降目標級別。"
    );
  }

  // ---------- Phase 3: Evaporation & Forming ----------
  if (solventToEvap > 0.1 || recipeId !== "gunpowder") {
    const uvPreEvapHint =
      isBioExtract && imp.microbe === 0
        ? "<br>※ 蒸發前請先掃描確認有無微生物；若有，務必先照<b>紫外線燈</b>再蒸發（轉等量水，蒸乾後才照須重複蒸發）。"
        : "";
    curVol = productVol + usedImp;
    pushStep(
      "evap",
      "蒸發",
      "evap",
      "蒸發器蒸乾溶劑至 ≤0.1 ml",
      `預估需蒸發的水／酒精／脂合劑總量約 <b>${fmt(solventToEvap)} ml</b>（剩餘溶劑目標 <b>≤0.1 ml</b>）。<br>${evapTempNote}${uvPreEvapHint}`,
      "裝上溶劑回收模組可大幅回收蒸出的酒精，省原料又省錢。"
    );
  }

  const packCount = productVol > 0 ? Math.floor(productVol / r.packSize + 1e-9) : 0;
  const leftover = productVol > 0 ? productVol - packCount * r.packSize : 0;

  const estPurity =
    productVol > 0 ? (productVol / (productVol + usedImp)) * 100 : 0;
  const meetsTarget = productVol > 0 && estPurity >= effectiveTarget - 1e-6;

  let purityLabel = `${fmt(estPurity)}%（${meetsTarget ? "已達標" : `未達 ${effectiveTarget}%`}）`;
  let estPrice = null;
  let estPriceLabel = "目標檔總價";
  if (recipeId === "gunpowder") {
    if (productVol > 0 && estPurity < 45) {
      purityLabel = `${fmt(estPurity)}%（低於 45% 不可成型！）`;
      warnings.push(`⚠ 目前火藥占比僅 ${fmt(estPurity)}%，成型機不收純度低於 45% 的火藥，請調整原料比例或清除多餘固體。`);
    } else {
      purityLabel = `約 ${fmt(estPurity)}%（可壓制）`;
    }
  } else {
    if (!meetsTarget && productVol > 0) {
      warnings.push(
        `⚠ 即使完成上述所有可執行除雜，預估純度約 ${fmt(estPurity)}% 仍低於目標 ${effectiveTarget}%（不可除雜質過高），請更換原料或調降目標級別。`
      );
    }
    if (recipeId === "fentanyl" && effectiveTarget >= 75) {
      warnings.push(
        `⚠ 你選擇了 ≥${effectiveTarget}% 目標：芬太純度 ≥75% 會中毒、100% 致死，建議切回「街頭標準（≥60%）」安全賺錢！`
      );
    }
    if (r.prices) {
      const achievedTier = estPurity >= 99 ? 99 : estPurity >= 90 ? 90 : estPurity >= 80 ? 80 : estPurity >= 60 ? 60 : 0;
      const pricingTier = Math.min(effectiveTarget, achievedTier);
      if (pricingTier >= 99) {
        estPrice = packCount * r.prices.lab;
        estPriceLabel = "估計總價（實驗室級）";
      } else if (pricingTier >= 90) {
        estPrice = packCount * r.prices.med;
        estPriceLabel = "估計總價（藥用級）";
      } else if (pricingTier >= 80) {
        estPrice = packCount * Math.round(r.prices.street * 1.4);
        estPriceLabel = "估計總價（80% 檔參考）";
      } else if (pricingTier >= 60) {
        estPrice = packCount * r.prices.street;
        estPriceLabel = recipeId === "fentanyl" ? "安全檔總價（60% 街頭級）" : "估計總價（街頭級）";
      }
    }
  }

  if (recipeId === "gunpowder") {
    pushStep(
      "form",
      "成型",
      "form",
      `壓制成型：每罐 ${r.packSize} ml`,
      `預估產出 <b>${packCount} 罐</b>` +
      (leftover > 0.01 ? `（餘料 <b>${fmt(leftover)} ml</b>）` : "") +
      `；純度占比約 <b>${fmt(estPurity)}%</b>（成型機最低門檻 45%）。`,
      "",
      { vol: productVol + usedImp, temp: "常溫壓制" }
    );
  } else {
    pushStep(
      "form",
      "成型",
      "form",
      `成型：每${r.unit} ${r.packSize} ml`,
      `預估成品量 <b>${fmt(productVol)} ml</b> → 約 <b>${packCount} ${r.unit}</b>` +
      (leftover > 0.01 ? `（餘液 <b>${fmt(leftover)} ml</b>）` : "") +
      (r.prices
        ? `。<br>參考總價：實驗室級 <b>${packCount * r.prices.lab}</b> / 藥用級 <b>${packCount * r.prices.med}</b> / 街頭級 <b>${packCount * r.prices.street}</b>${recipeId === "fentanyl" ? "（芬太建議控 60% 街頭級避中毒）" : ""}。`
        : ""),
      "",
      { vol: productVol + usedImp, temp: "常溫成型" }
    );
  }

  containerMin = Math.max(containerMin, peakVol);

  const hasAnyImpurity = IMPURITY_FIELDS.some((f) => imp[f.key] > 0);
  if (hasAnyImpurity) {
    warnings.push("提醒：淨水器與水培蘆葦會連有效成分一起清掉，絕對不要拿來淨化藥液。");
  }

  return {
    recipe: r,
    productVol,
    packCount,
    leftover,
    containerMin,
    effectiveTarget,
    impurityBudget,
    estPurity,
    purityLabel,
    estPrice,
    estPriceLabel,
    warnings,
    skipped,
    steps,
  };
}

export function initPlanner(recipes = {}) {
  activeRecipes = recipes || {};
  const recipeIds = Object.keys(activeRecipes);
  const modal = document.getElementById("planner-modal");
  const closeBtn = document.getElementById("planner-close");
  const selectEl = document.getElementById("planner-recipe");
  const targetEl = document.getElementById("planner-target");
  const sampleBtn = document.getElementById("planner-sample");
  const resetBtn = document.getElementById("planner-reset");
  const recipeFieldsEl = document.getElementById("planner-recipe-fields");
  const impFieldsEl = document.getElementById("planner-imp-fields");
  const acidConcEl = document.getElementById("planner-acid-conc");
  const lipidConcEl = document.getElementById("planner-lipid-conc");
  const targetPacksEl = document.getElementById("planner-target-packs");
  const targetUnitEl = document.getElementById("planner-target-unit");
  const applyReverseBtn = document.getElementById("planner-apply-reverse");
  const metaEl = document.getElementById("planner-meta");
  const summaryEl = document.getElementById("planner-summary");
  const warnsEl = document.getElementById("planner-warnings");
  const skipsEl = document.getElementById("planner-skips");
  const stepsEl = document.getElementById("planner-steps");

  if (!modal || !selectEl || !recipeFieldsEl || !impFieldsEl || !stepsEl || !recipeIds.length) return null;

  // Populate recipe dropdown
  selectEl.innerHTML = Object.entries(activeRecipes)
    .map(([id, r]) => `<option value="${id}">${esc(r.name)}</option>`)
    .join("");

  // Populate static impurity inputs
  impFieldsEl.innerHTML = IMPURITY_FIELDS.map(
    (f) =>
      `<div class="pl-field"><label for="pl-imp-${f.key}">${esc(f.label)}（ml）</label>` +
      `<input id="pl-imp-${f.key}" data-imp="${f.key}" type="number" inputmode="decimal" min="0" step="any" value="0"></div>`
  ).join("");

  let currentId = activeRecipes["dream-dust"] ? "dream-dust" : recipeIds[0];
  let targetTier = 99;
  let lastTriggerEl = null;
  const checkedSteps = new Set();

  function syncTargetForRecipe(id) {
    const r = activeRecipes[id];
    if (targetUnitEl && r) {
      targetUnitEl.textContent = r.unit || "份";
    }
    if (targetPacksEl && r) {
      const defMain = r.fields && r.fields[0] ? r.fields[0].def : 0;
      let defPacks = 5;
      if (id === "gunpowder") {
        defPacks = 2;
      } else if (defMain > 0 && r.packSize > 0) {
        defPacks = Math.max(1, Math.floor((defMain * (r.yieldRatio ?? 1)) / r.packSize + 1e-9));
      }
      targetPacksEl.value = String(defPacks);
    }
    if (!targetEl) return;
    if (id === "gunpowder") {
      targetEl.disabled = true;
      targetEl.title = "火藥無純度售價階梯，固定採 ≥45% 壓制門檻";
    } else {
      targetEl.disabled = false;
      targetEl.title = "選擇目標純度級別，自動省去多餘過濾";
      targetTier = r && r.defaultTargetTier ? r.defaultTargetTier : 99;
      targetEl.value = String(targetTier);
    }
  }

  function renderRecipeFields(values = null) {
    const r = activeRecipes[currentId];
    recipeFieldsEl.innerHTML = r.fields
      .map((f) => {
        const val = values && values[f.key] != null ? values[f.key] : f.def;
        const minAttr = f.min != null ? `min="${f.min}"` : 'min="0"';
        const maxAttr = f.max != null ? `max="${f.max}"` : "";
        return (
          `<div class="pl-field"><label for="pl-rf-${f.key}">${esc(f.label)}</label>` +
          `<input id="pl-rf-${f.key}" data-rf="${f.key}" type="number" inputmode="decimal" ${minAttr} ${maxAttr} step="${f.step || "any"}" value="${val}"></div>`
        );
      })
      .join("");
  }

  function readInputs() {
    const fieldVals = {};
    recipeFieldsEl.querySelectorAll("input[data-rf]").forEach((el) => {
      fieldVals[el.getAttribute("data-rf")] = el.value;
    });
    const imp = {};
    impFieldsEl.querySelectorAll("input[data-imp]").forEach((el) => {
      imp[el.getAttribute("data-imp")] = posNum(el.value);
    });
    const reagentConc = {
      acidConc: acidConcEl ? acidConcEl.value : 95,
      lipidConc: lipidConcEl ? lipidConcEl.value : 95,
    };
    return { fieldVals, imp, reagentConc };
  }

  function setImpurities(map = {}) {
    impFieldsEl.querySelectorAll("input[data-imp]").forEach((el) => {
      const k = el.getAttribute("data-imp");
      el.value = map[k] != null ? String(map[k]) : "0";
    });
  }

  function update() {
    const { fieldVals, imp, reagentConc } = readInputs();
    const res = buildPlan(currentId, fieldVals, imp, reagentConc, targetTier);

    if (metaEl) {
      const r = res.recipe;
      const cm = CONFIDENCE_META[r.confidence] || CONFIDENCE_META.wiki;
      const srcTxt = Array.isArray(r.sources) && r.sources.length ? r.sources.join("・") : "未標註來源";
      metaEl.hidden = false;
      metaEl.innerHTML =
        `<span class="pl-conf pl-conf-${cm.cls}">${esc(cm.label)}</span>` +
        `<span class="pl-source-list">來源：${esc(srcTxt)}</span>` +
        (r.notes ? `<span class="pl-source-note">備註：${esc(r.notes)}</span>` : "");
    }

    const kpis = [
      ["預估成品量", `${fmt(res.productVol)} ml`],
      [
        "預估產出",
        `${res.packCount} ${res.recipe.unit}` +
          (res.leftover > 0.01 ? ` (+${fmt(res.leftover)})` : ""),
      ],
      ["建議容器空間", `≥ ${fmt(res.containerMin)} ml`],
      [
        `目標 ≥${res.effectiveTarget}% 容錯`,
        `總雜質 ≤ ${fmt(res.impurityBudget)} ml`,
      ],
      ["預估達成純度", res.purityLabel],
    ];
    if (res.estPrice != null) {
      kpis.push([res.estPriceLabel || "估計總價", String(res.estPrice)]);
    }

    summaryEl.innerHTML = kpis
      .map(
        ([k, v]) =>
          `<div class="pl-kpi"><span class="k">${esc(k)}</span><span class="v num">${esc(v)}</span></div>`
      )
      .join("");

    if (res.warnings.length) {
      warnsEl.hidden = false;
      warnsEl.innerHTML = res.warnings.map((w) => `<div class="pl-warn">${esc(w)}</div>`).join("");
    } else {
      warnsEl.hidden = true;
      warnsEl.innerHTML = "";
    }

    if (skipsEl) {
      if (res.skipped.length) {
        skipsEl.hidden = false;
        skipsEl.innerHTML =
          `<div class="pl-skips-head">✓ 依目標 ≥${res.effectiveTarget}% 自動省去（免多餘過濾）</div>` +
          `<ul>${res.skipped.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>`;
      } else {
        skipsEl.hidden = true;
        skipsEl.innerHTML = "";
      }
    }

    stepsEl.innerHTML = res.steps
      .map((st, i) => {
        const key = `${currentId}:${st.id}`;
        const done = checkedSteps.has(key);
        return (
          `<li class="pl-step${done ? " is-done" : ""}">` +
          `<label class="pl-step-check">` +
          `<input type="checkbox" data-step-key="${esc(key)}"${done ? " checked" : ""}>` +
          `<span class="pl-step-body">` +
          `<span class="pl-step-head">` +
          `<span class="pl-num num">${i + 1}</span>` +
          `<span class="pl-tag pl-tag-${esc(st.cls)}">${esc(st.tag)}</span>` +
          `<b class="pl-step-title">${esc(st.title)}</b>` +
          `</span>` +
          `<span class="pl-step-meta">` +
          `<span class="pl-meta-chip num">容器約 ${fmt(st.volAfter)} ml</span>` +
          (st.tempCap ? `<span class="pl-meta-chip pl-meta-temp">🌡 ${esc(st.tempCap)}</span>` : "") +
          `</span>` +
          `<span class="pl-step-text">${st.body}</span>` +
          (st.warn ? `<span class="pl-step-warn">${esc(st.warn)}</span>` : "") +
          `</span>` +
          `</label></li>`
        );
      })
      .join("");
  }

  function open(recipeId) {
    lastTriggerEl = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (recipeId && activeRecipes[recipeId] && recipeId !== currentId) {
      currentId = recipeId;
      selectEl.value = currentId;
      checkedSteps.clear();
      syncTargetForRecipe(currentId);
      renderRecipeFields();
      setImpurities({});
    }
    modal.hidden = false;
    document.body.classList.add("modal-open");
    update();
    const firstInput = recipeFieldsEl.querySelector("input");
    if (firstInput) {
      firstInput.focus();
      firstInput.select();
    }
  }

  function close() {
    modal.hidden = true;
    document.body.classList.remove("modal-open");
    if (lastTriggerEl && lastTriggerEl.isConnected) {
      lastTriggerEl.focus();
    }
    lastTriggerEl = null;
  }

  selectEl.addEventListener("change", () => {
    currentId = selectEl.value;
    checkedSteps.clear();
    syncTargetForRecipe(currentId);
    renderRecipeFields();
    setImpurities({});
    update();
  });

  if (targetEl) {
    targetEl.addEventListener("change", () => {
      targetTier = parseInt(targetEl.value, 10) || 99;
      update();
    });
  }

  modal.addEventListener("focusin", (e) => {
    if (e.target.matches('input[type="number"]')) {
      e.target.select();
    }
  });

  modal.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || modal.hidden) return;
    const focusables = Array.from(
      modal.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])')
    ).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  });

  modal.addEventListener("input", (e) => {
    if (e.target.matches("input[data-rf], input[data-imp], #planner-acid-conc, #planner-lipid-conc")) {
      update();
    }
  });

  stepsEl.addEventListener("change", (e) => {
    if (!e.target.matches('input[type="checkbox"][data-step-key]')) return;
    const key = e.target.getAttribute("data-step-key");
    const li = e.target.closest(".pl-step");
    if (e.target.checked) {
      checkedSteps.add(key);
      if (li) li.classList.add("is-done");
    } else {
      checkedSteps.delete(key);
      if (li) li.classList.remove("is-done");
    }
  });

  function applyReverseCalc() {
    if (!targetPacksEl) return;
    const rev = computeRequiredInputs(currentId, targetPacksEl.value, activeRecipes);
    if (!rev.valid) return;
    for (const [k, v] of Object.entries(rev.fields)) {
      const input = recipeFieldsEl.querySelector(`input[data-rf="${k}"]`);
      if (input) input.value = String(v);
    }
    checkedSteps.clear();
    update();
  }

  if (applyReverseBtn) {
    applyReverseBtn.addEventListener("click", applyReverseCalc);
  }
  if (targetPacksEl) {
    targetPacksEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyReverseCalc();
      }
    });
  }

  if (sampleBtn) {
    sampleBtn.addEventListener("click", () => {
      const s = activeRecipes[currentId].sample;
      checkedSteps.clear();
      renderRecipeFields(s.fields);
      setImpurities(s.impurities);
      update();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      checkedSteps.clear();
      syncTargetForRecipe(currentId);
      renderRecipeFields();
      setImpurities({});
      if (acidConcEl) acidConcEl.value = "95";
      if (lipidConcEl) lipidConcEl.value = "95";
      update();
    });
  }

  if (closeBtn) closeBtn.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });

  syncTargetForRecipe(currentId);
  renderRecipeFields();
  update();

  return {
    open,
    close,
    isOpen: () => !modal.hidden,
  };
}
