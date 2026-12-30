// Vector vehicles. Each draws around 0,0, about 100 units long, nose pointing right (+x).
const INK='#1c1a2b';
const poly=(c,pts,fill)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fillStyle=fill;c.fill();c.stroke()};
const rr=(c,x,y,w,h,r,fill,stroke=true)=>{c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();if(stroke)c.stroke()};
const wheel=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=INK;c.fill();c.beginPath();c.arc(x,y,r*.45,0,7);c.fillStyle='#fff';c.fill()};
const VEH={
 plane(c){ // seen from above
  poly(c,[[12,-6],[-14,-50],[-26,-50],[-12,-6]],'#dfe6ee');poly(c,[[12,6],[-14,50],[-26,50],[-12,6]],'#fff');
  poly(c,[[-36,-4],[-50,-20],[-58,-20],[-50,0],[-58,20],[-50,20],[-36,4]],'#d9261c');
  c.beginPath();c.moveTo(-50,-6);c.lineTo(30,-8);c.quadraticCurveTo(54,-7,56,0);c.quadraticCurveTo(54,7,30,8);c.lineTo(-50,6);c.closePath();c.fillStyle='#fff';c.fill();c.stroke();
  c.beginPath();c.moveTo(38,-5);c.quadraticCurveTo(47,0,38,5);c.lineWidth=4;c.strokeStyle='#0f6fb5';c.stroke()},
 train(c){ // locomotive, side on
  c.beginPath();c.moveTo(-34,-26);c.lineTo(8,-26);c.quadraticCurveTo(38,-22,46,2);c.quadraticCurveTo(48,12,38,12);c.lineTo(-34,12);c.closePath();c.fillStyle='#d9261c';c.fill();c.stroke();
  c.fillStyle='#fff';c.fillRect(-32,-1,72,5);
  rr(c,-27,-19,12,12,2,'#bfe3f7');rr(c,-10,-19,12,12,2,'#bfe3f7');poly(c,[[10,-19],[17,-18],[31,-7],[10,-7]],'#bfe3f7');
  wheel(c,-22,15,6);wheel(c,-6,15,6);wheel(c,24,15,6)},
 wagon(c){rr(c,-34,-26,68,38,5,'#fff');c.fillStyle='#d9261c';c.fillRect(-32,-1,64,5);for(const x of[-27,-10,7])rr(c,x,-19,13,12,2,'#bfe3f7');wheel(c,-20,15,6);wheel(c,20,15,6)},
 car(c){
  c.beginPath();c.moveTo(-46,10);c.lineTo(-46,-6);c.quadraticCurveTo(-45,-11,-36,-12);c.lineTo(-24,-28);c.quadraticCurveTo(-22,-31,-17,-31);c.lineTo(8,-31);c.quadraticCurveTo(13,-31,16,-28);c.lineTo(28,-12);c.quadraticCurveTo(46,-9,47,0);c.lineTo(47,10);c.closePath();c.fillStyle='#ff7a1a';c.fill();c.stroke();
  poly(c,[[-26,-12],[-17,-25],[-5,-25],[-5,-12]],'#bfe3f7');poly(c,[[1,-12],[1,-25],[9,-25],[19,-12]],'#bfe3f7');
  rr(c,40,-5,7,6,2,'#fff3b8');wheel(c,-26,11,10);wheel(c,26,11,10)},
 bus(c){rr(c,-50,-32,100,44,7,'#8b3fb0');c.fillStyle='#fff';c.fillRect(-48,-3,96,4);for(const x of[-42,-23,-4,15])rr(c,x,-24,15,14,2,'#bfe3f7');rr(c,35,-24,14,20,2,'#bfe3f7');wheel(c,-28,13,9);wheel(c,28,13,9)},
 ferry(c){rr(c,-24,-30,42,14,2,'#fff');rr(c,-34,-17,62,15,2,'#fff');for(const x of[-28,-14,0,14])rr(c,x,-13,8,7,3,'#0f6fb5',false);rr(c,-14,-46,13,16,1,'#d9261c');
  c.beginPath();c.moveTo(-48,-2);c.lineTo(54,-2);c.quadraticCurveTo(46,20,34,20);c.lineTo(-38,20);c.closePath();c.fillStyle=INK;c.fill();c.stroke();c.fillStyle='#d9261c';c.fillRect(-40,14,78,5)}
};
function drawVeh(c,kind,x,y,size,ang,flipOK=true){
 c.save();c.translate(x,y);
 if(kind==='ferry'){if(Math.cos(ang)<0)c.scale(-1,1)}
 else{c.rotate(ang);if(kind!=='plane'&&Math.cos(ang)<0)c.scale(1,-1)}
 c.scale(size/100,size/100);c.lineWidth=3;c.strokeStyle=INK;c.lineJoin='round';c.lineCap='round';VEH[kind](c);c.restore();
}
