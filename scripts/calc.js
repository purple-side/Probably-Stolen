/**
 * Floating concentration calculator module (effective volume / concentration).
 */
export function initCalculator() {
  const cn = document.getElementById("calc-need");
  const cc = document.getElementById("calc-conc");
  const out = document.getElementById("calc-out");
  const fab = document.getElementById("calc-fab");
  const panel = document.getElementById("calc-panel");
  const closeBtn = document.getElementById("calc-close");
  const presets = document.getElementById("calc-presets");

  if (!cn || !cc || !out || !fab || !panel) return;

  const fmt = (v) => String(Math.round(v * 100) / 100);

  function syncPresetState() {
    if (!presets) return;
    const val = parseFloat(cc.value);
    presets.querySelectorAll("button[data-conc]").forEach((btn) => {
      const target = parseFloat(btn.getAttribute("data-conc"));
      btn.setAttribute("aria-pressed", val === target ? "true" : "false");
    });
  }

  function runCalc() {
    const need = parseFloat(cn.value);
    const conc = parseFloat(cc.value);
    syncPresetState();
    if (!(need > 0) || !(conc > 0) || conc > 100) {
      out.textContent = "輸入有效成分量與濃度（1–100%）即可換算。";
      return;
    }
    const sol = need / (conc / 100);
    const other = sol - need;
    out.innerHTML =
      `實際倒入 <b class="num">${fmt(sol)} ml</b> 溶液，` +
      `其中有效成分 <b class="num">${fmt(need)} ml</b>、` +
      `附帶其他成分（多為水）<b class="num">${fmt(other)} ml</b>。`;
  }

  function setOpen(open) {
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) cn.focus();
  }

  cn.addEventListener("input", runCalc);
  cc.addEventListener("input", runCalc);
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
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      setOpen(false);
      fab.focus();
    });
  }

  return {
    isOpen: () => !panel.hidden,
    close: () => {
      setOpen(false);
      fab.focus();
    },
  };
}
