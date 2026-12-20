import { renderCard } from "./render.js";
import { initCalculator } from "./calc.js";
import { initPlanner } from "./planner.js";

const CAT_RANK = { 配方: 0, 製作方法: 1, 販售: 2, "機器・工具": 3, 其他: 4 };
const ORIGINS = ["全部", "原版", "模組"];
const CATS = ["全部", "配方", "製作方法", "販售", "機器・工具", "其他"];

const STORAGE_THEME = "ps_chem_theme";
const STORAGE_PINS = "ps_chem_pins";

const THEME_LABELS = {
  auto: "主題：自動",
  light: "主題：淺色",
  dark: "主題：深色",
};
const THEME_ORDER = ["auto", "light", "dark"];

function loadPins() {
  try {
    const raw = localStorage.getItem(STORAGE_PINS);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function savePins(pins) {
  try {
    localStorage.setItem(STORAGE_PINS, JSON.stringify([...pins]));
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function loadTheme() {
  try {
    const val = localStorage.getItem(STORAGE_THEME);
    return THEME_ORDER.includes(val) ? val : "auto";
  } catch {
    return "auto";
  }
}

function applyTheme(theme) {
  const root = document.documentElement;
  if (theme === "auto") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", theme);
  }
  const btn = document.getElementById("themebtn");
  if (btn) {
    btn.setAttribute("data-theme-mode", theme);
    btn.setAttribute("title", THEME_LABELS[theme]);
    btn.setAttribute("aria-label", `${THEME_LABELS[theme]}（點擊切換）`);
    const labelEl = btn.querySelector(".theme-label");
    if (labelEl) labelEl.textContent = THEME_LABELS[theme].replace("主題：", "");
  }
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("show");
    toastTimer = setTimeout(() => {
      el.hidden = true;
    }, 220);
  }, 1800);
}

async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand("copy");
  } catch {
    ok = false;
  }
  ta.remove();
  return ok;
}

function stripTags(html) {
  return html ? String(html).replace(/<[^>]+>/g, " ") : "";
}

function haystack(c) {
  return (
    c.title +
    " " +
    c.origin +
    " " +
    c.cat +
    " " +
    (c.aliases || "") +
    " " +
    (c.badges || []).map((b) => b[0]).join(" ") +
    " " +
    (c.flow || [])
      .map((s) => {
        const subTxt = Array.isArray(s.sub)
          ? " " + s.sub.map((x) => `${x.t} ${x.s || ""}`).join(" ")
          : "";
        return `${s.t} ${s.s || ""}${subTxt}`;
      })
      .join(" ") +
    " " +
    (c.stats || []).map((s) => `${s[0]} ${s[1]}`).join(" ") +
    " " +
    (c.warn || "") +
    " " +
    stripTags(c.note) +
    " " +
    stripTags(c.details)
  ).toLowerCase();
}

function chipHTML(axis, val) {
  return `<button type="button" data-axis="${axis}" data-val="${val}" aria-pressed="false">${val}<span class="n"></span></button>`;
}

function initThemeSwitcher() {
  let theme = loadTheme();
  applyTheme(theme);
  const btn = document.getElementById("themebtn");
  if (!btn) return;
  btn.addEventListener("click", () => {
    const idx = THEME_ORDER.indexOf(theme);
    theme = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    try {
      localStorage.setItem(STORAGE_THEME, theme);
    } catch {
      // Ignore storage errors
    }
    applyTheme(theme);
    showToast(`已切換為「${THEME_LABELS[theme].replace("主題：", "")}」模式`);
  });
}

function registerSW() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // SW registration is progressive enhancement; ignore errors silently
    });
  }
}

