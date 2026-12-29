import {validPair,paired} from './lib/paired.mjs'
import assert from 'node:assert/strict'
const link={label:'Info',href:'https://example.org/offer'}
const data={tests:[{task:'See plans',target:link.href}],menus:[[link],[{...link,label:'Plans'}]]}
assert.ok(validPair(data))
assert.ok(!validPair({...data,menus:[]}))
let calls=0
const fake=async(_,input)=>{
 calls++;assert.deepEqual(Object.keys(input),['goals','menu'])
 return {value:{choices:[input.menu[0].label==='Plans'?0:null]}}
}
const a=await paired(data,['a','b'],fake)
assert.equal(calls,8)
assert.deepEqual(a.results[0].scores,[[0,2]])
assert.match(a.verdict,/improved/)
assert.match((await paired({...data,menus:[...data.menus].reverse()},['a','b'],fake)).verdict,/regressed/)
const b=await paired(data,['a','b'],async()=>({value:{choices:[9]}}))
assert.match(b.verdict,/Incomplete/)
assert.equal(b.results[0].pairs,0)
