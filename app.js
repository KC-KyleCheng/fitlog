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
 ['chest-press','Chest Press','Chest Press','Chest','Machine','Chest press machine','chest-press'],
 ['db-bench','Dumbbell Bench Press','Dumbbell Bench Press','Chest','Dumbbell','Free-weight chest press','dumbbell-bench-press'],
 ['incline-db','Incline Dumbbell Press','Incline Dumbbell Press','Chest','Dumbbell','Upper chest exercise','incline-dumbbell-press'],
 ['pec-deck','Pec Deck Fly','Pec Deck Fly','Chest','Machine','Chest isolation exercise','pec-deck-fly'],
 ['push-up','Push-up','Push-up','Chest','Bodyweight','Bodyweight pushing exercise','push-up'],
 ['lat-pulldown','Lat Pulldown','Lat Pulldown','Back','Cable','Vertical pulling exercise','lat-pulldown'],
 ['seated-row','Seated Cable Row','Seated Cable Row','Back','Cable','Horizontal pulling exercise','seated-cable-row'],
 ['one-arm-row','One-arm Dumbbell Row','One-arm Dumbbell Row','Back','Dumbbell','Unilateral back exercise','one-arm-dumbbell-row'],
 ['assisted-pullup','Assisted Pull-up','Assisted Pull-up','Back','Machine','Assisted vertical pull','assisted-pull-up'],
 ['back-extension','Back Extension','Back Extension','Back','Bodyweight','Lower-back extension exercise','back-extension'],
 ['shoulder-press','Shoulder Press','Shoulder Press','Shoulders','Machine','Overhead pressing exercise','overhead-press'],
 ['lateral-raise','Dumbbell Lateral Raise','Dumbbell Lateral Raise','Shoulders','Dumbbell','Lateral deltoid exercise','dumbbell-lateral-raise'],
 ['rear-delt','Reverse Pec Deck','Reverse Pec Deck','Shoulders','Machine','Rear deltoid exercise','reverse-pec-deck'],
 ['leg-press','Leg Press','Leg Press','Legs','Machine','Quadriceps and glutes','leg-press'],
 ['leg-extension','Leg Extension','Leg Extension','Legs','Machine','Quadriceps isolation exercise','leg-extension'],
 ['leg-curl','Leg Curl','Leg Curl','Legs','Machine','Hamstring exercise','leg-curl'],
 ['goblet-squat','Goblet Squat','Goblet Squat','Legs','Dumbbell','Squat variation','goblet-squat'],
 ['calf-raise','Calf Raise','Calf Raise','Legs','Machine','Calf exercise','calf-raise'],
 ['hip-thrust','Hip Thrust','Hip Thrust','Glutes','Barbell','Hip extension exercise','hip-thrust'],
 ['glute-kickback','Cable Glute Kickback','Cable Glute Kickback','Glutes','Cable','Glute isolation exercise','cable-glute-kickback'],
 ['biceps-curl','Dumbbell Biceps Curl','Dumbbell Biceps Curl','Arms','Dumbbell','Biceps exercise','dumbbell-biceps-curl'],
 ['hammer-curl','Hammer Curl','Hammer Curl','Arms','Dumbbell','Biceps and forearm exercise','hammer-curl'],
 ['triceps-pushdown','Triceps Pushdown','Triceps Pushdown','Arms','Cable','Triceps isolation exercise','triceps-pushdown'],
 ['triceps-extension','Overhead Triceps Extension','Overhead Triceps Extension','Arms','Dumbbell','Triceps extension exercise','overhead-triceps-extension'],
 ['plank','Plank','Plank','Core','Bodyweight','Core stability exercise','plank'],
 ['crunch','Crunch','Crunch','Core','Bodyweight','Abdominal exercise','crunch'],
 ['dead-bug','Dead Bug','Dead Bug','Core','Bodyweight','Core stability exercise','dead-bug'],
 ['romanian-deadlift','Romanian Deadlift','Romanian Deadlift','Legs','Barbell','Posterior-chain exercise','romanian-deadlift'],
 ['barbell-squat','Barbell Squat','Barbell Squat','Legs','Barbell','Compound lower-body exercise','barbell-back-squat'],
 ['deadlift','Deadlift','Deadlift','Full Body','Barbell','Full-body compound exercise','deadlift']
].map(([id,name,english,muscle,type,notes])=>({id,name,english,muscle,type,notes,builtin:true,defaultUnit:type==='Bodyweight'?'none':'lb'}));

