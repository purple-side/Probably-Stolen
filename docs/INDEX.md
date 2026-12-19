# Documentation Index

本索引僅列舉實際存在的專案知識庫文件，依任務按需讀取。

## Feature Docs

### Card Index & Localized Assets

Document:
`docs/features/card-index-and-assets.md`

Scope:
49 張攻略卡片資料結構、搜尋與雙軸篩選、收藏釘選、URL／深層連結、主題切換、精簡清單、PWA 快取與 89 個本地圖檔。

Read when:
- 修改卡片渲染、搜尋篩選、收藏、主題或深層連結
- 更新 `data/cards.json`、`data/tables.json`、`scripts/icons.js` 或 `assets/icons/`
- 調整 `sw.js` 快取或 PWA `manifest.json`

### Calculators & Recipe Planner

Document:
`docs/features/calculators-and-planner.md`

Scope:
右下角雙模式懸浮濃度換算機（`scripts/calc.js`）與 8 種原版配方・除雜逐步試算器（`scripts/planner.js`）。

Read when:
- 修改濃度換算邏輯、快捷鈕或 UI
- 新增／修正配方配比、溫度紅線、雜質處理規則或試算器互動流程
- 調整試算結果 KPI、警告條件或可勾選步驟清單

## Architecture Decisions

### ADR-001: Static Zero-Build & Localized Assets

Document:
`docs/decisions/ADR-001-static-zero-build-and-localized-assets.md`

Scope:
純靜態零建置架構、GitHub Pages 相對路徑、89 張本地圖檔／禁用卡片 SVG、系統字型與 `content-visibility: auto` 效能策略。

Read when:
- 評估是否導入框架／建置工具／外部 CDN
- 考慮變更圖片、字型或部署架構

## Worklog

Document:
`docs/worklog/INDEX.md`

Scope:
依月份歸檔的歷史變更紀錄索引（預設不於新 Session 全文載入）。

Read when:
- 追查過去修改原因、圖片替代來源、問題根因或部署歷程
