// 효과음과 배경음악. 모두 WebAudio로 즉석에서 만든다
const BAND=matchMedia('(pointer:coarse)').matches?1:.5;             // 폰 스피커는 작아서 노래를 더 키운다
let AC=null, muted=false, master=null, band=null, white=null;
let audioMode=0;                                                 // 0 모두 켬, 1 노래만 끔, 2 모두 끔
let ticker=0, clockAt=-1, tapAt=0, hush=null;
// 화면을 누를 때마다 부른다. 폰은 손가락이 닿은 순간에만 소리를 켤 수 있다
function audioOn(){
  try{
    // 전화나 다른 앱 때문에 끊긴 뒤 켜져 있다고 나오는데 시계가 멈춰 있으면 새로 만든다
    const now=Date.now(); if(AC&&AC.state==='running'&&now-tapAt>600){ if(AC.currentTime===clockAt){ AC.close().catch(()=>{}); AC=null; } }
    if(!AC){
      loud(); AC=new (window.AudioContext||window.webkitAudioContext)(); nextT=0; wire(); setAudio(audioMode); ticker||=setInterval(music,100);
    }
    if(now-tapAt>600){ tapAt=now; clockAt=AC.currentTime; }
    if(AC.state!=='running') AC.resume().catch(()=>{}); if(hush&&hush.paused&&audioMode<2) hush.play().catch(()=>{});
  }catch{}
}
// 아이폰은 무음 모드에서 웹의 효과음을 막는다. 음악 앱처럼 재생한다고 알려 주면 들린다
function loud(){
  try{
    if(navigator.audioSession){ navigator.audioSession.type=audioMode===2?'ambient':'playback'; return; }
    if(!/iPhone|iPod|iPad/.test(navigator.userAgent)&&!(/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)) return;
    if(!hush){                                                    // 예전 아이폰: 소리 없는 음원을 틀어 두면 같은 효과가 난다
      const n=8000, w=new DataView(new ArrayBuffer(44+n)), put=(o,t)=>[...t].forEach((c,i)=>w.setUint8(o+i,c.charCodeAt(0)));
      put(0,'RIFF'); w.setUint32(4,36+n,true); put(8,'WAVEfmt '); w.setUint32(16,16,true); w.setUint16(20,1,true); w.setUint16(22,1,true); w.setUint32(24,8000,true); w.setUint32(28,8000,true); w.setUint16(32,1,true); w.setUint16(34,8,true); put(36,'data'); w.setUint32(40,n,true); for(let i=0;i<n;i++) w.setUint8(44+i,128);
      hush=new Audio(URL.createObjectURL(new Blob([w.buffer],{type:'audio/wav'}))); hush.loop=true; hush.setAttribute('playsinline','');
    }
    if(audioMode===2) hush.pause(); else if(hush.paused) hush.play().catch(()=>{});
  }catch{}
}
document.addEventListener('visibilitychange',()=>{ if(!AC) return; if(document.hidden){ hush?.pause(); AC.suspend().catch(()=>{}); } else{ AC.resume().catch(()=>{}); if(audioMode<2) hush?.play().catch(()=>{}); } });
const audioInfo=()=>`소리 ${audioMode} ${AC?AC.state:'없음'} ${navigator.audioSession?.type||(hush?hush.paused?'멈춤':'재생':'-')}`;
// 효과음과 노래를 따로 모아 섞는다. 압축기가 소리가 겹칠 때 찢어지는 것을 막는다
function wire(){
  const cp=AC.createDynamicsCompressor(); cp.threshold.value=-14; cp.ratio.value=5; cp.connect(AC.destination);
  master=AC.createGain(); master.gain.value=1.6; master.connect(cp); band=AC.createGain(); band.gain.value=BAND; band.connect(cp);
  white=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate); const d=white.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  strikes={}; Object.keys(STRIKE).forEach((k,i)=>setTimeout(()=>{ if(AC) strikes[k]||=makeStrike(k); },80+i*60));   // 첫 터치가 버벅이지 않게 나누어 만든다
}
function setAudio(m){ audioMode=m; muted=m===2; if(master){ master.gain.value=m===2?0:1.6; band.gain.value=m?0:BAND; } loud(); }
function tone(freq,t,len,vol,type='triangle',to=freq,out=master){
  const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(freq,t); if(to!==freq) o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.008); g.gain.exponentialRampToValueAtTime(.0008,t+len);
  o.connect(g).connect(out); o.start(t); o.stop(t+len+.02);
}
const FADE=Array.from({length:24},(_,i)=>(1-i/23)**3), SWELL=Array.from({length:24},(_,i)=>Math.sin(i/23*Math.PI));
function noise(t,len,freq,vol,q=1.6,swell=false,out=master){
  const s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain();
  s.buffer=white; f.type='bandpass'; f.frequency.value=freq; f.Q.value=q; g.gain.setValueCurveAtTime((swell?SWELL:FADE).map(v=>v*vol),t,len); s.connect(f).connect(g).connect(out); s.start(t,Math.random(),len+.02);
}
// 공 치는 소리. 공개된 실제 테니스 녹음의 타구를 재서 높낮이와 사라지는 빠르기를 맞췄다. 0.006초쯤의 짧은 충격이 전부이고, 줄이 길게 울리는 소리는 거의 없다
// f1, a1, d1: 낮은 「퍽」, f2, a2, d2: 가운데 「톡」, a3: 날카로운 끝, a4: 거친 충격, air: 경기장에서 되돌아오는 소리, brush: 줄에 쓸리는 소리
const HITWAVE={f1:237,a1:.475,d1:.00395,f2:811,a2:.444,d2:.003,a3:.051,a4:.652,air:.308,brush:0};
const STRIKE={perfect:{vol:1},hit:{vol:.66,a3:.7,air:.8},smash:{vol:1.02,f1:.85,a1:1.6,d1:1.35,f2:.94,a4:1.2,air:1.3},slice:{vol:.6,a1:.6,a2:.75,air:.8,brush:.05},volley:{vol:.72,f1:1.1,f2:1.1,d1:.8,air:.6},miss:{vol:.42,f1:1.5,a1:1.3,f2:.62,a2:1.2,a4:.5,air:.5}};
const ECHO=[[.011,.5],[.017,-.45],[.024,.5],[.033,-.42],[.043,.4],[.056,-.36],[.071,.33],[.089,-.27],[.108,.22],[.131,-.17],[.157,.13]];
let strikes={};
function makeStrike(kind){
  const o={...HITWAVE}, q=STRIKE[kind], R=AC.sampleRate, n=R*.22|0, y=new Float32Array(n), buf=AC.createBuffer(1,n,R), out=buf.getChannelData(0); for(const k in o) o[k]=k==='brush'?q.brush||0:o[k]*(q[k]??1);
  let s=7, hi=0, lo=0, mid=0, p1=0, p2=0, far=0, top=0; const lp=f=>1-Math.exp(-2*Math.PI*f/R), L0=lp(6000), L1=lp(2600), L2=lp(700), L3=lp(860), fade=(t,d)=>Math.exp(-((t/d)**1.6));
  for(let i=0;i<n;i++){
    const t=i/R; s=(s*16807)%2147483647; hi+=(s/1073741823.5-1-hi)*L0; lo+=(hi-lo)*L1; mid+=(lo-mid)*L2;
    p1+=2*Math.PI*o.f1*(1+.25*Math.exp(-t/.004))/R; p2+=2*Math.PI*o.f2*(1+.12*Math.exp(-t/.003))/R;
    y[i]=(1-Math.exp(-t/.0015))*(o.a1*Math.sin(p1)*fade(t,o.d1)+o.a2*Math.sin(p2+.6)*fade(t,o.d2)+o.a3*(hi-lo)*Math.exp(-t/.001)+o.a4*(lo-mid)*Math.exp(-t/.0077))+o.brush*(hi-lo)*Math.sin(Math.PI*Math.min(1,t/.09));
  }
  for(let i=0;i<n;i++){ let e=0; for(const [d,g] of ECHO){ const k=d*R|0; if(i>=k) e+=y[i-k]*g; } far+=(e-far)*L3; out[i]=(y[i]+far*o.air)*Math.min(1,(n-i)/(R*.03)); top=Math.max(top,Math.abs(out[i])); }
  for(let i=0;i<n;i++) out[i]*=q.vol/top; return buf;
}
// 칠 때마다 높이와 크기가 조금씩 달라야 진짜처럼 들린다
function strike(kind,t){
  const s=AC.createBufferSource(), g=AC.createGain(); s.buffer=strikes[kind]||=makeStrike(kind); s.playbackRate.value=.95+Math.random()*.1; g.gain.value=STRIKEVOL*(.9+Math.random()*.15); s.connect(g).connect(master); s.start(t);
}
const STRIKEVOL=.64;
function sound(kind){
  if(!AC||muted) return; const t=AC.currentTime;
  if(STRIKE[kind]) return strike(kind,t);
  ({
    special(){ noise(t,.5,700,2,.7); tone(180,t,.5,.35,'sawtooth',900); tone(880,t+.1,.5,.12,'square',1760); },
    charge(){ tone(120,t,.8,.3,'sawtooth',720); [523,659,784,1047,1319].forEach((f,i)=>tone(f,t+.15+i*.1,.2,.1,'square')); noise(t+.75,.5,600,1.6,.6); },
    drum(){ for(let i=0;i<10;i++) noise(t+i*.14,.09,160+i*8,.35+i*.03,1.2); },
    full(){ [660,880,1100,1320].forEach((f,i)=>tone(f,t+i*.06,.2,.12)); },
    bounce(){ noise(t,.06,420,.8); }, net(){ noise(t,.15,240,1); },
    cheer(){ noise(t,1.6,1000,.28,.5,true); [784,988,1175,1568].forEach((f,i)=>tone(f,t+i*.09,.35,.1)); },
    aww(){ noise(t,.9,500,.16,.6,true); tone(392,t,.3,.1,'triangle',370); tone(311,t+.25,.5,.1,'triangle',290); },
    dash(){ noise(t,.22,1500,.9,.8); tone(300,t,.16,.12,'sine',760); },
    word(){ tone(620,t,.07,.13,'sine',900); tone(930,t+.07,.1,.1,'sine',1180); },
    move(){ tone(740,t,.07,.09,'square',880); }, ok(){ tone(660,t,.09,.1,'square'); tone(990,t+.08,.18,.1,'square'); }, back(){ tone(520,t,.12,.09,'square',330); }
  })[kind]?.();
}
// 직접 만든 노래 두 곡. 한 칸이 8분음표, 한 마디에 여덟 칸
const SONGS={
  menu:{len:.23, soft:true, chords:'C Am F G C Am F G F G Em Am F G C C'.split(' '), tune:`
    E5 - G5 - E5 - C5 - | A4 - C5 - E5 - - - | F5 - A5 - F5 - C5 - | D5 - - - G4 - - -
    E5 - G5 - C6 - G5 - | A5 - G5 - E5 - - - | F5 - E5 - D5 - C5 - | D5 - - - - - - -
    A5 - A5 G5 F5 - A5 - | B5 - B5 A5 G5 - - - | G5 - E5 - B4 - E5 - | C5 - - - E5 - - -
    F5 - F5 E5 D5 - F5 - | G5 - F5 - D5 - B4 - | C5 - E5 - G5 - E5 - | C5 - - - - - - -`},
  match:{len:.2, soft:false, chords:'C G Am F C G F G Am F C G F G C C'.split(' '), tune:`
    G5 - E5 G5 - G5 E5 C5 | D5 - B4 D5 - G5 - - | C5 - E5 A5 - A5 G5 E5 | F5 - E5 C5 - D5 - -
    G5 - E5 G5 - C6 G5 E5 | D5 - G5 B5 - G5 D5 - | A5 - G5 F5 - E5 F5 - | G5 - G5 A5 B5 - - -
    C6 - B5 A5 - E5 A5 - | A5 - G5 F5 - C5 F5 - | G5 - F5 E5 - C5 E5 G5 | D5 - E5 F5 - D5 B4 -
    F5 - F5 A5 - A5 G5 F5 | G5 - G5 B5 - D6 B5 G5 | C6 - G5 E5 - G5 E5 C5 | C6 - - G5 C6 - - -`}};
