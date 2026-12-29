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
