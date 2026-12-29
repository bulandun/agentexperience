import {guide} from './lib/guide.mjs'
import assert from 'node:assert/strict'
const pages=[{url:'https://example.org',items:[{type:'H1',s:'Nursery'},{type:'P',s:'Explore our selection of native plants for sale.'},{type:'P',s:'Explore our selection of native plants for sale.'}]}]
const questions=['Who?','What?','Cost?','Register?','What can I do?']
const events=[],inputs=[]
const send=e=>events.push(e.step),validate=async(rows,tasks)=>{inputs.push(rows);assert.deepEqual(tasks,questions);return {answers:tasks.map(()=>null)}}
const ask=async()=>({value:{questions,selections:[{topic:'identity',id:'0-0'},{topic:'identity',id:'invalid'}]}})
const original=await guide({mode:'baseline',pages},ask,validate,send)
const result=await guide({...original,mode:'optimise',pages},ask,validate,send)
assert.deepEqual(events,['planning','original','index'])
assert.equal(inputs[0].length,3)
assert.equal(inputs[1].length,2)
assert.deepEqual(inputs[1],result.records)
assert.ok((await guide({mode:'optimise',pages,tasks:[],selections:[]},ask,validate,send)).error)
console.log('Guided comparison checks passed')
const withCitation=await guide({mode:'baseline',pages},async()=>({value:{questions,selections:[]}}),async rows=>({answers:[{evidence:rows[0]},null,null,null,null]}),()=>{})
assert.ok(withCitation.suggested.some(r=>r.id==='0-0'&&r.topic==='identity'))
assert.ok(withCitation.suggested.every(r=>pages[0].items.some(i=>i.s===r.text)))
const pricing='Certain features of the Service consume credits, which you can purchase as a one-off through our third-party payment processor. Prices and the number of credits each purchase grants are described in the Service and may change from time to time.'
const draft='Some features use credits sold as one-off purchases through a third-party processor. Prices and credit amounts are shown in the service and may change.'
async function preview(text){
 return guide({mode:'baseline',pages:[{url:'https://example.org/terms',items:[{type:'P',s:pricing}]}]},async()=>({value:{questions,selections:[{id:'0-0',topic:'pricing',draft:text,gap:'Free allowance and exact prices'}]}}),async rows=>{
 assert.equal(rows[0].text,pricing)
 return {answers:questions.map(()=>null)}
 },()=>{})
}
const proposed=(await preview(draft)).suggested[0]
assert.equal(proposed.text,draft)
assert.equal(proposed.type,'AX draft')
assert.equal(proposed.gap,'Free allowance and exact prices')
for(const bad of [pricing,'Get free access.','Buy credits for £20.','']){
 assert.equal((await preview(bad)).suggested[0].text,pricing)
}
