import {compact,unique} from './indexer.mjs'
export const validTasks=q=>Array.isArray(q)&&q.length===5&&q.every(s=>typeof s==='string'&&s.trim()&&s.length<=240)&&new Set(q).size===5
export async function guide(body,ask,validate,send){
 const {pages}=body
 if(!Array.isArray(pages)||!pages.length||pages.length>6||JSON.stringify(pages).length>60000||pages.some(p=>!Array.isArray(p.items)||!/^https:\/\//.test(p.url)))return {error:'Please scan the website again.'}
 const evidence=pages.flatMap((p,n)=>p.items.slice(0,65).map((x,i)=>({id:n+'-'+i,source:p.url,type:x.type,text:String(x.s).slice(0,320)})))
 const candidates=unique(evidence)
 if(!candidates.length)return {error:'No visible text found in the page HTML. Try a page with more public content.'}
 if(body.mode==='baseline'){
 send({step:'planning',count:evidence.length,uniqueCount:candidates.length})
 const plan=await ask('Read these excerpts. Write five short, distinct questions that a prospective visitor would ask, tailored to this site. In order cover identity, specific offer or capability, price or free access, entry point (registration, enquiry or booking), and one concrete user task. Avoid suggesting the answer. Each question must be under 160 characters. Separately select up to four exact passage IDs for each topic to make a concise general directory. Preserve distinctive benefits, attribution and conditions. Avoid boilerplate. Do not write answers. Return {"questions":["..."],"selections":[{"topic":"identity","id":"0-1"}]}. Topics: identity, offerings, pricing, registration, actions, other.',candidates,(key,i,item)=>{
 if(key==='questions'&&i<5&&typeof item==='string')send({step:'question',i,question:item})
 if(key==='selections'&&i<40){
 const row=candidates.find(c=>c.id===item?.id)
 if(row&&typeof item.topic==='string')send({step:'selection',id:row.id,topic:item.topic})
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
 return {tasks,before,suggested,origins,uniqueCount:candidates.length,sourceCount:evidence.length,preparationTokens:plan.tokens,preparationMs:plan.ms,selections:selections.slice(0,40)}
 }
 if(!validTasks(body.tasks)||!Array.isArray(body.selections)||body.selections.length>40)return {error:'Run the original test first.'}
 const records=compact(candidates,body.selections)
 if(!records.length)return {error:'No records could be traced to the site. Try another page.'}
 send({step:'index',count:records.length})
 const after=await validate(records,body.tasks)
 return {records,after,tasks:body.tasks}
}
