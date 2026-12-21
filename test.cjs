const {chromium}=require(process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright'),assert=require('node:assert/strict')
;(async()=>{
let b=await chromium.launch({channel:'chrome',headless:true}),p=await b.newPage(),errors=[]
try{
p.on('pageerror',e=>errors.push(e.message));p.on('dialog',async d=>{console.log(d.message());await d.accept()})
await p.goto(require('url').pathToFileURL(process.cwd()+'/'+(process.argv[2]||'index.html')).href)
assert.equal(await p.evaluate(()=>new Set(rows.filter(r=>r[19]).map(r=>r[1])).size),305)
await p.fill('#search','ngo thanh trung 176782')
assert.match(await p.innerText('.card'),/Ngô Thành Trung/)
assert.match(await p.innerText('#grid'),/Ngô Thành Trung/)
await p.check('[data-pick="176782"]')
await p.click('#auto');await p.click('#solve');await p.waitForSelector('#viewer')
assert.match(await p.innerText('#board'),/Ngô Thành Trung/)
assert(await p.evaluate(()=>{
 const names=[],draw=CanvasRenderingContext2D.prototype.fillText
 CanvasRenderingContext2D.prototype.fillText=function(str,...args){names.push(str);return draw.call(this,str,...args)}
 try{scheduleCanvas(plans[0].ls,0)}finally{CanvasRenderingContext2D.prototype.fillText=draw}
 return names.join(' ').includes('Ngô Thành Trung')
}))
await p.click('#planner .close');await p.uncheck('[data-pick="176782"]')
console.log('Teacher search, calendar and PNG PASS')
await p.fill('#search','176700')
assert.equal(await p.locator('.card').count(),1)
await p.check('#hideFirst')
assert.equal(await p.locator('.card').count(),0)
await p.reload()
assert(await p.isChecked('#hideFirst'))
assert.equal(await p.innerText('#firstYear'),'K71')
const counts=await p.evaluate(()=>{
 const visible=matches().flatMap(x=>x.list)
 const auto=[...courses.values()].flatMap(optionsFor).flat()
 if([...visible,...auto].some(l=>l.year==='K71')||!visible.some(l=>l.year.replace(/ /g,'')==='K69,K70'))throw Error('Cohort filter failed')
 return [classes.size-visible.length,visible.length]
})
console.log('Hidden / visible classes',counts)
assert(counts[0]>0&&counts[1]>0)
await p.uncheck('#hideFirst')
await p.fill('#search','176700')
assert.equal(await p.locator('.card').count(),1)
await p.fill('#search','it2022');assert.equal(await p.locator('.card').count(),4)
await p.click('.card [data-add="178820"]');assert.equal(await p.locator('.event').count(),2)
assert(await p.evaluate(()=>{let a=selected[0],m=a.ms[0];return clash(a,{ms:[m]})&&!clash(a,{ms:[{...m,ws:[32]}]})&&!clash(a,{ms:[{...m,a:m.b,b:m.b+30}]})}));await p.reload();assert.equal(await p.locator('.event').count(),2)
await p.selectOption('#week','32');assert.equal(await p.locator('.event').count(),0)
await p.selectOption('#week','25');assert.equal(await p.locator('.event').count(),2)
await p.click('#chosen button');await p.fill('#search','thong ke ung dung va quy hoach');await p.check('[data-want="IT2022"]')
await p.fill('#search','MI1121');await p.check('[data-want="MI1121"]');await p.click('#auto');await p.click('#solve');await p.waitForSelector('#viewer')
const total=await p.evaluate(()=>plans.length)
assert(total>5)
console.log('UI count',total)
await p.click('#last');assert.equal(await p.inputValue('#page'),String(total))
await p.click('#prev');assert.equal(await p.inputValue('#page'),String(total-1))
await p.fill('#page','4');await p.press('#page','Enter');await p.click('#next')
assert.equal(await p.inputValue('#page'),'5')
await p.click('#showInfo');assert(await p.isVisible('#details'))
await p.click('#showInfo')
await p.selectOption('#pref','random');assert.equal(await p.evaluate(()=>plans.length),total)
await p.selectOption('#pref','days');await p.click('.settings summary');await p.check('#showWeeks')
assert((await p.innerText('#board')).includes('Tuần'))
await p.locator('#zoom').press('ArrowRight');assert.equal(await p.innerText('#zoomLabel'),'105%')
await p.uncheck('#showWeeks');await p.click('.settings summary')
await p.locator('#zoom').press('ArrowLeft')
await p.evaluate(()=>{document.activeElement.blur();document.querySelector('#planner').scrollTop=0})
if(process.env.PREVIEW)await p.screenshot({path:'preview.png'})
await p.setViewportSize({width:390,height:844})
assert(await p.evaluate(()=>{const d=document.querySelector('#planner');return d.scrollWidth<=d.clientWidth+1}))
await p.setViewportSize({width:1280,height:800})
await p.click('[data-plan="0"]');console.log(await p.innerText('#stats'))
assert(await p.evaluate(()=>selected.every(a=>selected.every(b=>compatible(a,b)))&&selected.some(l=>l.c.code==='IT2022')&&selected.some(l=>l.c.code==='MI1121')))
await p.fill('#search','IT2022')
for(const id of ['178819','178820'])await p.check('[data-pick="'+id+'"]')
await p.reload()
assert.equal(await p.locator('[data-pick]:checked').count(),2)
await p.click('#auto')
await p.click('[data-drop="MI1121"]')
await p.click('#solve')
await p.selectOption('#pref','sessions')
await p.waitForSelector('[data-plan="0"]')
assert(await p.evaluate(()=>plans.every(p=>p.ls.filter(l=>l.c.code==='IT2022').length===1&&p.ls.some(l=>['178819','178820'].includes(l.id)))&&plans[0].ls.some(l=>l.c.code==='MI1121')))
await p.click('[data-plan="0"]')
await p.click('#auto');await p.click('#solve');await p.selectOption('#scope','week');await p.waitForSelector('[data-plan="0"]')
await p.click('#planner .close')
assert(await p.evaluate(async()=>{
 const m=(d,a,ws=[25,26])=>({d,a,b:a+45,ws})
 const fixed={c:{},ms:[m(2,420)]},c={}
 const oneDay={c,ms:[m(2,750),m(2,1080)]},twoDays={c,ms:[m(3,420),m(3,510)]}
 const g=[[[oneDay],[twoDays]]]
 for(const scope of ['term','week']){
  const list=await enumerate(g,[fixed]),days=order([...list],'days',scope),sessions=order([...list],'sessions',scope)
  if(days[0].ls[1]!==oneDay||sessions[0].ls[1]!==twoDays||(scope==='term'?sessions[0].sessions:sessions[0].weekSessions)!==(scope==='term'?4:2))return false
 }
 const split={ms:[m(2,420,[25]),m(2,420,[26]),m(2,510,[26])]}
 if(measure([split],'term').sessions!==2||measure([split],'week').sessions!==1)return false
 const mi=courses.get('MI1121'),pair=optionsFor(mi).find(x=>x.length===2)
 picks.add(pair[1].id)
 if(optionsFor(mi).length!==1||optionsFor(mi)[0][0]!==pair[0])return false
 picks.delete(pair[1].id)
 const groups=['IT2022','MI1121','SSH1111'].map(x=>optionsFor(courses.get(x)))
 const all=groups.reduce((acc,g)=>acc.flatMap(ls=>g.filter(pack=>pack.every(a=>ls.every(b=>compatible(a,b)))).map(pack=>ls.concat(pack))),[[]])
 for(const pref of ['days','sessions'])for(const scope of ['term','week']){
  const expected=all.map(ls=>{const m=measure(ls,scope);return pref==='days'?[m.days,m.sessions]:[m.sessions,m.days]}).sort(compare)
  const results=order(await enumerate(groups,[]),pref,scope)
  const ids=ls=>ls.map(l=>l.id).sort().join(',')
  if(all.map(ids).sort().join('|')!==results.map(p=>ids(p.ls)).sort().join('|'))return false
  const got=results.map(p=>rank(p,pref,scope))
  if(!expected.length||JSON.stringify(expected)!==JSON.stringify(got))return false
 }
 return true
}))
console.log('Candidate persistence, LT/BT pairing, objective tradeoff and exhaustive ranking PASS')

await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=390))
await p.setViewportSize({width:1440,height:950})
await p.reload()
await p.click('.bulk summary')
await p.fill('#codes','IT2022, MI1121 SSH1111 invalid')
await p.click('#addCodes')
assert.match(await p.innerText('#codeStatus'),/INVALID/)
await p.fill('#search','IT2022 D9-402')
assert.equal(await p.locator('.card').count(),3)
await p.click('[data-visible="IT2022"]')
assert.equal(await p.locator('[data-pick]:checked').count(),3)
await p.click('#auto')
await p.click('[data-day="2"]');await p.click('[data-day="4"]')
await p.click('#solve')
assert.match(await p.innerText('#status'),/IT2022/)
await p.click('#clearBusy')
await p.selectOption('#keep1','afternoon')
await p.selectOption('#keep2','days')
await p.selectOption('#keep3','sessions')
await p.click('#avoidFirst')
assert.equal(await p.locator('#startTimes input:checked').count(),2)
await p.reload();await p.click('#auto')
assert.equal(await p.locator('#startTimes input:checked').count(),2)
assert(await p.evaluate(()=>{
 const it=courses.get('IT2022').list.map(l=>[l])
 const result=checkGroups([it],[])
 return result.groups[0].map(pack=>pack[0].id).join(',')==='178821'&&checkGroups([], [classes.get('178820')]).error.includes('12:30')
}))
await p.click('#solve');await p.waitForSelector('#viewer')
assert(await p.evaluate(()=>plans.length>0&&plans.every(p=>p.ls.every(l=>l.ms.every(m=>![405,750].includes(m.a))))))
assert.deepEqual(await p.evaluate(()=>plans.priorities),['afternoon','days','sessions'])
assert(await p.evaluate(()=>plans.every((v,i)=>i===0||plans[i-1].weekStats.afternoon<=v.weekStats.afternoon)))
assert.match(await p.innerText('#summary'),/buổi chiều/)
console.log('Exact start exclusions PASS',await p.evaluate(()=>plans.length))
await p.click('#back')
await p.uncheck('#startTimes input[value="12:30"]')
assert(await p.evaluate(()=>checkGroups([courses.get('IT2022').list.map(l=>[l])],[]).groups[0].length===3))
await p.click('#allowStarts')
assert.equal(await p.locator('#startTimes input:checked').count(),0)
await p.click('[data-off="2-1"]')
await p.fill('#earliest','06:45')
await p.click('#solve')
await p.waitForSelector('#viewer')
assert(await p.evaluate(()=>plans.every(p=>p.ls.every(l=>l.ms.every(m=>m.d!==2||shiftOf(m)!==1)))))
await p.selectOption('#scope','term')
assert(await p.evaluate(()=>{
 const m=(a,b,d=2,ws=[25])=>({a,b,d,ws})
 const score=(...ms)=>gapMinutes({ls:[{ms}]},'term')
 const split={ls:[{ms:[m(405,495),m(555,630,2,[26])]}]}
 return score(m(505,605),m(405,495))===0&&score(m(405,495),m(555,630))===60&&
  score(m(615,705),m(750,840))===0&&score(m(615,705),m(795,840))===45&&
  score(m(405,495),m(555,630,3))===0&&gapMinutes(split,'term')===0&&gapMinutes(split,'week')===60&&
  gapMinutes({ls:[{ms:[m(405,605),m(505,550),m(615,705)]}]},'week')===0
}))
await p.selectOption('#pref','compact')
for(const scope of ['week','term']){
 await p.selectOption('#scope',scope)
 assert.match(await p.innerText('#summary'),/Thời gian chờ/)
 assert(await p.evaluate(scope=>plans.every((plan,i)=>!i||compare(rank(plans[i-1],'compact',scope),rank(plan,'compact',scope))<=0),scope))
}
console.log('Compact schedules, lunch and alternating weeks PASS')
for(const pref of ['morning','afternoon','weekend','earlyDays']){
 await p.selectOption('#pref',pref)
 assert(await p.evaluate(pref=>plans.every((p,i)=>{
  const s=slots(p.ls,'term'),week=slots(p.ls,'week')
  const count=pref==='earlyDays'?new Set(p.ls.flatMap(l=>l.ms.filter(m=>m.a<480).flatMap(m=>m.ws.map(w=>10*w+m.d)))).size:pref==='weekend'?[...s.days].filter(d=>d%10>=7).length:[...s.sessions].filter(b=>b%3===(pref==='morning'?0:1)).length
  return p.termStats[pref]===count&&p.weekDays===week.days.size&&p.days===s.days.size&&p.sessions===s.sessions.size&&(!i||plans[i-1].termStats[pref]<=count)
 }),pref))
}
await p.click('#star');await p.click('#next');await p.click('#star')
await p.click('#compareSaved')
assert.equal(await p.locator('#savedList tbody tr').count(),2)
await p.click('#savedDialog .close')

await p.selectOption('#resultWeek','25')
assert(await p.evaluate(()=>document.querySelectorAll('.lesson button').length===plans[current].ls.flatMap(l=>l.ms.filter(m=>m.ws.includes(25))).length))
await p.selectOption('#resultWeek','')
const download=p.waitForEvent('download')
await p.click('[data-image="result"]')
const png=await download
const readPNG=async file=>{
 const bytes=require('fs').readFileSync(await file.path())
 assert.equal(bytes.toString('ascii',1,4),'PNG')
 assert(bytes.readUInt32BE(16)>2800&&bytes.readUInt32BE(20)>2000)
}
await readPNG(png)
if(process.env.PNG_PREVIEW){
 const preview=await p.evaluate(()=>{
  const canvas=scheduleCanvas(plans[current].ls,0)
  const thumb=document.createElement('canvas');thumb.width=1100;thumb.height=1100*canvas.height/canvas.width
  thumb.getContext('2d').drawImage(canvas,0,0,thumb.width,thumb.height)
  return thumb.toDataURL().split(',')[1]
 })
 require('fs').writeFileSync('lich-mau.png',Buffer.from(preview,'base64'))
}
assert(await p.evaluate(()=>{
 const m=(a,b,d,ws)=>({a,b,d,ws,w:ws.join(','),room:'D9-402'})
 const l={id:'123456',type:'TN',c:{name:'Học phần thử nghiệm',code:'AB1234'},ms:[m(405,450,2,[25]),m(405,495,2,[26]),m(1080,1230,8,[26])]}
 const all=scheduleCanvas([l],0),one=scheduleCanvas([l],25)
 return all.width>one.width&&all.height>one.height&&!scheduleCanvas([l],27)&&imageLanes(l.ms.slice(0,2)).every(e=>e.lanes===2)
}))
assert(require('fs').statSync(await png.path()).size>5000)
await p.selectOption('#pref','days')
await p.selectOption('#scope','term')
await p.evaluate(()=>{document.activeElement.blur();document.querySelector('#planner').scrollTop=0})
if(process.env.PREVIEW)await p.screenshot({path:'preview.png'})
await p.reload();await p.click('#library')
assert.equal(await p.locator('#savedList tbody tr').count(),2)
await p.click('[data-use="1"]')
await p.selectOption('#week','25')
const mineDownload=p.waitForEvent('download')
await p.click('[data-image="mine"]')
const minePng=await mineDownload
await readPNG(minePng);assert.match(minePng.suggestedFilename(),/tuan-25/)
console.log('PNG grid, alternate weeks, evening and both download buttons PASS')
assert(await p.evaluate(()=>isSaved(selected)))
console.log('Availability, filters, favorites, PNG, week and sort PASS')
console.log(await p.evaluate(async()=>{
 const g=Array.from({length:5},(_,i)=>{const c={};return Array.from({length:10},(_,j)=>[{id:i+'-'+j,c,ms:[{d:i+2,a:420,b:510,ws:[22,25,26,27]}]}])})
 const start=performance.now(),a=await enumerate(g,[])
 order(a,'days','term')
 if(a.length!==100000||a[99999].days!==20)throw Error('Large result count')
 return '100,000 synthetic results in '+Math.round(performance.now()-start)+' ms'
}))

console.log(await p.evaluate(async()=>{
 const groups=['IT2022','MI1121','SSH1111'].map(x=>optionsFor(courses.get(x)))
 const all=await enumerate(groups,[])
 for(const scope of ['term','week']){
  const score=p=>[scope==='term'?p.days:p.weekDays,scope==='term'?p.sessions:p.weekSessions,gapMinutes(p,scope)]
  const expected=all.map(score).sort(compare)
  for(const limit of [1,9,171,all.length]){
   const kept=await enumerate(groups,[],()=>true,()=>{},scope,limit)
   if(!!kept.capped!==(limit<all.length)||JSON.stringify(order(kept,'priority',scope).map(score))!==JSON.stringify(expected.slice(0,limit)))throw Error('Mismatch '+scope+' '+limit)
  }
 }
 for(const scope of ['term','week'])for(const first of priorityNames.keys()){
  const keys=[...new Set([first,'afternoon','compact','days'])].slice(0,3)
  const score=p=>keys.map(k=>metric(p,k,scope))
  const expected=all.map(score).sort(compare).slice(0,23)
  const actual=order(await enumerate(groups,[],()=>true,()=>{},scope,23,keys),'priority',scope).map(score)
  if(JSON.stringify(expected)!==JSON.stringify(actual))throw Error('Custom ranking '+first+' '+scope)
 }
 return 'Top schedules match full ranking in both scopes and all priority modes'
}))
if(process.env.MILLION)console.log(await p.evaluate(async()=>{
 const groups=Array.from({length:6},(_,i)=>{
  const c={}
  return Array.from({length:i===5?11:10},(_,j)=>[{id:i+'-'+j,c,ms:[{d:i===5&&j===10?2:i+2,a:i===5?510:420,b:i===5?600:500,ws:[25]}]}])
 })
 const all=await enumerate(groups,[])
 order(all,'priority','term')
 if(!all.capped||all.length!==1000000||all.filter(p=>p.days===5).length!==100000||all[0].days!==5)throw Error('Million limit')
 all.length=0
 for(const l of groups[5].flat())if(l.ms[0].d===7){l.ms[0].a=750;l.ms[0].b=840}
 const best=await enumerate(groups,[],()=>true,()=>{},'term',RESULT_LIMIT,['afternoon','sessions','days'])
 if(!best.capped||best.length!==1000000||best.filter(p=>p.termStats.afternoon===0).length!==100000)throw Error('Afternoon limit')
 return 'Afternoon and default priorities PASS. 1,100,000 combinations, retained 1,000,000 including all 100,000 best schedules'
}))
const frc=process.env.USERPROFILE+'/Downloads/TKB_HUST_20262_By_FRC.xlsx'
await p.setInputFiles('#file',frc)
await p.waitForFunction(()=>document.getElementById('info').textContent.includes('By_FRC.xlsx'))
assert(await p.evaluate(()=>JSON.stringify(rows)===JSON.stringify(sourceRows)&&classes.size===6132&&courses.size===1671))
assert(await p.evaluate(()=>{
 const paired=[...courses.values()].filter(c=>c.needsPair)
 return paired.length===73&&paired.every(c=>{
  const main=c.list.filter(l=>l.type==='LT+BT'),labs=c.list.filter(l=>l.type==='TN')
  const expected=main.flatMap(a=>labs.filter(b=>!clash(a,b)).map(b=>a.id+'-'+b.id))
  return JSON.stringify(expected)===JSON.stringify(optionsFor(c).map(pack=>pack.map(l=>l.id).join('-')))
 })&&optionsFor(courses.get('BF2703')).every(pack=>pack.length===1)&&optionsFor(courses.get('MIL1210')).length===0
}))
await p.fill('#search','IT3090')
assert.match(await p.innerText('.course.open .pairNote'),/1 LT\+BT và 1 TN/)
const lectures='[data-course="IT3090"][data-group="LT+BT"]',labs='[data-course="IT3090"][data-group="TN"]'
await p.check(lectures)
assert.equal(await p.locator('[data-pick]:checked').count(),2)
await p.check('[data-pick="774638"]')
assert(await p.locator(labs).evaluate(el=>el.indeterminate))
assert.equal(await p.evaluate(()=>optionsFor(courses.get('IT3090')).length),2)
await p.check(labs)
await p.uncheck('[data-pick="178803"]')
assert(await p.isChecked(labs))
await p.reload();await p.fill('#search','IT3090')
assert(await p.isChecked(labs))
assert(await p.locator(lectures).evaluate(el=>el.indeterminate))
await p.click('#auto');await p.click('#solve');await p.waitForSelector('#viewer')
assert(await p.evaluate(()=>plans.length===7&&plans.every(p=>p.ls.some(l=>l.id==='178804')&&p.ls.filter(l=>l.type==='TN').length===1)))
await p.click('#planner .close')
await p.uncheck(labs)
assert(await p.isChecked('[data-pick="178804"]'))
await p.click('[data-clear="IT3090"]')
console.log('Independent LT+BT and TN selections PASS')
await p.click('.card [data-add="178804"]')
assert.match(await p.innerText('#chosen'),/thêm 1 lớp TN/)
await p.click('#auto');await p.click('#solve');await p.waitForSelector('#viewer')
assert.equal(await p.evaluate(()=>plans.length),7)
await p.click('#apply')
assert(await p.evaluate(()=>selected.length===2&&!selected.some(pending)&&selected.every(l=>l.c.code==='IT3090')))
await p.click('#chosen [data-add="178804"]')
assert.match(await p.innerText('#chosen'),/thêm 1 lớp LT/)
await p.click('#chosen button')
await p.check('[data-pick="774638"]')
await p.click('#auto');await p.click('#solve');await p.waitForSelector('#viewer')
assert.equal(await p.evaluate(()=>plans.length),2)
await p.click('#back');await p.click('#avoidFirst');await p.click('#solve')
assert.match(await p.innerText('#status'),/IT3090/)
await p.click('#clearBusy');await p.click('#planner .close')
await p.check('[data-pick="178804"]')
await p.click('#auto');await p.click('#solve');await p.waitForSelector('#viewer')
assert.deepEqual(await p.evaluate(()=>plans.map(p=>p.ls.map(l=>l.id))),[['178804','774638']])
await p.click('#apply')
console.log('FRC and 73 LT+BT / TN courses PASS')
let f=process.env.USERPROFILE+'/Downloads/TKB ky 20262-du kien cap nhat ngay 04122026.xlsx'
await p.setInputFiles('#file',f);await p.waitForFunction(()=>document.getElementById('info').textContent.includes('04122026.xlsx'))
console.log(await p.evaluate(()=>[rows.length,courses.size,classes.size,JSON.stringify(rows)===JSON.stringify(sourceRows)]))
assert(await p.evaluate(()=>rows.length===4617&&courses.size===1384&&classes.size===4313&&courses.get('IT2022').list.length===4))
await p.fill('#search','IT2022')
await p.check('[data-pick="178820"]')
await p.click('.card [data-add="178820"]')
await p.click('#saveMine')
await p.click('#auto');await p.click('#avoidFirst');await p.click('#planner .close')
await p.reload()
await p.click('#newSchedule');await p.fill('#tabName','Điện');await p.click('#tabSubmit')
assert(await p.evaluate(()=>!selected.length&&!wanted.size&&!favorites.length&&!avoided.size&&!picks.size&&!$('search').value))
await p.fill('#search','MI1121');await p.check('[data-want="MI1121"]')
await p.click('#auto');await p.click('[data-off="2-0"]');await p.click('#solve');await p.waitForSelector('#viewer');await p.click('#apply')
await p.click('#renameSchedule');await p.fill('#tabName','Điện tử');await p.click('#tabSubmit')
await p.reload()
assert.equal(await p.innerText('#scheduleTabs [aria-pressed=true]'),'Điện tử')
assert(await p.evaluate(()=>selected.every(l=>l.c.code==='MI1121')&&selected.length&&off.has('2-0')&&wanted.has('MI1121')))
await p.click('#newSchedule');await p.selectOption('#copySource','main')
await p.check('#copySettings');await p.click('#tabSubmit')
assert(await p.evaluate(()=>selected[0].id==='178820'&&picks.has('178820')&&wanted.has('IT2022')&&!favorites.length&&avoided.size===2&&!off.size))
await p.click('#chosen button');await p.reload()
assert(await p.evaluate(()=>!selected.length&&wanted.has('IT2022')&&avoided.size===2))
await p.click('#deleteSchedule')
await p.click('[data-schedule="main"]')
assert(await p.evaluate(()=>selected[0].id==='178820'&&picks.has('178820')&&wanted.size===1&&favorites.length===1&&avoided.size===2&&!off.size))
await p.locator('#scheduleTabs button').last().click()
assert.equal(await p.inputValue('#search'),'MI1121')
await p.click('#deleteSchedule')
await p.reload()
assert(await p.evaluate(()=>schedules.items.length===1&&selected[0].id==='178820'&&favorites.length===1))
await p.click('#newSchedule');await p.selectOption('#copySource','main');await p.click('#tabSubmit')
assert(await p.evaluate(()=>selected[0].id==='178820'&&wanted.has('IT2022')&&!avoided.size&&!favorites.length))
await p.click('#deleteSchedule')
console.log('Current and inactive tab copy, optional settings and independent edits PASS')
console.log('Tab migration, switching, filters, separate schedules, rename, reload and delete PASS')
assert.deepEqual(errors,[]);console.log('PASS')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})



