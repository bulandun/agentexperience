import chromium from '@sparticuz/chromium'
import puppeteer from 'puppeteer-core'
import {guard,json} from '../lib/common.mjs'
import {capture,validSite} from '../lib/capture.mjs'
import {publicFetch} from '../lib/net.mjs'
import {ask,model} from '../lib/provider.mjs'
export async function POST(req){
 const denied=guard(req,4);if(denied)return denied
 let browser,stage='address'
 try{
 const {url}=await req.json()
 if(!validSite(url))return json({error:'Invalid address'},400)
 stage='browser launch'
 const executablePath=await chromium.executablePath()
 browser=await puppeteer.launch({executablePath,headless:'shell',pipe:true,env:{HOME:'/tmp',TMPDIR:'/tmp',LD_LIBRARY_PATH:process.env.LD_LIBRARY_PATH||'',FONTCONFIG_PATH:process.env.FONTCONFIG_PATH||''},args:['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage','--disable-gpu','--no-zygote','--disable-background-networking','--disable-quic','--proxy-server=http://127.0.0.1:1','--proxy-bypass-list=<-loopback>','--host-resolver-rules=MAP * ~NOTFOUND','--force-webrtc-ip-handling-policy=disable_non_proxied_udp']})
 stage='page capture'
 const result=await capture(await browser.newPage(),new URL(url).href,publicFetch)
 await browser.close();browser=null
 const task='What does the page offer and which visible control would you choose to get started?'
 const instruction='Use only this input. Multiple screenshots, if supplied, show the same page at successive scroll positions. Return JSON {"offer":"one short sentence","action":"exact visible control label or empty string","location":"approximate position or empty string"}. Do not invent an action or claim it works.'
 const second=process.env.AX_SECOND_MODEL||'gemini-3.1-flash-lite'
 const models=[...new Set([model,second])]
 const read=async (source,id)=>{
 try{
 const run=await ask(instruction,source==='screen'?{task}:{task,nodes:result.tree.nodes},undefined,source==='screen'?[result.image,...result.panels.map(x=>x.data)].map(data=>({inlineData:{mimeType:'image/jpeg',data}})):[],id)
 if(typeof run.value?.offer!=='string'||typeof run.value.action!=='string')throw Error()
 const action=run.value.action.slice(0,140)
 return {model:id,source,offer:run.value.offer.slice(0,260),action,location:source==='screen'?String(run.value.location||'').slice(0,90):'',tokens:run.tokens,matched:!!action&&result.tree.nodes.some(n=>!['heading','image','img','navigation','main'].includes(n.role.toLowerCase())&&n.name.toLowerCase()===action.toLowerCase())}
 }catch{return {source,model:id,unavailable:true}}
 }
 result.readings=await Promise.all(models.flatMap(id=>['screen','tree'].map(source=>read(source,id))))
 return json(result)
 }catch(e){console.warn('AX',stage,e.name);return json({error:'Could not complete '+stage+'.'},502)}
 finally{await browser?.close().catch(()=>{})}
}
