const {chromium}=require(process.env.USERPROFILE+'/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright')
;(async()=>{
 const b=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await b.newPage()
 await p.goto(require('url').pathToFileURL(process.cwd()+'/index.html').href)
 await p.evaluate(()=>document.getElementById('file').onchange=null)
 await p.setInputFiles('#file',process.argv[2])
 const rows=await p.evaluate(()=>readWorkbook(document.getElementById('file').files[0]))
 console.log(rows.length,rows[0],new Set(rows.map(r=>r[1])).size)
 require('fs').writeFileSync('data.js','window.sourceRows='+JSON.stringify(rows).replace(/<\//g,'<\\/'))
 }finally{await b.close()}
})()
