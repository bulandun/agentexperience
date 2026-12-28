// Public HTTPS only. Run on a public-egress Cloudflare Worker without private network bindings.
function target(value,base){
 const u=new URL(value,base)
 if(u.protocol!=='https:'||u.username||u.password||u.port||!/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname)||/\.(localhost|internal|local|test|invalid|home|lan|arpa|onion)$/.test(u.hostname)||u.href.length>1500)throw Error('Use a public HTTPS website address.')
 u.hash='';return u
}
async function get(u,transport){
 let r
 try{r=await transport(u.href,{redirect:'manual',headers:{'user-agent':'AXSiteReview/1.0','accept':'text/html,application/xhtml+xml,application/xml,text/plain'},signal:AbortSignal.timeout(8500)})}catch{throw Error('The public server did not respond. Check the address and try again.')}
 if(!r.ok)return {status:r.status,location:r.headers.get('location')}
 let bytes=0,text='',reader=r.body?.getReader(),decoder=new TextDecoder()
 if(reader)while(true){let {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>1500000){await reader.cancel();throw Error('Page exceeds the 1.5 MB scan limit.')}text+=decoder.decode(value,{stream:true})}
 return {text:text+decoder.decode(),status:r.status,type:r.headers.get('content-type')||''}
}
function rules(text){
 let group=[],entries=[],seen=false
 for(let line of text.split(/\r?\n/)){
 let m=line.split('#')[0].match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/);if(!m)continue
 let [,key,value]=m;key=key.toLowerCase()
 if(key==='user-agent'){if(seen){group=[];seen=false}group.push(value.toLowerCase())}
 if(['allow','disallow'].includes(key)){seen=true;if(value&&group.some(x=>x==='*'||x==='axsitereview'))entries.push([value,key==='allow'])}
 }
 return u=>{let choice=true,longest=-1
 for(let [s,allow] of entries){let match=(u.pathname+u.search),parts=s.replace(/\$$/,'').split('*'),pos=0,ok=match.startsWith(parts[0])
 for(let part of parts){let at=match.indexOf(part,pos);if(at<0){ok=false;break}pos=at+part.length}
 if(s.endsWith('$')&&!match.endsWith(parts.at(-1)))ok=false
 if(ok&&(s.length>longest||s.length===longest&&allow)){choice=allow;longest=s.length}}
 return choice}
}
async function crawl(value,transport=fetch){
 let start=target(value),pages=[],skipped=[],queue=[],seen=new Set(),policies=new Map(),count=0
 async function policy(u){
 if(!policies.has(u.origin)){
 const r=await get(new URL("/robots.txt",u),transport)
 if(r.status>=500||[401,403,429].includes(r.status))throw Error('The server did not permit a robots.txt check ('+r.status+').')
 policies.set(u.origin,{permits:rules(r.text||''),map:r.text?.match(/^sitemap:\s*(https:\/\/\S+)/im)?.[1]})}
 return policies.get(u.origin)}
 async function load(u){
 for(let hops=0;hops<=4;hops++){
 if(!(await policy(u)).permits(u))throw Error('Excluded by robots.txt.')
 const r=await get(u,transport)
 if(r.location&&r.status>=300&&r.status<400){let next=target(r.location,u);if(next.hostname.replace(/^www\./,'')!==start.hostname.replace(/^www\./,''))throw Error('Use the destination domain directly.');u=next;continue}
 if(!r.text)throw Error('The site returned HTTP '+r.status+'.')
 if(!/text\/html|application\/xhtml/i.test(r.type))throw Error('This address does not return HTML.')
 return {url:u.href,raw:r.text}
 }throw Error('Too many redirects.')}
 function add(s){try{let u=target(s.replaceAll('&amp;','&'),start);if(u.origin!==start.origin||u.search||seen.has(u.href)||queue.length>=30||/\.(pdf|png|jpg|zip|svg|mp4|css|js|webp)$/i.test(u.pathname)||/\b(logout|signout|delete|checkout|unsubscribe|remove|admin|cart)\b/i.test(u.pathname))return;seen.add(u.href);queue.push(u)}catch{}}
 function links(p){for(let m of p.raw.matchAll(/<a\s[^>]*?\bhref\s*=\s*["']([^"'#]+)["']/gi)){try{add(new URL(m[1],p.url).href)}catch{}}}
 let first=await load(start);start=target(first.url);seen.add(first.url);pages.push(first);links(first)
 try{let info=await policy(start),map=target(info.map||'/sitemap.xml',start)
 if(map.origin===start.origin&&info.permits(map)){let xml=(await get(map,transport)).text||'';if(/<urlset/i.test(xml))for(let m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi))add(m[1])}}catch{}
 let size=first.raw.length
 while(queue.length&&pages.length<6&&count<9&&size<3500000){let batch=queue.splice(0,Math.min(2,6-pages.length));count+=batch.length
 await Promise.all(batch.map(async u=>{try{let p=await load(u);if(pages.some(x=>x.url===p.url))return;size+=p.raw.length;pages.push(p);links(p)}catch(e){skipped.push(u.pathname+' — '+e.message)}}))}
 return {pages,skipped,remaining:queue.length}
}
export default {async fetch(request){
 const u=new URL(request.url),path=u.pathname==='/'?'/index.html':u.pathname
 if(path==='/api/scan'){
 const json=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
 if(request.method!=='POST'||request.headers.get('origin')!==u.origin||request.headers.get('content-type')!=='application/json')return json({error:'Use the website form.'},403)
 try{let {url}=await request.json();return json(await crawl(url))}catch(e){return json({error:e.message},400)}
 }
 if(!Object.hasOwn(assets,path))return new Response('Not found',{status:404})
 return new Response(assets[path],{headers:{'content-type':(path.endsWith('html')?'text/html':path.endsWith('css')?'text/css':path.endsWith('js')?'text/javascript':'text/plain')+'; charset=utf-8','x-content-type-options':'nosniff'}})
}}

export {crawl}
