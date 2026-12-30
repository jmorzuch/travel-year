'use strict';{
const $=i=>document.getElementById(i),RAD=Math.PI/180,KM=6371,MI=.621371;
const MODES={plane:'Plane',train:'Train',car:'Car',bus:'Bus',ferry:'Ferry',cruise:'Cruise'};
// a trip's category sets its color: name, bright color for the map, deeper color behind white text
const CATS={work:['Work','#ff3b30','#cf2318'],family:['Family','#34d65c','#1b7f3b'],vacation:['Vacation','#2f9bff','#1565c0'],rc:['RC','#c65bff','#8a2bc2']},catOf=t=>Object.hasOwn(CATS,t.cat||'')?t.cat:'vacation';
const MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const INK='#0d1b2a',GOLD='#ffd67a',KEY='travelyear.v1';
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,soft=t=>t*t*(3-2*t);
const year=new Date().getFullYear();
const P=(name,cc,adm,lat,lng)=>({name,cc,adm,lat,lng});
const NYC=P('New York City','US','NY',40.71,-74.01),LON=P('London','GB','',51.51,-.13),PAR=P('Paris','FR','',48.85,2.35),NCE=P('Nice','FR','',43.7,7.27),TYO=P('Tokyo','JP','',35.69,139.69),KYO=P('Kyoto','JP','',35.02,135.75),LAX=P('Los Angeles','US','CA',34.05,-118.24),LAS=P('Las Vegas','US','NV',36.17,-115.14);
const SAMPLE=[['02-12',NYC,LON,'plane','vacation'],['02-16',LON,PAR,'train','vacation'],['02-20',PAR,NCE,'car','vacation'],['02-25',NCE,NYC,'plane','vacation'],['06-03',NYC,LAX,'plane','work'],['06-07',LAX,LAS,'car','work'],['06-11',LAS,NYC,'plane','work'],['10-05',NYC,TYO,'plane','family'],['10-10',TYO,KYO,'train','family'],['10-16',KYO,TYO,'train','family'],['10-18',TYO,NYC,'plane','family']];
// Popular places GeoNames files under another name
const EXTRA=[P('Bali','ID','',-8.65,115.22),P('Santorini','GR','',36.42,25.43),P('Mykonos','GR','',37.45,25.33),P('Maldives','MV','',4.18,73.51),P('Maui','US','HI',20.89,-156.47),P('Queenstown','NZ','',-45.03,168.66),P('Yellowstone','US','WY',44.46,-110.83),P('Grand Canyon','US','AZ',36.06,-112.14),P('Machu Picchu','PE','',-13.16,-72.54),P('Amalfi','IT','',40.63,14.6),P('Phuket','TH','',7.89,98.4),P('Tulum','MX','',20.21,-87.47),
 // cruise stops
 P('Skagway','US','AK',59.46,-135.31),P('Glacier Bay','US','AK',58.67,-136.9),P('Port Canaveral','US','FL',28.41,-80.63),P('Grand Cayman','KY','',19.29,-81.38),P('St. Thomas','VI','',18.34,-64.93),P('St. Maarten','SX','',18.02,-63.05),P('Aruba','AW','',12.52,-70.04),P('Curaçao','CW','',12.11,-68.93),P('Bermuda','BM','',32.29,-64.78),P('Barbados','BB','',13.1,-59.61),P('St. Lucia','LC','',14.01,-60.99),P('Antigua','AG','',17.12,-61.85),P('St. Kitts','KN','',17.3,-62.72),P('Jamaica','JM','',18.41,-77.1),P('Roatán','HN','',16.32,-86.54),P('Costa Maya','MX','',18.73,-87.7),P('Labadee','HT','',19.79,-72.25),P('CocoCay','BS','',25.82,-77.94),P('Half Moon Cay','BS','',24.58,-75.95),P('Grand Turk','TC','',21.46,-71.14),P('Bora Bora','PF','',-16.5,-151.74),P('Geiranger','NO','',62.1,7.21)];

let S={title:`My ${year} in travel`,trips:[],sample:true,unit:'mi',fmt:'1080x1920',speed:'1',music:'sunny'};
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&Array.isArray(d.trips))S={...S,...d};else throw 0}catch{S.trips=SAMPLE.map(([d,from,to,mode,cat],i)=>({id:'s'+i,date:`${year}-${d}`,from,to,mode,cat}))}
const isSample=id=>/^s\d+$/.test(id);
S.trips.forEach(t=>{if(!t.cat)t.cat=isSample(t.id)?SAMPLE[t.id.slice(1)]?.[4]||'vacation':'vacation'});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
let cities=[],townsReady=false,world=null,feats={},TL=null,T=0,playing=false,recording=false,editing=null,pick={from:null,to:null};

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
  else if(a<.6){const w=(SHIP[t.mode]?Math.sin(Math.PI*s)*.1:Math.sin(2*Math.PI*s)*(t.mode==='train'?.035:.06))*a/RAD;p[0]+=-dy/L*w/cosl(p[1]);p[1]+=dx*cosl(t.from.lat)/L*w}
  pts.push([p[0],p[1],h])}
 return{a,pts,f}
}
const at=(g,s)=>{const x=clamp(s,0,1)*(g.pts.length-1),i=Math.min(g.pts.length-2,x|0),k=x-i,A=g.pts[i],B=g.pts[i+1];let d=B[0]-A[0];d=(d+540)%360-180;return[A[0]+d*k,lerp(A[1],B[1],k),lerp(A[2],B[2],k)]};

