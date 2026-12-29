import {compact,unique} from './indexer.mjs'
export const validTasks=q=>Array.isArray(q)&&q.length===5&&q.every(s=>typeof s==='string'&&s.trim()&&s.length<=240)&&new Set(q).size===5
function proposal(row,item){
 const text=typeof item?.draft==='string'?item.draft.trim():''
 const normal=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')
 const values=s=>s.match(/[$£€¥₹]?\s*\d+(?:[.,]\d+)*%?/g)?.map(x=>x.trim()).sort().join('|')||''
 if(!text||text.length>240||normal(text)===normal(row.text)||values(text)!==values(row.text))return null
 if(/\b(free|no cost|no charge)\b/i.test(text)&&! /\b(free|no cost|no charge)\b/i.test(row.text))return null
 if(/\b(not|never|cannot|no|only|unless|except)\b/i.test(row.text)&&! /\b(not|never|cannot|no|only|unless|except)\b/i.test(text))return null
 return {text,type:'AX draft',gap:typeof item.gap==='string'?item.gap.trim().slice(0,160):''}
}
export async function guide(body,ask,validate,send){
 const {pages}=body
 if(!Array.isArray(pages)||!pages.length||pages.length>6||JSON.stringify(pages).length>60000||pages.some(p=>!Array.isArray(p.items)||!/^https:\/\//.test(p.url)))return {error:'Please scan the website again.'}
 const evidence=pages.flatMap((p,n)=>p.items.slice(0,65).map((x,i)=>({id:n+'-'+i,source:p.url,type:x.type,text:String(x.s).slice(0,320)})))
 const candidates=unique(evidence)
 if(!candidates.length)return {error:'No visible text found in the page HTML. Try a page with more public content.'}
 if(body.mode==='baseline'){
 send({step:'planning',count:evidence.length,uniqueCount:candidates.length})
 const plan=await ask('Read these excerpts. Write five short, distinct questions that a prospective visitor would ask, tailored to this site. In order cover identity, specific offer or capability, price or free access, entry point (registration, enquiry or booking), and one concrete user task. Avoid suggesting the answer. Each question must be under 160 characters. Separately select up to four exact passage IDs for each topic to make a concise general directory. Preserve distinctive benefits, attribution and conditions. Avoid boilerplate. For EVERY selected ID, write a distinct, plain-language, standalone draft of one or two short sentences under 200 characters. Turn the passage into a useful fact or action specific to its topic. For identity say who it serves, for offerings explain a benefit, for pricing explain costs and limits, for registration state the entry point, for actions give a concrete instruction. Use ONLY that individual passage. Keep exact figures, units, currencies, qualifiers and restrictions. Never fill missing details or complete truncated sentences. Do not copy the paragraph or simply add a heading. Use an empty draft only when no faithful rewrite is possible. In gap, briefly name material details missing from this passage for the topic, especially prices and free allowance, or use an empty string. Do not include gaps in drafts. Return {"questions":["..."],"selections":[{"topic":"identity","id":"0-1","draft":"...","gap":""}]}. Topics: identity, offerings, pricing, registration, actions, other.',candidates,(key,i,item)=>{
 if(key==='questions'&&i<5&&typeof item==='string')send({step:'question',i,question:item})
 if(key==='selections'&&i<40){
 const row=candidates.find(c=>c.id===item?.id)
 if(row&&typeof item.topic==='string')send({step:'selection',id:row.id,topic:item.topic,draft:proposal(row,item)?.text})
 }
 })
 const {questions:tasks,selections}=plan.value
 if(!validTasks(tasks)||!Array.isArray(selections))return {error:'The model could not prepare five questions. Please retry.'}
 send({step:'original',tasks})
 const before=await validate(evidence,tasks,send)
 const origins={}
 const suggested=compact(candidates,selections.slice(0,40),origins)
 const topics=['identity','offerings','pricing','registration','actions']
 // Keep original cited passages available for review, without passing prior answers to the retest.
 for(const [i,a] of before.answers.entries()){
  const e=evidence.find(r=>r.id===a?.evidence?.id)
  if(e&&!suggested.some(r=>r.text===e.text&&r.source===e.source)){suggested.push({...e,topic:topics[i]});origins[e.id]='Original citation'}
 }
 for(const row of suggested){
 const item=selections.slice(0,40).find(x=>x?.id===row.id&&x.topic===row.topic)
 const draft=proposal(row,item)
 if(draft)Object.assign(row,draft)
 }
 return {tasks,before,suggested,origins,uniqueCount:candidates.length,sourceCount:evidence.length,preparationTokens:plan.tokens,preparationMs:plan.ms,selections:selections.slice(0,40)}
 }
 if(!validTasks(body.tasks)||!Array.isArray(body.selections)||body.selections.length>40)return {error:'Run the original test first.'}
 const records=compact(candidates,body.selections)
 if(!records.length)return {error:'No records could be traced to the site. Try another page.'}
 send({step:'index',count:records.length})
 const after=await validate(records,body.tasks)
 return {records,after,tasks:body.tasks}
}
