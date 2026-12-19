# Current Work

Last Updated: 2026-12-19
Project Status: active（v4 已推送至 `origin/main`；本機已完成 v5 Bug 修正與 UI/UX 優化，待使用者確認配方除雜補強後一併提交）

## Current Objective

本機已完成 v5 Bug 修正、UI/UX 優化，以及 13 張配方／除雜卡與試算器的「試劑自身雜質細濾＋蒸發前紫外線去微生物」補強（已靜態驗證），待使用者於遊戲內實測與瀏覽器驗收後提交推送。

## Current State

- **GitHub `origin/main`**：最新 commit 為 `84b5e3d Add floating mini calc & recipe planner`（v4，SW `ps-chem-index-v4`）。
- **本機未提交變更（v5，已靜態驗證／尚未瀏覽器實測）**：
  - Bug 修正與 UI/UX 優化：芬太片安全檔位 KPI、步驟勾選穩定 ID、切換配方同步重置雜質、重金屬羅非魚前後純度說明、SW 離線回退修正（`ps-chem-index-v5`）、移除 `data-fallback-svg` 死碼、表格 `.table-wrap` 水平捲動、手機吸頂列橫向滑動 chips 與保留筆數顯示、一鍵「清除篩選」、精簡清單單卡點擊展開、搜尋納入 `note`/`details`、計算機點外部關閉與輸入自動全選、試算器桌面雙欄獨立捲動／焦點還原／Tab 循環、避開右下角 FAB 遮擋。
  - 配方與除雜補強（`data/cards.json` 13 張卡 + `scripts/planner.js`）：修正夢塵／夢魘塵／咖啡因「去蛋白／去脂 → 粗濾 → 中和 → 蒸發前紫外線去微生物 → 最後細濾清試劑物理污染」順序；奧克莫吸補上反應後必做細濾與蒸發前 UV／氯；芬太／山奈德／避孕藥／火藥與 VCE 夢魔菌毒素／TNT／核廢料／快克因補上試劑雜質與細濾／UV 提醒；`planner.js` 只要有加入非 100% 試劑（酸／鹼／脂合劑／還原劑）即自動帶出細濾步驟，生物萃取配方於蒸發前加註 UV 提醒。
- **知識庫**：`AGENTS.md`、`ARCHITECTURE.md`、`CURRENT_WORK.md`、`IMPLEMENTATION.md` 與 `docs/` 均在本機待提交。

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
