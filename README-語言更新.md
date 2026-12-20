# FitLog 語言切換更新

此更新檔為 FitLog v1 的語言切換補丁，新增繁體中文／英文切換按鈕，並將選擇存在瀏覽器 localStorage。

## 套用方式

1. 將 `localization.js` 上傳到 GitHub repository 根目錄，與 `index.html`、`app.js` 放在同一層。
2. 編輯 `index.html`，找到原本最底部的：
   ```html
   <script src="app.js"></script>
   ```
3. 在它後面新增：
   ```html
   <script src="localization.js"></script>
   ```
4. Commit changes，等待 GitHub Pages 更新。
5. 重新整理網站，右上角會出現 `EN`／`中` 語言切換按鈕。

## 說明

- 預設語言為繁體中文。
- 點擊 `EN` 切換英文；英文介面點擊 `中` 回到繁體中文。
- 語言偏好儲存在目前瀏覽器，不會影響 IndexedDB 裡的訓練資料。
- 這是針對 FitLog v1 DOM 的相容性補丁。由於原版動態畫面文字會在互動時重新產生，補丁使用 DOM 觀察方式處理動態內容；若日後大幅改寫頁面，建議將翻譯字典整合進主程式的正式 i18n 架構。
