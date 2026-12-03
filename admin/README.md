R185：預設序號不需以下設定。清單獨立交付，不可上傳 GitHub。以下為選用的自訂長序號功能。

# 活動序號管理（Node.js 18+）
首次設定：在遊戲目錄執行 `node admin/codes.cjs init ../ember-private.pem`，將輸出的公開 JWK JSON 取代 js/game.js 中 `ACTIVITY_PUBLIC_KEY = null` 的 null。私鑰放在遊戲目錄之外，絕不公開。首次設定後部署遊戲；修改 game.js 後需更新 HTML 與 sw.js 中 game.js 的版本雜湊（可執行 `node admin/refresh.cjs`）。
發放：`node admin/codes.cjs issue ../ember-private.pem 2027-01-01T00:00:00+08:00 5000 2`，將輸出完整序號貼到 Discord。後續發放不用更新遊戲。每份存檔限領一次，無法防止回溯、修改存檔、修改系統時間，亦無全服限量或撤銷。HTTPS 或支援 Web Crypto 的本機環境才可兌換。
