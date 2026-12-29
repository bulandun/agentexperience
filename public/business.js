function ownerDashboard(panel,pages,demo){
 const host=new URL(pages[0].url).hostname
 const key='ax:outcomes:'+host+(demo?':example':'')
 const root=document.createElement('section')
 root.className='owner';panel.before(root)
 const audit=pages.map(p=>{
 const doc=parse(p.raw),gaps=[]
 if(!doc.title.trim())gaps.push('Add a descriptive page title')
 if(!doc.querySelector('meta[name="description"]')?.content.trim())gaps.push('Write a short description of the offer and audience')
 if(!doc.querySelector('h1')?.textContent.trim())gaps.push('Name the main offer in a visible heading')
 return {url:p.url,gaps}
 })
 const ready=audit.filter(a=>!a.gaps.length).length
 const goals=['Register','Request a quote','Book a visit','Buy a product','Contact the team','Start a free trial']
 let history=[],accounts=[],report,source,dirty=true,active=false,revision='',runVersion=0
 try{accounts=JSON.parse(localStorage.getItem(key)||'[]')}catch{}
 const find=s=>root.querySelector(s)
 const labels=['Visibility','Customer acquisition','Conversion','Revenue']
 root.innerHTML=`
 <div class="ownerTop"><h2>Customer journey</h2><button class="secondary" id="ownerExport">Export report</button></div>
 <div class="ownerCards"></div>
 <div class="ownerContent">
 <details id="signals"><summary>Check page visibility</summary><p>Pages with a title, description and main heading. These help identify the offer. Search rankings and AI mentions are unmeasured.</p>
 ${audit.map(a=>'<div class="auditRow"><strong>'+esc(a.url)+'</strong><p>'+esc(a.gaps.join(' · ')||'All three elements found')+'</p></div>').join('')}</details>
 <form id="shopper"><div class="ownerTop"><h3>Would an agent choose you?</h3><small>Customer simulation</small></div>
 <div class="ownerFields"><label>Customer request<input required maxlength="350" name="need" placeholder="Find a visual research tool for a small design team"></label>
 <label>Next step<select name="goal">${goals.map(g=>'<option>'+g+'</option>').join('')}</select></label></div>
 <details><summary>Compare up to three competitors</summary><p>Paste public offer descriptions. Both agents see the same alternatives. Differences in detail can affect the result.</p>
 ${[1,2,3].map(i=>'<div class="rival"><input aria-label="Competitor '+i+'" placeholder="Competitor '+i+'" maxlength="80"><textarea aria-label="Offer '+i+'" maxlength="2000" placeholder="Public description, pricing or conditions"></textarea></div>').join('')}</details>
 <div class="ownerTop"><button class="primary" disabled>Test customer request</button><small id="next"></small></div>
 <p>Two Agent calls to Google compare scanned excerpts with the AX index. Only enter public information. Charges may apply.</p></form>
 <div id="outcome" aria-live="polite"></div><div id="previous"></div>
 <details id="sales"><summary>Track actual results</summary><p>Enter figures from your analytics for AI referral traffic. The dashboard shows the last period added. Use one goal, currency and attribution method for comparable periods. Saved on this browser only.</p>
 <form id="actuals"><div class="salesFields">${['Period','Visits','Converted visits','Revenue','Currency'].map((s,i)=>'<label>'+s+'<input required '+(i===0?'placeholder="Dec 2026" maxlength="40"':i===4?'value="GBP" pattern="[A-Za-z]{3}"':'type="number" min="0" max="1000000000000" step="'+(i===3?'0.01':'1')+'"')+'></label>').join('')}</div><button class="secondary">Save period</button><p role="alert"></p></form><div id="ledger"></div></details>
 </div></section>`
 const form=find('#shopper'),button=form.querySelector('button'),out=find('#outcome')
 if(demo){form.elements.need.value='Find a nursery selling native plants that opens on Sunday';form.elements.goal.value='Book a visit'}
 const money=a=>a[4]+' '+a[3].toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2})
 const rate=a=>a[1]?(100*a[2]/a[1]).toFixed(1)+'%':'No visits'
 function cards(){
 const a=accounts.at(-1),runs=history.filter(r=>r.version===runVersion)
 const n=runs.length,score=test=>n?runs.filter(test).length+' / '+n:'Untested'
 const metrics=[[ready+' / '+audit.length,'Pages with basic metadata and H1','#signals'],[score(r=>r.after.selected===true),'Cited AX picks in simulations','#shopper'],[score(r=>r.after.action),'AX next steps cited','#shopper'],[a?money(a):'Add data',a?a[0]+' · '+rate(a)+' converted':'Actual AI referral sales','#sales']]
 find('.ownerCards').innerHTML=metrics.map(([v,s,target],i)=>'<button data-target="'+target+'"><span>'+labels[i]+'</span><strong>'+esc(v)+'</strong><small>'+esc(s)+'</small></button>').join('')
 root.querySelectorAll('[data-target]').forEach(b=>b.onclick=()=>{const t=find(b.dataset.target);if(t.tagName==='DETAILS')t.open=true;t.scrollIntoView({block:'center'});if(t===form)form.elements.need.focus()})
 }
 function ledger(){
 cards()
 find('#ledger').innerHTML=accounts.map((a,i)=>'<div class="auditRow ownerTop"><div><strong>'+esc(a[0])+'</strong><p>'+a[1]+' visits · '+a[2]+' converted · '+rate(a)+' · '+esc(money(a))+'</p></div><button class="mutelink" data-remove-period="'+i+'">Remove</button></div>').join('')
 root.querySelectorAll('[data-remove-period]').forEach(b=>b.onclick=()=>{accounts.splice(+b.dataset.removePeriod,1);persist()})
 }
 function persist(){
 try{localStorage.setItem(key,JSON.stringify(accounts))}catch{find('#actuals p').textContent='Storage unavailable. Export the report before leaving.'}
 ledger()
 }
 find('#actuals').onsubmit=e=>{
 e.preventDefault()
 const a=Array.from(e.target.querySelectorAll('input'),(x,i)=>i===0?x.value.trim():i===4?x.value.toUpperCase():Number(x.value))
 const error=find('#actuals p');error.textContent=''
 if(!a[0]||a[2]>a[1]||accounts.some(x=>x[0]===a[0])){error.textContent='Use a unique period and no more converted visits than visits.';return}
 accounts.push(a);e.target.reset();persist()
 }
 ledger()
 function sync(){
 button.disabled=active||dirty||!report
 const note=find('#next');note.innerHTML=''
 if(active){note.textContent='Testing both versions…';return}
 if(!report||dirty){
 const go=document.createElement('button');go.type='button';go.className='mutelink';go.textContent=report?'Retest index changes below ↓':'Step 1 · Build the index below ↓'
 go.onclick=()=>{const el=panel.querySelector('#retestAX')||panel;el.scrollIntoView({block:'center'})};note.append(go)
 }else note.textContent='Ready · '+report.records.length+' index records'
 }
 sync()
 const proof=p=>p?'<blockquote>“'+esc(p.quote)+'”</blockquote><small>'+esc(p.source)+'</small>'+(p.passage?'<details><summary>View passage</summary><p>'+esc(p.passage)+'</p></details>':''):''
 const result=(title,r)=>'<div class="axWorker '+(!r?'axWorking':'')+'"><small>'+title+'</small><div class="axSignal"></div>'+(r?'<h3>'+esc(r.choice)+'</h3><p>'+esc(r.reason)+'</p>'+proof(r.proof)+'<h4>'+(r.action?'Next step cited':'No cited next step')+'</h4>'+proof(r.action)+'<p><b>Suggested change</b> '+esc(r.fix)+'</p><small>'+r.ms+' ms · '+(r.tokens??'Unknown')+' tokens</small>':'Evaluating the request…')+'</div>'
 function pair(r){
 return '<div class="benchGrid">'+result('Original website',r.before)+result('AX index',r.after)+'</div>'
 }
 function list(){
 cards()
 find('#previous').innerHTML=history.map((r,i)=>'<details '+(i===0&&r.version===runVersion?'open':'')+'><summary>'+esc(r.need)+' · '+esc(r.goal)+(r.version===runVersion?'':' · Earlier index')+'</summary><p>'+esc(r.rivals.join(' · ')||'Single business fit test')+' · '+esc(r.completedAt)+'</p>'+pair(r)+'<p>Model judgement on supplied text. A cited next step does not establish that a customer completed it. Review the quote in context.</p><div class="ownerTop"><button class="secondary" data-repeat="'+i+'">Reuse this request</button><button class="mutelink" data-optimise>Improve the index ↓</button></div></details>').join('')
 find('#previous').querySelectorAll('[data-repeat]').forEach(b=>b.onclick=()=>{
 const run=history[+b.dataset.repeat]
 form.elements.need.value=run.need;form.elements.goal.value=run.goal
 form.querySelectorAll('.rival').forEach((d,i)=>{d.querySelector('input').value=run.offers?.[i]?.name||run.rivals[i]||'';d.querySelector('textarea').value=run.offers?.[i]?.text||''})
 form.querySelector('details').open=!!run.rivals.length
 form.scrollIntoView({block:'center'})
 })
 find('#previous').querySelectorAll('[data-optimise]').forEach(b=>b.onclick=()=>{
 const el=panel.querySelector('[data-jump="2"]')
 if(el){el.click();panel.querySelector('.axFlow')?.scrollIntoView({block:'start'})}
 })
 }
 form.onsubmit=async e=>{
 e.preventDefault()
 if(button.disabled)return
 const rivals=[...form.querySelectorAll('.rival')].map(d=>({name:d.querySelector('input').value.trim(),text:d.querySelector('textarea').value.trim()})).filter(r=>r.name||r.text)
 if(rivals.some(r=>!r.name||!r.text)){out.textContent='Add both a name and an offer for each competitor.';return}
 const version=runVersion,need=form.elements.need.value.trim(),goal=form.elements.goal.value
 active=true;sync();out.innerHTML=pair({});out.scrollIntoView({block:'nearest'})
 try{
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'customer',live:true,need,goal,rivals,pages:source,records:report.records})})
 if(!res.ok)throw Error((await res.json()).error)
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader(),partial={}
 let pending=''
 while(true){
 const {done,value}=await reader.read()
 if(done)throw Error('Incomplete comparison. Please retry.')
 const lines=(pending+value).split('\n');pending=lines.pop()
 for(const line of lines){
 if(!line)continue
 const event=JSON.parse(line)
 if(event.error)throw Error(event.error)
 if(event.step==='evaluated'){partial[event.side]=event.result;out.innerHTML=pair(partial)}
 if(event.step==='complete'){history.unshift({...event,version,offers:rivals})
 try{sessionStorage.setItem(key+':tests',JSON.stringify({history,revision,version:runVersion,fingerprint:JSON.stringify(source)}))}catch{}
 out.innerHTML='';list();return}
 }
 }
 }catch(err){out.textContent=err.message}finally{active=false;sync()}
 }
 find('#ownerExport').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({host,demo:!!demo,audit,simulatedCustomerTests:history,currentVersion:runVersion,ownerReportedPeriods:accounts.map(([period,visits,convertedVisits,revenue,currency])=>({period,visits,convertedVisits,revenue,currency})),note:'The simulations measure evidence in supplied text. Financial data is entered separately by the owner.'},null,2)],{type:'application/json'}))
 a.download=host+'-customer-journey.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
 }
 return (r,changed,fingerprint)=>{
 const next=JSON.stringify(r.records)
 if(!revision){
 try{
 const saved=JSON.parse(sessionStorage.getItem(key+':tests'))
 if(saved?.fingerprint===fingerprint&&saved?.revision===next){
 history=saved.history;runVersion=saved.version-1
 }
 }catch{}
 }
 if(next!==revision){runVersion++;revision=next;list()}
 report=r;dirty=changed;source=JSON.parse(fingerprint);sync()
 }
}
