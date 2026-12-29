// 메뉴, 화면 표시, 키보드와 터치 입력, 게임 루프
let step3=0, pics={modes:[],chars:[],rackets:[],courts:[]};
const BGC=['#ffd3cf','#c9f3ec','#ffe9a8','#dfe3ff','#cfe3ff','#e6d9ff'], BGR=['#ffe0dc','#fff0b8','#d6e9ff','#d5f5e2','#ffe0f1'];
const STEPS={
  mode:   {key:'mode',   tab:'모드',   title:'누구와 할까요?', list:MODES, pic:'modes', bg:['#ffd3cf','#cfe3ff','#ffe9a8','#e6d9ff','#c9f3ec','#ffd9ea'], cols:3},
  char:   {key:'char',   tab:'캐릭터', title:'캐릭터 고르기', list:CHARS,   pic:'chars',   bg:BGC, cols:3, who:1},
  racket: {key:'racket', tab:'라켓',   title:'라켓 고르기',   list:RACKETS, pic:'rackets', bg:BGR, cols:3, who:1},
  char2:  {key:'char2',  tab:'2P 캐릭터', title:'2P 캐릭터 고르기', list:CHARS,   pic:'chars',   bg:BGC, cols:3, who:2},
  racket2:{key:'racket2',tab:'2P 라켓',   title:'2P 라켓 고르기',   list:RACKETS, pic:'rackets', bg:BGR, cols:3, who:2},
  court:  {key:'court',  tab:'코트',   title:'코트 고르기',   list:COURTS,  pic:'courts',  bg:['#fff','#fff','#fff'], cols:3}};
const staying=()=>LINK.state==='pick';                            // 방에 들어가 있는 채로 캐릭터를 고르는 중
const flow=()=>staying()?(pair()?['char','racket','char2','racket2']:['char','racket']):pair()?['mode','char','racket','char2','racket2','court']:['mode','char','racket','court'];
const now=()=>STEPS[flow()[step3]];
const taken=(s,i)=>s.key==='char2'&&i===PICK.char;               // 2P는 1P와 다른 캐릭터를 고른다
const idle=()=>['menu','over'].includes(G.phase);

