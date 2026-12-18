const fs=require('node:fs'),assert=require('node:assert/strict'),yaml=require('./docs/js-yaml.min.js');
process.chdir(__dirname+'/docs');
const home=fs.readFileSync('explore/index.html','utf8');
const demo=home.match(/<textarea id="source"[^>]*>([\s\S]*?)<\/textarea>/)[1];
const sample=fs.readFileSync('../topics/runner.yaml','utf8');
const {steps,start,team}=yaml.load(sample,{schema:yaml.JSON_SCHEMA});
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
let rows='';
for(const [name,step] of Object.entries(steps)){
 if(!step.run){assert(team.actors[step.actor]);assert(team.roles[step.role])}
 const routes=Object.entries(step.on).map(([event,next])=>{
 assert(Object.hasOwn(steps,next)||next==='complete');
 return '<li><code>'+esc(event)+'</code><span>→</span><code>'+esc(next)+'</code></li>'
 }).join('');
 const block=sample.split('\n  '+name+':\n').at(-1).split('\n\n')[0].trimEnd();
 rows+='<details'+(name===start?' open':'')+'><summary><code>'+esc(name)+'</code></summary><p>'+(step.run?'Command <code>'+esc(step.run)+'</code>':'Actor <code>'+esc(step.actor)+'</code> · Role <code>'+esc(step.role)+'</code>')+'</p><ul>'+routes+'</ul><div class="file"><div>workflow.yaml <button data-copy>Copy step</button></div><pre>'+esc('  '+name+':\n'+block)+'</pre></div></details>\n';
}
let at=start;
for(const event of ['review_requested','completed','approved','review_requested','failure','review_requested','success','ready_for_human','accepted'])at=steps[at].on[event];
assert.equal(at,'complete');
const path='docs/reference/index.html',html=fs.readFileSync(path,'utf8');
assert(html.includes('<!--routes-->'));
fs.writeFileSync(path,html.replace(/<!--routes-->[\s\S]*?<!--endroutes-->/,()=>'<!--routes-->\n'+rows+'<!--endroutes-->'));
for(const step of ['review_changes','acceptance'])assert.equal(steps[step].on.visual_proof_required,'visual_proof');
assert.equal(steps.visual_proof.on.completed,'review_changes');
fs.writeFileSync('docs/workflow.yaml',demo);
fs.writeFileSync('docs/runner.yaml',sample);
console.log('Verified all routes, actors, roles and walkthrough');
