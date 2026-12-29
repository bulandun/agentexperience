const normal=s=>s.trim().replace(/\s+/g,' ').toLowerCase()
function containsPhrase(text,phrase){
 const s=normal(text),q=normal(phrase)
 if(!q)return false
 for(let i=s.indexOf(q);i!==-1;i=s.indexOf(q,i+1)){
  const left=s.slice(0,i),right=s.slice(i+q.length)
  if(/[\p{L}\p{N}]$/u.test(left)||/^[\p{L}\p{N}]/u.test(right))continue
  if(/\d$/.test(q)&&/^[.,]\d/.test(right))continue
  if(/^\d/.test(q)&&/\d[.,]$/.test(left))continue
  return true
 }
 return false
}
const prompt='Select up to five records to open to answer the question. Return {"open":[0,1]} using only integer row numbers from the directory.'
const answer='Return the shortest exact phrase copied from an opened passage that answers the question, preserving units. Return {"answer":"verbatim phrase","row":0} or {"answer":null} if unsupported.'

async function attempt(rows,question,expected,ask,emit){
 const started=Date.now()
 const directory=rows.map(({text,topic,type,source},row)=>({row,label:topic||type,source,preview:text.slice(0,90)}))
 emit({step:'select',count:rows.length})
 const choice=await ask(prompt,{question,directory})
 const ids=choice.value?.open
 if(!Array.isArray(ids)||ids.length>5||ids.some(i=>!Number.isInteger(i)||!rows[i]))throw Error('Invalid record selection')
 const opened=[...new Set(ids)].map(row=>({row,source:rows[row].source,text:rows[row].text}))
 emit({step:'read',count:rows.length,opened,selectionMs:choice.ms})
 const result=await ask(answer,{question,opened})
 const a=result.value
 if(!a||!(a.answer===null||typeof a.answer==='string'))throw Error('Invalid answer format')
 const citation=opened.find(x=>x.row===a.row)
 const supported=!!(citation&&a.answer&&normal(a.answer)&&containsPhrase(citation.text,a.answer))
 const trace=[choice,result].map(({tokens,inputTokens,ms},i)=>({step:i?'Answer':'Select',ms,tokens,inputTokens}))
 const outcome={count:rows.length,passed:supported&&normal(a.answer)===normal(expected),supported,answer:a.answer,citation,opened,trace,
 ms:Date.now()-started,tokens:trace.every(t=>Number.isFinite(t.tokens))?choice.tokens+result.tokens:null}
 emit({step:'done',...outcome})
 return outcome
}

export async function trial({pages,records,question,expected},ask,notify=()=>{}){
 const valid=s=>typeof s==='string'&&s.trim().length>0
 if(!valid(question)||!valid(expected)||question.length>300||expected.length>200||
 !Array.isArray(pages)||!pages.length||pages.length>6||pages.some(p=>!valid(p?.url)||!Array.isArray(p.items)||p.items.some(x=>!valid(x?.s)))||
 !Array.isArray(records)||!records.length||records.length>60||records.some(r=>!valid(r?.text)||!valid(r.source))||
 JSON.stringify(pages).length>60000||JSON.stringify(records).length>55000)return {error:'Check the scan, records and task fields.'}
 const original=pages.flatMap(p=>p.items.slice(0,65).map(x=>({text:x.s.slice(0,320),source:p.url,type:x.type})))
 if(!original.some(r=>containsPhrase(r.text,expected)))return {error:'Choose an exact answer from the original excerpts.'}
 const [before,after]=await Promise.all([original,records].map((rows,index)=>attempt(rows,question,expected,ask,event=>notify({side:index?'after':'before',...event}))))
 return {question,expected,before,after,completedAt:new Date().toISOString()}
}
