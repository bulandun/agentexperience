import {understand,validExcerpts} from './lib/understanding.mjs'
import assert from 'node:assert/strict'
const excerpts=['A plant shop for gardeners.','The nursery opens at 8 am.']
const response=async()=>({tokens:77,value:{items:[
 {answer:'Plants for gardeners.',quote:'A plant shop for gardeners.'},
 {answer:'Go buy plants.',quote:'The nursery opens at 8 am.'},
 {answer:'It opens at noon.',quote:'The nursery opens at noon.'}
]}})
const r=await understand(excerpts,[{page:1,task:'When can I visit?'}],response)
assert.equal(r.items[0].answer,'Plants for gardeners.')
assert.equal(r.items[1].answer,'')
assert.equal(r.items[2].quote,'')
assert.ok(r.items[2].suggestion)
assert.ok(!validExcerpts(['x'.repeat(2401)]))
await assert.rejects(understand(excerpts,[],response))
