# Current Work

Last Updated: 2026-12-20
Project Status: active（本機含 v6 試算器目標純度＋卡片流程圖 Grid 折疊改版，尚未推送至 `origin/main`）

## Current Objective

完成卡片文字簡繁修正、配方底部欄位統一、流程圖 Grid 佈局與「標準除雜」折疊優化（已靜態驗證），待使用者確認並推送至 GitHub Pages。

## Current State

- **GitHub `origin/main`**：最新已推送 commit 為 `6b27286 試算器連動更新`（v5）。
- **本機未推送變更（v6，SW `ps-chem-index-v6`，已靜態驗證）**：
  - 本機 commit `3ebf4cc`（前次 `git push` 背景任務被取消）：`planner.js` 3 位小數精度（`0.006` 不進位）＋「目標級別（99%／90%／80%／60%）」自動容錯預算與最低必要過濾次數判斷（0／1／2 次細濾＋「✓ 自動省去」清單）。
  - 本機工作區未提交變更：
    - 全面修正簡體「余」→ 繁體「餘」（`data/cards.json`、`scripts/planner.js`，保留搜尋用 `aliases`）。
    - 統一配方卡底部 `stats` 欄位結構為 3 格（`產率`／`售價`／`買家與限制`）。
    - 重構 `.flow` 為固定欄數 CSS Grid（`data-cols="5|4|3|2"`），改用 `.step::after` 繪製箭頭並自動隱藏每行行尾箭頭，加 `word-break: keep-all` 與精簡節點標籤消除孤字換行與孤立尾行。
    - 7 張原版藥品配方後段除雜收合為可點擊展開的「標準除雜」子流程節點（`flow-sub`，搜尋 `haystack` 同步索引子步驟），顯著縮減卡片預設高度。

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
