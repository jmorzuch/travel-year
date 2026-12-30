'use strict';{
const $=i=>document.getElementById(i),RAD=Math.PI/180,KM=6371,MI=.621371;
const MODES={plane:'Plane',train:'Train',car:'Car',bus:'Bus',ferry:'Ferry'},ROUTE={plane:'#d9261c',train:'#1c1a2b',car:'#e8590c',bus:'#8b3fb0',ferry:'#ffffff'};
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const SUN='#ffc629',SEA='#0f6fb5',LAND='#f7ecd2',KEY='travelyear.v1';
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,soft=t=>t*t*(3-2*t);
const year=new Date().getFullYear();
const P=(name,cc,adm,lat,lng)=>({name,cc,adm,lat,lng});
const NYC=P('New York City','US','NY',40.71,-74.01),LON=P('London','GB','',51.51,-.13),PAR=P('Paris','FR','',48.85,2.35),NCE=P('Nice','FR','',43.7,7.27),TYO=P('Tokyo','JP','',35.69,139.69),KYO=P('Kyoto','JP','',35.02,135.75),LAX=P('Los Angeles','US','CA',34.05,-118.24),LAS=P('Las Vegas','US','NV',36.17,-115.14);
const SAMPLE=[['02-12',NYC,LON,'plane'],['02-16',LON,PAR,'train'],['02-20',PAR,NCE,'car'],['02-25',NCE,NYC,'plane'],['06-03',NYC,LAX,'plane'],['06-07',LAX,LAS,'car'],['06-11',LAS,NYC,'plane'],['10-05',NYC,TYO,'plane'],['10-10',TYO,KYO,'train'],['10-16',KYO,TYO,'train'],['10-18',TYO,NYC,'plane']];
// Popular places GeoNames files under another name
const EXTRA=[P('Bali','ID','',-8.65,115.22),P('Santorini','GR','',36.42,25.43),P('Mykonos','GR','',37.45,25.33),P('Maldives','MV','',4.18,73.51),P('Maui','US','HI',20.89,-156.47),P('Queenstown','NZ','',-45.03,168.66),P('Yellowstone','US','WY',44.46,-110.83),P('Grand Canyon','US','AZ',36.06,-112.14),P('Machu Picchu','PE','',-13.16,-72.54),P('Amalfi','IT','',40.63,14.6),P('Phuket','TH','',7.89,98.4),P('Tulum','MX','',20.21,-87.47)];

let S={title:`My ${year} in travel`,trips:[],sample:true,unit:'mi',fmt:'1080x1920',speed:'1'};
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.trips))S={...S,...d};else throw 0}catch{S.trips=SAMPLE.map(([d,from,to,mode],i)=>({id:'s'+i,date:`${year}-${d}`,from,to,mode}))}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
let cities=[],world=null,feats={},land=null,borders=null,TL=null,T=0,playing=false,recording=false,editing=null,pick={from:null,to:null};

/* ---------- geometry ---------- */
const ll=p=>[p.lng,p.lat],dist=t=>d3.geoDistance(ll(t.from),ll(t.to))*KM;
const DN=new Intl.DisplayNames(['en'],{type:'region'}),CN={},cname=cc=>{if(!cc)return'';try{return CN[cc]??=DN.of(cc)}catch{return cc}};
const label=p=>p.adm?`${p.name}, ${p.adm}`:p.name;
const num=km=>Math.round(S.unit==='mi'?km*MI:km).toLocaleString('en-US'),un=()=>S.unit==='mi'?'miles':'km';
function legGeom(t){
 const a=d3.geoDistance(ll(t.from),ll(t.to)),f=d3.geoInterpolate(ll(t.from),ll(t.to)),pts=[],N=72,cosl=l=>Math.max(.2,Math.cos(l*RAD));
 const dx=(t.to.lng-t.from.lng+540)%360-180,dy=t.to.lat-t.from.lat,L=Math.hypot(dx*cosl(t.from.lat),dy)||1;
 for(let i=0;i<=N;i++){const s=i/N,p=f(s);let h=0;
  if(t.mode==='plane')h=Math.sin(Math.PI*s)*Math.min(.24,a*.17);
  else if(a<.6){const w=(t.mode==='ferry'?Math.sin(Math.PI*s)*.1:Math.sin(2*Math.PI*s)*(t.mode==='train'?.035:.06))*a/RAD;p[0]+=-dy/L*w/cosl(p[1]);p[1]+=dx*cosl(t.from.lat)/L*w}
  pts.push([p[0],p[1],h])}
 return{a,pts,f}
}
const at=(g,s)=>{const x=clamp(s,0,1)*(g.pts.length-1),i=Math.min(g.pts.length-2,x|0),k=x-i,A=g.pts[i],B=g.pts[i+1];let d=B[0]-A[0];d=(d+540)%360-180;return[A[0]+d*k,lerp(A[1],B[1],k),lerp(A[2],B[2],k)]};

