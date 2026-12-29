import {visual} from './lib/visual.mjs'
import assert from 'node:assert/strict'
const data=Buffer.from([255,216,255,255,217]).toString('base64')
const images=[{data,alt:null},{data,alt:'',interactive:true}]
let calls=0
const fake=async(_,input,stream,parts)=>{
 if(++calls===1){
 assert.deepEqual(input,{count:2})
 assert.equal(parts[0].inlineData.data,data)
 return {value:{observations:['A lake','Arrow']},tokens:4}
 }
 assert.equal(input[0].alt,null)
 assert.equal(input[1].alt,'')
 assert.equal(input[0].data,undefined)
 return {value:{items:input.map(x=>({status:'review',reason:'Missing label',draft:x.seen}))},tokens:6}
}
for(const sample of [[],[...images,...images],[{data:'x'}],[{data:'/9j/AAAA'}]])assert.ok((await visual(sample,fake)).error)
const result=await visual(images,fake)
assert.equal(result.items[0].draft,'A lake')
assert.equal(result.items[1].draft,'')
assert.equal(calls,2)
assert.deepEqual(result.usage.map(x=>x.tokens),[4,6])
await assert.rejects(()=>visual(images,async()=>({value:{observations:[]}})))
import {compareWords} from './lib/visual.mjs'
assert.deepEqual(compareWords('A blue boat','Blue boat in water'),[])
assert.deepEqual(compareWords('Rodent optic nerve','Fluorescent cells'),['rodent','optic','nerve'])
const specialist=await visual([{data,alt:'Rodent optic nerve'}],async(_,input,stream,parts)=>({value:parts?{observations:['Fluorescent cells']}:{items:[{status:'keep',reason:'Accurate',draft:'Cells'}]}}))
assert.equal(specialist.items[0].status,'uncertain')
assert.equal(specialist.items[0].draft,'')
assert.ok(!specialist.items[0].reason.includes('Accurate'))
const partial=await visual([{data,alt:'Lake'}],async(_,input,stream,parts)=>{
 if(parts)return {value:{observations:['Blue water']}}
 throw Error('no review')
})
assert.equal(partial.partial,true)
assert.equal(partial.items[0].seen,'Blue water')