/* ---------- timeline ---------- */
function build(){
 const trips=[...S.trips].sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0),segs=[];let t=0;
 const legs=trips.map(x=>{const g=legGeom(x);return{...x,g,km:g.a*KM,z:clamp(1.15/Math.max(g.a,.001),1,45)}});
 const raw=legs.reduce((s,l)=>s+clamp(1.7+l.g.a*1.5,1.9,4.2)+.9,0),k=raw>80?80/raw:1;
 const push=(type,d,x={})=>{segs.push({type,t0:t,t1:t+=d,...x})};
 push('intro',legs.length?2.4:1);
 legs.forEach((l,i)=>{if(i){const far=d3.geoDistance(ll(legs[i-1].to),ll(l.from));push('gap',(far>.01?1.5:.9)*k,{i,far})}push('leg',clamp(1.7+l.g.a*1.5,1.9,4.2)*k,{i})});
 const legsEnd=t;if(legs.length)push('outro',7.5);
 const by={},cats={},ct=new Set(),co=new Set();legs.forEach(l=>{const k=catOf(l),b=by[l.mode]??={km:0,c:{}};b.km+=l.km;b.c[k]=(b.c[k]||0)+l.km;cats[k]=(cats[k]||0)+1;for(const p of[l.from,l.to]){ct.add(p.name+p.lat);if(p.cc)co.add(p.cc)}});
 TL={legs,segs,dur:t,legsEnd,km:legs.reduce((s,l)=>s+l.km,0),by,cats,cities:ct.size,countries:co.size,longest:legs.reduce((m,l)=>!m||l.km>m.km?l:m,null)};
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
let globe=null,far=null,polys=[],lines=[];
// Each outline is stored with a bounding circle, so frames only trace what the camera can see.
const cap=g=>{const p=g.coordinates.flat(g.type==='Polygon'?1:0),c=d3.geoCentroid(g);let m=0;for(const q of p)m=Math.max(m,d3.geoDistance(c,q));return{g,c,m}};
function outlines(w,w2){
 const o=w.objects.countries,o2=w2.objects.countries;
 for(const g of o.geometries){const f=topojson.feature(w,g).geometry;if(!f)continue;for(const p of f.type==='Polygon'?[f.coordinates]:f.coordinates)polys.push({...cap({type:'Polygon',coordinates:p}),cc:g.id})}
 lines=topojson.mesh(w,o,(a,b)=>a!==b).coordinates.map(l=>cap({type:'LineString',coordinates:l}));
 far={land:topojson.merge(w2,o2.geometries),borders:topojson.mesh(w2,o2,(a,b)=>a!==b),by:{}};for(const g of o2.geometries)if(g.id)far.by[g.id]=topojson.feature(w2,g)
}
const mk=document.createElement('canvas'),mc=mk.getContext('2d');
function draw(c,W,H,t){
 if(!TL||!world)return;const o=state(t),{legs}=TL,u=Math.min(W,H)/1080,wide=W/H>.9;
 let cx=W/2,cy=H*.53,R=.45*Math.min(W,H);
 if(wide)R=.4*H;
 if(o.out){const e=o.out;cx=lerp(cx,wide?W*.27:W/2,e);cy=lerp(cy,wide?H*.5:H*.32,e);R=lerp(R,wide?Math.min(W*.225,H*.41):W*.4,e)}
 const r=R*o.z;
 const pr=d3.geoOrthographic().rotate([-o.c[0],-o.c[1]]).scale(r).translate([cx,cy]).clipAngle(90).precision(.4).clipExtent([[-20,-20],[W+20,H+20]]);
 const seen=new Set();
 legs.forEach((l,i)=>{if(i<=o.leg||(!i&&o.leg<0))seen.add(l.from.cc);if(i<o.leg||(i===o.leg&&o.prog>.97))seen.add(l.to.cc)});
 // The coastline is drawn fresh each frame and handed to the shader, so shores stay sharp at any zoom.
 const pLand=new Path2D(),pSeen=new Path2D(),pLine=new Path2D(),into=p=>d3.geoPath(pr,p);
 if(o.z<2.2){into(pLand)(far.land);into(pLine)(far.borders);const f=into(pSeen);for(const s of seen)if(far.by[s])f(far.by[s])}
 else{const v=Math.asin(Math.min(1,Math.hypot(W/2+Math.abs(cx-W/2),H/2+Math.abs(cy-H/2))/r))+.02,vis=p=>d3.geoDistance(p.c,o.c)<v+p.m,a=into(pLand),b=into(pSeen),l=into(pLine);for(const p of polys)if(vis(p)){a(p.g);if(seen.has(p.cc))b(p.g)}for(const p of lines)if(vis(p))l(p.g)}
 let gc=null;
 if(globe){if(mk.width!==W||mk.height!==H){mk.width=W;mk.height=H}mc.globalCompositeOperation='source-over';mc.fillStyle='#000';mc.fillRect(0,0,W,H);mc.fillStyle=mc.strokeStyle='#f00';mc.fill(pLand);if(o.z>=2.2){mc.lineWidth=1;mc.stroke(pLand)}
  mc.globalCompositeOperation='lighter';mc.fillStyle='#0f0';mc.fill(pSeen);gc=globe(W,H,cx,cy,r,o.c[0],o.c[1],o.z,t,mk)}
 if(gc)c.drawImage(gc,0,0,W,H);
 else{ // no WebGL: a plain painted globe
  const s=c.createLinearGradient(0,0,0,H);s.addColorStop(0,'#04101c');s.addColorStop(1,'#0b3444');c.fillStyle=s;c.fillRect(0,0,W,H);
  const g=c.createRadialGradient(cx-r*.35,cy-r*.4,0,cx,cy,r);g.addColorStop(0,'#1c86ad');g.addColorStop(1,'#07304f');c.fillStyle=g;c.beginPath();c.arc(cx,cy,r,0,7);c.fill();
  c.fillStyle='#7d9560';c.fill(pLand);c.fillStyle='#d9a94e';c.fill(pSeen)}
 c.lineJoin='round';c.strokeStyle='rgba(255,255,255,.26)';c.lineWidth=(o.z>2?1.8:1)*u;c.stroke(pLine);
 c.strokeStyle='rgba(255,205,110,.22)';c.lineWidth=(o.z>2?9:5)*u;c.stroke(pSeen);c.strokeStyle='rgba(255,226,160,.9)';c.lineWidth=(o.z>2?2.2:1.4)*u;c.stroke(pSeen);
 // lifted points, for flights that arc above the surface
 const l0=o.c[0]*RAD,s0=Math.sin(o.c[1]*RAD),c0=Math.cos(o.c[1]*RAD);
 const pj=(p,h=p[2]||0)=>{const a=p[1]*RAD,d=p[0]*RAD-l0,ca=Math.cos(a),x=ca*Math.sin(d),y=c0*Math.sin(a)-s0*ca*Math.cos(d),z=s0*Math.sin(a)+c0*ca*Math.cos(d),k=1+h;return[cx+r*k*x,cy-r*k*y,z>0||k*Math.hypot(x,y)>1]};
 const trace=(l,s,flat)=>{c.beginPath();let on=false;const n=72,m=Math.max(1,Math.ceil(s*n));for(let i=0;i<=m;i++){const p=at(l.g,Math.min(s,i/n)),q=flat?pj(p,0):pj(p);if(!q[2]){on=false;continue}on?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]);on=true}};
 const st=(col,lw,al=1,dash=[])=>{c.globalAlpha=al;c.setLineDash(dash);c.lineWidth=lw;c.strokeStyle=col;c.stroke();c.setLineDash([]);c.globalAlpha=1};
 c.lineCap='round';
 legs.forEach((l,i)=>{if(i>o.leg)return;const s=i===o.leg?o.prog:1;if(s<=0)return;const now=i===o.leg&&!o.out,f=now?1:.66,col=CATS[catOf(l)][1];
  if(l.mode==='plane'&&!o.out){trace(l,s,true);st('#000814',7*u*f,.2)}
  trace(l,s);st(col,30*u*f,.13);st(col,17*u*f,.24);
  if(SHIP[l.mode])st('#fff',6*u*f,1,[4*u,17*u*f]);
  else if(l.mode==='train'){st('#0d1b2a',11*u*f,.9);c.lineCap='butt';st(col,6.5*u*f,1,[13*u*f,9*u*f]);c.lineCap='round'}
  else{st(l.mode==='plane'?col:'#0d1b2a',l.mode==='plane'?8*u*f:12*u*f,l.mode==='plane'?1:.75);if(l.mode==='plane')st('#fff',3*u*f,.85);else st(col,7*u*f)}});
 const dots=new Map();legs.forEach((l,i)=>{if(i<=o.leg||(!i))dots.set(l.from.name+l.from.lat,l.from);if(i<=o.leg)dots.set(l.to.name+l.to.lat,l.to)});
 const disc=(x,y,q,f,al=1)=>{c.globalAlpha=al;c.beginPath();c.arc(x,y,q*u,0,7);c.fillStyle=f;c.fill();c.globalAlpha=1};
 for(const p of dots.values()){const q=pj(ll(p),0);if(!q[2])continue;const k=o.out?.62:1;disc(q[0],q[1],25*k,GOLD,.16);disc(q[0],q[1],16*k,GOLD,.3);disc(q[0],q[1],10.5*k,'#fff');disc(q[0],q[1],6*k,'#f0473a')}
 const nm=(p,al)=>{const q=pj(ll(p),0);if(!q[2]||al<=0)return;c.globalAlpha=al;c.font=F(600,36*u);const w=c.measureText(p.name).width/2+20*u,h=54*u,x=w*2<W-40*u?clamp(q[0],w+20*u,W-w-20*u):q[0],y=q[1]+24*u;c.fillStyle='rgba(6,20,34,.74)';c.beginPath();c.roundRect(x-w,y,w*2,h,h/2);c.fill();c.lineWidth=1.5*u;c.strokeStyle='rgba(255,255,255,.35)';c.stroke();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(p.name,x,y+h*.53);c.globalAlpha=1};
 const L=legs[o.leg];
 if(o.seg.type==='leg'){
  const s=o.prog,q=pj(at(L.g,s)),pop=clamp(Math.min(o.u,1-o.u)*9,.35,1),size=185*u*pop,len=Math.max(1,r*L.g.a);
  const ang=x=>{const a=pj(at(L.g,clamp(x-.012,0,.976))),b=pj(at(L.g,clamp(x+.012,.024,1)));return Math.atan2(b[1]-a[1],b[0]-a[0])};
  // arrival ring spreads from the destination as the vehicle gets there
  const e=clamp((o.u-.82)/.18,0,1),z=pj(ll(L.to),0);if(e&&z[2]){c.beginPath();c.arc(z[0],z[1],(14+75*e)*u,0,7);st(GOLD,5*u*(1-e)+.1,1-e)}
  if(L.mode==='plane'){
   const g=pj(at(L.g,s),0);if(g[2]){c.save();c.translate(g[0]+size*.05,g[1]+size*.1);c.rotate(ang(s));c.fillStyle='#000814';for(const[a,b,al]of[[.5,.13,.16],[.4,.08,.2]]){c.globalAlpha=al;c.beginPath();c.ellipse(0,0,size*a,size*b,0,0,7);c.fill()}c.restore()}
   const n=16,span=Math.min(s,.24),nx=ang(s)+Math.PI/2;for(const side of[-1,1])for(let i=0;i<n;i++){const a=pj(at(L.g,s-span*(1-i/n))),b=pj(at(L.g,s-span*(1-(i+1)/n)));if(!a[2]||!b[2])continue;const ox=Math.cos(nx)*size*.13*side,oy=Math.sin(nx)*size*.13*side;c.beginPath();c.moveTo(a[0]+ox,a[1]+oy);c.lineTo(b[0]+ox,b[1]+oy);c.lineCap='butt';st('#fff',(9-5*i/n)*u,.5*(i/n)**1.6)}c.lineCap='round'}
  if(SHIP[L.mode]&&q[2]){const a=ang(s),d=Math.cos(a)<0?-1:1;for(let i=1;i<6;i++){c.beginPath();c.ellipse(q[0]-d*(size*.3+i*17*u),q[1]+size*.17,(16+i*7)*u,(4+i*1.4)*u,0,0,7);st('#fff',3*u,.55-i*.09)}}
  if(L.mode==='train')for(const k of[3,2,1]){const b=s-k*size*.7/len;if(b>0){const w=pj(at(L.g,b));if(w[2])drawVeh(c,'wagon',w[0],w[1],size,ang(b))}}
  if(q[2])drawVeh(c,L.mode,q[0],q[1]+(SHIP[L.mode]?Math.sin(t*5)*4*u-10*u:0),size,ang(s)+(L.mode==='plane'?Math.sin(t*1.7)*.025:0));
  nm(L.from,1);nm(L.to,1)
 }else if(o.seg.type==='gap')nm(L.to,1);
 // cards
 const soft=(f,al)=>{c.save();c.globalAlpha=al;c.shadowColor='rgba(0,8,20,.5)';c.shadowBlur=34*u;c.shadowOffsetY=12*u;f();c.fill();c.restore();c.globalAlpha=al};
 const tall=H/W>1.4,pad=60*u,top=(tall?110:44)*u;
 if(o.leg>=0&&o.out<1){
  const al=1-clamp(o.out*2.5,0,1),d=L.date.split('-'),mt=`${MON[d[1]-1]} ${d[0]}`;
  c.globalAlpha=al;c.font=F(600,46*u);const mw=c.measureText(mt).width+76*u;c.beginPath();c.roundRect(W/2-mw/2,top,mw,88*u,44*u);c.fillStyle='rgba(6,20,34,.74)';c.fill();c.lineWidth=2*u;c.strokeStyle='rgba(255,255,255,.35)';c.stroke();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';c.fillText(mt,W/2,top+47*u);
  // a travel ticket: vehicle on the stub, trip on the body
  const w=Math.min(W-2*pad,960*u),h=206*u,x=(W-w)/2,y=H-h-(tall?230:44)*u,sx=x+232*u,n=17*u,q=26*u,[cn,col,deep]=CATS[catOf(L)];
  const tk=()=>{c.beginPath();c.moveTo(x+q,y);c.lineTo(sx-n,y);c.arc(sx,y,n,Math.PI,0,true);c.lineTo(x+w-q,y);c.arcTo(x+w,y,x+w,y+q,q);c.lineTo(x+w,y+h-q);c.arcTo(x+w,y+h,x+w-q,y+h,q);c.lineTo(sx+n,y+h);c.arc(sx,y+h,n,0,Math.PI,true);c.lineTo(x+q,y+h);c.arcTo(x,y+h,x,y+h-q,q);c.lineTo(x,y+q);c.arcTo(x,y,x+q,y,q);c.closePath();c.fillStyle='#fffdf8'};
  soft(tk,al);c.save();tk();c.clip();c.fillStyle=col;c.globalAlpha=al*.26;c.fillRect(x,y,sx-x,h);c.restore();c.globalAlpha=al;
  c.beginPath();c.moveTo(sx,y+n+8*u);c.lineTo(sx,y+h-n-4*u);c.setLineDash([3*u,12*u]);c.lineWidth=4*u;c.strokeStyle='rgba(13,27,42,.35)';c.stroke();c.setLineDash([]);
  drawVeh(c,L.mode,x+116*u,y+h/2+(L.mode==='plane'?0:8*u),165*u,0);
  const bx=sx+40*u,bw=x+w-bx-40*u;c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=INK;const nt=`${L.from.name} to ${L.to.name}`;fit(c,nt,700,48*u,bw);c.fillText(nt,bx,y+76*u);
  const run=legs.slice(0,o.leg).reduce((s,l)=>s+l.km,0)+L.km*o.prog;c.font=F(500,37*u);c.fillStyle='#4a4757';c.fillText(`${num(run)} ${un()} so far`,bx,y+126*u);
  c.font=F(600,32*u);const tw=c.measureText(cn).width+40*u;c.fillStyle=deep;c.beginPath();c.roundRect(x+w-40*u-tw,y+91*u,tw,48*u,24*u);c.fill();c.fillStyle='#fff';c.textBaseline='middle';c.fillText(cn,x+w-20*u-tw,y+117*u);c.textBaseline='alphabetic';
  c.fillStyle='rgba(13,27,42,.13)';c.beginPath();c.roundRect(bx,y+156*u,bw,9*u,5*u);c.fill();c.fillStyle=deep;c.beginPath();c.roundRect(bx,y+156*u,Math.max(9*u,bw*(run/(TL.km||1))),9*u,5*u);c.fill();c.globalAlpha=1
 }
 if(o.seg.type==='intro'){const al=legs.length?1-clamp((o.u-.6)*4,0,1):1;if(al>0){const y=cy;c.globalAlpha=al*.62;const g=c.createLinearGradient(0,y-230*u,0,y+230*u);g.addColorStop(0,'rgba(3,14,26,0)');g.addColorStop(.3,'rgba(3,14,26,1)');g.addColorStop(.7,'rgba(3,14,26,1)');g.addColorStop(1,'rgba(3,14,26,0)');c.fillStyle=g;c.fillRect(0,y-230*u,W,460*u);c.globalAlpha=al;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';fit(c,S.title,700,122*u,W-2*pad);c.fillText(S.title,W/2,y-22*u);c.font=F(500,46*u);c.fillStyle=GOLD;c.fillText(legs.length?`${legs.length} ${legs.length===1?'trip':'trips'}`:'Add a trip to begin',W/2,y+76*u);c.globalAlpha=1}}
 if(o.out)recap(c,W,H,u,wide,(t-o.seg.t0))
}
function recap(c,W,H,u,wide,s){
 const x=wide?W*.54:70*u,w=wide?W-x-50*u:W-140*u,A=i=>{const a=clamp((s-1.1-i*.35)*2.5,0,1);c.globalAlpha=a;return(1-a)*30*u};
 const k=wide?Math.min(1,w/(800*u)):1,v=u*(wide?lerp(.8,1,k):1);let y=wide?H*.5-400*v:H*.565,d;
 c.textBaseline='alphabetic';c.textAlign='left';c.fillStyle='#fff';
 d=A(0);fit(c,S.title,700,66*v,w);c.fillText(S.title,x,y+60*v+d);y+=90*v;
 d=A(1);const run=TL.km*soft(clamp((s-1.4)/1.6,0,1)),big=num(run),full=num(TL.km);const fs=fit(c,full,700,180*v,w*(wide?1:.72));c.fillStyle=GOLD;c.fillText(big,x,y+150*v+d);const bw=c.measureText(full).width;
 c.fillStyle='#fff';const lap=TL.km/40030,lt=lap>=1?`${lap.toFixed(1)} times around the world`:`${Math.max(1,Math.round(lap*100))}% of the way around the world`;
 if(wide||bw+160*v>w){c.font=F(600,38*v);fit(c,`${un()}, ${lt}`,600,38*v,w);c.fillText(`${un()}, ${lt}`,x,y+216*v+d)}else{c.font=F(700,56*v);c.fillText(un(),x+bw+18*v,y+150*v+d);c.font=F(500,38*v);c.fillText(lt,x,y+216*v+d)}
 y+=256*v;d=A(2);
 [[TL.countries,TL.countries===1?'country':'countries'],[TL.cities,TL.cities===1?'city':'cities'],[TL.legs.length,TL.legs.length===1?'trip':'trips']].forEach(([n,t],i)=>{const q=x+i*w/3;c.font=F(700,84*v);c.fillText(n,q,y+72*v+d);fit(c,t,500,36*v,w/3-12*v);c.fillText(t,q,y+114*v+d)});
 y+=155*v;d=A(3);
 const ms=Object.entries(TL.by).sort((a,b)=>b[1].km-a[1].km);
 const lx=TL.longest,rows=ms.slice(0,wide?3:4),mx=ms[0][1].km||1;
 // which color is which, with trip counts
 {const ks=Object.keys(CATS).filter(k=>TL.cats[k]),t=k=>`${CATS[k][0]} ${TL.cats[k]}`;c.font=F(600,34*v);const need=ks.reduce((s,k)=>s+c.measureText(t(k)).width+76*v,-40*v),z=Math.min(1,w/need);c.font=F(600,34*v*z);let q=x;for(const k of ks){c.fillStyle=CATS[k][1];c.beginPath();c.arc(q+12*v*z,y+17*v+d,12*v*z,0,7);c.fill();c.fillStyle='#fff';c.fillText(t(k),q+36*v*z,y+29*v+d);q+=c.measureText(t(k)).width+76*v*z}}
 y+=52*v;
 rows.forEach(([m,{km,c:part}],i)=>{const q=y+i*42*v+d;c.font=F(600,32*v);c.fillStyle='#fff';c.fillText(MODES[m],x,q+28*v);const n=`${num(km)}`,nw=c.measureText(n).width,bx=x+110*v,bm=w-130*v-nw-16*v,b=Math.max(8*v,bm*km/mx);c.save();c.beginPath();c.roundRect(bx,q+4*v,b,28*v,6*v);c.clip();let px=bx;for(const k in CATS)if(part[k]){const pw=b*part[k]/(km||1);c.fillStyle=CATS[k][1];c.fillRect(px,q+4*v,pw+1,28*v);px+=pw}c.restore();c.fillStyle='#fff';c.fillText(n,bx+b+14*v,q+28*v)});
 y+=rows.length*42*v+16*v;d=A(4);const lg=`Longest trip: ${lx.from.name} to ${lx.to.name}`;fit(c,lg,500,36*v,w);c.fillText(lg,x,y+30*v+d);c.globalAlpha=1
}
const cv=$('cv'),cx2=cv.getContext('2d');
const size=()=>{const[w,h]=S.fmt.split('x').map(Number),k=2/3;if(cv.width!==w*k||cv.height!==h*k){cv.width=w*k;cv.height=h*k}};
/* ---------- music ---------- */
// While a tune plays it is the clock, so picture and sound can't drift apart. Sound starts only after the person presses something that plays.
const tunes={};let AC=null,song=null;
const tune=async k=>{const x=tunes[k]??={};x.p??=makeTune(k).then(b=>x.b=b).catch(e=>{x.p=null;throw e});return x.p};
const wake=()=>{try{AC??=new AudioContext();AC.resume()}catch(e){console.error(e)}};
const hush=()=>{if(!song)return;const{n,g}=song;song=null;const t=AC.currentTime;g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.012);n.stop(t+.08)};
// one looping player, from `pos` seconds in, fading out as the animation ends
function player(A,b,at,pos,total){const n=A.createBufferSource(),g=A.createGain(),fade=Math.min(2.5,total/3);n.buffer=b;n.loop=true;n.connect(g);g.connect(A.destination);
 const v=clamp((total-pos)/fade,0,1);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+.02);if(total-pos>fade)g.gain.setValueAtTime(1,at+total-pos-fade);g.gain.linearRampToValueAtTime(0,at+Math.max(.03,total-pos));n.start(at,pos%b.duration);return{n,g}}
