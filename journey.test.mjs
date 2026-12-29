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
import {study,validStudy} from './lib/journey.mjs'
graph[0].links=[link('about'),link('visit')]
const scan={graph,summaries:['Shop','Company','Opening hours']}
assert.ok(validStudy(scan))
const events=[]
let requests=0
await study(scan,async(_,input)=>{
 if(!requests++)return {value:{tests:[{page:0,task:'home',label:'Home'},{page:2,task:'When can I come?',label:'Opening hours'},{page:2,task:'duplicate',label:'dupe'},{page:1,task:'Who runs this?',label:'Company'}]},tokens:20}
 assert.ok(!('target' in input))
 return {value:{choice:input.goal.includes('Who')?0:1}}
},e=>events.push(e))
const tests=events[1].tests
assert.equal(tests.length,2)
assert.equal(events.filter(e=>e.outcome==='reached').length,2)
assert.ok(validStudy({graph,tests}))
assert.ok(!validStudy({graph,tests:[...tests,...tests]}))
const again=[]
await study({graph,tests},async()=>({value:{choice:null}}),e=>again.push(e))
assert.deepEqual(again[0].tests,tests)
assert.equal(again.filter(e=>e.outcome==='no-choice').length,2)