async function init() {
  initThemeSwitcher();
  let planner = null;
  const calc = initCalculator({
    onOpenPlanner: () => {
      if (planner) planner.open();
    },
  });
  registerSW();

  const planBtn = document.getElementById("planbtn");
  if (planBtn) {
    planBtn.addEventListener("click", () => {
      if (planner) planner.open();
    });
  }

  const grid = document.getElementById("grid");
  const errorBox = document.getElementById("load-error");
  const qInput = document.getElementById("q");
  const countEl = document.getElementById("count");
  const emptyEl = document.getElementById("empty");
  const resetBtn = document.getElementById("resetbtn");
  const clearFiltersBtn = document.getElementById("clearfilters");
  const originEl = document.getElementById("chips-origin");
  const catEl = document.getElementById("chips-cat");
  const favBtn = document.getElementById("favbtn");
  const favCountEl = document.getElementById("fav-count");
  const modeBtn = document.getElementById("modebtn");

  let cards;
  let tables;
  let recipesData;
  try {
    const [cardsRes, tablesRes, recipesRes] = await Promise.all([
      fetch("./data/cards.json"),
      fetch("./data/tables.json"),
      fetch("./data/recipes.json"),
    ]);
    if (!cardsRes.ok || !tablesRes.ok || !recipesRes.ok) {
      throw new Error(`HTTP ${cardsRes.status} / ${tablesRes.status} / ${recipesRes.status}`);
    }
    [cards, tables, recipesData] = await Promise.all([
      cardsRes.json(),
      tablesRes.json(),
      recipesRes.json(),
    ]);
  } catch (err) {
    if (errorBox) {
      errorBox.hidden = false;
      errorBox.textContent = `資料載入失敗（${err.message}）。請確認網站是透過 HTTP 伺服器或 GitHub Pages 開啟，而非直接雙擊 HTML。`;
    }
    return;
  }

  planner = initPlanner(recipesData.recipes);

  cards.sort((a, b) => CAT_RANK[a.cat] - CAT_RANK[b.cat]);

  const pins = loadPins();
  const hays = cards.map(haystack);

  grid.innerHTML = cards.map((c) => renderCard(c, tables, pins.has(c.id))).join("");
  const cardEls = Array.from(grid.children);
  const cardIndexById = new Map(cards.map((c, i) => [c.id, i]));

  originEl.innerHTML = ORIGINS.map((v) => chipHTML("origin", v)).join("");
  catEl.innerHTML = CATS.map((v) => chipHTML("cat", v)).join("");

  // Read initial state from URLSearchParams
  const params = new URLSearchParams(location.search);
  let activeOrigin = ORIGINS.includes(params.get("origin")) ? params.get("origin") : "全部";
  let activeCat = CATS.includes(params.get("cat")) ? params.get("cat") : "全部";
  let favOnly = params.get("fav") === "1";
  let compactMode = params.get("mode") === "compact";
  if (params.get("q")) {
    qInput.value = params.get("q");
  }

  function applyCompactMode(on) {
    compactMode = on;
    grid.classList.toggle("compact", on);
    if (!on) {
      cardEls.forEach((el) => el.classList.remove("is-expanded"));
    }
    modeBtn.setAttribute("aria-pressed", on ? "true" : "false");
    modeBtn.textContent = on ? "圖文模式" : "精簡清單";
  }

  function updateFavButton() {
    if (!favBtn) return;
    favBtn.setAttribute("aria-pressed", favOnly ? "true" : "false");
    if (favCountEl) favCountEl.textContent = String(pins.size);
  }

  function syncURL() {
    const p = new URLSearchParams();
    const q = qInput.value.trim();
    if (q) p.set("q", q);
    if (activeOrigin !== "全部") p.set("origin", activeOrigin);
    if (activeCat !== "全部") p.set("cat", activeCat);
    if (favOnly) p.set("fav", "1");
    if (compactMode) p.set("mode", "compact");
    const qs = p.toString();
    const nextUrl = `${location.pathname}${qs ? `?${qs}` : ""}${location.hash}`;
    const currentUrl = `${location.pathname}${location.search}${location.hash}`;
    if (nextUrl !== currentUrl) {
      history.replaceState(null, "", nextUrl);
    }
  }

  function countFor(axis, val) {
    return cards.filter((c) => {
      if (favOnly && !pins.has(c.id)) return false;
      if (axis === "origin") {
        return (val === "全部" || c.origin === val) && (activeCat === "全部" || c.cat === activeCat);
      }
      return (val === "全部" || c.cat === val) && (activeOrigin === "全部" || c.origin === activeOrigin);
    }).length;
  }

  function refreshChips() {
    Array.from(originEl.children).forEach((b) => {
      const v = b.getAttribute("data-val");
      b.setAttribute("aria-pressed", v === activeOrigin ? "true" : "false");
      b.querySelector(".n").textContent = countFor("origin", v);
    });
    Array.from(catEl.children).forEach((b) => {
      const v = b.getAttribute("data-val");
      b.setAttribute("aria-pressed", v === activeCat ? "true" : "false");
      b.querySelector(".n").textContent = countFor("cat", v);
    });
  }

  function applyFilter(updateHistory = true) {
    const q = qInput.value.trim().toLowerCase();
    const terms = q ? q.split(/\s+/) : [];
    let shown = 0;

    cards.forEach((c, i) => {
      const okFav = !favOnly || pins.has(c.id);
      const okOrigin = activeOrigin === "全部" || c.origin === activeOrigin;
      const okCat = activeCat === "全部" || c.cat === activeCat;
      const okQ = terms.every((t) => hays[i].includes(t));
      const show = okFav && okOrigin && okCat && okQ;
      cardEls[i].style.display = show ? "" : "none";
      if (show) shown++;
    });

    countEl.textContent = `${shown} / ${cards.length} 張`;
    emptyEl.style.display = shown ? "none" : "block";
    if (clearFiltersBtn) {
      const hasActive = Boolean(q || favOnly || activeOrigin !== "全部" || activeCat !== "全部");
      clearFiltersBtn.hidden = !hasActive;
    }
    refreshChips();
    updateFavButton();
    if (updateHistory) syncURL();
  }

  function resetFilters(updateHistory = true) {
    activeOrigin = "全部";
    activeCat = "全部";
    favOnly = false;
    qInput.value = "";
    applyFilter(updateHistory);
  }

  function scrollToHashCard(hashStr) {
    if (!hashStr) return;
    const raw = decodeURIComponent(hashStr.replace(/^#/, ""));
    if (!raw) return;
    const id = raw.startsWith("card-") ? raw.slice(5) : raw;
    if (!cardIndexById.has(id)) return;
    const idx = cardIndexById.get(id);
    const el = cardEls[idx];
    if (el.style.display === "none") {
      resetFilters(true);
    }
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.classList.remove("is-target");
    void el.offsetWidth;
    el.classList.add("is-target");
    setTimeout(() => el.classList.remove("is-target"), 2200);
  }

  function onChipClick(e) {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.getAttribute("data-axis") === "origin") {
      activeOrigin = btn.getAttribute("data-val");
    } else {
      activeCat = btn.getAttribute("data-val");
    }
    applyFilter(true);
  }

  function updateCardPinDOM(id, isPinned) {
    const idx = cardIndexById.get(id);
    if (idx == null) return;
    const el = cardEls[idx];
    el.classList.toggle("is-pinned", isPinned);
    el.querySelectorAll('button[data-action="pin"]').forEach((btn) => {
      btn.setAttribute("aria-pressed", isPinned ? "true" : "false");
      btn.setAttribute("title", isPinned ? "取消收藏" : "收藏此卡");
      btn.setAttribute("aria-label", isPinned ? "取消收藏" : "收藏此卡");
    });
  }

  // Card action delegation (pin, copy link, planner, calculator, compact row expand)
  grid.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) {
      if (compactMode) {
        const row = e.target.closest(".compact-row");
        if (row && !e.target.closest("button, a")) {
          const card = row.closest(".card");
          if (card) card.classList.toggle("is-expanded");
        }
      }
      return;
    }
    const action = btn.getAttribute("data-action");
    const id = btn.getAttribute("data-id");

    if (action === "toggle-sub") {
      const subId = btn.getAttribute("data-sub-id");
      const panel = subId ? document.getElementById(subId) : null;
      if (panel) {
        const nextOpen = panel.hidden;
        panel.hidden = !nextOpen;
        btn.setAttribute("aria-expanded", nextOpen ? "true" : "false");
        btn.classList.toggle("is-open", nextOpen);
      }
      return;
    }
    if (action === "plan") {
      if (planner && id) planner.open(id);
      return;
    }
    if (action === "open-calc") {
      if (calc) calc.open();
      return;
    }
    if (!id) return;

    if (action === "pin") {
      const next = !pins.has(id);
      if (next) pins.add(id);
      else pins.delete(id);
      savePins(pins);
      updateCardPinDOM(id, next);
      applyFilter(true);
      showToast(next ? "已加入收藏" : "已取消收藏");
    } else if (action === "copy-link") {
      const url = `${location.origin}${location.pathname}#card-${encodeURIComponent(id)}`;
      const ok = await copyText(url);
      showToast(ok ? "已複製卡片連結" : "無法自動複製，請手動複製網址");
    }
  });

  originEl.addEventListener("click", onChipClick);
  catEl.addEventListener("click", onChipClick);
  qInput.addEventListener("input", () => applyFilter(true));
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      resetFilters(true);
      qInput.focus();
    });
  }
  if (clearFiltersBtn) {
    clearFiltersBtn.addEventListener("click", () => {
      resetFilters(true);
      qInput.focus();
    });
  }

  if (favBtn) {
    favBtn.addEventListener("click", () => {
      favOnly = !favOnly;
      applyFilter(true);
    });
  }

  modeBtn.addEventListener("click", () => {
    applyCompactMode(!compactMode);
    syncURL();
  });

  // Keyboard shortcuts: / focuses search, Escape closes planner -> calc -> clears search
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (planner && planner.isOpen()) {
        planner.close();
        return;
      }
      if (calc && calc.isOpen()) {
        calc.close();
        return;
      }
      if (document.activeElement === qInput && qInput.value) {
        qInput.value = "";
        applyFilter(true);
      }
      return;
    }

    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (document.activeElement?.isContentEditable) return;
      e.preventDefault();
      qInput.focus();
      qInput.select();
    }
  });

  window.addEventListener("hashchange", () => scrollToHashCard(location.hash));

  applyCompactMode(compactMode);
  applyFilter(false);

  if (location.hash) {
    requestAnimationFrame(() => scrollToHashCard(location.hash));
  }
}

init();
