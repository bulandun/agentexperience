import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('vendor',{recursive:true})
for(const f of ['pdf.min.mjs','pdf.worker.min.mjs'])copyFileSync('node_modules/pdfjs-dist/build/'+f,'vendor/'+f)
copyFileSync('node_modules/pdfjs-dist/LICENSE','vendor/LICENSE')
