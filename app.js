/* FitLog v1 — local-first fitness tracker */
const DB_NAME = 'fitlog-db';
const DB_VERSION = 1;
const STORE = 'state';
const STATE_KEY = 'main';
const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now().toString(36) + Math.random().toString(36).slice(2));
const builtInExercises = [
 ['chest-press','坐姿胸推機','Chest Press','胸部','器械','推胸肌群'],
 ['db-bench','啞鈴臥推','Dumbbell Bench Press','胸部','啞鈴','胸部自由重量訓練'],
 ['incline-db','上斜啞鈴臥推','Incline Dumbbell Press','胸部','啞鈴','上胸訓練'],
 ['pec-deck','蝴蝶機夾胸','Pec Deck Fly','胸部','器械','胸部孤立訓練'],
 ['push-up','伏地挺身','Push-up','胸部','自重','自體重量推的動作'],
 ['lat-pulldown','滑輪下拉','Lat Pulldown','背部','滑輪','背闊肌下拉動作'],
 ['seated-row','坐姿划船','Seated Cable Row','背部','滑輪','水平拉的背部訓練'],
 ['one-arm-row','單手啞鈴划船','One-arm Dumbbell Row','背部','啞鈴','單側背部訓練'],
 ['assisted-pullup','輔助引體向上','Assisted Pull-up','背部','器械','垂直拉的背部訓練'],
 ['back-extension','背部伸展','Back Extension','背部','自重','下背伸展動作'],
 ['shoulder-press','肩推機','Shoulder Press','肩部','器械','肩部推舉'],
 ['lateral-raise','啞鈴側平舉','Dumbbell Lateral Raise','肩部','啞鈴','肩部側束訓練'],
 ['rear-delt','反向蝴蝶機','Reverse Pec Deck','肩部','器械','肩後束訓練'],
 ['leg-press','腿推機','Leg Press','腿部','器械','股四頭肌與臀部訓練'],
 ['leg-extension','腿伸展機','Leg Extension','腿部','器械','股四頭肌孤立訓練'],
 ['leg-curl','腿彎舉機','Leg Curl','腿部','器械','腿後側訓練'],
 ['goblet-squat','高腳杯深蹲','Goblet Squat','腿部','啞鈴','深蹲動作'],
 ['calf-raise','提踵','Calf Raise','腿部','器械','小腿訓練'],
 ['hip-thrust','臀推','Hip Thrust','臀部','槓鈴','臀部伸展訓練'],
 ['glute-kickback','滑輪後踢腿','Cable Glute Kickback','臀部','滑輪','臀部孤立訓練'],
 ['biceps-curl','啞鈴二頭彎舉','Dumbbell Biceps Curl','手臂','啞鈴','肱二頭肌訓練'],
 ['hammer-curl','槌式彎舉','Hammer Curl','手臂','啞鈴','手臂與前臂訓練'],
 ['triceps-pushdown','滑輪三頭下壓','Triceps Pushdown','手臂','滑輪','肱三頭肌訓練'],
 ['triceps-extension','啞鈴過頭三頭伸展','Overhead Triceps Extension','手臂','啞鈴','肱三頭肌伸展'],
 ['plank','平板支撐','Plank','核心','自重','核心穩定訓練'],
 ['crunch','捲腹','Crunch','核心','自重','腹部訓練'],
 ['dead-bug','死蟲式','Dead Bug','核心','自重','核心穩定訓練'],
 ['romanian-deadlift','羅馬尼亞硬舉','Romanian Deadlift','腿部','槓鈴','臀腿後側訓練'],
 ['barbell-squat','槓鈴深蹲','Barbell Squat','腿部','槓鈴','複合式下肢訓練'],
 ['deadlift','硬舉','Deadlift','全身','槓鈴','全身複合式訓練']
].map(([id,name,english,muscle,type,notes])=>({id,name,english,muscle,type,notes,builtin:true,defaultUnit:type==='自重'?'none':'kg'}));

let state = { exercises: [], workouts: [] };
let db;
let useFallbackStorage = false;
let currentPage = 'workout';
let exerciseMuscleFilter = '全部';
let pickerMuscleFilter = '全部';
let pickerMode = 'add';
let editingWorkoutId = null;
let toastTimer;

