/**
 * Pure concentration math helper (exported for automated testing).
 * mode: "forward" (need active -> pour solution) | "reverse" (pour solution -> active inside)
 */
export function computeConcentration(mode, rawQty, rawConc) {
  const qty = parseFloat(rawQty);
  const conc = parseFloat(rawConc);
  if (mode !== "forward" && mode !== "reverse") {
    return { valid: false, reason: "invalid_mode" };
  }
  if (!Number.isFinite(qty) || !(qty > 0)) {
    return { valid: false, reason: "invalid_qty" };
  }
  if (!Number.isFinite(conc) || !(conc > 0) || conc > 100) {
    return { valid: false, reason: "invalid_conc" };
  }
  if (mode === "forward") {
    const solution = qty / (conc / 100);
    return {
      valid: true,
      mode,
      active: qty,
      solution,
      other: solution - qty,
      activeUl: qty * 1000,
    };
  }
  const active = qty * (conc / 100);
  return {
    valid: true,
    mode,
    active,
    solution: qty,
    other: qty - active,
    activeUl: active * 1000,
  };
}

/**
 * Floating mini concentration calculator (forward: need -> pour, reverse: pour -> effective).
 */
export function initCalculator({ onOpenPlanner } = {}) {
  const cn = document.getElementById("calc-need");
  const cc = document.getElementById("calc-conc");
  const labelNeed = document.getElementById("calc-need-label");
  const out = document.getElementById("calc-out");
  const fab = document.getElementById("calc-fab");
  const panel = document.getElementById("calc-panel");
  const closeBtn = document.getElementById("calc-close");
  const presets = document.getElementById("calc-presets");
  const modeWrap = document.getElementById("calc-modes");
  const plannerBtn = document.getElementById("calc-open-planner");

  if (!cn || !cc || !out || !fab || !panel) return null;

  let mode = "forward"; // "forward" | "reverse"
  const fmt = (v) => String(Math.round(v * 100) / 100);
  const fmtInt = (v) => String(Math.round(v));

  function syncModeUI() {
    if (modeWrap) {
      modeWrap.querySelectorAll("button[data-mode]").forEach((btn) => {
        btn.setAttribute("aria-pressed", btn.getAttribute("data-mode") === mode ? "true" : "false");
      });
    }
    if (labelNeed) {
      labelNeed.textContent = mode === "forward" ? "需要有效成分（ml）" : "溶液總體積（ml）";
    }
  }

  function syncPresetState() {
    if (!presets) return;
    const val = parseFloat(cc.value);
    presets.querySelectorAll("button[data-conc]").forEach((btn) => {
      const target = parseFloat(btn.getAttribute("data-conc"));
      btn.setAttribute("aria-pressed", val === target ? "true" : "false");
    });
  }

  function runCalc() {
    syncPresetState();
    const res = computeConcentration(mode, cn.value, cc.value);
    if (!res.valid) {
      out.textContent =
        mode === "forward"
          ? "輸入需要有效成分量與濃度（1–100%）即可換算。"
          : "輸入溶液總體積與濃度（1–100%）即可反算。";
      return;
    }

    if (res.mode === "forward") {
      out.innerHTML =
        `實際倒入 <b class="num">${fmt(res.solution)} ml</b> 溶液<br>` +
        `有效成分 <b class="num">${fmt(res.active)} ml</b>（<span class="num">${fmtInt(res.activeUl)} μL</span>）` +
        `・附帶水／其他 <b class="num">${fmt(res.other)} ml</b><br>` +
        `<span class="calc-sub">容器空間至少預留 ${fmt(res.solution)} ml。</span>`;
    } else {
      out.innerHTML =
        `內含有效成分 <b class="num">${fmt(res.active)} ml</b>（<span class="num">${fmtInt(res.activeUl)} μL</span>）<br>` +
        `附帶水／其他 <b class="num">${fmt(res.other)} ml</b>（總量 <span class="num">${fmt(res.solution)} ml</span>）`;
    }
  }

  function setOpen(open) {
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      cn.focus();
      cn.select();
    }
  }

  if (modeWrap) {
    modeWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-mode]");
      if (!btn) return;
      const next = btn.getAttribute("data-mode");
      if (next === mode) return;
      mode = next;
      // Switch sensible default if untouched
      if (mode === "reverse" && parseFloat(cn.value) === 50) cn.value = "250";
      if (mode === "forward" && parseFloat(cn.value) === 250) cn.value = "50";
      syncModeUI();
      runCalc();
      cn.focus();
    });
  }

  cn.addEventListener("input", runCalc);
  cc.addEventListener("input", runCalc);
  cn.addEventListener("focus", () => cn.select());
  cc.addEventListener("focus", () => cc.select());
  syncModeUI();
  runCalc();

  if (presets) {
    presets.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-conc]");
      if (!btn) return;
      cc.value = btn.getAttribute("data-conc");
      runCalc();
      cn.focus();
    });
  }

  fab.addEventListener("click", () => setOpen(panel.hidden));
  document.addEventListener("click", (e) => {
    if (panel.hidden) return;
    if (panel.contains(e.target) || fab.contains(e.target)) return;
    if (e.target.closest('button[data-action="open-calc"]')) return;
    setOpen(false);
  });
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      setOpen(false);
      fab.focus();
    });
  }
  if (plannerBtn && typeof onOpenPlanner === "function") {
    plannerBtn.addEventListener("click", () => {
      setOpen(false);
      onOpenPlanner();
    });
  }

  return {
    open: () => setOpen(true),
    close: () => {
      setOpen(false);
      fab.focus();
    },
    isOpen: () => !panel.hidden,
  };
}