/* ---------- timeline ---------- */
function build(){
 const trips=[...S.trips].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0),segs=[];let t=0;
 const legs=trips.map(x=>{const g=legGeom(x);return{...x,g,km:g.a*KM,z:clamp(1.15/Math.max(g.a,.001),1,18)}});
 const raw=legs.reduce((s,l)=>s+clamp(1.7+l.g.a*1.5,1.9,4.2)+.9,0),k=raw>80?80/raw:1;
 const push=(type,d,x={})=>{segs.push({type,t0:t,t1:t+=d,...x})};
 push('intro',legs.length?2.4:1);
 legs.forEach((l,i)=>{if(i){const far=d3.geoDistance(ll(legs[i-1].to),ll(l.from));push('gap',(far>.01?1.5:.9)*k,{i,far})}push('leg',clamp(1.7+l.g.a*1.5,1.9,4.2)*k,{i})});
 const legsEnd=t;if(legs.length)push('outro',7.5);
 const by={},ct=new Set(),co=new Set();legs.forEach(l=>{by[l.mode]=(by[l.mode]||0)+l.km;for(const p of[l.from,l.to]){ct.add(p.name+p.lat);if(p.cc)co.add(p.cc)}});
 TL={legs,segs,dur:t,legsEnd,km:legs.reduce((s,l)=>s+l.km,0),by,cities:ct.size,countries:co.size,longest:legs.reduce((m,l)=>!m||l.km>m.km?l:m,null)};
 T=Math.min(T,t);
 $('cv').setAttribute('aria-label',legs.length?`${S.title}: ${legs.length} trips, ${num(TL.km)} ${un()}, ${ct.size} cities, ${co.size} countries.`:'A globe with no trips yet.');
}
// Everything on screen is a pure function of time, so scrubbing and recording match playback.
function state(t){
 const{legs,segs}=TL,seg=segs.find(s=>t<s.t1)||segs[segs.length-1],u=clamp((t-seg.t0)/(seg.t1-seg.t0),0,1);
 const o={seg,u,c:[-30+t*6,20],z:1,leg:-1,prog:0,out:0};if(!legs.length)return o;
 const cen=(p,z)=>[p[0],p[1]-18/z];
 if(seg.type==='intro'){const L=legs[0],k=ease(clamp((u-.45)/.55,0,1)),b=cen(ll(L.from),L.z);const f=d3.geoInterpolate([b[0]-50,10],b);o.c=f(k);o.z=Math.exp(lerp(0,Math.log(L.z),k))}
 else if(seg.type==='leg'){const L=legs[seg.i],e=soft(u);o.leg=seg.i;o.prog=e;const p=at(L.g,e);o.c=cen(p,L.z);o.z=L.z}
 else if(seg.type==='gap'){const A=legs[seg.i-1],B=legs[seg.i],e=ease(u);o.leg=seg.i-1;o.prog=1;const p=d3.geoInterpolate(ll(A.to),ll(B.from))(e);
  o.z=Math.exp(lerp(Math.log(A.z),Math.log(B.z),e)-Math.sin(Math.PI*u)*Math.log(Math.max(1,Math.min(A.z,B.z)))*clamp(seg.far*2,0,1));o.c=cen(p,o.z)}
 else{const L=legs[legs.length-1],e=ease(clamp((t-seg.t0)/1.8,0,1));o.leg=legs.length-1;o.prog=1;o.out=e;o.z=Math.exp(lerp(Math.log(L.z),0,e));const c=cen(ll(L.to),L.z);o.c=[c[0]+(t-seg.t0)*14*e,lerp(c[1],18,e)]}
 o.c[1]=clamp(o.c[1],-80,80);return o
}

