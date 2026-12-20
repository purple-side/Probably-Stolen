# Architecture

## 1. Project Overview

《深空當鋪：可能是偷的》（*Probably Stolen*）化學家攻略輕量化網站。提供 49 張攻略卡片（配方、製作方法、販售、機器・工具、其他）、繁簡／英文關鍵字搜尋、雙軸篩選、收藏釘選、深層連結、主題切換、濃度換算迷你計算機與配方・除雜逐步試算器。

## 2. Project Status

- **版本與推送狀態**：`origin/main` 最新為 v8（`sw.js` 為 `ps-chem-index-v8`）。
- **部署網址**：GitHub Pages `https://purple-side.github.io/Probably-Stolen/`。

## 3. Technology Stack

- **前端**：Vanilla HTML5、CSS3（CSS Custom Properties + `content-visibility: auto`）、ES Modules JS（零框架、零建置工具）。
- **資料格式**：靜態 JSON（`data/cards.json`、`data/tables.json`）。
- **離線快取**：PWA Web App Manifest + Service Worker（network-first，離線回退 cache）。
- **圖資**：本地像素 PNG 與縮圖 JPG（共 89 檔，約 145.8 KB）；UI 按鈕僅保留 5 個內嵌 SVG Symbol。
- **字型**：系統內建繁中黑體（`PingFang TC` / `Microsoft JhengHei`）+ 輕量 Google Fonts `Chakra Petch`。

## 4. Runtime / Development Environment

- **作業系統**：Windows（PowerShell 5.1）。
- **本機預覽**：Python 3.9 `python -m http.server 8765 --bind 127.0.0.1`（注意：HTTP/1.0 單連線於本機較慢，正式環境走 GitHub Pages HTTP/2 + CDN）。
- **版本控制**：GitHub Desktop 內建 `git.exe`（位於 `%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`；GCM 登入憑證已快取，支援非互動 `git push`；系統 `PATH` 未安裝獨立 `git` 與 `node`）。

## 5. High-Level Architecture

純客戶端靜態單頁架構（無後端 API、無資料庫）：

1. 瀏覽器載入 `index.html`、`styles/main.css` 與 ES module 進入點 `scripts/app.js`。
2. `scripts/app.js` 並行 `fetch('./data/cards.json')` 與 `fetch('./data/tables.json')`。
3. `scripts/render.js` 結合 `scripts/icons.js` 與 `data/tables.json` 渲染全部 49 張卡片至 `#grid`。
4. 使用者互動透過事件委派與模組分工處理：篩選／搜尋／收藏／深層連結／主題由 `app.js` 負責；濃度換算由 `calc.js` 負責；配方・除雜試算由 `planner.js` 負責（本機 v4）。
5. `sw.js` 攔截同源 `GET` 請求並以 network-first 策略快取資源。

## 6. Semantic Project Tree

```text
Probably Stolen/
├── .nojekyll                      # 停用 Jekyll，讓 GitHub Pages 直接提供靜態資源
├── index.html                     # 頁面骨架、5 個 UI SVG symbol、換算機與試算器容器
├── manifest.json                  # PWA 設定（相對路徑 start_url / scope）
├── sw.js                          # 離線快取 Service Worker（目前 ps-chem-index-v7）
├── styles/main.css                # 深淺色主題變數、卡片、精簡清單、計算機與試算器樣式
├── scripts/
│   ├── app.js                     # 初始化、搜尋篩選、收藏、URL/Hash 同步、主題與快捷鍵
│   ├── render.js                  # 卡片、流程圖、溫度尺、配比條與表格 HTML 渲染
│   ├── icons.js                   # 89 個本地圖檔註冊表（無圖步驟回傳空字串）
│   ├── calc.js                    # 右下角浮動濃度換算迷你計算機（正算／反算雙模式＋純函式導出）
│   ├── planner.js                 # 8 種原版配方・除雜逐步試算器（含目標產出反算與可信度提示）
│   └── check_data.py              # 一鍵靜態資料／圖檔／SW 一致性檢查腳本
├── data/
│   ├── cards.json                 # 49 張攻略卡片（原版 29／模組 20）
│   ├── tables.json                # 拆包表、除雜對照、純度階梯、單價表、14 來源表與影片 ID
│   └── recipes.json               # 8 種原版配方單一資料來源（產率、配比、單價、溫度、來源與可信度）
├── tests/
│   └── index.html                 # 零依賴瀏覽器 ES Modules 自動測試頁（calc.js + planner.js）
├── assets/icons/                  # 89 個本地化真實圖檔（PNG/JPG，總計約 145.8 KB）
├── docs/                          # 專案知識庫（INDEX、features、decisions、worklog）
├── AGENTS.md / ARCHITECTURE.md / CURRENT_WORK.md / IMPLEMENTATION.md
└── (原始參考檔：README.txt、shen-kong-dang-pu-hua-xue-jia-tu-wen-kuai-su-suo-yin.html、shen-kong-dang-pu-index.zip — 保留不動)
```

