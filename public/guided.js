function guidedWebsite(pages,demo,task){
 const intro=$('#back').parentElement.querySelector('p.muted')
 intro.textContent=(demo?'Example · ':'')+pages.length+' public pages · Your live website is unchanged'
 const main=document.createElement('div'),advanced=document.createElement('details')
 main.className='guided'
 advanced.className='advancedAX'
 advanced.innerHTML='<summary>Advanced · HTML and page previews</summary><div id="advancedTools"></div>'
 while(intro.nextSibling)advanced.lastElementChild.append(intro.nextSibling)
 intro.after(main,advanced)
 const navTest=document.createElement('section')
 navTest.className='guided workAX'
 const optional=document.createElement('details')
 optional.className='advancedAX'
 optional.innerHTML='<summary>Optional · Test content and citations</summary>'
 main.before(navTest,optional);optional.append(main)
 navigationTest(navTest,pages,task,demo)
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
 return '<details class="inputAX"><summary>'+title+' · '+rows.length+'</summary><div>'+rows.map(r=>'<article><small>'+esc(r.topic?provenance(r)+' · '+r.topic:r.type)+' · '+esc(r.source)+'</small><p>'+esc(r.text)+'</p></article>').join('')+'</div></details>'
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
 let events=[],began=0
 function log(label,detail='',id=''){
 const event={ms:Date.now()-began,label,detail,id}
 events.push(event)
 const list=q('.eventList')
 if(list)list.insertAdjacentHTML('afterbegin',eventRow(event))
 }
 function eventRow(event){
 return '<div><time>'+seconds(event.ms)+'</time><div><b>'+esc(event.label)+'</b><p>'+esc(event.detail)+'</p></div></div>'
 }
 function trail(list=events){
 return '<details class="inputAX"><summary>Activity log · '+list.length+' events</summary><div class="eventList">'+list.map(eventRow).join('')+'</div></details>'
 }
 function provenance(r){
 if(r.type==='Owner statement'||(r.original!==undefined&&r.original!==r.text))return 'Owner statement'
 if(r.type==='AX draft')return 'AX draft'
 return base?.origins?.[r.id]||'Website excerpt'
 }
 function processMap(){
 const selected=base.suggested.filter(r=>base.origins[r.id]==='Agent selection').length
 return '<div class="processAX">'+[[base.sourceCount,'page excerpts'],[base.uniqueCount,'distinct passages'],[base.suggested.length,'proposed records'],...(records.length?[[records.length,'in the preview']]:[])].map(([n,t])=>'<div><strong>'+n+'</strong><span>'+t+'</span></div>').join('')+'</div><p class="fineAX">AX removed '+(base.sourceCount-base.uniqueCount)+' repeated excerpts before selection. The Agent picked '+selected+' passages. AX added '+(base.suggested.length-selected)+' more using content rules or citations from the original test.</p>'
 }
 function transformation(){
 const rows=[...records].sort((a,b)=>Number(b.type==='Owner statement')-Number(a.type==='Owner statement')||b.text.length-a.text.length).map(r=>{
 const prior=original.find(x=>x.id===r.id)
 const topic=topics[groups.findIndex(g=>g.includes(r.topic))]||r.topic
 return '<article class="sourcePair"><div><small>Original · '+esc(prior?.type||'New fact')+'</small><p>'+esc(prior?.text||'No original passage')+'</p><small>'+esc(prior?.source||'Supplied by the owner')+'</small></div><div><small>'+esc(provenance(r))+' → '+esc(topic)+'</small><p>'+esc(r.text)+'</p><small>'+esc(r.id)+' · '+esc(r.topic)+' · '+(prior?.text===r.text?'Wording preserved':r.type==='AX draft'?'Rewritten by AX':'Owner text')+'</small></div></article>'
 })
 const used=new Set(records.map(r=>r.id))
 const excluded=original.filter(r=>!used.has(r.id))
 return '<section class="workAX"><h3>How AX built the preview</h3>'+processMap()+'<p>AX grouped approved text by topic and attached an ID and source to each record. The test Agent receives this smaller file instead of all the original excerpts. The pages themselves stay unchanged.</p><h4>Page text → Agent record</h4>'+rows[0]+(rows.length>1?'<details class="inputAX"><summary>Compare the other '+(rows.length-1)+' records</summary><div>'+rows.slice(1).join('')+'</div></details>':'')+sources(excluded,'Excerpts left out of the index')+'</section>'
 }
 function activity(title,description,rows,tasks,start){
 draw('<section class="focusAX axWorking"><div class="agentTop">'+robot+'<strong>Agent working</strong><span class="elapsedAX">'+seconds(Date.now()-start)+'</span></div><h2>'+title+'</h2><p>'+description+'</p><div class="axSignal"></div><div id="streamAX" role="status">Waiting for the first result…</div><div id="liveQuestions">'+tasks.map((t,i)=>'<div class="liveItem" data-result="'+i+'"><b>'+esc(t)+'</b><span>Waiting</span></div>').join('')+'</div><div class="eventList">'+events.slice().reverse().map(eventRow).join('')+'</div></section>'+sources(rows,'Inspect the supplied records'))
 }
 function liveItem(e){
 if(e.step==='question'){
 log('Question '+(e.i+1)+' prepared',e.question)
 q('#streamAX').textContent=(e.i+1)+' of 5 questions prepared'
 }
 if(e.step==='selection'){
 const r=original.find(x=>x.id===e.id)
 if(!r)return
 log((e.draft?'AX draft':'Candidate')+' · '+e.topic+' · '+r.id,e.draft||r.text,e.id)
 q('#streamAX').textContent='Selecting passages · '+events.filter(x=>x.id).length+' candidates returned'
 }
 if(e.step==='answer'){
 const row=q('[data-result="'+e.i+'"]')
 if(!row)return
 const a=e.answer
 row.classList.add('returned')
 row.querySelector('span').textContent=a?'Cited':'No citation'
 row.insertAdjacentHTML('beforeend','<p>'+esc(a?.answer||'No answer with a usable citation.')+'</p>')
 log('Question '+(e.i+1)+' · '+(a?'source '+a.evidence.id:'no usable citation'),a?.evidence.text||'',a?.evidence.id)
 q('#streamAX').textContent=main.querySelectorAll('.returned').length+' of 5 responses received · provisional'
 }
 }
 async function run(isAfter){
 if(running)return
 running=true
 const start=Date.now()
 began=start;events=[]
 events.push({ms:0,label:isAfter?'Preview test requested':'Website scan completed',detail:isAfter?records.length+' approved records · original answers withheld':pages.length+' pages · '+original.length+' excerpts'})
 const tick=setInterval(()=>{if(q('.elapsedAX'))q('.elapsedAX').textContent=seconds(Date.now()-start)},200)
 try{
 const body=isAfter?{mode:'retest',live:true,revised:records,tasks:base.tasks}:{mode:'baseline',live:true,pages:pagesData}
 activity(isAfter?'Retesting the preview':'Connecting to the Agent',isAfter?'Same five questions. Only the approved index is supplied. Previous answers are withheld.':'Preparing '+original.length+' excerpts from '+pages.length+' pages.',isAfter?records:original,isAfter?base.tasks:[],start)
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(!res.ok)throw Error((await res.json()).error)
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
 liveItem(e)
 if(e.step==='planning'){
 const seen=new Set()
 const unique=original.filter(r=>{const k=r.text.toLowerCase().replace(/\s+/g,' ').trim();if(!k||seen.has(k))return false;seen.add(k);return true})
 log('Duplicate check complete',unique.length+' distinct passages sent for review')
 activity('Preparing five questions','The Agent is reading '+unique.length+' distinct passages and selecting material for review.',unique,[],start)
 }
 if(e.step==='original'){log('Testing five questions',original.length+' original excerpts supplied');activity('Testing the original website','Questions prepared. The Agent is looking for supporting passages in the original page text.',original,e.tasks,start)}
 if(e.step==='complete'){
 if(!main.isConnected)return
 if(isAfter){
 const result=e
 log('Retest complete',count(e.after)+' answers with citations')
 if(result.model!==base.model||JSON.stringify(base.tasks)!==JSON.stringify(result.tasks)||!result.after)throw Error('The Agent configuration changed. Start a fresh analysis.')
 const {suggested,selections,...initial}=base
 report={...initial,originalExcerpts:original,proposedRecords:suggested,retestActivity:events.slice(),after:result.after,records,restoredSourceIds:records.filter(r=>base.before.answers.some(a=>a?.evidence.id===r.id&&a.evidence.text===r.text)&&!choices.some(c=>c.decision==='accepted'&&c.rows.some(x=>x.id===r.id&&x.text===r.text))).map(r=>r.id),initialSize:records.length,completedAt:new Date().toISOString(),decisions:choices.map((c,i)=>({topic:topics[i],decision:c.decision,edits:c.rows.filter(r=>r.text!==r.original&&r.text.trim()).map(r=>({from:r.original,to:r.text}))})),priorTests:history.slice()}
 history.push({at:report.completedAt,records,after:report.after})
 if(!main.isConnected)return
 running=false;go(3);return
 }
 log('Original test complete',count(e.before)+' answers with citations')
 base={...e,analysisActivity:events.slice()}
 choices=groups.map((tags,i)=>({decision:'pending',rows:e.suggested.filter(r=>tags.includes(r.topic)).map(r=>({...r,original:r.text}))}))
 running=false;go(0);return
 }
 }
 }
 }catch(e){
 running=false;draw('<section class="focusAX"><h2>Test paused</h2><p role="alert">'+esc(e.message)+'</p><button id="retryAX" class="primary">Try again</button></section>'+trail());q('#retryAX').onclick=()=>run(isAfter)
 }finally{clearInterval(tick);running=false}
 }
 function analyse(){
 const missed=topics.filter((_,i)=>!base.before.answers[i])
 draw('<section class="focusAX"><div class="agentTop">'+robot+'<strong>Agent analysis complete</strong><span>'+seconds(base.before.ms+base.preparationMs)+'</span></div><h2>'+count(base.before)+' of 5 answers included a citation</h2><p>'+(missed.length?'Missing evidence for '+esc(missed.join(', '))+'.':'All five questions have a cited passage to review.')+' The Agent received '+base.sourceCount+' excerpts. AX proposes a smaller, topic-based file for the next test.</p><button class="primary" id="nextGuide">Review recommendations →</button> <button id="jumpNav" class="secondary">Test navigation</button></section><h3>What the Agent found</h3>'+evidence()+tip+processMap()+trail(base.analysisActivity)+sources(original,'Original excerpts'))
 q('#jumpNav').onclick=()=>navTest.scrollIntoView({block:'start'})
 q('#nextGuide').onclick=()=>go(1)
 }
 function invalidate(){
 report=null;records=[];furthest=1
 const tool=advanced.lastElementChild
 tool.querySelector('#bench')?.remove();tool.querySelector('.owner')?.remove()
 advanced.firstElementChild.textContent='Advanced · HTML and page previews'
 }
 const approved=()=>choices.filter(c=>c.decision==='accepted')
 function compareRecommendation(i){
 const rows=choices[i].rows
 const priority=r=>r.text!==r.original?3:r.type==='AX draft'?2:r.text.length>30?1:0
 const pairs=rows.slice().sort((a,b)=>priority(b)-priority(a)).map(r=>{
 const prior=original.find(x=>x.id===r.id)
 const changed=r.text!==r.original
 const words=s=>s.trim().split(/\s+/).length
 const summary=prior?'Agent rewrite · '+words(prior.text)+' → '+words(r.text)+' words · '+r.topic:'Agent rewrite'
 const note=!r.text?'Excluded from this proposal':changed?'Owner statement · '+(prior?'Edited wording':'New fact'):r.type==='AX draft'?summary:'Source text only · '+provenance(r)
 const before=prior?'<p>'+esc(prior.text)+'</p><small>'+esc(prior.source)+'</small>':'<p>No matching passage in the original selection.</p>'
 const rewritten=r.type==='AX draft'&&!changed
 const heading=!r.text?'Excluded':changed?'Your wording':rewritten?'AX optimised · Draft':'Keep original'
 const after=!r.text?'<p>This passage will be left out.</p>':changed||rewritten?'<p>'+esc(r.text)+'</p>':'<p>Index the original wording under <strong>'+esc(r.topic)+'</strong>. No rewrite proposed.</p>'
 const gap=rewritten&&r.gap?'<p><strong>Missing from this passage</strong> · '+esc(r.gap)+'</p>':''
 return '<div class="sourcePair"><div><small><strong>Original website</strong></small>'+before+'</div><div><small><strong>'+heading+'</strong></small>'+after+gap+'<small>'+esc(note)+'</small></div></div>'
 })
 if(!pairs.length){
 const cited=base.before.answers[i]?.evidence
 return '<div class="workAX"><div class="sourcePair"><div><small><strong>Original website</strong></small><p>'+esc(cited?.text||'The Agent found no usable citation for this question.')+'</p><small>'+esc(cited?.source||'')+'</small></div><div><small><strong>AX optimised · Fact needed</strong></small><p>'+advice[i]+'</p><small>Add a verified fact to preview this record.</small></div></div></div>'
 }
 const more=pairs.length-1
 return '<div class="workAX">'+pairs[0]+(more?'<details class="inputAX"><summary>Compare '+more+' more passage'+(more===1?'':'s')+'</summary><div>'+pairs.slice(1).join('')+'</div></details>':'')+'</div>'
 }
 function recommend(){
 const order=topics.map((_,i)=>i).sort((a,b)=>Number(!!base.before.answers[a])-Number(!!base.before.answers[b]))
 draw('<h2>Choose what to improve</h2>'+processMap()+'<p class="fineAX">The Agent proposed '+base.suggested.filter(r=>r.type==='AX draft').length+' rewrites for a separate index. Other passages keep their wording. Check drafts against the original. Step 04 tests whether the changes help. Accepting a topic includes all its passages. Use Edit to correct or remove any of them. Only accepted records enter the preview. Your website stays unchanged.</p><div id="recommendList">'+order.map(i=>{
 const c=choices[i],missing=!base.before.answers[i],rows=c.rows.filter(r=>r.text.trim())
 return '<article class="recAX" data-state="'+c.decision+'"><small>'+benefits[i]+' · '+(missing?'High priority · Owner review needed':'Normal priority · Low effort')+'</small><h3>'+titles[i]+'</h3><p>'+esc(base.tasks[i])+'</p><p>' + (missing?(rows.length?'No usable citation in the original test. '+advice[i]:'A verified fact is needed before you can accept.'):'The original Agent cited a source. Check that the proposal preserves the facts and conditions.')+'</p>'+compareRecommendation(i)+'<div class="row"><button class="secondary" data-choose="'+i+'" aria-pressed="'+(c.decision==='accepted')+'" '+(!rows.length?'disabled':'')+'>'+(c.decision==='accepted'?'✓ Accepted':'Accept')+'</button><button class="secondary" data-edit-guide="'+i+'">'+(rows.length?'Edit':'Add fact')+'</button><button class="mutelink" data-reject="'+i+'">'+(c.decision==='rejected'?'Rejected':'Reject')+'</button></div></article>'
 }).join('')+'</div><div class="barAX"><strong>'+approved().length+' of 5 accepted</strong><button class="mutelink" id="approveAll">Accept remaining topics</button><button class="primary" id="buildGuide" '+(!approved().length?'disabled':'')+'>Implement selected →</button></div>')
 function decide(i,d){invalidate();choices[i].decision=d;recommend()}
 main.querySelectorAll('[data-choose]').forEach(b=>b.onclick=()=>decide(+b.dataset.choose,'accepted'))
 main.querySelectorAll('[data-reject]').forEach(b=>b.onclick=()=>decide(+b.dataset.reject,'rejected'))
 main.querySelectorAll('[data-edit-guide]').forEach(b=>b.onclick=()=>edit(+b.dataset.editGuide))
 q('#approveAll').onclick=()=>{invalidate();for(const c of choices)if(c.decision==='pending'&&c.rows.some(r=>r.text.trim()))c.decision='accepted';recommend()}
 q('#buildGuide').onclick=()=>{
 records=choices.flatMap((c,i)=>c.decision!=='accepted'?[]:c.rows.filter(r=>r.text.trim()).map(({original,gap,...r})=>r.text===original?r:{...r,type:'Owner statement',source:'Owner statement · '+pages[0].url}))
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
 function coverage(after){
 const rows=base.before.answers.map((a,i)=>{
 if(!a||after?.answers[i])return ''
 const src=a.evidence
 const current=records.find(r=>r.id===src.id)
 const same=records.some(r=>r.text===src.text&&r.source===src.source)
 if(same&&!after)return ''
 const status=same?'Original source included. Review the answer and wording.':current?'Source wording changed':'Source omitted from the preview'
 return '<article><strong>'+esc(base.tasks[i])+'</strong><p>'+status+'</p><blockquote>'+esc(src.text)+'</blockquote><small>'+esc(src.source)+'</small>'+(same?'':'<div><button class="secondary" data-restore="'+i+'">'+(current?'Replace with original passage':'Add original passage')+'</button></div>')+'</article>'
 }).join('')
 return rows?'<section class="workAX"><h3>'+(after?'Review lost answers':'Check original sources before testing')+'</h3><p>These passages supported earlier answers. Review each one before restoring it. The Agent will receive the source text only.</p>'+rows+'</section>':''
 }
 function bindRecovery(){
 main.querySelectorAll('[data-restore]').forEach(button=>button.onclick=()=>{
 const i=Number(button.dataset.restore)
 const src=base.before.answers[i].evidence
 const existing=records.find(r=>r.id===src.id)
 const restored={...src,topic:existing?.topic||tags[i]}
 records=existing?records.map(r=>r===existing?restored:r):[...records,restored]
 report=null;furthest=2
 advanced.lastElementChild.querySelector('#bench')?.remove()
 advanced.lastElementChild.querySelector('.owner')?.remove()
 go(2)
 })
 }
 function implement(){
 const drafts=records.filter(r=>r.type==='AX draft').length
 const edits=records.filter(r=>r.type==='Owner statement').length
 draw('<section class="focusAX"><div class="agentTop">'+robot+'<strong>Preview ready</strong></div><h2>'+records.length+' records in your Agent index</h2><p>AX created a separate file so an Agent can retrieve information by topic without reading every page. It contains '+drafts+' AX drafts, '+(records.length-edits-drafts)+' original passages and '+edits+' owner statements. Your website is unchanged.</p>'+coverage()+'<div class="row"><button class="primary" id="verifyGuide">Validate with a fresh Agent →</button><button class="secondary" id="previewFile">Download preview</button></div><small>One Agent call sends the preview and the original questions to Google. Charges may apply.</small></section>'+transformation()+'<h3>What you approved</h3>'+choices.map((c,i)=>'<div class="diffAX"><span>'+topics[i]+'</span><strong>'+(records.filter(r=>groups[i].includes(r.topic)).length+' included')+'</strong></div>').join('')+sources(records,'Inspect exactly what the Agent will read'))
 bindRecovery()
 q('#previewFile').onclick=()=>download({records},'agent-index.json')
 q('#verifyGuide').onclick=()=>run(true)
 }
 function validate(){
 const a=report.before,b=report.after,lost=a.answers.filter((r,i)=>r&&!b.answers[i]).length,gained=b.answers.filter((r,i)=>r&&!a.answers[i]).length
 const delta=a.tokens>0&&Number.isFinite(b.tokens)?Math.round((1-b.tokens/a.tokens)*1000)/10:null
 const verdict=lost?(lost>gained?'Fewer questions answered':'Previously cited answers lost'):gained?'More questions answered':'Same citation coverage'
 const full=Number.isFinite(base.preparationTokens)&&Number.isFinite(b.tokens)?'<p>Preparation and one preview run used '+fmt(base.preparationTokens+b.tokens)+' tokens together. The original answering step used '+fmt(a.tokens)+'.</p>':''
 const metric=(name,r)=>'<div>'+name+'<strong>'+count(r)+' / 5</strong>'+fmt(r.tokens)+' tokens · '+seconds(r.ms)+'</div>'
 draw('<section class="focusAX"><div class="agentTop">'+robot+'<strong>Agent comparison complete</strong></div><h2>'+verdict+' · '+gained+' gained · '+lost+' lost'+'</h2>'+(lost?'<p class="gap">Hold off on publishing. Review the lost answers and test again. Token savings alone do not establish an improvement.</p>':'')+'<p>Both runs used the same model and questions. AX replaced '+base.sourceCount+' page excerpts with '+records.length+' approved records for the second Agent. Your site is unchanged.</p><div class="scoreAX">'+metric('Original',a)+metric('Preview',b)+'</div>'+
 (delta!==null?'<p>'+(delta===0?'Similar token usage':Math.abs(delta)+'% '+(delta>0?'fewer':'more')+' tokens for the answering step')+'. Preparation used '+fmt(base.preparationTokens)+' additional tokens.</p>':'')+
 full+coverage(b)+'<div class="row">'+(lost?'':'<button class="primary" id="installGuide">Installation guide</button>')+'<button class="secondary" id="proofAX">Download comparison</button><button class="mutelink" id="refine">Refine choices</button></div><small>Nothing has been published. The download includes the model, approved changes and test evidence.</small></section><h3>Compare the answers</h3>'+evidence(b)+tip+transformation()+'<h4>Original test</h4>'+trail(base.analysisActivity)+'<h4>Preview test</h4>'+trail(report.retestActivity)+sources(records,'Validated index'))
 bindRecovery()
 q('#proofAX').onclick=()=>download(report,'AX-comparison.json')
 q('#refine').onclick=()=>go(1)
 const release=document.createElement('div')
 release.innerHTML='<div class="release"><button class="getIndex"></button><button class="steps"></button><span class="state"></span></div>'
 connectIndex(report,pages,release)
 if(!lost)q('#installGuide').onclick=()=>release.querySelector('.steps').click()
 advanced.firstElementChild.textContent='Advanced · Additional tests, index editor and HTML'
 if(previous!==report.completedAt){
 previous=report.completedAt
 const tools=advanced.lastElementChild
 tools.querySelector('#bench')?.remove();tools.querySelector('.owner')?.remove()
 mountTests(pages,demo,JSON.parse(JSON.stringify(report)))
 }
 }
 {draw('<section class="focusAX"><h2>Check five questions against the page text</h2><p>Two Agent calls send public excerpts to Google. Charges may apply.</p><button class="primary" id="sampleGo">Start analysis</button></section>');q('#sampleGo').onclick=()=>run(false)}
}
