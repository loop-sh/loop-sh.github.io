const original=$('#source').value;
const parseWorkflow=text=>jsyaml.load(text,{schema:jsyaml.JSON_SCHEMA});
const example=parseWorkflow(original);
// YAML comments, whitespace and mapping order do not change the example.
function sameValue(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 const keys=Object.keys(a);
 return keys.length===Object.keys(b).length&&keys.every(key=>Object.hasOwn(b,key)&&sameValue(a[key],b[key]))
}
let standard=true;
function gated(name,event){
 return standard&&name==='proposal'&&event==='approved'&&!reviewed
}
function focusStep(){
 $('#what').focus({preventScroll:true})
}
const editor=$('#source'),lensButtons=[...document.querySelectorAll('#lenses button')];
let lens=2,flow,at,reviewed=false,valid=true,lastRoute='',editTimer;
const humanize=name=>name.replaceAll('_',' ');
function revealYaml(){
 editor.style.backgroundImage='none';
 const key=['environment:', 'team:', 'steps:', '  review_changes:'][lens];
 const index=editor.value.split('\n').findIndex(line=>line.trim()===key.trim());
 editor.scrollTop=Math.max(0,index)*parseFloat(getComputedStyle(editor).lineHeight);
 editor.scrollLeft=0
}
function showLens(n){
 lens=n;lensButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)));
 drawWorkflow();if(n!==2)revealYaml()
}
const simulator=$('#simulator');
const historySteps=[];
const story={
 proposal:['Research agent','Propose a Kanban view','The proposal adds a board to the existing issue list. Both views will use the same issue records. In this guided run, review unlocks approval.'],
 review_proposal:['Review agent','Check the plan','The reviewer asks how keyboard users will move cards. The proposal goes back to the researcher with that question.'],
 implementation:['Implementation agent','Build the board','The agent adds three columns and a status menu. The next step is to check that moving a card updates the list too.'],
 verify:['Verification command','Do the views agree?','A check moves an issue to Done and reads it back in the list. Choose a result to see how Loop handles it.'],
 review_changes:['Review agent','Inspect the change','The checks passed. The reviewer compares the diff with the proposal and decides whether the change is ready for you.'],
 acceptance:['You · Project owner','Accept the change?','You have the board preview, the diff and the test results. You can ask for another change or accept this revision.'],
 complete:['Accepted revision','The change is ready','You accepted the Kanban view. Pushing the branch and opening a pull request are separate actions.'],
 fail:['Run stopped','The workflow ended','This route ends the run. Go back to try a different outcome.']
};
const labels={
 review_requested:'Request proposal review',completed:'Return the findings',approved:'Approve the plan',design_problem:'Revisit the plan',success:'The check passes',failure:'The check fails',changes_requested:'Request changes',ready_for_human:'Send to the owner',accepted:'Accept the change'
};
function stepName(key,ok=false){
 return ({proposal:ok?'Approval':'Proposal',review_proposal:'Plan review',implementation:'Build',verify:'Verification',review_changes:'Code review',acceptance:'Acceptance',complete:'Complete',fail:'Stopped'})[key]||humanize(key)
}
function advance(event,dest){
 historySteps.push({at,reviewed,lastRoute,event});
 if(at==='review_proposal'&&event==='completed')reviewed=true;
 if(at==='implementation'&&dest==='proposal')reviewed=false;
 lastRoute=humanize(at)+' → '+humanize(event)+' → '+humanize(dest);
 at=dest;drawWorkflow()
}
function guide(){
 const last=historySteps.at(-1),step=flow.steps[at];
 let [actor,headline,description]=standard?story[at]:[
  step?.actor?humanize(step.actor):step?.run?'Command':'End of run',
  humanize(at),step?.instructions?.text||step?.run||(step?'Select the next outcome.':'This workflow has ended.')];
 if(standard&&at==='proposal'&&reviewed){
   actor='You · Project owner';headline='Approve the revised plan?';
   description='The researcher added a status menu so people can move issues without dragging. You can approve this revision or send it through review again.'
 }
 if(standard&&at==='implementation'&&last?.event==='failure'){
   headline='Fix the failed check';description='The board showed Done, but the list still showed In progress. The agent fixes the shared update and sends the change back for verification.'
 }
 if(standard&&at==='implementation'&&last?.event==='changes_requested'){
   headline='Address the review';description='The reviewer asked for a clearer indication that a move succeeded. The agent adds a confirmation and submits the change for another check.'
 }
 if(standard&&at==='proposal'&&last?.event==='design_problem'){
   headline='Revise the design';description='The implementation exposed a gap in the plan. The researcher revises it and requests a fresh review.'
 }
 $('#who').textContent=standard?actor:'Custom YAML · '+actor;$('#what').textContent=headline;$('#why').textContent=description;
 $('#goBack').disabled=!last;
 const choices=$('#choices');choices.replaceChildren();
 if(!step){
   const b=document.createElement('button');b.textContent='Try another run ↻';b.onclick=()=>{restartFlow();focusStep()};choices.append(b);return
 }
 const events=Object.entries(step.on).filter(([e])=>!gated(at,e));
 if(standard&&((at==='proposal'&&reviewed)||at==='acceptance'||at==='review_changes'))events.reverse();
 for(const [event,dest] of events){
   const b=document.createElement('button'),label=document.createElement('span'),next=document.createElement('span');
   label.textContent=standard?(at==='implementation'&&event==='review_requested'?'Run the checks':labels[event]||humanize(event)):humanize(event);
   next.textContent=innerWidth<=760?'→ '+dest:'→ '+stepName(dest,dest==='proposal'&&event==='completed');
   b.dataset.route=Object.keys(step.on).indexOf(event);
   b.append(label,next);b.onclick=()=>{advance(event,dest);focusStep()};choices.append(b)
 }
}
// Preview only the transition. The simulation changes on click.
function previewRoute(){
 const choices=$('#choices');
 const button=choices.querySelector('button[data-route]:hover') ||
              choices.querySelector('button[data-route]:focus-visible');
 for(const path of document.querySelectorAll('#map path[data-route]')){
   const active=path.dataset.route===button?.dataset.route;
   path.classList.toggle('preview',active);
   path.setAttribute('marker-end',active?'url(#previewTip)':'url(#tip)')
 }
}
for(const type of ['pointerover','pointerout','focusin','focusout']){
 $('#choices').addEventListener(type,()=>requestAnimationFrame(previewRoute))
}
$('#goBack').onclick=()=>{
 if(!valid||!historySteps.length)return;
 ({at,reviewed,lastRoute}=historySteps.pop());showLens(2);focusStep()
};
$('#resetStory').onclick=()=>{if(valid){showLens(2);restartFlow();focusStep()}};



