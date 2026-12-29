const goals={
 search:'Where would you type a search for nature-inspired design?',
 signup:'I am a new customer. Which control would you use to start creating an account?',
 email:'Where would you enter an email address?',
 start:'I want to try the product. Which control would take me to the workspace or get me started?',
 export:'Which control would let me save or download my work?'
}
export async function chooseControl({controls,goal},ask){
 if(!Object.hasOwn(goals,goal)||!Array.isArray(controls)||!controls.length||controls.length>100||controls.some(c=>!c||typeof c.label!=='string'||c.label.length>130||!['link','button','field'].includes(c.role)))return {error:'Invalid controls'}
 const input={task:goals[goal],elements:controls.map(({label,role},id)=>({id,label,role}))}
 const run=await ask('Act as a new website visitor. Choose one of these elements to start the task. Use only its role and accessible label. Do not guess if no suitable control is available. Return JSON {"choice":0} with the integer id or null if none fits.',input)
 const choice=run.value?.choice
 if(choice!==null&&(!Number.isInteger(choice)||!controls[choice]))return {error:'No valid control decision'}
 return {input,choice,tokens:run.tokens,ms:run.ms}
}