function openDB(){
 return new Promise((resolve,reject)=>{
  if(!('indexedDB' in window)){reject(new Error('此瀏覽器不支援 IndexedDB'));return;}
  const req=indexedDB.open(DB_NAME,DB_VERSION);
  req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains(STORE))d.createObjectStore(STORE);};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
function dbGet(){
 return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readonly');const r=tx.objectStore(STORE).get(STATE_KEY);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
}
function dbPut(value){
 return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(value,STATE_KEY);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});
}
async function persist(){
 try{
  if(useFallbackStorage || !db){localStorage.setItem('fitlog-fallback',JSON.stringify(state));}
  else{await dbPut(state);}
  $('#saveStatus').textContent='✓ 已自動儲存於這台裝置的瀏覽器。';renderStats();
 }catch(e){toast('儲存失敗，請立即匯出備份。');console.error(e);}
}
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2600);}
function showModal(id){$('#'+id).classList.remove('hidden');document.body.style.overflow='hidden';}
function hideModal(id){$('#'+id).classList.add('hidden');if(!$$('.modal-backdrop:not(.hidden)').length)document.body.style.overflow='';}
function setPage(page){
 currentPage=page;
 $$('.tab').forEach(b=>b.classList.toggle('active',b.dataset.page===page));
 $$('.page').forEach(p=>p.classList.toggle('active',p.id==='page-'+page));
 const labels={workout:['今日訓練','WORKOUT LOG','每一組都算數。'],exercises:['動作圖鑑','EXERCISE POOL','找到動作，加入你的訓練。'],history:['訓練歷史','TRAINING HISTORY','每一次訓練，都值得被記錄。'],data:['資料管理','YOUR DATA','妥善備份，保護訓練成果。']};
 $('#pageTitle').textContent=labels[page][0];$('#todayEyebrow').textContent=labels[page][1];$('#pageSubtitle').textContent=labels[page][2];
 if(page==='workout')renderWorkout();if(page==='exercises')renderExerciseGrid();if(page==='history')renderHistory();if(page==='data')renderStats();
 window.scrollTo({top:0,behavior:'smooth'});
}
function getExercise(id){return state.exercises.find(e=>e.id===id)||{id,name:'已刪除的動作',english:'',muscle:'其他',type:'其他',defaultUnit:'kg'};}
function normalizeState(){state.exercises.forEach(ex=>{if(!['kg','lb','none'].includes(ex.defaultUnit))ex.defaultUnit=ex.type==='自重'?'none':'kg';});state.workouts.forEach(w=>(w.exercises||[]).forEach(item=>{const ex=getExercise(item.exerciseId);item.unit=['kg','lb','none'].includes(item.unit)?item.unit:(ex.defaultUnit||'kg');(item.sets||[]).forEach(s=>{if(!['kg','lb'].includes(s.unit))s.unit=item.unit==='none'?'kg':item.unit;});}));}
function workoutForDate(date){return state.workouts.find(w=>w.date===date);}
function getOrCreateWorkout(date){
 let w=workoutForDate(date);if(!w){w={id:uid(),date,exercises:[],createdAt:new Date().toISOString()};state.workouts.push(w);}return w;
}
function fmtDate(date){if(!date)return '';const [y,m,d]=date.split('-');return `${y}/${m}/${d}`;}
function exerciseArt(ex){
 const group=ex.muscle||'全身';
 const accent=({胸部:'#dcebe2',背部:'#e1e8f3',肩部:'#f5e8d7',腿部:'#e8e2f5',手臂:'#f5e1e1',核心:'#e0eef0',臀部:'#f2e2ed',全身:'#e6ece7'}[group]||'#e6ece7');
 const glyph=({胸部:'↔',背部:'↕',肩部:'↑',腿部:'⇵',手臂:'⌁',核心:'◎',臀部:'◉',全身:'✦'}[group]||'✦');
 return `<div class="exercise-art" role="img" aria-label="${esc(ex.name)}示意圖"><svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="120" height="90" rx="14" fill="${accent}"/><circle cx="60" cy="24" r="8" fill="#789286"/><path d="M60 33 L60 55 M60 38 L43 48 L34 38 M60 38 L77 48 L86 38 M60 55 L47 72 M60 55 L73 72" fill="none" stroke="#789286" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 63h22 M75 63h22" stroke="#173f35" stroke-width="4" stroke-linecap="round"/><rect x="20" y="57" width="5" height="12" rx="2" fill="#173f35"/><rect x="43" y="57" width="5" height="12" rx="2" fill="#173f35"/><rect x="72" y="57" width="5" height="12" rx="2" fill="#173f35"/><rect x="95" y="57" width="5" height="12" rx="2" fill="#173f35"/><circle cx="99" cy="18" r="12" fill="#fff" opacity=".8"/><text x="99" y="23" text-anchor="middle" font-size="15" font-weight="700" fill="#245a4b">${glyph}</text></svg></div>`;
}
function renderWorkout(){
 const date=$('#workoutDate').value||todayISO();const w=workoutForDate(date);const list=w?.exercises||[];
 $('#workoutCount').textContent=`${list.length} 個動作`;
 $('#workoutEmpty').classList.toggle('hidden',list.length>0);
 $('#workoutExercises').innerHTML=list.map((item,index)=>{
  const ex=getExercise(item.exerciseId);const sets=(item.sets||[]).slice(0,3);
  return `<article class="workout-card" data-workout-exercise="${esc(item.id)}"><div class="workout-card-head">${exerciseArt(ex)}<div class="workout-card-info"><h3>${esc(ex.name)}</h3><p class="english-name">${esc(ex.english||'')}</p><div class="tag-row"><span class="tag">${esc(ex.muscle)}</span><span class="tag">${esc(ex.type)}</span></div><label class="unit-control">本次單位 <select data-item-unit="${esc(item.id)}"><option value="kg" ${(item.unit||ex.defaultUnit||"kg")==="kg"?"selected":""}>kg</option><option value="lb" ${(item.unit||ex.defaultUnit||"kg")==="lb"?"selected":""}>lb</option><option value="none" ${(item.unit||ex.defaultUnit||"kg")==="none"?"selected":""}>不記重量</option></select></label></div><div class="card-menu"><button class="tiny-button" title="移除動作" aria-label="移除${esc(ex.name)}" data-remove-workout-exercise="${esc(item.id)}">×</button></div></div><div class="sets-table"><div class="sets-header"><span>組別</span><span>重量（${item.unit||ex.defaultUnit||"kg"}）</span><span>次數</span><span></span></div>${[0,1,2].map(i=>{const s=sets[i]||{weight:'',reps:''};const active=i<sets.length;return `<div class="set-row"><span class="set-number">${i+1}</span><input type="number" min="0" max="9999" step="0.5" inputmode="decimal" placeholder="${active?(item.unit||ex.defaultUnit||"kg"):"—"}" aria-label="${esc(ex.name)}第${i+1}組重量${item.unit||ex.defaultUnit||"kg"}" data-set-field="weight" data-set-index="${i}" data-item-id="${esc(item.id)}" value="${active?esc(s.weight??''):''}" ${active?'':'disabled'}><input type="number" min="0" max="999" step="1" inputmode="numeric" placeholder="${active?'次數':'—'}" aria-label="${esc(ex.name)}第${i+1}組次數" data-set-field="reps" data-set-index="${i}" data-item-id="${esc(item.id)}" value="${active?esc(s.reps??''):''}" ${active?'':'disabled'}><button class="remove-set" title="清除此組" aria-label="清除第${i+1}組" data-clear-set="${esc(item.id)}" data-set-index="${i}" ${active?'':'disabled'}>×</button></div>`;}).join('')}<div class="set-actions"><button class="add-set" data-add-set="${esc(item.id)}" ${sets.length>=3?'disabled':''}>＋ 新增一組（${sets.length}/3）</button><span class="set-help">最多 3 組</span></div><input class="exercise-notes" type="text" maxlength="200" placeholder="動作備註（選填）" aria-label="${esc(ex.name)}備註" data-item-notes="${esc(item.id)}" value="${esc(item.notes||'')}"></div></article>`;
 }).join('');
}
function updateSet(itemId,index,field,value){
 const w=workoutForDate($('#workoutDate').value||todayISO());if(!w)return;const item=w.exercises.find(e=>e.id===itemId);if(!item)return;
 while(item.sets.length<=index)item.sets.push({weight:'',reps:''});
 if(index>2)return;item.sets[index][field]=value;persist();
}
function addExerciseToWorkout(exerciseId){
 const date=$('#workoutDate').value||todayISO();const w=getOrCreateWorkout(date);
 if(w.exercises.some(e=>e.exerciseId===exerciseId)){toast('這個動作已在今天的訓練中');return;}
 const ex=getExercise(exerciseId);const unit=ex.defaultUnit||'kg';w.exercises.push({id:uid(),exerciseId,unit,sets:[{weight:'',unit:unit==='none'?'kg':unit,reps:''}],notes:''});persist();renderWorkout();hideModal('exercisePickerModal');setPage('workout');toast('已加入訓練');
}
function openPicker(mode='add'){pickerMode=mode;$('#pickerSearch').value='';pickerMuscleFilter='全部';$$('#pickerFilters .filter-chip').forEach(b=>b.classList.toggle('selected',b.dataset.muscle==='全部'));renderPicker();showModal('exercisePickerModal');setTimeout(()=>$('#pickerSearch').focus(),100);}
function renderPicker(){
 const q=$('#pickerSearch').value.trim().toLowerCase();
 const items=state.exercises.filter(e=>(pickerMuscleFilter==='全部'||e.muscle===pickerMuscleFilter)&&[e.name,e.english,e.muscle,e.type].join(' ').toLowerCase().includes(q));
 $('#pickerList').innerHTML=items.map(ex=>`<button class="picker-item" data-pick-exercise="${esc(ex.id)}">${exerciseArt(ex)}<span class="picker-item-info"><strong>${esc(ex.name)}</strong><small>${esc(ex.english||'')}${ex.english?' · ':''}${esc(ex.muscle)} · ${esc(ex.type)}</small></span><span class="plus">＋</span></button>`).join('')||'<div class="empty-state"><h3>找不到這個動作</h3><p>試試其他關鍵字，或建立自訂動作。</p></div>';
}
function renderExerciseGrid(){
 const q=$('#exerciseSearch').value.trim().toLowerCase();
 const items=state.exercises.filter(e=>(exerciseMuscleFilter==='全部'||e.muscle===exerciseMuscleFilter)&&[e.name,e.english,e.muscle,e.type].join(' ').toLowerCase().includes(q));
 $('#exerciseCount').textContent=`${state.exercises.length} 個動作`;
 $('#exerciseGrid').innerHTML=items.map(ex=>`<article class="exercise-card">${exerciseArt(ex)}<div class="exercise-card-body"><h3>${esc(ex.name)}</h3><p class="english-name">${esc(ex.english||'自訂動作')}</p><div class="tag-row"><span class="tag">${esc(ex.muscle)}</span><span class="tag">${esc(ex.type)}</span></div><label class="unit-control">預設重量單位 <select data-exercise-unit="${esc(ex.id)}"><option value="kg" ${(ex.defaultUnit||"kg")==="kg"?"selected":""}>kg</option><option value="lb" ${(ex.defaultUnit||"kg")==="lb"?"selected":""}>lb</option><option value="none" ${(ex.defaultUnit||"kg")==="none"?"selected":""}>不記重量</option></select></label><button class="secondary-button" data-pick-exercise="${esc(ex.id)}">＋ 加入訓練</button></div></article>`).join('')||'<div class="empty-state"><h3>沒有符合的動作</h3><p>試試其他關鍵字，或建立自己的動作。</p></div>';
}
function renderHistory(){
 const month=$('#historySearch').value;const workouts=[...state.workouts].filter(w=>!month||w.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date));
 const totalSets=workouts.reduce((n,w)=>n+w.exercises.reduce((s,e)=>s+(e.sets||[]).filter(x=>x.weight!==''||x.reps!=='').length,0),0);
 $('#historySummary').innerHTML=`<div class="summary-box"><strong>${workouts.length}</strong><span>訓練天數</span></div><div class="summary-box"><strong>${workouts.reduce((n,w)=>n+w.exercises.length,0)}</strong><span>動作紀錄數</span></div><div class="summary-box"><strong>${totalSets}</strong><span>已填寫組數</span></div>`;
 $('#historyEmpty').classList.toggle('hidden',workouts.length>0);
 $('#historyList').innerHTML=workouts.map(w=>{
  const sets=w.exercises.reduce((n,e)=>n+(e.sets||[]).filter(s=>s.weight!==''||s.reps!=='').length,0);
  return `<article class="history-card"><div class="history-card-head"><div><h3>${fmtDate(w.date)}</h3><p class="history-meta">${w.exercises.length} 個動作 · ${sets} 組已填寫</p></div><div class="history-actions"><button class="tiny-button" title="編輯日期" aria-label="編輯日期" data-edit-workout="${esc(w.id)}">✎</button><button class="tiny-button" title="刪除整筆訓練" aria-label="刪除整筆訓練" data-delete-workout="${esc(w.id)}">×</button></div></div><div class="history-detail">${w.exercises.map(item=>{const ex=getExercise(item.exerciseId);const filled=(item.sets||[]).filter(s=>s.weight!==''||s.reps!=='');const detail=filled.length?filled.map((s,i)=>`第${i+1}組 ${s.weight!==''?esc(s.weight)+' '+(s.unit||item.unit||ex.defaultUnit||'kg'):'—'} × ${s.reps!==''?esc(s.reps)+' 下':'—'}`).join('　·　'):'尚未填寫組數';return `<div class="history-exercise">${exerciseArt(ex)}<div><strong>${esc(ex.name)}</strong><small>${detail}</small></div></div>`;}).join('')||'<p class="muted">這天尚未加入動作。</p>'}<button class="secondary-button" data-open-date="${esc(w.date)}">查看／編輯這天的訓練</button></div></article>`;
 }).join('');
}
function renderStats(){
 const sets=state.workouts.reduce((n,w)=>n+w.exercises.reduce((s,e)=>s+(e.sets||[]).filter(x=>x.weight!==''||x.reps!=='').length,0),0);
 $('#dataStats').textContent=`目前裝置：${state.exercises.length} 個動作 · ${state.workouts.length} 天訓練紀錄 · ${sets} 組已填寫`;
}
function openCustomExercise(){ $('#customExerciseForm').reset();showModal('customExerciseModal');setTimeout(()=>$('#customName').focus(),100);}
function downloadFile(filename,content,type){
 const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportJSON(){
 const payload={app:'FitLog',version:1,exportedAt:new Date().toISOString(),exercises:state.exercises,workouts:state.workouts};
 downloadFile(`fitlog-backup-${todayISO()}.json`,JSON.stringify(payload,null,2),'application/json;charset=utf-8');toast('已匯出 JSON 完整備份');
}
function csvCell(v){return '"'+String(v??'').replace(/"/g,'""')+'"';}
function exportCSV(){
 const rows=[['日期','動作名稱','英文名稱','肌群','器材','組別','重量','單位','次數','動作備註']];
 [...state.workouts].sort((a,b)=>a.date.localeCompare(b.date)).forEach(w=>w.exercises.forEach(item=>{
  const ex=getExercise(item.exerciseId);(item.sets||[]).forEach((s,i)=>rows.push([w.date,ex.name,ex.english,ex.muscle,ex.type,i+1,s.weight,s.unit||item.unit||ex.defaultUnit||'kg',s.reps,item.notes||'']));
 }));
 const csv='\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
 downloadFile(`fitlog-workouts-${todayISO()}.csv`,csv,'text/csv;charset=utf-8');toast('已匯出 CSV 訓練紀錄');
}
async function importJSON(file){
 if(!file)return;
 try{
  const raw=JSON.parse(await file.text());
  if(!raw||!Array.isArray(raw.exercises)||!Array.isArray(raw.workouts))throw new Error('格式不正確');
  if(!confirm(`將匯入 ${raw.exercises.length} 個動作、${raw.workouts.length} 天訓練紀錄，並取代目前裝置的資料。建議先匯出目前備份。要繼續嗎？`))return;
  const validExercises=raw.exercises.filter(e=>e&&typeof e.id==='string'&&typeof e.name==='string');
  const validWorkouts=raw.workouts.filter(w=>w&&typeof w.date==='string'&&Array.isArray(w.exercises)).map(w=>({...w,exercises:w.exercises.map(item=>({...item,sets:Array.isArray(item.sets)?item.sets.slice(0,3):[]}))}));
  state={exercises:validExercises,workouts:validWorkouts};normalizeState();await persist();renderAll();toast('備份還原成功');
 }catch(e){alert('無法匯入這個檔案。請確認它是 FitLog 匯出的 JSON 備份。');}
 finally{$('#importJsonInput').value='';}
}
function renderAll(){renderWorkout();renderExerciseGrid();renderHistory();renderStats();}
async function init(){
 try{db=await openDB();const saved=await dbGet();if(saved&&Array.isArray(saved.exercises)&&Array.isArray(saved.workouts)){state=saved;normalizeState();}else{state={exercises:builtInExercises,workouts:[]};await persist();}}
 catch(e){console.warn(e);useFallbackStorage=true;try{const saved=JSON.parse(localStorage.getItem('fitlog-fallback')||'null');if(saved){state=saved;normalizeState();}else state={exercises:builtInExercises,workouts:[]};toast('目前使用瀏覽器備援儲存，請定期匯出備份。');}catch(_){state={exercises:builtInExercises,workouts:[]};}}
 $('#workoutDate').value=todayISO();renderAll();
}

document.addEventListener('click',async e=>{
 const tab=e.target.closest('[data-page]');if(tab){setPage(tab.dataset.page);return;}
 const close=e.target.closest('[data-close]');if(close){hideModal(close.dataset.close);return;}
 const pick=e.target.closest('[data-pick-exercise]');if(pick){addExerciseToWorkout(pick.dataset.pickExercise);return;}
 const addSet=e.target.closest('[data-add-set]');if(addSet){const w=workoutForDate($('#workoutDate').value||todayISO());const item=w?.exercises.find(x=>x.id===addSet.dataset.addSet);if(item&&item.sets.length<3){item.sets.push({weight:'',reps:''});await persist();renderWorkout();}return;}
 const clearSet=e.target.closest('[data-clear-set]');if(clearSet){const w=workoutForDate($('#workoutDate').value||todayISO());const item=w?.exercises.find(x=>x.id===clearSet.dataset.clearSet);const i=Number(clearSet.dataset.setIndex);if(item&&item.sets[i]){if(i===item.sets.length-1)item.sets.pop();else item.sets[i]={weight:'',reps:''};await persist();renderWorkout();}return;}
 const remove=e.target.closest('[data-remove-workout-exercise]');if(remove){if(!confirm('要從這天的訓練中移除這個動作嗎？'))return;const w=workoutForDate($('#workoutDate').value||todayISO());if(w){w.exercises=w.exercises.filter(x=>x.id!==remove.dataset.removeWorkoutExercise);await persist();renderWorkout();}return;}
 const del=e.target.closest('[data-delete-workout]');if(del){if(!confirm('確定刪除這一天的整筆訓練紀錄？此操作無法復原，建議先備份。'))return;state.workouts=state.workouts.filter(w=>w.id!==del.dataset.deleteWorkout);await persist();renderHistory();toast('已刪除訓練紀錄');return;}
 const edit=e.target.closest('[data-edit-workout]');if(edit){editingWorkoutId=edit.dataset.editWorkout;const w=state.workouts.find(x=>x.id===editingWorkoutId);if(w){$('#editWorkoutDate').value=w.date;showModal('editWorkoutModal');}return;}
 const openDate=e.target.closest('[data-open-date]');if(openDate){$('#workoutDate').value=openDate.dataset.openDate;setPage('workout');return;}
 const filter=e.target.closest('#muscleFilters [data-muscle]');if(filter){exerciseMuscleFilter=filter.dataset.muscle;$$('#muscleFilters .filter-chip').forEach(b=>b.classList.toggle('selected',b===filter));renderExerciseGrid();return;}
 const pfilter=e.target.closest('#pickerFilters [data-muscle]');if(pfilter){pickerMuscleFilter=pfilter.dataset.muscle;$$('#pickerFilters .filter-chip').forEach(b=>b.classList.toggle('selected',b===pfilter));renderPicker();return;}
 if(e.target.closest('#addExerciseBtn')){openPicker('add');return;}
 if(e.target.closest('#customExerciseBtn')||e.target.closest('#pickerCreateBtn')){hideModal('exercisePickerModal');openCustomExercise();return;}
 if(e.target.closest('#backupTopBtn')){setPage('data');return;}
 if(e.target.closest('#exportJsonBtn')){exportJSON();return;}
 if(e.target.closest('#exportCsvBtn')){exportCSV();return;}
 if(e.target.closest('#clearDataBtn')){if(confirm('確定清除這台裝置上的所有 FitLog 資料？此操作無法復原。請先確認已備份。')){state={exercises:builtInExercises,workouts:[]};await persist();renderAll();toast('已清除訓練紀錄，自訂動作也已移除。');}return;}
});
document.addEventListener('input',e=>{
 if(e.target.matches('[data-exercise-unit]')){const ex=getExercise(e.target.dataset.exerciseUnit);ex.defaultUnit=e.target.value;persist();renderExerciseGrid();toast('已更新動作預設單位');}
 if(e.target.matches('[data-item-unit]')){const w=workoutForDate($('#workoutDate').value||todayISO());const item=w?.exercises.find(x=>x.id===e.target.dataset.itemUnit);if(item){item.unit=e.target.value;(item.sets||[]).forEach(s=>s.unit=e.target.value==='none'?'kg':e.target.value);persist();renderWorkout();}}
 if(e.target.matches('[data-set-field]')){const value=e.target.value;const num=Number(value);if(value!==''&&(!Number.isFinite(num)||num<0))return;updateSet(e.target.dataset.itemId,Number(e.target.dataset.setIndex),e.target.dataset.setField,value);}
 if(e.target.matches('[data-item-notes]')){const w=workoutForDate($('#workoutDate').value||todayISO());const item=w?.exercises.find(x=>x.id===e.target.dataset.itemNotes);if(item){item.notes=e.target.value;persist();}}
});
$('#workoutDate').addEventListener('change',()=>{renderWorkout();});
$('#exerciseSearch').addEventListener('input',renderExerciseGrid);
$('#pickerSearch').addEventListener('input',renderPicker);
$('#historySearch').addEventListener('change',renderHistory);
$('#customExerciseForm').addEventListener('submit',async e=>{
 e.preventDefault();const name=$('#customName').value.trim();if(!name)return;
 const ex={id:uid(),name,english:$('#customEnglish').value.trim(),muscle:$('#customMuscle').value,type:$('#customType').value,notes:$('#customNotes').value.trim(),builtin:false,defaultUnit:$('#customUnit').value};
 state.exercises.push(ex);await persist();hideModal('customExerciseModal');renderExerciseGrid();renderStats();toast('已新增自訂動作');
 if(pickerMode==='add'&&currentPage==='workout')addExerciseToWorkout(ex.id);
});
$('#saveWorkoutDateBtn').addEventListener('click',async()=>{
 const w=state.workouts.find(x=>x.id===editingWorkoutId);const newDate=$('#editWorkoutDate').value;if(!w||!newDate){toast('請選擇日期');return;}
 const collision=state.workouts.find(x=>x.date===newDate&&x.id!==w.id);
 if(collision){collision.exercises.push(...w.exercises);state.workouts=state.workouts.filter(x=>x.id!==w.id);}
 else w.date=newDate;
 await persist();hideModal('editWorkoutModal');renderHistory();toast('已更新訓練日期');
});
$('#importJsonInput').addEventListener('change',e=>importJSON(e.target.files?.[0]));
$$('.modal-backdrop').forEach(backdrop=>backdrop.addEventListener('click',e=>{if(e.target===backdrop)hideModal(backdrop.id);}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.modal-backdrop:not(.hidden)').forEach(m=>hideModal(m.id));});
init();
