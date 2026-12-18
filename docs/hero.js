const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d',{alpha:false}),links=[...document.querySelectorAll('a')];
const pi=Math.PI,A=Math.atan2(4,-3),half=480+360*A,L=2*half;let ink='#0a0c0f',white='#e1e6e9',blue='#80b9ed';
let W,H,S,X,Y,D,mobile,mode,t=0,last=0,frame;
const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
// Arc length along the two common internal tangents and the long circular arcs.
function sample(d){
 d=(d+240)%L;
 const sign=d<half?1:-1;d%=half;
 if(d<480)return [sign*(-192+.8*d),-144+.6*d,-.6,.8*sign];
 const b=A-(d-480)/180;
 return [sign*(300+180*Math.cos(b)),180*Math.sin(b),Math.cos(b),sign*Math.sin(b)]
}
const N=8192,curve=Array.from({length:N},(_,i)=>sample(i*L/N));
let ligature=true,light=false;
try{light=localStorage.getItem('loop-drawing-theme')==='light'}catch{}
function appearance(){
 document.body.classList.toggle('paper',light);
 document.body.classList.toggle('ligature',ligature);
 ink=light?'#f4f2eb':'#0a0c0f';white=light?'#101e2b':'#e1e6e9';blue=light?'#164e86':'#80b9ed';
 const label=light?'Switch to dark mode':'Switch to light mode';
 $('#theme').title=label+' (I)';$('#theme').setAttribute('aria-label',label);
 $('#theme').innerHTML=light?'<svg viewBox="0 0 24 24"><path d="M21 14A9 9 0 0 1 10 3a9.2 9.2 0 1 0 11 11"/></svg>':'<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:1.6"><circle cx="12" cy="12" r="4.3"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2.2 2.2M18 18l2 2M4 20l2-2M18 6l2-2"/></svg>';

}
$('#theme').onclick=()=>{
 light=!light;appearance();render();
 try{localStorage.setItem('loop-drawing-theme',light?'light':'dark')}catch{}
};
const glyphs=[...document.querySelectorAll('h1 path,h1 circle')];
const strokes=glyphs.map(g=>{
 const path=new Path2D(g.getAttribute('d')||'');
 if(g.tagName==='circle'){path.arc(+g.getAttribute('cx'),22,11,0,2*pi);path.closePath()}
 return {path,isDot:g.id==='period',len:g.getTotalLength(),pair:g.parentNode.id==='pair',joined:g.id==='joined'}
});
const sheet=document.createElement('canvas'),pen=sheet.getContext('2d');
let logoX,logoY,unit;
function positionLogo(){
 unit=portrait ? 2.12*S : Math.min(328*S,(Y-270*S)*2.65)/170;
 logoX=portrait?W*.085:X-520*S;
 logoY=portrait?Math.max(14,(Y+S*(300*Math.sin(tilt)-220)-46*unit)*.47):Y-278*S-46*unit;
 sheet.width=Math.ceil(180*unit*D);sheet.height=Math.ceil(56*unit*D)
}
function wordmark(clock){
 const elapsed=clock;
 const reveal=ease(elapsed/.92),detail=ease((elapsed-.48)/1.2);
 const joined=portrait;
 ctx.setTransform(D,0,0,D,0,0);
 if(joined){
   ctx.translate(X,Y);ctx.rotate(tilt);ctx.translate(88*S,-345*S);
 }else ctx.translate(logoX,logoY);
 ctx.scale(unit,unit);
 const guide=(color,a,w=.8,d=[])=>{
   ctx.strokeStyle=color;ctx.lineWidth=w/unit;ctx.globalAlpha=a*(1-ease(joined?(progress-.25)/.53:progress*2));ctx.setLineDash(d.map(v=>v/unit))
 };
 guide(white,.16*reveal);
 for(const y of [0,8,36,46])line(joined?-310:-logoX/unit,y,joined?400:(W-logoX)/unit,y,reveal);
 const bottom=joined?125/2.12:(Y-220*S-logoY)/unit;
 for(const x of [30,60,90,147,167])line(x,joined?-200:-logoY/unit,x,bottom,reveal);
 guide(blue,.35*detail,.8,[7,4,1,4]);line(joined?-120:-logoX/unit,22,199,22,detail);
 guide(blue,.45*detail);
 for(const x of [30,60,90]){
   mark(x,22,3);circle(x,22,1.3,detail);
   line(x-10,32,x+10,12,detail)
 }
 for(const x of [0,170]){mark(x,36,3);mark(x,8,3)}
 if(ligature){guide(blue,.32*detail,.8,[3,3]);for(const x of [30,60])circle(x,22,11,detail)}
 const px=D*unit;
 pen.setTransform(px,0,0,px,5*px,5*px);pen.clearRect(-5,-5,181,57);
 const weight=Math.min(1.22/unit,1.65);
 for(const [kind,w,color,opacity] of [['source-over',5.8+weight,white,.84],['destination-out',5.8-weight,white,1],['source-over',.75/unit,blue,.48]]){
   pen.globalCompositeOperation=kind;pen.strokeStyle=color;pen.globalAlpha=opacity;pen.lineWidth=w;
   strokes.forEach(({path,len,pair,joined,isDot},i)=>{
     if(pair&&ligature||joined&&!ligature)return;
     const f=ease((elapsed-.78-i*.15)/1.65);
     if(!f)return;
     if(color===blue){if(f<1)return;pen.setLineDash([4/unit,3/unit])}
     else pen.setLineDash(f===1?[]:[len*f,len+2]);
     if(isDot){
       if(kind==='source-over'&&color===white){pen.fillStyle=blue;pen.fillRect(108,30,6,6*f)}
     }else pen.stroke(path)
   })
 }
 if(joined){
   ctx.globalAlpha=1-ease((progress-.25)/.53);
   ctx.drawImage(sheet,-5,-5,sheet.width/px,sheet.height/px);
   return
 }
 ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1-ease(progress*2);
 ctx.drawImage(sheet,Math.round(D*logoX-5*px),Math.round(D*logoY-5*px))
}
let portrait=false,tilt=0;
function resize(){
 W=innerWidth;H=innerHeight;mobile=W<640;D=Math.min(2,devicePixelRatio);
 canvas.width=W*D;canvas.height=H*D;
 X=W/2;Y=H/2;
 S=Math.min(W*.82/1040,(H-124)/540,H/720);portrait=W/H<.81;
 tilt=portrait?-Math.min(69,Math.max(47,93-58*W/H))*pi/180:0;
 if(portrait){
   const height=440+600*Math.abs(Math.sin(tilt));
   const width=440+600*Math.cos(tilt);
   S=Math.min((H-145)/height,H*.818/height,W*1.14/width);
 }
 layout()
}

