// Shaded vehicles, drawn once each to a sprite. Around 0,0, about 110 units long, nose pointing right (+x).
const EDGE='rgba(14,24,38,.75)';
const lg=(c,x0,y0,x1,y1,...st)=>{const g=c.createLinearGradient(x0,y0,x1,y1);st.forEach((s,i)=>g.addColorStop(Array.isArray(s)?s[0]:i/(st.length-1),Array.isArray(s)?s[1]:s));return g};
const shape=(c,d,fill,line=true)=>{const p=new Path2D(d);c.fillStyle=fill;c.fill(p);if(line)c.stroke(p)};
const box=(c,x,y,w,h,r,fill,line=true)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(line)c.stroke()};
const glass=(c,x,y,w,h,r=2)=>{box(c,x,y,w,h,r,lg(c,x,y,x+w*.4,y+h,'#dff3ff','#6fa9cf','#2c5677'));c.fillStyle='rgba(255,255,255,.45)';c.beginPath();c.moveTo(x+w*.15,y+h);c.lineTo(x+w*.5,y);c.lineTo(x+w*.72,y);c.lineTo(x+w*.37,y+h);c.fill()};
const wheel=(c,x,y,r)=>{const f=(q,s)=>{c.beginPath();c.arc(x,y,q,0,7);c.fillStyle=s;c.fill()};f(r,'#141a22');f(r*.68,'#39434f');f(r*.6,lg(c,x-r,y-r,x+r,y+r,'#fff','#8f9aa6'));c.strokeStyle='#4a5561';c.lineWidth=r*.12;for(let i=0;i<5;i++){const a=i*1.257;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*r*.56,y+Math.sin(a)*r*.56);c.stroke()}f(r*.16,'#39434f');c.strokeStyle=EDGE;c.lineWidth=1.3};
const bogie=(c,x)=>{box(c,x-13,11,26,5,2,'#2b333d',false);wheel(c,x-7,16,5.4);wheel(c,x+7,16,5.4)};
const VEH={
 plane(c){ // airliner from above
  const wing=s=>{c.save();c.scale(1,s);
   shape(c,'M16 5L-15 52Q-17 55 -21 55L-25 55L-13 5Z',s>0?lg(c,0,5,0,55,'#c3ced9','#eef3f7','#aebbc8'):lg(c,0,5,0,55,'#dfe7ee','#ffffff','#c9d4de'));
   shape(c,'M-14 5L-25 55L-21.5 55L-9 5Z','rgba(90,110,130,.28)',false);shape(c,'M-15 52Q-17 55 -21 55L-25 55L-24 50L-14 50Z','#e2382d',false);
   box(c,-5,18,19,8,4,lg(c,0,18,0,26,'#fff','#93a2b1'));box(c,11,18.6,3.5,6.8,2,'#33414f',false);
   box(c,-13,33,16,7,3.5,lg(c,0,33,0,40,'#fff','#93a2b1'));box(c,.5,33.6,3,5.8,2,'#33414f',false);
   shape(c,'M-38 3L-52 21L-58 21L-51 3Z',lg(c,0,3,0,21,'#ff6a5c','#c3241a'));c.restore()};
  wing(-1);wing(1);
  shape(c,'M-57 0Q-52 -6 -38 -7L32 -8Q50 -7.5 58 0Q50 7.5 32 8L-38 7Q-52 6 -57 0Z',lg(c,0,-8,0,8,'#dbe4ec','#ffffff','#f3f7fa','#a7b5c3'));
  shape(c,'M-57 0Q-52 -3 -34 -2.2L-34 2.2Q-52 3 -57 0Z','#c3241a',false);
  shape(c,'M43 -5.2Q50 -3.6 52 0Q50 3.6 43 5.2Q46 0 43 -5.2Z','#1f3448',false);
  c.fillStyle='rgba(40,70,100,.55)';for(let x=-34;x<38;x+=4.4){c.fillRect(x,-6.1,2,1.3);c.fillRect(x,4.8,2,1.3)}
 },
 train(c){ // high-speed power car
  bogie(c,-19);bogie(c,17);
  shape(c,'M-36 -27L4 -27Q28 -25 44 -4Q51 5 48 10Q46 13 38 13L-36 13Z',lg(c,0,-27,0,13,'#ffffff','#f0f4f7',[.55,'#dfe6ec'],'#9fadba'));
  shape(c,'M-36 -2L45.5 -2Q51 5 48 10Q46 13 38 13L-36 13Z',lg(c,0,-2,0,13,'#f0473a','#a81b13'),false);
  shape(c,'M-36 -4.6L43.6 -4.6L45.5 -2L-36 -2Z','#ffc84a',false);
  shape(c,'M14 -21Q28 -18 36 -8L15 -8Z',lg(c,14,-21,30,-6,'#d9f1ff','#5f9cc4','#1f4560'));
  for(const x of[-32,-20,-8])glass(c,x,-20,10,11);box(c,4,-20,7,28,2,'rgba(20,40,60,.14)');
  shape(c,'M42 3L48.6 4.5L47.5 8L43 7Z','#fff6cf');c.fillStyle='rgba(255,255,255,.75)';c.fillRect(-34,-25.4,42,1.8)},
 wagon(c){bogie(c,-21);bogie(c,21);box(c,-36,-27,72,40,5,lg(c,0,-27,0,13,'#ffffff','#f0f4f7',[.55,'#dfe6ec'],'#9fadba'));c.save();c.beginPath();c.roundRect(-36,-27,72,40,5);c.clip();c.fillStyle=lg(c,0,-2,0,13,'#f0473a','#a81b13');c.fillRect(-36,-2,72,15);c.fillStyle='#ffc84a';c.fillRect(-36,-4.6,72,2.6);c.restore();for(const x of[-31,-18,-5,8,21])glass(c,x,-20,10,11);c.fillStyle='rgba(255,255,255,.75)';c.fillRect(-32,-25.4,64,1.8)},
 car(c){
  shape(c,'M-50 9L-50 -5Q-49 -11 -38 -12L-27 -26Q-23 -31 -15 -31L6 -31Q14 -31 19 -26L31 -13Q48 -11 51 -3L52 9Q52 12 48 12L-46 12Q-50 12 -50 9Z',lg(c,0,-31,0,12,'#ffb24d','#ff8a1f',[.62,'#f06a0a'],'#a84303'));
  shape(c,'M-30 -13L-22.5 -23.5Q-20 -27 -15 -27L-7 -27L-7 -13Z',lg(c,-28,-27,-8,-12,'#e3f5ff','#6aa3c8','#27506f'));
  shape(c,'M-3 -13L-3 -27L5 -27Q12 -27 15.5 -23.5L25 -13Z',lg(c,-3,-27,20,-12,'#e3f5ff','#6aa3c8','#27506f'));
  c.strokeStyle='rgba(120,45,0,.55)';c.lineWidth=1;c.beginPath();c.moveTo(-5,-11);c.lineTo(-5,8);c.moveTo(25,-11);c.quadraticCurveTo(24,0,18,8);c.moveTo(-47,1);c.lineTo(50,1);c.stroke();
  c.fillStyle='rgba(255,255,255,.55)';c.fillRect(-36,-10.4,66,1.7);box(c,-15,-7,7,2,1,'#7a3405',false);box(c,12,-7,7,2,1,'#7a3405',false);
  c.strokeStyle=EDGE;c.lineWidth=1.3;shape(c,'M43 -8Q50 -7 51 -2L44 -3Z','#fff7d6');box(c,-50.5,-6,5,5,1.5,'#d3221a');box(c,-52,7,105,4,2,'#38414b',false);
  for(const x of[-28,29]){c.beginPath();c.arc(x,11,13,Math.PI,0);c.fillStyle='#1c232b';c.fill();wheel(c,x,12,10.5)}},
 bus(c){box(c,-54,-35,108,47,8,lg(c,0,-35,0,12,'#c58af0','#9a4fd0',[.6,'#7d36b3'],'#4f1d78'));
  c.fillStyle='#fff';c.globalAlpha=.9;c.beginPath();c.moveTo(-54,2);c.quadraticCurveTo(-10,-10,54,-3);c.lineTo(54,1);c.quadraticCurveTo(-10,-5,-54,7);c.fill();c.globalAlpha=1;
  for(const x of[-49,-31,-13,5])glass(c,x,-28,16,16,2.5);glass(c,40,-28,12,20,3);box(c,24,-28,13,37,2,lg(c,24,-28,37,9,'#cfeaff','#5d93b8','#2c5677'));c.beginPath();c.moveTo(30.5,-28);c.lineTo(30.5,9);c.stroke();
  c.fillStyle='rgba(255,255,255,.6)';c.fillRect(-46,-33.4,92,1.7);box(c,49,1,5,5,1.5,'#fff7d6');box(c,-54.5,0,4,6,1.5,'#d3221a');for(const x of[-31,11]){c.beginPath();c.arc(x,12,12,Math.PI,0);c.fillStyle='#1c232b';c.fill();wheel(c,x,13,9.5)}},
 ferry(c){box(c,-19,-52,15,19,2,lg(c,-19,0,-4,0,'#ff6a5c','#d3281e','#8f150e'));c.fillStyle='#fff';c.fillRect(-18.3,-46,13.6,4);
  box(c,12,-41,20,10,2,lg(c,0,-41,0,-31,'#fff','#cbd6df'));glass(c,15,-39,15,5,1);
  box(c,-30,-33,60,14,3,lg(c,0,-33,0,-19,'#ffffff','#d2dce4'));box(c,-42,-20,82,16,3,lg(c,0,-20,0,-4,'#ffffff','#c3ced8'));
  for(let x=-26;x<26;x+=8)glass(c,x,-29,5.5,5,1);for(let x=-37;x<36;x+=9)glass(c,x,-15.5,6,6,1.5);
  shape(c,'M-55 -5L60 -5Q52 18 38 20L-42 20Q-52 18 -55 -5Z',lg(c,0,-5,0,20,'#2a6f9f','#123f63','#0a2238'));
  shape(c,'M-51 11L50.5 11Q46 19 38 20L-42 20Q-49 18.6 -51 11Z','#c3241a',false);c.fillStyle='rgba(255,255,255,.85)';c.fillRect(-52,-1,109,1.8);
  c.fillStyle='rgba(255,255,255,.9)';c.beginPath();c.moveTo(-64,21);for(let i=0;i<=12;i++)c.quadraticCurveTo(-59+i*10.4,15.5,-54+i*10.4,20);c.quadraticCurveTo(20,29,-64,21);c.fill()},
 cruise(c){ // ocean liner: stacked balcony decks, lifeboats, winged funnel, water slide
  c.translate(1,2.8);c.scale(.86,.86);
  shape(c,'M-37 -41L-33 -59L-20 -59L-17 -41Z',lg(c,-37,0,-17,0,'#3aa0e8','#1767ad','#0b3f73'));shape(c,'M-44 -56L-33 -62L-17 -62L-20 -57L-38 -54Z',lg(c,0,-62,0,-54,'#ffd75e','#f0a51c'));
  c.fillStyle='#fff';c.fillRect(-34.6,-50,16.2,2.6);
  c.strokeStyle='#ff7a3d';c.lineWidth=2.6;c.beginPath();c.moveTo(-9,-41);c.bezierCurveTo(-12,-56,3,-55,1,-48);c.bezierCurveTo(-1,-43,11,-44,10,-39);c.stroke();c.strokeStyle=EDGE;c.lineWidth=1.3;
  shape(c,'M23 -39L25 -49L29 -49L31 -39Z',lg(c,0,-49,0,-39,'#fff','#cbd6df'));c.beginPath();c.arc(27,-52.5,4.4,0,7);c.fillStyle=lg(c,23,-57,31,-48,'#fff','#b9c7d3');c.fill();c.stroke();
  shape(c,'M-46 -39L31 -39L36 -32L-48 -32Z',lg(c,0,-39,0,-32,'#ffffff','#d5dfe7'));
  shape(c,'M-50 -32L37 -32L43 -23L-52 -23Z',lg(c,0,-32,0,-23,'#ffffff','#d5dfe7'));
  shape(c,'M-53 -23L44 -23L49 -13L-54 -13Z',lg(c,0,-23,0,-13,'#ffffff','#cbd6df'));
  shape(c,'M25 -37.4L30.4 -37.4L34 -33.2L25 -33.2Z','#1f4e72',false);
  for(const[y,x0,x1]of[[-37.4,-42,22],[-30.2,-47,34],[-20.8,-50,40]])for(let x=x0;x<x1;x+=6.2){c.fillStyle=lg(c,x,y,x,y+5,'#8cc3e6','#27587d');c.fillRect(x,y,4.6,4.6);c.fillStyle='rgba(255,255,255,.8)';c.fillRect(x,y+2.9,4.6,.8)}
  for(let x=-42;x<34;x+=15)box(c,x,-14.4,11,4.4,2.2,lg(c,0,-14.4,0,-10,'#ffb14a','#e86a12'));
  shape(c,'M-57 -10L50 -10L66 -13Q58 14 44 20L-46 20Q-56 16 -57 -10Z',lg(c,0,-12,0,20,'#ffffff','#eef3f7',[.6,'#cfdae3'],'#9fb0be'));
  shape(c,'M-56.6 4L56.6 4Q51 16 44 20L-46 20Q-55 16 -56.6 4Z',lg(c,0,4,0,20,'#1d6fb8','#0a3157'),false);c.fillStyle='#ffc84a';c.fillRect(-56.6,2.2,114,1.9);
  c.fillStyle='#2c5677';for(let x=-50;x<48;x+=5.6){c.beginPath();c.arc(x,-4,1.25,0,7);c.fill()}
  c.fillStyle='rgba(255,255,255,.92)';c.beginPath();c.moveTo(-66,21);for(let i=0;i<=12;i++)c.quadraticCurveTo(-61+i*10.6,15.5,-56+i*10.6,20);c.quadraticCurveTo(20,29,-66,21);c.fill()}
};
const SHIP={ferry:1,cruise:1};
const SPR={},SK=4;
function sprite(k){
 if(SPR[k])return SPR[k];const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=a.height=b.width=b.height=150*SK;
 let c=a.getContext('2d');c.translate(75*SK,75*SK);c.scale(SK,SK);c.lineWidth=1.3;c.strokeStyle=EDGE;c.lineJoin='round';VEH[k](c);
 c=b.getContext('2d');c.shadowColor='rgba(0,8,20,.55)';c.shadowBlur=5*SK;c.shadowOffsetY=2.5*SK;c.drawImage(a,0,0);return SPR[k]=b}
function drawVeh(c,kind,x,y,size,ang){
 c.save();c.translate(x,y);
 if(SHIP[kind]){if(Math.cos(ang)<0)c.scale(-1,1)}else{c.rotate(ang);if(kind!=='plane'&&Math.cos(ang)<0)c.scale(1,-1)}
 const s=size*1.5;c.imageSmoothingQuality='high';c.drawImage(sprite(kind),-s/2,-s/2,s,s);c.restore()
}