const songId=()=>S.music+S.speed+'/'+TL.dur;
// is the current tune still the right one, in the right place? a scrub or an edit moves T, and then it has to restart
const inStep=()=>song&&song.id===songId()&&song.T===T&&AC.state==='running';
function follow(){
 if(!AC)return;const k=S.music;if(!playing||recording||!tunesOk(k)||document.hidden)return hush();
 if(AC.state!=='running')return;const b=tunes[k]?.b;if(!b){hush();if(!tunes[k]?.p)tune(k).catch(e=>{console.error(e);S.music='none';$('music').value='none';say('The music could not be played in this browser.',1)});return}
 const sp=Number(S.speed),pos=T/sp,total=TL.dur/sp,now=AC.currentTime;
 if(inStep())return;
 hush();if(total-pos>.1)song={...player(AC,b,now,pos,total),id:songId(),pos,at:now,T}
}
const tunesOk=k=>Object.hasOwn(TUNES,k||'');
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});
let dirty=true,last=0,onRow=-2;
function tick(now){
 const dt=Math.min(.1,(now-last)/1000);last=now;
 if(playing&&TL){if(inStep())T=song.T=Math.max(T,(song.pos+AC.currentTime-song.at)*Number(S.speed));else T+=dt*Number(S.speed);if(T>=TL.dur){T=TL.dur;playing=false;btn()}dirty=true}
 follow();
 if(dirty&&world){dirty=false;draw(cx2,cv.width,cv.height,T);if(document.activeElement!==$('scrub')||playing)$('scrub').value=T/TL.dur*1000;
  const s=state(T),r=s.seg.type==='leg'?TL.legs[s.leg].id:null;if(r!==onRow){onRow=r;for(const li of $('list').children)li.classList.toggle('on',li.dataset.id===r)}}
 requestAnimationFrame(tick)
}
const btn=()=>$('play').textContent=playing?'Pause':T>=(TL?.dur||1)?'Replay':'Play';
const toggle=()=>{if(recording||!world)return;wake();if(!playing&&T>=TL.dur)T=0;playing=!playing;btn();dirty=true};
$('play').onclick=toggle;cv.onclick=toggle;
$('scrub').oninput=e=>{if(recording)return;playing=false;T=e.target.value/1000*TL.dur;btn();dirty=true};