function drawBars(s){
  const c=s.who===2?PICK.char2:PICK.char, r=s.who===2?PICK.racket2:PICK.racket, withR=s.list===RACKETS;
  $('bars').innerHTML=STATS.map(([k,n])=>{
    const base=CHARS[c][k], v=withR?stat(k,c,r):base;
    return `<div class="bar" aria-label="${n} ${v}"><span>${n}</span><div>${[1,2,3,4,5,6].map(i=>`<i class="${i<=Math.min(base,v)?'f':i<=v?'up':i<=base?'down':''}"></i>`).join('')}</div></div>`;
  }).join('');
}
function showInfo(){
  const s=now(), it=s.list[PICK[s.key]];
  $('iN').textContent=it.name; $('iT').textContent=s.list===CHARS?`${it.type}, 필살샷 「${it.ult}」`:it.note;
  $('bars').hidden=!s.who; $('levels').hidden=s.key!=='court'||PICK.mode>=3; $('solo').hidden=PICK.mode!==5||(staying()?step3>0:s.key!=='mode'); $('join').hidden=s.key!=='mode'||!useCode(); $('roomI').hidden=!staying(); $('roomI').textContent=staying()?`${LINK.guest?'친구 방':'내 방'}: ${LINK.info}`:''; $('far').hidden=s.key!=='mode'||PICK.mode!==2; document.querySelectorAll('#far button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.f===(PICK.far||0))); document.querySelectorAll('#solo button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===PICK.here)); if(s.who) drawBars(s);
  $('keysInfo').hidden=s.key!=='mode'; $('k2').hidden=!pair();
  document.querySelectorAll('.card').forEach((c,i)=>c.setAttribute('aria-pressed',i===PICK[s.key]));
  $('steps').innerHTML=flow().map((k,i)=>`<li class="${i===step3?'on':''}">${pair()&&STEPS[k].who===1?'1P ':''}${STEPS[k].tab}</li>`).join('');
  $('mT').textContent=(pair()&&s.who===1?'1P ':'')+s.title;
}
function openStep(n){
  step3=n; const s=now(); demoP=s.who||1;
  if(PICK.char2===PICK.char) PICK.char2=(PICK.char+1)%CHARS.length;
  $('cards').style.gridTemplateColumns=`repeat(${s.cols},minmax(0,1fr))`;
  $('cards').innerHTML=s.list.map((it,i)=>`<button class="card ${s.key}" data-i="${i}" style="--c:${s.bg[i]}" ${taken(s,i)?'disabled':''}><img alt="" src="${pics[s.pic][i]||''}"><span>${it.name}${taken(s,i)?' (1P)':''}</span></button>`).join('');
  $('back').hidden=n===0&&!staying(); $('back').textContent=n===0?'나가기':'뒤로'; $('nav').style.gridTemplateColumns=n===0&&!staying()&&!useCode()?'1fr':''; $('next').textContent=n===flow().length-1?staying()?'준비 완료!':online()?useCode()?'방 만들기':buddy()+' 찾기':'경기 시작!':'결정'; showInfo(); showDemo();
}
function choose(i,dir=1){
  const s=now(), n=s.list.length; i=(i+n)%n; if(taken(s,i)) i=(i+dir+n)%n;
  const same=PICK[s.key]===i; PICK[s.key]=i; showInfo();
  if(!same) sound('move'); if(s.who) showDemo(s.list===CHARS&&i%2?'back':'fore');
  try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{}
}
function confirmStep(){ audioOn(); sound('ok'); if(step3<flow().length-1) openStep(step3+1); else if(online()) enterLobby(); else begin(); }
function goBack(){ if(step3===0&&staying()){ sound('back'); openMenu(0); } else if(step3>0){ sound('back'); openStep(step3-1); } }
function openMenu(n=0,stay=false){
  if(!stay) leaveNet();
  G.phase='menu'; G.paused=false; G.cine=G.review=null; $('ult').hidden=true; $('flash').style.opacity=0; G.ball.live=false; for(const a of crew()) a.mood=''; for(const id of ['stop','end','hud','pause','vs','split']) $(id).hidden=true;
  $('call').classList.remove('show'); $('tag').style.visibility='hidden'; $('menu').hidden=false; document.body.classList.add('menu'); openStep(n); showDemo('fore');
}
function pickLevel(d){
  G.level=d; document.querySelectorAll('#levels button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.d===d));
  try{ localStorage.setItem('tennis-level',d); }catch{}
}
function begin(){
  audioOn(); $('menu').hidden=$('end').hidden=true; $('hud').hidden=true; $('pause').hidden=false; document.body.classList.remove('menu'); document.activeElement.blur();
  newMatch(); dressMatch();
}
function dressMatch(){
  enterCourt(netOn()?LINK.court:PICK.court); shown=null; placePeople(); P.length=0;
  document.body.classList.toggle('two',G.two); $('hud2').hidden=!G.two; eyes[1].was=false;
  $('nP').textContent=G.versus?'1P':G.duo?'우리':'나'; $('nO').textContent=G.versus?'2P':G.duo?'상대':CHARS[G.o.look].name; $('fP').src=pics.chars[G.p.look]; $('fO').src=pics.chars[G.o.look]; drawMatch(0,G.time,true);
}
function setPause(on){
  if(idle()) return;
  G.paused=on; LINK.sent=0; netTick(); keys.clear(); $('stop').hidden=!on; if(on) $('resume').focus(); else document.activeElement.blur();
}

// ───────── 매 프레임 ─────────
let prev=0, acc=0, clock=0; const pv=new V3();
function hud(){
  const b=G.ball, intro=G.phase==='intro'; $('hud').hidden=intro||idle()||!!G.cine||!!G.review;
  $('vs').hidden=!intro; if(intro){ const mine=G.t<1.7, a=mine?G.p:G.o, w=$('vs').firstElementChild, c=CHARS[a.look]; w.className=mine?'who':'who o'; const m=mine?G.q:G.u; w.children[0].textContent=c.name+(G.duo?' & '+CHARS[m.look].name:''); w.children[1].textContent=G.duo?(!mine?'상대 팀':G.two?'1P와 2P':'나와 파트너'):`${nameOf(a)}, ${c.type}, ${RACKETS[a.racket].name} 라켓`; }
  // 다가오는 공이 어느 쪽인지 키를 밝혀 알려 준다 (쉬움, 보통, 대결)
  const p2=G.versus?G.o:G.q, all=G.two?[G.p,p2]:[G.p];
  all.forEach((a,i)=>{
    let lit='';
    if(coming(a)&&(rival()||G.level<2)&&ballFor(a)&&!(G.isServe&&G.recv!==a)) lit=incoming(a).dx>=0?'F':'B';
    const n=i?'2':''; $('kF'+n).classList.toggle('lit',lit==='F'||(server()===a&&(G.phase==='serve'||G.phase==='toss'))); $('kB'+n).classList.toggle('lit',lit==='B');
    const full=a.gauge>=100; $('gaugeI'+n).style.width=a.gauge+'%'; $('gauge'+n).classList.toggle('full',full); $('gaugeT'+n).textContent=(G.two?`${i+1}P `:'')+(full?'필살샷 준비!':'필살 게이지'); $('stam'+n).style.transform=`scaleX(${a.stam})`;
  });
  const T=G.tag, e=$('tag'), age=T?(performance.now()-T.t)/900:2;
  if(age<1&&!intro&&!idle()&&!G.cine){ const right=eyes[1].on&&T.who===G.o, sx=eyes[1].on?W/2:W, x0=right?W/2:0; right?pv.set(-T.x,T.z+1,-T.y).project(eyes[1].cam):pv.set(T.x,T.z+1,T.y).project(cam); e.textContent=T.text; e.className='q'+T.q; e.style.visibility='visible'; const half=e.offsetWidth/2+8; e.style.opacity=Math.min(1,(1-age)*3); e.style.transform=`translate(${clamp(x0+(pv.x+1)/2*sx,x0+half,x0+sx-half)}px,${(1-pv.y)/2*H-age*46}px) translate(-50%,-100%) scale(${Math.min(1,.4+age*7)})`; } else e.style.visibility='hidden';
}
// 물리는 1/120초 단위라 화면 주기와 어긋난다. 직전과 지금 위치의 중간을 그려서 떨림을 없앤다
let was=null, avg=.0167, tuned=0;
const spots=()=>[G.ball,...crew()].map(o=>[o,o.x,o.y,o.z]);
function between(f,draw){
  const now=was?spots():[];
  now.forEach(([o,x,y,z],i)=>{ const p=was[i]; if(!p||p[0]!==o||Math.hypot(x-p[1],y-p[2])>.6) return; o.x=lerp(p[1],x,f); o.y=lerp(p[2],y,f); if(z!==undefined) o.z=lerp(p[3],z,f); });
  // 온라인: 상대가 친 공의 실제 위치로 옮겨 갈 때 튀지 않게 이어 준다
  const e=LINK.err, b=G.ball, keep=[b.x,b.y,b.z]; if(e){ if((e[3]-=1/9)<=0||G.phase!=='rally') LINK.err=null; else{ b.x+=e[0]*e[3]; b.y+=e[1]*e[3]; b.z+=e[2]*e[3]; } }
  draw(); [b.x,b.y,b.z]=keep; for(const [o,x,y,z] of now){ o.x=x; o.y=y; if(z!==undefined) o.z=z; }
}
function frame(now){
  const dt=Math.min(.05,(now-prev)/1000); prev=now; netTick(); if(!halted()) clock+=dt;
  // 최근 프레임 시간을 평균 내서 느리면 해상도를 한 단계씩 낮춘다
  avg+=(dt-avg)*.04; if(avg>.0195&&now-tuned>1500&&maxDPR>.75&&!document.hidden){ maxDPR=Math.max(.75,Math.min(maxDPR,devicePixelRatio||1)-.25); tuned=now; avg=.0167; resize(); }
  $('rev').hidden=!G.review;
  if(G.phase==='menu') drawMenu(dt,clock);
  else if(G.cine){
    if(!halted()) G.cine.t+=dt; const c=CHARS[G.cine.who.look], k=G.cine.t/CINE;
    $('ult').hidden=k<.2; $('ult').firstElementChild.textContent=(G.two?nameOf(G.cine.who)+' ':'')+c.name; $('ult').lastElementChild.textContent=c.ult; $('ult').style.setProperty('--u',c.shirt==='#ffffff'?c.trim:c.shirt);
    $('flash').style.opacity=k<.05?1-k*20:k>.88?(k-.88)*8:0;
    hud(); if(k>=1){ G.cine=null; $('ult').hidden=true; $('flash').style.opacity=0; placePeople(); if(G.tag) G.tag.t=performance.now(); sound('special'); drawMatch(0,clock); } else drawCine(clock);
  }else{
    if(!halted()&&!idle()){
      let k=1; if(G.slow>0){ G.slow-=dt; k=.22; }                // 잘 맞은 순간은 느리게
      acc+=dt*k; while(acc>=STEP){ was=spots(); step(STEP); acc-=STEP; }
      if(G.ball.live){ G.ball.trail.push([G.ball.x,G.ball.y,G.ball.z]); if(G.ball.trail.length>18) G.ball.trail.shift(); }
    }
    hud(); between(acc/STEP,()=>drawMatch(halted()?0:dt,clock));
  }
  requestAnimationFrame(frame);
}

// ───────── 입력 ─────────
const onButton=()=>document.activeElement?.tagName==='BUTTON';
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return; const c=e.code;
  if(!$('lobby').hidden){ if(c==='Escape') cancelLobby(); else if(!$('room4').hidden){ const t={KeyA:0,ArrowLeft:0,KeyD:1,ArrowRight:1}[c]; if(t!==undefined&&!e.repeat) askTeam(t); } return; }
  if(G.phase==='menu'){
    const s=now(), n=PICK[s.key], w=s.cols, go={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1,KeyW:-w,ArrowUp:-w,KeyS:w,ArrowDown:w}[c];
    if(go){ e.preventDefault(); const t=n+go; if(Math.abs(go)===1||(t>=0&&t<s.list.length)) choose(t,Math.sign(go)); document.activeElement.blur(); }
    else if((c==='Space'||c==='Enter'||c==='PageUp')&&!onButton()){ e.preventDefault(); if(!e.repeat) confirmStep(); }
    else if(c==='Escape') goBack();
    return;
  }
  if((c==='Escape'||c==='KeyP')&&!e.repeat){ setPause(!G.paused); return; }
  if(G.paused||idle()) return;                                   // 멈춤, 결과 창에서는 버튼의 기본 동작을 살린다
  if(/^Key[WASD]$|^Arrow/.test(c)){
    keys.add(c); e.preventDefault(); if(!e.repeat) tapMove(G.two&&c.startsWith('Arrow')?(G.versus?G.o:G.q):G.p,c);
  }
  if(c==='Space'){ e.preventDefault(); if(!e.repeat) pressSwing('fore'); }
  if((c==='ShiftLeft'||(c==='ShiftRight'&&!G.two))&&!e.repeat) pressSwing('back');
  if(G.two){                                                     // 2P. 노트북처럼 PgUp, PgDn이 화살표와 겹치면 , . / 를 쓴다
    const p2=G.versus?G.o:G.q, hit={PageUp:['fore'],Period:['fore'],Numpad9:['fore'],PageDown:['back'],Comma:['back'],Numpad3:['back'],Home:['fore',true],End:['back',true],Slash:['auto',true]}[c];
    if(hit&&!e.repeat) pressSwing(...hit.length>1?hit:[hit[0],false],p2); if(hit) e.preventDefault();
  }
  if(c==='KeyQ'&&!e.repeat) pressSwing('back',true);
  if(c==='KeyE'&&!e.repeat) pressSwing('fore',true);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{ if(netOn()) keys.clear(); else setPause(true); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden) setPause(true); });
