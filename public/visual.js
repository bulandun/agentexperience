// Use only raster assets already collected by the public page scan.
async function checkImages(box,page,assets,log){
 const d=parse(page.raw),seen=new Set(),images=[]
 const clean=s=>String(s||'').replace(/\s+/g,' ').trim().slice(0,180)
 const count=d.images.length
 const note=count+' image elements on the start page · Sample of up to 3 distinct, available images'
 box.innerHTML='<h2>What can an Agent see?</h2><small>'+note+'</small><div class="axPhotos" aria-live="polite">Checking image availability…</div>'
 const out=box.querySelector('.axPhotos')
 for(const img of d.images){
 if(images.length>=3)break
 try{
 const src=new URL(img.getAttribute('src')||'',new URL(d.querySelector('base[href]')?.getAttribute('href')||page.url,page.url)).href
 const asset=assets[src]
 if(!asset?.startsWith('data:image/')||seen.has(asset))continue
 seen.add(asset)
 const bitmap=new Image()
 bitmap.src=asset
 await bitmap.decode()
 const w=bitmap.naturalWidth,h=bitmap.naturalHeight
 if(Math.min(w,h)<16||w*h>20000000)continue
 const scale=Math.min(1,720/Math.max(w,h)),canvas=document.createElement('canvas')
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
 let data=canvas.toDataURL('image/jpeg',.82).split(',')[1]
 if(data.length>240000)data=canvas.toDataURL('image/jpeg',.55).split(',')[1]
 if(data.length>240000)continue
 const parent=img.closest('a[href],button,[role=button],[role=link]')
 const heading=(img.closest('section,article,main')||d).querySelector('h1,h2,h3')
 images.push({src,data,alt:img.getAttribute('alt')?.slice(0,300)??null,caption:clean(img.closest('figure')?.querySelector('figcaption')?.textContent),interactive:!!parent,control:clean(parent?.getAttribute('aria-label')||parent?.textContent),heading:clean(heading?.textContent)})
 }catch{}
 }
 if(!images.length){
 out.textContent='No eligible images available. AX can sample same-site image files from HTML. Backgrounds, inline icons and script-loaded images may be missed.'
 log('Visual Agent','No eligible images to test')
 return {count,status:'not tested'}
 }
 const thumb=i=>'<img alt="Image sample '+(i+1)+'" src="data:image/jpeg;base64,'+images[i].data+'">'
 log('Visual Agent','Inspecting '+images.length+' image samples, then checking the page text…')
 out.innerHTML='<div class="axSamples">'+images.map((_,i)=>thumb(i)).join('')+'</div><p>Reading images and comparing their descriptions…</p>'
 try{
 const res=await fetch('/api/agents',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode:'visual',images:images.map(({src,...rest})=>rest)}),signal:AbortSignal.timeout(96000)})
 if(!res.ok){
 const message=(await res.json()).error
 out.textContent='Image reading unavailable. '+(message||'No result recorded.')
 log('Visual Agent','No pixel observations recorded')
 return {count,status:'unavailable',message}
 }
 const {items,usage,partial}=await res.json()
 const labels={review:'Review',keep:'No change suggested',uncertain:'Check source'}
 out.innerHTML=items.map((x,i)=>'<article>'+thumb(i)+'<div><strong>'+labels[x.status]+'</strong><p><b>Image alone</b> '+esc(x.seen)+'</p><p><b>Website alt text</b> '+(x.alt===null?'Missing alt attribute':x.alt?'“'+esc(x.alt)+'”':'Empty alt text')+'</p>'+(x.caption?'<p><b>Caption</b> '+esc(x.caption)+'</p>':'')+(x.interactive?'<p><b>Control text</b> '+esc(x.control||'No separate text found')+'</p>':'')+'<p>'+esc(x.reason)+'</p>'+(x.draft?'<p class="axDraft"><b>Suggested alt text</b> '+esc(x.draft)+'</p>':'')+'</div></article>').join('')+'<small>A wording difference does not mean the description is wrong. AX tested individual images, without the full page layout.</small>'
 log('Visual Agent',partial?'Images read · context review unavailable':items.length+' reviewed · '+items.filter(x=>x.status!=='keep').length+' to check')
 return {count,status:partial?'partial':'complete',items:items.map((x,i)=>({...x,src:images[i].src})),usage}
 }catch{
 out.textContent='Visual check unavailable. No image assessment recorded.'
 log('Visual Agent','Image review unavailable')
 return {count,status:'unavailable'}
 }
}
