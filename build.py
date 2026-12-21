from pathlib import Path
import json,sys
if len(sys.argv)>1:
 import subprocess
 subprocess.run(['node','build-data.cjs',sys.argv[1]],check=True)
read=lambda f:Path(f).read_text(encoding='utf-8-sig')
html=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
for f in ['data.js','import.js','app.js','extras.js','tabs.js']:
 script=read(f).replace('</script>',r'<\/script>')
 html=html.replace('<script src="'+f+'"></script>','<script>'+script+'</script>')
Path('Lich-HUST.html').write_text(html,encoding='utf8')
