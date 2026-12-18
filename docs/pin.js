(()=>{
 const mobileView=matchMedia('(max-width:760px)'),track=$('#runway'),panel=$('#inspect'),draft=$('#draft');
 const move=delta=>scroller.scrollBy({top:delta,behavior:reduced.matches?'instant':'smooth'});
 function center(){
   if(!mobileView.matches||track.classList.contains('tall')||reduced.matches)return;
   const box=track.getBoundingClientRect();
   move(box.top+(box.height-scroller.clientHeight)/2)
 }
 function progressLine(){
   const r=track.getBoundingClientRect(),height=simulator.offsetHeight;
   const distance=r.height-height;
   const start=mobileView.matches?0:Math.max(0,(scroller.clientHeight-height)/2);
   simulator.style.setProperty('--travel',100*clamp((start-r.top)/Math.max(1,distance))+'%');
 }
 function size(){
   const space=scroller.clientHeight-simulator.offsetHeight;
   track.classList.toggle('tall',space < -1);
   if(!mobileView.matches)track.style.setProperty('--inset-y',Math.max(0,space/2)+'px');
   progressLine()
 }
 const resizePin=new ResizeObserver(size);
 resizePin.observe(simulator);resizePin.observe(scroller);
 scroller.addEventListener('scroll',progressLine,{passive:true});
 window.paintFork=()=>{
   if(!mobileView.matches)return;
   const prev=historySteps.at(-1),fork=$('#fork'),choices=$('#choices');
   $('#undo').disabled=!prev;
   fork.replaceChildren();
   if(prev)fork.append(prev.at,document.createElement('br'),'↓');
   const node=document.createElement('b');node.textContent=at;fork.append(node);
   const count=choices.children.length;
   fork.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 320 38" preserveAspectRatio="none">'+(count===2?'<path d="M160 0V13H78V36m-4-5 4 5 4-5M160 13H242V36m-4-5 4 5 4-5"/>':'<path d="M160 0V36m-4-5 4 5 4-5"/>')+'</svg>');
   if(count>2)fork.querySelector('svg').hidden=true;
   const snip=$('#snippet'),step=flow.steps[at];
   snip.replaceChildren();
   const token=value=>{const el=document.createElement('b');el.textContent=value;snip.append(el)};
   token(at+(step?':':''));
   if(step){
     snip.append('\n  on:');
     for(const [event,dest] of Object.entries(step.on)){snip.append('\n    '+event+': ');token(dest);if(gated(at,event))snip.append('  # after review')}
   }
   if(!reduced.matches)node.animate([{opacity:.4},{opacity:1}],{duration:280})
 };
 $('#undo').onclick=()=>$('#goBack').click();
 $('#again').onclick=()=>$('#resetStory').click();
 $('#skipRun').onclick=()=>move($('#principles').getBoundingClientRect().top);
 simulator.addEventListener('click',e=>{if(e.target.closest('#choices button,#undo,#again'))requestAnimationFrame(center)});
 $('#expandMap').onclick=()=>{
   $('#panelLabel').textContent='Workflow map';$('#change').hidden=true;
   $('#bigMap').replaceChildren($('#map svg').cloneNode(true));panel.showModal()
 };
 $('#openYaml').onclick=()=>{
   $('#bigMap').replaceChildren();$('#change').hidden=false;$('#panelLabel').textContent='workflow.yaml';
   draft.value=editor.value;$('#warning').textContent='';panel.showModal();
   draft.scrollTop=Math.max(0,draft.value.split('\n').findIndex(v=>v.trim()===at+':')-1)*24
 };
 $('#dismiss').onclick=()=>panel.close();
 $('#restore').onclick=()=>{draft.value=original;$('#warning').textContent=''};
 $('#change').onsubmit=e=>{
   e.preventDefault();
   const prior=editor.value;
   editor.value=draft.value;readFlow();
   if(!valid){
     $('#warning').textContent=$('#parseStatus').textContent;
     editor.value=prior;valid=true;$('#parseStatus').textContent='';drawWorkflow();return
   }
   panel.close();focusStep();requestAnimationFrame(center)
 };
 mobileView.onchange=()=>{showLens(2);size()};
 if(mobileView.matches)window.paintFork();
 size();
})();