/* ---------- editor ---------- */
const icon=m=>{const k=document.createElement('canvas');k.width=156;k.height=96;const c=k.getContext('2d');drawVeh(c,m,78,m==='plane'?48:54,m==='plane'?92:122,0);k.setAttribute('aria-hidden','true');return k};
for(const m in MODES){const l=document.createElement('label'),i=document.createElement('input');i.type='radio';i.name='mode';i.value=m;i.id='m-'+m;i.checked=m==='plane';l.append(i,icon(m),MODES[m]);$('modes').append(l)}
for(const k in CATS){const l=document.createElement('label'),i=document.createElement('input');i.type='radio';i.name='cat';i.value=k;i.id='c-'+k;i.checked=k==='vacation';l.style.setProperty('--c',CATS[k][2]);l.append(i,CATS[k][0]);$('cats').append(l)}
const say=(t,err,undo,to='msg')=>{const m=$(to);m.textContent=t;m.className=err?'msg err':'msg';if(undo){const b=document.createElement('button');b.type='button';b.textContent='Undo';b.onclick=()=>{undo();say('Restored.',0,null,to)};m.append(b)}};
const nice=d=>{const[y,m,k]=d.split('-');return`${MON[m-1].slice(0,3)} ${+k}, ${y}`};
const today=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
function render(){
 S.trips.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);build();save();onRow=-2;dirty=true;btn();
 $('count').textContent=S.trips.length?`${S.trips.length} ${S.trips.length===1?'trip':'trips'}`:'No trips yet';$('sample').hidden=!S.sample||!S.trips.length;
 $('clear').disabled=!S.trips.length;$('rec').disabled=!S.trips.length||!world||!!recording;
 const a=S.trips[0],z=S.trips.at(-1);$('back').hidden=!a||(a.from.name===z.to.name&&a.from.lat===z.to.lat);if(a)$('back').textContent=`Add a trip home to ${a.from.name}`;
 $('list').replaceChildren(...S.trips.map(t=>{const li=document.createElement('li');li.dataset.id=t.id;const d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small');b.textContent=`${label(t.from)} to ${label(t.to)}`;s.textContent=`${nice(t.date)}, ${num(dist(t))} ${un()}`;
  const k=document.createElement('select');k.className='cat';k.setAttribute('aria-label',`Category for ${b.textContent}`);for(const c in CATS)k.add(new Option(CATS[c][0],c));k.value=catOf(t);k.style.background=CATS[k.value][2];k.onchange=()=>{t.cat=k.value;k.style.background=CATS[t.cat][2];build();save();dirty=true};d.append(b,s,k);
  const e=document.createElement('button'),x=document.createElement('button'),r=document.createElement('div');e.textContent='Edit';x.textContent='Remove';e.setAttribute('aria-label',`Edit ${b.textContent}`);x.setAttribute('aria-label',`Remove ${b.textContent}`);r.className='row';r.style.gap='0';r.append(e,x);
  e.onclick=()=>{editing=t.id;setP('from',t.from);setP('to',t.to);$('m-'+t.mode).checked=true;$('c-'+catOf(t)).checked=true;$('date').value=t.date;$('ft').textContent='Edit trip';$('add').textContent='Save trip';$('cancel').hidden=false;$('ft').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});$('from').focus({preventScroll:true})};
  x.onclick=()=>{const old=[...S.trips];S.trips=S.trips.filter(q=>q.id!==t.id);if(editing===t.id)reset();render();say('Trip removed.',0,()=>{S.trips=old;render()})};
  li.append(icon(t.mode),d,r);return li}))
}
const setP=(k,p)=>{pick[k]=p;$(k).value=p?label(p):''};
function reset(){editing=null;const z=S.trips.at(-1);setP('from',z?z.to:null);setP('to',null);$('date').value=z?z.date:today();$('ft').textContent='Add a trip';$('add').textContent='Add trip';$('cancel').hidden=true}
$('cancel').onclick=reset;
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f'’.]/g,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
const ST=Object.fromEntries('AL Alabama|AK Alaska|AZ Arizona|AR Arkansas|CA California|CO Colorado|CT Connecticut|DE Delaware|DC District of Columbia|FL Florida|GA Georgia|HI Hawaii|ID Idaho|IL Illinois|IN Indiana|IA Iowa|KS Kansas|KY Kentucky|LA Louisiana|ME Maine|MD Maryland|MA Massachusetts|MI Michigan|MN Minnesota|MS Mississippi|MO Missouri|MT Montana|NE Nebraska|NV Nevada|NH New Hampshire|NJ New Jersey|NM New Mexico|NY New York|NC North Carolina|ND North Dakota|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|RI Rhode Island|SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VT Vermont|VA Virginia|WA Washington|WV West Virginia|WI Wisconsin|WY Wyoming'.split('|').map(x=>[x.slice(0,2),x.slice(3)]));
/* names to search by: "harrogate tn united states" and "harrogate tennessee united states" */
const index=c=>{const n=cname(c.cc)+({US:' USA',GB:' UK'}[c.cc]||'');c.name=c.name.replace(', D.C.','');c.k=norm(c.name);c.full=norm(`${c.name} ${c.adm} ${n}`);c.alt=c.adm&&ST[c.adm]?norm(`${c.name} ${ST[c.adm]} ${n}`):c.full;return c};
function search(q,n=8){
 const m=q.match(/^(.*?)@?\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/);
 if(m&&Math.abs(m[2])<=90&&Math.abs(m[3])<=180)return[P(m[1].trim()||'My place',nearCC(+m[3],+m[2]),'',+m[2],+m[3])];
 const s=norm(q);if(!s)return[];const [nmq,...rest]=q.split(',').map(norm),tail=rest.join(' ').trim(),tw=tail.split(' '),st=tw[0];const X=[],A=[],B=[];
 for(const c of cities){if(tail&&c.k.startsWith(nmq)){const w=c.full.slice(c.k.length)+' '+c.alt.slice(c.k.length);if(tw.every(x=>w.includes(' '+x)))(c.k!==nmq?B:c.adm&&c.adm.toLowerCase()===st?X:A).push(c)}else if(!tail){if(c.k===s)A.push(c);else if(c.k.startsWith(s))B.push(c);else if(c.full.startsWith(s)||c.alt.startsWith(s))B.push(c)}if(B.length>40&&!tail&&A.length>n)break}
 return[...X,...A.slice(0,5),...B].slice(0,n).map(c=>P(c.name,c.cc,c.adm,c.lat,c.lng))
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
 for(const k of['from','to'])if(!pick[k]){const r=search($(k).value);if(r[0])setP(k,r[0]);else{say(townsReady?`Pick a city for "${k==='from'?'From':'To'}".`:'City search is still loading.',1);$(k).focus();return}}
 if(same(pick.from,pick.to))return say('From and To are the same place.',1);if(!$('date').value)return say('Pick a date.',1);
 wake();const t={id:editing&&!isSample(editing)?editing:uid(),date:$('date').value,from:pick.from,to:pick.to,mode:document.querySelector('[name=mode]:checked').value,cat:document.querySelector('[name=cat]:checked').value};
 if(editing)S.trips=S.trips.map(x=>x.id===editing?t:x);else S.trips.push(t);const was=editing;
 render();const i=TL.legs.findIndex(l=>l.id===t.id),sg=TL.segs.find(s=>s.type==='leg'&&s.i===i);playing=!reduce;T=sg.t0+(reduce?(sg.t1-sg.t0)/2:0);btn();dirty=true;reset();$('date').value=t.date;if(!was)setP('from',t.to);say(was?'Trip saved.':'Trip added.');if(!was)$('to').focus({preventScroll:true})};
