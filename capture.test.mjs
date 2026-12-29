import {validSite,extractTree} from './lib/capture.mjs'
import assert from 'node:assert/strict'
for(const u of ['file:///tmp','http://example.com','https://name@example.com','https://example.com:8888','data:image/png'])assert.equal(validSite(u),false)
assert.ok(validSite('https://example.com/'))
const button={role:{value:'button'},name:{value:'Join'},properties:[{name:'disabled',value:{value:true}}]}
const tree=extractTree([{...button,ignored:true},{role:{value:'StaticText'}},button])
assert.deepEqual(tree,{total:1,nodes:[{role:'button',name:'Join',disabled:true}]})
assert.equal(extractTree(Array(200).fill(button)).nodes.length,180)
