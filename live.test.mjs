import {streamOutput} from './lib/live.mjs'
import assert from 'node:assert/strict'
const data={questions:['Can I book?','A } or , and "quotes"'],selections:[{id:'1',topic:'offer'}],answers:[null,{id:'1',answer:'£10, [trial]'}]}
let events=[]
const content=JSON.stringify(data)
const frame=chunk=>'data: '+JSON.stringify({candidates:[{content:{parts:[{thought:true,text:'excluded'},{text:chunk}]}}]})+'\r\n\r\n'
const encoded=new TextEncoder().encode([...content].map(frame).join('')+'data: {"usageMetadata":{"totalTokenCount":123},"candidates":[{"finishReason":"STOP"}]}')
const res=new Response(new ReadableStream({start(c){for(let i=0;i<encoded.length;i+=7)c.enqueue(encoded.slice(i,i+7));c.close()}}))
const r=await streamOutput(res,(...args)=>events.push(args))
assert.equal(r.usageMetadata.totalTokenCount,123)
assert.equal(r.candidates[0].content.parts[0].text,content)
assert.deepEqual(events,Object.entries(data).flatMap(([key,arr])=>arr.map((v,i)=>[key,i,v])))
console.log('Stream parser passed')
import {POST} from './api/agents.js'
process.env.GEMINI_API_KEY='test'
const source='https://example.org'
const originalFetch=global.fetch
const questions=['Who?','What?','Cost?','Register?','Where?']
global.fetch=async(url,opts)=>{
 assert.match(url,/streamGenerateContent/)
 const input=JSON.parse(JSON.parse(opts.body).contents[0].parts[0].text)
 const value=Array.isArray(input)?{questions,selections:[{topic:'identity',id:'0-0'}]}:{answers:[{id:'0-0',answer:'Sample'},null,null,null,null]}
 return new Response([...JSON.stringify(value)].map(frame).join(''),{headers:{'Content-Type':'text/event-stream'}})
}
const call=async payload=>{
 const res=await POST(new Request(source,{method:'POST',headers:{origin:source,'content-type':'application/json'},body:JSON.stringify({live:true,...payload})}))
 return (await res.text()).trim().split('\n').map(s=>JSON.parse(s))
}
const log=await call({mode:'baseline',pages:[{url:source,items:[{s:'Sample',type:'H1'},{s:'Sample',type:'H1'}]}]})
assert.equal(log.filter(e=>e.step==='question').length,5)
assert.equal(log.filter(e=>e.step==='selection').length,1)
assert.equal(log.at(-1).uniqueCount,1)
assert.equal(log.at(-1).origins['0-0'],'Agent selection')
const retest=await call({mode:'retest',tasks:questions,revised:log.at(-1).suggested})
for(const list of [log,retest])assert.equal(list.filter(e=>e.step==='answer').length,5)
assert.equal(retest.at(-1).after.answers[0].answer,'Sample')
global.fetch=originalFetch
console.log('Baseline and retest event checks passed')
