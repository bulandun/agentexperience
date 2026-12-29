import assert from 'node:assert/strict'
import {customer} from './lib/customer.mjs'
const source='https://example.org'
const input={pages:[{url:source,items:[{s:'We sell native plants'}]}],records:[{source,text:'Buy native plants'}],need:'Native shrubs',goal:'Buy a product',rivals:[{name:'Another shop',text:'No plants'}]}
const events=[]
const result=await customer(input,async (_,q)=>{
 const text=q.options[q.focus].passages[0].text
 assert.equal(q.need,input.need)
 return {value:{choice:q.focus,reason:'Plants',proof:{row:0,quote:'native plants'},action:{row:0,quote:'Buy native plants'}}}
},e=>events.push(e))
assert.equal(result.before.action,null)
assert.equal(result.after.action.source,source)
assert.equal(result.before.selected,true)
assert.equal(events.length,3)
const other=await customer(input,async(_,q)=>({value:{choice:1-q.focus,reason:'Alternative',proof:{row:0,quote:'No plants'}}}),()=>{})
assert.equal(other.before.choice,'Another shop')
assert.equal(other.before.selected,false)
const wrong=await customer(input,async(_,q)=>({value:{choice:q.focus,reason:'test',proof:{row:0,quote:'fabricated'}}}),()=>{})
assert.equal(wrong.after.selected,null)
assert.ok((await customer({...input,need:''})).error)
console.log('Customer comparison tests passed')
