# Current Work

Last Updated: 2026-12-20
Project Status: idle（v8 批次一～四已完成並推送至 `origin/main`，待瀏覽器跑 `tests/` 與遊戲內實測回饋）

## Current Objective

已完成並推送 v8（單一配方來源 `data/recipes.json`、芬太產率 P0 修正、`check_data.py` 與 `tests/index.html` 24 項自動測試、試算器可信度／來源徽章、依目標產出反算原料）。

## Current State

- **GitHub `origin/main`**：準備推送 v8（SW `ps-chem-index-v8`）。
- **本機已完成（v8 批次一～四，靜態驗證全過）**：
  - `data/recipes.json`：集中管理 8 種原版配方之產率、配比、分裝量、單價、溫度紅線、來源與 `confidence` 狀態；修正 **P0 芬太產率 Bug**（`1:1 → 1:0.1`）。
  - `scripts/check_data.py`：一鍵驗證 49 張卡片 ID 唯一性、89 張圖檔存在與註冊、8 種配方與 `tables.json` 單價／分裝量一致、`sw.js` `CORE_ASSETS` 與 JS 大括號平衡（實跑通過）。
  - `tests/index.html`：零依賴 ES Modules 自動測試頁（24 項斷言，涵蓋 `computeConcentration`、`buildPlan`、`computeRequiredInputs` 與可信度警告）。
  - 試算器 UI（`index.html`、`styles/main.css`、`scripts/planner.js`）：新增資料來源／可信度徽章（`tested`/`wiki`/`inferred`/`disputed`，估算或爭議自動警示）與「🎯 依目標產出反算原料」快速填入功能。
- **近期已完成並推送（v6–v7）**：
  - 試算器升級（`scripts/planner.js`）：3 位小數精度（`0.006` 不進位）、目標純度級別（99%／90%／80%／60%）自動容錯與最低細濾次數（0／1／2 次＋「✓ 自動省去」清單）、每步驟即時顯示「容器約 X ml」與「🌡 當下安全溫度上限」。
  - 卡片與流程圖優化（`data/cards.json`、`scripts/render.js`、`styles/main.css`）：全站繁體「餘」統一、配方底部 3 格 `stats` 對齊、固定欄數 CSS Grid＋行尾隱藏箭頭、7 張原版藥品後段「標準除雜」折疊子流程。
  - 頁首優化（`index.html`）：色彩圖例加上 `⚠`／`🌡`／`★` 雙重符號，「來源矛盾」重構為對照表並獨立出「待遊戲內實測確認清單」。

## Completed / Verified

- 49 張卡片與資料表已抽離為 `data/cards.json`、`data/tables.json`（配方 19／製作方法 6／販售 5／機器・工具 12／其他 7；原版 29／模組 20）。
- 89 / 89 真實圖片已下載至 `assets/icons/`（145.8 KB），卡片與流程圖 0 個 SVG（v3 已於瀏覽器驗證 0 破圖、0 404、0 console error）。
- 已移除 `Noto Sans TC` 遠端中文字型並加上 `content-visibility: auto`（v3 已驗證）。
- GitHub Pages 正式站 `https://purple-side.github.io/Probably-Stolen/` 已建立，v4 commit `84b5e3d` 已推送至 `origin/main`。
- 本機 v5 Bug 修正與 UI/UX 優化已通過 DOM ID、ES 模組匯入、JS/CSS 語法平衡、`sw.js` `CORE_ASSETS` 與 JSON 完整性靜態檢查（尚未進行瀏覽器實測）。

## Relevant Files

- v4 功能程式：`index.html`、`styles/main.css`、`scripts/app.js`、`scripts/calc.js`、`scripts/planner.js`、`scripts/render.js`、`sw.js`
- 相關文件：`docs/features/calculators-and-planner.md`、`docs/features/card-index-and-assets.md`

## Important Decisions

- 採用零框架、零建置純靜態 ES Modules 架構，所有路徑採 `./` 相對路徑（見 `docs/decisions/ADR-001-static-zero-build-and-localized-assets.md`）。
- 卡片與流程圖禁用 SVG：具象物品／機器用本地真實圖片，純動作步驟改純文字卡片。
- `alcohol.png` 沿用 Bilibili Wiki 的 `医用酒精.png`（Wiki「小瓶酒精」頁面無附圖）。

## Known Issues / Blockers

- **v4 尚未完成瀏覽器互動驗收**：自動化瀏覽器子代理開啟頁面時，因遊戲虛構化學物品名詞誤觸內容安全過濾而中斷，需由使用者於線上站人工點測。
- **環境工具限制**：系統 `PATH` 無 `git` 與 `node`；Git 操作需使用 GitHub Desktop 內建的 `git.exe`。

## Next Steps

1. 於線上站 `https://purple-side.github.io/Probably-Stolen/tests/` 開啟自動測試頁，確認 24 項 ES Modules 測試全綠。
2. 於 `https://purple-side.github.io/Probably-Stolen/` 按 `Ctrl + Shift + R` 強制重整（載入 `ps-chem-index-v8`），實測芬太 0.1 產率、資料來源徽章與目標產出反算填入。
3. 依遊戲內實測結案「待遊戲內實測確認清單」（鹽礦產量 400 vs 80 ml、乾餾 150°C 灰化紅線、核廢料固化順序），再視需求評估成本／淨利試算或 VCE 模組配方。

## Do Not Redo

- 不要重新抓取已驗證完成的 89 張本地圖檔（`assets/icons/`）。
- 不要把 `Noto Sans TC` 加回 `index.html`。
- 不要未經要求刪除或修改根目錄的 `README.txt`、`shen-kong-dang-pu-hua-xue-jia-tu-wen-kuai-su-suo-yin.html`、`shen-kong-dang-pu-index.zip`。