addEventListener('resize',resize);
$('cards').onclick=e=>{ const b=e.target.closest('.card'); if(b){ audioOn(); choose(+b.dataset.i); b.blur(); } };
$('next').onclick=e=>{ e.currentTarget.blur(); confirmStep(); }; $('back').onclick=e=>{ e.currentTarget.blur(); goBack(); };
$('levels').onclick=e=>{ if(e.target.dataset.d){ pickLevel(+e.target.dataset.d); sound('move'); e.target.blur(); } };
$('again').onclick=()=>online()?enterLobby():begin();
$('solo').onclick=e=>{ if(e.target.dataset.s){ PICK.here=+e.target.dataset.s; sound('move'); showInfo(); try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{} e.target.blur(); } };
$('far').onclick=e=>{ if(e.target.dataset.f){ PICK.far=+e.target.dataset.f; sound('move'); showInfo(); try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{} e.target.blur(); } };
function cancelLobby(){ leaveNet(); sound('back'); if(G.phase==='over') openMenu(0); }
$('lobX').onclick=cancelLobby; $('quit').onclick=()=>openMenu(0); $('change').onclick=()=>LINK.room?.code?pickAgain():openMenu(0);
$('resume').onclick=()=>setPause(false); $('pause').onclick=()=>setPause(true);
$('mute').onclick=e=>{ audioOn(); setAudio((audioMode+1)%3); e.target.textContent=['소리 켬','노래만 끔','소리 끔'][audioMode]; e.target.blur(); };
// 브라우저는 첫 입력 전에는 소리를 막는다. 어떤 키나 클릭이든 바로 노래를 켠다
for(const k of ['keydown','pointerup']) addEventListener(k,audioOn,true);
$('kF').onpointerdown=()=>pressSwing('fore'); $('kB').onpointerdown=()=>pressSwing('back'); $('kS').onpointerdown=()=>pressSwing('auto',true);
$('c').onpointerdown=()=>{ if(G.phase==='intro') pressSwing('fore'); };
const pad=$('pad'), nub=pad.firstElementChild;
const drag=e=>{ const r=pad.getBoundingClientRect(), x=(e.clientX-r.left-r.width/2)/45, y=(e.clientY-r.top-r.height/2)/45, n=Math.max(1,Math.hypot(x,y)); stick.x=x/n; stick.y=y/n; nub.style.transform=`translate(${stick.x*36}px,${stick.y*36}px)`; };
pad.onpointerdown=e=>{ pad.setPointerCapture(e.pointerId); drag(e); tapMove(G.p,'pad'); };
pad.onpointermove=e=>{ if(pad.hasPointerCapture(e.pointerId)) drag(e); };
pad.onpointerup=pad.onpointercancel=()=>{ stick.x=stick.y=0; nub.style.transform=''; };

