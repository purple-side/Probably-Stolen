# Current Work

Last Updated: 2026-12-20
Project Status: active（v7 已推送至 `origin/main`）

## Current Objective

已將 v7（試算器每步驟即時累計體積＋安全溫度紅線、頁首來源矛盾對照表＋待實測清單、圖例雙重視覺符號）推送至 GitHub Pages，後續依遊戲內實測回饋迭代。

## Current State

- **GitHub `origin/main`**：已推送至 v7（SW `ps-chem-index-v7`），GCM 免互動推送已驗證暢通，工作區乾淨。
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

1. 於 `https://purple-side.github.io/Probably-Stolen/` 按 `Ctrl + Shift + R` 強制重整（清除舊 `v3` 快取），實測雙模式濃度換算機與 8 種配方的除雜逐步試算器（含手機寬度 `390×844`）。
2. 視需要透過 GitHub Desktop 提交本次新增的知識庫文件（`AGENTS.md`、`ARCHITECTURE.md`、`CURRENT_WORK.md`、`IMPLEMENTATION.md`、`docs/`）。
3. 依使用者實測回饋調整試算規則、數值細節或版面。

## Do Not Redo

- 不要重新抓取已驗證完成的 89 張本地圖檔（`assets/icons/`）。
- 不要把 `Noto Sans TC` 加回 `index.html`。
- 不要未經要求刪除或修改根目錄的 `README.txt`、`shen-kong-dang-pu-hua-xue-jia-tu-wen-kuai-su-suo-yin.html`、`shen-kong-dang-pu-index.zip`。
