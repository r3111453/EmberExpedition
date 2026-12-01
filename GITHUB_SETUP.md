# v2.9 R7 Public Beta

新增翅膀二、三代合成；六職業轉職（Lv.20、累計首領3次）；轉職後三技能連擊，同一敵人每步15秒內命中，末擊1.5倍。自動技能優先續接連擊，等待時允許支援技能。舊存檔未有翅膀階級視為一代。

核心 VM 測試 56 項通過；未執行瀏覽器、手機、GitHub 實機驗證。以下保留 R6 歷史資料。

# v2.9 R6 Public Beta

## R6
遠征活動：惡魔廣場 Lv.10、150 金幣、180 秒、6 波；血色城堡 Lv.8、試煉券一張、240 秒、4 關（前庭、城門、守衛、救援首領）。每關一名敵人，沿用區域怪物數值，救援為擊敗末關首領的簡化形式。通關獎勵分別 350/500 金幣、混沌結晶及祝福/靈魂寶石。普通野怪生成時 2% 黃金化，黃金寶箱在遠征活動開啟，獲得當前區域卓越裝備。活動不跨重新載入保存，失敗不退費。
核心測試 52/52（新增 5 項），未執行瀏覽器實機、完整副本戰鬥或 GitHub 部署測試。

# v2.9 R5 Public Beta

- 新增卓越裝備：精英掉落裝備有 10%、首領掉落裝備有 25% 機率附帶一條卓越詞綴（攻擊 +6、防禦 +4、生命 +30、魔力 +20、暴擊屬性 +3、元素精通 +4）。非裝備掉落不適用。補領保留原詞綴。
- 鐵匠鋪新增特殊寶石強化：祝福 +0～+5 必成；靈魂 +6～+11 成功率 70%，失敗只消耗寶石；生命追加 +10，最多五次。精英及首領掉落，鎖定／收藏材料不消耗，戰鬥中不可使用。
- 維持原存檔鍵及 schema 1；新物品存檔不可保證降版。保留 R4 功能。
- 核心測試 47/47 通過，新增五項；未執行瀏覽器、手機、GitHub 部署實機測試。數值為暫定平衡。惡魔廣場及完整血色城堡尚未實作。

# v2.9 R4 Public Beta

- 更新存檔提示，維持原存檔鍵與 schema 1。
- 混沌工坊：Lv.8、精英及首領掉落混沌結晶，合成武器與試煉券，成功率 100%。
- 血色試煉：消耗入場券召喚目前區域強化首領，生命與攻擊 +25%，額外獎勵 200 金幣與混沌結晶。非原版 MU 多人限時副本。重新載入結束挑戰。
- 42 項核心測試通過（新增合成、材料保護、入場資格三項）；未進行瀏覽器實機、試煉完整戰鬥及 GitHub 部署測試。
- GitHub 更新：覆蓋同名檔案，保持原網址。R4 新物品存檔不保證可降版。

# GitHub Pages 架設（秋菟）

1. 登入 https://github.com/r3111453 ，建立 Public repository，建議名稱 `EmberExpedition`（此名稱尚未確認存在）。
2. 解壓 GitHub 部署包。將 index.html、css、js、assets、README.md、CHANGELOG.md、LICENSE.txt、GITHUB_SETUP.md、.nojekyll、.github 等內容上傳至 main 分支根目錄，不要上傳 ZIP 或外層資料夾。若網頁上傳忽略隱藏檔，可使用 GitHub 的 Create new file 建立 `.nojekyll`（空白）與 `.github/ISSUE_TEMPLATE/bug_report.md`。
3. Settings → General → Features 確認 Issues 啟用。Settings → Pages → Deploy from a branch → main → /(root) → Save。
4. 等待部署成功，在 Pages 設定查看實際網址。預計 https://r3111453.github.io/EmberExpedition/ 。
5. 開啟網址，建立測試角色、攻擊、存檔、重新整理、匯出及匯入；手機也請測試。版本／社群內檢查 Discord 與 Issues 入口。
6. 如使用其他 repository 名稱，請修改 index.html 的 og:image 及 js/game.js 的 Issues URL。若未啟用 Issues，玩家仍可使用 Discord。
7. 更新時維持同一網站 origin 和存檔 key；更新 index.html 的 CSS/JS `?v=` 版本值，避免舊快取。不同 repository 路徑但同一 github.io 網域可能共用 localStorage，勿同時部署不同遊戲測試版使用同一存檔 key。更新前提醒玩家匯出 JSON；本機 file:// 存檔需手動匯入。

無需密碼、Token、後端、資料庫或 GitHub Actions 自訂工作流程。未替你登入或部署；網址須等實際部署才會生效。GitHub 公開 repo 可被檢視及依平台條款 fork，限制再發布並不等於技術上防止複製。
