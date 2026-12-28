import http from 'node:http'
import worker from './dist/server/index.js'
let args=process.argv,port=Number(args[args.indexOf('--port')+1])||Number(process.env.PORT)||4173
http.createServer(async(req,res)=>{
try{
let origin='http://'+req.headers.host
if(new URL(origin).hostname!=='127.0.0.1'&&new URL(origin).hostname!=='localhost')throw Error('Invalid host')
let body='';for await(let chunk of req)body+=chunk
let response=await worker.fetch(new Request(origin+req.url,{method:req.method,headers:req.headers,body:body||undefined}))
res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))
}catch(e){res.writeHead(400);res.end('Request failed')}
}).listen(port,'127.0.0.1')