function readFlow(){
 try{
   const value=parseWorkflow(editor.value);
   const names=Object.keys(value.steps);
   if(value.version!=='loop/v0'||!names.includes(value.start)||names.length>10||!value.team?.actors||!value.team?.roles||!value.environment?.sandbox)throw Error('Use loop/v0, a sandbox, team and up to ten steps with a valid start.');
   for(const name of names){
     const s=value.steps[name];
     if(!/^[a-z][a-z0-9_]{0,24}$/.test(name)||!s?.on||typeof s.on!=='object'||!Object.keys(s.on).length)throw Error('Check the step name and its on mapping.');
     if(!s.run&&(!Object.hasOwn(value.team.actors,s.actor)||!Object.hasOwn(value.team.roles,s.role)))throw Error('Unknown actor or role in '+name);
     for(const dest of Object.values(s.on))if(!names.includes(dest)&&!['complete','fail'].includes(dest))throw Error('Unknown destination in '+name)
   }
   for(const rule of value.environment.network?.allow||[])if(!Array.isArray(rule.methods))throw Error('Use a list of HTTP methods.');
   standard=sameValue(value,example);flow=value;valid=true;
   $('#parseStatus').className='';$('#parseStatus').textContent='';$('#restoreYaml').hidden=editor.value===original;
   restartFlow()
 }catch(err){
   valid=false;$('#restoreYaml').hidden=false;$('.decision').hidden=true;$('#runControls').hidden=true;editor.style.backgroundImage='none';$('#parseStatus').className='invalid';$('#parseStatus').textContent='Check YAML — '+(err.reason||err.message).slice(0,120);
   $('#map').textContent='Simulation paused until the workflow is readable.';$('#trace').textContent=''
 }
}
function restartFlow(){historySteps.length=0;at=flow.start;reviewed=false;lastRoute='';drawWorkflow()}
function graph(){
 const ids=Object.keys(flow.steps);
 const terminals=[...new Set(Object.values(flow.steps).flatMap(s=>Object.values(s.on)).filter(t=>!ids.includes(t)))];
 const names=ids.concat(terminals),y=i=>21+i*46;
 let svg='<svg viewBox="0 0 360 '+(names.length*46)+'" role="img" aria-label="Workflow routes"><defs><marker id="tip" markerUnits="userSpaceOnUse" markerWidth="5.5" markerHeight="5.5" viewBox="0 0 6 6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="currentColor"/></marker><marker id="previewTip" markerUnits="userSpaceOnUse" markerWidth="8" markerHeight="8" viewBox="0 0 6 6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="currentColor"/></marker></defs>';
 // Nest longer detours outside shorter ones. Spread their endpoints along
 // each side in route order so paths sharing a node don't cross.
 const routes=ids.flatMap((name,i)=>Object.values(flow.steps[name].on).map((dest,index)=>{
   const j=names.indexOf(dest);
   return {name,index,i,j,forward:j>i,direct:j===i+1,span:Math.abs(j-i)}
 }));
 for(const forward of [false,true]){
   const side=routes.filter(r=>!r.direct&&r.forward===forward);
   const spans=[...new Set(side.map(r=>r.span))].sort((a,b)=>a-b);
   names.forEach((_,n)=>{
     const ports=[];
     for(const r of side){
       if(r.i===n)ports.push({r,key:'start',other:r.j});
       if(r.j===n)ports.push({r,key:'end',other:r.i});
     }
     ports.sort((a,b)=>(a.other>n)-(b.other>n)||b.other-a.other);
     ports.forEach(({r,key},k)=>r[key]=y(n)+(k-(ports.length-1)/2)*Math.min(9,21/Math.max(1,ports.length-1)));
   });
   for(const r of side)r.turn=180+(forward?1:-1)*(104+spans.indexOf(r.span)*Math.min(21,62/Math.max(1,spans.length-1)));
 }
 routes.forEach(({name,index,i,forward,direct,start,end,turn})=>{
   const locked=gated(name,Object.keys(flow.steps[name].on)[index]);
   const edge=forward?262:98,sign=forward?1:-1;
   const radius=Math.min(6,Math.abs(end-start)/2),dy=Math.sign(end-start)*radius;
   const d=direct?'M180 '+(y(i)+14)+'v17':
     `M${edge} ${start} H${turn-sign*radius} Q${turn} ${start} ${turn} ${start+dy} V${end-dy} Q${turn} ${end} ${turn-sign*radius} ${end} H${edge}`;
   svg+='<path '+(name===at&&!locked?'data-route="'+index+'" ':'')+'d="'+d+'" stroke="currentColor" marker-end="url(#tip)" opacity="'+(locked?.22:name===at?1:.36)+'" stroke-width="'+(name===at?1.45:1)+'" '+(locked?'stroke-dasharray="2 4"':forward?'':'stroke-dasharray="4 3"')+'/>'
 });
 names.forEach((name,i)=>{
  svg+='<g transform="translate(180 '+y(i)+')"><rect x="-82" y="-14" width="164" height="28" rx="'+(terminals.includes(name)?14:1)+'" stroke="currentColor" class="'+(name===at?'current':'')+'"/><text text-anchor="middle" y="4" class="'+(name===at?'selected':'')+'" '+(name.length>19?'textLength="150" lengthAdjust="spacingAndGlyphs"':'')+'>'+name+'</text></g>'
 });
 $('#map').innerHTML=svg+'</svg>'
}
function drawWorkflow(){
 if(!valid)return;
 $('.decision').hidden=lens!==2;guide();
 const map=$('#map'),trace=$('#trace');
 map.replaceChildren();trace.textContent='';
 $('#diagramTitle').textContent=['Sandbox permissions','Actors and roles','Workflow map','Human decisions'][lens];
 $('#runControls').hidden=lens!==2;
 function row(label,detail){
   const el=document.createElement('div');el.className='ledger';
   const b=document.createElement('b'),span=document.createElement('span');
   b.textContent=label;span.textContent=detail;el.append(b,span);map.append(el)
 }
 if(lens===0){
   const env=flow.environment;row(env.sandbox,env.template||'Default template');
   for(const rule of env.network?.allow||[])row(rule.host,rule.methods.join(' · '));
   trace.textContent='These permissions extend the sandbox defaults.';return
 }
 if(lens===1){
   for(const [name,actor] of Object.entries(flow.team.actors)){
     const roles=[...new Set(Object.values(flow.steps).filter(s=>s.actor===name).map(s=>s.role))];
     row(name,[actor?.kind,...roles,actor?.config?.runtime,actor?.config?.model].filter(Boolean).join(' · '))
   }
   trace.textContent='Roles define responsibilities. Actors identify who does the work.';return
 }
 const step=flow.steps[at];
 if(lens===3){
   const approvals=Object.entries(flow.steps).filter(([,step])=>Object.hasOwn(step.on,'approved'));
   if(standard)row('Guided example','Review unlocks approval in this demo. The YAML itself allows both routes.');
   else row('Custom YAML','The simulator follows the routes in your YAML without the guided review rule.');
   row('Approval routes',approvals.map(([name,step])=>name+' → '+step.on.approved).join(', ')||'No approved outcome');
   row('Final acceptance',String(flow.steps.acceptance?.actor||'No assigned owner')+' · '+String(flow.steps.acceptance?.role||'No acceptance step'));
   row('Current step',at+' · '+(step?.actor|| (step?.run?'command':'finished')));
   if(standard)row('Publication','Acceptance leaves pushing and opening a pull request to the operator.')
 }else graph();
 trace.textContent='';
 if(lens===2){
   window.paintFork?.();
   if(document.activeElement!==editor)locateStep();
   if(!reduced.matches)map.querySelector('.current')?.animate([{opacity:.3},{opacity:1}],{duration:280});
 }
}
function locateStep(){
 editor.style.backgroundImage='none';
 if(!valid||lens!==2)return;
 const target=flow.steps[at]?at:historySteps.at(-1)?.at;
 const lines=editor.value.split('\n'),start=lines.findIndex(v=>v.trim()===target+':');
 if(start<0)return;
 let end=start+1;
 while(end<lines.length&&/^    /.test(lines[end]))end++;
 const ruler=editor.cloneNode(false);
 ruler.removeAttribute('id');ruler.removeAttribute('aria-label');
 const css=getComputedStyle(editor);
 ruler.style.cssText='position:fixed;visibility:hidden;left:-200vw;top:0;height:0;min-height:0;overflow:hidden;padding:0 16px;border:0;box-sizing:border-box';
 ruler.style.width=editor.clientWidth+'px';ruler.style.font=css.font;ruler.style.lineHeight=css.lineHeight;
 document.body.append(ruler);
 const measure=n=>{ruler.value=lines.slice(0,n).join('\n');return n?ruler.scrollHeight:0};
 const top=measure(start),bottom=measure(end);
 ruler.remove();
 editor.style.backgroundImage='linear-gradient(transparent '+top+'px, color-mix(in srgb,var(--accent) 13%,transparent) '+top+'px '+bottom+'px,transparent '+bottom+'px)';
 editor.style.backgroundAttachment='local';
 editor.style.backgroundOrigin='content-box';
 editor.scrollTop=Math.max(0,top-12);
}
$('#locate').onclick=()=>lens===2?locateStep():revealYaml();
editor.addEventListener('blur',()=>{if(lens===2&&valid)locateStep()});
editor.oninput=()=>{clearTimeout(editTimer);editTimer=setTimeout(readFlow,180)};
lensButtons.forEach((b,i)=>b.onclick=()=>showLens(i));
$('#restoreYaml').onclick=()=>{editor.value=original;readFlow();if(lens!==2)revealYaml()};

$('#toTop').onclick=()=>{
 scroller.scrollTop=0;layout();$('#back').focus({preventScroll:true})
};
readFlow();showLens(2);

new ResizeObserver(()=>{if(document.activeElement!==editor)locateStep()}).observe(editor);
