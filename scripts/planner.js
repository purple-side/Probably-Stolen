/**
 * Interactive Recipe & Impurity Step-by-Step Guide Generator.
 * Rules match verified Bilibili Wiki data in ./data/cards.json.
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

const RECIPES = {
  "dream-dust": {
    name: "夢塵",
    unit: "瓶",
    packSize: 2,
    prices: { lab: 72, med: 57, street: 31 },
    heatTolerant: false,
    fields: [
      { key: "main", label: "夢帽菇糊有效量（ml）", def: 20, step: "any" },
      { key: "alcConc", label: "酒精濃度（%）", def: 70, min: 1, max: 100, step: "any" },
    ],
    sample: {
      fields: { main: 20, alcConc: 70 },
      impurities: { protein: 3, physical: 1, heavyMetal: 0.2, solvent: 0 },
    },
  },
  "nightmare-dust": {
    name: "夢魘塵",
    unit: "瓶",
    packSize: 4,
    prices: { lab: 169, med: 133, street: 72 },
    heatTolerant: false,
    fields: [
      { key: "main", label: "夢魘帽菇糊有效量（ml）", def: 20, step: "any" },
      { key: "alcConc", label: "酒精濃度（%）", def: 70, min: 1, max: 100, step: "any" },
    ],
    sample: {
      fields: { main: 20, alcConc: 70 },
      impurities: { plant: 2, protein: 2, physical: 0.5, solvent: 0 },
    },
  },
  caffeine: {
    name: "咖啡因藥片",
    unit: "片",
    packSize: 5,
    prices: { lab: 24, med: 18, street: 10 },
    heatTolerant: true,
    fields: [
      { key: "main", label: "咖啡豆糊有效量（ml）", def: 20, step: "any" },
      { key: "alcConc", label: "酒精濃度（%）", def: 70, min: 1, max: 100, step: "any" },
    ],
    sample: {
      fields: { main: 20, alcConc: 70 },
      impurities: { fat: 4, protein: 2, starch: 1, physical: 1, solvent: 0 },
    },
  },
  fentanyl: {
    name: "芬太片",
    unit: "片",
    packSize: 0.5,
    prices: { lab: 56, med: 44, street: 24 },
    heatTolerant: false,
    fields: [
      { key: "main", label: "N-羥甲基鹼有效量（ml）", def: 20, step: "any" },
      { key: "stabilizer", label: "穩定劑量（ml）", def: 20, step: "any" },
      { key: "redConc", label: "還原劑濃度（%）", def: 95, min: 1, max: 100, step: "any" },
    ],
    sample: {
      fields: { main: 20, stabilizer: 20, redConc: 95 },
      impurities: { chem: 1, physical: 0.5, heavyMetal: 0.1, solvent: 0 },
    },
  },
  oxy: {
    name: "奧克莫吸注射器",
    unit: "支",
    packSize: 4,
    prices: { lab: 118, med: 92, street: 50 },
    heatTolerant: false,
    fields: [
      { key: "main", label: "夢帽菇萃取液有效量（ml）", def: 20, step: "any" },
      { key: "redConc", label: "還原劑濃度（%）", def: 95, min: 1, max: 100, step: "any" },
      { key: "lipConc", label: "脂合劑濃度（%）", def: 95, min: 1, max: 100, step: "any" },
    ],
    sample: {
      fields: { main: 20, redConc: 95, lipConc: 95 },
      impurities: { physical: 0.5, chem: 0.5, solvent: 5 },
    },
  },
  cyanide: {
    name: "山奈德片（溶解重封）",
    unit: "片",
    packSize: 0.6,
    prices: { lab: 132, med: 104, street: 56 },
    heatTolerant: false,
    fields: [
      { key: "main", label: "掃描山奈德有效量（ml）", def: 3, step: "any" },
    ],
    sample: {
      fields: { main: 3 },
      impurities: { starch: 0.3, protein: 0.5, physical: 0.2, solvent: 2 },
    },
  },
  contraceptive: {
    name: "避孕藥（溶解重封）",
    unit: "片",
    packSize: 0.1,
    prices: { lab: 35, med: 28, street: 15 },
    heatTolerant: false,
    fields: [
      { key: "main", label: "掃描激素有效量（ml）", def: 1, step: "any" },
    ],
    sample: {
      fields: { main: 1 },
      impurities: { starch: 0.1, protein: 0.2, physical: 0.1, solvent: 1 },
    },
  },
  gunpowder: {
    name: "火藥",
    unit: "罐",
    packSize: 50,
    prices: null,
    heatTolerant: true,
    fields: [
      { key: "nitre", label: "硝石有效量（ml）", def: 75, step: "any" },
      { key: "charcoal", label: "木炭有效量（ml）", def: 15, step: "any" },
      { key: "sulfur", label: "硫磺有效量（ml）", def: 10, step: "any" },
    ],
    sample: {
      fields: { nitre: 75, charcoal: 15, sulfur: 10 },
      impurities: { starch: 5, physical: 2, solvent: 1 },
    },
  },
};

const IMPURITY_FIELDS = [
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

const fmt = (v) => String(Math.round(v * 100) / 100);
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

/**
 * Pure calculation engine returning summary KPIs, warnings, and ordered steps.
 */
