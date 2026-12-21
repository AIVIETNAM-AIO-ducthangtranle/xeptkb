// Reference counts let backtracking undo a class without copying every week's sets.
function indices(ls,scope){
 const s=slots(ls,scope),early=new Set()
 for(const l of ls)for(const m of l.ms)if(m.a<480)
  for(const w of scope==='term'?m.ws:[0])early.add(w*10+m.d)
 return {days:[...s.days],sessions:[...s.sessions],early:[...early],first:s.first,last:s.last}
}
function counter(initial){
 const days=new Uint16Array(1020),sessions=new Uint16Array(3060),early=new Uint16Array(1020)
 const state={days:0,sessions:0,stats:{morning:0,afternoon:0,weekend:0,earlyDays:0},change}
 function change(s,delta){
  const edge=delta===1?1:0
  for(const d of s.days)if((days[d]+=delta)===edge){
   state.days+=delta;if(d%10>=7)state.stats.weekend+=delta
  }
  for(const b of s.sessions)if((sessions[b]+=delta)===edge){
   state.sessions+=delta
   if(b%3===0)state.stats.morning+=delta
   if(b%3===1)state.stats.afternoon+=delta
  }
  for(const d of s.early)if((early[d]+=delta)===edge)state.stats.earlyDays+=delta
 }
 change(initial,1);return state
}
let extraKey=key+':preferences'
const extra=JSON.parse(localStorage.getItem(extraKey)||'{}')
const off=new Set(extra.off||[]),favorites=extra.favorites||[]
const starts=unique([...classes.values()].flatMap(l=>l.ms.map(m=>time(m.a)))).sort()
const avoided=new Set((extra.avoided||[]).filter(t=>starts.includes(t)))
const fields=['trim','colors','showName','showCode','showRoom','showType','showWeeks','zoom','earliest','latest']
function persist(){
 const settings=Object.fromEntries(fields.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]))
 localStorage.setItem(extraKey,JSON.stringify({off:[...off],avoided:[...avoided],favorites,settings}))
}
for(const id of fields){
 const el=$(id),v=extra.settings?.[id]
 if(v!==undefined)el[el.type==='checkbox'?'checked':'value']=v
 el.addEventListener('change',()=>{persist();if(['trim','colors'].includes(id)&&plans.length)page(current)})
}
for(const year of unique(rows.flatMap(r=>r[15].split(/[, ]+/))).filter(Boolean).sort())$('cohort').add(new Option(year,year))
for(const p of unique(rows.map(r=>r[13])).filter(Boolean).sort())$('program').add(new Option(p,p))
$('resultWeek').innerHTML=$('week').innerHTML
$('resultWeek').onchange=()=>page(current)
const shifts=['Sáng','Chiều','Tối'],shiftOf=m=>m.a<720?0:m.a<1050?1:2
function drawBusy(){
 let html='<span></span>'
 for(let d=2;d<=8;d++)html+='<button data-day="'+d+'" aria-label="Nghỉ cả '+dayName(d)+'">'+(d===8?'CN':'T'+d)+'</button>'
 shifts.forEach((name,h)=>{
  html+='<span>'+name+'</span>'
  for(let d=2;d<=8;d++){
   const k=d+'-'+h,on=off.has(k)
   html+='<button data-off="'+k+'" aria-label="Nghỉ '+name+' '+dayName(d)+'" aria-pressed="'+on+'">'+(on?'×':'·')+'</button>'
  }
 })
 $('busy').innerHTML=html
}
$('busy').onclick=e=>{
 const {day,off:k}=e.target.dataset
 if(k)off.has(k)?off.delete(k):off.add(k)
 else if(day){
  const keys=shifts.map((_,h)=>day+'-'+h),remove=keys.every(k=>off.has(k))
  for(const id of keys)remove?off.delete(id):off.add(id)
 }else return
 drawBusy();persist();cancelSearch()
}
$('startTimes').innerHTML=starts.map(t=>'<label><input type="checkbox" value="'+t+'"> '+t+'</label>').join('')
function syncStarts(){
 for(const box of $('startTimes').querySelectorAll('input'))box.checked=avoided.has(box.value)
 $('startSummary').textContent=avoided.size?'Đang tránh '+[...avoided].sort().join(', '):'Không loại giờ bắt đầu nào.'
}
function changeStarts(){syncStarts();persist();cancelSearch()}
$('startTimes').onchange=e=>{
 const box=e.target
 box.checked?avoided.add(box.value):avoided.delete(box.value)
 changeStarts()
}
$('avoidFirst').hidden=!['06:45','12:30'].every(t=>starts.includes(t))
$('avoidFirst').onclick=()=>{avoided.add('06:45');avoided.add('12:30');changeStarts()}
$('allowStarts').onclick=()=>{avoided.clear();changeStarts()}
syncStarts()
$('clearBusy').onclick=()=>{off.clear();avoided.clear();syncStarts();$('earliest').value=$('latest').value='';drawBusy();persist();cancelSearch()}
$('earliest').onchange=$('latest').onchange=cancelSearch
drawBusy()
function checkGroups(groups,fixed){
 const lo=$('earliest').value,hi=$('latest').value
 if(lo&&hi&&lo>=hi)return {error:'Giờ bắt đầu phải sớm hơn giờ kết thúc.'}
 const blocked=l=>l.ms.some(m=>avoided.has(time(m.a))||off.has(m.d+'-'+shiftOf(m))||(lo&&time(m.a)<lo)||(hi&&time(m.b)>hi))
 const bad=fixed.find(blocked)
 if(bad){
  const hit=bad.ms.find(m=>avoided.has(time(m.a)))
  if(hit)return {error:'Lớp cố định '+bad.c.code+' '+bad.id+' bắt đầu lúc '+time(hit.a)+' vào '+dayName(hit.d)+'. Hãy bỏ lớp cố định hoặc bỏ chọn giờ này.'}
  return {error:'Lớp cố định '+bad.c.code+' '+bad.id+' rơi vào thời gian bạn muốn nghỉ. Bỏ lớp cố định hoặc đổi giờ.'}
 }
 const out=[]
 for(const [i,g] of groups.entries()){
  const code=g[0]?.[0].c.code||[...wanted][i]||'Lớp kèm'
  if(!g.length&&courses.get(code)?.needsPair)return {error:code+' cần 1 lớp LT+BT và 1 lớp TN không trùng nhau. Kiểm tra các lớp đã đánh dấu và bộ lọc năm nhất.'}
  if(!g.length)return {error:code+' không còn lớp hợp lệ. Kiểm tra bộ lọc năm nhất và cặp LT, BT.'}
  const available=g.filter(pack=>!pack.some(blocked))
  if(!available.length&&avoided.size&&g.some(pack=>pack.every(l=>l.ms.every(m=>!off.has(m.d+'-'+shiftOf(m))&&(!lo||time(m.a)>=lo)&&(!hi||time(m.b)<=hi))))){
   const hits=unique(g.flat(2).flatMap(l=>l.ms.map(m=>time(m.a))).filter(t=>avoided.has(t))).sort()
   return {error:code+' không còn phương án sau khi loại giờ bắt đầu '+hits.join(', ')+'. Thử bỏ chọn giờ hoặc thêm lớp khác.'}
  }
  if(!available.length)return {error:'Tất cả lựa chọn của '+code+' đều vướng buổi nghỉ hoặc giới hạn giờ. Thử nới giờ hoặc thêm lớp.'}
  const valid=available.filter(pack=>pack.every(l=>fixed.every(f=>compatible(l,f))))
  if(!valid.length)return {error:code+' trùng với lớp cố định '+fixed.filter(f=>available.some(pack=>pack.some(l=>!compatible(l,f)))).map(l=>l.c.code+' '+l.id).join(', ')+'.'}
  out.push(valid)
 }
 return {groups:out}
}
function explain(groups){
 for(let i=0;i<groups.length;i++)for(let j=0;j<i;j++){
  const a=groups[i],b=groups[j]
  if(!a.some(x=>b.some(y=>x.every(l=>y.every(t=>compatible(l,t))))))return 'Không thể ghép '+a[0][0].c.code+' và '+b[0][0].c.code+' vì mọi cặp còn lại đều trùng lịch. Hãy thêm lựa chọn cho một trong hai môn.'
 }
 return 'Không có tổ hợp chung cho '+groups.map(g=>g[0][0].c.code).join(', ')+'. Thử thêm lớp cho môn ít lựa chọn nhất hoặc giảm số buổi bắt buộc nghỉ.'
}
$('addCodes').onclick=()=>{
 const missing=[],added=[]
 for(const code of unique($('codes').value.toUpperCase().split(/[\s,;]+/).filter(Boolean))){
  const c=courses.get(code)
  if(!c){missing.push(code);continue}
  wanted.add(code);added.push(code)
 }
 $('codeStatus').textContent='Đã nhận '+added.length+' môn.'+(missing.length?' Không tìm thấy '+missing.join(', '):'')
 $('codes').value=missing.join(' ');save();render()
}
const signature=ls=>ls.map(l=>l.id).sort().join(','),isSaved=ls=>favorites.includes(signature(ls))
function updateTools(){
 $('library').textContent='☆ Lịch đã lưu ('+favorites.length+')'
 $('tray').hidden=!wanted.size
 $('tray').innerHTML='<b>Đang xếp · '+[...wanted].reduce((sum,k)=>sum+courses.get(k).tc,0)+' TC</b>'+[...wanted].map(k=>'<button data-find="'+esc(k)+'">'+esc(k)+' · '+(courses.get(k).needsPair?pairSummary(courses.get(k)):choices(courses.get(k)).length||'Tất cả')+'</button>').join('')
 $('myTools').hidden=!selected.length
 $('myTools').innerHTML='<button id="saveMine">'+(isSaved(selected)?'★ Đã lưu':'☆ Lưu lịch')+'</button><button data-copy="mine">Chép mã lớp</button><button data-image="mine">Tải ảnh PNG</button>'
}
function updateResult(p){
 $('star').textContent=isSaved(p.ls)?'★ Đã lưu · Bỏ lưu':'☆ Lưu lịch'
 const scope=$('scope').value,s=scope==='term'?p.termStats:p.weekStats
 const labels={morning:s.morning+' buổi sáng',afternoon:s.afternoon+' buổi chiều',weekend:s.weekend+' ngày cuối tuần',earlyDays:s.earlyDays+' ngày trước 8 giờ',late:'Sớm nhất '+time(p.first),early:'Muộn nhất '+time(p.last)}
 const pref=$('pref').value,keys=pref==='priority'?plans.priorities:[pref]
 const compact=keys.includes('compact')
 $('gapHint').hidden=false
 $('gapHint').textContent='Thứ tự giữ lịch · '+plans.priorities.map(k=>priorityNames.get(k)).join(' → ')+(compact?' · Bỏ qua nghỉ trưa 11:45–12:30 và khoảng nghỉ tối đa 10 phút.':'')
 if(compact){
  const minutes=gapMinutes(p,scope)
  labels.compact='Thời gian chờ '+(minutes>=60?Math.floor(minutes/60)+' giờ ':'')+(minutes%60)+' phút'
 }
 const value=keys.map(k=>labels[k]).filter(Boolean).join(' · ')
 if(value)$('summary').textContent+=' · '+value+(scope==='term'?' (cả kỳ)':' (gộp)')
 const warnings=p.ls.filter(l=>l.lab||l.qs||l.mode)
 if(warnings.length)$('details').innerHTML='<p class="warn">Kiểm tra ghi chú thí nghiệm, tuần quân sự hoặc hình thức học của '+esc(warnings.map(l=>l.id).join(', '))+'.</p>'+$('details').innerHTML
 const w=+$('resultWeek').value
 if(w&&!p.ls.some(l=>l.ms.some(m=>m.ws.includes(w))))$('summary').textContent+=' · Tuần '+w+' không có lớp.'
}
function toggleSaved(ls){
 const k=signature(ls),i=favorites.indexOf(k)
 if(i<0)favorites.push(k);else favorites.splice(i,1)
 persist();updateTools()
 if(plans.length)page(current)
}
const restore=k=>k.split(',').map(id=>classes.get(id)).filter(Boolean)
function library(){
 $('savedList').innerHTML=favorites.length?'<div class="scroll"><table><thead><tr><th>Phương án</th><th>Cả kỳ</th><th>Lịch gộp</th><th>Giờ học</th><th>Thao tác</th></tr></thead><tbody>'+favorites.map((k,i)=>{
  const ls=restore(k),t=slots(ls,'term'),w=slots(ls,'week')
  return '<tr><td><b>Lịch '+(i+1)+'</b>'+ls.map(l=>'<div>'+esc(l.c.code+' · '+l.id)+'<br><small>'+l.ms.map(meeting).join('<br>')+'</small></div>').join('')+'</td><td>'+t.days.size+' ngày<br>'+t.sessions.size+' buổi</td><td>'+w.days.size+' ngày<br>'+w.sessions.size+' buổi</td><td>'+time(t.first)+' – '+time(t.last)+'</td><td><button data-use="'+i+'">Áp dụng</button> <button data-remove="'+i+'">Bỏ lưu</button></td></tr>'
 }).join('')+'</tbody></table></div>':'Bạn chưa lưu lịch nào. Bấm ☆ Lưu lịch ở phương án muốn so sánh.'
 if(!$('savedDialog').open)$('savedDialog').showModal()
}
$('library').onclick=$('compareSaved').onclick=library
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return
 const {find,use,remove,copy,image}=b.dataset
 if(find){
  for(const id of ['day','shift','cohort','program'])$(id).value=''
  $('free').checked=false;$('search').value=find;$('search').dispatchEvent(new Event('input'));$('search').focus()
 }
 if((b.id==='saveMine'||copy==='mine'||image==='mine')&&selected.some(pending)){
  const l=selected.find(pending)
  return alert(l.c.code+' còn thiếu lớp '+missingType(l)+'. Hãy chọn thêm lớp trước khi lưu hoặc xuất lịch.')
 }
 if(b.id==='star'||b.id==='saveMine')toggleSaved(b.id==='star'?plans[current].ls:selected)
 if(remove!==undefined){toggleSaved(restore(favorites[+remove]));library()}
 if(use!==undefined){
  selected=restore(favorites[+use]);save();$('savedDialog').close();$('planner').close();$('week').value='';render()
 }
 if(copy){
  const codes=(copy==='mine'?selected:plans[current].ls).map(l=>l.id).join(' ')
  try{await navigator.clipboard.writeText(codes);b.textContent='Đã chép';setTimeout(()=>b.textContent='Chép mã lớp',1500)}
  catch{prompt('Sao chép mã lớp',codes)}
 }
 if(image)exportImage(image==='mine'?selected:plans[current].ls,+$(image==='mine'?'week':'resultWeek').value)
})
document.addEventListener('keydown',e=>{
 if(!$('planner').open||$('savedDialog').open||$('viewer').hidden||e.target.matches('input,select,textarea')||e.altKey||e.ctrlKey||e.metaKey)return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();page(current+(e.key==='ArrowLeft'?-1:1))}
})
updateTools()
// Allocate lanes within each overlap group, including alternate teaching weeks.
function imageLanes(events){
 const ordered=[...events].sort((a,b)=>a.a-b.a||a.b-b.b)
 for(let i=0;i<ordered.length;){
  const start=i,ends=[]
  let until=ordered[i].b
  while(i<ordered.length&&ordered[i].a<until){
   const e=ordered[i++]
   let lane=ends.findIndex(end=>end<=e.a)
   if(lane<0)lane=ends.length
   ends[lane]=e.b;e.lane=lane;until=Math.max(until,e.b)
  }
  for(let j=start;j<i;j++)ordered[j].lanes=ends.length
 }
 return ordered
}
function scheduleCanvas(ls,week){
 const events=ls.flatMap(l=>l.ms.filter(m=>!week||m.ws.includes(week)).map(m=>({...m,l})))
 if(!events.length)return null
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const codes=unique(ls.map(l=>l.c.code)).sort(),days=Math.max(7,...events.map(e=>e.d))-1
 const margin=32,left=146,col=228,top=140,right=left+days*col,width=right+margin
 const start=Math.min(390,...events.map(m=>Math.floor(m.a/30)*30))
 const end=Math.max(1050,...events.map(m=>Math.ceil(m.b/30)*30))
 const y=t=>top+(t-start)*1.48,bottom=y(end)
 const font=(size,bold=false)=>(bold?'bold ':'')+size+'px Arial'
 function wrap(text,max,size,bold){
  ctx.font=font(size,bold)
  const lines=[]
  let line=''
  for(const token of text.split(/\s+/)){
   const test=line?line+' '+token:token
   if(ctx.measureText(test).width<=max){line=test;continue}
   if(line)lines.push(line)
   line=''
   for(const ch of token){
    if(ctx.measureText(line+ch).width>max){lines.push(line);line=''}
    line+=ch
   }
  }
  if(line)lines.push(line)
  return lines
 }
 const notes=[],blocks=[]
 for(let d=2;d<days+2;d++){
  for(const e of imageLanes(events.filter(m=>m.d===d))){
   const l=e.l,w=col/e.lanes-6,h=y(e.b)-y(e.a)-4
   const room=e.room||'Chưa có phòng',id=l.c.code+' · '+l.id+' · '+l.type
   const detail=range(e)+' · '+room+teacherText(e)
   let lines
   for(let size=16;size>=12;size--){
    lines=[[id,size-1,true],[l.c.name,size,true],[detail,size-1,false],...(!week?[['Tuần '+e.w.replace(/,\s*/g,', '),size-2,false]]:[])]
      .flatMap(([str,n,b])=>wrap(str,w-22,n,b).map(t=>({t,n,b})))
    if(lines.reduce((sum,r)=>sum+r.n+4,0)<=h-12)break
    lines=null
   }
   if(!lines){
    const num=notes.length+1
    notes.push(...wrap('['+num+']  '+dayName(d)+' · '+detail+' · '+id+' · '+l.c.name+(!week?' · Tuần '+e.w:''),right-left-12,15,false))
    lines=[{t:'['+num+'] '+l.c.code,n:13,b:true},{t:range(e),n:12},{t:l.id,n:12},{t:room,n:12}]
    while(lines.length>1&&lines.length*17>h-9)lines.pop()
   }
   blocks.push({x:left+(d-2)*col+e.lane*col/e.lanes+3,y:y(e.a)+2,w,h,lines,colors:palette[codes.indexOf(l.c.code)%palette.length]})
  }
 }
 const height=Math.ceil(bottom+58+(notes.length?notes.length*23+36:0))
 canvas.width=width*2;canvas.height=height*2;ctx.scale(2,2)
 function rect(x,y,w,h,color,r=0){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
 }
 function text(str,x,y,size,color,bold=false,align='left',max=width){
  ctx.fillStyle=color;ctx.font=font(size,bold);ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y,max)
 }
 const ink='#163c38',muted='#506c76',green='#106956'
 rect(0,0,width,height,'#ffffff')
 text('Thời khóa biểu',margin,39,31,ink,true)
 text('HUST   /   Học kỳ '+rows[0][0]+'   ·   '+currentSchedule().name,margin,73,16,muted,false,'left',width-350)
 text(week?'Tuần '+week:'Tất cả các tuần',right,41,22,green,true,'right')
 text(unique(events.map(m=>m.l.c.code)).length+' học phần   ·   '+events.length+' buổi trên bảng',right,72,15,muted,false,'right')
 rect(margin,96,right-margin,44,ink,7)
 text('Giờ học',(margin+left)/2,118,15,'white',true,'center')
 for(let i=0;i<days;i++)text(dayName(i+2),left+(i+.5)*col,118,17,'white',true,'center')
 rect(margin,top,right-margin,bottom-top,'#f8fbfc')
 rect(margin,y(750),right-margin,bottom-y(750),'#fbfaf7')
 for(const [a,b,name,bg,fg] of [[start,705,'SÁNG','#def2ed',green],[750,1050,'CHIỀU','#f9ebcf','#895413'],[1050,end,'TỐI','#e6e8fb','#48518b']]){
  if(b<=a)continue
  rect(margin,y(a),34,y(b)-y(a),bg)
  ctx.save();ctx.translate(margin+17,(y(a)+y(b))/2);ctx.rotate(-Math.PI/2)
  text(name,0,0,14,fg,true,'center',y(b)-y(a)-6);ctx.restore()
 }
 for(let t=start;t<=end;t+=30){
  if(t>690&&t<750)continue
  rect(left,y(t),right-left,1,t%60?'#e0e9ea':'#c9d9dc')
  text(time(t),left-13,y(t)+(t===start?11:t===end?-11:t===750?10:0),14,muted,t%60===0,'right')
 }
 for(let i=0;i<=days;i++)rect(left+i*col,top,1,bottom-top,'#cad9da')
 rect(margin,y(705),right-margin,y(750)-y(705),'#e3eeeb')
 text('NGHỈ TRƯA     11:45 – 12:30',(margin+right)/2,(y(705)+y(750))/2,15,'#44675e',true,'center')
 for(const block of blocks){
  const {x,y:by,w,h,lines,colors:[fg,bg]}=block
  rect(x,by,w,h,bg,7);rect(x,by,4,h,fg,2)
  let pos=by+7
  for(const {t,n,b} of lines){
   text(t,x+11,pos+n/2,n,fg,b,'left',w-19);pos+=n+4
  }
 }
 if(notes.length){
  text('Chi tiết',margin,bottom+30,16,ink,true)
  notes.forEach((line,i)=>text(line,left,bottom+30+i*23,15,ink))
 }
 text('Lịch dự kiến   ·   '+(week?'Tuần '+week:'Các lớp cùng giờ có thể học khác tuần'),margin,height-23,14,muted)
 return canvas
}
function exportImage(ls,week){
 const canvas=scheduleCanvas(ls,week)
 if(!canvas)return alert('Tuần này không có buổi học để xuất.')
 canvas.toBlob(blob=>{
  if(!blob)return alert('Không thể tạo ảnh.')
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='HUST-'+rows[0][0]+(week?'-tuan-'+week:'')+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
}