/* ---------- drawing ---------- */
const F=(w,s)=>`${w} ${s}px Jost,Futura,"Trebuchet MS",sans-serif`;
function fit(c,txt,w,size,max){let s=size;c.font=F(w,s);const m=c.measureText(txt).width;if(m>max){s*=max/m;c.font=F(w,s)}return s}
function draw(c,W,H,t){
 if(!TL||!world)return;const o=state(t),{legs}=TL,u=Math.min(W,H)/1080,wide=W/H>.9;
 let cx=W/2,cy=H*.53,R=.45*Math.min(W,H);
 if(wide)R=.4*H;
 if(o.out){const e=o.out;cx=lerp(cx,wide?W*.27:W/2,e);cy=lerp(cy,wide?H*.5:H*.33,e);R=lerp(R,wide?Math.min(W*.235,H*.42):W*.37,e)}
 const r=R*o.z;
 c.fillStyle=SUN;c.fillRect(0,0,W,H);
 c.fillStyle='#e8ad0c';c.beginPath();c.arc(cx+r*.035,cy+r*.045,r,0,7);c.fill();
 const pr=d3.geoOrthographic().rotate([-o.c[0],-o.c[1]]).scale(r).translate([cx,cy]).clipAngle(90).precision(.4);
 pr.clipExtent&&pr.clipExtent([[-20,-20],[W+20,H+20]]);
 const path=d3.geoPath(pr,c);
 c.fillStyle=SEA;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();
 c.lineWidth=1.2*u;c.strokeStyle='rgba(255,255,255,.16)';c.beginPath();path(grat);c.stroke();
 c.fillStyle=LAND;c.beginPath();path(land);c.fill();
 // countries reached so far
 const seen=new Set();legs.forEach((l,i)=>{if(i<=o.leg||(!i&&o.leg<0))seen.add(l.from.cc);if(i<o.leg||(i===o.leg&&o.prog>.97))seen.add(l.to.cc)});
 c.fillStyle='#ffa94d';c.beginPath();for(const s of seen)if(feats[s])path(feats[s]);c.fill();
 c.strokeStyle='rgba(28,26,43,.28)';c.lineWidth=1.4*u;c.beginPath();path(borders);c.stroke();
 c.save();c.beginPath();c.arc(cx,cy,r,0,7);c.clip();const g=c.createLinearGradient(cx-r*.7,cy-r*.7,cx+r*.8,cy+r*.8);g.addColorStop(.55,'rgba(10,20,60,0)');g.addColorStop(1,'rgba(10,20,60,.3)');c.fillStyle=g;c.fillRect(0,0,W,H);c.restore();
 // lifted points, for flights that arc above the surface
 const l0=o.c[0]*RAD,s0=Math.sin(o.c[1]*RAD),c0=Math.cos(o.c[1]*RAD);
 const pj=(p,h=p[2]||0)=>{const a=p[1]*RAD,d=p[0]*RAD-l0,ca=Math.cos(a),x=ca*Math.sin(d),y=c0*Math.sin(a)-s0*ca*Math.cos(d),z=s0*Math.sin(a)+c0*ca*Math.cos(d),k=1+h;return[cx+r*k*x,cy-r*k*y,z>0||k*Math.hypot(x,y)>1]};
 const route=(l,s,col,lw,dash)=>{c.beginPath();let on=false;const n=72,m=Math.max(1,Math.ceil(s*n));for(let i=0;i<=m;i++){const q=pj(at(l.g,Math.min(s,i/n)));if(!q[2]){on=false;continue}on?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);on=true}c.setLineDash(dash||[]);c.lineWidth=lw;c.strokeStyle=col;c.stroke();c.setLineDash([])};
 c.lineCap='butt';c.lineJoin='round';
 legs.forEach((l,i)=>{if(i>o.leg)return;const s=i===o.leg?o.prog:1;if(s<=0)return;const f=i===o.leg&&!o.out?1:.72;
  if(l.mode==='ferry')route(l,s,'#fff',7*u*f,[16*u,10*u]);
  else{route(l,s,'#fff',13*u*f);route(l,s,ROUTE[l.mode],7*u*f);if(l.mode==='train')route(l,s,'#fff',3*u*f,[10*u,10*u])}});
 const dots=new Map();legs.forEach((l,i)=>{if(i<=o.leg||(!i))dots.set(l.from.name+l.from.lat,l.from);if(i<=o.leg)dots.set(l.to.name+l.to.lat,l.to)});
 for(const p of dots.values()){const q=pj(ll(p),0);if(!q[2])continue;c.beginPath();c.arc(q[0],q[1],(o.out?7:10)*u,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=4*u;c.strokeStyle=INK;c.stroke()}
 const nm=(p,al)=>{const q=pj(ll(p),0);if(!q[2]||al<=0)return;c.globalAlpha=al;c.font=F(700,38*u);c.textAlign='center';c.textBaseline='top';const w=c.measureText(p.name).width/2,x=w*2<W-40*u?clamp(q[0],w+20*u,W-w-20*u):q[0];c.lineWidth=9*u;c.strokeStyle='#fff';c.lineJoin='round';c.strokeText(p.name,x,q[1]+20*u);c.fillStyle=INK;c.fillText(p.name,x,q[1]+20*u);c.globalAlpha=1};
 const L=legs[o.leg];
 if(o.seg.type==='leg'){
  const s=o.prog,q=pj(at(L.g,s)),pop=clamp(Math.min(o.u,1-o.u)*9,.35,1),size=150*u*pop,len=Math.max(1,r*L.g.a);
  const ang=x=>{const a=pj(at(L.g,clamp(x-.012,0,.976))),b=pj(at(L.g,clamp(x+.012,.024,1)));return Math.atan2(b[1]-a[1],b[0]-a[0])};
  if(L.mode==='plane'){const g=pj(at(L.g,s),0);if(g[2]){c.save();c.globalAlpha=.22;c.fillStyle=INK;c.beginPath();c.ellipse(g[0],g[1],size*.42,size*.16,ang(s),0,7);c.fill();c.restore()}}
  if(L.mode==='train')for(const k of[2,1]){const b=s-k*size*.72/len;if(b>0){const w=pj(at(L.g,b));if(w[2])drawVeh(c,'wagon',w[0],w[1],size,ang(b))}}
  if(q[2])drawVeh(c,L.mode,q[0],q[1]+(L.mode==='ferry'?Math.sin(t*6)*4*u-14*u:0),size,ang(s));
  nm(L.from,1);nm(L.to,1)
 }else if(o.seg.type==='gap')nm(L.to,1);
 // cards
 const card=(x,y,w,h,al=1)=>{c.globalAlpha=al;c.fillStyle=INK;c.beginPath();c.roundRect(x+7*u,y+8*u,w,h,22*u);c.fill();c.fillStyle='#fff';c.beginPath();c.roundRect(x,y,w,h,22*u);c.fill();c.lineWidth=4*u;c.strokeStyle=INK;c.stroke();c.fillStyle=INK};
 const tall=H/W>1.4,pad=60*u,top=(tall?110:44)*u;
 if(o.leg>=0&&o.out<1){
  const al=1-clamp(o.out*2.5,0,1),d=L.date.split('-'),mt=`${MON[d[1]-1]} ${d[0]}`;
  c.font=F(700,50*u);const mw=c.measureText(mt).width+72*u;card(W/2-mw/2,top,mw,92*u,al);c.textAlign='center';c.textBaseline='middle';c.fillText(mt,W/2,top+49*u);
  const w=Math.min(W-2*pad,960*u),h=190*u,x=(W-w)/2,y=H-h-(tall?230:44)*u;card(x,y,w,h,al);
  drawVeh(c,L.mode,x+100*u,y+h/2+8*u,120*u,0);
  c.textAlign='left';c.textBaseline='alphabetic';const nt=`${L.from.name} to ${L.to.name}`;fit(c,nt,700,46*u,w-225*u);c.fillStyle=INK;c.fillText(nt,x+185*u,y+80*u);
  const run=legs.slice(0,o.leg).reduce((s,l)=>s+l.km,0)+L.km*o.prog;c.font=F(500,38*u);c.fillStyle='#d9261c';c.fillText(`${num(run)} ${un()} so far`,x+185*u,y+136*u);c.globalAlpha=1
 }
 if(o.seg.type==='intro'){const al=legs.length?1-clamp((o.u-.6)*4,0,1):1;if(al>0){const w=W-2*pad,h=(legs.length?250:200)*u,y=cy-h/2;card(pad,y,w,h,al);c.textAlign='center';c.textBaseline='middle';fit(c,S.title,700,104*u,w-80*u);c.fillText(S.title,W/2,y+(legs.length?104:80)*u);c.font=F(500,42*u);c.fillStyle='#d9261c';c.fillText(legs.length?`${legs.length} ${legs.length===1?'trip':'trips'}`:'Add a trip to begin',W/2,y+(legs.length?192:152)*u);c.globalAlpha=1}}
 if(o.out)recap(c,W,H,u,wide,(t-o.seg.t0))
}
function recap(c,W,H,u,wide,s){
 const x=wide?W*.54:70*u,w=wide?W-x-50*u:W-140*u,A=i=>{const a=clamp((s-1.1-i*.35)*2.5,0,1);c.globalAlpha=a;return(1-a)*30*u};
 const k=wide?Math.min(1,w/(800*u)):1,v=u*(wide?lerp(.8,1,k):1);let y=wide?H*.5-400*v:H*.565,d;
 c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle=INK;
 d=A(0);fit(c,S.title,700,66*v,w);c.fillText(S.title,x,y+60*v+d);y+=90*v;
 d=A(1);const run=TL.km*soft(clamp((s-1.4)/1.6,0,1)),big=num(run),full=num(TL.km);const fs=fit(c,full,700,180*v,w*(wide?1:.72));c.fillStyle='#b81d14';c.fillText(big,x,y+150*v+d);const bw=c.measureText(full).width;
 c.fillStyle=INK;const lap=TL.km/40030,lt=lap>=1?`${lap.toFixed(1)} times around the world`:`${Math.max(1,Math.round(lap*100))}% of the way around the world`;
 if(wide||bw+160*v>w){c.font=F(600,38*v);fit(c,`${un()}, ${lt}`,600,38*v,w);c.fillText(`${un()}, ${lt}`,x,y+205*v+d)}else{c.font=F(700,56*v);c.fillText(un(),x+bw+18*v,y+150*v+d);c.font=F(500,38*v);c.fillText(lt,x,y+205*v+d)}
 y+=245*v;d=A(2);
 [[TL.countries,TL.countries===1?'country':'countries'],[TL.cities,TL.cities===1?'city':'cities'],[TL.legs.length,TL.legs.length===1?'trip':'trips']].forEach(([n,t],i)=>{const q=x+i*w/3;c.font=F(700,84*v);c.fillText(n,q,y+72*v+d);fit(c,t,500,36*v,w/3-12*v);c.fillText(t,q,y+114*v+d)});
 y+=155*v;d=A(3);
 const ms=Object.entries(TL.by).sort((a,b)=>b[1]-a[1]);
 const lx=TL.longest,rows=ms.slice(0,wide?3:4),mx=ms[0][1]||1;
 rows.forEach(([m,km],i)=>{const q=y+i*46*v+d;c.font=F(600,32*v);c.fillStyle=INK;c.fillText(MODES[m],x,q+28*v);const n=`${num(km)}`,nw=c.measureText(n).width,bx=x+110*v,bm=w-130*v-nw-16*v,b=Math.max(8*v,bm*km/mx);c.beginPath();c.roundRect(bx,q+4*v,b,28*v,6*v);c.fillStyle=m==='ferry'?SEA:ROUTE[m];c.fill();c.fillStyle=INK;c.fillText(n,bx+b+14*v,q+28*v)});
 y+=rows.length*46*v+20*v;d=A(4);const lg=`Longest trip: ${lx.from.name} to ${lx.to.name}`;fit(c,lg,500,36*v,w);c.fillText(lg,x,y+30*v+d);c.globalAlpha=1
}
const grat=d3.geoGraticule().step([20,20])(),cv=$('cv'),cx2=cv.getContext('2d');
const size=()=>{const[w,h]=S.fmt.split('x').map(Number),k=2/3;if(cv.width!==w*k||cv.height!==h*k){cv.width=w*k;cv.height=h*k}};
let dirty=true,last=0,onRow=-2;
function tick(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(playing&&TL){T+=dt*Number(S.speed);if(T>=TL.dur){T=TL.dur;playing=false;btn()}dirty=true}
 if(dirty&&world){dirty=false;draw(cx2,cv.width,cv.height,T);if(document.activeElement!==$('scrub')||playing)$('scrub').value=T/TL.dur*1000;
  const s=state(T),r=s.seg.type==='leg'?TL.legs[s.leg].id:null;if(r!==onRow){onRow=r;for(const li of $('list').children)li.classList.toggle('on',li.dataset.id===r)}}
 requestAnimationFrame(tick)
}
const btn=()=>$('play').textContent=playing?'Pause':T>=(TL?.dur||1)?'Replay':'Play';
const toggle=()=>{if(recording||!world)return;if(!playing&&T>=TL.dur)T=0;playing=!playing;btn();dirty=true};
$('play').onclick=toggle;cv.onclick=toggle;
$('scrub').oninput=e=>{if(recording)return;playing=false;T=e.target.value/1000*TL.dur;btn();dirty=true};

