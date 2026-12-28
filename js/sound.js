// 효과음과 배경음악. 모두 WebAudio로 즉석에서 만든다
let AC=null, muted=false, master=null;
function audioOn(){
  try{ if(!AC){ AC=new (window.AudioContext||window.webkitAudioContext)(); master=AC.createGain(); master.connect(AC.destination); setInterval(music,150); } AC.resume(); }catch{}
}
function setMuted(on){ muted=on; if(master) master.gain.value=on?0:1; }
function tone(freq,t,len,vol,type='triangle',to=freq){
  const o=AC.createOscillator(), g=AC.createGain(); o.type=type; o.frequency.setValueAtTime(freq,t); o.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(0,t); g.gain.linearRampToValueAtTime(vol,t+.008); g.gain.exponentialRampToValueAtTime(.0008,t+len);
  o.connect(g).connect(master); o.start(t); o.stop(t+len+.02);
}
function noise(t,len,freq,vol,q=1.6,swell=false){
  const buf=AC.createBuffer(1,AC.sampleRate*len,AC.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++){ const k=i/d.length; d[i]=(Math.random()*2-1)*(swell?Math.sin(k*Math.PI):(1-k)**3); }
  const s=AC.createBufferSource(), f=AC.createBiquadFilter(), g=AC.createGain();
  s.buffer=buf; f.type='bandpass'; f.frequency.value=freq; f.Q.value=q; g.gain.value=vol; s.connect(f).connect(g).connect(master); s.start(t);
}
function sound(kind){
  if(!AC||muted) return; const t=AC.currentTime;
  ({hit(){ noise(t,.09,900,1.2); tone(320,t,.08,.2,'sine',160); },
    good(){ noise(t,.12,1300,1.7); tone(420,t,.1,.25,'sine',180); tone(1320,t+.03,.25,.1); tone(1760,t+.09,.3,.08); },
    special(){ noise(t,.5,700,2,.7); tone(180,t,.5,.35,'sawtooth',900); tone(880,t+.1,.5,.12,'square',1760); },
    charge(){ tone(120,t,1.3,.3,'sawtooth',720); [523,659,784,1047,1319].forEach((f,i)=>tone(f,t+.25+i*.16,.25,.1,'square')); noise(t+1.25,.6,600,1.6,.6); },
    drum(){ for(let i=0;i<16;i++) noise(t+i*.15,.09,160+i*8,.35+i*.03,1.2); },
    full(){ [660,880,1100,1320].forEach((f,i)=>tone(f,t+i*.06,.2,.12)); },
    bounce(){ noise(t,.06,420,.8); }, net(){ noise(t,.15,240,1); },
    cheer(){ noise(t,1.6,1000,.28,.5,true); [784,988,1175,1568].forEach((f,i)=>tone(f,t+i*.09,.35,.1)); },
    aww(){ noise(t,.9,500,.16,.6,true); tone(392,t,.3,.1,'triangle',370); tone(311,t+.25,.5,.1,'triangle',290); },
    move(){ tone(740,t,.07,.09,'square',880); }, ok(){ tone(660,t,.09,.1,'square'); tone(990,t+.08,.18,.1,'square'); }, back(){ tone(520,t,.12,.09,'square',330); }
  })[kind]?.();
}
// 직접 만든 4마디 반복 곡
const TUNE='G4 - B4 - D5 - B4 - C5 - E5 - D5 - - - A4 - C5 - E5 - C5 - D5 - B4 - G4 - - - G4 - B4 - D5 - G5 - E5 - C5 - D5 - - - C5 B4 A4 - D5 C5 B4 - A4 - B4 - G4 - - -'.split(' ').map(n=>n==='-'?'':n);
const BASS=['G2','C3','A2','D3','G2','C3','D3','G2'], NOTE={C:-9,D:-7,E:-5,F:-4,G:-2,A:0,B:2}, HZ=n=>440*2**((NOTE[n[0]]+(n[1]-4)*12)/12);
let beat=0, nextT=0;
function music(){
  if(!AC||muted||document.hidden||G.paused) return; const len=.14;
  if(nextT<AC.currentTime) nextT=AC.currentTime+.05;
  while(nextT<AC.currentTime+.35){
    const n=TUNE[beat%TUNE.length], calm=G.phase==='menu'||G.phase==='over'?1:.45;
    if(n) tone(HZ(n),nextT,.22,.055*calm,'square');
    const b=HZ(BASS[Math.floor(beat/8)%8]);
    if(beat%4===0) tone(b,nextT,.24,.15*calm); if(beat%4===2) tone(b*2,nextT,.12,.07*calm);
    if(beat%2) noise(nextT,.03,7000,.1*calm); beat++; nextT+=len;
  }
}
