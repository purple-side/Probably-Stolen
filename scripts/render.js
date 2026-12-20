import { iconHTML } from "./icons.js";
import { SUPPORTED_PLANNER_IDS } from "./planner.js";

export function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function pickFlowCols(len, isWide = false) {
  if (len <= 2) return Math.max(1, len);
  if (len === 3 || len === 6) return 3;
  if (len === 5 || len === 10 || (isWide && len >= 5)) return 5;
  return 4;
}

function renderFlowGrid(steps, cols, cardId = "") {
  const subs = [];
  const items = steps
    .map((st, idx) => {
      const ic = iconHTML(st);
      const hasSub = Array.isArray(st.sub) && st.sub.length > 0;
      if (hasSub) {
        const subId = `sub-${esc(cardId)}-${idx}`;
        subs.push({ id: subId, title: st.t, steps: st.sub });
        return (
          `<button type="button" class="step step-group" data-action="toggle-sub" data-sub-id="${subId}" aria-expanded="false" aria-controls="${subId}">` +
          (ic ? `<div class="ic">${ic}</div>` : "") +
          `<div class="t">${esc(st.t)} <span class="sub-caret" aria-hidden="true">▾</span></div>` +
          (st.s ? `<div class="s">${esc(st.s)}</div>` : "") +
          `</button>`
        );
      }
      const inner = ic
        ? `<div class="step"><div class="ic">${ic}</div><div class="t">${esc(st.t)}</div>`
        : `<div class="step step-text"><div class="t">${esc(st.t)}</div>`;
      return inner + (st.s ? `<div class="s">${esc(st.s)}</div>` : "") + "</div>";
    })
    .join("");
  return { html: `<div class="flow" data-cols="${cols}">${items}</div>`, subs };
}

function flowHTML(flow, isWide = false, cardId = "") {
  const cols = pickFlowCols(flow.length, isWide);
  const { html, subs } = renderFlowGrid(flow, cols, cardId);
  if (!subs.length) return html;
  const subPanels = subs
    .map((sub) => {
      const subCols = pickFlowCols(sub.steps.length, isWide);
      const inner = renderFlowGrid(sub.steps, subCols, `${cardId}-sub`).html;
      return (
        `<div class="flow-sub" id="${sub.id}" hidden>` +
        `<div class="flow-sub-head">${esc(sub.title)}細部步驟（共 ${sub.steps.length} 步）</div>` +
        inner +
        `</div>`
      );
    })
    .join("");
  return `<div class="flow-wrap">${html}${subPanels}</div>`;
}

function tempHTML(t) {
  const scale = t.scale || 160;
  const pct = (v) => Math.max(0, Math.min(100, (v / scale) * 100));
  const danger =
    t.danger != null
      ? `<div class="dangerzone" style="left:${pct(t.danger)}%;right:0"></div>`
      : "";
  const rec =
    t.rec != null ? `<div class="rec" style="left:${pct(t.rec)}%"></div>` : "";
  return (
    `<div class="meter temp-meter"><label><span>溫度區間</span><b>${esc(t.label)}</b></label>` +
    `<div class="tempbar"><div class="zone" style="left:${pct(t.min)}%;width:${pct(t.max) - pct(t.min)}%"></div>${danger}${rec}</div>` +
    `<div class="tempcap"><span>0°C</span><span>${t.min}–${t.max}°C${t.rec != null ? `・建議 ${t.rec}°C` : ""}</span><span>${scale}°C</span></div></div>`
  );
}

function ratioHTML(r) {
  const bar = r.parts
    .map((p) => `<div style="flex:${p[1]};background:${p[2]}">${esc(p[0])}</div>`)
    .join("");
  return (
    `<div class="meter"><label><span>配比（有效成分）</span></label>` +
    `<div class="ratiobar">${bar}</div><div class="ratcap">${esc(r.note || "")}</div></div>`
  );
}

export function packTableHTML(rows) {
  return (
    '<div class="table-wrap"><table class="mini"><tr><th></th><th>拆出物品</th><th>每瓶</th><th>初始有效成分</th></tr>' +
    rows
      .map(
        (r) =>
          `<tr><td class="iccell">${iconHTML(r[0])}</td><td><b>${esc(r[1])}</b></td><td class="num">${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`
      )
      .join("") +
    "</table></div>"
  );
}

export function purifyTableHTML(rows) {
  return (
    '<div class="table-wrap"><table class="mini"><tr><th></th><th>雜質</th><th>處理法</th><th>備註</th></tr>' +
    rows
      .map(
        (r) =>
          `<tr><td class="iccell">${iconHTML(r[0])}</td><td><b>${esc(r[1])}</b></td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`
      )
      .join("") +
    "</table></div>"
  );
}

