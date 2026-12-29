function guidedWebsite(pages,demo){
 const intro=$('#back').parentElement.querySelector('p.muted')
 intro.textContent=(demo?'Example · ':'')+pages.length+' public pages · Your live website is unchanged'
 const main=document.createElement('div'),advanced=document.createElement('details')
 main.className='guided'
 advanced.className='advancedAX'
 advanced.innerHTML='<summary>Advanced · HTML and page previews</summary><div id="advancedTools"></div>'
 while(intro.nextSibling)advanced.lastElementChild.append(intro.nextSibling)
 intro.after(main,advanced)
 const pagesData=pages.map(p=>{let size=0;return {url:p.url,items:axSnapshot(p,'raw').items.slice(0,65).filter(x=>(size+=JSON.stringify(x).length)<8000)}})
 const topics=['Purpose','Offer','Pricing','Getting started','Using the service']
 const advice=['Describe what you do and who you help.','Describe a specific product or service and its benefits.','Publish a price, billing period or the conditions of a free offer.','Add a clearly labelled way to register, book or enquire.','Show the steps for completing this task.']
 const names=['Analyse','Recommend','Implement','Validate']
 const tags=['identity','offerings','pricing','registration','actions']
 const titles=['Explain what you do','Highlight your offer','Clarify pricing','Show how to get started','Describe a customer task']
 const benefits=['Visibility','Relevance','Accuracy','Conversion readiness','Usability']
 const original=pagesData.flatMap((p,n)=>p.items.slice(0,65).map((x,i)=>({id:n+'-'+i,text:x.s.slice(0,320),source:p.url,type:x.type})))
 const groups=[['identity','overview'],['offerings','other'],['pricing'],['registration'],['actions']]
 const count=r=>r.answers.filter(Boolean).length
 const q=s=>main.querySelector(s)
 let base,choices=[],records=[],report,stage=0,furthest=0,running=false,history=[],previous=''
 const robot='<svg viewBox="0 0 48 48" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M24 7v7M5 24v8m38-8v8"/><circle cx="24" cy="6" r="2"/><rect x="9" y="14" width="30" height="26" rx="9"/><g fill="currentColor" stroke="none"><rect x="16" y="23" width="5" height="9" rx="2.5"/><rect x="27" y="23" width="5" height="9" rx="2.5"/></g></svg>'
 const steps=()=>'<nav class="flowNav" aria-label="Website optimisation">'+names.map((n,i)=>'<button data-step="'+i+'" '+(running||i>furthest?'disabled ':'')+(stage===i?'aria-current="step"':'')+'><span>'+(i<stage?'✓':'0'+(i+1))+'</span>'+n+'</button>').join('')+'</nav>'
 function connect(){
 main.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>go(+b.dataset.step))
 }
 function go(i){
 if(running)return
 stage=i;furthest=Math.max(furthest,i)
 ;[analyse,recommend,implement,validate][i]()
 main.scrollIntoView({block:'start'})
 }
 function draw(html){
 main.innerHTML=steps()+html
 connect()
 }
 function sources(rows,title){
 return '<details class="inputAX"><summary>'+title+' · '+rows.length+'</summary><div>'+rows.map(r=>'<article><small>'+esc(r.type)+' · '+esc(r.source)+'</small><p>'+esc(r.text)+'</p></article>').join('')+'</div></details>'
 }
 const answer=a=>a?'<p>'+esc(a.answer)+'</p><blockquote>'+esc(a.evidence.text)+'</blockquote><small>'+esc(a.evidence.source)+'</small>':'<p>No answer with a usable citation.</p>'
 function evidence(after){
 return base.tasks.map((task,i)=>{
 const a=base.before.answers[i],b=after?.answers[i]
 const label=after?b?a?'Both cited':'Gained':a?'Lost':'Still missing':a?'Cited':'Missing'
 return '<details class="questionAX"><summary><span>'+esc(task)+'</span><b class="'+((after?b:a)?'ok':'gap')+'">'+label+'</b></summary><div class="benchGrid"><div><strong>Original</strong>'+answer(a)+'</div>'+(after?'<div><strong>Preview</strong>'+answer(b)+'</div>':'')+'</div></details>'
 }).join('')
 }
 const fmt=n=>Number.isFinite(n)?n.toLocaleString('en-GB'):'Unavailable'
 const seconds=n=>(n/1000).toFixed(2)+' s'
 const tip='<p class="fineAX">A citation means the Agent pointed to a supplied passage. Open each question to check the answer against its source.</p>'
 function activity(title,description,rows,tasks,start){
 draw('<section class="focusAX axWorking"><div class="agentTop">'+robot+'<strong>Agent working</strong><span class="elapsedAX"></span></div><h2 role="status">'+title+'</h2><p>'+description+'</p><div class="axSignal"></div>'+tasks.map(t=>'<div class="checkingAX">'+esc(t)+'</div>').join('')+'<small>Elapsed time · Waiting for the Agent to return this batch</small></section>'+sources(rows,'Inspect the supplied records'))
 const tick=()=>{if(q('.elapsedAX'))q('.elapsedAX').textContent=seconds(Date.now()-start)}
 tick()
 }
 async function run(isAfter){
 if(running)return
 running=true
 const start=Date.now()
 const tick=setInterval(()=>{if(q('.elapsedAX'))q('.elapsedAX').textContent=seconds(Date.now()-start)},200)
 try{
 const body=isAfter?{revised:records,tasks:base.tasks}:{mode:'baseline',live:true,pages:pagesData}
 activity(isAfter?'Retesting the preview':'Connecting to the Agent',isAfter?'Same five questions. Only the approved index is supplied. Previous answers are withheld.':'Preparing '+original.length+' excerpts from '+pages.length+' pages.',isAfter?records:original,isAfter?base.tasks:[],start)
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!res.ok)throw Error((await res.json()).error)
 if(isAfter){
 const result=await res.json()
 if(result.model!==base.model||JSON.stringify(base.tasks)!==JSON.stringify(result.tasks)||!result.after)throw Error('The Agent configuration changed. Start a fresh analysis.')
 const {suggested,selections,...initial}=base
 report={...initial,after:result.after,records,initialSize:records.length,completedAt:new Date().toISOString(),decisions:choices.map((c,i)=>({topic:topics[i],decision:c.decision,edits:c.rows.filter(r=>r.text!==r.original&&r.text.trim()).map(r=>({from:r.original,to:r.text}))})),priorTests:history.slice()}
 history.push({at:report.completedAt,records,after:report.after})
 if(!main.isConnected)return
 running=false;go(3);return
 }
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
 let buf=''
 while(true){
 const {done,value}=await reader.read()
 if(done)throw Error('Connection ended before the Agent finished.')
 const lines=(buf+value).split('\n');buf=lines.pop()
 for(const line of lines){
 if(!line.trim())continue
 const e=JSON.parse(line)
 if(e.error)throw Error(e.error)
 if(e.step==='planning'){
 const seen=new Set()
 const unique=original.filter(r=>{const k=r.text.toLowerCase().replace(/\s+/g,' ').trim();if(!k||seen.has(k))return false;seen.add(k);return true})
 activity('Preparing five questions','The Agent is reading '+unique.length+' distinct passages and selecting material for review.',unique,[],start)
 }
 if(e.step==='original')activity('Testing the original website','Questions prepared. The Agent is looking for supporting passages in the original page text.',original,e.tasks,start)
 if(e.step==='complete'){
 if(!main.isConnected)return
 base=e
 choices=groups.map((tags,i)=>({decision:'pending',rows:e.suggested.filter(r=>tags.includes(r.topic)).map(r=>({...r,original:r.text}))}))
 running=false;go(0);return
 }
 }
 }
 }catch(e){
 running=false;draw('<section class="focusAX"><h2>Test paused</h2><p role="alert">'+esc(e.message)+'</p><button id="retryAX" class="primary">Try again</button></section>');q('#retryAX').onclick=()=>run(isAfter)
 }finally{clearInterval(tick);running=false}
 }
 function analyse(){
 const missed=topics.filter((_,i)=>!base.before.answers[i])
 draw('<section class="focusAX"><div class="agentTop">'+robot+'<strong>Agent analysis complete</strong><span>'+seconds(base.before.ms+base.preparationMs)+'</span></div><h2>'+count(base.before)+' of 5 answers included a citation</h2><p>'+(missed.length?'Missing evidence for '+esc(missed.join(', '))+'.':'All five questions have a cited passage to review.')+' The Agent used '+base.sourceCount+' excerpts from the original site.</p><button class="primary" id="nextGuide">Review recommendations →</button></section><h3>What the Agent found</h3>'+evidence()+tip+sources(original,'Original excerpts'))
 q('#nextGuide').onclick=()=>go(1)
 }
 function invalidate(){
 report=null;records=[];furthest=1
 const tool=advanced.lastElementChild
 tool.querySelector('#bench')?.remove();tool.querySelector('.owner')?.remove()
 advanced.firstElementChild.textContent='Advanced · HTML and page previews'
 }
 const approved=()=>choices.filter(c=>c.decision==='accepted')
 function recommend(){
 const order=topics.map((_,i)=>i).sort((a,b)=>Number(!!base.before.answers[a])-Number(!!base.before.answers[b]))
 draw('<h2>Choose what to improve</h2><p class="fineAX">Each accepted change adds information to the Agent index. Edit the source text or add a confirmed fact. Rejected and undecided items stay out.</p><div id="recommendList">'+order.map(i=>{
 const c=choices[i],missing=!base.before.answers[i],rows=c.rows.filter(r=>r.text.trim()),edited=c.rows.some(r=>r.text!==r.original)
 return '<article class="recAX" data-state="'+c.decision+'"><small>'+benefits[i]+' · '+(missing?'High priority · Owner review needed':'Normal priority · Low effort')+'</small><h3>'+titles[i]+'</h3><p>'+esc(base.tasks[i])+'</p><p>'+(missing?'The Agent found no usable citation. '+advice[i]:'Keep the evidence behind this answer easy to retrieve.')+'</p>'+ (rows.length?sources(rows,(edited?'Edited':'Suggested')+' passages'):'<p class="gap">Add a verified fact to include this topic.</p>')+'<div class="row"><button class="secondary" data-choose="'+i+'" aria-pressed="'+(c.decision==='accepted')+'" '+(!rows.length?'disabled':'')+'>'+(c.decision==='accepted'?'✓ Accepted':'Accept')+'</button><button class="secondary" data-edit-guide="'+i+'">'+(rows.length?'Edit':'Add fact')+'</button><button class="mutelink" data-reject="'+i+'">'+(c.decision==='rejected'?'Rejected':'Reject')+'</button></div></article>'
 }).join('')+'</div><div class="barAX"><strong>'+approved().length+' of 5 accepted</strong><button class="mutelink" id="approveAll">Accept remaining passages</button><button class="primary" id="buildGuide" '+(!approved().length?'disabled':'')+'>Implement selected →</button></div>')
 function decide(i,d){invalidate();choices[i].decision=d;recommend()}
 main.querySelectorAll('[data-choose]').forEach(b=>b.onclick=()=>decide(+b.dataset.choose,'accepted'))
 main.querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>decide(+b.dataset.reject,'rejected'))
 main.querySelectorAll('[data-edit-guide]').forEach(b=>b.onclick=()=>edit(+b.dataset.editGuide))
 q('#approveAll').onclick=()=>{invalidate();for(const c of choices)if(c.decision==='pending'&&c.rows.some(r=>r.text.trim()))c.decision='accepted';recommend()}
 q('#buildGuide').onclick=()=>{
 records=choices.flatMap((c,i)=>c.decision!=='accepted'?[]:c.rows.filter(r=>r.text.trim()).map(({original,...r})=>r.text===original?r:{...r,type:'Owner statement',source:'Owner statement · '+pages[0].url}))
 go(2)
 }
 }
 function edit(i){
 const c=choices[i]
 const rows=[...c.rows,{text:'',original:'',type:'Owner statement',topic:tags[i],source:pages[0].url,id:'owner-'+crypto.randomUUID()}]
 show('<h2>'+titles[i]+'</h2><p>Clear a passage to exclude it. Changes are labelled as owner statements. Only add facts you can publish.</p><form id="editGuide">'+rows.map((r,j)=>'<label>'+(j===rows.length-1?'Add a fact':esc(r.source))+'<textarea rows="3" maxlength="600">'+esc(r.text)+'</textarea></label>').join('')+'<p role="alert"></p><button class="primary">Save &amp; accept</button></form>')
 $('#editGuide').onsubmit=e=>{
 e.preventDefault()
 const updated=[...e.target.querySelectorAll('textarea')].map((t,j)=>({...rows[j],text:t.value.trim()})).filter(r=>r.original||r.text)
 if(!updated.some(r=>r.text))return e.target.querySelector('p').textContent='Add a fact or close and reject this recommendation.'
 if(updated.length>11)return e.target.querySelector('p').textContent='Combine the new facts into fewer entries.'
 invalidate();c.rows=updated;c.decision='accepted';$('#modal').close();recommend()
 }
 }
 function download(value,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 function implement(){
 const edits=records.filter(r=>r.type==='Owner statement').length
 draw('<section class="focusAX"><div class="agentTop">'+robot+'<strong>Preview ready</strong></div><h2>'+records.length+' records in your Agent index</h2><p>AX applied '+approved().length+' recommendations to a separate file. It contains '+(records.length-edits)+' copied passages and '+edits+' owner statements. Your website is unchanged.</p><div class="row"><button class="primary" id="verifyGuide">Validate with a fresh Agent →</button><button class="secondary" id="previewFile">Download preview</button></div><small>One Agent call sends the preview and the original questions to Google. Charges may apply.</small></section><h3>What changed</h3>'+choices.map((c,i)=>'<div class="diffAX"><span>'+topics[i]+'</span><strong>'+(c.decision==='accepted'?c.rows.filter(r=>r.text).length+' included':c.decision==='rejected'?'Rejected':'Skipped')+'</strong></div>').join('')+sources(records,'Inspect exactly what the Agent will read'))
 q('#previewFile').onclick=()=>download({records},'agent-index.json')
 q('#verifyGuide').onclick=()=>run(true)
 }
 function validate(){
 const a=report.before,b=report.after,lost=a.answers.filter((r,i)=>r&&!b.answers[i]).length,gained=b.answers.filter((r,i)=>r&&!a.answers[i]).length
 const delta=a.tokens>0&&Number.isFinite(b.tokens)?Math.round((1-b.tokens/a.tokens)*1000)/10:null
 const metric=(name,r)=>'<div>'+name+'<strong>'+count(r)+' / 5</strong>'+fmt(r.tokens)+' tokens · '+seconds(r.ms)+'</div>'
 draw('<section class="focusAX"><div class="agentTop">'+robot+'<strong>Agent comparison complete</strong></div><h2>'+(lost||gained?gained+' gained · '+lost+' lost':'Same questions answered')+'</h2><p>Both runs used the same model and questions. The second Agent only saw your preview.</p><div class="scoreAX">'+metric('Original',a)+metric('Preview',b)+'</div>'+
 (delta!==null?'<p>'+(delta===0?'Similar token usage':Math.abs(delta)+'% '+(delta>0?'fewer':'more')+' tokens for the answering step')+'. Preparation used '+fmt(base.preparationTokens)+' additional tokens.</p>':'')+
 '<div class="row"><button class="primary" id="installGuide">Installation guide</button><button class="secondary" id="proofAX">Download comparison</button><button class="mutelink" id="refine">Refine choices</button></div><small>Nothing has been published. The download includes the model, approved changes and test evidence.</small></section><h3>Compare the answers</h3>'+evidence(b)+tip+sources(records,'Validated index'))
 q('#proofAX').onclick=()=>download(report,'AX-comparison.json')
 q('#refine').onclick=()=>go(1)
 const release=document.createElement('div')
 release.innerHTML='<div class="release"><button class="getIndex"></button><button class="steps"></button><span class="state"></span></div>'
 connectIndex(report,pages,release)
 q('#installGuide').onclick=()=>release.querySelector('.steps').click()
 advanced.firstElementChild.textContent='Advanced · Additional tests, index editor and HTML'
 if(previous!==report.completedAt){
 previous=report.completedAt
 const tools=advanced.lastElementChild
 tools.querySelector('#bench')?.remove();tools.querySelector('.owner')?.remove()
 mountTests(pages,demo,JSON.parse(JSON.stringify(report)))
 }
 }
 if(!demo)run(false)
 else{draw('<section class="focusAX"><h2>Try the nursery example</h2><p>Two Agent calls use these sample pages. Charges may apply.</p><button class="primary" id="sampleGo">Start analysis</button></section>');q('#sampleGo').onclick=()=>run(false)}
}
