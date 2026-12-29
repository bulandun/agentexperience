export function validPair({tests,menus}){
 return Array.isArray(tests)&&tests.length>0&&tests.length<=3&&tests.every(t=>typeof t?.task==='string'&&t.task.length<=160&&typeof t.target==='string'&&t.target.length<=1500)&&Array.isArray(menus)&&menus.length===2&&menus.every(m=>Array.isArray(m)&&m.length>0&&m.length<=83&&m.every(l=>typeof l?.href==='string'&&l.href.startsWith('https://')&&l.href.length<=1500&&typeof l.label==='string'&&l.label.length<=120))
}
export async function paired({tests,menus},models,ask){
 const goals=tests.map(t=>t.task)
 const instruction='For each goal choose the single link most likely to help. Do not guess. Return {"choices":[0,null]} with exactly one integer id or null per goal in order.'
 const run=async(id,side)=>{
 try{
 const menu=menus[side].map(({href,label},id)=>({id,href,label}))
 const {value,tokens,ms}=await ask(instruction,{goals,menu},undefined,[],id)
 const c=value?.choices
 if(!Array.isArray(c)||c.length!==goals.length||c.some(i=>i!==null&&(!Number.isInteger(i)||!menu[i])))return null
 return {choices:c,matches:c.map((j,i)=>menu[j]?.href===tests[i].target),tokens,ms}
 }catch{return null}
 }
 const results=await Promise.all([...new Set(models)].map(async model=>{
 const rounds=[]
 for(let i=0;i<2;i++){
 const pair=await Promise.all((i?[1,0]:[0,1]).map(s=>run(model,s)))
 if(i)pair.reverse()
 rounds.push({original:pair[0],preview:pair[1]})
 }
 const usable=rounds.filter(x=>x.original&&x.preview)
 const scores=tests.map((_,i)=>['original','preview'].map(key=>usable.filter(r=>r[key].matches[i]).length))
 return {model,rounds,scores,pairs:usable.length}
 }))
 const complete=results.length===2&&results.every(r=>r.pairs===2)
 const lost=results.some(r=>r.scores.some(([a,b])=>b<a))
 const gain=results.every(r=>r.scores.some(([a,b])=>b>a))
 const verdict=!complete?'Incomplete trials · no conclusion':lost?'A task regressed · review the change':gain?'Both models improved in this sample':'No consistent improvement'
 return {results,verdict}
}
