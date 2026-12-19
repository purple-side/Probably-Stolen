# Current Work

Last Updated: 2026-12-19
Project Status: active（v4 已推送至 `origin/main`；知識庫剛初始化完成待提交）

## Current Objective

完成專案知識庫初始化，並追蹤 v4 互動工具（雙模式懸浮濃度換算機與配方・除雜逐步試算器）的人工實測驗收。

## Current State

- **GitHub `origin/main`**：最新 commit 為 `84b5e3d Add floating mini calc & recipe planner`（v4，對應 SW `ps-chem-index-v4`），已推送；應用程式碼無未提交變更。
- **v4 驗證狀態**：已通過靜態與數學斷言檢查，**尚未**在真實瀏覽器完成互動與視覺驗收（詳見 Known Issues）。
- **知識庫**：`AGENTS.md`、`ARCHITECTURE.md`、`CURRENT_WORK.md`、`IMPLEMENTATION.md` 與 `docs/` 已建立完成，尚未 Commit。

## Completed / Verified

- 49 張卡片與資料表已抽離為 `data/cards.json`、`data/tables.json`（配方 19／製作方法 6／販售 5／機器・工具 12／其他 7；原版 29／模組 20）。
- 89 / 89 真實圖片已下載至 `assets/icons/`（145.8 KB），卡片與流程圖 0 個 SVG（v3 已於瀏覽器驗證 0 破圖、0 404、0 console error）。
- 已移除 `Noto Sans TC` 遠端中文字型並加上 `content-visibility: auto`（v3 已驗證）。
- GitHub Pages 正式站 `https://purple-side.github.io/Probably-Stolen/` 已建立，v4 commit `84b5e8d` 已推送至 `origin/main`。
- v4 雙模式計算機與 `planner.js` 已通過 DOM ID 檢查、ES 模組匯入檢查、巢狀樣板／正則平衡檢查、核心數學斷言及本機 `http://127.0.0.1:8765/` HTTP 200 檢查。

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
