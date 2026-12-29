import {guard,json} from '../lib/common.mjs'
import {paired,validPair} from '../lib/paired.mjs'
import {ask,model} from '../lib/provider.mjs'
export async function POST(req){
 const denied=guard(req,2);if(denied)return denied
 const data=await req.json().catch(()=>null)
 if(!data||!validPair(data))return json({error:'Invalid trials'},400)
 return json(await paired(data,[model,process.env.AX_SECOND_MODEL||'gemini-3.1-flash-lite'],ask))
}
