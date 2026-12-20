# Card Index & Localized Assets

## Purpose

提供《深空當鋪：可能是偷的》（*Probably Stolen*）化學家攻略的 49 張結構化卡片查詢體驗，涵蓋配方、製作方法、販售、機器・工具與其他來源。

## Current Implementation

- **部署狀態**：v7（`840702b`）已推送至 `origin/main`（SW `ps-chem-index-v7`）。
- **卡片分類（共 49 張）**：配方 19（原版 8／模組 11）、製作方法 6、販售 5、機器・工具 12（原版 3／模組 9）、其他 7。來源總計：原版 29／模組 20。
- **排序與搜尋**：依 `CAT_RANK`（配方 → 製作方法 → 販售 → 機器・工具 → 其他）穩定排序；搜尋支援繁／簡中文與英文多關鍵字 AND 查詢（比對標題、來源、類別、`aliases`、徽章、流程與折疊子流程、數值、警告、`note` 與 `details`），有篩選作用時工具列顯示一鍵「清除篩選」。
- **雙軸篩選與收藏**：來源（全部／原版／模組）× 類別（全部／5 類）交叉 AND 篩選並即時顯示另一軸計數；收藏功能使用 `localStorage`（`ps_chem_pins`）並可單獨篩選。
- **URL 與深層連結**：`?q=...&origin=...&cat=...&fav=1&mode=compact#card-<id>` 與 UI 雙向同步；開啟 `#card-<id>` 時若該卡被篩選隱藏，會自動重設篩選並捲動高亮（`.card` 設 `scroll-margin-top: 160px` 避開吸頂工具列）。
- **檢視與主題**：支援「圖文模式／精簡清單」切換（精簡清單支援單卡點擊展開／收合）、`auto`／`light`／`dark` 三態主題切換（`ps_chem_theme`）、鍵盤快捷鍵（`/` 聚焦搜尋、`Esc` 關閉面板或清空搜尋），以及表格 `.table-wrap` 手機橫向捲動。
- **流程圖與卡片排版**：`.flow` 採固定欄數 CSS Grid（`data-cols="5|4|3|2"`，`word-break: keep-all`，`.step::after` 繪製箭頭並自動隱藏行尾箭頭）；7 張原版藥品配方後段共用除雜步驟收合為可展開的「標準除雜」子流程（`flow-sub`）；配方卡底部 `stats` 統一為 3 格（產率／售價／買家與限制）；頁首色碼圖例具 `⚠`/`🌡`/`★` 雙重符號，「來源矛盾」以結構化對照表與獨立待實測清單呈現。
- **本地圖資（89 檔，約 145.8 KB）**：
  - 原版物品／機器／道具：Bilibili Wiki（其中 `alcohol.png` 採同站 `医用酒精.png`）。
  - 模組：VCE GitHub `Textures/Items/`（33 檔）與 Pen's Pipette Steam 預覽圖（1 檔）。
  - 其他：Chemistry101 `favicon.png`（1 檔）與 3 支 YouTube 教學縮圖 JPG（套用 `.thumb` `object-fit: cover`）。
  - 卡片與流程圖 **0 個 SVG**；45 個純動作步驟省略 `.ic` 容器，以 `.step.step-text` 置中顯示純文字。
  - UI 按鈕僅保留 5 個 SVG symbol：`i-flask`、`i-search`、`i-star`、`i-link`、`i-sun`。

## Entry Points / Main Modules

- `index.html`：骨架、頁首設定與來源矛盾折疊區、吸頂控制列、5 個 UI SVG symbol。
- `scripts/app.js`：啟動流程、篩選／收藏／主題／URL 同步、事件委派與 Service Worker 註冊。
- `scripts/render.js`：卡片、流程圖、溫度區間條、配比條、4 種資料表與影片章節渲染。
- `scripts/icons.js`：`AVAILABLE_PNG_ICONS`（89 項）與 `ICON_EXT_MAP`（3 張 `.jpg` 縮圖）。
- `styles/main.css`：主題變數、`content-visibility: auto`、`scroll-margin-top: 160px`、精簡模式與卡片 CTA 樣式。
- `sw.js` / `manifest.json`：PWA 與 network-first 離線快取。

## Data Models

- `data/cards.json`：每卡含 `id`、`origin`、`cat`、`title`、`icon`，以及選填 `wide`、`badges`、`flow`、`temp`、`ratio`、`stats`、`warn`、`note`、`details`、`src`、`aliases`、`chapters` 與表格旗標（`tierbar`、`packtable`、`purifytable`、`pricetable`、`sourcetable`）。不含任何 `svg` 鍵。
- `data/tables.json`：`packRows`（9）、`purifyRows`（8）、`tiers`（7）、`priceRows`（7）、`sourceRows`（14）、`videoIds`（3）。

## Important Constraints & Known Traps

- **本機 Python `http.server` 較慢屬正常**：HTTP/1.0 單連線加上 Windows IPv6 `localhost` 回退會放大 89 個圖檔請求延遲；GitHub Pages（HTTP/2 + CDN）無此問題。
- **每張卡內有兩組 `pin` 按鈕**：圖文標頭與精簡清單各一組，操作時需用事件委派與 `querySelectorAll('button[data-action="pin"]')` 同步狀態。
- **圖資同步**：新增或刪除 `assets/icons/` 檔案時必須同步更新 `scripts/icons.js` 的 `AVAILABLE_PNG_ICONS`（若非 `.png` 則同步更新 `ICON_EXT_MAP`）。
- **外部連結**：`data/cards.json` 與 `data/tables.json` 的網址皆已解析為完整 `https://` 字串。

## Relevant Verification

- v3 已完成靜態檢查（`89` 啟用 == `89` 實體檔案 == `89` 使用中、0 `svg` 欄位、無 `Noto Sans TC`）及本機瀏覽器實測（0 破圖、0 404、0 console error、深層連結避開吸頂列）。
- v4 在卡片上新增的 CTA 按鈕尚未完成瀏覽器實測。
