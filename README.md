# FitLog v1 — 個人健身紀錄 Web App

FitLog 是一個免費、手機優先的靜態網頁 App，設計用於 GitHub Pages。第一版不需要登入、不需要付費 API，也不需要自己租伺服器。

## 功能
- 日期式訓練紀錄
- 內建健身動作圖鑑（中英文名稱、肌群、器材類型、示意圖）
- 搜尋與肌群篩選
- 每個動作最多三組，每組獨立記錄重量（kg）與次數
- 自訂動作、動作備註
- 訓練歷史、查看、編輯日期、刪除紀錄
- 匯出 JSON 完整備份、匯出 CSV、JSON 還原
- 使用 IndexedDB 儲存於目前瀏覽器

## 重要資料說明
- 訓練資料存在目前裝置的瀏覽器，不會自動同步至其他裝置。
- 清除瀏覽器資料、使用無痕模式、移除瀏覽器設定檔或裝置故障，都可能導致本機資料遺失。
- 請定期到「資料管理」匯出 JSON，並把檔案存到安全的位置。
- CSV 適合試算表查看；JSON 才是完整還原用備份。
- 圖鑑圖片是 App 內建的肌群／動作示意插畫，不是每個動作的精確教學照片。後續可以逐步換成有合法授權的真實動作圖片。

## 在 GitHub Pages 發布
1. 登入 GitHub，建立一個新的 repository，例如 `fitlog`.
2. 將 `index.html`、`styles.css`、`app.js` 和 `README.md` 上傳至 repository 根目錄。
3. 開啟 repository 的 **Settings → Pages**。
4. 在 **Build and deployment** 選擇 **Deploy from a branch**。
5. Branch 選 `main`，資料夾選 `/ (root)`，按 **Save**。
6. 等待部署完成後，GitHub Pages 會顯示網站網址，通常形式為 `https://你的帳號.github.io/fitlog/`。
7. 用手機開啟該網址。iPhone 可在 Safari 的分享選單選「加入主畫面」；Android Chrome 可從選單選「加到主畫面」或安裝（選項依裝置而異）。

## 更新網站
在 GitHub 編輯或上傳更新後，Pages 會重新部署。一般程式更新不會主動刪除 IndexedDB 資料；但如果未來改變資料結構，應先匯出 JSON 備份並測試還原流程。

## 本機測試
直接開啟 `index.html` 通常可用於基本預覽，但某些瀏覽器對本機檔案的 IndexedDB 行為不同。建議透過 GitHub Pages 或本機 HTTP 靜態伺服器測試。
