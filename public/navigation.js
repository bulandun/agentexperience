// Extract static link choices without executing imported page scripts.
function navigationTest(root,pages,checks,lens){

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
 const excerpts=pages.map(p=>{
 const d=parse(p.raw)
 d.querySelectorAll('script,style,noscript,nav,footer,template,[hidden],[aria-hidden="true"]').forEach(el=>el.remove())
 const content=d.querySelector('main,[role=main]')||d.body
 content.querySelectorAll("h1,h2,h3,h4,p,div,li,button,a,br,section").forEach(el=>el.after(" "))
 return (content.innerText||content.textContent).replace(/\s+/g,' ').trim().slice(0,2400)
 })
 const summaries=excerpts.map(x=>x.slice(0,600))
 root.innerHTML='<h2>Agent routes</h2>'
 if(!targets.length||graph.some(p=>p.links.length>80)){
 root.innerHTML+='<p>'+(!targets.length?'This test needs a second scanned page on the same site.':'This page exceeds the 80-link test limit. No links were silently removed.')+'</p>'
 Promise.all([lens.action,lens.visual,lens.browser]).then(()=>lens.finish())
 const box=document.querySelector('#reading')
 fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'reading',excerpts:[excerpts[0]]})}).then(res=>res.json()).then(data=>showUnderstanding(box,data,graph)).catch(()=>showUnderstanding(box,null,graph))
 return
 }
 automaticStudy(root,graph,summaries,checks,excerpts,document.querySelector('#reading'),lens)
}
function showUnderstanding(box,data,graph){
 if(!data?.items?.length){box.textContent='Content check unavailable. No conclusions drawn.';return}
 box.innerHTML='<h2>What the Agent understood</h2>'+data.items.map(x=>{
 const title=x.suggestion?'Review':'Source found'
 return '<details><summary class="compactRow"><span>'+esc(x.question)+'</span><span class="'+(x.suggestion?'attention':'')+'">'+title+'</span><b>+</b></summary><p><strong>Agent answer</strong> · '+esc(x.answer||'No answer with a matching quote in the sampled text.')+'</p>'+(x.suggestion?'<p><strong>Suggested change</strong> · '+esc(x.suggestion)+'</p>':'')+(x.quote?'<p>“'+esc(x.quote)+'”</p>':'')+'<small>'+esc(graph[x.page].href)+'</small></details>'
 }).join('')+'<small>Based on text samples. Check the Agent’s interpretation against each quote.</small>'
}
function automaticStudy(panel,graph,summaries,checks,excerpts,readingBox,lens){
 const q=s=>panel.querySelector(s)
 const reasons={reached:'Selected the expected URL',loop:'Returned to a previous page','dead-end':'No links to follow','no-choice':'No useful link selected',outside:'Outside the scan · inconclusive',limit:'Stopped after four links',unavailable:'Agent unavailable · no score'}
 const inconclusive=r=>['outside','unavailable'].includes(r.outcome)
 const reached=r=>r.outcome==='reached'
 const count=rs=>rs.filter(reached).length
 panel.innerHTML='<section class="routeBlock"><h2 role="status" id="studyStatus">Finding tasks…</h2><div id="studyTasks"></div><div id="proposals"></div><div id="studyFinal" aria-live="polite"></div></section>'
 const status=q('#studyStatus'),tasks=q('#studyTasks'),proposals=q('#proposals'),final=q('#studyFinal')
 let tests,baseline,planningTokens,reading,interaction,visual,browser
 const card=(i,side)=>q('#'+side+i)
 async function run(menu,side){
 const isFirst=side==='original',rows=[]
 status.textContent=isFirst?'Finding likely customer tasks…':'Fresh Agents are testing the same tasks…'
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(160000),body:JSON.stringify({mode:'study',graph:menu,...(isFirst?{summaries,excerpts}:{tests})})})
 if(!res.ok)throw Error((await res.json()).error||'Could not run the study.')
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
 let buffer=''
 while(true){
 const chunk=await reader.read()
 if(chunk.done)throw Error('The connection ended before all results arrived.')
 buffer+=chunk.value
 const lines=buffer.split('\n');buffer=lines.pop()
 for(const line of lines){
 if(!line.trim())continue
 const e=JSON.parse(line)
 if(e.error)throw Error(e.error)
 if(e.step==='planning')continue
 if(e.step==='reading'){reading=e;showUnderstanding(readingBox,e,graph);continue}
 if(e.step==='plan'){
 if(isFirst){
 tests=e.tests;planningTokens=e.planningTokens
 tasks.innerHTML=tests.map((t,i)=>'<details class="routeDetail"><summary class="compactRow"><span>'+esc(t.task)+'</span><span id="result'+i+'">Starting…</span><b>+</b></summary><small>Expected page · '+esc(t.target)+'</small><div id="original'+i+'"></div><div id="preview'+i+'"></div></details>').join('')
 }
 tests.forEach((_,i)=>{rows.push({clicks:0,events:[]});card(i,side).innerHTML='<div><strong>'+(isFirst?'Original':'Preview')+'</strong></div><p>Starting…</p>'})
 status.textContent=isFirst?'Testing original routes…':'Testing preview routes…'
 continue
 }
 if(e.step==='complete'){
 if(!tests||rows.length!==tests.length||rows.some(r=>!r.outcome))throw Error('Incomplete results.')
 return {model:e.model,rows}
 }
 const row=rows[e.i],box=card(e.i,side)
 const badge=q('#result'+e.i)
 row.events.push(e)
 lens.route(e,side,tests[e.i].task)
 if(e.step==='looking')badge.textContent='Reading '+new URL(e.page).pathname
 if(e.step==='looking')box.lastElementChild.textContent='Choosing from '+e.count+' links on '+e.page
 if(e.step==='decision'&&e.input){
 const details=document.createElement('details')
 details.className='axProof'
 details.innerHTML='<summary>See the '+e.input.menu.length+' link choices sent to the Agent</summary><p>'+esc(e.input.goal)+'</p><small>'+esc(e.input.page)+'</small>'+e.input.menu.map(l=>'<div>'+(l.id===e.choice?'<strong>Selected · </strong>':'')+esc(l.label||'Unlabelled')+'<small>'+esc(l.href)+'</small></div>').join('')+(e.choice===null?'<p>No selection</p>':'')
 box.firstElementChild.append(details)
 }
 if(e.step==='decision'&&e.link){
 const step=document.createElement('p')
 step.textContent=++row.clicks+' · '+(e.link.label||'Unlabelled link')+' → '+e.link.href
 box.firstElementChild.append(step);badge.textContent='→ '+(e.link.label||new URL(e.link.href).pathname)
 }
 if(e.step==='result'){
 row.outcome=e.outcome
 const short=r=>reached(r)?r.clicks+(r.clicks===1?' step':' steps'):inconclusive(r)?'Unclear':'No match'
 badge.textContent=(isFirst?'':short(baseline.rows[e.i])+' → ')+short(row)
 badge.style.color=reached(row)?'#87e5ce':'#ffc18d'
 box.lastElementChild.textContent=reasons[e.outcome]+' · '+row.clicks+(row.clicks===1?' step':' steps')
 box.lastElementChild.style.color=reached(row)?'#87e5ce':'#ffc18d'
 }
 }
 }
 }
 function download(data){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.download='AX-study.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 function summary(rows){
 const unknown=rows.filter(inconclusive).length
 return count(rows)+' of '+rows.length+' expected URLs selected'+(unknown?' · '+unknown+' inconclusive':'')
 }
 function review(){
 const rows=baseline.rows,links=graph[0].links
 if(!rows.length){status.textContent='No clear customer task found. Try a more specific starting page.';return}
 status.textContent=summary(rows)
 const changes=tests.map((t,i)=>{
 const prior=links.find(l=>l.href===t.target)
 if(rows[i].outcome==='unavailable'||links.some(l=>l.href===t.target&&l.label===t.label))return null
 return {i,prior,link:{label:t.label,href:t.target},optional:inconclusive(rows[i])||reached(rows[i])&&rows[i].clicks===1}
 }).filter(Boolean)
 const fixes=changes.filter(c=>!c.optional)
 const data={scope:'Scanned HTML navigation, content and sampled images',browser,visual,reading,design:checks,interaction,graph,tests,planningTokens,baseline}
 const simple=rows.every(r=>reached(r)&&r.clicks===1)
 const advice=simple?'Keep the current links. Every expected URL was selected in one step.':fixes.length?'Test the suggested changes in a private preview.':'Open a task to review the route. No link changes suggested.'
 proposals.innerHTML='<small>Agents choose links from scanned HTML. A URL match does not verify a page load or completed task.</small><p>'+advice+'</p>'+fixes.map(c=>'<label class="suggestion"><input type="checkbox" data-change="'+c.i+'" checked><span>'+(c.prior?'Rename “'+esc(c.prior.label||c.prior.href)+'”':'Add a direct link')+' → <strong>'+esc(c.link.label)+'</strong><small>'+esc(c.link.href)+'</small></span></label>').join('')+(fixes.length?'<button class="primary" id="approveStudy">Apply &amp; retest →</button><small>Preview only · Up to '+tests.length*4+' Agent calls. Charges may apply.</small>':'')+'<button class="mutelink" id="baselineDownload">Download report</button>'
 q('#baselineDownload').onclick=()=>download(data)
 if(!fixes.length)return
 const button=q('#approveStudy'),boxes=[...proposals.querySelectorAll('[data-change]')]
 const selected=()=>fixes.filter(c=>q('[data-change="'+c.i+'"]').checked)
 boxes.forEach(b=>b.onchange=()=>{button.disabled=!selected().length})
 button.onclick=async()=>{
 const approved=selected()
 const revised=links.map(l=>approved.find(c=>c.prior===l)?.link||l)
 revised.unshift(...approved.filter(c=>!c.prior).map(c=>c.link))
 const menu=[{...graph[0],links:revised},...graph.slice(1)]
 button.disabled=true;boxes.forEach(b=>b.disabled=true)
 final.innerHTML='';$('#lens').classList.remove('finished');$('#lens').scrollIntoView({block:'start'})
 try{
 lens.begin(approved);const after=await run(menu,'preview')
 const lost=rows.some((r,i)=>reached(r)&&!reached(after.rows[i]))
 const incomplete=rows.concat(after.rows).some(inconclusive)||baseline.model!==after.model
 const longer=rows.some((r,i)=>reached(r)&&after.rows[i].clicks>r.clicks)
 const gain=count(after.rows)>count(rows)
 const shorter=rows.some((r,i)=>reached(r)&&after.rows[i].clicks<r.clicks)
 const verdict=incomplete?'Inconclusive · review the routes':lost?'Previously successful route lost · keep original':longer?'Longer route detected · review before use':gain?'More targets reached in this trial':shorter?'Shorter route in this trial':'No improvement shown'
 status.textContent='Original '+count(rows)+'/'+rows.length+' → Preview '+count(after.rows)+'/'+rows.length+' · '+verdict
 const html=approved.map(c=>'<a href="'+esc(c.link.href)+'">'+esc(c.link.label)+'</a>').join('\n')
 proposals.innerHTML=''
 final.innerHTML='<section>'+approved.map(c=>'<p>'+esc(c.prior?.label||'New shortcut')+' → <strong>'+esc(c.link.label)+'</strong> · '+esc(q('#result'+c.i).textContent)+'</p>').join('')+'<details><summary>Inspect preview links</summary><pre style="white-space:pre-wrap">'+esc(html)+'</pre></details><button class="secondary">Download comparison</button></section>'
 final.querySelector('button').onclick=()=>download({...data,approved,after,verdict,html})
 repeatTest(final,data,tests,[links,revised])
 }catch(err){status.textContent='Retest incomplete · '+err.message;rows.forEach((r,i)=>{card(i,'preview').innerHTML='';q('#result'+i).textContent=reasons[r.outcome]})}
 finally{lens.finish();button.disabled=false;boxes.forEach(b=>b.disabled=false)}
 }
 }
 async function start(){
 reading=null;readingBox.textContent='Checking your content…';tasks.innerHTML='';final.innerHTML='';proposals.innerHTML=''
 try{[baseline,interaction,visual,browser]=await Promise.all([run(graph,'original'),lens.action,lens.visual,lens.browser]);review()}
 catch(err){if(!reading)showUnderstanding(readingBox,null,graph);status.textContent=err.message;final.innerHTML='<button class="secondary">Retry study</button>';final.firstChild.onclick=start}finally{lens.finish()}
 }
 start()
}
