import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs'
let assets={}
for(let file of ['index.html','style.css','app.js','tests.js','vendor/pdf.min.mjs','vendor/pdf.worker.min.mjs','vendor/LICENSE']) assets['/'+file]=read('public/'+file,'utf8')
mkdirSync('worker',{recursive:true})
write('worker/index.js','const assets='+JSON.stringify(assets)+';\n'+read('crawler.mjs','utf8'))