/* ---------- editor ---------- */
const icon=m=>{const k=document.createElement('canvas');k.width=156;k.height=96;const c=k.getContext('2d');drawVeh(c,m,78,m==='plane'?48:58,m==='plane'?88:112,0);k.setAttribute('aria-hidden','true');return k};
for(const m in MODES){const l=document.createElement('label'),i=document.createElement('input');i.type='radio';i.name='mode';i.value=m;i.id='m-'+m;i.checked=m==='plane';l.append(i,icon(m),MODES[m]);$('modes').append(l)}
const say=(t,err,undo)=>{const m=$('msg');m.textContent=t;m.className=err?'err':'';if(undo){const b=document.createElement('button');b.type='button';b.textContent='Undo';b.onclick=()=>{undo();say('Restored.')};m.append(b)}};
const nice=d=>{const[y,m,k]=d.split('-');return`${MON[m-1].slice(0,3)} ${+k}, ${y}`};
const today=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function render(){
 S.trips.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);build();save();onRow=-2;dirty=true;btn();
 $('count').textContent=S.trips.length?`${S.trips.length} ${S.trips.length===1?'trip':'trips'}`:'No trips yet';$('sample').hidden=!S.sample||!S.trips.length;
 $('clear').disabled=!S.trips.length;$('rec').disabled=!S.trips.length||!world||!!recording;
 const a=S.trips[0],z=S.trips.at(-1);$('back').hidden=!a||(a.from.name===z.to.name&&a.from.lat===z.to.lat);if(a)$('back').textContent=`Add a trip home to ${a.from.name}`;
 $('list').replaceChildren(...S.trips.map(t=>{const li=document.createElement('li');li.dataset.id=t.id;const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');b.textContent=`${label(t.from)} to ${label(t.to)}`;s.textContent=`${nice(t.date)}, ${num(dist(t))} ${un()}`;d.append(b,s);
  const e=document.createElement('button'),x=document.createElement('button'),r=document.createElement('div');e.textContent='Edit';x.textContent='Remove';e.setAttribute('aria-label',`Edit ${b.textContent}`);x.setAttribute('aria-label',`Remove ${b.textContent}`);r.className='row';r.style.gap='0';r.append(e,x);
  e.onclick=()=>{editing=t.id;setP('from',t.from);setP('to',t.to);$('m-'+t.mode).checked=true;$('date').value=t.date;$('ft').textContent='Edit trip';$('add').textContent='Save trip';$('cancel').hidden=false;$('ft').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});$('from').focus({preventScroll:true})};
  x.onclick=()=>{const old=[...S.trips];S.trips=S.trips.filter(q=>q.id!==t.id);if(editing===t.id)reset();render();say('Trip removed.',0,()=>{S.trips=old;render()})};
  li.append(icon(t.mode),d,r);return li}))
}
const setP=(k,p)=>{pick[k]=p;$(k).value=p?label(p):''};
function reset(){editing=null;const z=S.trips.at(-1);setP('from',z?z.to:null);setP('to',null);$('date').value=z?z.date:today();$('ft').textContent='Add a trip';$('add').textContent='Add trip';$('cancel').hidden=true}
$('cancel').onclick=reset;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
function search(q,n=8){
 const m=q.match(/^(.*?)@?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
 if(m&&Math.abs(m[2])<=90&&Math.abs(m[3])<=180)return[P(m[1].trim()||'My place',nearCC(+m[3],+m[2]),'',+m[2],+m[3])];
 const s=norm(q);if(!s)return[];const [nmq,...rest]=q.split(',').map(norm),tail=rest.join(' ');const A=[],B=[];
 for(const c of cities){if(tail&&c.k.startsWith(nmq)){if(c.full.includes(tail))(c.k===nmq?A:B).push(c)}else if(!tail){if(c.k===s)A.push(c);else if(c.k.startsWith(s))B.push(c);else if(c.full.startsWith(s))B.push(c)}if(B.length>40&&!tail&&A.length>n)break}
 return[...A.slice(0,5),...B].slice(0,n).map(c=>P(c.name,c.cc,c.adm,c.lat,c.lng))
}
const nearCC=(x,y)=>{for(const k in feats)if(k&&d3.geoContains(feats[k],[x,y]))return k;return''};
function combo(k){
 const i=$(k),u=$(k+'-l');let res=[],sel=0;
 const close=()=>{u.hidden=true;i.setAttribute('aria-expanded','false');i.removeAttribute('aria-activedescendant')},mark=()=>{[...u.children].forEach((l,n)=>l.setAttribute('aria-selected',n===sel));i.setAttribute('aria-activedescendant',`${k}-${sel}`);u.children[sel]?.scrollIntoView({block:'nearest'})};
 const choose=n=>{if(res[n]){setP(k,res[n]);close()}};
 i.oninput=()=>{pick[k]=null;res=search(i.value);sel=0;u.replaceChildren(...res.map((p,n)=>{const l=document.createElement('li'),s=document.createElement('small');l.id=`${k}-${n}`;l.setAttribute('role','option');s.textContent=' '+cname(p.cc);l.append(label(p),s);l.onpointerdown=e=>e.preventDefault();l.onclick=()=>choose(n);return l}));u.hidden=!res.length;i.setAttribute('aria-expanded',!!res.length);if(res.length)mark()};
 i.onkeydown=e=>{if(u.hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();sel=(sel+(e.key==='ArrowDown'?1:-1)+res.length)%res.length;mark()}else if(e.key==='Enter'){e.preventDefault();choose(sel)}else if(e.key==='Escape')close()};
 i.onfocus=()=>i.select();i.onblur=()=>{if(!pick[k]&&!u.hidden)choose(sel);close()}
}
combo('from');combo('to');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6),same=(a,b)=>a.lat===b.lat&&a.lng===b.lng;
$('form').onsubmit=e=>{e.preventDefault();if(recording)return say('Wait for the video to finish first.',1);
 for(const k of['from','to'])if(!pick[k]){const r=search($(k).value);if(r[0])setP(k,r[0]);else{say(cities.length?`Pick a city for "${k==='from'?'From':'To'}".`:'City search is still loading.',1);$(k).focus();return}}
 if(same(pick.from,pick.to))return say('From and To are the same place.',1);if(!$('date').value)return say('Pick a date.',1);
 const t={id:editing||uid(),date:$('date').value,from:pick.from,to:pick.to,mode:document.querySelector('[name=mode]:checked').value};
 if(editing)S.trips=S.trips.map(x=>x.id===editing?t:x);else S.trips.push(t);const was=editing;
 render();const i=TL.legs.findIndex(l=>l.id===t.id),sg=TL.segs.find(s=>s.type==='leg'&&s.i===i);playing=!reduce;T=sg.t0+(reduce?(sg.t1-sg.t0)/2:0);btn();dirty=true;reset();$('date').value=t.date;if(!was)setP('from',t.to);say(was?'Trip saved.':'Trip added.');if(!was)$('to').focus({preventScroll:true})};
