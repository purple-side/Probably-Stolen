# Calculators & Recipe Planner

## Purpose

提供兩個遊戲內即時輔助工具：
1. **右下角懸浮濃度換算迷你計算機**（隨時查閱任何配方卡時都能換算溶液倒入量與有效成分量）。
2. **配方・除雜逐步試算器**（輸入原料有效量、試劑濃度與掃描雜質，自動產出用量、KPI、警告與可勾選攻略步驟）。

## Current Implementation Status

- **v8（準備推送至 `origin/main`）**：
  - 配方核心數值抽離至共用資料檔 `data/recipes.json`（含 `confidence` 與 `sources`），修正芬太產率 P0 Bug（由誤算 `1:1` 修正為 `1:0.1`）。
  - 新增持久化資料驗證腳本 `scripts/check_data.py` 與零依賴瀏覽器自動測試頁 `tests/index.html`（24 項 ES Modules 斷言），並導出純函式 `computeConcentration`、`buildPlan`、`computeRequiredInputs`。
  - 試算器新增「資料來源與可信度徽章（`tested`／`wiki`／`inferred`／`disputed`）」與「🎯 依目標產出反算原料」快速填入功能。
  - `sw.js` 升級至 `ps-chem-index-v8` 並加入 `./data/recipes.json`。
- **v7（已推送至 `origin/main`）**：每步驟即時標註「容器累計約 X ml」與「🌡 當下最低安全溫度上限」；支援 3 位小數精度（`0.006 ml` 不進位）、目標純度級別（99%／90%／80%／60%）自動容錯與最低細濾次數（0／1／2 次＋「✓ 自動省去」清單）、芬太片安全檔預設 60%、步驟穩定勾選 ID、切換配方自動清空雜質、桌面雙欄獨立捲動、數字框聚焦全選、Modal 焦點還原與 Tab 循環、計算機點外部關閉。

## Main Components

- `scripts/calc.js`（`initCalculator({ onOpenPlanner })`）
  - **正算模式（求倒入量）**：`溶液量 = 有效成分 ÷ (濃度 / 100)`，同步顯示有效量（`ml`／`μL`）、附帶水／其他與最低容器預留空間。
  - **反算模式（求有效量）**：`有效成分 = 溶液總量 × (濃度 / 100)`，同步顯示有效量（`ml`／`μL`）與附帶水／其他。
  - 保留常用濃度快捷鈕：`70% 酒精`、`92%`、`95%`、`98%`。
  - 面板底部提供「開啟配方・除雜試算 ↗」按鈕，回呼 `planner.open()`。
  - 對外暴露 `{ open, close, isOpen }`，供《有效成分原則》卡片的 `data-action="open-calc"` 呼叫。
- `scripts/planner.js`（`SUPPORTED_PLANNER_IDS`、`initPlanner()`）
  - **支援 8 種原版配方**：`dream-dust`（夢塵）、`nightmare-dust`（夢魘塵）、`caffeine`（咖啡因藥片）、`fentanyl`（芬太片）、`oxy`（奧克莫吸注射器）、`cyanide`（山奈德片溶解重封）、`contraceptive`（避孕藥溶解重封）、`gunpowder`（火藥）。
  - **除雜試劑濃度輸入**：酸／鹼濃度（預設 95%）、脂合劑濃度（預設 95%）。
  - **9 種雜質輸入（ml）**：植物質／碎屑／菇糊、脂肪／油脂（脂合劑 8:1）、蛋白質（酸／鹼 1:1，`<1 ml` 提示用 9:1 稀釋液，並自動接中和步驟）、澱粉／糖（耐高溫配方建議 130–150°C 炭化後細濾；怕熱配方顯示紅字警告）、物理污染／礦物質／微塑料（細濾）、微生物（紫外線轉等量水／淨水片，水量加計至蒸發量）、化學污染（淨水片／氯，缺水時提醒補 1 ml 純水，並說明 0.7% 下限）、重金屬（紅字警告＋陰溝羅非魚／稀釋分裝法）、水／多餘酒精（殘留溶劑，奧克莫吸會先提示反應前蒸乾）。
  - **輸出與互動**：摘要 KPI（預估成品量、產出數量與餘液、建議容器空間、預估最高純度、參考總價）、紅字警告區、可勾選進度的有序步驟清單、「填入範例」與「重設」按鈕。
  - **進入點**：頂部工具列 `#planbtn`、8 張支援配方卡的 CTA 按鈕（`data-action="plan"`）、浮動換算機底部連結。
  - **`Esc` 關閉優先序**：`planner` → `calc` → 清空 `#q` 搜尋框。

## Important Constraints & Known Traps

- 配方數學規則必須與 `data/cards.json` 核對的 Bilibili Wiki 數值一致（例如夢塵／夢魘塵 1:5、45°C；咖啡因 1:0.75、55°C；脂肪脂合劑 8:1；奧克脂合劑 1/4；芬太純度 ≥75% 中毒警告；火藥 15:3:2 限制原料且純度需 ≥45%）。
- 凡使用者填入任何雜質 > 0，會固定顯示提醒：「淨水器與水培蘆葦會連有效成分一起清掉，絕對不要拿來淨化藥液。」
- `scripts/planner.js` 已加入 `sw.js` 的 `CORE_ASSETS`（`ps-chem-index-v7`）。
- 自動化瀏覽器子代理曾因遊戲虛構化學物品名詞誤觸內容安全過濾而中斷；後續驗證需由使用者於本機或部署後人工實測，或使用不觸發誤擋的獨立測試方式。

## Related Files

- `scripts/calc.js`、`scripts/planner.js`、`scripts/render.js`、`scripts/app.js`、`index.html`、`styles/main.css`、`sw.js`