$('back').onclick=()=>{if(recording)return;const a=S.trips[0],z=S.trips.at(-1);S.trips.push({id:uid(),date:z.date,from:z.to,to:a.from,mode:z.mode,cat:catOf(z)});render();reset();say('Trip home added. Edit it to change the date.')};
$('clear').onclick=()=>{if(recording)return;const old=[...S.trips],o=S.sample;S.trips=[];S.sample=false;T=0;playing=false;render();reset();say('All trips cleared.',0,()=>{S.trips=old;S.sample=o;render();reset()})};
$('imp').onclick=()=>{if(recording)return;if(!townsReady)return say('City search is still loading. Try again in a moment.',1);const bad=[],ok=[];$('bulk').value.split('\n').forEach((l,n)=>{if(!l.trim())return;const[d,f,t,m='plane',k='vacation']=l.split(/[|\t]/).map(s=>s.trim()),a=f&&search(f)[0],b=t&&search(t)[0],D=new Date(d+'T12:00');if(!/^\d{4}-\d\d-\d\d$/.test(d)||isNaN(D)||!a||!b||same(a,b)||!Object.hasOwn(MODES,m.toLowerCase())||!Object.hasOwn(CATS,k.toLowerCase()))bad.push(n+1);else ok.push({id:uid(),date:d,from:a,to:b,mode:m.toLowerCase(),cat:k.toLowerCase()})});
 if(ok.length){if(S.sample)S.trips=S.trips.filter(t=>!isSample(t.id));S.sample=false;S.trips.push(...ok);T=0;render();reset()}
 say(`${ok.length} ${ok.length===1?'trip':'trips'} added.${bad.length?` Could not read line ${bad.join(', ')}.`:''}`,bad.length)};