$('back').onclick=()=>{if(recording)return;const a=S.trips[0],z=S.trips.at(-1);S.trips.push({id:uid(),date:z.date,from:z.to,to:a.from,mode:z.mode});render();reset();say('Trip home added. Edit it to change the date.')};
$('clear').onclick=()=>{if(recording)return;const old=[...S.trips],o=S.sample;S.trips=[];S.sample=false;T=0;playing=false;render();reset();say('All trips cleared.',0,()=>{S.trips=old;S.sample=o;render();reset()})};
$('imp').onclick=()=>{if(recording)return;const bad=[],ok=[];$('bulk').value.split('\n').forEach((l,n)=>{if(!l.trim())return;const[d,f,t,m='plane']=l.split(/[|\t]/).map(s=>s.trim()),a=f&&search(f)[0],b=t&&search(t)[0],D=new Date(d+'T12:00');if(!/^\d{4}-\d\d-\d\d$/.test(d)||isNaN(D)||!a||!b||same(a,b)||!Object.hasOwn(MODES,m.toLowerCase()))bad.push(n+1);else ok.push({id:uid(),date:d,from:a,to:b,mode:m.toLowerCase()})});
 if(ok.length){if(S.sample)S.trips=[];S.sample=false;S.trips.push(...ok);T=0;render();reset()}
 say(`${ok.length} ${ok.length===1?'trip':'trips'} added.${bad.length?` Could not read line ${bad.join(', ')}.`:''}`,bad.length)};