export function tierBarHTML(tiers) {
  return (
    '<div class="tierbar">' +
    tiers
      .map(
        (t) => `<div style="flex:${t[1]};background:${t[2]}">${t[0]}</div>`
      )
      .join("") +
    "</div>" +
    '<div class="tempcap"><span>垃圾/澱粉級</span><span>街頭標準</span><span>藥用級</span><span>實驗室級</span></div>'
  );
}

export function priceTableHTML(rows) {
  return (
    '<div class="table-wrap"><table class="mini"><tr><th></th><th>成品</th><th>成型量</th><th>實驗室 ≥99%</th><th>藥用 ≥90%</th><th>街頭 ≥60%</th></tr>' +
    rows
      .map(
        (r) =>
          `<tr><td class="iccell">${iconHTML(r[0])}</td><td><b>${esc(r[1])}</b></td><td class="num">${esc(r[2])}</td><td class="num"><b>${esc(r[3])}</b></td><td class="num">${esc(r[4])}</td><td class="num">${esc(r[5])}</td></tr>`
      )
      .join("") +
    "</table></div>"
  );
}

export function sourceTableHTML(rows) {
  return (
    '<div class="table-wrap"><table class="mini"><tr><th>#</th><th>來源</th><th>內容</th><th></th></tr>' +
    rows
      .map(
        (r) =>
          `<tr><td class="num">${esc(r[0])}</td><td><b>${esc(r[1])}</b></td><td>${esc(r[2])}</td><td><a href="${esc(r[3])}" target="_blank" rel="noopener">開啟</a></td></tr>`
      )
      .join("") +
    "</table></div>"
  );
}

function chaptersHTML(card, videoIds) {
  const vid = videoIds[card.id];
  if (!vid) return "";
  return (
    '<div class="chapters">' +
    card.chapters
      .map((ch) => {
        const m = Math.floor(ch[1] / 60);
        const s = ch[1] % 60;
        const ts = `${m < 10 ? "0" : ""}${m}:${s < 10 ? "0" : ""}${s}`;
        return `<a href="https://www.youtube.com/watch?v=${vid}&t=${ch[1]}s" target="_blank" rel="noopener"><span class="ts">${ts}</span>${esc(ch[0])}</a>`;
      })
      .join("") +
    "</div>"
  );
}

function cardActionsHTML(id, isPinned, compact = false) {
  const cls = compact ? "card-actions compact-actions" : "card-actions";
  return (
    `<div class="${cls}">` +
    `<button type="button" class="iconbtn pinbtn" data-action="pin" data-id="${esc(id)}" aria-pressed="${isPinned ? "true" : "false"}" title="${isPinned ? "取消收藏" : "收藏此卡"}" aria-label="${isPinned ? "取消收藏" : "收藏此卡"}">` +
    `<svg aria-hidden="true"><use href="#i-star"/></svg></button>` +
    `<button type="button" class="iconbtn linkbtn" data-action="copy-link" data-id="${esc(id)}" title="複製卡片連結" aria-label="複製卡片連結">` +
    `<svg aria-hidden="true"><use href="#i-link"/></svg></button>` +
    "</div>"
  );
}

function compactHTML(c, isPinned) {
  const fields = [];
  if (c.temp) {
    fields.push(`<span class="cfield temp">溫度 ${esc(c.temp.label)}</span>`);
  }
  if (c.ratio) {
    fields.push(
      `<span class="cfield">配比 ${esc(c.ratio.parts.map((p) => p[0]).join(" / "))}</span>`
    );
  }
  const price = (c.badges || []).find((b) => b[1] === "price");
  if (price) {
    fields.push(`<span class="cfield price">${esc(price[0])}</span>`);
  }
  if (fields.length < 2) {
    const stats = c.stats || [];
    const key = stats.find((s) => /[0-9]/.test(s[1])) || stats[0];
    if (key) {
      fields.push(`<span class="cfield">${esc(key[0])} ${esc(key[1])}</span>`);
    } else if (c.badges && c.badges.length) {
      fields.push(
        `<span class="cfield">${esc(c.badges.map((b) => b[0]).join("・"))}</span>`
      );
    } else if (c.flow && c.flow.length) {
      fields.push(
        `<span class="cfield">${esc(c.flow.map((s) => s.t).join(" → "))}</span>`
      );
    }
  }
  return (
    `<div class="compact-row" title="點擊展開或收合此卡詳情"><div class="cic">${iconHTML(c)}</div>` +
    `<span class="ctitle">${esc(c.title)}</span>` +
    `<span class="cfield ${c.origin === "模組" ? "origin-mod" : "origin-vanilla"}">${esc(c.origin)}</span>` +
    `<span class="cfield tagfield${c.cat === "製作方法" ? " cat-method" : ""}">${esc(c.cat)}</span>` +
    fields.join("") +
    `<span class="cexpand" aria-hidden="true">▾</span>` +
    cardActionsHTML(c.id, isPinned, true) +
    "</div>"
  );
}

