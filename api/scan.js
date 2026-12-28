import {crawl} from '../crawler.mjs'
import {publicFetch} from '../lib/net.mjs'
import {guard,json} from '../lib/common.mjs'
export async function POST(req){
 let denied=guard(req,10);if(denied)return denied
 try{
 const {url}=await req.json();if(typeof url!=='string'||url.length>1500)return json({error:'Invalid URL'},400)
 let result=await crawl(url,publicFetch)
 while(Buffer.byteLength(JSON.stringify(result))>4000000&&result.pages.length>1){result.pages.pop();result.remaining++}
 return json(result)
 }catch(e){return json({error:e.message},400)}
}
