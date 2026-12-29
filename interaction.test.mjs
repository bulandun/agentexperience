import {chooseControl} from './lib/interaction.mjs'
import assert from 'node:assert/strict'
const controls=[{role:'field',label:'Search',secret:'not sent'}]
for(const choice of [0,null,1,-1,'0']){
 const r=await chooseControl({controls,goal:'search'},async(_,input)=>{
 assert.deepEqual(input.elements,[{id:0,role:'field',label:'Search'}])
 return {value:{choice}}
 })
 if(choice===0||choice===null)assert.equal(r.choice,choice)
 else assert.ok(r.error)
}
assert.ok((await chooseControl({controls,goal:'toString'})).error)
import {appearance} from './lib/appearance.mjs'
const page={url:'https://example.org/',raw:'<link rel="stylesheet" href="/main.css"><img src="https://other.org/a.jpg"><img src="/media.png"><img src="/logout">'}
const assets=await appearance(page,async u=>new Response('test',{headers:{'content-type':u.endsWith('.css')?'text/css':'image/png'}}),999)
assert.deepEqual(Object.keys(assets).sort(),['https://example.org/main.css','https://example.org/media.png'])
