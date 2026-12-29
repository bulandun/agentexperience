import {journey,validJourney} from './lib/journey.mjs'
import assert from 'node:assert/strict'
const link=label=>({label,href:'https://example.org/'+label})
const graph=['home','about','visit'].map(label=>({...link(label),links:[]}))
graph[0].links=[link('about'),link('away')]
graph[1].links=[link('home'),link('visit')]
const body={task:'Find opening hours',target:graph[2].href,graph}
assert.ok(validJourney(body))
assert.ok(!validJourney({...body,target:'https://unscanned.org'}))
const run=choices=>journey(body,async(_,input)=>{
 assert.ok(!('target' in input))
 return {value:{choice:choices.shift()}}
},()=>{})
assert.equal(await run([0,1]),'reached')
assert.equal(await run([0,0]),'loop')
assert.equal(await run([null]),'no-choice')
assert.equal(await run([1]),'outside')
await assert.rejects(run([57]))
graph[0].links.unshift(link('visit'))
assert.equal(await run([0]),'reached')
graph[0].links=[]
assert.equal(await run([]),'dead-end')
