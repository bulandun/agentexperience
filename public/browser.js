async function browserReview(host,url,log){
 const area=host.querySelector('.browserReview'),screen=host.querySelector('.axScreen')
 const tabs=host.querySelectorAll('.lensMode button')
 const picker=host.querySelector('select')
 const open=v=>{
 screen.hidden=!v
 picker.disabled=v
 tabs[2].setAttribute('aria-pressed',String(v))
 if(v)tabs[0].setAttribute('aria-pressed','false'),tabs[1].setAttribute('aria-pressed','false')
 host.querySelector('.lensFoot').hidden=v
 }
 tabs[2].onclick=()=>open(true)
 for(const t of [tabs[0],tabs[1]])t.addEventListener('click',()=>open(false))
 host.addEventListener('click',e=>{if(!screen.hidden&&e.target.closest('.lensFeed button,.lensResult button')){open(false);tabs[0].click()}})
 log('Browser','Rendering the start page and reading its accessibility tree…')
 try{
 const res=await fetch('/api/render',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(112000)})
 const data=await res.json()
 if(!res.ok)throw Error(data.error)
 const {image,panels=[],tree,readings,height,blocked,clipped,...info}=data
 screen.innerHTML='<img alt="Chromium capture of the scanned start page"><small>1280 × '+height+' pixels captured'+(clipped?' · cropped':'')+' · Scroll to inspect</small>'
 screen.querySelector('img').src='data:image/jpeg;base64,'+image
 if(panels.length){
 const label=screen.querySelector('small')
 for(const p of panels){
 const img=document.createElement('img')
 img.src='data:image/jpeg;base64,'+p.data
 img.alt='Same scroll area at '+p.offset+' px'
 screen.insertBefore(img,label)
 }
 label.textContent=(panels.length+1)+' overlapping views · Scroll to inspect'+(clipped?' · partial capture':'')
 }
 tabs[2].hidden=false
 const ids=[...new Set(readings.map(r=>r.model))]
 const cell=r=>!r||r.unavailable?'<p>Unavailable · no result</p>':'<p><strong>'+esc(r.action||'No action identified')+'</strong>'+(r.location?' · '+esc(r.location):'')+'</p><p>'+esc(r.offer)+'</p>'+(r.action?'<small>'+(r.matched?'Exact label in sampled controls':'No exact label match in sample')+'</small>':'')
 area.innerHTML='<h2>How would you get started?</h2><p>Each Agent received either page imagery or browser roles and names from the same page.</p><div class="axPair">'+['screen','tree'].map((source,i)=>'<div><b>'+(i?'Accessibility tree':'Screenshot')+'</b>'+ids.map((id,j)=>'<article><small>Agent '+(j+1)+'</small>'+cell(readings.find(r=>r.source===source&&r.model===id))+'</article>').join('')+'</div>').join('')+'</div><details class="axProof"><summary>Inspect browser evidence · '+tree.nodes.length+' of '+tree.total+' selected roles</summary><p>'+esc(url)+' · '+esc(info.at)+'</p><p>Chromium with JavaScript, 1280 × 800 viewport. Same-site assets only. API calls, third-party content and submissions restricted. '+blocked+' intercepted requests skipped or failed. '+(clipped?'Capture cropped. ':'')+'Names limited to 180 characters. Label matching does not prove the control works.</p>'+ids.map((id,j)=>'<small>Agent '+(j+1)+' · '+esc(id)+'</small>').join('')+tree.nodes.map(n=>'<div>'+esc(n.role)+' · '+esc(n.name||'Unnamed')+(n.disabled?' · disabled':'')+'</div>').join('')+'</details>'
 log('Browser',tree.nodes.length+' browser roles sampled · '+readings.filter(r=>!r.unavailable).length+' of '+readings.length+' readings returned')
 if(tabs[1].getAttribute('aria-pressed')==='true'&&!host.matches(':focus-within'))open(true)
 return {...info,tree,height,blocked,clipped,readings,url,scrollOffsets:[0,...panels.map(p=>p.offset)]}
 }catch(err){
 area.textContent='Browser capture unavailable. HTML results only. '+(err.message?.startsWith('Could not complete')?err.message:'')
 log('Browser','No rendered evidence available')
 return {unavailable:true}
 }
}
function repeatTest(box,data,tests,menus){
 const button=document.createElement('button'),out=document.createElement('div')
 button.className='secondary'
 button.textContent='Verify first choices across two models'
 const note=document.createElement('small')
 note.textContent='Two trials per model on each menu · Up to 8 additional Agent calls. Charges may apply.'
 box.append(button,note,out)
 button.onclick=async()=>{
 button.disabled=true;out.textContent='Testing both menus with the same goals…'
 try{
 const r=await fetch('/api/paired',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tests,menus}),signal:AbortSignal.timeout(105000)})
 if(!r.ok)throw Error()
 const report=await r.json()
 data.firstChoiceTrials={...report,menus}
 out.innerHTML='<h3>'+esc(report.verdict)+'</h3><small>First choice matched the destination · Original → Preview. Only complete pairs count. Small sample.</small>'+report.results.map((x,i)=>'<details class="axProof" open><summary>Agent '+(i+1)+' · '+x.pairs+' complete pairs</summary>'+x.scores.map(([a,b],j)=>'<div>'+esc(tests[j].task)+'<strong> '+(x.pairs?a+'/'+x.pairs+' → '+b+'/'+x.pairs:'No results')+'</strong></div>').join('')+'</details>').join('')
 }catch{out.textContent='Repeat test unavailable. No conclusion.';button.disabled=false}
 }
}