$('exp').onclick=async()=>{const x=S.trips.map(t=>[t.date,...[t.from,t.to].map(p=>`${p.name} @ ${p.lat}, ${p.lng}`),t.mode].join(' | ')).join('\n');try{await navigator.clipboard.writeText(x);say('Trips copied. Paste them here to restore them.')}catch{$('bulk').value=x;$('bulk').select();say('Your trips are in the box, ready to copy.')}};
$('title').value=S.title;$('title').oninput=e=>{S.title=e.target.value;build();save();dirty=true};
for(const k of['fmt','speed','unit']){$(k).value=S[k];$(k).onchange=e=>{S[k]=e.target.value;size();render()}}

/* ---------- video ---------- */
// Frames are rendered one at a time and encoded, so the file is smooth however slow the computer is.
const FPS=30;
$('rec').onclick=async()=>{
 if(recording){recording.stop=true;return}
 const fail=t=>say(t,1);if(!window.VideoEncoder||!window.Mp4Muxer)return fail('This browser cannot make videos. Try current Chrome, Edge or Safari.');
 const[W,H]=S.fmt.split('x').map(Number),base={width:W,height:H,bitrate:9e6,framerate:FPS};let cfg=null,kind='avc';
 for(const codec of['avc1.640028','avc1.4d0028','avc1.42e028','vp09.00.40.08']){try{const c={...base,codec};if((await VideoEncoder.isConfigSupported(c)).supported){cfg=c;kind=codec.startsWith('vp')?'vp9':'avc';break}}catch{}}
 if(!cfg)return fail('This browser cannot make videos. Try current Chrome, Edge or Safari.');
 const job=recording={stop:false},box=$('vidbox');box.replaceChildren();playing=false;btn();say('');
 const lock=['fmt','speed','unit','scrub','play','clear','back','add','imp','title'].map($).concat([...$('list').querySelectorAll('button')]);lock.forEach(e=>e.disabled=true);
 let enc,blob=null;
 try{
  const k=document.createElement('canvas');k.width=W;k.height=H;const c=k.getContext('2d',{willReadFrequently:true}),target=new Mp4Muxer.ArrayBufferTarget(),mux=new Mp4Muxer.Muxer({target,video:{codec:kind,width:W,height:H,frameRate:FPS},fastStart:'in-memory'});
  let bad=null;enc=new VideoEncoder({output:(a,m)=>mux.addVideoChunk(a,m),error:e=>bad=e});enc.configure(cfg);
  const sp=Number(S.speed),n=Math.ceil(TL.dur/sp*FPS);let seen=performance.now();
  for(let i=0;i<=n;i++){
   if(job.stop)break;if(bad)throw bad;
   const t=Math.min(TL.dur,i/FPS*sp);draw(c,W,H,t);const f=new VideoFrame(k,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:i%60===0});f.close();
   while(enc.encodeQueueSize>6&&!bad)await new Promise(r=>setTimeout(r,4));
   if(performance.now()-seen>120){$('rec').textContent=`Making video ${Math.round(i/n*100)}%. Stop`;T=t;dirty=true;await new Promise(r=>setTimeout(r));seen=performance.now()}
  }
  if(!job.stop){await enc.flush();if(bad)throw bad;mux.finalize();blob=new Blob([target.buffer],{type:'video/mp4'})}
 }catch(e){console.error(e);fail('The video could not be made. Try the square shape, or another browser.')}
 try{enc?.close()}catch{}
 recording=false;lock.forEach(e=>e.disabled=false);$('rec').textContent='Make video';render();if(job.stop)say('Stopped.');if(!blob)return;
 const v=document.createElement('video');v.controls=true;v.playsInline=true;v.src=URL.createObjectURL(blob);box.append(v);
 const name=`${norm(S.title).replace(/ /g,'-')||'travel-year'}.mp4`,dl=window.claude?.use?await window.claude.use('downloads'):null;
 if(dl){const b=document.createElement('button');b.className='dark';b.style.marginTop='10px';b.textContent='Save video';b.onclick=async()=>{try{await dl.save({filename:name,data:blob});say('Video saved.')}catch{fail('The video was not saved.')}};box.append(b)}
 else if(!window.claude){const a=document.createElement('a');a.href=v.src;a.download=name;a.textContent='Save video';box.append(a)}
 else{const p=document.createElement('p');p.textContent='Saving files is not available in this view. Open the page on claude.ai while signed in to save.';box.append(p)}
 say('Your video is ready.')
};