const freshState = () => ({exercises:builtInExercises.map(e=>({...e})),workouts:[],presets:[],unitsMigrated:true});
let state = { exercises: [], workouts: [], presets: [] };
let presetDraft = null;
const expandedHistory = new Set();
let db;
let useFallbackStorage = false;
let currentPage = 'workout';
let pickerMode = 'add';
let editingWorkoutId = null;
let toastTimer;

function openDB(){
 return new Promise((resolve,reject)=>{
  if(!('indexedDB' in window)){reject(new Error('IndexedDB is not supported in this browser'));return;}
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
  $('#saveStatus').textContent='✓ Automatically saved in this browser.';renderStats();
 }catch(e){toast('Save failed. Export a backup now.');console.error(e);}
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
 const labels={workout:['Today’s Workout','WORKOUT LOG','Every rep counts.'],presets:['Workout Presets','PRESETS','Build a routine once, reuse it any day.'],exercises:['Exercise Library','EXERCISE LIBRARY','Find an exercise and add it to your workout.'],history:['Workout History','TRAINING HISTORY','Every workout is worth remembering.'],data:['Your Data','YOUR DATA','Back up your data and protect your progress.']};
 $('#pageTitle').textContent=labels[page][0];$('#todayEyebrow').textContent=labels[page][1];$('#pageSubtitle').textContent=labels[page][2];
 if(page==='workout')renderWorkout();if(page==='exercises')renderExerciseGrid();if(page==='presets')renderPresets();if(page==='history')renderHistory();if(page==='data')renderStats();
 window.scrollTo({top:0,behavior:'smooth'});
}
function getExercise(id){return state.exercises.find(e=>e.id===id)||{id,name:'Deleted Exercise',english:'',muscle:'Other',type:'Other',defaultUnit:'lb'};}
const builtInEnglishById = Object.fromEntries(builtInExercises.map(ex=>[ex.id,ex]));
function normalizeState(){
 const muscleMap={'胸部':'Chest','背部':'Back','肩部':'Shoulders','腿部':'Legs','手臂':'Arms','核心':'Core','臀部':'Glutes','全身':'Full Body','其他':'Other'};
 const typeMap={'器械':'Machine','啞鈴':'Dumbbell','槓鈴':'Barbell','滑輪':'Cable','自重':'Bodyweight','其他':'Other'};
 state.exercises.forEach(ex=>{const built=builtInEnglishById[ex.id];if(built){ex.name=built.name;ex.english=built.english;ex.muscle=built.muscle;ex.type=built.type;ex.notes=built.notes;delete ex.imageId;ex.builtin=true;}else{ex.muscle=muscleMap[ex.muscle]||ex.muscle;ex.type=typeMap[ex.type]||ex.type;}});
state.exercises.forEach(ex=>{if(!['kg','lb','none'].includes(ex.defaultUnit))ex.defaultUnit=ex.type==='Bodyweight'?'none':'kg';});state.workouts.forEach(w=>(w.exercises||[]).forEach(item=>{const ex=getExercise(item.exerciseId);item.unit=['kg','lb','none'].includes(item.unit)?item.unit:(ex.defaultUnit||'kg');(item.sets||[]).forEach(s=>{if(!['kg','lb'].includes(s.unit))s.unit=item.unit==='none'?'kg':item.unit;});}));
 const knownIds=new Set(state.exercises.map(e=>e.id));
 state.presets=(Array.isArray(state.presets)?state.presets:[]).filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&Array.isArray(p.exerciseIds)).map(p=>({...p,exerciseIds:p.exerciseIds.filter(id=>knownIds.has(id))}));
 migrateDefaultUnits();
}
// One-time switch of the old kg default to lb. Exercises last logged with a kg weight stay in kg.
function migrateDefaultUnits(){
 if(state.unitsMigrated)return;
 const newestFirst=[...state.workouts].sort((a,b)=>b.date.localeCompare(a.date));
 state.exercises.forEach(ex=>{
  if(ex.defaultUnit!=='kg')return;
  let last;
  for(const w of newestFirst){last=(w.exercises||[]).find(i=>i.exerciseId===ex.id&&(i.sets||[]).some(s=>(s.weight??'')!==''));if(last)break;}
  if(!last||last.unit!=='kg')ex.defaultUnit='lb';
 });
 state.unitsMigrated=true;
}
function workoutForDate(date){return state.workouts.find(w=>w.date===date);}
function getOrCreateWorkout(date){
 let w=workoutForDate(date);if(!w){w={id:uid(),date,exercises:[],createdAt:new Date().toISOString()};state.workouts.push(w);}return w;
}
function fmtDate(date){if(!date)return '';const [y,m,d]=date.split('-');return `${y}/${m}/${d}`;}
function exerciseArt(ex){
 const alt=esc(ex.name);
 if(ex.imageData)return `<div class="exercise-art"><img src="${ex.imageData}" alt="${alt} exercise image" loading="lazy"></div>`;
 return `<div class="exercise-art image-placeholder" role="img" aria-label="${alt}: no image uploaded"><span>No image uploaded</span></div>`;
}
function renderWorkout(){
 const date=$('#workoutDate').value||todayISO();const w=workoutForDate(date);const list=w?.exercises||[];
 $('#workoutCount').textContent=`${list.length} exercises`;
 $('#workoutEmpty').classList.toggle('hidden',list.length>0);
 $('#workoutExercises').innerHTML=list.map((item,index)=>{
  const ex=getExercise(item.exerciseId);const sets=(item.sets||[]).slice(0,3);
  return `<article class="workout-card" data-workout-exercise="${esc(item.id)}"><div class="workout-card-head">${exerciseArt(ex)}<div class="workout-card-info"><h3>${esc(ex.name)}</h3><p class="english-name">${esc(ex.english||'')}</p><label class="unit-control">Unit for this workout <select data-item-unit="${esc(item.id)}"><option value="kg" ${(item.unit||ex.defaultUnit||"kg")==="kg"?"selected":""}>kg</option><option value="lb" ${(item.unit||ex.defaultUnit||"kg")==="lb"?"selected":""}>lb</option><option value="none" ${(item.unit||ex.defaultUnit||"kg")==="none"?"selected":""}>No weight</option></select></label></div><div class="card-menu"><button class="tiny-button" title="Remove exercise" aria-label="Remove ${esc(ex.name)}" data-remove-workout-exercise="${esc(item.id)}">×</button></div></div><div class="sets-table"><div class="sets-header"><span>Set</span><span>Weight (${item.unit||ex.defaultUnit||"kg"})</span><span>Reps</span><span></span></div>${[0,1,2].map(i=>{const s=sets[i]||{weight:'',reps:''};const active=i<sets.length;return `<div class="set-row"><span class="set-number">${i+1}</span><input type="number" min="0" max="9999" step="0.5" inputmode="decimal" placeholder="${active?(item.unit||ex.defaultUnit||"kg"):"—"}" aria-label="${esc(ex.name)} set ${i+1} weight (${item.unit||ex.defaultUnit||"kg"})" data-set-field="weight" data-set-index="${i}" data-item-id="${esc(item.id)}" value="${active?esc(s.weight??''):''}" ${active?'':'disabled'}><input type="number" min="0" max="999" step="1" inputmode="numeric" placeholder="${active?'Reps':'—'}" aria-label="${esc(ex.name)} set ${i+1} reps" data-set-field="reps" data-set-index="${i}" data-item-id="${esc(item.id)}" value="${active?esc(s.reps??''):''}" ${active?'':'disabled'}><button class="remove-set" title="Clear this set" aria-label="Clear set ${i+1}" data-clear-set="${esc(item.id)}" data-set-index="${i}" ${active?'':'disabled'}>×</button></div>`;}).join('')}<div class="set-actions"><button class="add-set" data-add-set="${esc(item.id)}" ${sets.length>=3?'disabled':''}>＋ Add Set (${sets.length}/3)</button><span class="set-help">Up to 3 sets</span></div><input class="exercise-notes" type="text" maxlength="200" placeholder="Exercise notes (optional)" aria-label="${esc(ex.name)} notes" data-item-notes="${esc(item.id)}" value="${esc(item.notes||'')}"></div></article>`;
 }).join('');
}
function updateSet(itemId,index,field,value){
 const w=workoutForDate($('#workoutDate').value||todayISO());if(!w)return;const item=w.exercises.find(e=>e.id===itemId);if(!item)return;
 while(item.sets.length<=index)item.sets.push({weight:'',reps:''});
 if(index>2)return;item.sets[index][field]=value;persist();
}
const isFilled = s => !!s && ((s.weight??'')!=='' || (s.reps??'')!=='');
function lastPerformance(exerciseId,beforeDate){
 const past=state.workouts.filter(w=>w.date<beforeDate).sort((a,b)=>b.date.localeCompare(a.date));
 for(const w of past){const item=w.exercises.find(i=>i.exerciseId===exerciseId&&(i.sets||[]).some(isFilled));if(item)return item;}
 return null;
}
// Always 3 sets, pre-filled from the most recent earlier session (in that session's unit).
function buildEntry(exerciseId,date){
 const last=lastPerformance(exerciseId,date);
 const unit=last?.unit||getExercise(exerciseId).defaultUnit||'lb';
 const sets=[0,1,2].map(i=>({weight:last?.sets[i]?.weight??'',reps:last?.sets[i]?.reps??'',unit:unit==='none'?'kg':unit}));
 return {id:uid(),exerciseId,unit,sets,notes:''};
}
function addExercisesToWorkout(exerciseIds){
 const date=$('#workoutDate').value||todayISO();const w=getOrCreateWorkout(date);
 let added=0;
 exerciseIds.forEach(id=>{if(!w.exercises.some(e=>e.exerciseId===id)){w.exercises.push(buildEntry(id,date));added++;}});
 if(added){persist();renderWorkout();}
 return added;
}
function addExerciseToWorkout(exerciseId){
 if(!addExercisesToWorkout([exerciseId])){toast('This exercise is already in today’s workout');return;}
 hideModal('exercisePickerModal');setPage('workout');toast('Added to workout');
}
function applyPreset(presetId){
 const preset=state.presets.find(p=>p.id===presetId);if(!preset)return;
 const added=addExercisesToWorkout(preset.exerciseIds);
 hideModal('presetPickerModal');setPage('workout');
 toast(added?`Added ${added} exercises from ${preset.name}`:'These exercises are already in this workout');
}
function presetNames(p){return p.exerciseIds.map(id=>esc(getExercise(id).name)).join(', ');}
function renderPresets(){
 $('#presetCount').textContent=`${state.presets.length} presets`;
 $('#presetList').innerHTML=state.presets.map(p=>`<article class="preset-card"><h3>${esc(p.name)}</h3><p class="muted">${presetNames(p)}</p><div class="preset-actions"><button class="primary-button" data-apply-preset="${esc(p.id)}">Add to Workout</button><button class="secondary-button" data-edit-preset="${esc(p.id)}">Edit</button><button class="danger-button" data-delete-preset="${esc(p.id)}">Delete</button></div></article>`).join('')||'<div class="empty-state"><h3>No presets yet</h3><p>Create a preset such as “Push Day” to add several exercises at once.</p></div>';
}
function openPresetPicker(){
 $('#presetPickerList').innerHTML=state.presets.map(p=>`<button class="picker-item" data-apply-preset="${esc(p.id)}"><span class="picker-item-info"><strong>${esc(p.name)}</strong><small>${presetNames(p)}</small></span><span class="plus">＋</span></button>`).join('')||'<div class="empty-state"><h3>No presets yet</h3><p>Create your first one below.</p></div>';
 showModal('presetPickerModal');
}
function openPresetEditor(id){
 const p=state.presets.find(x=>x.id===id);
 presetDraft=p?{id:p.id,name:p.name,exerciseIds:[...p.exerciseIds]}:{id:null,name:'',exerciseIds:[]};
 $('#presetEditorTitle').textContent=p?'Edit Preset':'New Preset';
 $('#presetName').value=presetDraft.name;$('#presetSearch').value='';
 renderPresetEditor();showModal('presetEditorModal');
}
function renderPresetEditor(){
 const ids=presetDraft.exerciseIds;
 $('#presetSelected').innerHTML=ids.map((id,i)=>{const name=esc(getExercise(id).name);return `<li><span>${name}</span><button class="tiny-button" type="button" data-preset-up="${i}" aria-label="Move ${name} up" ${i?'':'disabled'}>↑</button><button class="tiny-button" type="button" data-preset-toggle="${esc(id)}" aria-label="Remove ${name}">×</button></li>`;}).join('')||'<li class="muted">No exercises yet. Pick some below.</li>';
 const q=$('#presetSearch').value.trim().toLowerCase();
 $('#presetOptions').innerHTML=state.exercises.filter(e=>[e.name,e.english].join(' ').toLowerCase().includes(q)).map(ex=>`<button class="picker-item" type="button" data-preset-toggle="${esc(ex.id)}" aria-pressed="${ids.includes(ex.id)}"><span class="picker-item-info"><strong>${esc(ex.name)}</strong></span><span class="plus">${ids.includes(ex.id)?'✓':'＋'}</span></button>`).join('');
}
async function savePreset(){
 const name=$('#presetName').value.trim();
 if(!name){toast('Please name this preset');return;}
 if(!presetDraft.exerciseIds.length){toast('Add at least one exercise');return;}
 const preset={id:presetDraft.id||uid(),name,exerciseIds:presetDraft.exerciseIds};
 const i=state.presets.findIndex(p=>p.id===preset.id);
 if(i<0)state.presets.push(preset);else state.presets[i]=preset;
 await persist();hideModal('presetEditorModal');renderPresets();toast('Preset saved');
}
function openPicker(mode='add'){pickerMode=mode;$('#pickerSearch').value='';renderPicker();showModal('exercisePickerModal');setTimeout(()=>$('#pickerSearch').focus(),100);}
function renderPicker(){
 const q=$('#pickerSearch').value.trim().toLowerCase();
 const items=state.exercises.filter(e=>[e.name,e.english].join(' ').toLowerCase().includes(q));
 $('#pickerList').innerHTML=items.map(ex=>`<button class="picker-item" data-pick-exercise="${esc(ex.id)}">${exerciseArt(ex)}<span class="picker-item-info"><strong>${esc(ex.name)}</strong><small>${esc(ex.english||'')}</small></span><span class="plus">＋</span></button>`).join('')||'<div class="empty-state"><h3>No exercises found</h3><p>Try another search or create a custom exercise.</p></div>';
}
function renderExerciseGrid(){
 const q=$('#exerciseSearch').value.trim().toLowerCase();
 const items=state.exercises.filter(e=>[e.name,e.english].join(' ').toLowerCase().includes(q));
 $('#exerciseCount').textContent=`${state.exercises.length} exercises`;
 $('#exerciseGrid').innerHTML=items.map(ex=>`<article class="exercise-card">${exerciseArt(ex)}<div class="exercise-card-body"><h3>${esc(ex.name)}</h3><p class="english-name">${esc(ex.english||'Custom exercise')}</p><label class="unit-control">Default Weight Unit <select data-exercise-unit="${esc(ex.id)}"><option value="kg" ${(ex.defaultUnit||"kg")==="kg"?"selected":""}>kg</option><option value="lb" ${(ex.defaultUnit||"kg")==="lb"?"selected":""}>lb</option><option value="none" ${(ex.defaultUnit||"kg")==="none"?"selected":""}>No weight</option></select></label><div class="exercise-image-actions"><label class="secondary-button image-upload-button">${ex.imageData?'Change Image':'Upload Image'}<input type="file" accept="image/jpeg,image/png,image/webp" data-exercise-image="${esc(ex.id)}"></label>${ex.imageData?`<button class="image-remove-button" type="button" data-remove-exercise-image="${esc(ex.id)}">Remove</button>`:''}</div><button class="secondary-button" data-pick-exercise="${esc(ex.id)}">＋ Add to Workout</button></div></article>`).join('')||'<div class="empty-state"><h3>No matching exercises</h3><p>Try another search or create your own exercise.</p></div>';
}
function renderHistory(){
 const month=$('#historySearch').value;const workouts=[...state.workouts].filter(w=>!month||w.date.startsWith(month)).sort((a,b)=>b.date.localeCompare(a.date));
 const totalSets=workouts.reduce((n,w)=>n+w.exercises.reduce((s,e)=>s+(e.sets||[]).filter(x=>x.weight!==''||x.reps!=='').length,0),0);
 $('#historySummary').innerHTML=`<div class="summary-box"><strong>${workouts.length}</strong><span>Workout Days</span></div><div class="summary-box"><strong>${workouts.reduce((n,w)=>n+w.exercises.length,0)}</strong><span>Exercise Entries</span></div><div class="summary-box"><strong>${totalSets}</strong><span>Completed Sets</span></div>`;
 $('#historyEmpty').classList.toggle('hidden',workouts.length>0);
 $('#historyList').innerHTML=workouts.map(w=>{
  const sets=w.exercises.reduce((n,e)=>n+(e.sets||[]).filter(s=>s.weight!==''||s.reps!=='').length,0);
  const open=expandedHistory.has(w.id);
  return `<article class="history-card"><div class="history-card-head"><button type="button" class="history-toggle" data-toggle-history="${esc(w.id)}" aria-expanded="${open}"><span class="chevron" aria-hidden="true">${open?'▾':'▸'}</span><span><strong>${fmtDate(w.date)}</strong><small>${w.exercises.length} exercises · ${sets} sets completed</small></span></button><div class="history-actions ${open?'':'hidden'}"><button class="tiny-button" title="Edit date" aria-label="Edit date" data-edit-workout="${esc(w.id)}">✎</button><button class="tiny-button" title="Delete workout" aria-label="Delete workout" data-delete-workout="${esc(w.id)}">×</button></div></div><div class="history-detail ${open?'':'hidden'}">${w.exercises.map(item=>{const ex=getExercise(item.exerciseId);const filled=(item.sets||[]).map((s,i)=>({...s,n:i+1})).filter(isFilled);const detail=filled.length?filled.map(s=>`Set ${s.n} ${s.weight!==''?esc(s.weight)+' '+(s.unit||item.unit||ex.defaultUnit||'kg'):'—'} × ${s.reps!==''?esc(s.reps)+' reps':'—'}`).join('　·　'):'No sets entered';return `<div class="history-exercise">${exerciseArt(ex)}<div><strong>${esc(ex.name)}</strong><small>${detail}</small>${item.notes?`<p class="history-exercise-notes"><strong>Notes:</strong> ${esc(item.notes)}</p>`:""}</div></div>`;}).join('')||'<p class="muted">No exercises added to this day.</p>'}<button class="secondary-button" data-open-date="${esc(w.date)}">View / Edit Workout</button></div></article>`;
 }).join('');
}
function renderStats(){
 const sets=state.workouts.reduce((n,w)=>n+w.exercises.reduce((s,e)=>s+(e.sets||[]).filter(x=>x.weight!==''||x.reps!=='').length,0),0);
 $('#dataStats').textContent=`This device: ${state.exercises.length} exercises · ${state.workouts.length} workout days · ${sets} sets completed`;
}
function openCustomExercise(){ $('#customExerciseForm').reset();showModal('customExerciseModal');setTimeout(()=>$('#customName').focus(),100);}
function downloadFile(filename,content,type){
 const blob=new Blob([content],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function exportJSON(){
 const payload={app:'FitLog',version:1,exportedAt:new Date().toISOString(),exercises:state.exercises,workouts:state.workouts,presets:state.presets,unitsMigrated:state.unitsMigrated};
 downloadFile(`fitlog-backup-${todayISO()}.json`,JSON.stringify(payload,null,2),'application/json;charset=utf-8');toast('Full JSON backup exported');
}
function csvCell(v){return '"'+String(v??'').replace(/"/g,'""')+'"';}
function exportCSV(){
 const rows=[['Date','Exercise','Set','Weight','Unit','Reps','Exercise Notes']];
 [...state.workouts].sort((a,b)=>a.date.localeCompare(b.date)).forEach(w=>w.exercises.forEach(item=>{
  const ex=getExercise(item.exerciseId);(item.sets||[]).forEach((s,i)=>{if(isFilled(s))rows.push([w.date,ex.name,i+1,s.weight,s.unit||item.unit||ex.defaultUnit||'kg',s.reps,item.notes||'']);});
 }));
 const csv='\ufeff'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
 downloadFile(`fitlog-workouts-${todayISO()}.csv`,csv,'text/csv;charset=utf-8');toast('Workout history exported as CSV');
}
async function importJSON(file){
 if(!file)return;
 try{
  const raw=JSON.parse(await file.text());
  if(!raw||!Array.isArray(raw.exercises)||!Array.isArray(raw.workouts))throw new Error('Invalid file format');
  if(!confirm(`Import ${raw.exercises.length} exercises and ${raw.workouts.length} workout days, replacing the data on this device. Export a backup first. Continue?`))return;
  const validExercises=raw.exercises.filter(e=>e&&typeof e.id==='string'&&typeof e.name==='string');
  const validWorkouts=raw.workouts.filter(w=>w&&typeof w.date==='string'&&Array.isArray(w.exercises)).map(w=>({...w,exercises:w.exercises.map(item=>({...item,sets:Array.isArray(item.sets)?item.sets.slice(0,3):[]}))}));
  state={exercises:validExercises,workouts:validWorkouts,presets:raw.presets||[],unitsMigrated:!!raw.unitsMigrated};normalizeState();await persist();renderAll();toast('Backup restored successfully');
 }catch(e){alert('Could not import this file. Make sure it is a JSON backup exported from FitLog.');}
 finally{$('#importJsonInput').value='';}
}
async function resizeExerciseImage(file){
 if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type))throw new Error('Please choose a JPG, PNG, or WebP image.');
 if(file.size>15*1024*1024)throw new Error('Please choose an image smaller than 15 MB.');
 let bitmap;
 if('createImageBitmap' in window)bitmap=await createImageBitmap(file);
 else bitmap=await new Promise((resolve,reject)=>{const img=new Image(),url=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Could not read this image.'));};img.src=url;});
 const width=bitmap.width||bitmap.naturalWidth,height=bitmap.height||bitmap.naturalHeight;
 const scale=Math.min(1,600/Math.max(width,height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
 const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);if(bitmap.close)bitmap.close();
 let data=canvas.toDataURL('image/webp',0.82);if(!data.startsWith('data:image/webp'))data=canvas.toDataURL('image/jpeg',0.82);return data;
}
function renderAll(){renderWorkout();renderPresets();renderExerciseGrid();renderHistory();renderStats();}
async function init(){
 try{db=await openDB();const saved=await dbGet();if(saved&&Array.isArray(saved.exercises)&&Array.isArray(saved.workouts)){state=saved;normalizeState();await persist();}else{state=freshState();await persist();}}
 catch(e){console.warn(e);useFallbackStorage=true;try{const saved=JSON.parse(localStorage.getItem('fitlog-fallback')||'null');if(saved){state=saved;normalizeState();}else state=freshState();toast('Using browser fallback storage. Export backups regularly.');}catch(_){state=freshState();}}
 $('#workoutDate').value=todayISO();renderAll();
}

document.addEventListener('click',async e=>{
 const tab=e.target.closest('[data-page]');if(tab){setPage(tab.dataset.page);return;}
 const close=e.target.closest('[data-close]');if(close){hideModal(close.dataset.close);return;}
 const pick=e.target.closest('[data-pick-exercise]');if(pick){addExerciseToWorkout(pick.dataset.pickExercise);return;}
 const removeImage=e.target.closest('[data-remove-exercise-image]');if(removeImage){const ex=getExercise(removeImage.dataset.removeExerciseImage);delete ex.imageData;await persist();renderExerciseGrid();renderWorkout();renderHistory();toast('Exercise image removed');return;}
 const addSet=e.target.closest('[data-add-set]');if(addSet){const w=workoutForDate($('#workoutDate').value||todayISO());const item=w?.exercises.find(x=>x.id===addSet.dataset.addSet);if(item&&item.sets.length<3){item.sets.push({weight:'',reps:''});await persist();renderWorkout();}return;}
 const clearSet=e.target.closest('[data-clear-set]');if(clearSet){const w=workoutForDate($('#workoutDate').value||todayISO());const item=w?.exercises.find(x=>x.id===clearSet.dataset.clearSet);const i=Number(clearSet.dataset.setIndex);if(item&&item.sets[i]){if(i===item.sets.length-1)item.sets.pop();else item.sets[i]={weight:'',reps:''};await persist();renderWorkout();}return;}
 const remove=e.target.closest('[data-remove-workout-exercise]');if(remove){if(!confirm('Remove this exercise from this workout?'))return;const w=workoutForDate($('#workoutDate').value||todayISO());if(w){w.exercises=w.exercises.filter(x=>x.id!==remove.dataset.removeWorkoutExercise);await persist();renderWorkout();}return;}
 const del=e.target.closest('[data-delete-workout]');if(del){if(!confirm('Delete this entire workout? This cannot be undone. Export a backup first.'))return;state.workouts=state.workouts.filter(w=>w.id!==del.dataset.deleteWorkout);await persist();renderHistory();toast('Workout deleted');return;}
 const edit=e.target.closest('[data-edit-workout]');if(edit){editingWorkoutId=edit.dataset.editWorkout;const w=state.workouts.find(x=>x.id===editingWorkoutId);if(w){$('#editWorkoutDate').value=w.date;showModal('editWorkoutModal');}return;}
 const openDate=e.target.closest('[data-open-date]');if(openDate){$('#workoutDate').value=openDate.dataset.openDate;setPage('workout');return;}
 const toggle=e.target.closest('[data-toggle-history]');if(toggle){const id=toggle.dataset.toggleHistory;expandedHistory.has(id)?expandedHistory.delete(id):expandedHistory.add(id);renderHistory();$(`[data-toggle-history="${CSS.escape(id)}"]`)?.focus();return;}
 const apply=e.target.closest('[data-apply-preset]');if(apply){applyPreset(apply.dataset.applyPreset);return;}
 const editPreset=e.target.closest('[data-edit-preset]');if(editPreset){openPresetEditor(editPreset.dataset.editPreset);return;}
 const delPreset=e.target.closest('[data-delete-preset]');if(delPreset){if(!confirm('Delete this preset? Logged workouts are not affected.'))return;state.presets=state.presets.filter(p=>p.id!==delPreset.dataset.deletePreset);await persist();renderPresets();toast('Preset deleted');return;}
 const toggleEx=e.target.closest('[data-preset-toggle]');if(toggleEx){const id=toggleEx.dataset.presetToggle,ids=presetDraft.exerciseIds,i=ids.indexOf(id);i<0?ids.push(id):ids.splice(i,1);const top=$('#presetOptions').scrollTop;renderPresetEditor();$('#presetOptions').scrollTop=top;return;}
 const up=e.target.closest('[data-preset-up]');if(up){const i=Number(up.dataset.presetUp),ids=presetDraft.exerciseIds;[ids[i-1],ids[i]]=[ids[i],ids[i-1]];renderPresetEditor();return;}
 if(e.target.closest('#usePresetBtn')){openPresetPicker();return;}
 if(e.target.closest('#newPresetBtn')||e.target.closest('#pickerNewPresetBtn')){hideModal('presetPickerModal');openPresetEditor();return;}
 if(e.target.closest('#savePresetBtn')){await savePreset();return;}
 if(e.target.closest('#addExerciseBtn')){openPicker('add');return;}
 if(e.target.closest('#customExerciseBtn')||e.target.closest('#pickerCreateBtn')){hideModal('exercisePickerModal');openCustomExercise();return;}
 if(e.target.closest('#backupTopBtn')){setPage('data');return;}
 if(e.target.closest('#exportJsonBtn')){exportJSON();return;}
 if(e.target.closest('#exportCsvBtn')){exportCSV();return;}
 if(e.target.closest('#clearDataBtn')){if(confirm('Clear all FitLog data on this device? This cannot be undone. Make sure you have a backup.')){state=freshState();await persist();renderAll();toast('Workout history cleared. Custom exercises and presets were also removed.');}return;}
});
document.addEventListener('input',e=>{
 if(e.target.matches('[data-exercise-unit]')){const ex=getExercise(e.target.dataset.exerciseUnit);ex.defaultUnit=e.target.value;persist();renderExerciseGrid();toast('Default unit updated');}
 if(e.target.matches('[data-item-unit]')){const w=workoutForDate($('#workoutDate').value||todayISO());const item=w?.exercises.find(x=>x.id===e.target.dataset.itemUnit);if(item){item.unit=e.target.value;(item.sets||[]).forEach(s=>s.unit=e.target.value==='none'?'kg':e.target.value);persist();renderWorkout();}}
 if(e.target.matches('[data-set-field]')){const value=e.target.value;const num=Number(value);if(value!==''&&(!Number.isFinite(num)||num<0))return;updateSet(e.target.dataset.itemId,Number(e.target.dataset.setIndex),e.target.dataset.setField,value);}
 if(e.target.matches('[data-item-notes]')){const w=workoutForDate($('#workoutDate').value||todayISO());const item=w?.exercises.find(x=>x.id===e.target.dataset.itemNotes);if(item){item.notes=e.target.value;persist();}}
});
document.addEventListener('change',async e=>{
 const input=e.target.closest('[data-exercise-image]');if(!input||!input.files?.[0])return;
 const ex=getExercise(input.dataset.exerciseImage);const file=input.files[0];
 try{ex.imageData=await resizeExerciseImage(file);await persist();renderExerciseGrid();renderWorkout();renderHistory();toast('Exercise image updated');}
 catch(err){toast(err.message||'Could not process this image.');}
 finally{input.value='';}
});
$('#workoutDate').addEventListener('change',()=>{renderWorkout();});
$('#exerciseSearch').addEventListener('input',renderExerciseGrid);
$('#pickerSearch').addEventListener('input',renderPicker);
$('#historySearch').addEventListener('change',renderHistory);
$('#presetSearch').addEventListener('input',renderPresetEditor);
$('#customExerciseForm').addEventListener('submit',async e=>{
 e.preventDefault();const name=$('#customName').value.trim();if(!name)return;
 const ex={id:uid(),name,english:'',muscle:'Other',type:'Other',notes:$('#customNotes').value.trim(),builtin:false,defaultUnit:$('#customUnit').value};
 state.exercises.push(ex);await persist();hideModal('customExerciseModal');renderExerciseGrid();renderStats();toast('Custom exercise added');
 if(pickerMode==='add'&&currentPage==='workout')addExerciseToWorkout(ex.id);
});
$('#saveWorkoutDateBtn').addEventListener('click',async()=>{
 const w=state.workouts.find(x=>x.id===editingWorkoutId);const newDate=$('#editWorkoutDate').value;if(!w||!newDate){toast('Please select a date');return;}
 const collision=state.workouts.find(x=>x.date===newDate&&x.id!==w.id);
 if(collision){collision.exercises.push(...w.exercises);state.workouts=state.workouts.filter(x=>x.id!==w.id);}
 else w.date=newDate;
 await persist();hideModal('editWorkoutModal');renderHistory();toast('Workout date updated');
});
$('#importJsonInput').addEventListener('change',e=>importJSON(e.target.files?.[0]));
$$('.modal-backdrop').forEach(backdrop=>backdrop.addEventListener('click',e=>{if(e.target===backdrop)hideModal(backdrop.id);}));
document.addEventListener('keydown',e=>{if(e.key==='Escape')$$('.modal-backdrop:not(.hidden)').forEach(m=>hideModal(m.id));});
init();
