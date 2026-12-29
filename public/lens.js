// Preview only. Construct an inert document with no live navigation, script execution or form submission.
function mountLens(host,pages,assets){
 host.innerHTML='<div class="lensHeader"><div class="lensMode"><button aria-pressed="true">Page copy</button><button aria-pressed="false">HTML</button><button aria-pressed="false" hidden>Browser</button></div><select aria-label="Inspect page">'+pages.map((p,i)=>'<option value="'+i+'">'+esc(new URL(p.url).pathname)+'</option>').join('')+'</select></div><div class="lensGrid"><div class="lensStage"><iframe sandbox="allow-same-origin" tabindex="-1" title="Isolated website snapshot" referrerpolicy="no-referrer"></iframe><div class="lensMap" hidden></div><div class="axScreen" hidden></div></div><aside><div class="lensTitle"><i></i><strong>Agent activity</strong></div><div class="lensFeed" aria-live="polite"></div></aside></div><div class="lensResult" hidden></div><div class="lensFoot"><span>Static page copy · Some assets may be missing</span><button class="mutelink" hidden>Follow live</button></div>'
 const q=s=>host.querySelector(s),frame=q('iframe'),map=q('.lensMap'),feed=q('.lensFeed'),picker=q('select'),follow=q('.lensFoot button')
 const buttons=[...host.querySelectorAll('.lensMode button')].slice(0,2)
 const models=new Map(),changes=new Map()
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,120)
 const texts=e=>clean(e?.textContent)||clean(e?.querySelector('img[alt]')?.alt)
 const resolve=(v,base)=>{try{const u=new URL(v,base);u.hash='';return u.href}catch{return ''}}
 let current=0,active=-1,preview=false,agent=false,automatic=true,last,stage,doc
 function model(i){
 if(models.has(i))return models.get(i)
 const p=pages[i],d=parse(p.raw)
 const base=resolve(d.querySelector('base[href]')?.getAttribute('href')||p.url,p.url)
 d.querySelectorAll('script,iframe,frame,object,embed,applet,portal,template,noscript,meta,base,audio,video,source,track,canvas,foreignObject,animate,set').forEach(n=>n.remove())
 const css=[]
 d.querySelectorAll('link,style').forEach(el=>{
 const value=el.localName==='style'?el.textContent:assets[resolve(el.getAttribute('href'),base)]
 if(value&&!value.startsWith('data:'))css.push(value)
 el.remove()
 })
 const items=[]
 const nodes=d.body.querySelectorAll('a[href],button,input,textarea,[role=button],select')
 for(const e of nodes){
 if(e.closest('[hidden],[inert],[aria-hidden=true]')||e.matches('input[type=hidden],input[type=password]'))continue
 const role=e.matches('a[href]')?'link':e.matches('button,[role=button],input[type=submit],input[type=button],input[type=image]')?'button':'field'
 const label=clean((e.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>texts(d.getElementById(id))).join(' '))||clean(e.getAttribute('aria-label'))||clean(Array.from(e.labels||[],texts).join(' '))||(role==='field'?clean(e.placeholder):texts(e)||clean(e.getAttribute('value')))||clean(e.title)
 const href=role==='link'?resolve(e.getAttribute('href'),base):''
 items.push({role,label,href,kind:e.type||'',hint:clean([e.id,e.name,e.autocomplete].join(' ')),source:e})
 }
 for(const el of d.body.querySelectorAll('*')){
 const src=el.localName==='img'?assets[resolve(el.getAttribute('src'),base)]:null
 for(const attr of [...el.attributes])if(!/^(id|class|style|width|height|type|alt|title|role|hidden|disabled|placeholder|for|viewBox|d|fill|stroke|transform|cx|cy|r|x|y|xmlns|aria-[a-z-]+)$/i.test(attr.name))el.removeAttributeNode(attr)
 if(src?.startsWith('data:image/'))el.setAttribute('src',src)
 if(el.matches('a'))el.setAttribute('href','#')
 if(el.matches('input,textarea')){el.value='';el.autocomplete='off'}
 }
 items.forEach((x,j)=>x.source.setAttribute('data-ax-node',j))
 const value={items,css,d}
 models.set(i,value)
 return value
 }
 function paint(i,index=-1,after=preview){
 preview=after
 q('.lensFoot span').textContent=(after?'AX link preview':'Original page copy')+(agent?' · Extracted controls. Open a task below for the exact links sent.':' · Scripts disabled. Styling and images may differ from the live page.')

 current=i;active=index;picker.value=String(i)
 const {d,css,items}=model(i)
 const page=pages[i]
 if(!doc)return
 doc.documentElement.className=d.documentElement.className
 doc.body.className=d.body.className
 doc.body.replaceChildren(...Array.from(d.body.childNodes,n=>doc.importNode(n,true)))
 stage.textContent='body{font:16px/1.5 system-ui;margin:0}img,svg{max-width:100%}'+(css.length?'':'body{padding:28px;background:#fbfaf7;color:#18191d}a,button{display:inline-block;margin:6px;color:#5742b0}svg{max-height:36px}h1{line-height:1.1}')+css.join('\n')+'\n*{animation:none!important;transition:none!important} [data-picked]{outline:4px solid #6d38ff!important;outline-offset:4px!important;background:#e1d5ff!important;color:#18112c!important;box-shadow:0 0 0 10px #b497ff66!important}'
 const updated=after&&changes.get(i)||null
 for(const [j,label] of updated||[]){
 const el=doc.querySelector('[data-ax-node="'+j+'"]')
 if(el)el.textContent=label
 else{const a=doc.createElement('a');a.textContent=label;a.setAttribute('data-ax-node',j);a.href='#';a.style.cssText='display:block;padding:12px;background:white;color:black';doc.body.prepend(a)}
 }
 const chosen=doc.querySelector('[data-ax-node="'+index+'"]')
 if(chosen){chosen.setAttribute('data-picked','');const centre=()=>{if(!chosen.isConnected)return
 for(let p=chosen.parentElement;p;p=p.parentElement){
 if(p.scrollHeight<=p.clientHeight)continue
 const top=p===doc.documentElement?0:p.getBoundingClientRect().top
 p.scrollTop+=chosen.getBoundingClientRect().top-top-(p.clientHeight-chosen.offsetHeight)/2
 }}
 centre();requestAnimationFrame(centre)
 doc.querySelectorAll('img').forEach(img=>img.addEventListener('load',centre,{once:true}))}
 else doc.documentElement.scrollTop=0
 const heading=clean(Array.from(d.querySelector('h1,h2')?.childNodes||[],n=>n.textContent).join(' ')||page.name)
 map.innerHTML='<small>PAGE HEADING</small><strong>'+esc(heading||'No heading')+'</strong><small>HTML CONTROLS · '+items.filter(x=>after||!x.added).length+'</small>'+items.map((x,j)=>x.added&&!after?'':'<button data-node="'+j+'" '+(j===index?'aria-current="true"':'')+'><span>'+x.role+'</span><b>'+esc(updated?.get(j)||x.label||'No label')+'</b><em>'+esc(x.href?x.href.replace(new URL(page.url).origin,''):x.kind)+'</em></button>').join('')
 map.querySelectorAll('button').forEach(b=>b.onclick=()=>{pause();setMode(false);paint(i,+b.dataset.node)})
 const selected=map.querySelector('[aria-current]')
 map.scrollTop=selected?Math.max(0,selected.offsetTop-map.clientHeight/2):0
 }
 function setMode(v){
 agent=v;map.hidden=!v
 frame.style.visibility=v?'hidden':'visible'
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===Number(v))))
 if(doc)paint(current,active)
 }
 buttons.forEach((b,i)=>b.onclick=()=>setMode(i===1))
 function pause(){automatic=false;follow.hidden=host.classList.contains('finished')}
 picker.onchange=()=>{pause();paint(+picker.value)}
 follow.onclick=()=>{automatic=true;follow.hidden=true;if(last)paint(...last)}
 setMode(true)
 const ready=new Promise(resolve=>{
 const deadline=setTimeout(resolve,6000)
 frame.onload=()=>{
 const d=frame.contentDocument
 if(!d?.getElementById('axStyles'))return
 doc=d;stage=d.getElementById('axStyles')
 doc.addEventListener('click',e=>e.preventDefault(),true)
 doc.addEventListener('submit',e=>e.preventDefault(),true)
 paint(current,active);clearTimeout(deadline);resolve()
 }
 frame.srcdoc=`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'"><style id="axStyles"></style><body></body>`
 })
 const resize=()=>{const w=q('.lensStage').clientWidth;if(!w)return
 const scale=Math.min(1,w/1080)
 frame.style.width=w/scale+'px';frame.style.height=q('.lensStage').clientHeight/scale+'px';frame.style.transform='scale('+scale+')'
 }
 const observer=new ResizeObserver(()=>{if(!host.isConnected)observer.disconnect();else resize()});observer.observe(q('.lensStage'));resize()
 function log(title,msg,where){
 const row=document.createElement('button')
 row.innerHTML='<small>'+esc(title)+'</small><span>'+esc(msg)+'</span>'
 row.disabled=!where
 if(where){last=where;row.onclick=()=>{pause();paint(...where)};if(automatic&&(current!==where[0]||active!==where[1]||preview!==where[2]))paint(...where)}
 feed.prepend(row);if(automatic)feed.scrollTop=0
 }
 log('Page captured',pages.length+' pages · '+model(0).items.length+' controls on the start page',[0,-1,false])
 async function action(){
 const items=model(0).items
 const options=[
 ['search','Enter a search',x=>x.role==='field'&&(/search/i.test(x.kind+' '+x.label+' '+x.hint))],
 ['signup','Find account creation',x=>x.role!=='field'&&/sign[ -]?up|register|create (an? )?account/i.test(x.label+' '+x.href)],
 ['start','Find the product entry point',x=>x.role!=='field'&&/get started|start (now|free|creating)|launch app|try (it|free|now)|open (app|workspace)/i.test(x.label)],
 ['export','Find the export control',x=>x.role!=='field'&&/export|download/i.test(x.label)],
 ['email','Enter a test email',x=>x.role==='field'&&/email/i.test(x.kind+' '+x.label)]
 ]
 const option=options.find(o=>items.some(o[2]))
 if(!option||items.length>100){log('Interaction check','No supported start-page task identified');return {status:'not tested'}}
 const [goal,title,match]=option
 log('Agent · '+title,'Choosing a control in the page copy…')
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'control',controls:items.map(({role,label})=>({role,label})),goal}),signal:AbortSignal.timeout(49000)})
 if(!res.ok)throw Error()
 const {choice,tokens,input,ms}=await res.json()
 await ready
 const x=items[choice]
 const outcome=msg=>{log('Agent · '+title,msg,x?[0,choice,false]:null);return {goal,title,input,ms,choice,label:x?.label,status:msg,tokens}}
 if(!x)return outcome('No matching control selected')
 if(!match(x))return outcome('Unexpected choice · '+x.label)
 // Use a fresh snapshot for this check, leaving the original untouched.
 paint(0,choice)
 const el=doc.querySelector('[data-ax-node="'+choice+'"]')
 if(!el||el.disabled||!el.getClientRects().length||doc.defaultView.getComputedStyle(el).visibility==='hidden')return outcome('Selected control is unavailable in the copy')
 if(x.role==='field'){
 if(!el.matches('input[type=text],input:not([type]),input[type=search],input[type=email],textarea')||el.readOnly)return outcome('Field cannot be edited')
 const value=goal==='search'?'nature-inspired design':'visitor@example.com'
 el.value=value;el.dispatchEvent(new Event('input',{bubbles:true}))
 return outcome(el.value===value?'Entered test text · nothing submitted':'Text entry failed')
 }
 let received=false
 el.addEventListener('click',()=>{received=true},{once:true})
 el.click()
 return outcome(received?'Clicked “'+(x.label||x.role)+'” in copy · no live action':'Selected “'+(x.label||x.role)+'” · click unconfirmed in copy')
 }
 function begin(approved){
 const items=model(0).items
 while(items.at(-1)?.added)items.pop()
 changes.clear()
 const labels=new Map()
 changes.set(0,labels)
 for(const c of approved){
 const j=c.prior?items.findIndex(x=>x.href===c.link.href):items.push({...c.link,role:'link',added:true})-1
 if(j>=0)labels.set(j,c.link.label)
 }
 automatic=true;follow.hidden=true
 q('.lensTitle strong').textContent='Testing preview'
 log('AX preview',approved.map(c=>(c.prior?.label||'New shortcut')+' → '+c.link.label).join(' · '),[0,labels.keys().next().value,true])
 }
 function route(event,side,task){
 if(event.step==='looking'){log((side==='preview'?'Preview':'Agent')+' '+(event.i+1)+' · '+event.count+' links',task);return}

 if(event.step!=='decision'||!event.link)return
 const i=pages.findIndex(p=>p.url===event.page)
 const items=i>=0?model(i).items:[]
 let j=items.findIndex(x=>x.href===event.link.href&&x.label===event.link.label)
 if(j<0)j=items.findIndex(x=>x.href===event.link.href)
 if(side==='preview'&&j>=0){if(!changes.has(i))changes.set(i,new Map());changes.get(i).set(j,event.link.label)}
 log((side==='preview'?'Preview':'Agent')+' '+(event.i+1),(event.link.label||'Unlabelled')+' → '+new URL(event.link.href).pathname,j>=0?[i,j,side==='preview']:null)
 }
 const result=action().catch(()=>{log('Interaction check','Unavailable · no result');return {status:'unavailable'}}).then(r=>{
 const box=q('.lensResult')
 if(r.title){
 box.hidden=false
 box.innerHTML='<strong>'+esc(r.title)+'</strong><span>'+esc(r.status)+'</span>'
 if(r.input){
 const panel=document.createElement('details')
 panel.className='axProof'
 panel.innerHTML='<summary>Agent input · '+r.input.elements.length+' controls</summary><p>'+esc(r.input.task)+'</p>'+r.input.elements.map(x=>'<div>'+(x.id===r.choice?'<strong>Selected · </strong>':'')+esc(x.role)+' · '+esc(x.label||'No label')+'</div>').join('')
 box.after(panel)
 }
 if(Number.isInteger(r.choice)){
 const inspect=document.createElement('button')
 inspect.textContent='Show on page →'
 inspect.onclick=()=>{pause();paint(0,r.choice,false);setMode(false)}
 box.append(inspect)
 }
 }
 return r
 })
 const visual=checkImages($('#visual'),pages[0],assets,log)
 const area=document.createElement('section')
 area.className='browserReview';area.textContent='Comparing the rendered page with browser accessibility data…';host.append(area)
 const browser=browserReview(host,pages[0].url,log)
 return {route,begin,browser,visual,action:result,finish(){follow.hidden=true;q('.lensTitle strong').textContent='Activity log';host.classList.add('finished')}}
}
