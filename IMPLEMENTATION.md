# Implementation Guidelines

## Think Before Coding

- 先讀現有實作與相關資料欄位（例如 `data/cards.json` 實際規則），不要憑記憶猜數值或欄位名。
- 面對來源矛盾（Wiki vs. 巴哈 vs. 手冊截圖 vs. 影片），遵循頁首「來源矛盾」與既有紀錄，不任意覆寫。
- 有多種做法時，優先選最簡單、零外部依賴、可直接驗證的方案。

## Simplicity First

- 以完成需求所需的最少程式碼與結構為原則。
- 不引入重框架、打包器、狀態管理庫或未要求的功能。
- 避免過早抽象；維持現有 `app.js` / `render.js` / `icons.js` / `calc.js` / `planner.js` 的清晰分工。

## Surgical Changes

- 僅修改本次需求直接涉及的檔案與區塊。
- 不順手重構無關模組，不更改既有 CSS 變數與排版風格除非任務需要。
- 保留根目錄原始參考檔（`README.txt`、舊單檔 HTML、ZIP）與既有功能。

## Project-Specific Rules

- **相對路徑**：所有資源、ES module、`fetch()` 與 PWA 路徑一律以 `./` 開頭，確保 GitHub Pages 子路徑正常。
- **Service Worker 版本**：修改 `index.html`、`styles/`、`scripts/` 或 `data/` 後，記得遞增 `sw.js` 的 `CACHE_NAME`；新增靜態核心檔案時同步加入 `CORE_ASSETS`。
- **圖示規範**：卡片、流程圖與資料表不使用 SVG，只用 `assets/icons/` 的真實圖檔（並於 `scripts/icons.js` 註冊）或純文字步驟。
- **效能規範**：不引入肥大遠端中文字型；維持 `loading="lazy"` 與 `.card` 的 `content-visibility: auto`。
- **安全與 XSS**：將資料插入 HTML 時一律經過 `esc()`；僅明確設計為內嵌標記的欄位（如 `note`、`details`、`step.body`）保留受控 HTML。

## Goal-Driven Execution

- 修改前明確定義可驗證的完成條件。
- 本機無 `node` / 測試框架時，至少執行可用的靜態驗證（Python 檢查 JSON 完整性、DOM ID 參照、JS 括號／樣板平衡、圖片與 `icons.js` 一致性及數學斷言）。
- 若某項驗證受環境限制無法完成（例如瀏覽器子代理失敗），必須明確記錄為「未驗證」，不得宣稱通過。
- 使用暫存 HTTP 伺服器驗證後，記得關閉背景行程。

## Documentation Discipline

- 只更新受影響的文件（依 `AGENTS.md` 更新路由）。
- 保持文件精簡、反映真實實作；不將對話過程或大段 diff 寫入知識庫。
- 若本機程式碼尚未推送至 GitHub，應於狀態說明中明確區分「已部署」與「本機待提交」。