$('exp').onclick=async()=>{const x=S.trips.map(t=>[t.date,...[t.from,t.to].map(p=>`${p.name} @ ${p.lat}, ${p.lng}`),t.mode,catOf(t)].join(' | ')).join('\n');try{await navigator.clipboard.writeText(x);say('Trips copied. Paste them here to restore them.')}catch{$('bulk').value=x;$('bulk').select();say('Your trips are in the box, ready to copy.')}};
$('title').value=S.title;$('title').oninput=e=>{S.title=e.target.value;build();save();dirty=true};
for(const k of['fmt','speed','unit']){$(k).value=S[k];$(k).onchange=e=>{S[k]=e.target.value;size();render()}}

for(const k in TUNES)$('music').add(new Option('♪ '+TUNES[k],k));$('music').value=tunesOk(S.music)?S.music:'none';
$('music').onchange=e=>{S.music=e.target.value;save();if(S.music!=='none'&&world&&!playing)toggle();else wake()};

/* ---------- saved trips ---------- */
const SAVES='travelyear.saves',KEPT='Unsaved trips',note=(t,err,undo)=>say(t,err,undo,'savemsg');
const saves=()=>{try{const a=JSON.parse(localStorage.getItem(SAVES));return Array.isArray(a)?a.filter(x=>x&&x.name&&Array.isArray(x.trips)):[]}catch{return[]}};
const store=a=>{try{localStorage.setItem(SAVES,JSON.stringify(a));return true}catch{note('This browser could not save. Its storage may be full or turned off.',1);return false}finally{shelf()}};
const snap=name=>({name,at:Date.now(),title:S.title,unit:S.unit,fmt:S.fmt,speed:S.speed,music:S.music,trips:structuredClone(S.trips)});
const put=(a,x)=>[x,...a.filter(y=>y.name!==x.name)];
// show whatever is in S everywhere on the page
const showAll=()=>{$('title').value=S.title;for(const k of['fmt','speed','unit'])$(k).value=S[k];$('music').value=tunesOk(S.music)?S.music:'none';size();T=0;render();reset()};
function shelf(){
 const a=saves();$('noshelf').hidden=!!a.length;$('shelf').replaceChildren(...a.map(x=>{
  const li=document.createElement('li'),d=document.createElement('div'),b=document.createElement('b'),s=document.createElement('small'),w=document.createElement('div'),l=document.createElement('button'),z=document.createElement('button');
  b.textContent=x.name;s.textContent=`${x.trips.length} ${x.trips.length===1?'trip':'trips'}, saved ${new Date(x.at).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}`;d.append(b,s);w.className='row';w.style.gap='0';
  l.textContent='Load';z.textContent='Delete';l.setAttribute('aria-label',`Load ${x.name}`);z.setAttribute('aria-label',`Delete ${x.name}`);l.onclick=()=>load(x);
  z.onclick=()=>{if(recording)return;const old=saves();if(store(old.filter(y=>y.name!==x.name)))note(`Deleted "${x.name}".`,0,()=>store(put(saves(),x)))};w.append(l,z);li.append(d,w);return li}))
}
function load(x){
 if(recording)return note('Wait for the video to finish first.',1);
 const was=structuredClone(S),a=saves(),key=t=>JSON.stringify([t.title,t.trips]);let kept='';
 // trips on the map that aren't saved anywhere are set aside first, so loading never loses them
 if(!S.sample&&S.trips.length&&!a.some(y=>key(y)===key(S))){let nm=KEPT,i=1;while(a.some(y=>y.name===nm))nm=`${KEPT} ${++i}`;if(!store(put(a,snap(nm))))return;kept=` The trips you had were not saved, so they are kept as "${nm}".`}
 S={...S,title:x.title,trips:structuredClone(x.trips),sample:false};for(const k of['unit','fmt','speed','music'])if(x[k])S[k]=x[k];
 showAll();$('savename').value=x.name.startsWith(KEPT)?'':x.name;playing=!reduce&&S.trips.length>0;btn();wake();
 note(`Loaded "${x.name}".${kept}`,0,()=>{S=was;playing=false;showAll()})
}
$('saver').onsubmit=e=>{e.preventDefault();if(recording)return note('Wait for the video to finish first.',1);if(!S.trips.length)return note('Add a trip first, then save.',1);
 const name=$('savename').value.trim()||S.title.trim();if(!name)return note('Type a name for these trips.',1);
 const a=saves(),old=a.find(y=>y.name===name);if(store(put(a,snap(name)))){$('savename').value=name;note(old?`Updated "${name}".`:`Saved as "${name}".`,0,old&&(()=>store(put(saves(),old))))}};
