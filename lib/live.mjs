// Emit complete members of named top-level arrays only. A quoted brace, partial
// escape or nested array must never terminate a record early.
export function members(onItem){
 let depth=0,quoted=false,escape=false,key='',token='',member='',collect=false,index=0
 return chunk=>{
 for(const c of chunk){
 if(quoted){
 if(collect)member+=c
 if(depth===1)token+=c
 if(escape)escape=false
 else if(c==='\\')escape=true
 else if(c==='"'){
 quoted=false
 if(depth===1)key=JSON.parse(token)
 }
 continue
 }
 if(collect&&depth===2&&(c===','||c===']')){
 if(member.trim())onItem(key,index++,JSON.parse(member))
 member=''
 }
 if(c==='"'){quoted=true;token='"'}
 if(c==='['&&depth===1){collect=['questions','answers','selections'].includes(key);index=0;member=''}
 else if(c===']'&&depth===2)collect=false
 else if(collect&&!(depth===2&&c===','))member+=c
 if(c==='['||c==='{')depth++
 if(c===']'||c==='}')depth--
 }
 }
}
export async function streamOutput(response,onItem){
 let buffer='',raw='',usageMetadata,finishReason
 const consume=members(onItem)
 function line(s){
 if(!s.startsWith('data:'))return
 const payload=s.slice(5).trim()
 if(!payload||payload==='[DONE]')return
 const data=JSON.parse(payload)
 if(data.error)throw Error('Agent stream interrupted. Please retry.')
 if(data.usageMetadata)usageMetadata=data.usageMetadata
 const c=data.candidates?.[0]
 if(c?.finishReason)finishReason=c.finishReason
 for(const part of c?.content?.parts||[]){
 if(part.thought||typeof part.text!=='string')continue
 raw+=part.text
 consume(part.text)
 }
 }
 for await(const chunk of response.body.pipeThrough(new TextDecoderStream())){
 const rows=(buffer+chunk).split('\n')
 buffer=rows.pop()
 for(const row of rows)line(row)
 }
 if(buffer)line(buffer)
 if(finishReason&&finishReason!=='STOP')throw Error('Agent output stopped early. No test result was saved.')
 return {usageMetadata,candidates:[{finishReason,content:{parts:[{text:raw}]}}]}
}
