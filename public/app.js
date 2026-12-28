const $=s=>document.querySelector(s),app=$('#app'),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),parse=s=>new DOMParser().parseFromString(s,'text/html')
const icon=(d,n=25)=>'<svg width="'+n+'" height="'+n+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'
$('#logo').innerHTML=icon(Array.from({length:12},(_,i)=>'<path transform="rotate('+i*30+' 12 12)" d="M12 2v6l3 3"/>').join(''),32)
let saved=[],current,tab,sourceType='URL'
try{saved=JSON.parse(localStorage.axProjects||'[]')}catch{}
function show(html){$('#modal article').innerHTML=html;$('#modal').showModal()}
$('#close').onclick=()=>$('#modal').close()
$('#guide').onclick=()=>show('<h2>How it works</h2><h3>Import</h3><p>Choose a website, document or catalogue. Document and catalogue files are processed in your browser. Website scans request up to six public pages from our server.</p><h3>Review</h3><p>Compare the original with the agent view. Check any missing fields, then search the output to see which records match. This is a local text test, not a live AI evaluation.</p><h3>Export</h3><p>Download the optimised copy. HTML retains original scripts and dependencies. Deploy trusted code only. Documents export as JSON and catalogues as Schema.org JSON-LD. Save locally keeps your eight most recent saved projects in this browser.</p>')
const categories=[
['<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4" ry="10"/><path d="M2 12h20"/>','Website','Make page content and search forms easier for agents to identify.','Website URL'],
['<path d="M5 2h9l5 5v15H5zM14 2v6h5M9 12h6M9 16h5"/>','Document','Turn long documents into searchable sections with source references.','PDF · DOCX · TXT · MD'],
['<path d="M2 7l10-5 10 5v11l-10 5-10-5zM2 7l10 5 10-5M12 12v11M7 4.5l10 5"/>','Product catalogue','Organise products, prices and availability into structured records.','CSV · JSON']]
function landing(){
app.innerHTML='<div class="landing"><canvas class="wave"></canvas><section class="intro"><h1>Optimise for <span>AI agents.</span></h1><p>What would you like to optimise?</p></section><section class="choices">'+categories.map(([i,t,p,f],j)=>'<button class="choice" id="c'+j+'"><span class="symbol">'+icon(i)+'</span><span class="go">'+icon('<path d="M9 5l7 7-7 7"/>',19)+'</span><h2>'+t+'</h2><p>'+p+'</p><strong>'+f+'</strong></button>').join('')+'</section><section class="recent"><div class="row">Recent projects<button class="mutelink" id="example">Explore examples</button></div><div id="list"></div></section></div>'
$('#c0').onclick=importPage;$('#c1').onclick=()=>intake(1);$('#c2').onclick=()=>intake(2);$('#example').onclick=()=>{show('<h2>Explore examples</h2>'+categories.map((c,i)=>'<button class="file" data-demo="'+i+'">'+icon(c[0])+['Nursery website','Visitor guide','Furniture catalogue'][i]+'</button>').join(''));document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>{$('#modal').close();sample(+b.dataset.demo)})}
$('#list').innerHTML=saved.length?saved.map((p,i)=>'<button class="file" data-i="'+i+'">'+icon('<path d="M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2z"/>',20)+esc(p.name)+'<span>Open</span></button>').join(''):'<small>Projects you create will appear here on this device.</small>'
document.querySelectorAll('.file').forEach(b=>b.onclick=()=>review(saved[b.dataset.i]))
wave()
}
function wave(){let c=$('.wave');if(!c)return;let w=c.clientWidth,h=c.clientHeight;c.width=w*2;c.height=h*2;let g=c.getContext('2d');g.scale(2,2)
for(let j=0;j<50;j++){let f=j/49;for(let x=0;x<w;x+=4){let t=x/w,y=h*(.49+.21*Math.sin(8*t-2.2+f*2.6)+.16*Math.cos(t*13+f*2)+.19*(f-.5));let a=(.16+.71*Math.pow(Math.cos(f*5+t*3),2))*(.42+.58*Math.sin(t*Math.PI));g.fillStyle='rgba('+Math.round(121+68*(1-t))+','+Math.round(103+98*t*t)+',255,'+a+')';g.beginPath();g.arc(x,y,.55+.58*Math.cos(t*5+f)**2,0,7);g.fill()}}}
window.onresize=wave;$('#home').onclick=landing;$('#projects').onclick=()=>{landing();$('.recent').scrollIntoView()}
function page(title,desc,html){app.innerHTML='<section class="page narrow"><button id="back" class="mutelink">Home / '+title+'</button><h1>'+title+'</h1><p class="muted">'+desc+'</p><form class="panel">'+html+'<p class="error" role="alert"></p></form></section>';$('#back').onclick=landing;scrollTo(0,0)}
function example(){optimise('<!doctype html><html><head><title>Fern & Field</title><style>body{background:#f1f2e7;color:#254731;font:20px Georgia;margin:8%}h1{font-size:56px}input,button{padding:10px;font:inherit}</style></head><body><h1>Fern & Field</h1><p>Explore our Oxford nursery collection of native trees and wildflowers.</p><form role="search" action="/plants"><input name="q" type="search" placeholder="Search plants"><button>Search</button></form></body></html>','',false,true)}
function optimise(raw,url,built=false,demo=false,collect=false){
let d=parse(raw),q=s=>d.querySelector(s),changes=[],name=d.title.trim()||q('h1')?.textContent.trim()||'Imported page'
if(url&&!q('base')){let base=d.createElement('base');base.href=url;d.head.prepend(base);changes.push('Set the original URL as the base for relative links and assets.')}
if(!d.title&&q('h1')){d.title=name;changes.push('Used the main heading as the page title.')}
let desc=q('meta[name=description]')?.content||q('p')?.textContent.trim().slice(0,240)
if(desc&&!q('meta[name=description]')){let m=d.createElement('meta');m.name='description';m.content=desc;d.head.append(m);changes.push('Added a description from the first paragraph.')}
if(!q('main,[role=main]')&&q('h1')&&!q('header,footer,nav,aside')&&!d.body.hasAttribute('role')){let main=d.createElement('main');while(d.body.firstChild)main.append(d.body.firstChild);d.body.append(main);changes.push('Grouped the page content in a main landmark. Check CSS layout after wrapping.')}
for(let f of d.querySelectorAll('input:not([type=hidden]),textarea,select')){if(!f.labels?.length&&!f.hasAttribute('aria-label')&&!f.hasAttribute('aria-labelledby')&&f.placeholder){f.setAttribute('aria-label',f.placeholder);changes.push('Added an accessible field name from “'+f.placeholder+'”.')}}
let i=0;for(let form of d.forms){i++;if(!form.hasAttribute('toolname')&&form.method==='get'&&form.getAttribute('role')==='search'&&form.querySelector('input[name][type=search]')&&!form.querySelector('input[type=password],input[type=file]')){form.setAttribute('toolname','search_site_'+i);form.setAttribute('tooldescription','Search '+name+' using the search field.');changes.push('Annotated search form '+i+' for WebMCP. Verify its behaviour before publishing.')}}
if(!q('script[type="application/ld+json"]')&&name!=='Imported page'){let data={'@context':'https://schema.org','@type':'WebPage',name,description:desc||undefined,url:url||undefined};let s=d.createElement('script');s.type='application/ld+json';s.textContent=JSON.stringify(data,null,2).replaceAll('<','\\u003c');d.head.append(s);changes.push('Generated Schema.org JSON-LD from visible content.')}
let result={name,raw,url,html:'<!doctype html>\n'+d.documentElement.outerHTML,changes,built,demo,id:Date.now()};if(collect)return result;review(result)}
function review(p){if(p.kind)return output(p);current=p;app.innerHTML='<section class="page"><button class="mutelink" id="back">All projects</button><div class="row"><h1>'+esc(p.name)+'</h1><div class="tools"><button class="secondary" id="save">Save locally</button><button class="primary" id="export">Download HTML</button></div></div><p class="muted">'+(p.demo?'Sample page · The search endpoint is illustrative.':p.built?'Generated website · Try the search field in Human view.':'Imported page · Scripts and network requests are blocked in preview. Export retains the original code.')+'</p><div class="tools"><div class="tabs">'+['Human view','Agent view','Changes','Code'].map(t=>'<button>'+t+'</button>').join('')+'</div>'+(p.built?'':'<label><input type="checkbox" id="before" style="width:auto"> Show original</label>')+'</div><div id="view" class="panel"></div></section>'
$('#back').onclick=landing;$('#save').onclick=()=>{try{let next=[p,...saved.filter(x=>x.id!==p.id)].slice(0,8);localStorage.axProjects=JSON.stringify(next);saved=next;$('#save').textContent='Saved on device'}catch{show('<p>Local storage is full or unavailable. Download the HTML to keep your work.</p>')}}
$('#export').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([p.html],{type:'text/html;charset=utf-8'}));a.download='index.html';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
document.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>display(i));if($('#before'))$('#before').onchange=()=>display(tab);display(0);scrollTo(0,0)}
function display(i){tab=i;let p=current,v=$('#view'),before=$('#before');if(before)before.parentElement.hidden=i===2;let html=before?.checked?p.raw:p.html,d=parse(html);document.querySelectorAll('.tabs button').forEach((b,j)=>b.classList.toggle('active',j===i))
if(i===0){v.innerHTML='<iframe title="Website preview" sandbox="'+(p.built?'allow-scripts':'')+'"></iframe>';d.querySelectorAll('meta[http-equiv],iframe,object,embed,base').forEach(n=>n.remove());let policy=d.createElement('meta');policy.httpEquiv='Content-Security-Policy';policy.content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; "+(p.built?"script-src 'unsafe-inline'":"");d.head.prepend(policy);d.querySelectorAll('a').forEach(a=>a.removeAttribute('href'));$('iframe').srcdoc='<!doctype html>'+d.documentElement.outerHTML}
if(i===1){let forms=Array.from(d.forms,f=>({tool:f.getAttribute('toolname'),description:f.getAttribute('tooldescription'),method:f.method,fields:Array.from(f.elements,x=>x.name).filter(Boolean)}));let data=Array.from(d.querySelectorAll('script[type="application/ld+json"]'),s=>{try{return JSON.parse(s.textContent)}catch{return 'Invalid JSON'}});v.innerHTML='<h2>Page structure</h2><p>Extracted from HTML. WebMCP tools require a compatible browser and agent.</p><pre>'+esc(JSON.stringify({title:d.title,headings:Array.from(d.querySelectorAll('h1,h2,h3'),h=>h.textContent.trim()),forms,structuredData:data},null,2))+'</pre>'}
if(i===2){let checks=x=>[!!x.title,!!x.querySelector('main,[role=main]'),!!x.querySelector('meta[name=description]'),!!x.querySelector('script[type="application/ld+json"]'),!!x.querySelector('form[toolname][tooldescription]')],a=checks(parse(p.raw)),b=checks(parse(p.html));v.innerHTML='<h2>Changes made</h2>'+ (p.changes.map(t=>'<p>'+esc(t)+'</p>').join('')||'<p>No automatic changes applied.</p>')+'<h3>Markup checks</h3>'+['Page title','Main landmark','Page description','JSON-LD present','WebMCP form declared'].map((t,j)=>'<div class="row check">'+t+'<span class="'+(b[j]?'pass':'warn')+'">'+(p.built?'':(a[j]?'Present':'Absent')+' → ')+(b[j]?'Present':'Absent')+'</span></div>').join('')+'<p>These checks detect markup only. Test the live page and verify form permissions before deployment.</p>'}
if(i===3){v.innerHTML='<textarea class="code" aria-label="Page source" readonly></textarea>';$('.code').value=html}}

function intake(k){let doc=k===1,types=doc?'.pdf,.docx,.txt,.md':'.csv,.json'
page(doc?'Optimise a document':'Optimise a product catalogue',doc?'Extract text and keep the source page or section with each passage. Scanned PDFs need OCR first.':'Import a CSV with column headings or a JSON array of products. Include a name for each item.','<label>Choose a file<input type="file" id="upload" accept="'+types+'"></label><small>'+types.replaceAll(',',' · ')+' · 10 MB maximum</small><label>Or paste '+(doc?'text or Markdown':'CSV or JSON')+'<textarea id="paste"></textarea></label><div class="tools"><button class="secondary" type="button" id="demo">Try an example</button><button class="primary">Optimise '+(doc?'document':'catalogue')+'</button></div>')
$('#demo').onclick=()=>sample(k)
$('form').onsubmit=async e=>{e.preventDefault();const f=$('#upload').files[0],s=$('#paste').value,btn=$('.primary'),error=$('.error');btn.disabled=true;btn.textContent='Processing…';try{
if(f&&s.trim())throw Error('Use either a file or pasted content.')
if(!f&&!s.trim())throw Error('Choose a file or paste content first.')
if((f?.size||s.length)>1e7)throw Error('Choose a smaller file.')
let title=f?.name||(doc?'Pasted document':'Pasted catalogue')
if(doc&&/\.pdf$/i.test(title)){const pdf=await import('./vendor/pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdf.worker.min.mjs',location.href).href
let book=await pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise,pg=[]
try{for(let i=1;i<=book.numPages;i++){btn.textContent='Reading page '+i+' of '+book.numPages;let page=await book.getPage(i),data=await page.getTextContent();pg.push(data.items.map(x=>(x.str||'')+(x.hasEOL?'\n':' ')).join('').trim());if(!btn.isConnected)return}}finally{await book.destroy()}return documentData(title,pg,true)}
let raw
if(doc&&/\.docx$/i.test(title)){let xml=new DOMParser().parseFromString(await wordXML(f),'application/xml');raw=Array.from(xml.getElementsByTagNameNS('*','p'),p=>Array.from(p.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')).join('\n\n')}
else raw=f?await f.text():s
if(btn.isConnected)doc?documentData(title,[raw]):catalogue(title,raw)
}catch(err){error.textContent=err.message+' Check the file format and try again.'}finally{btn.disabled=false;btn.textContent=doc?'Optimise document':'Optimise catalogue'}}}
function sample(k){if(!k)return example();if(k===1)return documentData('Visitor guide.md',['# Opening hours\nThe gallery opens Tuesday to Sunday, 10am to 5pm. Last admission is at 4.30pm.\n\n# Accessibility\nStep-free access is available at the garden entrance. Assistance dogs are welcome.\n\n# Tickets\nEntry to the permanent collection is free. Special exhibitions require a ticket.']);catalogue('Furniture.csv','SKU,Name,Price,Currency,Availability,Material\nA101,Oak stool,85,GBP,in stock,Oak\nA102,Reading chair,190,GBP,out of stock,Linen\nB221,Side table,145,GBP,in stock,Ash')}
function documentData(name,pages,pdf=false){let records=[],warnings=[];pages.forEach((text,i)=>{if(!text.trim()){warnings.push('No text extracted on page '+(i+1));return}
let heading='',body='';function flush(){let rest=body.trim();while(rest){let cut=rest.length;if(cut>1200){cut=rest.lastIndexOf(' ',1200);if(cut<600)cut=1200}records.push({id:'section-'+(records.length+1),...(pdf?{page:i+1}:{}),heading,text:rest.slice(0,cut)});rest=rest.slice(cut).trim()}body=''}
for(let line of text.split(/\r?\n/)){if(/^#{1,6}\s+/.test(line)){flush();heading=line.replace(/^#+\s+/,'');body=line+'\n'}else if(!line.trim())flush();else body+=line+'\n'}flush()})
if(!records.length)throw Error('No readable text found. Scans need OCR.')
review({kind:1,name,raw:pages.join('\n\n'),data:{source:name,sections:records},warnings,id:Date.now()})}
function csv(s){let rows=[],r=[],v='',quoted=false;for(let i=0;i<s.length;i++){let c=s[i];if(c==='"'){if(quoted&&s[i+1]==='"'){v+='"';i++}else quoted=!quoted}else if(!quoted&&(c===','||c==='\n')){r.push(v.trim());v='';if(c==='\n'){if(r.some(Boolean))rows.push(r);r=[]}}else v+=c}
if(quoted)throw Error('Unclosed quoted value.');r.push(v.trim());if(r.some(Boolean))rows.push(r);let h=rows.shift()||[];if(h.some(x=>!x)||new Set(h.map(x=>x.toLowerCase())).size!==h.length)throw Error('Use distinct, non-empty column names.')
return rows.map((row,i)=>{if(row.length!==h.length)throw Error('Column count differs in record '+(i+1));return Object.fromEntries(h.map((k,j)=>[k,row[j]]))})}
function catalogue(name,raw){let s=raw.trim(),arr=/^[\[{]/.test(s)?JSON.parse(s):csv(s);if(!Array.isArray(arr))arr=arr.products;if(!Array.isArray(arr)||!arr.length)throw Error('Supply a non-empty product list.')
let warnings=[],seen=new Set(),products=arr.map((obj,i)=>{if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Invalid product at row '+(i+1))
let product={'@type':'Product'},offer={'@type':'Offer'},extra=[],warn=m=>warnings.push('Product '+(i+1)+' · '+m)
for(let [key,val] of Object.entries(obj)){if(val==null||val==='')continue;let value=typeof val==='object'?JSON.stringify(val):String(val).trim(),k=key.toLowerCase().replace(/[^a-z]/g,''),field=({title:'name',productname:'name',name:'name',sku:'sku',productid:'sku',id:'sku',description:'description',material:'material',brand:'brand',colour:'color',color:'color',category:'category',image:'image',imageurl:'image',url:'url',producturl:'url',size:'size'})[k]
if(field&&!product[field]){product[field]=value;continue}
if(k==='price'&&/^\d+(\.\d+)?$/.test(value)){offer.price=value;continue}
if(['currency','pricecurrency'].includes(k)&&/^[a-z]{3}$/i.test(value)){offer.priceCurrency=value.toUpperCase();continue}
if(['stock','availability','stockstatus','instock'].includes(k)){let status=({instock:'InStock',available:'InStock',true:'InStock',outofstock:'OutOfStock',false:'OutOfStock',preorder:'PreOrder'})[value.toLowerCase().replace(/[ _-]/g,'')];if(status){offer.availability='https://schema.org/'+status;continue}}
extra.push({'@type':'PropertyValue',name:key,value})}
if(!product.name)warn('Missing name. Use a Name column.');if(product.sku&&seen.has(product.sku))warn('Duplicate SKU '+product.sku);seen.add(product.sku)
if(!offer.price)warn('No plain numeric price found.');if(offer.price&&!offer.priceCurrency)warn('Missing three-letter currency code.');if(extra.length)product.additionalProperty=extra;if(Object.keys(offer).length>1)product.offers=offer;return product})
review({kind:2,name,raw,data:{'@context':'https://schema.org','@type':'ItemList',numberOfItems:products.length,itemListElement:products.map((item,i)=>({'@type':'ListItem',position:i+1,item}))},warnings,id:Date.now()})}
async function wordXML(f){const bytes=new Uint8Array(await f.arrayBuffer()),view=new DataView(bytes.buffer),u=i=>view.getUint16(i,true),l=i=>view.getUint32(i,true),decode=b=>new TextDecoder().decode(b)
for(let e=bytes.length-22;e>=Math.max(0,bytes.length-65557);e--){if(l(e)!==0x06054b50)continue
let p=l(e+16);for(let i=0;i<u(e+10);i++){if(l(p)!==0x02014b50)break
if(decode(bytes.slice(p+46,p+46+u(p+28)))==='word/document.xml'){let a=l(p+42),start=a+30+u(a+26)+u(a+28),b=bytes.slice(start,start+l(p+20));if(!u(p+10))return decode(b)
if(u(p+10)!==8)break
let stream=new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')),reader=stream.getReader(),parts=[],size=0
while(true){let {done,value}=await reader.read();if(done)break;size+=value.length;if(size>25000000){await reader.cancel();throw Error('Document text is too large.')}parts.push(value)}return new Blob(parts).text()}
p+=46+u(p+28)+u(p+30)+u(p+32)}break}throw Error('No readable DOCX body found.')}
function output(p){
let doc=p.kind===1,records=doc?p.data.sections:p.data.itemListElement.map(x=>x.item),json=JSON.stringify(p.data,null,2),ext=doc?'json':'jsonld'
app.innerHTML='<section class="page"><button class="mutelink" id="back">All projects</button><div class="row"><h1>'+esc(p.name)+'</h1><div class="tools"><button class="secondary" id="save">Save locally</button><button class="primary" id="export">Download '+(doc?'JSON':'JSON-LD')+'</button></div></div><p class="muted">'+records.length+(doc?' sections · Source text preserved in passages':' products · Schema.org ItemList')+'</p><div class="tools"><div class="tabs">'+['Agent view','Original','Review ('+p.warnings.length+')','Code'].map(t=>'<button>'+t+'</button>').join('')+'</div></div><div id="view" class="panel"></div></section>'
$('#back').onclick=landing
$('#save').onclick=()=>{try{let next=[p,...saved.filter(x=>x.id!==p.id)].slice(0,8);localStorage.axProjects=JSON.stringify(next);saved=next;$('#save').textContent='Saved on device'}catch{show('<p>Storage unavailable. Download the file to keep your work.</p>')}}
$('#export').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([json],{type:doc?'application/json':'application/ld+json'}));a.download=p.name.replace(/\.[^.]+$/,'')+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
let buttons=[...document.querySelectorAll('.tabs button')],v=$('#view')
buttons.forEach((b,j)=>b.onclick=()=>{buttons.forEach(c=>c.classList.toggle('active',b===c))
if(j===0){v.innerHTML='<label>Test retrieval<input id="query" type="search" placeholder="Search extracted records"></label><small id="results" aria-live="polite"></small><div class="reviewlist"></div>'
let search=()=>{let query=$('#query').value.toLowerCase().trim(),found=records.filter(r=>JSON.stringify(r).toLowerCase().includes(query));$('#results').textContent=found.length+' matching records'+(found.length>100?' · Showing the first 100':'');$('.reviewlist').innerHTML=found.slice(0,100).map(r=>'<div class="record"><small>'+esc(doc?r.id+(r.page?' · Page '+r.page:''):r.sku||'Product')+'</small><h3>'+esc(doc?r.heading:r.name||'Missing name')+'</h3><p>'+esc(doc?r.text:JSON.stringify(r,null,2))+'</p></div>').join('')};$('#query').oninput=search;search()}
else if(j===2)v.innerHTML='<h2>Review findings</h2><p>'+(doc?'Passages are split at headings, paragraph breaks and 1,200 characters. Verify extracted reading order, especially tables and columns.':'Check names, SKU duplicates, prices and currencies. Unmapped columns are retained as additional properties.')+'</p>'+(p.warnings.map(w=>'<div class="check warn">'+esc(w)+'</div>').join('')||'<p class="pass">No issues detected by these checks.</p>')
else{v.innerHTML='<textarea class="code" readonly aria-label="Content"></textarea>';$('.code').value=j===1?p.raw:json}})
buttons[0].click();scrollTo(0,0)}

function importPage(){
 page('Optimise a website','Enter your website address to review up to six public pages.','<label for="url">Website URL</label><div class="urlbar"><input id="url" inputmode="url" autocomplete="url" required placeholder="www.example.com"><button class="primary">Analyse website</button></div><div class="tools"><small id="progress" aria-live="polite">Only scan websites you own or manage.</small><button type="button" class="mutelink" id="demo">Try an example</button></div>')
 $('#demo').onclick=()=>siteReview({pages:[{url:'https://example.com/',raw:'<title>Fern & Field</title><h1>Fern & Field</h1><p>Explore our nursery and native plant collection.</p><form role="search"><input type="search" name="query" placeholder="Search plants"></form>'},{url:'https://example.com/visit',raw:'<title>Visit us</title><main><h1>Visit the nursery</h1><p>Open Saturday and Sunday.</p></main>'}],skipped:[],demo:true})
 $('form').onsubmit=async e=>{e.preventDefault();let btn=$('.primary'),input=$('#url'),label=$('#progress'),err=$('.error'),value=input.value.trim();btn.disabled=true;err.textContent='';label.textContent='Checking crawl permissions, links and sitemap…';btn.textContent='Analysing…'
 try{let u=new URL(/^https?:\/\//i.test(value)?value:'https://'+value);u.protocol='https:';if(u.username||u.password||!u.hostname.includes('.'))throw Error('Enter a public domain.');u.hash='';u.search=''
 let res=await fetch('/api/scan',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:u.href}),signal:AbortSignal.timeout(60000)})
 if(!(res.headers.get('content-type')||'').includes('application/json'))throw Error('The scan service is unavailable. Please retry later.')
 let data=await res.json();if(!res.ok)throw Error(data.error);if(btn.isConnected)siteReview(data)
 }catch(ex){err.textContent=ex.message;label.textContent='Try the canonical HTTPS address or check site access.'}finally{btn.disabled=false;btn.textContent='Analyse website'}}
}
function installAX(paths){
 
 function apply(){
 let loc=location.origin+location.pathname
 if(!paths.includes(loc))return
 let d=document,main=d.querySelector('main,[role=main]')||d.body
 if(!main)return
 let title=d.title||main.querySelector('h1')?.textContent.trim(),description=d.querySelector('meta[name=description]')?.content||main.querySelector('p')?.textContent.trim().slice(0,240)
 if(!title)return
 if(!d.title)d.title=title
 if(description&&!d.querySelector('meta[name=description]')){let m=d.createElement('meta');m.name='description';m.content=description;d.head.append(m)}
 if(!d.querySelector('script[type="application/ld+json"]')){let s=d.createElement('script');s.type='application/ld+json';s.textContent=JSON.stringify({'@context':'https://schema.org','@type':'WebPage',name:title,url:loc,description});d.head.append(s)}
 for(let f of d.querySelectorAll('input[placeholder]:not([type=hidden]),textarea[placeholder]'))if(!f.labels?.length&&!f.hasAttribute('aria-label')&&!f.hasAttribute('aria-labelledby'))f.setAttribute('aria-label',f.placeholder)
 Array.from(d.forms).forEach((f,i)=>{if(f.method==='get'&&f.getAttribute('role')==='search'&&!f.hasAttribute('toolname')&&f.querySelector('input[name][type=search]')&&!f.querySelector('input[type=password],input[type=file]')){f.setAttribute('toolname','search_site_'+(i+1));f.setAttribute('tooldescription','Search '+title+' using the search field.')}})
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',apply,{once:true});else apply()
 window.addEventListener('load',apply,{once:true});setTimeout(apply,2200)
}
function siteReview(data){
 let pages=data.pages.map(p=>optimise(p.raw,p.url,false,!!data.demo,true)),total=pages.reduce((n,p)=>n+p.changes.filter(x=>!x.startsWith('Set the original')).length,0)
 let urls=pages.map(p=>p.url),script='('+installAX.toString()+')('+JSON.stringify(urls).replaceAll('<','\\u003c')+');'
 app.innerHTML='<section class="page"><button id="back" class="mutelink">New website scan</button><div class="row"><h1>'+esc(new URL(urls[0]).hostname)+'</h1><button id="install" class="primary">HTML setup</button></div><p class="muted">'+(data.demo?'Sample scan · ':'')+pages.length+' pages analysed · '+total+' proposed changes'+(data.remaining?' · More links available':'')+'</p><div class="tools"><label style="flex:1;min-width:0">Page<select id="pick">'+urls.map((url,i)=>'<option value="'+i+'">'+esc(url)+'</option>').join('')+'</select></label><button class="secondary" id="export">Download page HTML</button></div><p class="warn" id="notice"></p><div class="tools"><div class="tabs">'+['Page preview','Agent view','Changes','Code'].map(t=>'<button>'+t+'</button>').join('')+'</div><label><input type="checkbox" id="before" style="width:auto"> Show original</label></div><div class="panel" id="view"></div><p class="muted" style="margin-top:20px">Checks use server HTML. Scripts, external images and styles are disabled in the preview.</p>'+data.skipped.map(x=>'<p class="warn">'+esc(x)+'</p>').join('')+'</section>'
 $('#back').onclick=importPage
 function download(str,name){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([str],{type:'application/octet-stream'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
 $('#export').onclick=()=>download(current.html,'page-'+(Number($('#pick').value)+1)+'.html')
 const htmlSetup=$('#install');htmlSetup.onclick=()=>{show('<h2>HTML setup</h2><p>Download the script and place it at the root of '+esc(new URL(urls[0]).hostname)+'. Add this line to the shared page head.</p><pre>&lt;script defer src="/ax-agent.js"&gt;&lt;/script&gt;</pre><p>It checks the '+pages.length+' listed paths after loading and fills missing metadata, field labels and eligible search declarations. It leaves page layout unchanged. Main landmark changes require the HTML export.</p><p>Test on staging using matching paths and update the domain in the script for staging. Remove the script tag to roll back. Agents that skip JavaScript need server HTML edits.</p><br><button id="getjs" class="primary">Download ax-agent.js</button>');$('#getjs').onclick=()=>download(script,'ax-agent.js')}
 const indexButton=document.createElement('button');indexButton.id='install';indexButton.className='primary';indexButton.hidden=true;htmlSetup.id='htmlSetup';htmlSetup.className='secondary';htmlSetup.after(indexButton);htmlSetup.parentElement.insertBefore(indexButton,htmlSetup);$('#export').before(htmlSetup)
 function pick(){current=pages[$('#pick').value];current.changes=current.changes.filter(t=>!t.startsWith('Set the original'));let doc=parse(current.raw);doc.querySelectorAll('script,style,noscript').forEach(n=>n.remove());$('#notice').textContent=doc.body.textContent.trim().length<35?'Little visible text in server HTML. JavaScript-rendered content may be missing.':'';$('#before').checked=false;display(2)}
 $('#pick').onchange=pick;$('#before').onchange=()=>display(tab);document.querySelectorAll('.tabs button').forEach((b,i)=>b.onclick=()=>display(i));pick();mountTests(pages,data.demo);scrollTo(0,0)
}
landing()

