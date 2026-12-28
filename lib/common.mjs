let start=Date.now(),counts=new Map()
export const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}})
export function guard(req,max){
 if(req.headers.get('origin')!==new URL(req.url).origin||req.headers.get('content-type')!=='application/json')return json({error:'Use the website form.'},403)
 if(Date.now()-start>60000){start=Date.now();counts.clear()}
 const ip=req.headers.get('x-vercel-forwarded-for')||'local'
 counts.set(ip,(counts.get(ip)||0)+1)
 if(counts.get(ip)>max||counts.size>80)return json({error:'Please wait a minute before retrying.'},429)
}
