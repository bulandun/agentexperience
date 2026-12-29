// Read a small number of public same-origin stylesheets and images via the scanner's existing transport.
export async function appearance(page,transport,budget){
 const assets=new Map()
 const attr=(s,k)=>s.match(new RegExp('\\s'+k+'=["\\x27]([^"\\x27]+)["\\x27]','i'))?.[1]?.replaceAll('&amp;','&')
 for(const [tag,max] of [['link',4],['img',6]]){
 let count=0
 for(const m of page.raw.matchAll(new RegExp('<'+tag+'\\s[^>]*>','gi'))){
 const raw=attr(m[0],tag==='link'?'href':'src')
 if(!raw||tag==='link'&&!/stylesheet/i.test(attr(m[0],'rel')||''))continue
 try{
 const u=new URL(raw,page.url)
 if(u.origin!==new URL(page.url).origin||u.username||u.password||u.protocol!=='https:'||u.port||u.href.length>1500||assets.has(u.href))continue
 if(tag==='link'&&!/\.css$/i.test(u.pathname)||tag==='img'&&!/\.(?:png|webp|jpe?g|gif|avif)$/i.test(u.pathname))continue
 assets.set(u.href,tag)
 if(++count>=max)break
 }catch{}
 }
 }
 const out={}
 await Promise.all([...assets].map(async([href,kind])=>{
 try{
 const r=await transport(href,{headers:{'user-agent':'AXSiteReview/1.0'},signal:AbortSignal.timeout(3500)})
 if(!r.ok)return
 const type=r.headers.get('content-type')?.split(';')[0]
 const reader=r.body.getReader()
 if(kind==='link'?type!=='text/css':!/^image\/(png|webp|jpeg|gif|avif)$/.test(type)){await reader.cancel();return}
 const parts=[]
 let size=0
 while(true){
 const {done,value}=await reader.read()
 if(done)break
 if((size+=value.length)>400000){await reader.cancel();return}
 parts.push(value)
 }
 const bytes=Buffer.concat(parts)
 const value=kind==='link'?bytes.toString('utf8'):'data:'+type+';base64,'+bytes.toString('base64')
 const cost=Buffer.byteLength(JSON.stringify({[href]:value}))
 if(cost<=budget){out[href]=value;budget-=cost}
 }catch{}
 }))
 return out
}
