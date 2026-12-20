/* FitLog language switcher — Traditional Chinese / English
   Add <script src="localization.js"></script> AFTER app.js in index.html.
*/
(() => {
  const KEY = "fitlog-language";
  const translations = {
    "FitLog": "FitLog",
    "你的訓練，清楚看得見": "Your training, clearly tracked",
    "WORKOUT LOG": "WORKOUT LOG",
    "EXERCISE POOL": "EXERCISE LIBRARY",
    "TRAINING HISTORY": "TRAINING HISTORY",
    "YOUR DATA": "YOUR DATA",
    "今日訓練": "Today's Workout",
    "每一組都算數。": "Every set counts.",
    "找到動作，加入你的訓練。": "Find an exercise and add it to your workout.",
    "每一次訓練，都值得被記錄。": "Every workout is worth recording.",
    "妥善備份，保護訓練成果。": "Back up your data and protect your progress.",
    "訓練": "Workout",
    "動作圖鑑": "Exercise Library",
    "歷史紀錄": "History",
    "資料管理": "Data",
    "訓練內容": "Workout Details",
    "選擇日期，記下今天完成的動作。": "Choose a date and record the exercises you completed.",
    "訓練日期": "Workout Date",
    "資料會自動儲存在這台裝置的瀏覽器。": "Your data is saved automatically in this browser on this device.",
    "已自動儲存於這台裝置的瀏覽器。": "Saved on this device.",
    "開始記錄今天的訓練": "Start logging today's workout",
    "從動作圖鑑挑選動作，再輸入每組重量和次數。": "Choose exercises from the library, then enter the weight and reps for each set.",
    "新增訓練動作": "Add Exercise",
    "選擇動作加入訓練，或建立自己的動作。": "Add an exercise to your workout or create your own.",
    "搜尋動作，例如胸推、划船": "Search exercises, e.g. chest press or row",
    "自訂": "Custom",
    "全部": "All",
    "胸部": "Chest",
    "背部": "Back",
    "肩部": "Shoulders",
    "腿部": "Legs",
    "手臂": "Arms",
    "核心": "Core",
    "臀部": "Glutes",
    "全身": "Full Body",
    "加入訓練": "Add to Workout",
    "沒有符合的動作": "No matching exercises",
    "試試其他關鍵字，或建立自己的動作。": "Try another search or create a custom exercise.",
    "按日期查看或編輯過往訓練。": "View or edit previous workouts by date.",
    "訓練天數": "Workout Days",
    "動作紀錄數": "Exercise Entries",
    "已填寫組數": "Sets Logged",
    "篩選日期": "Filter by Month",
    "還沒有訓練紀錄": "No workouts yet",
    "完成第一次訓練後，紀錄就會出現在這裡。": "Your workouts will appear here after your first session.",
    "備份是保護訓練紀錄最重要的一步。": "Backing up is the best way to protect your workout history.",
    "資料儲存位置": "Where your data is stored",
    "紀錄存在目前裝置的瀏覽器中，不會自動同步到其他手機或電腦。清除瀏覽器資料或更換裝置前，請先匯出備份。": "Your records are stored in this browser on this device and are not synced to other phones or computers. Export a backup before clearing browser data or changing devices.",
    "匯出完整備份（JSON）": "Export Full Backup (JSON)",
    "可用來還原動作資料庫與訓練紀錄": "Restore your exercise library and workout history",
    "匯出訓練紀錄（CSV）": "Export Workout History (CSV)",
    "可用 Excel、Google Sheets 開啟": "Open with Excel or Google Sheets",
    "從 JSON 還原備份": "Restore from JSON Backup",
    "匯入備份檔，取代目前的紀錄": "Import a backup and replace current data",
    "建議的備份習慣": "Recommended Backup Habit",
    "每週或每次重要訓練後匯出 JSON，存到 iCloud Drive、Google Drive 或其他你信任的位置。": "Export a JSON backup weekly or after an important workout, and save it to iCloud Drive, Google Drive, or another trusted location.",
    "清除本機所有資料": "Clear All Local Data",
    "選擇訓練動作": "Choose an Exercise",
    "新增自訂動作": "Add Custom Exercise",
    "動作名稱 *": "Exercise Name *",
    "英文名稱（選填）": "English Name (Optional)",
    "主要肌群": "Primary Muscle Group",
    "器材類型": "Equipment",
    "備註（選填）": "Notes (Optional)",
    "儲存動作": "Save Exercise",
    "編輯訓練日期": "Edit Workout Date",
    "若該日期已有紀錄，儲存時會合併到該日期。": "If a workout already exists on that date, the entries will be merged.",
    "儲存日期": "Save Date",
    "重量（kg）": "Weight (kg)",
    "預設重量單位": "Default weight unit",
    "本次單位": "Unit for this workout",
    "不記重量": "No weight",
    "次數": "Reps",
    "組別": "Set",
    "新增一組": "Add Set",
    "最多 3 組": "Up to 3 sets",
    "動作備註（選填）": "Exercise notes (optional)",
    "器械": "Machine",
    "啞鈴": "Dumbbell",
    "槓鈴": "Barbell",
    "滑輪": "Cable",
    "自重": "Bodyweight",
    "其他": "Other",
    "每一組": "Each set",
    "查看／編輯這天的訓練": "View / Edit Workout",
    "尚未填寫組數": "No sets entered",
    "已刪除的動作": "Deleted Exercise",
    "已加入訓練": "Added to workout",
    "這個動作已在今天的訓練中": "This exercise is already in today's workout",
    "找不到這個動作": "Exercise not found",
    "請選擇日期": "Please select a date",
    "已更新訓練日期": "Workout date updated",
    "已刪除訓練紀錄": "Workout deleted",
    "已新增自訂動作": "Custom exercise added",
    "已匯出 JSON 完整備份": "JSON backup exported",
    "已匯出 CSV 訓練紀錄": "Workout history exported as CSV",
    "備份還原成功": "Backup restored successfully",
    "目前使用瀏覽器備援儲存，請定期匯出備份。": "Browser fallback storage is in use. Please export backups regularly.",
    "儲存失敗，請立即匯出備份。": "Save failed. Please export a backup immediately.",
    "資料管理": "Data",
    "個動作": " exercises",
    "個動作 · ": " exercises · ",
    "組已填寫": " sets logged",
    "訓練紀錄": "Workout History",
    "自訂動作": "Custom Exercise",
    "尚未填寫組數": "No sets entered",
    "查看／編輯這天的訓練": "View / Edit Workout",
    "動作備註": "Exercise Notes",
    "重量": "Weight",
    "下": " reps",
    "公斤": " kg"
  };

  const exact = new Map(Object.entries(translations));
  const phraseRules = [
    [/^(\d+) 個動作$/, "$1 exercises"],
    [/^(\d+) 個動作 · (\d+) 組已填寫$/, "$1 exercises · $2 sets logged"],
    [/^(\d+) 組已填寫$/, "$1 sets logged"],
    [/^第(\d+)組$/, "Set $1"],
    [/^第(\d+)組 (.*) × (.*)$/, "Set $1: $2 × $3"],
    [/^第(\d+)組$/, "Set $1"],
    [/^(\d+) 天訓練紀錄$/, "$1 workout days"],
    [/^(\d+) 個動作 · (\d+) 組已填寫$/, "$1 exercises · $2 sets logged"]
  ];

  const staticSelectors = [
    ["#backupTopBtn", "Data backup"],
    ["#addExerciseBtn", "＋ Add Exercise"],
    ["#customExerciseBtn", "＋ Custom"],
    ["#pickerCreateBtn", "＋ Create Custom Exercise"],
    ["#exportJsonBtn strong", "Export Full Backup (JSON)"],
    ["#exportCsvBtn strong", "Export Workout History (CSV)"],
    ["#clearDataBtn", "Clear All Local Data"]
  ];

  let lang = localStorage.getItem(KEY) === "en" ? "en" : "zh-Hant";
  let applying = false;

  function translateText(value) {
    if (lang !== "en") return value;
    const trimmed = value.trim();
    if (!trimmed) return value;
    if (exact.has(trimmed)) return value.replace(trimmed, exact.get(trimmed));
    for (const [re, replacement] of phraseRules) {
      if (re.test(trimmed)) return value.replace(trimmed, trimmed.replace(re, replacement));
    }
    return value;
  }

  function translateTree(root) {
    if (lang !== "en" || applying) return;
    applying = true;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach(node => {
      const next = translateText(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
    });
    root.querySelectorAll?.("input,textarea,button,[aria-label],[title]").forEach(el => {
      ["placeholder", "aria-label", "title"].forEach(attr => {
        if (el.hasAttribute(attr)) {
          const v = el.getAttribute(attr);
          const t = translateText(v);
          if (t !== v) el.setAttribute(attr, t);
        }
      });
    });
    applying = false;
  }

  function setLanguage(next) {
    lang = next;
    localStorage.setItem(KEY, lang);
    // Reload lets the app rebuild all dynamic labels in a clean language state.
    location.reload();
  }

  function mountSwitcher() {
    const topbar = document.querySelector(".topbar");
    if (!topbar || document.getElementById("languageToggle")) return;
    const button = document.createElement("button");
    button.id = "languageToggle";
    button.type = "button";
    button.className = "icon-button language-toggle";
    button.title = "Switch language";
    button.setAttribute("aria-label", "Switch language");
    button.textContent = lang === "en" ? "中" : "EN";
    button.addEventListener("click", () => setLanguage(lang === "en" ? "zh-Hant" : "en"));
    const backup = document.getElementById("backupTopBtn");
    if (backup) {
      const wrap = document.createElement("div");
      wrap.className = "fitlog-top-actions";
      backup.parentNode.insertBefore(wrap, backup);
      wrap.appendChild(button);
      wrap.appendChild(backup);
    } else {
      topbar.appendChild(button);
    }
    const style = document.createElement("style");
    style.textContent = ".fitlog-top-actions{display:flex;gap:8px;align-items:center}.language-toggle{font-size:12px;font-weight:800;letter-spacing:.2px}";
    document.head.appendChild(style);
  }

  function applyLanguage() {
    document.documentElement.lang = lang === "en" ? "en" : "zh-Hant";
    mountSwitcher();
    if (lang === "en") {
      translateTree(document.body);
      const observer = new MutationObserver(records => {
        if (applying || lang !== "en") return;
        records.forEach(record => {
          record.addedNodes.forEach(node => {
            if (node.nodeType === Node.TEXT_NODE) {
              const next = translateText(node.nodeValue);
              if (next !== node.nodeValue) node.nodeValue = next;
            } else if (node.nodeType === Node.ELEMENT_NODE) {
              translateTree(node);
            }
          });
        });
      });
      observer.observe(document.body, {childList:true,subtree:true});
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyLanguage, {once:true});
  } else {
    applyLanguage();
  }
})();