function provHTML(c) {
  if (c.id === "sources") {
    return '<div class="prov"><b>出處：</b>本索引 14 個來源彙總，見下方總表逐項開啟原始資料。</div>';
  }
  if (!c.src || !c.src.length) return "";
  const label = c.src[0][0]
    .replace("巴哈化學家開局心得", "巴哈《化學家開局一些心得》")
    .replace("巴哈化學家手冊", "巴哈《化學家手冊》")
    .replace("巴哈羅非魚文", "巴哈羅非魚文")
    .replace("Steam Pen's Pipette", "Steam 工作坊 Pen's Pipette");
  const extra =
    c.src.length > 1 ? " 等，完整連結在卡片底部、彙總見來源總表" : "";
  return `<div class="prov"><b>出處：</b><a href="${esc(c.src[0][1])}" target="_blank" rel="noopener">${esc(label)} ↗</a>${extra}</div>`;
}

export function renderCard(c, tables, isPinned = false) {
  const classes = ["card"];
  if (c.wide) classes.push("wide");
  if (isPinned) classes.push("is-pinned");

  let h = `<article class="${classes.join(" ")}" id="card-${esc(c.id)}" data-id="${esc(c.id)}" data-origin="${esc(c.origin)}" data-cat="${esc(c.cat)}">`;
  h += compactHTML(c, isPinned);
  h +=
    `<div class="cardhead"><div class="bigicon">${iconHTML(c)}</div><div class="cardhead-main">` +
    `<div class="cat"><span class="tag ${c.origin === "模組" ? "origin-mod" : "origin-vanilla"}">${esc(c.origin)}</span>` +
    `<span class="tag${c.cat === "配方" ? " cat-recipe" : c.cat === "製作方法" ? " cat-method" : ""}">${esc(c.cat)}</span></div>` +
    `<h2>${esc(c.title)}</h2>`;
  if (c.badges) {
    h +=
      '<div class="badges">' +
      c.badges
        .map((b) => `<span class="badge ${esc(b[1] || "")}">${esc(b[0])}</span>`)
        .join("") +
      "</div>";
  }
  h += `</div>${cardActionsHTML(c.id, isPinned, false)}</div>`;
  h += provHTML(c);
  if (SUPPORTED_PLANNER_IDS.has(c.id)) {
    h += `<div class="card-cta"><button type="button" class="ctabtn" data-action="plan" data-id="${esc(c.id)}">配料・除雜試算（輸入原料與雜質 → 產生步驟）</button></div>`;
  } else if (c.id === "effective") {
    h += `<div class="card-cta"><button type="button" class="ctabtn" data-action="open-calc">開啟右下角濃度換算機</button></div>`;
  }
  if (c.flow) h += flowHTML(c.flow, Boolean(c.wide), c.id);
  if (c.temp) h += tempHTML(c.temp);
  if (c.ratio) h += ratioHTML(c.ratio);
  if (c.tierbar) h += tierBarHTML(tables.tiers);
  if (c.packtable) h += packTableHTML(tables.packRows);
  if (c.purifytable) h += purifyTableHTML(tables.purifyRows);
  if (c.pricetable) h += priceTableHTML(tables.priceRows);
  if (c.sourcetable) h += sourceTableHTML(tables.sourceRows);
  if (c.chapters) h += chaptersHTML(c, tables.videoIds);
  if (c.stats) {
    h +=
      '<div class="stats">' +
      c.stats
        .map((s) => {
          const gain = /售價|產率|收入|收益/.test(s[0]) ? " gain" : "";
          return `<div class="stat${gain}"><div class="k">${esc(s[0])}</div><div class="v">${esc(s[1])}</div></div>`;
        })
        .join("") +
      "</div>";
  }
  if (c.note) h += `<div class="note">${c.note}</div>`;
  if (c.warn) h += `<div class="warn">${esc(c.warn)}</div>`;
  if (c.details) {
    h += `<details><summary>展開詳情</summary><div class="body">${c.details}</div></details>`;
  }
  if (c.src) {
    h +=
      '<div class="srcrow">' +
      c.src
        .map(
          (s) =>
            `<a href="${esc(s[1])}" target="_blank" rel="noopener">${esc(s[0])} ↗</a>`
        )
        .join("") +
      "</div>";
  }
  h += "</article>";
  return h;
}