## 7. Core Data Flow

- **卡片資料流**：`data/*.json` → `app.js` 依 `CAT_RANK` 排序並建立搜尋 `haystack` → `render.js` 產出 DOM（含圖文與精簡兩套標記）→ 篩選時透過 `display` 切換與 `history.replaceState` 同步網址參數。
- **試算資料流**：卡片 CTA／工具列 `#planbtn`／換算機底部連結 → `planner.open(recipeId)` → 使用者輸入原料有效量、試劑濃度與 9 種雜質 → `buildPlan()` 純函式輸出 KPI、警告與可勾選步驟。
- **圖資資料流**：`card.icon` / `step.i` / 表格圖示 ID → `icons.js` 查 `AVAILABLE_PNG_ICONS` 與 `ICON_EXT_MAP` → 輸出 `<img class="pix|thumb" loading="lazy">`；純動作步驟省略 `.ic` 容器以純文字置中顯示。

## 8. Database / Storage

無後端資料庫。僅使用瀏覽器端儲存：

- **`localStorage`**：
  - `ps_chem_theme`：主題偏好（`auto` / `light` / `dark`）。
  - `ps_chem_pins`：收藏卡片 ID JSON 陣列。
- **Cache Storage（Service Worker）**：`ps-chem-index-v7`。
- **URL State**：`?q=...&origin=...&cat=...&fav=1&mode=compact#card-<id>`。

## 9. Authentication / Authorization

不適用（純公開靜態攻略站，無登入或權限系統）。

## 10. External Integrations

- **外部參考連結**（純超連結開新分頁，無 API 呼叫）：Bilibili Wiki、巴哈姆特討論串、YouTube 教學影片與時間戳章節、Probably REAL Chemistry101、VCE GitHub 倉庫與指南、Steam 工作坊（Pen's Pipette／Louis）。
- **外部字型**：Google Fonts `Chakra Petch`（600/700）。原版、模組與影片縮圖均已本地化至 `assets/icons/`，無執行期外站圖片請求。

## 11. Deployment Overview

- **託管**：GitHub Pages（`https://github.com/purple-side/Probably-Stolen` → `main` 分支 `/ (root)`）。
- **子路徑相容**：全站靜態資源、ES module import、`fetch()`、PWA `manifest.json` 與 `sw.js` 皆使用 `./` 相對路徑。
- **更新機制**：更新檔案並推送至 `main` 後，GitHub Pages 約 1–2 分鐘自動重建；若改動前端靜態資源需同步遞增 `sw.js` 的 `CACHE_NAME`。

## 12. Architectural Constraints

- **零建置／零重框架**：所有 JS 必須可直接於現代瀏覽器以 ES Modules 執行，不依賴 npm build。
- **卡片零 SVG 政策**：卡片、流程圖與資料表僅使用真實圖片或純文字；SVG 僅限 UI 操作按鈕（`i-flask`、`i-link`、`i-search`、`i-star`、`i-sun`）。
- **相對路徑約束**：不得使用根路徑 `/assets/...` 或 `/scripts/...`，避免在 GitHub Pages 子路徑 `/Probably-Stolen/` 失效。
- **原始檔案保護**：未經使用者要求不得刪除或覆寫根目錄原本的 ZIP、舊單檔 HTML 與 `README.txt`。
- **虛構資料邊界**：內容皆來自遊戲與模組整理，數值矛盾處以 `index.html` 頁首「來源矛盾」與 Wiki 現行版為準。

## 13. Documentation References

- Agent 入口與更新路由：[AGENTS.md](AGENTS.md)
- 實作規範：[IMPLEMENTATION.md](IMPLEMENTATION.md)
- 交接狀態：[CURRENT_WORK.md](CURRENT_WORK.md)
- 文件總索引：[docs/INDEX.md](docs/INDEX.md)
