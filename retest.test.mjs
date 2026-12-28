import assert from 'node:assert/strict'
import {POST} from './api/agents.js'
process.env.GEMINI_API_KEY='fixture'
let calls=0
const record={id:'owner-1',type:'Owner statement',source:'Owner statement for example.org',topic:'pricing',text:'Starter plan costs £15 per month.'}
global.fetch=async (_,opts)=>{
 const payload=JSON.parse(JSON.parse(opts.body).contents[0].parts[0].text)
 assert.deepEqual(payload.data,[record]);assert.equal(payload.questions.length,5);calls++
 return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({answers:[null,null,{id:record.id,answer:'£15 per month'},null,null]})}]}}]})
}
async function request(revised){return POST(new Request('https://example.org/api/agents',{method:'POST',headers:{origin:'https://example.org','content-type':'application/json'},body:JSON.stringify({revised})}))}
assert.equal((await request([])).status,400)
assert.equal((await request([record,record])).status,400)
const res=await (await request([record])).json()
assert.equal(res.after.answers[2].evidence.type,'Owner statement')
assert.equal(calls,1)
console.log('Revised-only test passed with one mocked model request')
