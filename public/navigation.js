// Extract static link choices without executing imported page scripts.
function navigationTest(root,pages,initialTask){
 const find=s=>root.querySelector(s)
 const url=(s,b)=>{try{const u=new URL(s,b);u.hash='';return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
 const start=url(pages[0].url)
 if(!start)return
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,120)
 const graph=pages.map(page=>{
 const here=url(page.url)
 const doc=parse(page.raw)
 const base=url(doc.querySelector('base[href]')?.getAttribute('href')||here,here)||here
 const links=[]
 for(const el of doc.querySelectorAll('a[href]')){
 if(el.closest('[hidden],[aria-hidden="true"],noscript,template'))continue
 const href=url(el.getAttribute('href'),base)
 if(!href||href===here)continue
 const label=clean(el.getAttribute('aria-label')||el.textContent.trim()||el.querySelector('img')?.alt||el.title)
 if(!links.some(x=>x.href===href&&x.label===label))links.push({label,href})
 }
 return {href:here,label:clean(page.name),links}
 })
 const links=graph[0].links
 const targets=pages.slice(1).filter(p=>url(p.url)&&url(p.url)!==start&&new URL(p.url).origin===new URL(start).origin)
 root.innerHTML='<h3>01 · Define the task</h3>'
 if(!targets.length||graph.some(p=>p.links.length>80)){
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
 const match=initialTask&&suggested.find(t=>/sign.?up|register|join/i.test(initialTask)&&rank(t)===0||/pric|cost/i.test(initialTask)&&/pric|plans/i.test(t.href)||/terms|privacy|about|contact/i.test(initialTask)&&initialTask.toLowerCase().includes(new URL(t.href).pathname.slice(1).toLowerCase()))
 root.innerHTML+='<section class="focusAX"><form><label>Customer task<input name="goal" required maxlength="160" placeholder="Where can I find the opening hours?"></label><label>Success means reaching this page<select name="destination" required><option value="">Select the correct page</option>'+suggested.map((t,i)=>'<option value="'+i+'">'+esc(t.href)+'</option>').join('')+'</select></label><p class="fineAX">AX checks links from the scanned HTML, starting at '+esc(start)+'. The Agent can follow up to four links. Live forms, login and JavaScript interactions are outside this test.</p><button class="primary">Run original Agent →</button><small>Up to four calls per run. Google receives the goal and page links. Charges may apply.</small></form></section><div class="routeLog" aria-live="polite"></div><div class="fixPanel"></div>'
 const form=find('form'),{goal,destination}=form.elements,log=find('.routeLog'),fix=find('.fixPanel')
 goal.value=initialTask||''
 if(match)destination.value=String(suggested.indexOf(match))
 let defaultGoal=''
 destination.onchange=()=>{
 const t=suggested[+destination.value]
 if(!goal.value||goal.value===defaultGoal)goal.value=defaultGoal=t?.goal||''
 }
 form.oninput=()=>{log.innerHTML='';fix.innerHTML=''}
 const reasons={reached:'Target page found','dead-end':'No further links',loop:'Agent revisited a page',outside:'Link outside the scan · inconclusive',limit:'Four-click limit reached','no-choice':'Agent found no useful link'}
 async function run(menu,task,target,box){
 const events=[],now=Date.now()
 box.innerHTML='<p>Reading the starting page…</p>'
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'journey',task,target,graph:menu}),signal:AbortSignal.timeout(115000)})
 if(!res.ok)throw Error((await res.json()).error||'Test unavailable.')
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
 let buffer='',clicks=0,here=start
 while(true){
 const {value,done}=await reader.read()
 if(done)throw Error('Stream ended early. No score recorded.')
 const lines=(buffer+value).split('\n');buffer=lines.pop()
 for(const line of lines){
 if(!line)continue
 const e=JSON.parse(line)
 if(e.error)throw Error(e.error)
 events.push({...e,elapsedMs:Date.now()-now})
 if(e.step==='looking'){
 box.lastElementChild.textContent='Choosing from '+e.count+' links on '+e.page
 }else if(e.step==='decision'){
 const picked=menu.find(p=>p.href===here)?.links[e.choice]
 if(e.page!==here||e.choice!==null&&(!picked||picked.href!==e.link?.href))throw Error('Route could not be verified.')
 if(picked){
 here=picked.href
 box.lastElementChild.textContent=++clicks+'  ·  '+(picked.label||'Unlabelled link')+' → '+here
 box.insertAdjacentHTML('beforeend','<p>Checking destination…</p>')
 }
 }else if(e.step==='complete'){
 if((here===target)!==(e.outcome==='reached'))throw Error('Destination mismatch.')
 const tokens=events.filter(x=>x.step==='decision').reduce((n,x)=>n===null||x.tokens==null?null:n+x.tokens,0)
 box.lastElementChild.textContent=reasons[e.outcome]
 box.insertAdjacentHTML('beforeend','<strong>'+clicks+(clicks===1?' click · ':' clicks · ')+(tokens??'Unknown')+' tokens · '+((Date.now()-now)/1000).toFixed(1)+' s</strong>')
 return {model:e.model,outcome:e.outcome,clicks,tokens,events}
 }
 }
 }
 }
 const lock=v=>Array.from(form.elements).forEach(x=>x.disabled=v)
 form.onsubmit=async e=>{
 e.preventDefault()
 const task=goal.value.trim(),t=suggested[+destination.value]
 if(!task||!t)return
 lock(true);fix.innerHTML=''
 log.innerHTML='<h3>02 · Observe the Agent</h3><div class="sourcePair"><div><small>Original</small><div id="routeA"></div></div><div><small>AX preview</small><div id="routeB">Waiting for your change</div></div></div>'
 let before
 try{before=await run(graph,task,t.href,find('#routeA'))}
 catch(err){find('#routeA').textContent=err.message;return}finally{lock(false)}
 const direct=links.find(x=>x.href===t.href)
 const good=before.outcome==='reached'
 const diagnosis=good?(before.clicks===1?'The Agent already found the page in one click. Keep the current route unless a different task reveals friction.':'The Agent reached the page in '+before.clicks+' clicks. Test a shortcut.'):before.outcome==='outside'?'This route left the scanned pages. AX cannot tell if the original path worked.':direct?'The Agent missed a direct link. Test a clearer label.':'No direct link to the selected page appeared in the starting HTML. Test a shortcut.'
 fix.innerHTML='<h3>03 · Diagnose friction</h3><p>'+diagnosis+'</p><section class="focusAX"><h3>04 · Optimise the route</h3><p>'+ (direct?'Rename “'+esc(direct.label||direct.href)+'” in the preview. The destination stays the same.':'Add a link to the start of the preview menu. Keep all existing links.')+'</p><label>Proposed link text<input maxlength="120" id="changeLink"></label><pre style="white-space:pre-wrap;overflow-wrap:anywhere"></pre><button class="primary" id="retryRoute">Apply to preview &amp; retest →</button><small>One fresh run with the same goal and click limit. Your site stays unchanged.</small></section><section id="verdict"></section>'
 const field=find('#changeLink'),button=find('#retryRoute'),verdict=find('#verdict')
 field.value=t.label===direct?.label?'':t.label
 field.placeholder='Enter a more descriptive label'
 function edit(){
 button.disabled=!field.value.trim()||links.some(l=>l.href===t.href&&l.label===field.value.trim())
 find('.fixPanel pre').textContent='<a href="'+esc(t.href)+'">'+esc(field.value.trim())+'</a>'
 verdict.innerHTML=''
 find('#routeB').textContent='Waiting for your change'
 }
 field.oninput=edit;edit()
 button.onclick=async()=>{
 const replacement={href:t.href,label:field.value.trim()}
 const updated=[{...graph[0],links:direct?links.map(l=>l===direct?replacement:l):[replacement,...links]},...graph.slice(1)]
 field.disabled=button.disabled=true;lock(true);verdict.innerHTML=''
 log.scrollIntoView({block:'start'})
 try{
 const after=await run(updated,task,t.href,find('#routeB'))
 const passed=after.outcome==='reached'
 const result=before.model!==after.model||[before,after].some(r=>r.outcome==='outside')?'Inconclusive comparison':!passed?good?'Regression · keep the original':'Neither run reached the target':!good?'Only the preview reached the target':after.clicks<before.clicks?'Shorter route in the preview':after.clicks>before.clicks?'Longer route · keep the original':'Same result · no improvement shown'
 verdict.innerHTML='<h3>05 · '+result+'</h3><p>One trial per version. Success means choosing a route to the expected URL. Repeat with other task wording before making a live change.</p><button class="secondary">Download task report</button>'
 verdict.querySelector('button').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({task,start,target:t.href,graph,before,change:{original:direct,replacement},after,result},null,2)],{type:'application/json'}))
 a.download='AX-task-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 }catch(err){find('#routeB').textContent=err.message}
 finally{field.disabled=button.disabled=false;lock(false)}
 }
 }
}
