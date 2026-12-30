// Original music, written as notes and played by small synthesizers, so there are no recordings and nothing to license.
// Each tune is a 16-bar loop. makeTune(name) gives an AudioBuffer that repeats without a gap.
const TUNES={sunny:'Sunny ukulele',beach:'Beach day',road:'Road trip',disco:'Disco night'};
const SR=48000,hz=m=>440*2**((m-69)/12);
const NOTE=s=>{const m=/^([A-G])(#|b)?(\d)$/.exec(s);return{C:0,D:2,E:4,F:5,G:7,A:9,B:11}[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+12*(+m[3]+1)};
// "E5 - . G5": a note, held, a rest, a note. Gives [step, length, midi].
const line=s=>{const o=[];s.trim().split(/\s+/).forEach((x,i)=>{if(x==='-')o.at(-1)[1]++;else if(x!=='.')o.push([i,1,NOTE(x)])});return o};
const SONG={
 sunny:{bpm:118,swing:.16,chords:[[60,64,67,72],[59,62,67,74],[60,64,69,76],[60,65,69,77],[60,64,67,72],[59,62,67,74],[60,65,69,77],[59,62,67,74]],bass:[36,43,45,41,36,43,41,43],div:2,
  tune:['E5 - G5 - E5 D5 C5 -','D5 - - B4 D5 - . .','C5 - E5 - C5 B4 A4 -','A4 - C5 - A4 - . .','E5 - G5 - A5 G5 E5 -','D5 - G5 - D5 - . .','F5 - E5 - D5 C5 A4 C5','D5 - - - B4 - D5 -']},
 beach:{bpm:108,swing:0,chords:[[57,60,65,69],[59,62,67,71],[57,60,64,69],[55,60,64,67]],bass:[41,43,45,36],div:4,
  tune:['A5 . . C6 . . A5 . G5 . . F5 . . G5 .','G5 . . B5 . . G5 . D5 . . G5 . . . .','A5 . . C6 . . E6 . D6 . . C6 . . A5 .','G5 . . E5 . . G5 . C6 . . . . . . .','C6 . . A5 . . C6 . D6 . . C6 . . A5 .','B5 . . G5 . . B5 . D6 . . B5 . . G5 .','C6 . . B5 . . A5 . E5 . . A5 . . C6 .','G5 . . E5 . . C5 . E5 . . G5 . . . .']},
 road:{bpm:126,swing:0,chords:[[62,66,69,74],[61,64,69,73],[62,66,71,74],[59,62,67,74],[62,66,69,74],[61,64,69,73],[59,62,67,74],[61,64,69,73]],bass:[38,45,47,43,38,45,43,45],div:2,
  tune:['F#5 - A5 F#5 - E5 D5 -','E5 - C#5 E5 - - A4 -','D5 - F#5 D5 - C#5 B4 -','B4 - D5 B4 - A4 B4 D5','F#5 - A5 B5 - A5 F#5 -','E5 - A5 E5 - C#5 E5 -','D5 - B4 D5 - G5 F#5 D5','E5 - - C#5 E5 - - -']},
 disco:{bpm:116,swing:0,chords:[[62,65,69,72],[59,62,65,67],[59,64,67,71],[60,64,67,69]],bass:[38,43,36,45],div:4,
  tune:['D5 - . F5 - . A5 - - . G5 - F5 - . .','. . D5 - F5 - D5 - B4 - - . . . . .','E5 - . G5 - . B5 - - . A5 - G5 - . .','. . E5 - G5 - E5 - C5 - - . . . . .','D5 - . F5 - . A5 - - . C6 - A5 - . .','. . G5 - F5 - D5 - F5 - - . D5 - . .','E5 - . G5 - . B5 - - . G5 - E5 - . .','A4 . C5 . E5 . G5 . A5 - - - . . . .']}
};
let noiseBuf=null,pluckBuf={};
function rng(){let s=7;return()=>(s=s*16807%2147483647)/2147483647*2-1}
function noise(){if(!noiseBuf){noiseBuf=new AudioBuffer({length:SR,sampleRate:SR});const d=noiseBuf.getChannelData(0),r=rng();for(let i=0;i<SR;i++)d[i]=r()}return noiseBuf}
// a plucked string: a burst of noise going round a short delay, losing its edge each time
function pluck(m,bright){const k=m+'/'+bright;if(pluckBuf[k])return pluckBuf[k];
 const n=SR*1.3|0,b=new AudioBuffer({length:n,sampleRate:SR}),d=b.getChannelData(0),per=SR/hz(m)-.5,N=Math.floor(per),fr=per-N,r=rng(),ring=new Float32Array(N+2);let lp=0,av=0;
 for(let i=0;i<N+1;i++){lp+=bright*(r()-lp);ring[i]=lp;av+=lp/(N+1)}for(let i=0;i<N+1;i++)ring[i]-=av;
 const L=N+1;let p=0,prev=0,z=0;
 for(let i=0;i<n;i++){const a=ring[p],q=ring[(p+1)%L],x=a*fr+q*(1-fr);const y=.996*(.5*x+.5*prev);prev=x;d[i]=a;ring[p]=y;p=(p+1)%L}
 for(let i=0;i<n;i++){z=Math.max(z,Math.abs(d[i]))}for(let i=0;i<n;i++)d[i]*=Math.min(1,(n-i)/4000)/(z||1);
 return pluckBuf[k]=b}
// Bar n on its own, with its echoes ringing on past the end. Short pieces render many times faster than one long mix.
function makeBar(name,k0){
 const s=SONG[name],beat=60/s.bpm,bar=beat*4,A=new OfflineAudioContext(2,Math.ceil((bar+2.4)*SR),SR),out=A.destination;
 const dry=A.createGain();dry.connect(out);
 const ir=A.createBuffer(2,SR*1.4,SR);{const r=rng();for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<d.length;i++)d[i]=r()*(1-i/d.length)**3.5}}
 const wet=A.createConvolver();wet.buffer=ir;const wg=A.createGain();wg.gain.value=.22;wet.connect(wg);wg.connect(out);
 const pump=A.createGain();pump.connect(dry);pump.connect(wet);
 const ch=(vol,pan=0,send=0,to=dry)=>{const g=A.createGain(),p=A.createStereoPanner();g.gain.value=vol;p.pan.value=pan;g.connect(p);p.connect(to);if(send){const w=A.createGain();w.gain.value=send;p.connect(w);w.connect(wet)}return g};
 const env=(t,a,d,v,to)=>{const g=A.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0008,t+a+d);g.connect(to);return g};
 const hold=(t,l,v,to,a=.012,r=.07)=>{const g=A.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v,Math.max(t+a,t+l-r));g.gain.linearRampToValueAtTime(0,Math.max(t+a,t+l-r)+r);g.connect(to);return g};
 const osc=(type,f,t,l,to,det=0)=>{const o=A.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=det;o.connect(to);o.start(t);o.stop(t+l);return o};
 const play=(b,t,to,l,rate=1)=>{const n=A.createBufferSource();n.buffer=b;n.playbackRate.value=rate;n.connect(to);n.start(t,b===noiseBuf?(t*7.3+k0*.17)%.6:0,l)};
 const flt=(type,f,q,to)=>{const n=A.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n};
 const drums=ch(1),perc=ch(1,.18,.12),bassC=ch(name==='sunny'?.72:.62),lead=ch(name==='sunny'?1:1.4,-.06,.5),chord=ch(1,.2,.3),spark=ch(1,.34,.7),chordL=ch(1,-.3,.3);
 const kick=(t,v=.85)=>{const o=osc('sine',150,t,.3,env(t,.002,.26,v,drums));o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(46,t+.09)};
 const clap=(t,v=.5)=>{for(const[d,k]of[[0,.5],[.011,.6],[.023,1]])play(noise(),t+d,flt('bandpass',1500,1.1,env(t+d,.001,k===1?.15:.03,v*k,perc)),.2)};
 const snare=(t,v=.42)=>{play(noise(),t,flt('highpass',1400,.6,env(t,.001,.15,v,perc)),.2);osc('triangle',195,t,.13,env(t,.001,.1,v*.8,perc))};
 const hat=(t,v=.13,d=.04)=>play(noise(),t,flt('highpass',7800,.7,env(t,.001,d,v,perc)),d+.03);
 const shake=(t,v)=>play(noise(),t,flt('bandpass',6200,1,env(t,.018,.05,v,perc)),.09);
 const bass=(m,t,l,v=.5,type='triangle',cut=700)=>{const f=flt('lowpass',cut,1.2,bassC);const g=hold(t,l,v,f);osc(type,hz(m),t,l+.02,g);if(type!=='triangle')osc('sine',hz(m),t,l+.02,g)};
 const string=(m,t,v,to,br=.55)=>{const g=A.createGain();g.gain.value=v;g.connect(to);play(pluck(m,br),t,g,1.25)};
 const marimba=(m,t,v)=>{osc('sine',hz(m),t,.5,env(t,.002,.38,v,lead));osc('sine',hz(m)*4,t,.12,env(t,.001,.08,v*.35,lead));osc('sine',hz(m)*2,t,.3,env(t,.002,.2,v*.12,lead))};
 const bell=(m,t,v)=>{osc('sine',hz(m),t,.9,env(t,.002,.7,v,spark));osc('sine',hz(m)*3,t,.35,env(t,.001,.22,v*.3,spark))};
 const whistle=(m,t,l,v)=>{const o=osc('sine',hz(m),t,l+.02,hold(t,l,v,lead,.035,.06)),w=A.createOscillator(),d=A.createGain();o.frequency.setValueAtTime(hz(m)*.972,t);o.frequency.exponentialRampToValueAtTime(hz(m),t+.05);w.frequency.value=5.6;d.gain.setValueAtTime(0,t);d.gain.linearRampToValueAtTime(hz(m)*.007,t+.25);w.connect(d);d.connect(o.frequency);w.start(t);w.stop(t+l+.02);play(noise(),t,flt('bandpass',hz(m)*2,9,hold(t,l,v*.12,lead,.02,.05)),l)};
 const synth=(m,t,l,v,to,cut=2600,type='sawtooth')=>{const f=flt('lowpass',cut,.9,to);f.frequency.setValueAtTime(cut*.45,t);f.frequency.linearRampToValueAtTime(cut,t+.03);f.frequency.exponentialRampToValueAtTime(cut*.4,t+Math.max(.12,l));const g=hold(t,l,v,f,.008,.05);osc(type,hz(m),t,l+.02,g,-7);osc(type,hz(m),t,l+.02,g,7)};
 const pad=(ms,t,l,v)=>{const f=flt('lowpass',1500,.4,pump);for(const m of ms){const g=hold(t,l,v,f,.06,.12);osc('sawtooth',hz(m),t,l+.02,g,-9);osc('sawtooth',hz(m),t,l+.02,g,9)}};
 {const k=k0,big=k>=8,t0=0,st=beat/4,ch4=s.chords[k%s.chords.length],bs=s.bass[k%s.bass.length],last=k%8===7;
  const at=(i,div=4)=>t0+i*beat/div+(div===2&&i%2?s.swing*beat/2:0);// off-beats fall late when the tune swings
  const mel=line(s.tune[k%8]),dv=s.div;
  if(name==='sunny'){
   for(const[i,v,up]of[[0,.26],[2,.2],[3,.15,1],[5,.17,1],[6,.22],[7,.14,1]])(up?[...ch4].reverse():ch4).forEach((m,j)=>string(m,at(i,2)+j*.011,v,i%2?chordL:chord));
   kick(at(0),.7);kick(at(8),.7);if(big)kick(at(5,2),.45);clap(at(4),.34);clap(at(12),.38);for(let i=0;i<8;i++)shake(at(i,2),i%2?.16:.09);
   bass(bs,at(0),beat*.9,.55);bass(bs+7>47?bs-5:bs+7,at(8),beat*.9,.48);bass(bs,at(7,2),beat*.35,.35);
   mel.forEach(([i,l,m])=>{whistle(m+12,at(i,2),l*beat/2*.94,.17);if(big)bell(m+12,at(i,2),.075)});
   if(last)for(let i=0;i<4;i++)clap(at(12+i),.16+i*.06);
  }else if(name==='beach'){
   for(let i=0;i<4;i++){kick(at(i,1),.72);pump.gain.setValueAtTime(.3,at(i,1));pump.gain.linearRampToValueAtTime(1,at(i,1)+beat*.6);hat(at(i*2+1,2),.12,.07)}
   clap(at(4),.36);clap(at(12),.36);for(let i=0;i<16;i++)shake(at(i),[.1,.05,.08,.05][i%4]);
   pad(ch4,t0,bar,.045);for(const[i,l]of[[0,2.6],[3,2.6],[6,1.6],[8,2.6],[11,2.6],[14,1.6]])bass(bs,at(i),l*st,.5,'triangle',620);
   mel.forEach(([i,l,m])=>{marimba(m,at(i),.3);if(big)marimba(m-12,at(i),.13)});
   if(big)for(const i of[2,5,10,13])string(ch4[(i+k)%4]+12,at(i),.16,chord,.4);
  }else if(name==='road'){
   for(let i=0;i<4;i++){kick(at(i,1),big?.74:i%2?0.001:.74);pump.gain.setValueAtTime(.55,at(i,1));pump.gain.linearRampToValueAtTime(1,at(i,1)+beat*.5)}
   snare(at(4),.36);snare(at(12),.38);for(let i=0;i<8;i++)hat(at(i,2),i%2?.13:.07,i===7?.12:.04);
   for(let i=0;i<8;i++)bass(bs,at(i,2),beat*.42,i%2?.23:.28,'sawtooth',620);
   for(let i=0;i<8;i++){string(ch4[[0,2,1,3,2,1,3,2][i]],at(i,2),.24,chordL,.8);string(ch4[[3,1,2,0,3,2,1,3][i]]+12,at(i,2),.1,chord,.8)}
   if(big)pad(ch4,t0,bar,.032);
   mel.forEach(([i,l,m])=>{bell(m+12,at(i,2),.15);synth(m,at(i,2),l*beat/2*.92,.055,lead,big?3400:2300,'square')});
   if(last)for(let i=0;i<4;i++)snare(at(12+i),.16+i*.07);
  }else{
   for(let i=0;i<4;i++){kick(at(i,1),.76);hat(at(i*2+1,2),.17,.11)}for(let i=0;i<16;i++)hat(at(i),i%2?.05:.08,.03);
   clap(at(4),.42);clap(at(12),.42);
   for(let i=0;i<8;i++)bass(bs+(i%2?12:0),at(i,2),beat*.36,.27,'sawtooth',900);
   for(const i of[2,3,6,10,11,14])ch4.forEach((m,j)=>string(m+12,at(i)+j*.004,i%4===3?.09:.13,chord,.9));
   if(big)pad(ch4,t0,bar,.028);
   mel.forEach(([i,l,m])=>{synth(m,at(i),l*st*.95,.085,lead,3600);if(big)synth(m-12,at(i),l*st*.95,.05,lead,2600);if(big&&i%4===0)bell(m+12,at(i),.05)});
   if(last)for(let i=0;i<4;i++)snare(at(12+i),.16+i*.07);
  }
 }
 return A.startRendering()
}
async function makeTune(name){
 const bar=240/SONG[name].bpm,len=Math.round(bar*16*SR),A=new OfflineAudioContext(2,len*2,SR),mix=new AudioBuffer({numberOfChannels:2,length:len,sampleRate:SR});
 for(let n=0;n<16;n+=4)(await Promise.all([0,1,2,3].map(i=>makeBar(name,n+i)))).forEach((p,i)=>{const at=Math.round((n+i)*bar*SR);for(let c=0;c<2;c++){const o=mix.getChannelData(c),d=p.getChannelData(c);for(let j=0;j<d.length;j++)o[(at+j)%len]+=d[j]}});
 // gentle levelling over the whole loop, played twice so it has settled by the part that is kept
 const lev=A.createDynamicsCompressor(),src=A.createBufferSource();lev.threshold.value=-16;lev.ratio.value=3;lev.attack.value=.006;lev.release.value=.16;lev.connect(A.destination);src.buffer=mix;src.loop=true;src.connect(lev);src.start();
 const full=await A.startRendering(),b=new AudioBuffer({numberOfChannels:2,length:len,sampleRate:SR});let sum=0,pk=0;
 // the second time round already holds the echoes of the first, so its end runs into its start
 const C=[0,1].map(c=>full.getChannelData(c).subarray(len));for(const d of C)for(let i=0;i<len;i++){sum+=d[i]*d[i];pk=Math.max(pk,Math.abs(d[i]))}
 const g=.15/Math.sqrt(sum/len/2||1);// same loudness for every tune, peaks rounded off
 for(let c=0;c<2;c++){const o=b.getChannelData(c),d=C[c];for(let i=0;i<len;i++){const x=d[i]*g,a=Math.abs(x);o[i]=a<.6?x:Math.sign(x)*(.6+.35*Math.tanh((a-.6)/.35))}}
 return b
}
