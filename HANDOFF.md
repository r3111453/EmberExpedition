# 餘燼遠征 v2.9 開發接續
此 ZIP 是開發快照，不是最終成品。解壓後在現有原始碼上繼續，不要從 v2.2 重建。以檔案庫「餘燼遠征.txt」v2.9 規格及本工程 CHANGELOG.md 為準。所有已定案規格不再詢問。
入口 index.html；css/game.css；js/data.js；js/game.js。離線原生 JS，無外部依賴。最終名稱 EmberExpedition_v2_9_FULL_GAME.zip。
本快照包含截至職業裝備推薦及常駐活動的累積修改。兩份 JS 已通過 Node 語法檢查，不等於瀏覽器驗收。舊 README、PROJECT_STATUS、TEST_REPORT 可能落後於 CHANGELOG。
下一步：戰鬥事件明細、全介面一致性（尤其 +X）、逐項對照 v2.9 規格補缺、整合及瀏覽器測試、最終封裝。不要宣稱未驗證功能已完成。每次重要修改後建立新完整工程快照，保留原始碼與交接文件。

CHECKPOINT_02：戰鬥明細部分完善；下一步全介面一致性及剩餘規格整合。

CHECKPOINT_03：強化名稱同步補強。下一步：逐項核對剩餘規格、介面及瀏覽器驗證。

CHECKPOINT_04：新增背包品質及職業推薦排序。瀏覽器測試逾時，仍須驗證。下一步：出售／分解保護、倉庫及剩餘規格。

最新接續：CHECKPOINT_05；倉庫120格，出售半價，分解返還鐵礦；尚待瀏覽器驗證及批次操作。

最新備份：CHECKPOINT_06。已加入批次出售分解及倉庫堆疊；下一步技能配置預設、新手教學及導航。尚未瀏覽器驗證。

最新備份 CHECKPOINT_07：技能順序預設已加入；下一步新手教學、任務導航及整合驗證。

CHECKPOINT_08：新增可跳過、重開的五步指南與任務追蹤、地圖導航。語法通過，尚未瀏覽器驗證。

CHECKPOINT_09：統一休息與移動安全判定、休息按鈕狀態、任務導航禁用、裝備索引防護、主面板總屬性。語法檢查通過；尚未瀏覽器驗證。

CHECKPOINT_10：輪迴與地城獎勵修正。每輪永久屬性點5、成長額度12（沿用既有公式），保留技能及天賦；待平衡與瀏覽器驗證。下一步屬性來源明細及物品顯示統一。

CHECKPOINT_11：屬性來源明細直接取自 playerStats 同一計算流程，包含裝備、寶石、強化、夥伴、套裝、公會及天賦。語法通過，未瀏覽器驗證。

最新接續：CHECKPOINT_12。共用 itemLabel/itemInfo 已加入；詳細資訊、任務獎勵及實際瀏覽器驗證仍待核對。

最新接續 CHECKPOINT_13：安全營地狀態與緊急撤退，待瀏覽器及存檔恢復驗證。
CHECKPOINT_14：主存檔與獨立紀錄加入版本配對；備份寫入失敗不阻止主檔寫入；保留舊版紀錄相容。未驗證瀏覽器儲存配額及斷電。

Latest checkpoint: 15. Visual loop separated from full HUD refresh (4 Hz); five stable HUD lists; thunder flash and low-quality effects. Next: browser regression, save tests, exact spec audit. No measured performance claim.

最新 CHECKPOINT_16：執行 node tests/core.cjs 可重現七項核心測試。下一步：倉庫、交易、任務與瀏覽器驗證。

CHECKPOINT_17：請優先複驗 BUG-001 至 BUG-008，並驗證天賦操作。先匯出舊版存檔，再於新版匯入。


## v2.9 最終整合（基於 CHECKPOINT_17）
- 人工回報：37/40 通過，先前八項 BUG 複驗通過；套裝、稱號、輪迴未經人工驗證。
- 修正寶石工坊重複標籤；安全狩獵關閉時不自動撤退，智慧藥水仍運作，死亡仍停止自動。
- 角色與快捷服務提供夥伴入口。收藏頁新增三個可解鎖、切換及卸下的稱號，實際連動屬性與存檔。
- 輪迴保留已取得成長額度，額外給予 12 點；既有存檔鍵不變。
- node --check js/game.js 及 node tests/core.cjs：19/19 核心測試通過。瀏覽器啟動測試逾時；新增 UI、完整實機回歸及 Windows 7 尚未驗證。
- 更新前請匯出 JSON 存檔，解壓至新資料夾並開啟 index.html，再匯入存檔。


## v2.9 修正版 R1
- BUG-011～018：中毒、死亡返回營地、存檔驗證、首領階段、技能命中、標記期限、技能效果、屬性面板更新修正。
- 匯入存檔清除舊戰鬥暫存；自動狩獵不在擊殺後同一輪額外施放技能。
- 平衡設定：中毒 3 回合、每回合初始傷害 25%；旋風斬震懾 1 回合；終結技及不屈意志在對應生命 ≤30% 時傷害 ×1.5；標記基礎 3 回合，不疊加。影步說明改為 2 回合減傷。
- 既有 19 項與新增 11 項 Node 核心測試全部通過（共 30 項）；戰鬥測試使用模擬 DOM、固定亂數及部分結算替身，並非完整瀏覽器驗收。Chromium 啟動逾時（12 秒），Windows 7 及新版介面仍未驗證。
- 存檔鍵不變；加強驗證可能拒絕缺少必要欄位的舊存檔，未全面驗證 v2.2 遷移。更新前匯出備份。

## v2.9 R2
設定新增存檔管理、重新開始（二次確認）、最近一次重置前備份匯出。重置清除主存檔、備份與兩種紀錄；備份不自動載入。核心測試 32 項通過；未進行瀏覽器實機驗證。

R3：以 R2 ZIP 為基礎。作者秋菟，GitHub r3111453，暫定 repo EmberExpedition，Discord https://discord.gg/pMu4SHqDgN 。版本資訊 releaseModal，存檔 schema 1，normalizeSettings，HTML 轉義與 CSP，手機 CSS，assets 圖示，部署教學 GITHUB_SETUP.md。保留原 key 與戰鬥數值。下一步實際部署及瀏覽器回歸。
