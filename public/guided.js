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
 let base,final,busy=false
 const total=r=>r.answers.filter(Boolean).length
 const steps=n=>'<div class="pathAX">'+['Analyse','Optimise','Prove'].map((t,i)=>'<span class="'+(i===n?'now':i<n?'past':'')+'">'+(i<n?'✓':i+1)+'  '+t+'</span>').join('')+'</div>'
 const answer=a=>a?'<p>'+esc(a.answer)+'</p><blockquote>'+esc(a.evidence.text)+'</blockquote><small>'+esc(a.evidence.source)+'</small>':'<p>No answer with a usable citation.</p>'
 const rows=()=>base.tasks.map((q,i)=>{
 const a=base.before.answers[i],b=final?.after.answers[i]
 const state=final?b?a?'Both answered':'Gained':a?'Lost':'Still missing':a?'Answered':'Missing'
 return '<details class="questionAX"><summary><span>'+esc(q)+'</span><b class="'+((final?b:a)?'ok':'gap')+'">'+state+'</b></summary><div class="benchGrid"><div><strong>Original</strong>'+answer(a)+'</div>'+(final?'<div><strong>AX index</strong>'+answer(b)+'</div>':'')+'</div></details>'
 }).join('')
 function render(){
 const n=total(base.before),m=final?total(final.after):0
 const lost=final?base.tasks.filter((_,i)=>base.before.answers[i]&&!final.after.answers[i]).length:0
 const fixes=(final?final.after:base.before).answers.map((a,i)=>a?'':'<li><strong>'+topics[i]+'</strong> · '+(final&&base.before.answers[i]?'Restore the cited passage from the original page in the index.':advice[i])+'</li>').join('')
 const head=final?(lost?'Review '+lost+' lost '+(lost===1?'answer':'answers'):m>n?'The index answered '+(m-n)+' more '+(m-n===1?'question':'questions'):'Answer coverage stayed the same'):'The agent answered '+n+' of 5 questions'
 main.innerHTML=steps(final?2:1)+'<section class="focusAX"><h2>'+head+'</h2><p>'+(final?'AX tested the same questions using only the proposed index. Check the cited passages for accuracy.':'These answers come from your current site. AX can organise the existing evidence into an index and test it again.')+'</p>'+
 (final?'<div class="scoreAX"><div>Original<strong>'+n+' / 5</strong>'+base.sourceCount+' excerpts</div><div>AX index<strong>'+m+' / 5</strong>'+final.records.length+' records</div></div>':'')+
 (fixes?'<h3>What needs attention</h3><ul>'+fixes+'</ul>':'')+
 (final?'<div class="tools"><button class="primary" id="installGuide">Review &amp; install index</button><button class="secondary" id="proofAX">Download comparison</button></div><small>Only agents that use this index can benefit. Nothing has been published.</small>':'<button class="primary" id="goAX">Optimise &amp; retest →</button><small>One more Gemini call. AX can reorganise facts, but missing information still needs your input.</small>')+
 '</section><h3>Check the evidence</h3>'+rows()+'<p class="fineAX">An answer counts when it cites a supplied record. Check whether the passage supports the claim. This test does not measure web rankings or sales.</p>'
 if(!final){main.querySelector('#goAX').onclick=()=>run(true);return}
 main.querySelector('#proofAX').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(final,null,2)],{type:'application/json'}));a.download='AX-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 const release=document.createElement('div')
 release.innerHTML='<div class="release"><button class="getIndex"></button><button class="steps"></button><span class="state"></span></div>'
 connectIndex(final,pages,release)
 main.querySelector('#installGuide').onclick=()=>release.querySelector('.steps').click()
 advanced.firstElementChild.textContent='Advanced · Edit the index, run custom tests and inspect HTML'
 mountTests(pages,demo,JSON.parse(JSON.stringify(final)))
 }
 async function run(optimise){
 if(busy)return
 busy=true
 const start=Date.now()
 const progress=(step,title,hint,qs=[])=>{
 main.innerHTML=steps(step)+'<section class="focusAX axWorking" role="status"><small>GEMINI · <span class="elapsedAX"></span></small><h2>'+esc(title)+'</h2><p>'+esc(hint)+'</p><div class="axSignal"></div>'+qs.map(q=>'<div class="checkingAX">'+esc(q)+'</div>').join('')+'</section>'
 }
 progress(optimise?1:0,optimise?'Organising your website content':'Reading your pages',optimise?'Keeping the original wording and source links.':'Preparing five questions for this website.')
 const clock=setInterval(()=>{const el=main.querySelector('.elapsedAX');if(el)el.textContent=((Date.now()-start)/1000).toFixed(1)+' s'},200)
 try{
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:optimise?'optimise':'baseline',live:true,pages:pagesData,tasks:base?.tasks,selections:base?.selections})})
 if(!res.ok)throw Error((await res.json()).error)
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader()
 let buf=''
 while(true){
 const {value,done}=await reader.read()
 if(done)throw Error('The connection ended before the test finished.')
 const lines=(buf+value).split('\n');buf=lines.pop()
 for(const line of lines){
 if(!line.trim())continue
 const e=JSON.parse(line)
 if(e.error)throw Error(e.error)
 if(e.step==='planning')progress(0,'Preparing five questions',e.count+' excerpts found across '+pages.length+' pages.')
 if(e.step==='original')progress(0,'Testing the original pages','The agent is looking for answers and source passages.',e.tasks)
 if(e.step==='index')progress(2,'Testing the new index','A fresh agent is checking the same questions against '+e.count+' records.',base.tasks)
 if(e.step==='complete'){
 if(!main.isConnected)return
 if(optimise){
 if(e.model!==base.model||JSON.stringify(e.tasks)!==JSON.stringify(base.tasks))throw Error('The model or questions changed. Start a new scan.')
 final={...base,...e,initialSize:e.records.length,completedAt:new Date().toISOString()}
 delete final.selections
 }else base=e
 render();return
 }
 }
 }
 }catch(e){
 main.innerHTML=steps(optimise?1:0)+'<section class="focusAX"><h2>Test paused</h2><p role="alert">'+esc(e.message)+'</p><button class="primary">Try again</button></section>'
 main.querySelector('button').onclick=()=>run(optimise)
 }finally{busy=false;clearInterval(clock)}
 }
 if(!demo)run(false)
 else{main.innerHTML=steps(0)+'<section class="focusAX"><h2>Try the nursery example</h2><p>Use two Gemini calls to test these sample pages. Charges may apply.</p><button class="primary">Start analysis</button></section>';main.querySelector('button').onclick=()=>run(false)}
}
