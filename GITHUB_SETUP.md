# GitHub Pages 架設（秋菟）

1. 登入 https://github.com/r3111453 ，建立 Public repository，建議名稱 `EmberExpedition`（此名稱尚未確認存在）。
2. 解壓 GitHub 部署包。將 index.html、css、js、assets、README.md、CHANGELOG.md、LICENSE.txt、GITHUB_SETUP.md、.nojekyll、.github 等內容上傳至 main 分支根目錄，不要上傳 ZIP 或外層資料夾。若網頁上傳忽略隱藏檔，可使用 GitHub 的 Create new file 建立 `.nojekyll`（空白）與 `.github/ISSUE_TEMPLATE/bug_report.md`。
3. Settings → General → Features 確認 Issues 啟用。Settings → Pages → Deploy from a branch → main → /(root) → Save。
4. 等待部署成功，在 Pages 設定查看實際網址。預計 https://r3111453.github.io/EmberExpedition/ 。
5. 開啟網址，建立測試角色、攻擊、存檔、重新整理、匯出及匯入；手機也請測試。版本／社群內檢查 Discord 與 Issues 入口。
6. 如使用其他 repository 名稱，請修改 index.html 的 og:image 及 js/game.js 的 Issues URL。若未啟用 Issues，玩家仍可使用 Discord。
7. 更新時維持同一網站 origin 和存檔 key；更新 index.html 的 CSS/JS `?v=` 版本值，避免舊快取。不同 repository 路徑但同一 github.io 網域可能共用 localStorage，勿同時部署不同遊戲測試版使用同一存檔 key。更新前提醒玩家匯出 JSON；本機 file:// 存檔需手動匯入。

無需密碼、Token、後端、資料庫或 GitHub Actions 自訂工作流程。未替你登入或部署；網址須等實際部署才會生效。GitHub 公開 repo 可被檢視及依平台條款 fork，限制再發布並不等於技術上防止複製。
