const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
const theme=$('#theme'),root=document.documentElement;
function appearance(){theme.textContent=root.classList.contains('paper')?'Dark mode':'Light mode'}
appearance();
theme.onclick=()=>{root.classList.toggle('paper');appearance();try{localStorage.setItem('loop-drawing-theme',root.classList.contains('paper')?'light':'dark')}catch{}};
const toggle=$('#toggle');
const sections=$('#sections');
function revealTopic(){
 const current=sections.querySelector('[aria-current]');
 const bounds=sections.getBoundingClientRect(),link=current.getBoundingClientRect();
 if(link.bottom>bounds.bottom || link.top<bounds.top)
  sections.scrollTop+=link.top-bounds.top-(bounds.height-link.height)/2;
}
function menu(open){toggle.setAttribute('aria-expanded',open);toggle.lastElementChild.textContent=open?'−':'+';if(open)revealTopic()}
toggle.onclick=()=>menu(toggle.getAttribute('aria-expanded')!=='true');
document.onclick=e=>{if(!toggle.contains(e.target))menu(false)};
document.onkeydown=e=>{
 if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){menu(false);toggle.focus()}
};
document.querySelector('nav').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))menu(false)
});
window.addEventListener('pageshow',()=>{menu(false);revealTopic()});
const notes=[
 'The implementation agent works on a small part of the approved plan. A design problem sends it back to proposal. A request for review starts verification.',
 'The runner executes the verification command. Success sends the change to review. Failure sends it back to implementation.',
 'The reviewer can request changes from the implementer or pass the revision to the project owner for acceptance.'
];
const nodes=all('#schematic button');
nodes.forEach((b,i)=>b.onclick=()=>{nodes.forEach(n=>n.setAttribute('aria-pressed',n===b));$('#readout').textContent=notes[i]});
nodes[1]?.click();
all('[data-copy]').forEach(b=>{
 const label=b.textContent,source=b.closest('.file').querySelector('pre');
 b.onclick=async()=>{
  try{await navigator.clipboard.writeText(source.textContent);b.textContent='Copied'}
  catch{const range=document.createRange();range.selectNodeContents(source);getSelection().removeAllRanges();getSelection().addRange(range);b.textContent='Text selected'}
  setTimeout(()=>b.textContent=label,2000)
 }
});
