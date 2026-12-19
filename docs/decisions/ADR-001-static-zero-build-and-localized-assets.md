# ADR-001: Static Zero-Build Architecture & Localized Assets

Status: Accepted
Date: 2026-12-19

## Context

本專案是《深空當鋪：可能是偷的》的輕量化玩家攻略網站，目標是零維護成本、免費託管於 GitHub Pages、快速開啟且不因外站防盜鏈或字型 CDN 拖慢載入或破圖。系統開發環境為 Windows（無安裝 `node`），且使用 GitHub Desktop 管理與部署。

## Decision

1. **零框架、零建置純靜態前端**：採用 Vanilla HTML5 + CSS3 + ES Modules + JSON + PWA Service Worker，搭配根目錄 `.nojekyll`。所有內部連結與資源一律使用 `./` 相對路徑以支援 GitHub Pages 子路徑（`/Probably-Stolen/`）。
2. **圖資全面本地化、卡片禁用 SVG**：將 89 個真實圖檔（Bilibili Wiki 原版、VCE GitHub 模組、Pen's Pipette、Chemistry101 與 YouTube 縮圖）本地存放於 `assets/icons/`（總計約 145.8 KB），移除卡片與流程圖內所有 SVG；無對應物品圖的純動作步驟改為純文字卡片。僅 UI 操作按鈕保留 5 個 SVG symbol。
3. **字型與首屏渲染優化**：移除 Google Fonts 的 `Noto Sans TC`（避免下載數 MB 繁中切片），改用系統內建黑體並僅保留輕量 `Chakra Petch`；卡片套用 `content-visibility: auto` 並以 `loading="lazy"` 延遲載入圖檔。
4. **顯式 Service Worker 快取版本控制**：`sw.js` 採 network-first 策略並透過 `CACHE_NAME`（如 `ps-chem-index-v3` → `v4`）管理更新，避免舊快取殘留。

## Consequences

- 優點：專案極度輕量（無 `node_modules` 或建置步驟）、GitHub Pages 上線後走 HTTP/2 + CDN、不依賴外站圖片穩定度、任何文字編輯器即可維護 `data/*.json`。
- 限制：沒有 TypeScript / Vite / 自動化單元測試框架；修改靜態資源後需手動遞增 `sw.js` 的 `CACHE_NAME`；新增圖片需同步維護 `assets/icons/` 與 `scripts/icons.js`。

## Related Components

- `.nojekyll`、`index.html`、`manifest.json`、`sw.js`、`styles/main.css`、`scripts/icons.js`、`assets/icons/`