addEventListener('storage',e=>{if(e.key===SAVES)shelf()});shelf();

/* ---------- video ---------- */
// Frames are rendered one at a time and encoded, so the file is smooth however slow the computer is.
const FPS=30;
$('rec').onclick=async()=>{
 if(recording){recording.stop=true;return}
 const fail=t=>say(t,1);if(!window.VideoEncoder||!window.Mp4Muxer)return fail('This browser cannot make videos. Try current Chrome, Edge or Safari.');
 const[W,H]=S.fmt.split('x').map(Number),base={width:W,height:H,bitrate:9e6,framerate:FPS};let cfg=null,kind='avc';
 for(const codec of['avc1.640028','avc1.4d0028','avc1.42e028','vp09.00.40.08']){try{const c={...base,codec};if((await VideoEncoder.isConfigSupported(c)).supported){cfg=c;kind=codec.startsWith('vp')?'vp9':'avc';break}}catch{}}
 if(!cfg)return fail('This browser cannot make videos. Try current Chrome, Edge or Safari.');
 // sound: AAC plays everywhere; Opus is the fallback where the browser can't write AAC
 let snd=null,note='';if(tunesOk(S.music)){if(window.AudioEncoder)for(const[codec,name]of[['mp4a.40.2','aac'],['opus','opus']]){const c={codec,sampleRate:SR,numberOfChannels:2,bitrate:160000};try{if((await AudioEncoder.isConfigSupported(c)).supported){snd={c,name};break}}catch{}}
  note=!snd?' This browser cannot add the music, so it has no sound. Chrome, Edge or Safari can.':snd.name==='opus'?' Its music may not play in every app. For the widest support, make it in Chrome, Edge or Safari on Windows, Mac or a phone.':''}
 const job=recording={stop:false},box=$('vidbox');box.replaceChildren();playing=false;btn();say('');
 const lock=['fmt','speed','unit','music','scrub','play','clear','back','add','imp','title'].map($).concat([...$('list').querySelectorAll('button')]);lock.forEach(e=>e.disabled=true);
 let enc,aen,blob=null;
 try{
  const k=document.createElement('canvas');k.width=W;k.height=H;const c=k.getContext('2d',{willReadFrequently:true}),target=new Mp4Muxer.ArrayBufferTarget(),mux=new Mp4Muxer.Muxer({target,video:{codec:kind,width:W,height:H,frameRate:FPS},...(snd?{audio:{codec:snd.name,numberOfChannels:2,sampleRate:SR}}:{}),fastStart:'in-memory'});
  let bad=null;enc=new VideoEncoder({output:(a,m)=>mux.addVideoChunk(a,m),error:e=>bad=e});enc.configure(cfg);
  const sp=Number(S.speed),n=Math.ceil(TL.dur/sp*FPS);let seen=performance.now();
  for(let i=0;i<=n;i++){
   if(job.stop)break;if(bad)throw bad;
   const t=Math.min(TL.dur,i/FPS*sp);draw(c,W,H,t);const f=new VideoFrame(k,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)});enc.encode(f,{keyFrame:i%60===0});f.close();
   while(enc.encodeQueueSize>6&&!bad)await new Promise(r=>setTimeout(r,4));
   if(performance.now()-seen>120){$('rec').textContent=`Making video ${Math.round(i/n*100)}%. Stop`;T=t;dirty=true;await new Promise(r=>setTimeout(r));seen=performance.now()}
  }
  if(!job.stop&&snd){
   const total=(n+1)/FPS,A=new OfflineAudioContext(2,Math.ceil(total*SR),SR);player(A,await tune(S.music),0,0,TL.dur/sp);const b=await A.startRendering(),L=b.getChannelData(0),R=b.getChannelData(1);
   aen=new AudioEncoder({output:(a,m)=>mux.addAudioChunk(a,m),error:e=>bad=e});aen.configure(snd.c);
   for(let i=0;i<b.length&&!bad;i+=4800){const z=Math.min(4800,b.length-i),d=new Float32Array(z*2);d.set(L.subarray(i,i+z));d.set(R.subarray(i,i+z),z);const a=new AudioData({format:'f32-planar',sampleRate:SR,numberOfFrames:z,numberOfChannels:2,timestamp:Math.round(i/SR*1e6),data:d});aen.encode(a);a.close()}
   if(bad)throw bad;await aen.flush()}
  if(!job.stop){await enc.flush();if(bad)throw bad;mux.finalize();blob=new Blob([target.buffer],{type:'video/mp4'})}
 }catch(e){console.error(e);fail('The video could not be made. Try the square shape, or another browser.')}
 try{enc?.close()}catch{}try{aen?.close()}catch{}
 recording=false;lock.forEach(e=>e.disabled=false);$('rec').textContent='Make video';render();if(job.stop)say('Stopped.');if(!blob)return;
 const v=document.createElement('video');v.controls=true;v.playsInline=true;v.src=URL.createObjectURL(blob);box.append(v);
 const name=`${norm(S.title).replace(/ /g,'-')||'travel-year'}.mp4`,dl=window.claude?.use?await window.claude.use('downloads'):null;
 if(dl){const b=document.createElement('button');b.className='dark';b.style.marginTop='10px';b.textContent='Save video';b.onclick=async()=>{try{await dl.save({filename:name,data:blob});say('Video saved.')}catch{fail('The video was not saved.')}};box.append(b)}
 else if(!window.claude){const a=document.createElement('a');a.href=v.src;a.download=name;a.textContent='Save video';box.append(a)}
 else{const p=document.createElement('p');p.textContent='Saving files is not available in this view. Open the page on claude.ai while signed in to save.';box.append(p)}
 say('Your video is ready.'+note)
};

