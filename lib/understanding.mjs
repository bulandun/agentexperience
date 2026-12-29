// A match confirms the quoted text exists on that page. It does not grade the interpretation.
const normal=s=>typeof s==='string'?s.replace(/\s+/g,' ').trim():''
export const validExcerpts=xs=>Array.isArray(xs)&&xs.length>=1&&xs.length<=6&&xs.every(x=>typeof x==='string'&&x.length<=2400)
export async function understand(excerpts,tests,ask){
 if(!validExcerpts(excerpts))throw Error('Invalid content')
 const questions=['What does this site offer, and who is it for?','What can a new visitor do first?',...tests.map(t=>t.task)]
 const run=await ask('You are a first-time customer using only the supplied text. Answer each question in order. For a navigation question, state what useful fact or action the page actually explains. Never answer just with a location. Use one short sentence grounded in a single exact, continuous quote (10–240 characters). If unclear or incomplete, identify the specific missing information and suggest a concrete edit to improve that customer task, without inventing facts. Do not claim something is missing from the entire site. If clear, use an empty suggestion. Use the language of the page. Return JSON {"items":[{"answer":"...","quote":"...","suggestion":""}]}, one item per question. Use empty answer and quote when unsupported.',questions.map((question,i)=>({question,excerpt:excerpts[i<2?0:tests[i-2].page]})))
 if(!Array.isArray(run.value?.items)||run.value.items.length!==questions.length)throw Error('Incomplete content review')
 const items=questions.map((question,i)=>{
 const page=i<2?0:tests[i-2].page
 const item=run.value.items[i],quote=normal(item?.quote),answer=normal(item?.answer)
 const matched=quote.length>=10&&quote.length<=300&&answer.length>0&&normal(excerpts[page]).includes(quote)
 const suggestion=normal(item?.suggestion).slice(0,300)
 return {question,page,answer:matched?answer.slice(0,400):'',quote:matched?quote:'',suggestion:suggestion||(matched?'':i===0?'State the offer and intended audience near the main heading.':i===1?'Describe the first step beside the main action.':'Check whether the destination clearly answers this customer question.')}
 })
 return {items,tokens:run.tokens}
}
