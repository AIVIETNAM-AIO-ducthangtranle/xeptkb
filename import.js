// Read standard, unencrypted XLSX packages locally using the browser's ZIP deflate support.
async function readWorkbook(file){
 const bytes=new Uint8Array(await file.arrayBuffer()),v=new DataView(bytes.buffer),u=i=>v.getUint16(i,true),n=i=>v.getUint32(i,true),decode=b=>new TextDecoder().decode(b),files=new Map()
 let end=bytes.length-22
 while(end>=0&&n(end)!==0x06054b50)end--
 if(end<0)throw Error('Tệp không phải XLSX hợp lệ.')
 for(let i=n(end+16),j=u(end+10);j--;){
 let name=decode(bytes.slice(i+46,i+46+u(i+28))),p=n(i+42),a=p+30+u(p+26)+u(p+28)
 files.set(name,[u(i+10),bytes.slice(a,a+n(i+20))]);i+=46+u(i+28)+u(i+30)+u(i+32)
 }
 async function xml(name){
 let [method,b]=files.get(name)||[]
 if(!b)throw Error('Thiếu '+name)
 if(method===8)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
 let doc=new DOMParser().parseFromString(decode(b),'application/xml')
 if(doc.querySelector('parsererror'))throw Error('Lỗi đọc '+name)
 return doc
 }
 const strings=files.has('xl/sharedStrings.xml')?Array.from((await xml('xl/sharedStrings.xml')).getElementsByTagName('si'),x=>x.textContent):[]
 const fields=['Kỳ','Mã_lớp','Mã_lớp_kèm','Mã_HP','Tên_HP','Tên_HP_Tiếng_Anh','Khối_lượng','Ghi_chú','Thứ','Thời_gian','Tuần','Phòng','Loại_lớp','Mã_QL','Tuần QS','Khóa','Cần_TN','SL_Max','TeachingType','Giảng_viên','Trạng_thái']
 const clean=s=>s.toLowerCase().replace(/[\s_]/g,'')
 let out=[],seen=new Map()
 for(let name of files.keys()){
 if(!/^xl\/worksheets\/sheet\d+\.xml$/.test(name))continue
 let doc=await xml(name),cols
 for(let row of doc.getElementsByTagName('row')){
 let cells={}
 for(let c of row.getElementsByTagName('c')){
 let raw=c.getElementsByTagName('v')[0]?.textContent||'',t=c.getAttribute('t')
 cells[c.getAttribute('r').replace(/\d/g,'')]=String(t==='s'?strings[+raw]:t==='inlineStr'?c.textContent:raw).trim()
 }
 if(!cols){let keys=fields.map(f=>Object.keys(cells).find(k=>clean(cells[k])===clean(f)));if([1,3,4,8,9,10].every(i=>keys[i]))cols=keys;continue}
 let r=cols.map(k=>cells[k]||'')
 if(/^h[uủ]ỷ lớp$|^hủy lớp$/iu.test(r[20]))continue
 r.pop()
 for(const i of [0,1,2,8,17])r[i]=r[i].replace(/^(\d+)\.0+$/,'$1')
 if(r[1]&&r[3]&&r[4]&&!r[8]&&!r[9]&&!r[10]){
  if(seen.has(r[1])&&seen.get(r[1])!==r[3])throw Error('Trùng mã lớp '+r[1])
  seen.set(r[1],r[3]);out.push(r);continue
 }
 if(!r[1]&&!r[3])continue
 r[9]=r[9].replace(/[:\s]/g,'').replace(/[–—]/g,'-').split('-').map(t=>t.padStart(4,'0')).join('-')
 let [a,b]=r[9].split('-')
 if(!r[1]||!r[3]||!r[4]||!/^([2-8])$/.test(r[8])||!/^([01]\d|2[0-3])[0-5]\d-([01]\d|2[0-3])[0-5]\d$/.test(r[9])||a>=b||!weeks(r[10]).length||seen.has(r[1])&&seen.get(r[1])!==r[3])throw Error('Kiểm tra mã lớp, học phần, thứ, giờ và tuần tại '+name+', dòng '+row.getAttribute('r'))
 seen.set(r[1],r[3]);out.push(r)
 }
 }
 if(!out.length||new Set(out.map(r=>r[0])).size!==1)throw Error('Cần một kỳ và tiêu đề theo mẫu TKB HUST.')
 return out
}
window.addEventListener('DOMContentLoaded',()=>{
 $('upload').onclick=()=>$('file').click()
 $('resetData').hidden=!stored
 $('resetData').onclick=()=>{if(confirm('Quay lại dữ liệu FRC 15/12/2026 và lịch đã lưu của bản đó?')){localStorage.removeItem('hustData');location.reload()}}
 $('file').onchange=async e=>{
 let f=e.target.files[0];if(!f)return
 $('upload').disabled=true;$('upload').textContent='Đang đọc…'
 try{
 let rows=await readWorkbook(f),id=f.name+'-'+f.lastModified+'-'+f.size
 if(confirm('Dùng '+new Set(rows.map(r=>r[3])).size+' học phần, '+new Set(rows.map(r=>r[1])).size+' lớp kỳ '+rows[0][0]+'? Mỗi bản Excel có lịch lưu riêng.')){localStorage.setItem('hustData',JSON.stringify({rows,id,name:f.name}));location.reload()}
 }catch(err){alert('Không thể nhập. '+err.message)}
 finally{e.target.value='';$('upload').disabled=false;$('upload').textContent='↑ Nhập Excel'}
 }
})