/* ---------- start ---------- */
const FIELDS=['from','to','date','bulk'];
async function start(d){
 size();render();reset();
 if(d&&d.f){FIELDS.forEach(k=>$(k).value=d.f[k]||'');pick=d.pick||pick;if(d.mode)$('m-'+d.mode).checked=true;if(S.trips.some(t=>t.id===d.editing)){editing=d.editing;$('add').textContent='Save trip';$('ft').textContent='Edit trip';$('cancel').hidden=false}}
 window.claude?.hot?.snapshot?.(()=>({f:Object.fromEntries(FIELDS.map(k=>[k,$(k).value])),pick,editing,mode:document.querySelector('[name=mode]:checked').value}));
 try{const get=async(u,n=2)=>{try{const r=await fetch(u);if(!r.ok)throw Error(u);return await r.json()}catch(e){if(!n)throw e;await new Promise(r=>setTimeout(r,600));return get(u,n-1)}};
  const cp=get('cities.json').then(a=>{cities=[...EXTRA,...a.map(c=>P(...c))];for(const c of cities){c.k=norm(c.name);c.full=norm(`${c.name} ${c.adm} ${cname(c.cc)}`)}});
  await Promise.allSettled([700,600,500].map(w=>document.fonts.load(`${w} 40px Jost`)));
  const w=await get('world.json'),o=w.objects.countries;land=topojson.merge(w,o.geometries);borders=topojson.mesh(w,o,(a,b)=>a!==b);for(const g of o.geometries)if(g.id)feats[g.id]=topojson.feature(w,g);
  world=w;$('play').disabled=false;render();if(reduce)T=TL.segs[1]?(TL.segs[1].t0+TL.segs[1].t1)/2:0;else playing=true;btn();dirty=true;await cp
 }catch(e){console.error(e);say('The map or city list did not load. Reload the page to try again.',1)}
}
requestAnimationFrame(tick);
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
}
