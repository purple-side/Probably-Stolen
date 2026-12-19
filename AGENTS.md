# AGENTS.md

## 專案識別

- **名稱**：深空當鋪化學家圖文快速索引（*Probably Stolen* Chemist Index）
- **用途**：電子遊戲《深空當鋪：可能是偷的》化學家玩家攻略靜態網站（僅供遊戲虛構數值參考，與現實無關）。
- **部署**：GitHub Pages — `https://purple-side.github.io/Probably-Stolen/`（分支 `main` / 根目錄）。
- **階段**：持續迭代中（最新 commit `84b5e3d`，已推送 v4 互動工具至 `origin/main`）。

## Context Routing

接手任務時依序執行：

1. 取得本次任務。
2. 閱讀 `CURRENT_WORK.md` 的必要狀態與交接資訊。
3. 透過 `ARCHITECTURE.md` 取得全域架構。
4. 透過 `docs/INDEX.md` 尋找相關文件。
5. 僅讀取與本次任務相關的 feature / decision 文件。
6. 僅檢查相關的程式碼、設定及測試。
7. 必要時才以關鍵字搜尋 `docs/worklog/`。
8. 不得無條件讀取整個 repository。

已自動載入的 `AGENTS.md` 不重複透過工具讀取；若尚未指派具體任務，只需取得最小初始化資訊。

## Token 最佳化規則

- **Minimal Bootstrap**：新 Session 不預設閱讀全部文件。
- **Lazy Loading**：功能文件、歷史紀錄與大型資料檔（如 `data/cards.json`）按需讀取。
- **Semantic Navigation**：先用 `docs/INDEX.md` 與語意化目錄定位模組。
- **Targeted Search**：優先檔名、符號與關鍵字搜尋及片段讀取，避免輸出整棵目錄樹。
- **Context Reuse**：同 Session 已讀且未變更的文件不重複讀取。
- **No Redundant Documentation**：同一項知識只保留單一主要維護位置，其餘以連結引用。
- **Compact Handoff**：`CURRENT_WORK.md` 只保留現況事實、限制與下一步，不寫逐字對話。
- **Preservation Over Compression**：不得為省 Token 刪除重要架構約束、安全規則或有效決策。

## 工作規範

- 遵守 `IMPLEMENTATION.md`。
- 先檢查現有實作，再進行最小範圍修改；不順手重構無關模組。
- 優先執行與變更相關的驗證；未驗證不得宣稱測試通過。
- 不得擅自修改正式環境、GitHub 遠端設定或推送正式分支（除非使用者明確要求）。
- 不得將密碼、Token、私鑰或憑證寫入知識庫。

## 文件更新路由

| 事件 | 應更新文件 |
|---|---|
| 工作進度、未完成事項、交接 | `CURRENT_WORK.md` |
| 全域系統架構變更 | `ARCHITECTURE.md` |
| 功能行為或重要實作變更 | `docs/features/` |
| 重要且需解釋原因的長期決策 | `docs/decisions/` |
| 有歷史追蹤價值的里程碑或修正 | `docs/worklog/` |
| 文件新增、搬移或刪除 | `docs/INDEX.md` |
| Agent 執行規範變更 | `AGENTS.md` / `IMPLEMENTATION.md` |

禁止無條件更新全部文件；微小調整不必為形式而寫紀錄。

## Session Handoff

重要工作階段結束時更新 `CURRENT_WORK.md`，區分「已部署／已實作／已靜態驗證／未驗證／待處理」，並保留阻礙與下一步。

## 文件優先順序

衝突時依序採信：

1. 已驗證的現有程式碼與測試（目前實作真相）
2. `ARCHITECTURE.md` 與 `docs/features/`（已確認的預期設計）
3. `CURRENT_WORK.md`（近期工作狀態）
4. `docs/worklog/`（歷史紀錄，不得直接視為現況）

若實作與文件衝突，先確認是未完成開發、文件過期或程式缺陷，不擅自覆蓋任一方。
