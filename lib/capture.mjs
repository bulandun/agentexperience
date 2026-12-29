export function validSite(value){
 try{
 const u=new URL(value)
 return u.protocol==='https:'&&!u.port&&!u.username&&!u.password&&u.hostname.includes('.')&&u.href.length<1600
 }catch{return false}
}
export function extractTree(nodes){
 const roles=/^(button|link|textbox|searchbox|combobox|checkbox|radio|switch|heading|image|img|menuitem|tab|slider|listbox|spinbutton|option|togglebutton|navigation|main)$/i
 const all=nodes.filter(n=>!n.ignored&&roles.test(n.role?.value)).map(n=>({role:n.role.value,name:String(n.name?.value||'').slice(0,180),disabled:n.properties?.some(p=>p.name==='disabled'&&p.value?.value===true)||false}))
 return {total:all.length,nodes:all.slice(0,180)}
}
export async function capture(page,url,transport){
 let requests=0,blocked=0,bytes=0
 const origin=new URL(url).origin
 const csp="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'none'; frame-src 'none'; form-action 'none'; worker-src 'none'; base-uri 'self'; sandbox allow-scripts allow-same-origin"
 await page.setViewport({width:1280,height:800,deviceScaleFactor:1})
 await page.setBypassServiceWorker(true)
 await page.setRequestInterception(true)
 let main=false
 page.on('request',async r=>{
 try{
 const href=r.url(),kind=r.resourceType()
 if(!validSite(href)||new URL(href).origin!==origin||r.method()!=='GET'||++requests>75||!['document','stylesheet','image','font','script'].includes(kind)||kind==='document'&&(main||href!==url))throw Error()
 if(kind==='document')main=true
 const res=await transport(href,{headers:{'user-agent':'AXSiteReview/1.0'},signal:AbortSignal.timeout(7500)})
 if(!res.ok)throw Error()
 const type=res.headers.get('content-type')||''
 if(kind==='document'&&!/^text\/html/i.test(type))throw Error()
 const chunks=[]
 let size=0
 for await(const chunk of res.body){
 bytes+=chunk.length;size+=chunk.length
 if(size>6000000||bytes>22000000)throw Error()
 chunks.push(chunk)
 }
 const headers={'content-type':type}
 if(kind==='document')headers['content-security-policy']=csp
 await r.respond({status:200,headers,body:Buffer.concat(chunks)})
 }catch{blocked++;await r.abort().catch(()=>{})}
 })
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:24000})
 await page.waitForNetworkIdle({idleTime:650,timeout:4500}).catch(()=>{})
 const cdp=await page.createCDPSession()
 // Work in an isolated world so page scripts cannot redefine our DOM helpers.
 const {frameTree}=await cdp.send('Page.getFrameTree')
 const {executionContextId:contextId}=await cdp.send('Page.createIsolatedWorld',{frameId:frameTree.frame.id,worldName:'AX capture'})
 const evaluate=async expression=>(await cdp.send('Runtime.evaluate',{expression,contextId,returnByValue:true})).result.value
 const nested=await evaluate(`(()=>{
 const regions=Array.from(document.querySelectorAll('body,body *')).slice(0,6000).filter(el=>el!==document.scrollingElement&&el.clientWidth>620&&el.clientHeight>300&&el.scrollHeight>el.clientHeight+32&&/scroll|auto/.test(getComputedStyle(el).overflowY)&&el.getBoundingClientRect().top<800&&el.getBoundingClientRect().bottom>0)
 regions.sort((a,b)=>b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)
 const el=globalThis.axRegion=regions[0]
 if(!el)return null
 el.style.setProperty('scroll-behavior','auto','important')
 el.scrollTop=0
 return {count:regions.length,step:Math.floor(el.clientHeight*.88),max:el.scrollHeight-el.clientHeight}
 })()`)
 const {cssContentSize}=await cdp.send('Page.getLayoutMetrics')
 const height=nested?800:Math.min(5600,Math.ceil(cssContentSize.height))
 const {nodes}=await cdp.send('Accessibility.getFullAXTree')
 const tree=extractTree(nodes)
 const clip={x:0,y:0,width:1280,height,scale:1}
 let shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:68,clip,captureBeyondViewport:true})
 if(shot.data.length>2900000)shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:52,clip:{...clip,scale:.65},captureBeyondViewport:true})
 if(!tree.total||shot.data.length>3400000)throw Error('Incomplete capture')
 const panels=[]
 let used=shot.data.length,offset=0
 if(nested){
 for(let i=1;i<=5&&offset<nested.max;i++){
 const next=await evaluate('axRegion.scrollTop='+Math.min(nested.max,i*nested.step)+';axRegion.scrollTop')
 if(!(next>offset))break
 await new Promise(resolve=>setTimeout(resolve,160))
 const frame=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:62,clip,captureBeyondViewport:true})
 if((used+=frame.data.length)>3300000)break
 offset=next
 panels.push({offset,data:frame.data})
 }
 }
 return {tree,image:shot.data,panels,height,clipped:height<cssContentSize.height||cssContentSize.width>1280||!!nested&&(nested.count>1||offset<nested.max),blocked,at:new Date().toISOString()}
}