/* ---------- start ---------- */
const FIELDS=['from','to','date','bulk'];
async function start(d){
 size();render();reset();
 if(d&&d.f){FIELDS.forEach(k=>$(k).value=d.f[k]||'');pick=d.pick||pick;if(d.mode)$('m-'+d.mode).checked=true;if(d.cat)$('c-'+d.cat).checked=true;if(S.trips.some(t=>t.id===d.editing)){editing=d.editing;$('add').textContent='Save trip';$('ft').textContent='Edit trip';$('cancel').hidden=false}}
 window.claude?.hot?.snapshot?.(()=>({f:Object.fromEntries(FIELDS.map(k=>[k,$(k).value])),pick,editing,mode:document.querySelector('[name=mode]:checked').value,cat:document.querySelector('[name=cat]:checked').value}));
 try{const get=async(u,n=2)=>{try{const r=await fetch(u);if(!r.ok)throw Error(u);return await r.json()}catch(e){if(!n)throw e;await new Promise(r=>setTimeout(r,600));return get(u,n-1)}};
  const cp=get('cities.json').then(a=>{cities=[...EXTRA,...a.map(c=>P(...c))];cities.forEach(index)});
  /* small towns: a bigger list, added in slices so the animation keeps moving */
  const towns=async()=>{try{await cp;const a=await get('towns.json');for(let i=0;i<a.length;i+=4000){cities.push(...a.slice(i,i+4000).map(c=>index(P(...c))));await new Promise(r=>setTimeout(r))}}catch(e){console.error(e)}
   townsReady=true;for(const k of['from','to'])if(document.activeElement===$(k)&&!pick[k]&&$(k).value)$(k).oninput()};
  await Promise.allSettled([700,600,500].map(w=>document.fonts.load(`${w} 40px Jost`)));
  const gp=makeGlobe().catch(e=>(console.error(e),null)),[w,w2]=await Promise.all([get('world.json'),get('world-far.json')]),o=w.objects.countries;outlines(w,w2);for(const g of o.geometries)if(g.id)feats[g.id]=topojson.feature(w,g);
  globe=await gp;world=w;$('play').disabled=false;render();if(reduce)T=TL.segs[1]?(TL.segs[1].t0+TL.segs[1].t1)/2:0;else playing=true;btn();dirty=true;await cp;towns()
 }catch(e){console.error(e);say('The map or city list did not load. Reload the page to try again.',1)}
}
requestAnimationFrame(tick);
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data);
}
