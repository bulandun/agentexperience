import assert from 'node:assert/strict'
import {POST} from './api/agents.js'
process.env.GEMINI_API_KEY='fixture'
const calls=[]
global.fetch=async(_,options)=>{
 const sent=JSON.parse(options.body)
 calls.push(JSON.parse(sent.contents[0].parts[0].text))
 return Response.json({candidates:[{content:{parts:[{text:JSON.stringify({choice:calls.length===1?null:0})}]}}]})
}
const task='Find registration',links=[{label:'About',href:'https://example.org/about'}],added={label:'Create account',href:'https://example.org/register'}
const run=added=>POST(new Request('https://example.org/api/agents',{method:'POST',headers:{origin:'https://example.org','Content-Type':'application/json'},body:JSON.stringify({mode:'navigation',links,added,task})}))
const result=await (await run(added)).text()
assert.deepEqual(result.trim().split('\n').map(x=>JSON.parse(x).choice),[null,0])
assert.deepEqual(calls,[{goal:task,menu:[{id:0,...links[0]}]},{goal:task,menu:[{id:0,...added},{id:1,...links[0]}]}])
assert.equal((await run({label:'Invalid',href:'javascript:void(0)'})).status,400)
