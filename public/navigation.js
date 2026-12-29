// Only render generated, escaped markup in the test frame. No imported scripts or requests.
function navigationTest(root,pages){
 const find=s=>root.querySelector(s)
 const url=(s,b)=>{try{const u=new URL(s,b);u.hash='';return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
 const start=url(pages[0].url)
 if(!start)return
 const doc=parse(pages[0].raw)
 const base=url(doc.querySelector('base[href]')?.getAttribute('href')||start,start)||start
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,120)
 const links=[]
 for(const el of doc.querySelectorAll('a[href]')){
 if(el.closest('[hidden],[aria-hidden="true"],noscript,template'))continue
 const href=url(el.getAttribute('href'),base)
 if(!href||href===start)continue
 const label=clean(el.getAttribute('aria-label')||el.textContent.trim()||el.querySelector('img')?.alt||el.title)
 if(!links.some(x=>x.href===href&&x.label===label))links.push({label,href})
 }
 const targets=pages.slice(1).filter(p=>url(p.url)&&url(p.url)!==start&&new URL(p.url).origin===new URL(start).origin)
 root.innerHTML='<h3>Can an Agent find the right page?</h3>'
 if(!targets.length||links.length>80){
 root.innerHTML+='<p>'+(!targets.length?'This test needs a second scanned page on the same site.':'This page exceeds the 80-link test limit. No links were silently removed.')+'</p>'
 return
 }
 const suggested=targets.map(p=>{
 const path=new URL(p.url).pathname.split('/').filter(Boolean).pop()||''
 const presets={
 terms:['Terms of service','Where can I check the rules for using this service?'],
 privacy:['Privacy policy','How is my personal data handled?'],
 about:['About us','Who is behind this service?'],
 pricing:['Plans and pricing','How much does this service cost?'],
 contact:['Contact us','How can I get in touch?'],
 register:['Create an account','I am new here. Where can I join?'],
 signup:['Sign up','How can I create my first account?']
 }
 const [title,goal]=presets[path.toLowerCase().replace(/[-_]/g,'')]||[path.replace(/[-_]+/g,' '),'']
 return {href:url(p.url),label:clean(title),goal}
 })
 const rank=x=>/register|sign.?up|create.account/i.test(x.href)?0:/pricing|plans|contact|book/i.test(x.href)?1:2
 suggested.sort((a,b)=>rank(a)-rank(b))
 root.innerHTML+='<p>Compare the first click from two independent Agent runs. AX adds one link to a copy of the starting menu. Both runs keep the same extracted links. Write the goal in customer language and check the selected page before running.</p><form><label>Expected page · only used for scoring<select name="destination">'+suggested.map((x,i)=>'<option value="'+i+'">'+esc(x.href)+'</option>').join('')+'</select></label><div class="tools"><label style="flex:1">Customer goal<input required maxlength="160" name="goal" placeholder="What is the customer trying to do?"></label><label style="flex:1">Proposed link text<input required maxlength="120" name="label"></label></div><p class="fineAX">Starting page · '+esc(start)+' · '+links.length+' distinct link and label pairs. This tests navigation in a static browser copy. It cannot check live forms, login or JavaScript controls.</p><div class="row"><button class="primary">Test both versions</button><small>Two Agent calls · charges may apply</small></div></form><div class="navResult" aria-live="polite"></div>'
 const form=find('form'),{goal,label,destination}=form.elements,out=find('.navResult')
 function reset(){
 const t=suggested[+destination.value]
 label.value=t.label
 goal.value=t.goal
 out.innerHTML=''
 }
 destination.onchange=reset;reset()
 form.oninput=()=>out.innerHTML=''
 form.onsubmit=async e=>{
 e.preventDefault()
 const target=suggested[+destination.value],task=goal.value.trim(),added={href:target.href,label:label.value.trim()}
 if(!task||!added.label){out.textContent='Enter a goal and link text.';return}
 if(links.some(x=>x.href===added.href&&x.label===added.label)){out.textContent='That link already exists. Try a more descriptive label.';return}
 const snippet='<a href="'+esc(added.href)+'">'+esc(added.label)+'</a>'
 const sides=[links,[added,...links]],results=[]
 const controls=[...form.elements]
 controls.forEach(x=>x.disabled=true)
 out.innerHTML='<div class="sourcePair">'+['Original','AX preview'].map((n,i)=>'<div><strong>'+n+'</strong><p>Waiting for Agent</p><iframe title="'+n+' navigation" sandbox="allow-same-origin" style="width:100%;height:180px;border:0"></iframe></div>').join('')+'</div><section></section>'
 const boxes=out.querySelectorAll('.sourcePair>div'),summary=out.querySelector('section')
 try{
 const frames=await Promise.all(sides.map((rows,i)=>new Promise((resolve,reject)=>{
 const f=boxes[i].querySelector('iframe')
 const timer=setTimeout(()=>reject(Error('Preview unavailable.')),5000)
 f.onload=()=>{
 const d=f.contentDocument
 if(!d?.querySelector("nav"))return
 clearTimeout(timer)
 d.querySelectorAll('a').forEach((a,j)=>a.onclick=e=>{
 e.preventDefault()
 const opened=d.getElementById('page'+j)
 d.querySelector('nav').hidden=true
 opened.style.display='block'
 opened.setAttribute('data-opened','true')
 })
 resolve(d)
 }
 f.srcdoc='<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;"><style>body{background:#101118;color:#eee;font:14px system-ui;overflow-wrap:anywhere}a{display:block;color:#c6baff;padding:8px}article{display:none}</style><nav>'+rows.map((x,j)=>'<a href="#page'+j+'">'+esc(x.label||x.href)+'</a>').join('')+'</nav>'+rows.map((x,j)=>{
 const page=pages.find(p=>url(p.url)===x.href)
 return '<article id="page'+j+'"><b>'+esc(page?.name||'Outside scanned pages')+'</b><p>'+esc(x.href)+'</p></article>'
 }).join('')
 })))
 const read=async()=>{
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'navigation',task,links,added}),signal:AbortSignal.timeout(100000)})
 if(!res.ok)throw Error((await res.json()).error||'Test unavailable.')
 return res.body.pipeThrough(new TextDecoderStream())
 }
 // Send both menus without disclosing the expected URL or the baseline result.
 boxes[0].querySelector('p').textContent='Agent choosing a link…'
 let buffer=''
 const reader=(await read()).getReader()
 while(true){
 const {value:chunk,done}=await reader.read()
 if(done)break
 buffer+=chunk
 const lines=buffer.split('\n');buffer=lines.pop()
 for(const line of lines){
 if(!line)continue
 const event=JSON.parse(line)
 if(event.error)throw Error(event.error)
 const i=results.length,rows=sides[i],j=event.choice
 if(event.side!==i||!rows||j!==null&&!rows[j])throw Error('Incomplete Agent decision.')
 const picked=rows[j],status=boxes[i].querySelector('p')
 let reached=false
 if(picked){
 status.textContent='Opening '+(picked.label||picked.href)
 const d=frames[i],a=d.querySelectorAll('a')[j]
 a.click()
 const opened=d.querySelector('[data-opened]')
 if(opened?.id!=='page'+j)throw Error('Browser could not confirm the click. No score recorded.')
 reached=opened.querySelector('p').textContent===target.href
 }
 status.textContent=(reached?'Matched target link':picked?'Different link':'No link chosen')+' · '+(picked?.label||picked?.href||'No click')+' · '+(event.tokens??'Unknown')+' tokens'
 results.push({...event,picked,reached})
 if(!i)boxes[1].querySelector('p').textContent='Fresh Agent choosing a link…'
 }
 }
 if(results.length!==2)throw Error('Incomplete comparison.')
 const [a,b]=results
 const improved=!a.reached&&b.reached
 summary.innerHTML='<h4>'+(improved?'Target link chosen only with AX':a.reached&&b.reached?'Both chose the target link':a.reached?'Regression · Keep the original':'Neither chose the target link')+'</h4><p>One trial per version. Confirm the destination is useful and repeat with different customer wording before publishing.</p><details><summary>Inspect proposed HTML</summary><pre>'+esc(snippet)+'</pre><p>Placement · first link in the starting page navigation. Nothing published.</p></details><button class="secondary">Download navigation report</button>'
 summary.querySelector('button').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({test:'Static first click',start,task,target,links,added,snippet,results},null,2)],{type:'application/json'}))
 a.download='AX-navigation.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 }catch(err){summary.textContent=err.message;boxes.forEach(b=>{if(/Waiting|choosing/.test(b.querySelector('p').textContent))b.querySelector('p').textContent='No result'})}
 finally{controls.forEach(x=>x.disabled=false)}
 }
}