// ───────── 시작 ─────────
let level=1;
try{ level=+(localStorage.getItem('tennis-level')??1); const s=JSON.parse(localStorage.getItem('tennis-pick')||'{}'); for(const {key,list} of Object.values(STEPS)) if(list[s[key]]) PICK[key]=s[key]; PICK.here=s.here===2?2:1; PICK.far=s.far===1?1:0; }catch{}
pickLevel(LEVELS[level]?level:1); openMenu(0); resize(); 
const font=document.fonts?Promise.race([document.fonts.load('20px Jua','스매시 테니스'+COURTS.map(c=>c.name).join('')).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]):Promise.resolve();
font.then(()=>{                                                  // 광고판 글씨 때문에 글꼴을 기다렸다가 그림을 찍는다
  pics=makePictures(); shown=null; resize(); openMenu(0); requestAnimationFrame(frame);
  // 페이지가 새 버전으로 바뀌어도 점수를 이어 간다
  const hot=window.claude?.hot;
  hot?.snapshot?.(()=>['menu','over','final'].includes(G.phase)||netOn()?{}:{pts:G.pts,games:G.games,server:G.server,level:G.level,best:G.best,pick:PICK,sv:G.sv,looks:[G.o,G.q,G.u].map(a=>[a.look,a.racket])});
  hot?.ready?.(d=>{ if(!d?.pts||!d.pick) return; Object.assign(PICK,d.pick); pickLevel(d.level); begin(); d.looks?.forEach(([l,r],i)=>Object.assign([G.o,G.q,G.u][i],{look:l,racket:r})); Object.assign(G,{pts:d.pts,games:d.games,sv:d.sv||0,best:d.best}); setupServe(); dressMatch(); setPause(true); });
});