const progress=0,reduced=matchMedia('(prefers-reduced-motion: reduce)');
let lastOffset=0;
function layout(){
 const mix=(a,b)=>a+(b-a)*progress;
 const top=portrait?Math.max(76,H*.11):H*.045;
 const room=H-$('#intro').offsetHeight-H*.05-top-18;
 const ang=portrait?-Math.min(69,Math.max(47,93-58*W/H))*pi/180:0;
 const height=portrait?440-600*Math.sin(ang):615;
 const scale=Math.min(W*(portrait?1.12:.82)/(440+600*Math.cos(ang)),room/height);
 const startY=top+room/2+(portrait?0:68*scale);

 X=W/2;S=Math.max(.01,scale);Y=startY;tilt=ang;
 positionLogo();document.body.style.setProperty('--left',Math.max(19,logoX)+'px');render()
}
function style(color,alpha,width=1,dash=[]){
 ctx.strokeStyle=ctx.fillStyle=color;ctx.globalAlpha=clamp(alpha);ctx.lineWidth=width/S;ctx.setLineDash(dash.map(d=>d/S))
}
function line(x,y,a,b,f=1){
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(a-x)*f,y+(b-y)*f);ctx.stroke()
}
function circle(x,y,r,f=1,angle=0){
 ctx.beginPath();ctx.arc(x,y,r,angle,angle+2*pi*f);ctx.stroke()
}
function mark(x,y,r){line(x-r,y,x+r,y);line(x,y-r,x,y+r)}
function text(str,x,y,alpha){
 ctx.font=(Math.min(13,Math.max(portrait?11:9,10*S))/S)+'px Menlo,monospace';ctx.textAlign='center';ctx.textBaseline='middle';
 style(blue,alpha);ctx.strokeStyle=ink;ctx.lineWidth=3/S;ctx.strokeText(str,x,y);ctx.fillText(str,x,y)
}
function path(offset,from,to){
 ctx.beginPath();
 for(let i=0,n=Math.max(2,Math.ceil(Math.abs(to-from)/2));i<=n;i++){
  const [x,y,nx,ny]=sample((from+(to-from)*i/n+L)%L);
  ctx.lineTo(x+offset*nx,y+offset*ny)
 }
}
function axes(f){
 const reach=(portrait?H:W)/S,up=H/S;
 style(white,.13*f,.8);
 for(const x of [-520,-300,0,300,520])line(x,-up,x,up,f);
 for(const y of [-220,-140,140,220])line(-reach,y,reach,y,f);
 style(blue,.37*f,.9,[9,5,2,5]);line(-reach,0,reach,0,f);
 style(white,.17*f,.8,[2,6]);
 for(const x of [-192,192])line(x,-up,x,up,f);
}
function geometry(f,weight){
 for(const sign of [-1,1]){
  const cx=300*sign;
  for(const r of [140,180,220]){
   style(r===180?blue:white,(r===180?.34:.24)*weight,1,r===180?[5,5]:[]);
   circle(cx,0,r,f,-pi/2)
  }
  style(blue,.67*f*weight,1);mark(cx,0,10/S);circle(cx,0,3/S);
  style(white,.23*f*weight,.8);
  for(const v of [-1,1]){
   style(white,.23*f*weight,.8);line(cx,0,sign*137.25,v*217,f);
   style(blue,.58*f*weight,1);circle(sign*192,v*144,3/S);
   style(white,.23*f*weight,.8)
  }
 }
 style(white,.20*f*weight,.8,[5,6]);
 for(const s of [-1,1])line(-400,s*300,400,-s*300,f)
}
function dimensions(f){
 if(f<=0)return;
 if(portrait){
   ctx.save();ctx.rotate(-tilt);
   const cx=300*Math.cos(tilt),cy=300*Math.sin(tilt);
   const edge=W/(2*S)-27/S;
   function leader(x,y,r,side,caption){
     const x1=x+side*.8*r,y1=y+side*.6*r;
     const end=side*edge;
     style(blue,.7*f,1);
     line(x,y,x1,y1,f);line(x1,y1,end,y1,f);
     line(x1,y1,x1-side*10,y1-side*2);line(x1,y1,x1-side*5,y1-side*9);
     text(caption,end-side*17/S,y1-10/S,.95*f)
   }
     f*=1-ease(progress*3);style(blue,.7*f,1);line(cx,cy,cx-93,cy+154,f);line(cx-93,cy+154,-edge,cy+154,f);
     line(cx-93,cy+154,cx-85,cy+148);line(cx-93,cy+154,cx-91,cy+144);
     text('R180',-edge+17/S,cy+154-10/S,.95*f)
   leader(-cx,-cy,140,1,'R140');
   style(blue,.58*f,.9);circle(0,0,103,.20483,tilt-.643501);
   text('73.74°',143*Math.cos(tilt),143*Math.sin(tilt),.94*f);
   style(white,.16*f,.8,[3,5]);
   for(const side of [-1,1]){
     const y=side*(cy-220);
     line(-W/S,y,W/S,y,f);line(side*cx,side*cy,side*cx,y,f)
     style(blue,.54*f,.9);mark(side*cx,y,5/S);
     style(white,.16*f,.8,[3,5])
   }
   ctx.restore();return
 }
 const y=-252;
 style(blue,.57*f,.9);line(-300,y,300,y,f);line(300,-266,300,-208);line(-300,-266,-300,-208);
 for(const x of [-300,300])line(x-5,y+5,x+5,y-5);
 text('600',0,y-11/S,f*.86);
 const a=300+180*.8,b=-180*.6;
 style(blue,.68*f,.9);line(300,0,a,b,f);line(a,b,475,b,f);line(a-7,b+1,a,b);line(a,b,a-3,b+7);
 text('R180',mobile?435:451,b-12/S,.92*f);
 if(mobile)return;
 style(blue,.55*f,.85);
 line(300,140,300,220,f);line(295,145,305,135);line(295,225,305,215);
 text('80',322,180,.9*f);
 style(blue,.36*f,.9);circle(0,0,108,.205,-.644);
 text('73.74°',142,13/S,.9*f)
}
function ribbon(f){
 if(f<=0)return;
 const end=-half*.5+L*f;
 for(const offset of [-40,40]){
   style(white,mode===0?.54:.67,1.25);
   path(offset,-half*.5,Math.min(end,half-72));ctx.stroke();
   if(end>half+72){path(offset,half+72,end);ctx.stroke()}
 }
 if(mode===0){
   style(blue,.21,.8);
   for(let i=0;i<320;i++){
     let d=i*L/320;if(Math.abs(d-half)<70)continue;
     const [x,y,nx,ny]=sample(d);
     line(x-39*nx,y-39*ny,x+39*nx+ny*27,y+39*ny-nx*27)
   }
 }
 style(blue,.42,.8,[8,6]);path(0,-half*.5,Math.min(end,half-72));ctx.stroke();if(end>half+72){path(0,half+72,end);ctx.stroke()}
 if(f<1){
  const [x,y]=sample((end+L)%L);style(blue,.95,1);mark(x,y,10/S);circle(x,y,5/S)
 }
}
function render(){
 ctx.setTransform(D,0,0,D,0,0);ctx.globalAlpha=1;ctx.fillStyle=ink;ctx.fillRect(0,0,W,H);
 ctx.translate(X,Y);ctx.scale(S,S);ctx.rotate(tilt);
 const clock=Math.max(reduced.matches?7:t*1.6,7*ease(progress*3));
 const stage=(at,len)=>mode===1?ease((clock-at)/len):1;
 axes(stage(0,.92));geometry(stage(.57,1.48),1-.65*progress);
 ribbon(stage(1.7,3.8));
 dimensions(stage(4.5,1.15)*(1-progress));
 if(mode===1&&clock>5.6&&progress<1){
   const f=(clock-5.6)%10/10,fade=1-progress;
   style(blue,.78*fade*Math.sin(pi*f),1.6);path(0,f*L-130,f*L);ctx.stroke();
   const [x,y]=sample(f*L);style(blue,.85*fade*Math.sin(pi*f),1);circle(x,y,4/S);mark(x,y,8/S);
   style(blue,.56*fade*Math.sin(pi*f),1);circle(300,0,180,.18,-2*pi*f)
 }
 if(mode===0){
  const v=(t%16)/16;style(blue,.55*Math.sin(pi*v),1.35);
  circle(300,0,180,.18,2*pi*v);
 }

 wordmark(clock)
}
function tick(now){
 if(lastOffset===8||document.hidden||reduced.matches)return;
 if(lastOffset<7&&now-last>30){t+=Math.min(.09,(now-last)/1000);last=now;render()}
 frame=requestAnimationFrame(tick)
}
function sync(){
 cancelAnimationFrame(frame);last=performance.now();
 render();if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(tick)
}

mode=1;appearance();resize();sync();
reduced.addEventListener('change',sync);
window.onresize=resize;document.onvisibilitychange=sync;
window.onkeydown=e=>{if(e.key==='i'&&!e.metaKey&&!e.ctrlKey&&!e.altKey)$('#theme').click()};
new ResizeObserver(resize).observe($('#intro'));
const observer=new IntersectionObserver(entries=>{
 for(const item of entries){
  if(item.target===canvas){lastOffset=item.isIntersecting?0:8;sync()}
  else item.target.classList.toggle('visible',item.isIntersecting)
 }
});
observer.observe(canvas);document.querySelectorAll('.plate').forEach(el=>observer.observe(el));
if(location.hash==='#factoryCode')location.replace('explore/#factoryCode');
