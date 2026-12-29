const pricePattern=/(?:[$£€¥₹]\s*\d+(?:[.,]\d+)*|\b(?:USD|GBP|EUR|CAD|AUD|INR)\s*\d+(?:[.,]\d+)*|\b\d+(?:[.,]\d+)*\s*(?:USD|GBP|EUR|CAD|AUD|INR|pounds|euros|dollars)\b|\bfree (?:plan|tier|trial|admission|entry|access|of charge|to use)\b|\b(?:is|for|start|join|use|try) free\b|\bno (?:cost|charge)\b)/gi
function prices(s){return (String(s).match(pricePattern)||[]).map(x=>x.toLowerCase().replace(/\s+/g,'').replace(/gbp|pounds/g,'£').replace(/usd|dollars/g,'$').replace(/eur|euros/g,'€').replace(/^([\d.,]+)([£€$])$/,'$2$1').replace(/^freetrial$/,'trial').replace(/^(free.*|.*free|nocost|nocharge)$/,'free'))}
export function unique(items){
 const seen=new Set()
 return items.filter(e=>{let key=e.text.toLowerCase().replace(/\s+/g,' ').trim();if(!key||seen.has(key))return false;seen.add(key);return true})
}
export function compact(items,selections,origins={}){
 const byId=new Map(items.map(e=>[e.id,e])),picked=new Map()
 function add(e,topic,reason="AX rule"){if(e&&!picked.has(e.id)){origins[e.id]=reason;picked.set(e.id,{id:e.id,type:e.type,topic,text:e.text,source:e.source})}}
 const groups=['identity','offerings','pricing','registration','actions','other']
 for(let group of groups){
 let entries=selections.filter(s=>s?.topic===group&&byId.has(s.id)).slice(0,4)
 for(let row of entries)add(byId.get(row.id),group,"Agent selection")
 }
 // Preserve high-value evidence even if omitted during model selection.
 const content=items.filter(e=>!/(privacy|terms|cookie|legal)/i.test(new URL(e.source).pathname))
 for(const e of items.filter(e=>prices(e.text).length).slice(0,4))add(e,'pricing')
 for(const e of content.filter(e=>/register|sign[ -]?up|create (an? )?account/i.test(e.text)).slice(0,3))add(e,'registration')
 for(const e of content.filter(e=>/\b(discover|explore|create|book|search|upload|download|compare|shop|browse|find|reserve|design|share)\b/i.test(e.text)&&e.text.length>=35).slice(0,4))add(e,'actions')
 for(const e of content.filter(e=>e.text.length>=35&&/^(p|description|h[12])$/i.test(e.type)).slice(0,3))add(e,'overview')
 return [...picked.values()]
}
export function verify(answers,data){
 if(!Array.isArray(answers)||answers.length!==5)throw Error('Incomplete comparison')
 return answers.map((a,i)=>{
 const evidence=data.find(e=>e.id===a?.id)
 if(!evidence||typeof a.answer!=='string'||!a.answer.trim()||/^unknown$/i.test(a.answer.trim()))return null
 if(i===2){
 let actual=prices(evidence.text),claimed=prices(a.answer)
 if(!claimed.length||claimed.some(p=>!actual.includes(p)))return null
 }
 return {answer:a.answer.trim(),evidence}
 })
}
