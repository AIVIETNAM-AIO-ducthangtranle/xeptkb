// The original storage key remains attached to the first schedule.
const tabViewFields=['search','day','shift','cohort','program','free','week','resultWeek','codes']
function saveView(){
 const values=Object.fromEntries(tabViewFields.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]))
 localStorage.setItem(key+':view',JSON.stringify({values,openCode,limit,scroll:$('results').scrollTop,bulk:document.querySelector('.bulk').open}))
}
function restoreView(){
 const view=JSON.parse(localStorage.getItem(key+':view')||'{}')
 for(const id of tabViewFields){
  const el=$(id)
  if(el.type==='checkbox')el.checked=!!view.values?.[id]
  else el.value=view.values?.[id]||''
 }
 document.querySelector('.bulk').open=!!view.bulk
 $('codeStatus').textContent=''
 openCode=view.openCode??(schedules.active==='main'&&courses.has('IT2022')?'IT2022':'')
 limit=view.limit||35
 render()
 $('results').scrollTop=view.scroll||0
}
function drawTabs(){
 $('scheduleTabs').innerHTML=schedules.items.map(t=>'<button data-schedule="'+esc(t.id)+'" aria-pressed="'+(t.id===schedules.active)+'">'+esc(t.name)+'</button>').join('')
 $('deleteSchedule').disabled=schedules.items.length===1
 const button=$('scheduleTabs').querySelector('[aria-pressed=true]')
 button.scrollIntoView({block:'nearest',inline:'nearest'})
}
function switchSchedule(id){
 if(id===schedules.active)return
 save();persist();saveView()
 schedules.active=id
 localStorage.setItem(tabKey,JSON.stringify(schedules))
 key=scheduleKey(id);extraKey=key+':preferences'
 const state=JSON.parse(localStorage.getItem(key)||'{}')
 const prefs=JSON.parse(localStorage.getItem(extraKey)||'{}')
 selected=(state.ids||[]).map(x=>classes.get(x)).filter(Boolean)
 wanted=new Set((state.wanted||[]).filter(x=>courses.has(x)))
 picks.clear()
 for(const x of state.picks||[])if(wanted.has(classes.get(x)?.c.code))picks.add(x)
 $('hideFirst').checked=!!state.hideFirst
 $('pref').value=state.pref||'priority';$('scope').value=state.scope||'term'
 setPriorities(state.priorities)
 favorites.splice(0,favorites.length,...(prefs.favorites||[]))
 off.clear();avoided.clear()
 for(const x of prefs.off||[])off.add(x)
 for(const x of prefs.avoided||[])if(starts.includes(x))avoided.add(x)
 for(const field of fields){
  const el=$(field),v=prefs.settings?.[field]
  if(el.type==='checkbox')el.checked=v??el.defaultChecked
  else el.value=v??el.defaultValue
 }
 $('details').hidden=true;$('showInfo').setAttribute('aria-expanded','false')
 $('details').textContent=$('board').textContent=$('savedList').textContent=''
 drawBusy();syncStarts();cancelSearch();restoreView();drawTabs()
}
$('scheduleTabs').onclick=e=>{
 const id=e.target.closest('button')?.dataset.schedule
 if(id)switchSchedule(id)
}
const currentSchedule=()=>schedules.items.find(t=>t.id===schedules.active)
function sourceState(id){
 if(id===schedules.active){save();persist()}
 const sourceKey=scheduleKey(id)
 return {
  state:JSON.parse(localStorage.getItem(sourceKey)||'{}'),
  prefs:JSON.parse(localStorage.getItem(sourceKey+':preferences')||'{}')
 }
}
$('copySource').onchange=()=>{
 const id=$('copySource').value
 $('copyDetails').hidden=!id
 if(!id)return
 const {state}=sourceState(id)
 $('copySummary').textContent=(state.ids||[]).length+' lớp trên lịch · '+(state.wanted||[]).length+' môn xếp tự động. Giữ các lớp đã đánh dấu và tùy chọn ẩn năm nhất.'
}
function editTab(rename){
 $('copyOptions').hidden=rename
 $('copySource').replaceChildren(new Option('Tạo tab trống',''))
 for(const t of schedules.items)$('copySource').add(new Option(t.name+(t.id===schedules.active?' (đang mở)':''),t.id))
 $('copySettings').checked=false
 $('copyDetails').hidden=true
 $('tabForm').dataset.mode=rename?'rename':'create'
 $('tabHeading').textContent=rename?'Đổi tên tab':'Tạo tab xếp lịch'
 $('tabSubmit').textContent=rename?'Lưu tên':'Tạo tab'
 let n=schedules.items.length+1
 while(schedules.items.some(t=>t.name==='Lịch '+n))n++
 $('tabName').value=rename?currentSchedule().name:'Lịch '+n
 $('tabMessage').textContent=rename?'':'Hai tab chỉnh sửa độc lập. Lịch yêu thích vẫn ở tab gốc.'
 $('tabEditor').showModal();$('tabName').select()
}
$('newSchedule').onclick=()=>editTab(false)
$('renameSchedule').onclick=()=>editTab(true)
$('tabCancel').onclick=()=>$('tabEditor').close()
$('tabForm').onsubmit=e=>{
 e.preventDefault()
 const rename=$('tabForm').dataset.mode==='rename',name=$('tabName').value.trim()
 if(!name||schedules.items.some(t=>(!rename||t.id!==schedules.active)&&t.name.toLowerCase()===name.toLowerCase())){
  $('tabMessage').textContent=name?'Tên này đã được dùng. Hãy chọn tên khác.':'Hãy nhập tên tab.'
  return
 }
 $('tabEditor').close()
 if(rename){
  currentSchedule().name=name
  localStorage.setItem(tabKey,JSON.stringify(schedules));drawTabs()
 }else{
  const id=crypto.randomUUID()
  const from=$('copySource').value
  if(from){
   const {state,prefs}=sourceState(from)
   const {ids=[],wanted=[],picks=[],hideFirst=false}=state
   const copy={ids,wanted,picks,hideFirst}
   const target=scheduleKey(id)
   if($('copySettings').checked){
    const {priorities,scope,pref}=state
    Object.assign(copy,{priorities,scope,pref})
    const {earliest,latest}=prefs.settings||{}
    localStorage.setItem(target+':preferences',JSON.stringify({off:prefs.off,avoided:prefs.avoided,settings:{earliest,latest}}))
   }
   localStorage.setItem(target,JSON.stringify(copy))
  }
  schedules.items.push({id,name});switchSchedule(id)
 }
}
$('deleteSchedule').onclick=()=>{
 if(schedules.items.length<2||!confirm('Xóa tab “'+currentSchedule().name+'” cùng các môn, lịch đã lưu và tùy chọn của tab này?'))return
 const old=key,i=schedules.items.indexOf(currentSchedule())
 schedules.items.splice(i,1)
 switchSchedule(schedules.items[Math.max(0,i-1)].id)
 for(const suffix of ['',':preferences',':view'])localStorage.removeItem(old+suffix)
}
drawTabs()
if(localStorage.getItem(key+':view'))restoreView()
window.addEventListener('pagehide',()=>{if(localStorage.getItem(tabKey))saveView()})
