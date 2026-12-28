import {resolve4} from 'node:dns/promises'
import https from 'node:https'
import {Readable} from 'node:stream'
import {BlockList} from 'node:net'
const denied=new BlockList()
for(const s of ['0.0.0.0/8','10.0.0.0/8','100.64.0.0/10','127.0.0.0/8','169.254.0.0/16','172.16.0.0/12','192.0.0.0/24','192.0.2.0/24','192.88.99.0/24','192.168.0.0/16','198.18.0.0/15','198.51.100.0/24','203.0.113.0/24','224.0.0.0/3','168.63.129.16/32']){let [ip,n]=s.split('/');denied.addSubnet(ip,+n)}
export async function publicFetch(url,options){
 let ips=await resolve4(new URL(url).hostname)
 if(!ips.length||ips.some(ip=>denied.check(ip)))throw Error('Public addresses only')
 return new Promise((resolve,reject)=>{
 https.get(url,{agent:false,family:4,headers:options.headers,signal:options.signal,lookup:(_,o,cb)=>cb(null,ips[0],4)},res=>{
 const status=res.statusCode
 if(status!==200)res.destroy()
 resolve({ok:status===200,status,headers:new Headers(res.headers),body:status===200?Readable.toWeb(res):null})
 }).once('error',reject)
 })
}
