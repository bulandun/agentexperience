import {publicFetch} from '../lib/net.mjs'
import {guard,json} from '../lib/common.mjs'
import {createHash} from 'node:crypto'
async function read(url){
 const res=await publicFetch(url,{signal:AbortSignal.timeout(8500),headers:{'accept-encoding':'identity','user-agent':'AXSiteReview/1.0'}})
 if(!res.ok)return ''
 const reader=res.body.getReader(),buf=[]
 let total=0
 while(true){let {value,done}=await reader.read();if(done)break;total+=value.length;if(total>1500000){await reader.cancel();return ''}buf.push(value)}
 return Buffer.concat(buf).toString()
}
export async function POST(req){
 const block=guard(req,8);if(block)return block
 try{
 const {url,digest}=await req.json(),u=new URL(url)
 if(u.protocol!=='https:'||u.port||u.username||u.password||!/^([a-z0-9-]+\.)+[a-z]{2,63}$/.test(u.hostname)||!/^([a-f0-9]{64})$/.test(digest))return json({error:'Invalid verification request.'},400)
 const [file,html]=await Promise.all([read(new URL('/agent-index.json',u)),read(u)])
 let matched=false
 try{matched=createHash('sha256').update(JSON.stringify(JSON.parse(file))).digest('hex')===digest}catch{}
 const head=html.split(/<\/head\s*>/i)[0].replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
 const linked=(head.match(/<link\s[^>]*>/ig)||[]).some(tag=>/\brel\s*=\s*["']alternate["']/i.test(tag)&&/\btype\s*=\s*["']application\/json["']/i.test(tag)&&/\bhref\s*=\s*["']\/agent-index\.json["']/i.test(tag))
 return json({matched,linked})
 }catch{return json({error:'Could not verify the published page. Check HTTPS access and try again.'},400)}
}
