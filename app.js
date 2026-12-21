const $=id=>document.getElementById(id), esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), norm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').trim()
const palette=[['#126e63','#d9f3eb'],['#315ca8','#e0ecff'],['#7045a7','#eee5ff'],['#a35017','#ffebd6'],['#a13764','#fce2ed']]
const color=i=>'--ink:'+palette[i%5][0]+';--bg:'+palette[i%5][1]
const weeks=s=>s.split(/[,;]/).flatMap(v=>{let [a,b=a]=v.split('-').map(Number);return a>0&&b>=a&&b<=100?Array.from({length:b-a+1},(_,i)=>a+i):[]})
const mins=t=>60*Number(t.slice(0,2))+Number(t.slice(2)), time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),range=m=>time(m.a)+'–'+time(m.b),dayName=d=>d===8?'Chủ nhật':'Thứ '+d
const stored=JSON.parse(localStorage.getItem('hustData')||'null'), rows=stored?.rows||sourceRows,baseKey='schedule:'+(stored?.id||'frc151226')
const tabKey=baseKey+':tabs'
const schedules=JSON.parse(localStorage.getItem(tabKey)||'null')||{active:'main',items:[{id:'main',name:'Lịch của tôi'}]}
const scheduleKey=id=>id==='main'?baseKey:baseKey+':tab:'+id
let key=scheduleKey(schedules.active)
// Older imports omitted the teacher field. Match only identical FRC meetings.
if(stored?.name==='TKB_HUST_20262_By_FRC.xlsx'&&rows.some(r=>r.length===19)){
 const signature=r=>JSON.stringify(r.slice(0,19))
 const teachers=new Map(sourceRows.filter(r=>r[19]).map(r=>[signature(r),r[19]]))
 for(const r of rows)if(r.length===19)r.push(teachers.get(signature(r))||'')
}
const courses=new Map(), classes=new Map()
for(const r of rows){
 const [term,id,parent,code,name,en,weight,note,d,h,w,room,type,program,qs,year,lab,cap,mode,teacher='']=r
 if(!courses.has(code))courses.set(code,{code,name,tc:parseInt(weight)||0,list:[],q:norm([code,name,en].join(' '))})
 const c=courses.get(code)
 if(!classes.has(id)){let l={id,parent,c,type,note,program,qs,year,lab,cap,mode,ms:[],i:c.list.length,q:norm([id,note,program,year].join(' '))};classes.set(id,l);c.list.push(l)}
 const entry=classes.get(id)
 if(teacher){
  entry.q+=' '+norm(teacher)
  if(!h)entry.unscheduledTeacher=teacher
 }
 if(!h)continue
 const [a,b]=h.split('-').map(mins)
 classes.get(id).ms.push({d:+d,a,b,w,ws:weeks(w),room,teacher})
}
for(const c of courses.values())c.needsPair=c.list.some(l=>l.type==='TN')&&c.list.some(l=>l.type==='LT+BT')
const labPair=(a,b)=>a.c===b.c&&a.c.needsPair&&((a.type==='TN'&&b.type==='LT+BT')||(b.type==='TN'&&a.type==='LT+BT'))
const saved=JSON.parse(localStorage.getItem(key)||'{}')
let selected=(saved.ids||[]).map(id=>classes.get(id)).filter(Boolean),wanted=new Set((saved.wanted||[]).filter(x=>courses.has(x))),openCode=courses.has('IT2022')?'IT2022':courses.keys().next().value,limit=35,visible=[],plans=[]
// HUST K1 started in 1956. The first four digits identify the academic year.
const academicYear=/^(20\d{2})/.exec(rows[0][0])
const firstYear='K'+(academicYear?Number(academicYear[1])-1955:71)
$('firstYear').textContent=firstYear
$('hideFirst').checked=Boolean(saved.hideFirst)
function hiddenFirst(l){
 if(!$('hideFirst').checked)return false
 const cohorts=(l.year||l.note).toUpperCase().match(/K\d+/g)||[]
 return cohorts.length>0&&cohorts.every(k=>k===firstYear)
}
const picks=new Set((saved.picks||[]).filter(id=>classes.has(id)&&wanted.has(classes.get(id).c.code)))
const choices=c=>c.list.filter(l=>picks.has(l.id))
function clearCourse(code){
 wanted.delete(code)
 for(const l of courses.get(code).list)picks.delete(l.id)
}
const save=()=>localStorage.setItem(key,JSON.stringify({priorities:getPriorities(),hideFirst:$('hideFirst').checked,ids:selected.map(l=>l.id),wanted:[...wanted],picks:[...picks],pref:$('pref').value,scope:$('scope').value}))
const overlap=(a,b)=>a.d===b.d&&a.a<b.b&&b.a<a.b, clash=(x,y)=>x.ms.some(a=>y.ms.some(b=>overlap(a,b)&&(!a.ws.length||!b.ws.length||a.ws.some(w=>b.ws.includes(w)))))
const parent=l=>l.type==='BT'&&classes.get(l.parent)?.c===l.c?classes.get(l.parent):null
const bundle=l=>parent(l)?[parent(l),l]:[l]
const compatible=(a,b)=>a===b||(!clash(a,b)&&(a.c!==b.c||labPair(a,b)||parent(a)===b||parent(b)===a))
function conflictText(l,s){
 for(const t of bundle(l))for(const a of t.ms)for(const b of s.ms){
  if(!overlap(a,b))continue
  const common=a.ws.filter(w=>b.ws.includes(w))
  if(common.length)return s.id+' · '+dayName(a.d)+' '+time(Math.max(a.a,b.a))+'–'+time(Math.min(a.b,b.b))+' · tuần '+common.join(', ')
 }
 return s.id
}
const conflicts=l=>selected.filter(s=>bundle(l).some(t=>!compatible(s,t)&&(s.c!==l.c||labPair(s,t))&&clash(s,t)))
const missingType=l=>l.c.needsPair?(l.type==='TN'?'LT+BT':'TN'):'BT'
const pending=l=>l.c.needsPair?!selected.some(t=>labPair(l,t)):l.type==='LT'&&l.c.list.some(t=>parent(t)===l)&&!selected.some(t=>parent(t)===l)
const unique=a=>[...new Set(a)]
function add(l){
 if(!l.ms.length)return alert('Lớp chưa có lịch trong file. Không thể kiểm tra trùng giờ.')
 if(!selected.includes(l)&&l.parent&&l.type==='BT'&&!parent(l)&&!confirm('Mã lớp kèm '+l.parent+' bị thiếu hoặc thuộc học phần khác. Chỉ thêm lớp BT để tham khảo?'))return
 if(selected.includes(l)){selected=selected.filter(s=>s!==l&&parent(s)!==l)}
 else{
 let pack=bundle(l),remove=selected.filter(s=>pack.some(t=>s.c===t.c&&!compatible(s,t)))
 if(pack.length===2&&clash(...pack))return alert('Lớp kèm trùng giờ. Hãy kiểm tra dữ liệu.')
 if(conflicts(l).length)return alert('Trùng lịch với '+conflicts(l).map(s=>conflictText(l,s)).join('\n'))
 if(remove.length&&!confirm('Thay lớp '+remove.map(s=>s.id).join(', ')+' bằng '+l.id+'?'))return
 selected=unique([...selected.filter(s=>!remove.includes(s)&&!remove.includes(parent(s))),...pack])
 }
 save();render()
}
const teacherText=m=>m.teacher?' · GV '+m.teacher:''
const teacherLine=m=>m.teacher?'<br><span class="teacher">GV '+esc(m.teacher)+'</span>':''
const meeting=m=>dayName(m.d)+' · '+range(m)+' · '+esc(m.room||'Chưa có phòng')+teacherLine(m)
function card(l){
 let bad=conflicts(l),on=selected.includes(l)
 return '<div class="card" style="'+color(l.i)+'"><div class="row"><strong>'+esc(l.id)+'</strong>'+esc(l.type)+'<button '+(!l.ms.length?'disabled ':'')+'data-add="'+esc(l.id)+'">'+(l.ms.length?(on?'Bỏ khỏi lịch':'Xếp tay'):'Chưa có giờ')+'</button></div><label class="pick"><input type="checkbox" '+(!l.ms.length?'disabled ':'')+'data-pick="'+esc(l.id)+'" '+(picks.has(l.id)?'checked':'')+'> Dùng khi xếp tự động</label>'+l.ms.map(m=>'<div>'+meeting(m)+'</div><div class="muted">Tuần '+esc(m.w)+'</div>').join('')+(!l.ms.length?'<div class="warn">Chưa có giờ học · Chỉ tra cứu</div>'+teacherLine({teacher:l.unscheduledTeacher}):'')+'<div class="muted">'+esc([l.program,l.note,l.mode,l.cap?'Sĩ số tối đa '+l.cap:'',l.lab?'Cần TN':'',l.qs?'Tuần QS '+l.qs:''].filter(Boolean).join(' · '))+'</div>'+(l.type==='BT'&&l.parent?(parent(l)?'Kèm LT '+esc(l.parent):'<span class="warn">Cần xác minh mã lớp kèm '+esc(l.parent)+'</span>'):'')+(bad.length?'<div class="warn">Trùng '+bad.map(s=>esc(conflictText(l,s))).join('<br>')+'</div>':'')+'</div>'
}
function matches(){
 let q=norm($('search').value),d=+$('day').value,h=$('shift').value,out=[],captureYear=$('cohort').value,program=$('program').value,terms=q.split(/\s+/)
 for(let c of courses.values()){
 let list=c.list.filter(l=>!hiddenFirst(l)&&(!captureYear||l.year.split(/[, ]+/).includes(captureYear))&&(!program||l.program===program)&&terms.every(t=>c.q.includes(t)||l.q.includes(t)||l.ms.some(m=>norm(m.room).includes(t)))&&((!l.ms.length&&!d&&!h)||l.ms.some(m=>(!d||m.d===d)&&(!h||h===(m.a<720?'Sáng':m.a<1050?'Chiều':'Tối'))))&&(!$('free').checked||!conflicts(l).length))
 if(list.length)out.push({c,list,rank:norm(c.code)===q?0:!q&&c.code==='IT2022'?1:norm(c.code).startsWith(q)?2:3})
 }
 return out.sort((a,b)=>a.rank-b.rank||a.c.code.localeCompare(b.c.code))
}
const pairTypes=['LT+BT','TN']
function groupChoices(c,type){
 return c.list.filter(l=>l.type===type&&l.ms.length&&!hiddenFirst(l))
}
function pairSummary(c){
 return pairTypes.map(type=>{
  const group=groupChoices(c,type),marked=choices(c).filter(l=>l.type===type)
  const count=group.filter(l=>picks.has(l.id)).length
  return type+' '+(marked.length?count+'/'+group.length:'tự tìm')
 }).join(' · ')
}
function pairControls(c,list){
 const code=esc(c.code)
 const labels=pairTypes.map(type=>{
  const group=groupChoices(c,type),count=group.filter(l=>picks.has(l.id)).length
  const partial=count>0&&count<group.length
  return '<label><input type="checkbox" data-group="'+type+'" data-course="'+code+'" '+(partial?'data-partial ':'')+(group.length?count===group.length?'checked':'':'disabled')+'> Chọn tất cả '+type+' <b>'+count+'/'+group.length+'</b></label>'
 }).join('')
 const groups=pairTypes.map(type=>{
  const visibleGroup=list.filter(l=>l.type===type)
  if(!visibleGroup.length)return ''
  const subset=visibleGroup.length<groupChoices(c,type).length?'<button class="compact" data-subset="'+type+'" data-course="'+code+'">Chỉ xét '+visibleGroup.length+' lớp đang hiện</button>':''
  return '<div class="groupTitle"><b>'+type+'</b>'+subset+'</div>'+visibleGroup.map(card).join('')
 }).join('')
 return '<div class="groupChecks">'+labels+'</div><div class="pairNote">Bắt buộc 1 LT+BT và 1 TN. Nếu chỉ đánh dấu một loại, web sẽ tự tìm loại còn lại.</div>'+(wanted.has(c.code)?'<button class="compact subset" data-clear="'+code+'">Bỏ chọn môn</button>':'')+(openCode===c.code?groups:'')
}
function results(){
 let all=matches();visible=all.slice(0,limit)
 $('results').innerHTML=visible.map(({c,list})=>{
  const code=esc(c.code),expanded=openCode===c.code
  const title='<div class="row"><button class="title" data-open="'+code+'"><span class="code">'+code+'</span> · '+c.tc+' TC<b>'+esc(c.name)+'</b></button><span class="tag">'+list.length+' lớp</span></div>'
  const regular='<label><input type="checkbox" data-want="'+code+'" '+(wanted.has(c.code)?'checked':'')+'> '+(choices(c).length?'Đã đánh dấu '+choices(c).length+' lớp · Bỏ chọn môn':'Xét tất cả lớp khi xếp tự động')+'</label>'
  const subset=list.length<c.list.length?'<button class="compact subset" data-visible="'+code+'">Chỉ xét '+list.length+' lớp đang hiện</button>':''
  const body=c.needsPair?pairControls(c,list):regular+(expanded?subset+list.map(card).join(''):'')
  return '<div class="course '+(expanded?'open':'')+'">'+title+body+'</div>'
 }).join('')+(all.length>limit?'<button id="more">Xem thêm ('+(all.length-limit)+')</button>':all.length?'':'<p class="pad">Không tìm thấy lớp. Thử bỏ bộ lọc hoặc tìm theo mã.</p>')
 for(const box of $('results').querySelectorAll('[data-partial]'))box.indeterminate=true
}
function calendar(){
 let demo=!selected.length,ls=demo?(visible.find(x=>x.c.code===openCode)?.list||[]).filter(l=>l.ms.length).slice(0,6):selected,w=+$('week').value
 $('preview').textContent=demo?(ls.length?'Xem trước '+ls.length+' lớp '+openCode+' · Bấm vào buổi học để chọn lớp.':'Chọn một học phần để xem trước lịch.'):''
 let cs=unique(selected.map(l=>l.c))
 $('stats').textContent=cs.length+' học phần  ·  '+selected.length+' lớp  ·  '+cs.reduce((n,c)=>n+c.tc,0)+' tín chỉ'
 if(selected.length){
  const total=measure(selected,'term'),weekly=measure(selected,'week')
  $('stats').textContent+=' · Cả kỳ '+total.days+' ngày, '+total.sessions+' buổi · Lịch gộp '+weekly.days+' ngày, '+weekly.sessions+' buổi'
 }
 if(selected.some(pending))$('preview').textContent=selected.filter(pending).map(l=>l.c.code+' thiếu lớp '+missingType(l)).join(' · ')+' — Chọn thêm lớp hoặc bấm Xếp tự động.'
 let events=ls.flatMap((l,i)=>l.ms.filter(m=>!w||!m.ws.length||m.ws.includes(w)).map(m=>({...m,l,i:demo?l.i:i})))
 let start=Math.min(360,...events.map(m=>Math.floor(m.a/60)*60)),end=Math.max(1080,...events.map(m=>Math.ceil(m.b/60)*60)),n=events.some(m=>m.d===8)?7:6
 let grid=$('grid');grid.style.cssText='--height:'+(end-start)+'px;--n:'+n
 let heads='<div class="head">Giờ</div>',body='<div class="hours">'
 for(let t=start;t<end;t+=60)body+='<span style="top:'+(t-start)+'px">'+time(t)+'</span>'
 body+='</div>'
 for(let d=2;d<2+n;d++){
 heads+='<div class="head">'+dayName(d)+'</div>';body+='<div class="col">'
 let day=events.filter(e=>e.d===d).sort((a,b)=>a.a-b.a),lanes=[]
 for(let e of day){let k=lanes.findIndex(t=>t<=e.a);e.k=k<0?lanes.length:k;lanes[e.k]=e.b}
 for(let e of day){let l=e.l,width=100/lanes.length;body+='<button data-'+(demo?'add':'detail')+'="'+esc(l.id)+'" title="'+esc(l.c.name+' · '+l.id+' · Tuần '+e.w+teacherText(e))+'" class="event" style="'+color(e.i)+';top:'+(e.a-start+1)+'px;height:'+(e.b-e.a-2)+'px;left:calc('+width*e.k+'% + 2px);width:calc('+width+'% - 4px)"><b>'+esc(l.c.code)+'</b>'+esc(l.id)+'<br>'+range(e)+'<br>'+esc(e.room)+teacherLine(e)+'</button>'}
 body+='</div>'
 }
 grid.innerHTML=heads+body
 $('chosen').innerHTML='<h2>Lớp đã chọn</h2>'+(selected.map(l=>'<div class="row"><div><b>'+esc(l.c.code+' · '+l.id+' · '+l.c.name)+'</b><br>'+l.ms.map(m=>meeting(m)+' · Tuần '+esc(m.w)).join('<br>')+(pending(l)?'<div class="warn">Cần chọn thêm 1 lớp '+missingType(l)+' cùng học phần.</div>':'')+'</div><button data-add="'+esc(l.id)+'">Bỏ</button></div>').join('')||'<p>Chưa chọn lớp nào.</p>')
}
function render(){if(window.updateTools)updateTools();results();calendar();$('auto').textContent='✧  Xếp tự động'+(wanted.size?' ('+wanted.size+')':'')}
$('term').textContent='HỌC KỲ '+rows[0][0]+'   /   DỰ KIẾN'
$('info').textContent=courses.size.toLocaleString('vi')+' học phần · '+classes.size.toLocaleString('vi')+' lớp · '+(stored?stored.name:'FRC · 15/12/2026 19:00 · Không chính thức')
for(let d=2;d<=8;d++)$('day').add(new Option(dayName(d),d))
$('week').add(new Option('Tất cả các tuần',''))
for(let w of unique(rows.flatMap(r=>weeks(r[10]))).sort((a,b)=>a-b))$('week').add(new Option('Tuần '+w,w))
$('week').onchange=calendar
$('hideFirst').oninput=()=>{
 save();limit=35
 const all=matches()
 if(!all.slice(0,limit).some(x=>x.c.code===openCode))openCode=all[0]?.c.code
 $('results').scrollTop=0;render()
}
for(let id of ['search','day','shift','free','cohort','program'])$(id).oninput=()=>{limit=35;openCode=matches()[0]?.c.code;$('results').scrollTop=0;render()}
document.addEventListener('click',e=>{
 let b=e.target.closest('button,input');if(!b)return
 let {add:id,open,want,detail,drop,plan}=b.dataset
 if(b.dataset.clear){clearCourse(b.dataset.clear);save();render();return}
 if(b.dataset.group||b.dataset.subset){
  const c=courses.get(b.dataset.course),type=b.dataset.group||b.dataset.subset
  const scope=b.dataset.subset?visible.find(x=>x.c===c).list:groupChoices(c,type)
  for(const l of c.list)if(l.type===type)picks.delete(l.id)
  if(b.checked||b.dataset.subset)for(const l of scope)if(l.type===type&&l.ms.length)picks.add(l.id)
  if(choices(c).length)wanted.add(c.code);else wanted.delete(c.code)
  save();render();return
 }
 if(b.dataset.visible){
  const item=visible.find(x=>x.c.code===b.dataset.visible)
  clearCourse(item.c.code);wanted.add(item.c.code)
  for(const l of item.list)picks.add(l.id)
  save();render()
 }
 if(id)add(classes.get(id))
 if(open){openCode=openCode===open?'':open;render()}
 if(want){b.checked?wanted.add(want):clearCourse(want);save();render()}
 if(b.dataset.pick){
  const l=classes.get(b.dataset.pick)
  if(b.checked){picks.add(l.id);wanted.add(l.c.code)}
  else{picks.delete(l.id);if(!choices(l.c).length)wanted.delete(l.c.code)}
  save();render()
 }
 if(b.dataset.all){clearCourse(b.dataset.all);wanted.add(b.dataset.all);save();basket();render()}
 if(b.dataset.edit){
  $('planner').close();$('day').value=$('shift').value=$('cohort').value=$('program').value='';$('free').checked=false
  $('search').value=openCode=b.dataset.edit;limit=35;render();$('results').scrollTop=0;$('search').scrollIntoView({block:'center'})
 }
 if(detail){let l=classes.get(detail);alert([l.c.name,l.id,l.note,...l.ms.map(m=>dayName(m.d)+' '+range(m)+' '+m.room+' · Tuần '+m.w+teacherText(m))].join('\n'))}
 if(b.id==='more'){limit+=35;results()}
 if(drop){clearCourse(drop);save();basket();render()}
 if(plan!==undefined&&plans[+plan]){selected=plans[+plan].ls;$('week').value=$('resultWeek').value;save();$('planner').close();render()}
})
function optionsFor(c){
 if(c.needsPair){
  const candidates=type=>{
   const list=c.list.filter(l=>l.type===type)
   const marked=list.filter(l=>picks.has(l.id))
   return (marked.length?marked:list).filter(l=>l.ms.length&&!hiddenFirst(l))
  }
  const labs=candidates('TN')
  return candidates('LT+BT').flatMap(lecture=>labs.filter(lab=>!clash(lecture,lab)).map(lab=>[lecture,lab]))
 }
 const marked=choices(c),lt=marked.filter(l=>l.type==='LT'),bt=marked.filter(l=>l.type==='BT')
 return c.list.filter(l=>{
  if(!l.ms.length||hiddenFirst(l))return false
  if(l.type==='BT'&&l.parent){
   const p=parent(l)
   return p&&p.ms.length&&!hiddenFirst(p)&&!clash(l,p)&&(!marked.length||lt.length+bt.length>0)&&(!lt.length||lt.includes(p))&&(!bt.length||bt.includes(l))
  }
  if(l.type==='LT'&&c.list.some(t=>parent(t)===l))return false
  return !marked.length||marked.includes(l)
 }).map(bundle)
}
function slots(ls,scope){
 const days=new Set(),sessions=new Set()
 let first=1440,last=0
 for(const l of ls)for(const m of l.ms){
  first=Math.min(first,m.a);last=Math.max(last,m.b)
  for(const w of scope==='term'?m.ws:[0]){
   const d=w*10+m.d
   days.add(d);sessions.add(d*3+(m.a<720?0:m.a<1050?1:2))
  }
 }
 return {days,sessions,first,last}
}
function measure(ls,scope){
 const s=slots(ls,scope)
 return {days:s.days.size,sessions:s.sessions.size}
}
function compare(a,b){
 for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i]
 return 0
}

