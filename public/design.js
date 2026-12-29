// These are review signals in the supplied HTML. They do not predict a browser's accessibility tree.
function inspectDesign(pages){
 const checks=[
 ['Navigation','Use a specific name for each destination so an Agent can choose the right link.'],
 ['Controls','Give each button a name that describes its action. Use a native button for clickable text or icons.'],
 ['Forms','Connect every field to a visible label so an Agent can identify the expected input.'],
 ['Page structure','Mark the main content and give it a descriptive heading so an Agent can locate the task.']
 ].map(([name,fix])=>({name,fix,checked:0,issues:[]}))
 for(const page of pages){
 const d=parse(page.raw)
 d.querySelectorAll('script,style,template,noscript').forEach(e=>e.remove())
 const clean=s=>String(s||'').trim().replace(/\s+/g,' ')
 const visible=e=>!e.closest('[hidden],[inert],[aria-hidden="true"],[style*="display:none" i],[style*="display: none" i]')
 const text=e=>clean(e?.textContent)||clean(e?.querySelector('img[alt]')?.alt)
 const name=e=>clean((e.getAttribute('aria-labelledby')||'').split(/\s+/).map(id=>text(d.getElementById(id))).join(' '))||clean(e.getAttribute('aria-label'))||clean(Array.from(e.labels||[],text).join(' '))||(e.matches('input[type=button],input[type=submit],input[type=reset]')?clean(e.value):e.matches('select,input,textarea')?clean(e.alt):text(e))||clean(e.title)
 const issues=(i,e,reason)=>checks[i].issues.push({page:page.url,destination:e.localName==='a'?clean(e.getAttribute('href')).split('?')[0].slice(0,160):'',element:e.localName+(e.id?'#'+e.id:e.getAttribute('type')?' ['+e.getAttribute('type')+']':''),reason})
 const destinations=new Map()
 for(const a of d.querySelectorAll('a[href],[role=link]')){
 if(!visible(a))continue
 checks[0].checked++
 const label=name(a),key=label.toLowerCase()
 if(!label)issues(0,a,'Link without a clear name')
 else if(/^(click here|read more|learn more|more|here)$/i.test(label))issues(0,a,'Vague link “'+label+'”')
 else if(a.hasAttribute('href')){
 const path=a.getAttribute('href')
 if(destinations.has(key)&&destinations.get(key)!==path)issues(0,a,'“'+label.slice(0,80)+'” points to different destinations')
 else destinations.set(key,path)
 }
 }
 for(const b of d.querySelectorAll('button,[role=button],input:is([type=submit],[type=button],[type=reset],[type=image]),div[onclick],span[onclick]')){
 if(!visible(b))continue
 checks[1].checked++
 if(b.matches('div[onclick],span[onclick]')&&!b.matches('[role=button],[role=link]'))issues(1,b,'Clickable element lacks a control role')
 else if(!name(b)&&!b.matches('input[type=submit]:not([value]),input[type=reset]:not([value])'))issues(1,b,'No button name found')
 }
 for(const f of d.querySelectorAll('select,textarea,input:not([type=hidden],[type=submit],[type=button],[type=reset],[type=image])')){
 if(!visible(f))continue
 checks[2].checked++
 if(!name(f))issues(2,f,f.placeholder?'Placeholder without a persistent label':'No field label found')
 }
 checks[3].checked++
 if(!Array.from(d.querySelectorAll('main,[role=main]')).some(visible))issues(3,d.body,'No main region found')
 if(!Array.from(d.querySelectorAll('h1,h2,[role=heading]')).some(h=>visible(h)&&name(h)))issues(3,d.body,'No descriptive heading found')
 }
 return checks
}
function groupedEvidence(issues){
 const groups=new Map()
 for(const x of issues){
 const title=x.reason+(x.destination?' → '+x.destination:'')
 const key=JSON.stringify([title,x.element])
 if(!groups.has(key))groups.set(key,{title,element:x.element,pages:new Set(),count:0})
 const group=groups.get(key)
 group.pages.add(x.page);group.count++
 }
 return Array.from(groups.values(),g=>'<p>'+esc(g.title)+(g.count>1?' × '+g.count:'')+'<small>'+esc(g.element)+' · '+esc(Array.from(g.pages).join(' · '))+'</small></p>').join('')
}
function designView(checks){
 const total=checks.filter(c=>c.issues.length).length
 return '<section class="designReview"><h2>'+(total?total+(total===1?' design area needs':' design areas need')+' review':'No issues flagged in these checks')+'</h2>'+checks.map(c=>{
 const n=c.issues.length
 const label='<span>'+c.name+'</span><span class="'+(n?'attention':'')+'">'+(n?n+(n===1?' flag':' flags'):c.checked?'No flags':'None found')+'</span>'
 if(!n)return '<div class="compactRow">'+label+'</div>'
 return '<details><summary class="compactRow">'+label+'<b>+</b></summary><p>'+c.fix+'</p><div class="designEvidence">'+groupedEvidence(c.issues)+'</div></details>'
 }).join('')+'</section>'
}
