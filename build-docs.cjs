const fs=require('node:fs');
const groups=Object.entries(require('./topics/pages.json'));
const pages=groups.flatMap(([,topics])=>Object.entries(topics));
const template=fs.readFileSync('topics/template.html','utf8');
for(const [i,[id,title]] of pages.entries()){
 const root=i?'../':'./';
 const url=key=>key==='overview'?root:root+key+'/';
 function pager(index,rel,label){
  if(!pages[index])return '';
  const [key,name]=pages[index];
  return '<a rel="'+rel+'" href="'+url(key)+'"><span>'+label+'</span>'+name+'</a>';
 }
 const article=fs.readFileSync('topics/'+id+'.html','utf8');
 const description=article.match(/<p[^>]*>(.*?)<\/p>/s)[1].replace(/<[^>]+>/g,'').replaceAll('"','&quot;');
 const values={id,title,root,description,
  redirect:i?'':'<script>const topic=location.hash.slice(1);if('+JSON.stringify(pages.slice(1).map(([k])=>k))+'.includes(topic))location.replace("./"+topic+"/"+location.search)</script>',
  content:article.replace('<small>', '<small>'+String(i+1).padStart(2,'0')+' / '),
  links:groups.map(([category,topics],n)=>{
   const items=Object.entries(topics).map(([key,name])=>
    '<li><a href="'+url(key)+'"'+(id===key?' aria-current="page"':'')+'>'+name+'</a></li>'
   ).join('\n');
   return '<div class="topics"><h2 id="group-'+n+'">'+category+'</h2><ul aria-labelledby="group-'+n+'">'+items+'</ul></div>';
  }).join('\n'),
  previous:pager(i-1,'prev','← Previous'),
  next:pager(i+1,'next','Next →')||'<a href="../../">Loop home ↑</a>'
 };
 const dir='docs/docs/'+(i?id+'/':'');
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(dir+'index.html',template.replace(/{{(\w+)}}/g,(_,name)=>values[name]));
}
require('./reference.cjs');