// Sweep in start-time order. Merged weeks can have overlapping intervals.
function gapMinutes(plan,scope){
 const key=scope==='term'?'termGap':'weekGap'
 if(plan[key]!==undefined)return plan[key]
 const meetings=plan.ls.flatMap(l=>l.ms).sort((a,b)=>a.d-b.d||a.a-b.a)
 const ends=[]
 let total=0,day=0
 for(const m of meetings){
  if(day!==m.d){day=m.d;ends.length=0}
  for(const week of scope==='term'?m.ws:[0]){
   const end=ends[week]||0
   if(end&&m.a>end){
    const lunch=Math.max(0,Math.min(m.a,750)-Math.max(end,705))
    const gap=m.a-end-lunch
    if(gap>10)total+=gap
   }
   ends[week]=Math.max(end,m.b)
  }
 }
 return plan[key]=total
}
function rank(p,pref,scope){
 const d=scope==='term'?p.days:p.weekDays,b=scope==='term'?p.sessions:p.weekSessions
 if(pref==='compact')return [gapMinutes(p,scope),d,b]
 if(['morning','afternoon','weekend','earlyDays'].includes(pref))return [p[scope==='term'?'termStats':'weekStats'][pref],d,b]
 return pref==='sessions'?[b,d]:pref==='late'?[-p.first,d,b]:pref==='early'?[p.last,d,b]:[d,b]
}
const RESULT_LIMIT=1_000_000
const defaultPriorities=['days','sessions','compact']
const priorityInputs=['keep1','keep2','keep3'].map($)
const priorityNames=new Map(Array.from($('pref').options).filter(o=>!['priority','random'].includes(o.value)).map(o=>[o.value,o.text]))
for(const el of priorityInputs)for(const [value,name] of priorityNames)el.add(new Option(name,value))
$('keepScope').innerHTML=$('scope').innerHTML
function getPriorities(){return priorityInputs.map(el=>el.value)}
function setPriorities(values=defaultPriorities){
 priorityInputs.forEach((el,i)=>{el.value=values[i];el.dataset.previous=el.value})
 $('keepScope').value=$('scope').value
}
for(const el of priorityInputs)el.onchange=()=>{
 const other=priorityInputs.find(o=>o!==el&&o.value===el.value)
 if(other)other.value=el.dataset.previous
 setPriorities(getPriorities());cancelSearch();save()
}
$('keepScope').onchange=()=>{$('scope').value=$('keepScope').value;cancelSearch();save()}
$('defaultPriorities').onclick=()=>{setPriorities();cancelSearch();save()}
function metric(p,k,scope){
 const term=scope==='term'
 switch(k){
  case 'days':return term?p.days:p.weekDays
  case 'sessions':return term?p.sessions:p.weekSessions
  case 'compact':return gapMinutes(p,scope)
  case 'early':return p.last
  case 'late':return -p.first
  default:return (term?p.termStats:p.weekStats)[k]
 }
}
function priorityCompare(a,b,scope,keys=defaultPriorities){
 for(const k of keys){
  const diff=metric(a,k,scope)-metric(b,k,scope)
  if(diff)return diff
 }
 return 0
}
// Adding meetings can fill a gap. Zero is the safe lower bound for idle time.
function canImprove(state,first,last,worst,scope,keys){
 for(const k of keys){
  const best=k==='compact'?0:k==='late'?-first:k==='early'?last:
   k==='days'||k==='sessions'?state[k]:state.stats[k]
  const diff=best-metric(worst,k,scope)
  if(diff)return diff<0
 }
 return false
}
// Max heap: the root is the least desirable retained schedule.
// Build it only after a valid schedule exceeds the limit.
function retainBest(list,limit,scope,keys){
 const worse=(a,b)=>priorityCompare(a,b,scope,keys)>0
 function down(i){
  const item=list[i]
  while(2*i+1<list.length){
   let j=2*i+1
   if(j+1<list.length&&worse(list[j+1],list[j]))j++
   if(!worse(list[j],item))break
   list[i]=list[j];i=j
  }
  list[i]=item
 }
 return plan=>{
  if(list.length<limit){list.push(plan);return}
  if(!list.capped){
   list.capped=true
   for(let i=Math.floor(list.length/2)-1;i>=0;i--)down(i)
  }
  if(worse(list[0],plan)){list[0]=plan;down(0)}
 }
}
function order(list,pref,scope){
 if(pref==='priority')return list.sort((a,b)=>priorityCompare(a,b,scope,list.priorities))
 if(pref==='random'){
  for(let i=list.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[list[i],list[j]]=[list[j],list[i]]
  }
 }else list.sort((a,b)=>compare(rank(a,pref,scope),rank(b,pref,scope)))
 return list
}
// Keep just the class references and counts for each result. Only the current
// page is rendered. Equal scores and identical hours with different IDs survive.
async function enumerate(groups,fixed,active=()=>true,progress=()=>{},scope='term',limit=RESULT_LIMIT,keys=defaultPriorities){
 const all=[],cache=new Map(),retain=retainBest(all,limit,scope,keys)
 Object.defineProperty(all,'priorities',{value:keys})
 function fits(a,b){
  if(!cache.has(a))cache.set(a,new Map())
  const m=cache.get(a)
  if(!m.has(b))m.set(b,compatible(a,b))
  return m.get(b)
 }
 const allowed=(pack,ls)=>pack.every(a=>ls.every(b=>fits(a,b)))
 const sets=groups.map(g=>g.filter(p=>allowed(p,fixed)).map(pack=>({pack,t:indices(pack,'term'),w:indices(pack,'week')}))).sort((a,b)=>a.length-b.length)
 let count=0,lastYield=performance.now()
 const term=counter(indices(fixed,'term')),week=counter(indices(fixed,'week'))
 async function visit(i,ls,first,last){
  if(all.capped&&!canImprove(scope==='term'?term:week,first,last,all[0],scope,keys))return
  if(i===sets.length){
   retain({ls,days:term.days,sessions:term.sessions,weekDays:week.days,weekSessions:week.sessions,first,last,termStats:{...term.stats},weekStats:{...week.stats}})
   return
  }
  for(const item of sets[i]){
   if(!active())return
   if(++count%128===0&&performance.now()-lastYield>60){
    progress(all.length,count);await new Promise(resolve=>setTimeout(resolve,0));lastYield=performance.now()
   }
   if(allowed(item.pack,ls)){
    term.change(item.t,1);week.change(item.w,1)
    await visit(i+1,unique([...ls,...item.pack]),Math.min(first,item.t.first),Math.max(last,item.t.last))
    term.change(item.t,-1);week.change(item.w,-1)
   }
  }
 }
 if(sets.every(g=>g.length)){const base=slots(fixed,'term');await visit(0,fixed,base.first,base.last)}
 return all
}
let run=0,current=0
function cancelSearch(){
 run++;plans=[];$('setup').hidden=false;$('viewer').hidden=true;$('planner').classList.remove('wide')
 $('status').textContent='';$('solve').disabled=!wanted.size&&!selected.some(pending);$('solve').textContent='Tìm phương án'
}
function basket(){
 cancelSearch()
 const fixed=selected.filter(l=>!wanted.has(l.c.code))
 $('basket').innerHTML=[...wanted].map(x=>{
  const c=courses.get(x),marked=choices(c),n=optionsFor(c).length
  return '<div class="row"><div><b>'+esc(x+' · '+c.name)+'</b><br>'+esc(c.needsPair?pairSummary(c):marked.length?marked.map(l=>l.type+' '+l.id).join(', '):'Tất cả lớp')+' · '+n+(c.needsPair?' cặp LT+BT và TN':' lựa chọn hợp lệ')+(!n?'<div class="warn">Kiểm tra giờ học, lớp kèm và các buổi trùng nhau.</div>':'')+'</div><button data-edit="'+esc(x)+'">Sửa</button>'+(marked.length&&!c.needsPair?'<button data-all="'+esc(x)+'">Tất cả</button>':'')+'<button data-drop="'+esc(x)+'">Bỏ</button></div>'
 }).join('')||(fixed.some(pending)?'Web sẽ tìm lớp còn thiếu cho môn đã xếp tay.':'Hãy đánh dấu ít nhất một lớp hoặc một học phần trong mục tra cứu.')
 if($('hideFirst').checked)$('basket').innerHTML+='<p>Đang ẩn lớp riêng cho '+firstYear+'. Các lớp này được bỏ qua khi tìm phương án mới. Nếu một môn không còn lựa chọn, hãy tắt bộ lọc hoặc sửa danh sách lớp.</p>'
 if(fixed.length)$('basket').innerHTML+='<p>Giữ cố định '+esc(fixed.map(l=>l.c.code+' '+l.id).join(', '))+'</p>'
}
$('pref').value=saved.pref||'priority';$('scope').value=saved.scope||'term'
setPriorities(saved.priorities)
$('planner').onclose=cancelSearch
$('auto').onclick=()=>{basket();$('planner').showModal()}
$('back').onclick=basket
const fmt=n=>n.toLocaleString('vi')
function board(ls){
 const week=+$('resultWeek').value,courseOrder=unique(ls.map(l=>l.c.code)).sort()
 const events=ls.flatMap(l=>l.ms.filter(m=>!week||m.ws.includes(week)).map(m=>({...m,l})))
 const end=Math.max(1050,...events.map(e=>e.b)),start=Math.min(405,...events.map(e=>e.a))
 const n=Math.max($('trim').checked?6:7,...events.map(e=>e.d))-1,z=+$('zoom').value/100,scale=Math.max(.57,Math.min(.78,(innerHeight-310)/(end-start)))*z
 $('zoomLabel').textContent=Math.round(z*100)+'%'
 const el=$('board')
 el.style.cssText='--n:'+n+';--z:'+z+';--height:'+(end-start)*scale+'px'
 let heads='',body=''
 for(let d=2;d<=n+1;d++){
  heads+='<div class="weekday">'+dayName(d)+'</div>'
  body+='<div class="dayColumn"><div class="lunch" style="top:'+(705-start)*scale+'px;height:'+45*scale+'px">Nghỉ trưa</div>'
  const blocks=[]
  for(const e of events.filter(e=>e.d===d).sort((a,b)=>a.a-b.a)){
   let block=blocks.find(b=>b.a===e.a&&b.b===e.b)
   if(!block){block={a:e.a,b:e.b,items:[]};blocks.push(block)}
   block.items.push(e)
  }
  for(let i=0;i<blocks.length;){
   const group=[],lanes=[]
   let until=blocks[i].b
   while(i<blocks.length&&blocks[i].a<until){
    const b=blocks[i++];until=Math.max(until,b.b)
    const k=lanes.findIndex(t=>t<=b.a)
    b.lane=k<0?lanes.length:k;lanes[b.lane]=b.b;group.push(b)
   }
   for(const b of group){
    const width=100/lanes.length
    body+='<div class="lesson" style="top:'+(b.a-start)*scale+'px;height:'+(b.b-b.a)*scale+'px;left:'+width*b.lane+'%;width:'+width+'%">'
    for(const m of b.items){
     const l=m.l,fields=[l.id,$('showCode').checked&&l.c.code,$('showName').checked&&l.c.name,$('showType').checked&&l.type].filter(Boolean)
     body+='<button style="'+($('colors').checked?color(courseOrder.indexOf(l.c.code)):'')+'" data-detail="'+esc(l.id)+'" title="'+esc(l.c.name+' · '+l.id+' · '+m.room+' · Tuần '+m.w+teacherText(m))+'"><b>'+range(m)+($('showRoom').checked?' · '+esc(m.room||'Chưa có phòng'):'')+'</b><br>'+esc(fields.join(' · '))+teacherLine(m)+(($('showWeeks').checked||(!week&&(b.items.length>1||group.length>1)))?'<br>Tuần '+esc(m.w):'')+'</button>'
    }
    body+='</div>'
   }
  }
  body+='</div>'
 }
 el.innerHTML=heads+body
 $('alternating').hidden=!!week||!events.some((a,i)=>events.slice(i+1).some(b=>overlap(a,b)))
 $('board').classList.toggle('colored',$('colors').checked)
 // Fit short lessons where possible. Longer descriptions remain scrollable.
 for(const block of el.querySelectorAll('.lesson')){
  let size=13*z
  while(block.scrollHeight>block.clientHeight&&size>11*z){
   size-=0.5;block.style.fontSize=size+'px'
  }
 }
}
function page(i){
 if(!plans.length)return
 current=Math.max(0,Math.min(plans.length-1,Math.trunc(i)||0))
 const p=plans[current]
 $('number').textContent='Cách '+fmt(current+1)
 $('total').textContent=fmt(plans.length)+(plans.capped?' lịch tốt nhất theo ưu tiên đã chọn':' lịch hợp lệ')
 $('count').textContent=fmt(plans.length);$('page').max=plans.length;$('page').value=current+1
 $('first').disabled=$('prev').disabled=current===0
 $('last').disabled=$('next').disabled=current===plans.length-1
 $('summary').textContent='Cả kỳ · '+p.days+' ngày, '+p.sessions+' buổi     |     Lịch gộp · '+p.weekDays+' ngày, '+p.weekSessions+' buổi'
 $('details').innerHTML=p.ls.map(l=>'<p><b>'+esc([l.c.code,l.c.name,l.id,l.type].join(' · '))+'</b><br>'+esc([l.program,l.note,l.mode,l.qs?'Tuần QS '+l.qs:'',l.lab?'Cần TN':''].filter(Boolean).join(' · '))+'<br>'+l.ms.map(m=>meeting(m)+' · Tuần '+esc(m.w)).join('<br>')+'</p>').join('')
 $('apply').dataset.plan=current
 updateResult(p);board(p.ls)
}
$('first').onclick=()=>page(0);$('last').onclick=()=>page(plans.length-1)
$('prev').onclick=()=>page(current-1);$('next').onclick=()=>page(current+1)
$('page').onchange=()=>page(Number($('page').value)-1)
$('page').onkeydown=e=>{if(e.key==='Enter')$('page').onchange()}
$('showInfo').onclick=()=>{
 $('details').hidden=!$('details').hidden
 $('showInfo').setAttribute('aria-expanded',String(!$('details').hidden))
}
for(const id of ['zoom','showName','showCode','showRoom','showType','showWeeks'])$(id).oninput=()=>board(plans[current].ls)
function sortResults(){order(plans,$('pref').value,$('scope').value);page(0)}
$('pref').onchange=()=>{save();sortResults()}
$('scope').onchange=()=>{
 $('keepScope').value=$('scope').value;save()
 if(plans.capped){basket();$('solve').click()}
 else sortResults()
}
$('solve').onclick=async()=>{
 const token=++run,active=()=>run===token&&$('planner').open
 const fixed=selected.filter(l=>!wanted.has(l.c.code))
 let groups=[...wanted].map(x=>optionsFor(courses.get(x)))
 for(const l of fixed.filter(pending))groups.push(optionsFor(l.c).filter(pack=>pack.includes(l)))
 $('solve').disabled=true;$('status').textContent='Đang tìm lịch… Đóng cửa sổ để dừng.'
 try{
  const checked=checkGroups(groups,fixed);if(checked.error){$('status').textContent=checked.error;return}
  groups=checked.groups
  const result=await enumerate(groups,fixed,active,(n,count)=>{if(active())$('status').textContent='Đang giữ '+fmt(n)+' lịch · Đã xét '+fmt(count)+' nhánh. Đóng cửa sổ để dừng.'},$('scope').value,RESULT_LIMIT,getPriorities())
  if(!active())return
  if(!result.length){$('status').textContent=explain(groups);return}
  $('pref').value='priority'
  plans=result;$('setup').hidden=true;$('viewer').hidden=false;$('planner').classList.add('wide')
  sortResults();$('planner').scrollTop=0
 }catch(err){if(active())$('status').textContent='Không thể liệt kê hết lịch. Thử thu hẹp danh sách lớp. '+err.message}
 finally{if(active())$('solve').disabled=false}
}
$('print').onclick=()=>selected.some(pending)?alert('Hãy bổ sung lớp còn thiếu trước khi in.'):selected.length?window.print():alert('Chọn lớp trước khi in lịch.')
render()

