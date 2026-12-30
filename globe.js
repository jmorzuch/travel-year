// A realistic globe drawn by one WebGL2 fragment shader: satellite colour, relief, water, clouds, city lights, air glow, stars.
// Every frame depends only on its inputs, so playback and exported video match.
const FRAG=`#version 300 es
precision highp float;
uniform vec2 S,C;uniform float R,L0,P0,Z,T,TW;uniform sampler2D day,night,hgt,mask;out vec4 o;
const float PI=3.14159265;
float h3(vec3 p){p=fract(p*.3183099+vec3(.1,.17,.13));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+7.1;a*=.5;}return s;}
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
// smooth cubic lookup, so the imagery stays soft and not blocky up close
vec3 cub(sampler2D t,vec2 uv,float lod){
 if(lod>.01)return textureLod(t,uv,lod).rgb;
 vec2 z=vec2(textureSize(t,0)),p=uv*z-.5,f=fract(p);p-=f;
 vec2 w0=(1.-f)*(1.-f)*(1.-f)/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w2=(1.+3.*f+3.*f*f-3.*f*f*f)/6.,w3=f*f*f/6.;
 vec2 g0=w0+w1,g1=w2+w3,a=(p-.5+w1/g0)/z,b=(p+1.5+w3/g1)/z;
 return (textureLod(t,a,0.).rgb*g0.x+textureLod(t,vec2(b.x,a.y),0.).rgb*g1.x)*g0.y+(textureLod(t,vec2(a.x,b.y),0.).rgb*g0.x+textureLod(t,b,0.).rgb*g1.x)*g1.y;}
vec3 sky(vec2 px){
 float u=min(S.x,S.y);vec2 q=px/u;float y=px.y/S.y;
 vec3 c=mix(vec3(.012,.035,.075),vec3(.025,.15,.21),pow(y,1.6));
 float b=fbm(vec3(q*2.2+vec2(q.y*1.3,0),3.));c+=vec3(.03,.075,.09)*smoothstep(.45,.8,b);
 for(int i=0;i<3;i++){float n=22.+float(i)*26.;vec2 g=q*n+vec2(L0*(.7+.5*float(i)),P0)*.35+float(i)*19.,id=floor(g),f=fract(g)-.5;float h=hash(id);
  if(h>.74){vec2 k=(vec2(hash(id+7.),hash(id+13.))-.5)*.7;float d=length(f-k),s=mix(.035,.085,hash(id+3.));float tw=.75+.25*sin(T*2.+h*90.);
   c+=mix(vec3(.75,.88,1.),vec3(1.,.87,.7),hash(id+5.))*(smoothstep(s,0.,d)+.18*smoothstep(s*4.,0.,d))*tw*(1.-.22*float(i));}}
 return c;}
void main(){
 vec2 px=vec2(gl_FragCoord.x,S.y-gl_FragCoord.y),p=(px-C)/R;p.y=-p.y;float d=length(p),aa=1.5/R;
 vec3 L=normalize(vec3(-.44,.44,.78)),col;
 float near=smoothstep(1.4,4.,Z);
 if(d>1.+aa*.5||Z<2.&&d>1.-aa*2.){col=sky(px);}
 if(d<1.){
  float z=sqrt(1.-d*d);vec3 n=vec3(p,z);
  float s0=sin(P0),c0=cos(P0),sp=clamp(n.y*c0+n.z*s0,-1.,1.),cc=n.z*c0-n.y*s0,phi=asin(sp),dl=atan(n.x,cc),cp=max(cos(phi),.001);
  vec2 uv=vec2((L0+dl)/(2.*PI)+.5,.5-phi/PI);float lod=max(0.,log2(TW/(6.2832*R)/max(z,.12)));
  vec3 E=vec3(cos(dl),s0*sin(dl),-c0*sin(dl)),N=vec3(-sp*sin(dl),c0*cp+s0*sp*cos(dl),s0*cp-c0*sp*cos(dl));
  float lon=L0+dl;vec3 W=vec3(cp*cos(lon),cp*sin(lon),sp);
  vec2 m=texture(mask,px/S).rg;float shore=(textureLod(mask,px/S,3.5).r+textureLod(mask,px/S,5.).r+textureLod(mask,px/S,6.).r)/3.;
  vec3 t=cub(day,uv,lod);
  // relief
  float e=1.2/2048.*exp2(max(0.,lod-1.)),hx=cub(hgt,uv+vec2(e,0),max(0.,lod-1.)).r-cub(hgt,uv-vec2(e,0),max(0.,lod-1.)).r,hy=cub(hgt,uv-vec2(0,e),max(0.,lod-1.)).r-cub(hgt,uv+vec2(0,e),max(0.,lod-1.)).r;
  float fine=near*((fbm(W*260.)-.48)+.55*(fbm(W*1100.)-.48));
  vec3 bn=normalize(n-(E*hx+N*hy)*m.r*mix(3.2,5.5,near));
  // land
  vec3 land=pow(t,vec3(.8))*1.28;float g=dot(land,vec3(.3,.59,.11));land=mix(vec3(g),land,1.28);
  float wet=smoothstep(.0,.07,t.b-max(t.r,t.g)*.92)*(1.-smoothstep(.72,.97,shore));land=mix(land,vec3(.44,.47,.31),wet);
  land*=1.+fine*.42;land=mix(land,land*vec3(1.3,1.12,.74)+vec3(.085,.05,.0),m.g*.8);
  // water
  float dep=clamp(dot(t,vec3(.5,1.4,1.4)),0.,.6);
  vec3 sea=mix(vec3(.012,.085,.19),vec3(.03,.27,.42),dep*1.35);sea=mix(sea,vec3(.10,.56,.62),smoothstep(.12,.72,shore)*.72);
  float rip=near*(ns(vec3(W*900.+T*.25))-.5);sea*=1.+rip*.10;
  vec3 b=mix(sea,land,m.r);
  float lit=dot(bn,L),day01=smoothstep(-.16,.34,dot(n,L));
  vec3 c=b*(.34+.98*max(lit,0.))*mix(.13,1.,day01);
  vec3 H=normalize(L+vec3(0,0,1));c+=vec3(.75,.88,.95)*pow(max(dot(normalize(n+vec3(rip)*.05),H),0.),mix(46.,120.,near))*.34*(1.-m.r)*(1.-near*.85);
  // city lights on the dark side
  vec3 nt=cub(night,uv,lod);c+=vec3(1.,.74,.38)*pow(max(max(nt.r,nt.g)-.12,0.),1.15)*3.6*(1.-day01);
  // clouds, thinning out as the camera comes down
  float ca=1.-smoothstep(1.5,3.2,Z);
  if(ca>.01){vec3 q=W*2.6+vec3(T*.012,0,T*.006);vec3 wp=1.7*vec3(fbm(q+3.),fbm(q*1.2+9.),fbm(q+5.));float w=fbm(q+wp);
   float bands=.5+.5*cos(phi*7.);float cl=smoothstep(.50,.80,w+.07*bands-.02);
   float sh=smoothstep(.50,.80,fbm(q+wp+vec3(.05))+.07*bands-.02);
   c*=1.-.28*sh*ca*day01;c=mix(c,vec3(.97,.985,1.)*(.10+.95*max(dot(n,L),0.)+.12*day01),cl*ca*.74);}
  // air
  float rim=pow(1.-z,2.6);c=mix(c,vec3(.32,.70,.98)*(.18+.95*day01),rim*.75);
  c=c*(1.-near*.04);float edge=smoothstep(1.,1.-aa*1.5,d);col=mix(col,c,Z<2.?edge:1.);
 }
 if(d>=1.-aa){float g=max(d-1.,0.),s=.28+.72*smoothstep(-.7,.8,dot(normalize(p),normalize(L.xy)));col+=(vec3(.28,.66,1.)*exp(-g*15.)*.62+vec3(.5,.85,1.)*exp(-g*70.)*.45)*s*smoothstep(1.-aa,1.+aa,d);}
 col+=(hash(px)-.5)/255.*1.6;o=vec4(col,1.);
}`;
async function makeGlobe(onStep){
 const cv=document.createElement('canvas'),gl=cv.getContext('webgl2',{antialias:false,alpha:false,preserveDrawingBuffer:true});
 if(!gl)return null;
 const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
 const pg=gl.createProgram();gl.attachShader(pg,sh(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}'));gl.attachShader(pg,sh(gl.FRAGMENT_SHADER,FRAG));gl.linkProgram(pg);
 if(!gl.getProgramParameter(pg,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pg));gl.useProgram(pg);gl.bindVertexArray(gl.createVertexArray());
 const U=n=>gl.getUniformLocation(pg,n),u=Object.fromEntries(['S','C','R','L0','P0','Z','T','TW'].map(n=>[n,U(n)]));
 const max=gl.getParameter(gl.MAX_TEXTURE_SIZE);let width=0;
 const tex=async(i,url)=>{const load=async n=>{const im=new Image();im.src=url;try{await im.decode();return im}catch(e){if(!n)throw e;await new Promise(r=>setTimeout(r,600));return load(n-1)}};
  let im=await load(2);if(im.width>max){const k=document.createElement('canvas');k.width=max;k.height=max/2;k.getContext('2d').drawImage(im,0,0,max,max/2);im=k}
  gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,im);gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);if(!i)width=im.width;onStep?.()};
 await Promise.all([tex(0,'day.jpg'),tex(1,'night.jpg'),tex(2,'height.png')]);
 gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const w of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,w,gl.CLAMP_TO_EDGE);
 ['day','night','hgt','mask'].forEach((n,i)=>gl.uniform1i(U(n),i));
 return(W,H,cx,cy,r,lng,lat,zoom,t,mask)=>{
  if(gl.isContextLost())return null;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}gl.viewport(0,0,W,H);
  gl.activeTexture(gl.TEXTURE3);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,mask);gl.generateMipmap(gl.TEXTURE_2D);
  gl.uniform2f(u.S,W,H);gl.uniform2f(u.C,cx,cy);gl.uniform1f(u.R,r);gl.uniform1f(u.L0,lng*Math.PI/180);gl.uniform1f(u.P0,lat*Math.PI/180);gl.uniform1f(u.Z,zoom);gl.uniform1f(u.T,t);gl.uniform1f(u.TW,width);
  gl.drawArrays(gl.TRIANGLES,0,3);return cv}
}
