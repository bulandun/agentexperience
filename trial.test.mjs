import {trial} from './lib/trial.mjs'
import assert from 'node:assert/strict'
const source='https://example.org/'
const data={pages:[{url:source,items:[{s:'Basic costs £10.'}]}],records:[{source,text:'Contact us'}],question:'Monthly price?',expected:'£10'}
let calls=0
async function mock(prompt,input){
 calls++
 assert.equal(input.expected,undefined)
 assert.equal(input.question,data.question)
 return {value:input.directory?{open:[0]}:{answer:'£10',row:0},ms:1,tokens:10}
}
const pair=await trial(data,mock)
assert.equal(calls,4)
assert.equal(pair.before.passed,true)
assert.equal(pair.after.passed,false)
assert.equal(pair.before.tokens,20)
assert.ok((await trial({...data,expected:'£5'},mock)).error)
assert.equal(calls,4)
await assert.rejects(trial(data,async()=>({value:{open:[1]}})))
await assert.rejects(trial(data,async()=>{throw Error('Unavailable')}))
const miss=await trial(data,async(p,i)=>i.directory?mock(p,i):{value:{answer:'£10',row:1}})
assert.equal(miss.before.passed,false)
assert.equal(miss.before.tokens,null)
console.log('Paired test fixture checks passed')
assert.ok((await trial({...data,expected:'£1'},mock)).error)
const {POST}=await import('./api/agents.js')
process.env.GEMINI_API_KEY='fixture'
const realFetch=global.fetch
global.fetch=async(_,opts)=>{
 const input=JSON.parse(JSON.parse(opts.body).contents[0].parts[0].text)
 const {value}=await mock('',input)
 return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(value)}]}}]})
}
const response=await POST(new Request(source,{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:JSON.stringify({...data,mode:'trial',live:true})}))
const events=(await response.text()).trim().split('\n').map(line=>JSON.parse(line))
for(const side of ['before','after']){
 assert.deepEqual(events.filter(e=>e.side===side).map(e=>e.step),['select','read','done'])
}
assert.equal(events.at(-1).step,'complete')
assert.equal(events.at(-1).before.passed,true)
global.fetch=realFetch
console.log('Both event streams passed')
global.fetch=async(_,opts)=>{
 const input=JSON.parse(JSON.parse(opts.body).contents[0].parts[0].text)
 const value=Array.isArray(input)?{selections:[{topic:'pricing',id:input[0].id}]}:{answers:Array(5).fill(null)}
 return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(value)}]}}]})
}
const initial=await POST(new Request(source,{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:JSON.stringify({pages:[{url:source,items:[{type:'P',s:'Basic plans cost £10 per month.'}]}],mode:'analysis',live:true})}))
const stream=(await initial.text()).trim().split('\n').map(s=>JSON.parse(s))
assert.deepEqual(stream.map(e=>e.step),['building','comparing','answered','answered','complete'])
assert.deepEqual(stream.slice(2,4).map(e=>e.side).sort(),['after','before'])
global.fetch=realFetch
console.log('First-run comparison stream passed')