function buildPlan(recipeId, fieldVals, imp, reagentConc) {
  const r = RECIPES[recipeId];
  const acidConc = clampPct(reagentConc.acidConc, 95);
  const lipidConc = clampPct(reagentConc.lipidConc, 95);

  const steps = [];
  const warnings = [];
  const pushStep = (id, tag, cls, title, body, warn = "") => {
    steps.push({ id, tag, cls, title, body, warn });
  };

  let productVol = 0;
  let containerMin = 0;
  let solventToEvap = imp.solvent;
  let needsCoarseFilter = imp.plant > 0;
  let coarseReasons = [];
  if (imp.plant > 0) coarseReasons.push(`原料植物質／碎屑 ${fmt(imp.plant)} ml`);
  let needsFineFilter = imp.physical > 0;
  const reagentImpuritySources = [];
  const isBioExtract = recipeId === "dream-dust" || recipeId === "nightmare-dust" || recipeId === "caffeine";
  let evapTempNote = "控制溶劑蒸發溫度，避免破壞成品。";
  let skipReactionPurify = false;
  let extraHardImpurityVol = 0; // Unremovable impurity volume affecting max purity
  let rawRemainingAfterEvap = 0; // Leftover solid reagents (e.g. gunpowder)

  // ---------- Phase 1: Recipe-specific prep & reaction ----------
  if (recipeId === "dream-dust" || recipeId === "nightmare-dust") {
    const isNightmare = recipeId === "nightmare-dust";
    const paste = posNum(fieldVals.main);
    const alcConc = clampPct(fieldVals.alcConc, 70);
    const alcNeed = paste * 5;
    const alcPour = alcNeed / (alcConc / 100);
    const alcWater = alcPour - alcNeed;
    const genPlant = paste * 0.5;
    productVol = paste * 0.5;
    containerMin = paste + alcPour + imp.plant + imp.fat + imp.protein + imp.starch + imp.physical + imp.microbe + imp.chem + imp.heavyMetal + imp.solvent;
    solventToEvap += alcPour; // alcohol (unconsumed) + attached water
    coarseReasons.push(`萃取生成植物質 ${fmt(genPlant)} ml`);
    needsCoarseFilter = true;
    evapTempNote = isNightmare
      ? "全程守 ≤45°C（菇糊與萃取液 >50°C 都會分解損失）"
      : "蒸發建議 45–55°C（萃取液 >60°C 分解）";

    pushStep(
      "prep",
      "配料",
      "prep",
      `準備原料並按 ${fmt(alcConc)}% 濃度倒入酒精`,
      `有效${isNightmare ? "夢魘" : "夢"}帽菇糊 <b>${fmt(paste)} ml</b> + 需要有效酒精 <b>${fmt(alcNeed)} ml</b>（菇糊 : 酒精 = 1:5，酒精不消耗）。<br>實際倒入 <b>${fmt(alcPour)} ml</b> 的 ${fmt(alcConc)}% 酒精溶液（其中附帶水 <b>${fmt(alcWater)} ml</b> 一起進容器）。`,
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
  } else if (recipeId === "caffeine") {
    const paste = posNum(fieldVals.main);
    const alcConc = clampPct(fieldVals.alcConc, 70);
    const alcNeed = paste * 0.75;
    const alcPour = alcNeed / (alcConc / 100);
    const alcWater = alcPour - alcNeed;
    const genPlant = paste * 0.25;
    productVol = paste * 0.75;
    containerMin = paste + alcPour + imp.plant + imp.fat + imp.protein + imp.starch + imp.physical + imp.microbe + imp.chem + imp.heavyMetal + imp.solvent;
    solventToEvap += alcPour;
    coarseReasons.push(`萃取生成植物質 ${fmt(genPlant)} ml`);
    needsCoarseFilter = true;
    evapTempNote = "咖啡因不怕熱，可加熱 >100°C 快速蒸乾溶劑。";

    pushStep(
      "prep",
      "配料",
      "prep",
      `準備咖啡豆糊並倒入 ${fmt(alcConc)}% 酒精`,
      `有效咖啡豆糊 <b>${fmt(paste)} ml</b> + 需要有效酒精 <b>${fmt(alcNeed)} ml</b>（豆糊 : 酒精 = 1:0.75）。<br>實際倒入 <b>${fmt(alcPour)} ml</b> 的 ${fmt(alcConc)}% 酒精溶液（附帶水 <b>${fmt(alcWater)} ml</b>）。`
    );
    pushStep(
      "react",
      "反應",
      "react",
      "55°C 萃取，豆糊耗盡即停熱",
      `控溫 <b>≥50°C，建議 55°C</b>（酒精 78.37°C 揮發），預計產出咖啡因 <b>${fmt(productVol)} ml</b> + 植物質 <b>${fmt(genPlant)} ml</b>。`,
      "注意：部分舊影片寫 80°C、5 倍酒精與 Wiki 不符，以 Wiki（1:0.75、55°C）為準。"
    );
  } else if (recipeId === "fentanyl") {
    const prec = posNum(fieldVals.main);
    const stab = posNum(fieldVals.stabilizer);
    const redConc = clampPct(fieldVals.redConc, 95);
    const redNeed = prec * 0.75;
    const redPour = redNeed / (redConc / 100);
    const redOther = redPour - redNeed;
    productVol = prec;
    containerMin = prec + stab + redPour + imp.plant + imp.fat + imp.protein + imp.starch + imp.physical + imp.microbe + imp.chem + imp.heavyMetal + imp.solvent;
    solventToEvap += redOther;
    evapTempNote = "避免 ≥130°C（會造成芬太每秒損失 2%）。";

    warnings.push("⚠ 芬太中毒紅線：純度 ≥75% 中毒、100% 致死；60%（街頭級）為不中毒最高收入檔。");

    if (stab > 0) {
      reagentImpuritySources.push(`酸／鹼（${fmt(acidConc)}%）`);
      const estAcidEff = stab * 0.1;
      const estAcidPour = estAcidEff / (acidConc / 100);
      pushStep(
        "stabilizer",
        "除雜",
        "purify",
        "常溫去除穩定劑（酸／鹼少量分次）",
        `目前穩定劑 <b>${fmt(stab)} ml</b>。維持容器內酸或鹼有效量 <b>1–2 ml</b>（省試劑法：每秒去 1 ml 穩定劑只耗 0.1 ml，全程約需有效酸/鹼 <b>${fmt(estAcidEff)} ml</b> ≈ 倒入 <b>${fmt(estAcidPour)} ml</b> 的 ${fmt(acidConc)}% 溶液）。`
      );
      pushStep(
        "stabilizer-filter",
        "粗濾",
        "filter",
        "韌棉粗濾穩定劑轉化的碎屑",
        "穩定劑完全轉為碎屑後粗濾移除，再以等有效量鹼／酸中和任何殘留余酸／余鹼（中和不產生新雜質）。"
      );
    }

    pushStep(
      "prep",
      "配料",
      "prep",
      `加入 ${fmt(redConc)}% 還原劑`,
      `有效前體（N-羥甲基鹼）<b>${fmt(prec)} ml</b> + 需要有效還原劑 <b>${fmt(redNeed)} ml</b>（1:0.75）。<br>實際倒入 <b>${fmt(redPour)} ml</b> 的 ${fmt(redConc)}% 還原劑（附帶雜液 <b>${fmt(redOther)} ml</b>）。`
    );
    pushStep(
      "react",
      "反應",
      "react",
      "110–<130°C 高溫合成芬太",
      `加熱至 <b>110–&lt;130°C</b> 反應完成。預計生成約 <b>${fmt(productVol)} ml</b> 芬太（反應後體積大幅縮小，請先清重金屬）。`,
      "紅線：≥130°C 停止生成，且已有芬太每秒僅保留 98%。"
    );
    needsCoarseFilter = true;
    coarseReasons.push("反應後生成的碎屑");
    needsFineFilter = true;
    reagentImpuritySources.push(`還原劑（${fmt(redConc)}%）`);
  } else if (recipeId === "oxy") {
    const ext = posNum(fieldVals.main);
    const redConc = clampPct(fieldVals.redConc, 95);
    const lipConc = clampPct(fieldVals.lipConc, 95);
    const redNeed = ext * 1;
    const redPour = redNeed / (redConc / 100);
    const lipNeed = ext * 0.25;
    const lipPour = lipNeed / (lipConc / 100);
    const genDebris = ext * 0.4;
    productVol = ext * 0.6;
    containerMin = ext + redPour + lipPour + imp.plant + imp.fat + imp.protein + imp.starch + imp.physical + imp.microbe + imp.chem + imp.heavyMetal + imp.solvent;
    solventToEvap += lipPour + (redPour - redNeed);
    coarseReasons.push(`反應生成碎屑 ${fmt(genDebris)} ml`);
    needsCoarseFilter = true;
    needsFineFilter = true;
    reagentImpuritySources.push(`還原劑（${fmt(redConc)}%）`, `脂合劑（${fmt(lipConc)}%）`);
    evapTempNote = "控溫 ≤55°C（超過 55°C 脂合劑揮發，蒸發時一併除去脂合劑與殘留溶劑）。";

    if (imp.solvent > 0) {
      pushStep(
        "pre-evap",
        "蒸發",
        "evap",
        "反應前先蒸乾水與酒精",
        `目前殘留溶劑 <b>${fmt(imp.solvent)} ml</b>。奧克莫吸反應要求酒精占比 ≤10%，請先蒸乾再加還原劑與脂合劑（避免 >60°C 破壞萃取液）。`
      );
      solventToEvap = lipPour + (redPour - redNeed);
    }

    pushStep(
      "prep",
      "配料",
      "prep",
      "加入還原劑與催化用脂合劑",
      `有效夢帽菇萃取液 <b>${fmt(ext)} ml</b>：<br>` +
      `・還原劑 <b>1:1</b> → 需有效量 <b>${fmt(redNeed)} ml</b>（實際倒入 <b>${fmt(redPour)} ml</b> 的 ${fmt(redConc)}% 溶液）<br>` +
      `・脂合劑 <b>1/4 滿速催化</b> → 需有效量 <b>${fmt(lipNeed)} ml</b>（實際倒入 <b>${fmt(lipPour)} ml</b> 的 ${fmt(lipConc)}% 溶液，不消耗，多加只帶雜質）`,
      "重要：還原劑是最難清掉的殘留物，一開始寧可略少勿過量！"
    );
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
    productVol = amt;
    containerMin = amt + imp.plant + imp.fat + imp.protein + imp.starch + imp.physical + imp.microbe + imp.chem + imp.heavyMetal + imp.solvent;
    evapTempNote = "將水、酒精與脂合劑蒸至 ≤0.1 ml，避免微量溶劑稀釋純度。";

    pushStep(
      "prep",
      "配料",
      "prep",
      isCyanide ? "溶解現成山奈德片" : "溶解並合併多片避孕藥",
      `掃描確認有效成分 <b>${fmt(amt)} ml</b>（溶解不增減有效量，也不受攪拌機損耗影響）。`,
      isCyanide ? "" : "避孕藥單片僅 0.1 ml，微升取整與殘留溶劑對純度影響極大。"
    );
  } else if (recipeId === "gunpowder") {
    const n = posNum(fieldVals.nitre);
    const c = posNum(fieldVals.charcoal);
    const s = posNum(fieldVals.sulfur);
    const units = Math.min(n / 15, c / 3, s / 2);
    productVol = units * 20;
    const usedN = units * 15;
    const usedC = units * 3;
    const usedS = units * 2;
    const remN = n - usedN;
    const remC = c - usedC;
    const remS = s - usedS;
    rawRemainingAfterEvap = remN + remC + remS;
    containerMin = n + c + s + imp.plant + imp.fat + imp.protein + imp.starch + imp.physical + imp.microbe + imp.chem + imp.heavyMetal + imp.solvent;
    skipReactionPurify = false;
    evapTempNote = "乾燥混合物至溶劑 ≤0.1 ml（注意 >150°C 木炭燒損）。";

    let limitName = "比例剛好";
    if (n / 15 < c / 3 || n / 15 < s / 2) limitName = "硝石不足（限制產量）";
    else if (c / 3 < n / 15 || c / 3 < s / 2) limitName = "木炭不足（限制產量）";
    else if (s / 2 < n / 15 || s / 2 < c / 3) limitName = "硫磺不足（限制產量）";

    pushStep(
      "prep",
      "配料",
      "prep",
      "依 15:3:2 配比合成火藥（溫度不限）",
      `硝石 <b>${fmt(n)} ml</b>・木炭 <b>${fmt(c)} ml</b>・硫磺 <b>${fmt(s)} ml</b> → <b>${limitName}</b>。<br>` +
      `消耗：硝石 ${fmt(usedN)} / 木炭 ${fmt(usedC)} / 硫磺 ${fmt(usedS)} → 生成火藥 <b>${fmt(productVol)} ml</b>。` +
      (rawRemainingAfterEvap > 0.01
        ? `<br>多餘原料留在混合物中拉低占比：硝石剩 <b>${fmt(remN)}</b>・木炭剩 <b>${fmt(remC)}</b>・硫磺剩 <b>${fmt(remS)} ml</b>。`
        : "")
    );
  }

  // ---------- Phase 2: Dynamic impurity removal ----------
  if (imp.fat > 0) {
    const lipNeed = imp.fat / 8;
    const lipPour = lipNeed / (lipidConc / 100);
    solventToEvap += lipPour;
    containerMin += lipPour;
    needsCoarseFilter = true;
    needsFineFilter = true;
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

  if (imp.protein > 0) {
    const acidNeed = imp.protein;
    const acidPour = acidNeed / (acidConc / 100);
    solventToEvap += (acidPour - acidNeed);
    containerMin += acidPour;
    needsCoarseFilter = true;
    needsFineFilter = true;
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

  if (needsCoarseFilter && !skipReactionPurify) {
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

  if (imp.protein > 0) {
    pushStep(
      "neutralize",
      "除雜",
      "purify",
      "掃描並中和余酸／余鹼",
      "若掃描發現殘留余酸或余鹼，以<b>等有效量</b>的鹼／酸中和（中和不生成新雜質）。"
    );
  }

  if (imp.starch > 0) {
    if (r.heatTolerant) {
      needsFineFilter = true;
      pushStep(
        "imp-starch",
        "除雜",
        "purify",
        "乾燥後炭化去除澱粉／糖（≥130°C）",
        `澱粉／糖 <b>${fmt(imp.starch)} ml</b>（粒度 5，直接細濾會穿過濾材）。此成品耐高溫：先蒸乾溶劑至 ≤0.1 ml，再加熱 <b>130–150°C</b> 炭化成木炭（粒度 30），接著用細濾截留。`,
        "紅線：>150°C 木炭會燒損；建議守在 140°C。"
      );
    } else {
      extraHardImpurityVol += imp.starch;
      warnings.push(
        `⚠ 澱粉／糖 ${fmt(imp.starch)} ml 難以移除：此成品怕高溫不能 ≥130°C 炭化，而澱粉粒度 5 會直接穿過濾材，會拉低最高純度上限。`
      );
      pushStep(
        "imp-starch",
        "警告",
        "warn",
        `澱粉／糖 ${fmt(imp.starch)} ml（無法炭化除雜）`,
        "此成品耐熱低於 130°C，無法炭化轉木炭；濾材無法攔截澱粉（粒度 5）。若純度不夠，只能改挑較乾淨原料，或接受較低純度檔位。"
      );
    }
  }

  if (needsFineFilter) {
    const fineTargets = [];
    if (imp.physical > 0) {
      fineTargets.push(`原料物理污染／礦物質／微塑料 <b>${fmt(imp.physical)} ml</b>`);
    }
    if (reagentImpuritySources.length) {
      fineTargets.push(`試劑自身帶入的物理污染（${reagentImpuritySources.join("、")}）`);
    }
    if (imp.starch > 0 && r.heatTolerant) {
      fineTargets.push("炭化生成的木炭");
    }
    pushStep(
      "fine",
      "細濾",
      "filter",
      "濾水器細濾移除細小顆粒（含試劑雜質）",
      `處理：${fineTargets.length ? fineTargets.join("；") : "反應殘留物理污染・礦物質・微塑料"}。`,
      "拆包酸／鹼／脂合劑／還原劑僅 92–98% 純度，加完所有試劑與中和後務必細濾；一次倒液約殘留原量 0.16%，衝擊 99% 建議再細濾一次。"
    );
  }

  if (imp.microbe > 0) {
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

  if (imp.chem > 0) {
    const needsWaterForCl = solventToEvap < 1;
    if (needsWaterForCl) solventToEvap += 1;
    pushStep(
      "imp-chem",
      "除雜",
      "purify",
      "去除化學污染：淨水片（氯）",
      `化學污染 <b>${fmt(imp.chem)} ml</b>（粒度 2，濾材去不掉）。` +
      (needsWaterForCl ? `目前含水不足，請先加 <b>1 ml 純水</b>再丟淨水片。` : "確認容器內含 ≥1 ml 水後投入淨水片。") +
      `<br>氯只會處理超過總體積約 <b>0.7%</b> 的化學污染（優先序：化學污染 → 微生物）。`,
      "若目標是 99–100% 純度，殘留的最後 0.7% 化學污染需靠陰溝羅非魚或稀釋分裝法清除。"
    );
  }

  if (imp.heavyMetal > 0) {
    const hmPct = productVol > 0 ? (imp.heavyMetal / (productVol + imp.heavyMetal)) * 100 : 100;
    extraHardImpurityVol += imp.heavyMetal;
    warnings.push(
      `⚠ 偵測到重金屬 ${fmt(imp.heavyMetal)} ml（若不清掉，成品重金屬占比約 ${fmt(hmPct)}%）。濾材與氯都無法去除重金屬！`
    );
    pushStep(
      "imp-heavy",
      "深度淨化",
      "deep",
      "重金屬清除：陰溝羅非魚淨化法",
      `濾材與氯都去不掉重金屬 <b>${fmt(imp.heavyMetal)} ml</b>（佔成品約 <b>${fmt(hmPct)}%</b>${hmPct > 1 ? "，已超過 99% 實驗室級門檻" : ""}）。<br>` +
      "做法：依魚體重補酒精到最低液體量（<b>只留 1–2 ml 水</b>，魚看重金屬在水成分的比例，不會被酒精毒死）→ 過夜淨化 → 細濾去礦物質 → 再蒸發溶劑。",
      "若無羅非魚且重金屬僅微量，可改試「1 ml 稀釋分裝法」（+20 ml 酒精稀釋後分裝挑乾淨份）。"
    );
  }

  // ---------- Phase 3: Evaporation & Forming ----------
  if (solventToEvap > 0.1 || recipeId !== "gunpowder") {
    const uvPreEvapHint =
      isBioExtract && imp.microbe === 0
        ? "<br>※ 蒸發前請先掃描確認有無微生物；若有，務必先照<b>紫外線燈</b>再蒸發（轉等量水，蒸乾後才照須重複蒸發）。"
        : "";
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

  let maxPurityNoDeep = 100;
  const totalSolid = productVol + extraHardImpurityVol + rawRemainingAfterEvap;
  if (totalSolid > 0) {
    maxPurityNoDeep = (productVol / totalSolid) * 100;
  }

  const onlyHeavyMetalLimit =
    imp.heavyMetal > 0 &&
    extraHardImpurityVol === imp.heavyMetal &&
    rawRemainingAfterEvap === 0;
  const afterDeepNote = onlyHeavyMetalLimit ? "（羅非魚後可 ≥99%）" : "（未清難除雜質）";

  let purityLabel = "≥99% 實驗室級";
  let estPrice = r.prices ? packCount * r.prices.lab : null;
  let estPriceLabel = "估計總價";
  if (recipeId === "gunpowder") {
    if (totalSolid > 0 && maxPurityNoDeep < 45) {
      purityLabel = `${fmt(maxPurityNoDeep)}%（低於 45% 不可成型！）`;
      warnings.push(`⚠ 目前火藥占比僅 ${fmt(maxPurityNoDeep)}%，成型機不收純度低於 45% 的火藥，請調整原料比例或清除多餘固體。`);
    } else {
      purityLabel = `占比 ${fmt(maxPurityNoDeep)}%（可壓制）`;
    }
  } else if (recipeId === "fentanyl") {
    if (maxPurityNoDeep >= 75) {
      purityLabel = `建議控 60% 街頭級（理論 ${fmt(maxPurityNoDeep)}%⚠中毒）`;
      estPrice = r.prices ? packCount * r.prices.street : null;
      estPriceLabel = "安全檔總價（60% 街頭級）";
    } else if (maxPurityNoDeep >= 60) {
      purityLabel = `約 ${fmt(maxPurityNoDeep)}% 街頭級（安全上限）`;
      estPrice = r.prices ? packCount * r.prices.street : null;
      estPriceLabel = "安全檔總價（街頭級）";
    } else {
      purityLabel = `約 ${fmt(maxPurityNoDeep)}%（低於街頭標準）`;
      estPrice = null;
    }
  } else if (maxPurityNoDeep < 99) {
    if (maxPurityNoDeep >= 90) {
      purityLabel = `約 ${fmt(maxPurityNoDeep)}% 藥用級${afterDeepNote}`;
      estPrice = r.prices ? packCount * r.prices.med : null;
    } else if (maxPurityNoDeep >= 60) {
      purityLabel = `約 ${fmt(maxPurityNoDeep)}% 街頭級${afterDeepNote}`;
      estPrice = r.prices ? packCount * r.prices.street : null;
    } else {
      purityLabel = `約 ${fmt(maxPurityNoDeep)}%（低於街頭標準${onlyHeavyMetalLimit ? "，羅非魚後可 ≥99%" : ""}）`;
      estPrice = null;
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
      `；純度占比約 <b>${fmt(maxPurityNoDeep)}%</b>（成型機最低門檻 45%）。`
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
        : "")
    );
  }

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
    maxPurityNoDeep,
    purityLabel,
    estPrice,
    estPriceLabel,
    warnings,
    steps,
  };
}

export function initPlanner() {
  const modal = document.getElementById("planner-modal");
  const closeBtn = document.getElementById("planner-close");
  const selectEl = document.getElementById("planner-recipe");
  const sampleBtn = document.getElementById("planner-sample");
  const resetBtn = document.getElementById("planner-reset");
  const recipeFieldsEl = document.getElementById("planner-recipe-fields");
  const impFieldsEl = document.getElementById("planner-imp-fields");
  const acidConcEl = document.getElementById("planner-acid-conc");
  const lipidConcEl = document.getElementById("planner-lipid-conc");
  const summaryEl = document.getElementById("planner-summary");
  const warnsEl = document.getElementById("planner-warnings");
  const stepsEl = document.getElementById("planner-steps");

  if (!modal || !selectEl || !recipeFieldsEl || !impFieldsEl || !stepsEl) return null;

  // Populate recipe dropdown
  selectEl.innerHTML = Object.entries(RECIPES)
    .map(([id, r]) => `<option value="${id}">${esc(r.name)}</option>`)
    .join("");

  // Populate static impurity inputs
  impFieldsEl.innerHTML = IMPURITY_FIELDS.map(
    (f) =>
      `<div class="pl-field"><label for="pl-imp-${f.key}">${esc(f.label)}（ml）</label>` +
      `<input id="pl-imp-${f.key}" data-imp="${f.key}" type="number" inputmode="decimal" min="0" step="any" value="0"></div>`
  ).join("");

  let currentId = "dream-dust";
  let lastTriggerEl = null;
  const checkedSteps = new Set();

  function renderRecipeFields(values = null) {
    const r = RECIPES[currentId];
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
    const res = buildPlan(currentId, fieldVals, imp, reagentConc);

    const kpis = [
      ["預估成品量", `${fmt(res.productVol)} ml`],
      [
        "預估產出",
        `${res.packCount} ${res.recipe.unit}` +
          (res.leftover > 0.01 ? ` (+${fmt(res.leftover)})` : ""),
      ],
      ["建議容器空間", `≥ ${fmt(res.containerMin)} ml`],
      ["預估最高純度", res.purityLabel],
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
    if (recipeId && RECIPES[recipeId] && recipeId !== currentId) {
      currentId = recipeId;
      selectEl.value = currentId;
      checkedSteps.clear();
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
    renderRecipeFields();
    setImpurities({});
    update();
  });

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

  if (sampleBtn) {
    sampleBtn.addEventListener("click", () => {
      const s = RECIPES[currentId].sample;
      checkedSteps.clear();
      renderRecipeFields(s.fields);
      setImpurities(s.impurities);
      update();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      checkedSteps.clear();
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

  renderRecipeFields();
  update();

  return {
    open,
    close,
    isOpen: () => !modal.hidden,
  };
}
