import {mkdirSync,copyFileSync} from 'node:fs'
mkdirSync('public/vendor',{recursive:true})
for(const f of ['pdf.min.mjs','pdf.worker.min.mjs'])copyFileSync('node_modules/pdfjs-dist/build/'+f,'public/vendor/'+f)
copyFileSync('node_modules/pdfjs-dist/LICENSE','public/vendor/LICENSE')
