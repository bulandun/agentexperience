import {compact,verify,unique} from './lib/indexer.mjs'
import assert from 'node:assert/strict'
const row=(id,text)=>({id,text,source:'https://example.org/',type:'P'})
let data=[row('a','Prices are shown in GBP.'),row('b','Discover imagery, organise collections and share ideas.'),row('c','Plans from £12 per month.'),row('d','Prices are shown in GBP.')]
const check=(id,answer)=>verify([null,null,{answer,id},null,null],data)[2]
assert.equal(check('a','Prices in GBP'),null)
assert.equal(check('a','£12'),null)
assert.equal(check('c','£120'),null)
assert.ok(check('c','Plans start at £12.'))
assert.equal(check('z','£12'),null)
assert.equal(unique(data).length,3)
const records=compact(unique(data),[{id:'fake',topic:'identity'}])
assert.deepEqual(records.map(x=>x.id),['c','b'])
assert.equal(verify([{id:'a',answer:'irrelevant'},null,null,null,null],records)[0],null)
console.log('Passed evidence, deduplication, action coverage and pricing checks')
