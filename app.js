"use strict";
const $=id=>document.getElementById(id);
const ref=[
 {name:"Tree canopy",kind:"Natural systems",caption:"Layered shade & airflow",principle:"Use porous overhead shade to protect users while allowing air circulation."},
 {name:"Perforated screen",kind:"Passive architecture",caption:"Filtered sun & ventilation",principle:"Orient perforated screens to intercept direct sunlight and maintain airflow."},
 {name:"Water-sensitive ground",kind:"Urban landscape",caption:"Cooling through evaporation",principle:"Use planted, permeable surfaces to reduce heat storage and support evaporation."}
];
const modeText={guide:"You approve each completed stage before the agent continues.",collab:"The agent explores; you decide at important checkpoints.",delegate:"The agent advances independently until final approval."};
const phases=["Explore references","Connect principles","Develop proposal"];
const actions=["Exploring references","Connecting principles","Developing concept"];
const details=["Comparing passive cooling strategies and selecting relevant precedents.","Comparing transferable principles against your priorities.","Turning the selected principles into a spatial concept."];
const initial=()=>({title:"Design a cooler public square.",description:"Explore low-energy ways to reduce heat and improve comfort in urban public space.",mode:"collab",weights:[70,55,60],selected:[0,1,2],focus:"Balanced comfort",stage:1,status:"running",progress:25,proposal:false,approved:false,events:[{actor:"Agent",title:"Reference set added to the canvas"},{actor:"Agent",title:"Exploration completed"},{actor:"You",title:"Shared objective and constraints set"}]});
let state=initial(),history=[],cursor=-1,view="canvas",modalType="",tickId;
const clone=x=>JSON.parse(JSON.stringify(x));
const esc=x=>String(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function event(title,actor="Agent"){state.events.unshift({title,actor});}
function checkpoint(label,actor="Agent"){history.splice(cursor+1);history.push({label,actor,state:clone(state)});cursor=history.length-1;render();}
function change(label,fn,actor="You"){fn();event(label,actor);checkpoint(label,actor);}
function restore(index){if(index<0||index>=history.length)return;cursor=index;state=clone(history[index].state);if(state.status==="running")state.status="paused";render();}
function stepForward(){if(state.stage<2){state.stage++;state.progress=0;state.status="running";}else{state.stage=3;state.status="complete";state.progress=100;state.approved=true;}}
function finishStage(){let step=state.stage;state.progress=100;if(step===2)state.proposal=true;
 const mustApprove=state.mode==="guide"||(state.mode==="collab"&&step>=1)||step===2;
 event(phases[step]+" completed");
 if(mustApprove){state.status="waiting";event("Approval checkpoint opened");checkpoint("Checkpoint: "+phases[step]);}
 else{stepForward();checkpoint("Completed: "+phases[step]);}
}
function runTick(){if(state.status!=="running")return;state.progress=Math.min(100,state.progress+5);if(state.progress===100)finishStage();else updateLive();}
function priorityName(){let names=["Thermal comfort","Low cost","Community use"];let sorted=state.weights.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v);return names[sorted[0].i];}
function concept(){if(!state.selected.length)return {title:"No reference selected",text:"Select at least one reference to proceed."};
 let chosen=state.selected.map(i=>ref[i].name.toLowerCase());let title=state.selected.includes(0)&&state.selected.includes(1)?"A shaded, breathable gathering space":state.selected.includes(2)?"A climate-responsive planted square":"A passive cooling pavilion";
 if(state.focus==="Lower material cost")title="A modular, low-cost shade network";
 if(state.focus==="Inclusive public use")title="An accessible, adaptable civic meeting place";
 if(state.focus==="Maximum heat reduction")title="A high-shade cooling landscape";
 return {title,text:"Combine "+chosen.join(" + ")+" to prioritise "+priorityName().toLowerCase()+". Direction: "+state.focus.toLowerCase()+"."};
}
function invalidate(){state.stage=1;state.progress=0;state.status="paused";state.proposal=false;state.approved=false;}
function setView(v){view=v;render();}
function render(){
 $("objectiveTitle").textContent=state.title;$("objectiveDesc").textContent=state.description;
 document.querySelectorAll("[data-mode]").forEach(b=>{b.classList.toggle("active",b.dataset.mode===state.mode);b.setAttribute("aria-pressed",String(b.dataset.mode===state.mode))});
 $("modeNote").textContent=modeText[state.mode];
 $("priorities").innerHTML=["Comfort","Low cost","Community"].map((p,i)=>'<label class="priority"><span>'+p+'</span><input aria-label="'+p+' priority" type="range" min="0" max="100" step="5" value="'+state.weights[i]+'" data-priority="'+i+'"><span>'+state.weights[i]+'</span></label>').join("");
 document.querySelectorAll("[data-priority]").forEach(input=>{input.addEventListener("input",()=>input.nextElementSibling.textContent=input.value);input.addEventListener("change",()=>{const i=+input.dataset.priority,v=+input.value;change("Priority updated: "+["comfort","cost","community"][i],()=>{state.weights[i]=v;invalidate()});});});
 $("progress").innerHTML=phases.map((p,i)=>'<div class="phase '+(i<state.stage?"done":i===state.stage?"current":"")+'"><span class="step">'+(i<state.stage?"✓":i===state.stage?"●":"○")+'</span>'+p+'</div>').join("");
 document.querySelectorAll("[data-view]").forEach(b=>b.classList.toggle("active",b.dataset.view===view));
 $("board").classList.toggle("hidden",view!=="canvas");$("historyView").classList.toggle("hidden",view!=="history");
 if(view==="canvas"){
 const c=concept(),isSynthesis=state.stage>=1;
 $("board").innerHTML='<div class="sectionline"><h3>Reference space</h3><span class="count">'+state.selected.length+' selected</span><span class="grow"></span></div><div class="artifact-grid">'+ref.map((r,i)=>'<button class="artifact '+(state.selected.includes(i)?"selected":"off")+'" data-ref="'+i+'" aria-pressed="'+state.selected.includes(i)+'" title="Toggle '+r.name+'"><canvas width="360" height="210" data-sketch="'+i+'" aria-label="'+r.name+' schematic"></canvas><span class="choose-dot">'+(state.selected.includes(i)?"✓":"+")+'</span><div class="art-info"><span class="tag">'+r.kind+'</span><b>'+r.name+'</b><small>'+r.caption+'</small></div></button>').join("")+'</div><div class="sectionline"><h3>Shared synthesis</h3><span class="grow"></span></div>'+
 '<div class="insight"><div class="insight-icon">✳</div><div class="body"><span class="tag">Agent insight</span><b>'+esc(c.title)+'</b><p>'+esc(c.text)+'</p><div class="status">'+(!state.selected.length?"Select a reference to resume":state.stage<1?"Exploration underway":state.stage===1&&state.status!=="waiting"?"Working hypothesis · "+state.selected.length+" sources":"Synthesis ready · "+state.selected.length+" sources")+'</div></div></div>'+
 '<div class="sectionline"><h3>Concept proposal</h3><span class="grow"></span></div>'+
 (state.proposal?'<div class="proposal"><span class="tag">'+(state.approved?"Approved concept":"Ready for review")+'</span><b>'+esc(c.title)+'</b><p>'+esc(c.text)+' This simulated proposal can be revised or reverted.</p></div>':'<div class="pending">'+(state.stage===2?"Agent is developing a concept from your approved direction.":"The concept will appear here after synthesis is accepted.")+'</div>');
 document.querySelectorAll("[data-ref]").forEach(b=>b.onclick=()=>change((state.selected.includes(+b.dataset.ref)?"Removed: ":"Selected: ")+ref[+b.dataset.ref].name,()=>{let i=+b.dataset.ref;state.selected=state.selected.includes(i)?state.selected.filter(x=>x!==i):[...state.selected,i].sort();invalidate()}));
 document.querySelectorAll("[data-sketch]").forEach(c=>drawSketch(c,+c.dataset.sketch));
 }else{$("historyView").innerHTML='<div class="sectionline" style="margin-bottom:14px"><h3>Change history</h3><span class="grow"></span></div>'+history.map((h,i)=>'<div class="history-row '+(i===cursor?"current":"")+'"><span class="avatar">'+(h.actor==="You"?"H":"A")+'</span><div><b>'+esc(h.label)+'</b><small>'+h.actor+' · '+(i===cursor?"Current version":"Version "+(i+1))+'</small></div><button class="outline" data-restore="'+i+'" '+(i===cursor?"disabled":"")+'>'+ (i===cursor?"Current":"Restore")+'</button></div>').reverse().join("");document.querySelectorAll("[data-restore]").forEach(b=>b.onclick=()=>restore(+b.dataset.restore));}
 $("agentRole").textContent=({guide:"Supervised mode",collab:"Collaborative mode",delegate:"Delegated mode"})[state.mode];
 $("checkpoint").innerHTML=state.status==="waiting"?'<div class="checkpoint"><span class="eyebrow">DECISION REQUIRED</span><b>'+ (state.stage===2?"Approve the final proposal?":state.stage===1?"Accept this direction?":"Approve selected references?")+'</b><p>'+esc(concept().text)+'</p><button id="approve" class="primary">✓ Approve & '+(state.stage===2?"finish":"continue")+'</button><button id="revise" class="outline">Request revision</button><button id="reject" class="outline">Reject and pause</button></div>':state.status==="complete"?'<div class="checkpoint ready"><span class="eyebrow">APPROVED</span><b>Objective completed</b><p>The concept is ready. You can still revisit the decisions or revise the direction.</p><button id="revise" class="outline">Revise concept</button></div>':state.status==="paused"?'<div class="checkpoint ready"><span class="eyebrow">HUMAN IN CONTROL</span><b>Agent paused</b><p>Change priorities, select references, or redirect the work before resuming.</p><button id="revise" class="outline">Redirect agent</button></div>':'';
 if($("approve")){$("approve").disabled=!state.selected.length;$("approve").onclick=()=>change(state.stage===2?"Approved final proposal":"Approved "+phases[state.stage].toLowerCase(),stepForward);}
 if($("revise"))$("revise").onclick=()=>openModal("redirect");
 if($("reject"))$("reject").onclick=()=>change("Rejected checkpoint; work paused",()=>{invalidate()});
 $("activity").innerHTML=state.events.map(e=>'<div class="event '+(e.actor==="You"?"human":"")+'"><span>'+(e.actor==="You"?"H":"✓")+'</span><div><b>'+esc(e.title)+'</b><small>'+e.actor+'</small></div></div>').join("");
 $("undoBtn").disabled=cursor<=0;$("redoBtn").disabled=cursor>=history.length-1;
 updateLive();
}
function updateLive(){
 const labels={running:"Working",paused:"Paused",waiting:"Needs approval",complete:"Complete"};
 $("agentBadge").textContent=labels[state.status];$("agentBadge").className="badge "+(state.status==="waiting"?"wait":state.status==="paused"?"paused":"");
 $("currentAction").textContent=state.status==="complete"?"Objective complete":state.status==="waiting"?"Waiting for your approval":state.status==="paused"?"Holding current work":actions[state.stage];
 $("actionDetail").textContent=state.status==="complete"?"Final direction approved by you.":state.status==="waiting"?"The agent will not advance without your decision.":state.status==="paused"?"Human intervention is active.":details[state.stage];
 $("meterFill").style.width=state.progress+"%";
 $("runningState").textContent=state.status==="running"?"● In progress":state.status==="waiting"?"Awaiting decision":state.status==="complete"?"Completed":"Paused";
 $("runBtn").textContent=state.status==="running"?"Ⅱ Pause agent":state.status==="paused"?"▷ Resume agent":state.status==="waiting"?"Approval required":"Completed";
 $("runBtn").disabled=state.status==="waiting"||state.status==="complete"||!state.selected.length;
}
function openModal(type){modalType=type;$("modalTitle").textContent=type==="edit"?"Edit shared objective":type==="redirect"?"Redirect the agent":type==="reset"?"Reset this experiment?":"About Beyond Chat";
 $("modalContent").innerHTML=type==="edit"?'<label for="newTitle">Objective</label><input id="newTitle" required maxlength="100" value="'+esc(state.title)+'"><label for="newDescription">Scope</label><textarea id="newDescription" required maxlength="250">'+esc(state.description)+'</textarea><p style="margin-top:10px">The demo uses a fixed set of sample urban-design references. Editing the objective restarts synthesis.</p>':type==="redirect"?'<p>The agent will stop and revisit synthesis using your selected direction.</p>'+["Balanced comfort","Maximum heat reduction","Lower material cost","Inclusive public use"].map(v=>'<label class="choice"><input type="radio" name="focus" value="'+v+'" '+(state.focus===v?"checked":"")+'>'+v+'</label>').join(""):type==="reset"?'<p>This clears the current session and its history, returning to the original example.</p>':'<p>This is an agentic interface experiment, not a chatbot. Work is represented as shared artifacts and visible stages. The agent is simulated using a fixed urban-design scenario; it does not perform searches or call AI models.</p><p style="margin-top:12px">Try changing autonomy, toggling references, adjusting priorities, pausing at a checkpoint, or restoring an earlier version.</p>';
 $("applyModal").textContent=type==="reset"?"Reset":type==="help"?"Done":type==="redirect"?"Redirect agent":"Apply objective";$("cancelModal").classList.toggle("hidden",type==="help");$("modal").showModal();
}
$("modalForm").addEventListener("submit",e=>{e.preventDefault();if(modalType==="edit"){const t=$("newTitle").value.trim(),d=$("newDescription").value.trim();if(!t||!d)return;change("Objective updated",()=>{state.title=t;state.description=d;invalidate()});}else if(modalType==="redirect"){const v=document.querySelector("[name=focus]:checked")?.value;if(v)change("Direction changed: "+v,()=>{state.focus=v;invalidate()});}else if(modalType==="reset"){state=initial();history=[];cursor=-1;view="canvas";checkpoint("Initial shared workspace","You");} $("modal").close();});
$("closeModal").onclick=$("cancelModal").onclick=()=>$("modal").close();
$("helpBtn").onclick=()=>openModal("help");$("resetBtn").onclick=()=>openModal("reset");$("editObjective").onclick=()=>openModal("edit");$("redirectBtn").onclick=()=>openModal("redirect");$("clearFocus").onclick=()=>setView("history");
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{if(state.mode===b.dataset.mode)return;change("Autonomy: "+b.textContent.trim().split("Approve")[0].split("Decide")[0].split("Agent leads")[0].replace(/[◉◐◎]/g,"").trim(),()=>{state.mode=b.dataset.mode;});});
document.querySelectorAll("[data-view]").forEach(b=>b.onclick=()=>setView(b.dataset.view));
$("undoBtn").onclick=()=>restore(cursor-1);$("redoBtn").onclick=()=>restore(cursor+1);
$("runBtn").onclick=()=>{if(state.status==="running")change("Agent paused",()=>state.status="paused");else if(state.status==="paused"&&state.selected.length)change("Agent resumed",()=>state.status="running");};
function drawSketch(canvas,n){
 const c=canvas.getContext("2d");const w=360,h=210;c.clearRect(0,0,w,h);
 c.fillStyle=["#e2ebe2","#e7e9e2","#e0edeb"][n];c.fillRect(0,0,w,h);
 c.strokeStyle="#a6b8af";c.lineWidth=1;for(let i=0;i<360;i+=20){c.beginPath();c.moveTo(i,0);c.lineTo(i,210);c.stroke()}for(let j=0;j<210;j+=20){c.beginPath();c.moveTo(0,j);c.lineTo(360,j);c.stroke()}
 function poly(points,fill,stroke="#547c69",width=2){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
 function line(points,color,width=2){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke()}
 function ellipse(x,y,rx,ry,fill,stroke){c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}}
 poly([[30,143],[167,84],[332,128],[195,192]],"#cddbd2","#85a498");
 if(n===0){
 for(let i=0;i<3;i++){let x=[100,175,255][i],y=[109,84,125][i];ellipse(x+16,y+47,42,13,"#a0b7a7");line([[x,y-16],[x,y+38]],"#557b59",5);ellipse(x,y-37,45,29,["#9bbf99","#79a986","#6f9b7b"][i],"#5a8c6e");ellipse(x-17,y-42,28,17,"#afcbae");}
 line([[44,102],[80,83],[110,92]],"#ffffff",3);line([[214,53],[248,38],[267,55]],"#ffffff",3);
 }else if(n===1){
 for(let i=0;i<3;i++){let x=60+i*83,y=83+i*10;line([[x,y],[x,y+72]],"#59796f",4);line([[x+71,y-19],[x+71,y+53]],"#59796f",4);poly([[x-8,y],[x+68,y-30],[x+95,y-6],[x+14,y+25]],i%2?"#b5c4ae":"#94ad9f");for(let j=0;j<5;j++)line([[x+j*13,y-j*5],[x+20+j*13,y+19-j*5]],"#e7ede2",3);}
 }else {
 poly([[50,144],[144,103],[238,128],[140,172]],"#759e8b");poly([[161,177],[256,137],[311,151],[225,188]],"#7caaa1");for(let i=0;i<10;i++){let x=64+i*14;ellipse(x,135+Math.sin(i)*7,8,9,"#456f5a");}for(let i=0;i<7;i++){let x=202+i*12;ellipse(x,150+Math.sin(i)*8,9,7,"#6e9c6e");}poly([[130,136],[196,108],[247,128],[181,155]],"#a8c7c4","#668f91");line([[147,134],[197,118],[230,129]],"#e5f4ee",2);
 }
 c.fillStyle="#3d6659";c.font="600 11px Arial";c.fillText(["CANOPY STUDY","SCREEN SYSTEM","PERMEABLE LANDSCAPE"][n],12,18);
}
checkpoint("Initial shared workspace","You");tickId=setInterval(runTick,550);