for(const q of Object.values(SONGS)) q.tune=q.tune.split(/[\s|]+/).filter(Boolean).map(n=>n==='-'?'':n);
const CHORD={C:['C','E','G'],G:['G','B','D'],Am:['A','C','E'],F:['F','A','C'],Em:['E','G','B']};
const NOTE={C:-9,D:-7,E:-5,F:-4,G:-2,A:0,B:2}, HZ=n=>440*2**((NOTE[n[0]]+(n[1]-4)*12)/12);
let beat=0, nextT=0, songOn=null;
// 노래의 n번째 칸을 t에 울린다
function playStep(q,n,t){
  const i=n%q.tune.length, at=i%8, ch=CHORD[q.chords[i>>3]], m=q.tune[i], L=q.len, B=band, v=q.soft?.85:1;
  if(m){ tone(HZ(m),t,L*1.9,.13*v,q.soft?'triangle':'square',HZ(m),B); tone(HZ(m)*2,t,L*.9,.05*v,'triangle',HZ(m)*2,B); }
  tone(HZ(ch[[0,1,2,1][at%4]]+4),t,L*1.1,.07*v,'triangle',undefined,B);           // 화음을 풀어서 받쳐 준다
  if(q.soft?at%4===0:[0,3,4,6].includes(at)){ const b=HZ(ch[at===6?2:0]+3); tone(b,t,L*1.5,.2*v,'triangle',b,B); tone(b/2,t,L*1.5,.16*v,'sine',b/2,B); }
  if(at===0||at===4||(!q.soft&&at===5)) tone(150,t,.14,.42*v,'sine',48,B);        // 북
  if(at===2||at===6) noise(t,.12,1900,q.soft?.3:.55,.7,false,B);
  noise(t,.035,8000,at%2?.28*v:.14*v,1,false,B);
}
function music(){
  if(!AC||audioMode||document.hidden||G.paused||AC.state!=='running') return;
  const q=SONGS[G.phase==='menu'||G.phase==='over'?'menu':'match'];
  if(q!==songOn){ songOn=q; beat=0; nextT=Math.max(nextT,AC.currentTime+.05); }
  if(nextT<AC.currentTime) nextT=AC.currentTime+.05;
  while(nextT<AC.currentTime+.4){ playStep(q,beat++,nextT); nextT+=q.len; }
}
