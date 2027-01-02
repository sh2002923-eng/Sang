// 메뉴, 화면 표시, 키보드와 터치 입력, 게임 루프
let step3=0, pics={modes:[],ults:[],courts:[]};
const BGC=['#ffd3cf','#c9f3ec','#ffe9a8','#dfe3ff','#cfe3ff','#e6d9ff'], BGR=['#ffe0dc','#fff0b8','#d6e9ff','#d5f5e2','#ffe0f1'];
const STEPS={
  mode:   {key:'mode',   tab:'모드',   title:'누구와 할까요?', list:MODES, pic:'modes', bg:['#ffd3cf','#cfe3ff','#ffe9a8','#e6d9ff','#c9f3ec','#ffd9ea'], cols:3},
  court:  {key:'court',  tab:'코트',   title:'코트 고르기',   list:COURTS,  pic:'courts',  bg:['#fff'], cols:6}};
// 선수마다 고르는 것. 2P는 이름 뒤에 2가 붙는다. 캐릭터 단계는 꾸미기 탭(PARTS) 하나하나가 목록이다
for(const n of ['','2']){
  const p=n?'2P ':'', who=n?2:1;
  STEPS['look'+n]={tab:p+'캐릭터'};
  STEPS['ult'+n]={key:'ult'+n,tab:p+'능력치',title:p+'능력치와 필살샷',list:ULTS,pic:'ults',bg:['#ffe0c2','#c9f3ec','#f0dcc8','#e6d9ff','#d3efdc','#e3f5cf','#cfefff','#dcd6f5'],cols:4,who,skill:true};
  STEPS['racket'+n]={key:'racket'+n,tab:p+'라켓',title:p+'라켓 고르기',list:RACKETS,kind:true,bg:BGR,cols:5,who};
  for(const q of PARTS) STEPS[q.k+n]={key:q.k+n,title:p+(q.rack?'라켓 꾸미기':'캐릭터 꾸미기'),list:q.list,part:q,bg:BGC,cols:q.k==='skin'||q.free?8:6,who};
}
let partTab='sex', rackTab='racket', homeStop=false;                                // 열려 있는 꾸미기 탭, 홈에서 바로 꾸미기를 열었는지
const looking=()=>flow()[step3].startsWith('look');
// 지금 단계의 탭. 라켓은 첫 탭에서 종류를 고르고 나머지에서 꾸민다
const MYTABS=PARTS.filter(p=>!p.rack&&p.k!=='top'&&p.k!=='aura'); MYTABS.splice(-1,0,PARTS.find(p=>p.k==='top'));
const tabs=()=>looking()?maker&&now().who!==2?[...MYTABS,PARTS.find(p=>p.k==='aura')]:MYTABS:flow()[step3].startsWith('racket')?[{k:'racket',tab:'종류'},...PARTS.filter(p=>p.rack)]:[];
const picked=s=>s.part?partIndex(s.part,PICK[s.who===2?'look2':'look']):PICK[s.key];
const savePick=()=>{ try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{} };
const staying=()=>LINK.state==='pick';                            // 방에 들어가 있는 채로 캐릭터를 고르는 중
const MINE=['look','ult','racket'], YOURS=MINE.map(k=>k+'2');
const flow=()=>[...staying()?[]:['mode'],...MINE,...pair()?YOURS:[],...staying()?[]:['court']];
const now=()=>{ const k=flow()[step3]; return STEPS[k.startsWith('look')?partTab+k.slice(4):k.startsWith('racket')?rackTab+k.slice(6):k]; };
function openPart(k){ audioOn(); sound('move'); if(looking()) partTab=k; else rackTab=k; openStep(step3); }
const myLook=s=>PICK[s.who===2?'look2':'look'], myRacket=s=>PICK[s.who===2?'racket2':'racket'];
// 색 칸의 색. 라켓 원래 색은 고른 라켓에 따라 다르다
const hueOf=(s,c)=>c||{rframe:(k)=>k.a,rpoint:k=>k.b,rstr:k=>k.str,rgrip:k=>k.grip,rlogoc:k=>k.logoc}[s.part.k](racketSkin(partSet(s.part,myLook(s),''),RACKETS[myRacket(s)]));
const cardPic=(s,i)=>s.kind?racketPic(myLook(s),i):s.part?partPic(s.part,myLook(s),i,myRacket(s)):pics[s.pic]?.[i]||'';
const taken=(s,i)=>s.key==='mode'&&i===3&&TOUCH;
const idle=()=>['menu','over'].includes(G.phase);

const ptsOf=s=>PICK[s.who===2?'pts2':'pts'], spare=p=>CELLS-p.reduce((a,b)=>a+b,0);
function drawBars(s){
  const p=ptsOf(s), left=spare(p), all=cells(p,PICK[s.who===2?'racket2':'racket']), top=s.skill?CELLMAX:CELLTOP;
  $('bars').className=s.skill?'edit':''; $('left20').hidden=!s.skill; $('left20').textContent=left?`${left}칸 남았어요`:'20칸 모두 썼어요'; $('left20').classList.toggle('some',!!left);
  $('bars').innerHTML=STATS.map(([k,n],i)=>{
    const base=p[i], v=s.skill?base:all[i], bar=Array.from({length:top},(_,j)=>`<i class="${j<Math.min(base,v)?'f':j<v?'up':j<base?'down':''}"></i>`).join('');
    return `<div class="bar" aria-label="${n} ${v}칸"><span>${n}</span>${s.skill?`<button data-p="${i}" data-d="-1" aria-label="${n} 줄이기" ${base?'':'disabled'}>−</button>`:''}<div style="--n:${top}">${bar}</div>${s.skill?`<button data-p="${i}" data-d="1" aria-label="${n} 늘리기" ${left&&base<CELLMAX?'':'disabled'}>+</button>`:''}<b>${v}</b></div>`;
  }).join('');
}
// 능력치 한 칸을 넣거나 뺀다
function spend(i,d){
  const s=now(), k=s.who===2?'pts2':'pts', p=[...PICK[k]]; if(!s.skill) return; if(d>0?!spare(p)||p[i]>=CELLMAX:!p[i]){ sound('back'); return; }
  p[i]+=d; PICK[k]=p; sound('move'); savePick(); drawBars(s);
}
function showInfo(){
  const s=now(), at=picked(s), it=s.list[at]||{name:'직접 고른 색',note:'마음에 드는 색으로 바꿔 보세요'}, look=!!s.part, tab=looking()?partTab:rackTab;
  $('iN').textContent=it.name; $('iT').textContent=it.note;
  $('bars').hidden=!s.who||look; $('randB').hidden=$('wearT').hidden=!tabs().length; $('baseB').hidden=!looking(); $('evenB').hidden=!s.skill; $('left20').hidden=!s.skill; document.querySelectorAll('#wearT button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.w===tab)); $('levels').hidden=s.key!=='court'||PICK.mode>=3; $('sets').hidden=s.key!=='court'; $('spot').hidden=s.key!=='court'||![1,2].includes(PICK.mode); document.querySelectorAll('#spot button').forEach(b=>{ b.setAttribute('aria-pressed',+b.dataset.p===PICK.side); b.textContent=`${PICK.mode===1?'나는':pair()?'1P는':'나는'} ${spotNames[+b.dataset.p]}`; }); document.querySelectorAll('#sets button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.n===PICK.games)); $('solo').hidden=TOUCH||PICK.mode!==5||(staying()?step3>0:s.key!=='mode');  $('roomI').hidden=!staying(); $('roomI').textContent=staying()?`${LINK.guest?'친구 방':'내 방'}: ${LINK.info}`:''; $('far').hidden=TOUCH||s.key!=='mode'||PICK.mode!==2; document.querySelectorAll('#far button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.f===(PICK.far||0))); document.querySelectorAll('#solo button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.s===PICK.here)); if(s.who&&!look) drawBars(s);
  $('keysInfo').hidden=s.key!=='mode'; $('k2').hidden=!pair(); $('nickBox').hidden=!(s.key==='mode'||(staying()&&step3===0)); $('nick2').hidden=!pair(); labelKeys();
  document.querySelectorAll('.card').forEach((c,i)=>c.setAttribute('aria-pressed',i===(at<0?s.list.length:at)));
  $('steps').hidden=homeStop; $('steps').innerHTML=flow().map((k,i)=>`<li class="${i===step3?'on':''}">${pair()&&MINE.includes(k)?'1P ':''}${STEPS[k].tab}</li>`).join('');
  $('mT').textContent=(pair()&&s.who===1?'1P ':'')+s.title;
}
// 캐릭터나 라켓을 꾸밀 때 돌려 보기: 화면의 캐릭터를 옆으로 끌거나, 받침대 위 버튼을 누른다
let turnAt='';
function placeTurn(){
  const b=$('turnB'), on=!atHome&&!!now().part, [x,y]=on?menuSpot(-.24):[0,0], k=on?[x,y,facingBack()].join():''; if(k===turnAt) return; turnAt=k; b.hidden=!on; if(!on) return;
  b.textContent=facingBack()?'앞모습 보기':'뒷모습 보기'; b.style.left=x+'px'; b.style.top=Math.min(y,innerHeight-30)+'px';
}
$('turnB').onclick=e=>{ SPIN3.to=Math.PI*(Math.round(SPIN3.to/Math.PI)+1); audioOn(); sound('move'); e.target.blur(); };
$('c').addEventListener('pointerdown',e=>{ if(G.phase!=='menu'||atHome||!now().who||SPIN3.id!==null) return; Object.assign(SPIN3,{id:e.pointerId,x:e.clientX,from:SPIN3.y,to:SPIN3.y}); $('c').setPointerCapture(e.pointerId); });
$('c').addEventListener('pointermove',e=>{ if(e.pointerId===SPIN3.id) SPIN3.to=SPIN3.from+(e.clientX-SPIN3.x)/Math.min(190,innerWidth*.4)*Math.PI; });
for(const k of ['pointerup','pointercancel','lostpointercapture']) $('c').addEventListener(k,e=>{ if(e.pointerId===SPIN3.id) SPIN3.id=null; });
function openStep(n){
  if(n!==step3||atHome) SPIN3.y=SPIN3.to=0;
  step3=n; const s=now(), look=!!s.part, dots=s.part&&(s.part.free||s.part.k==='skin'); $('menu').classList.toggle('dress',look); $('menu').classList.toggle('skill',!!s.skill); $('menu').classList.toggle('kind',!!s.kind); $('wearT').innerHTML=tabs().map(p=>`<button data-w="${p.k}">${p.tab}</button>`).join(''); demoP=s.who||1;
  $('cards').style.gridTemplateColumns=`repeat(${s.cols},minmax(0,1fr))`;
  $('cards').innerHTML=s.list.map((it,i)=>dots?`<button class="card dot" data-i="${i}" style="--c:${hueOf(s,it.c)}" aria-label="${it.name}">${it.c?'':'원래'}</button>`:`<button class="card ${s.key}${s.part&&lockOf(s.part,i)?' lock':''}" data-i="${i}" style="--c:${s.bg[i%s.bg.length]}" ${look?`aria-label="${it.name}"`:''} ${taken(s,i)?'disabled':''}><img alt="" src="${cardPic(s,i)}">${look?'':`<span>${it.name}${taken(s,i)?' (키보드용)':''}</span>`}</button>`).join('')
    +(s.part?.free?`<label class="card dot any" aria-label="색 직접 고르기"><input type="color" id="anyC" value="${hueOf(s,myLook(s)[s.part.at])}">직접</label>`:'');
  $('back').textContent=homeStop&&looking()||n===0?staying()?'나가기':'홈':'뒤로'; $('next').textContent=homeStop?looking()?'다음: 라켓 꾸미기':'꾸미기 완료':n===flow().length-1?staying()?ring()?'대기실로':'준비 완료!':online()?useCode()?'방 만들기':buddy()+' 찾기':'경기 시작!':'결정'; showInfo(); showDemo();
}
function setPart(s,v){ const k=s.who===2?'look2':'look'; PICK[k]=partSet(s.part,PICK[k],v); showInfo(); showDemo(); savePick(); }
function choose(i,dir=1){
  const s=now(), n=s.list.length; i=(i+n)%n; if(taken(s,i)) i=(i+dir+n)%n;
  if(s.part){ if(dir===0){ const f=lockOf(s.part,i); if(f){ sound('back'); $('iN').textContent=s.list[i].name; $('iT').textContent=lockText(f); return; } } else for(let k=0;k<n&&lockOf(s.part,i);k++) i=(i+dir+n)%n; } if(picked(s)!==i) sound('move');
  if(s.part){ setPart(s,partValue(s.part,i)); return; }
  PICK[s.key]=i; showInfo(); if(s.who) showDemo(i%2?'back':'fore'); savePick();
}
function confirmStep(){ flushNick(); audioOn(); sound('ok'); if(homeStop&&looking()){ rackTab='rframe'; openStep(flow().indexOf('racket')); } else if(homeStop) goHome(); else if(step3<flow().length-1) openStep(step3+1); else if(online()) enterLobby(); else begin(); }
function goBack(){ sound('back'); if(homeStop) looking()?goHome():openStep(flow().indexOf('look')); else if(step3===0&&staying()) openMenu(0); else if(step3>0) openStep(step3-1); else goHome(); }
function openMenu(n=0,stay=false){
  leaveHome(); homeStop=false; rackTab='racket';
  if(!stay) leaveNet();
  SPIN3.y=SPIN3.to=0; G.phase='menu'; G.paused=false; G.cine=G.review=null; document.body.classList.remove('cine'); $('ult').hidden=true; $('flash').style.opacity=0; G.ball.live=false; for(const a of crew()) a.mood=''; for(const id of ['stop','end','hud','pause','vs','split']) $(id).hidden=true;
  $('call').classList.remove('show'); $('tag').style.visibility='hidden'; $('menu').hidden=false; for(const id of ['keyB','recB','fullB']) if($(id)) $(id).hidden=false; $('keysP').hidden=true; document.body.classList.add('menu'); openStep(n); showDemo('fore');
}
function pickLevel(d){
  G.level=d; document.querySelectorAll('#levels button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.d===d));
  try{ localStorage.setItem('tennis-level',d); }catch{}
}
function begin(){
  leaveHome(); audioOn(); $('menu').hidden=$('end').hidden=true; $('hud').hidden=true; $('pause').hidden=false; for(const id of ['keyB','recB','fullB']) if($(id)) $(id).hidden=true; document.body.classList.remove('menu'); document.activeElement.blur();
  newMatch(); dressMatch(); labelKeys(); freshQ(); counted=''; count('play'); featStart();
}
function dressMatch(){
  const court=netOn()?LINK.court:PICK.court; enterCourt(court); document.body.style.setProperty('--out',['#c95d32','#392eaa','#8ea56c','#5b9560','#7dbba7','#303138'][court]);   // 화면 밖 띠도 코트 바닥색으로
  shown=null; placePeople(); P.length=0;
  document.body.classList.toggle('two',G.two); document.body.classList.toggle('watch',showing()); $('watchB').hidden=!showing(); $('hud2').hidden=!G.two; eyes[1].was=false;
  $('nP').textContent=G.versus?'1P '+NICK[0]:team('p').map(tagName).join(', '); $('nO').textContent=G.versus?'2P '+NICK[1]:team('o').map(tagName).join(', '); $('fP').src=facePic(G.p.look); $('fO').src=facePic(G.o.look); drawMatch(0,G.time,true);
}
function setPause(on){
  if(idle()) return;
  G.paused=on; LINK.sent=0; netTick(); keys.clear(); held.clear(); $('stop').hidden=!on; $('keysP').hidden=true; if(on) $('resume').focus(); else document.activeElement.blur();
}

// ───────── 매 프레임 ─────────
let prev=0, acc=0, clock=0; const pv=new V3();
const hudWas=[];
function hud(){
  const b=G.ball, intro=G.phase==='intro'; $('hud').hidden=intro||idle()||(!!G.cine&&!(TOUCH&&cutIn()))||!!G.review;
  $('vs').hidden=!intro; if(intro){ const mine=G.t<1.7, a=mine?G.p:G.o, w=$('vs').firstElementChild; w.className=mine?'who':'who o'; const m=mine?G.q:G.u; w.children[0].textContent=tagName(a)+(G.duo?', '+tagName(m):''); w.children[1].textContent=G.duo?[isPair([a,m])?'환상의 커플 팀':mine?'':'상대 팀',mine?[a,m].sort((x,y)=>x.ad-y.ad).map(x=>`${spotNames[x.ad]} ${nameOf(x)}`).join(', '):''].filter(Boolean).join(', '):`${a.nick?`필살샷 「${ULTS[a.ult].name}」, `:''}${RACKETS[a.racket].name} 라켓`; }
  const p2=G.versus?G.o:G.q, all=G.two?[G.p,p2]:[G.p];
  all.forEach((a,i)=>{
    const n=i?'2':'';
    const full=a.gauge>=100, sig=[a.gauge,a.stam,G.two].join(); if(hudWas[i]===sig) return; hudWas[i]=sig; $('gaugeI'+n).style.width=a.gauge+'%'; $('gauge'+n).classList.toggle('full',full); $('gaugeT'+n).textContent=(G.two?`${i+1}P `:'')+(full?'필살샷 준비!':'필살 게이지'); $('stam'+n).style.transform=`scaleX(${a.stam})`;
  });
  const T=G.tag, e=$('tag'), age=T?(performance.now()-T.t)/900:2;
  if(age<1&&!intro&&!idle()&&!G.cine){ const right=eyes[1].on&&T.who===G.o, sx=eyes[1].on?W/2:W, x0=right?W/2:0; right?pv.set(-T.x,T.z+1,-T.y).project(eyes[1].cam):pv.set(T.x,T.z+1,T.y).project(cam); e.textContent=T.text; e.className='q'+T.q; e.style.visibility='visible'; const half=e.offsetWidth/2+8; e.style.opacity=Math.min(1,(1-age)*3); e.style.transform=`translate(${clamp(x0+(pv.x+1)/2*sx-bleed,x0+half,x0+sx-bleed*2-half)}px,${(1-pv.y)/2*H-age*46}px) translate(-50%,-100%) scale(${Math.min(1,.4+age*7)})`; } else e.style.visibility='hidden';
}
// 물리는 1/120초 단위라 화면 주기와 어긋난다. 직전과 지금 위치의 중간을 그려서 떨림을 없앤다
let was=null;
const spots=()=>[G.ball,...crew()].map(o=>[o,o.x,o.y,o.z]);
function between(f,draw){
  const now=was?spots():[];
  now.forEach(([o,x,y,z],i)=>{ const p=was[i]; if(!p||p[0]!==o||Math.hypot(x-p[1],y-p[2])>.6) return; o.x=lerp(p[1],x,f); o.y=lerp(p[2],y,f); if(z!==undefined) o.z=lerp(p[3],z,f); });
  // 온라인: 상대가 친 공의 실제 위치로 옮겨 갈 때 튀지 않게 이어 준다
  const e=LINK.err, b=G.ball, keep=[b.x,b.y,b.z]; if(e){ if((e[3]-=1/9)<=0||G.phase!=='rally') LINK.err=null; else{ b.x+=e[0]*e[3]; b.y+=e[1]*e[3]; b.z+=e[2]*e[3]; } }
  draw(); [b.x,b.y,b.z]=keep; for(const [o,x,y,z] of now){ o.x=x; o.y=y; if(z!==undefined) o.z=z; }
}
function frame(now){
  requestAnimationFrame(frame);                                  // 먼저 예약해 둔다. 한 번 오류가 나도 화면이 멈추지 않게
  const gone=Math.min(.3,(now-prev)/1000), dt=Math.min(.05,gone); prev=now; netTick(); padRun(); if(!halted()) clock+=dt;
  tuneQ(now); talkTick(); if(showing()) showTick(dt);
  $('rev').hidden=!G.review;
  if(G.phase==='menu') drawMenu(dt,clock);
  else if(G.cine){
    const cut=cutIn(); if(!halted()){ G.cine.t+=dt; stepCine(dt); } was=null; showRec(); const c=ULTS[G.cine.who.ult], k=G.cine.t/CINE;
    $('ult').hidden=k<.2; document.body.classList.toggle('cine',cut); $('ult').firstElementChild.textContent=tagName(G.cine.who); $('ult').lastElementChild.textContent=c.name; $('ult').style.setProperty('--u',ULTC[c.fx][0]);
    $('flash').style.opacity=k<.05?1-k*20:k>.88?(k-.88)*8:0;
    hud(); if(k>=1){ if(G.cine.who.me) buzz('boom'); G.cine=null; document.body.classList.remove('cine'); IMP.fresh=true; G.fx=G.fx.filter(f=>f.k!=='dust'); $('ult').hidden=true; $('flash').style.opacity=0; placePeople(); if(G.tag) G.tag.t=performance.now(); sound('special'); drawMatch(0,clock,cut); } else drawCine(clock);
  }else{
    if(!halted()&&!idle()){
      if(!showing()) featTime(gone);
      let k=1; if(G.slow>0){ G.slow-=dt; k=.22; }                // 잘 맞은 순간은 느리게
      if(showing()) was=null; else{ acc+=dt*k; while(acc>=STEP){ was=spots(); step(STEP); acc-=STEP; } }
      filmTick(); if(G.ball.live){ G.ball.trail.push([G.ball.x,G.ball.y,G.ball.z]); if(G.ball.trail.length>18) G.ball.trail.shift(); }
    }
    showRec(); hud(); between(acc/STEP,()=>drawMatch(halted()?0:dt,clock));
  }
}

// ───────── 입력 ─────────
const onButton=()=>document.activeElement?.tagName==='BUTTON';
addEventListener('keydown',e=>{
  if(!$('keysP').hidden){ setKey(e); return; }
  if(!$('recP').hidden||!$('appP').hidden||!$('diaP').hidden||!$('featP').hidden||!$('evP').hidden){ if(e.code==='Escape'){ closeEvent(); closeFeats(); closeRecord(); closeDiary(); $('appP').hidden=true; } return; }
  if(e.ctrlKey||e.metaKey||e.altKey) return; const c=e.code;
  if(!$('lobby').hidden){ if(c==='Escape') cancelLobby(); else if(!$('room4').hidden){ const t={KeyA:0,ArrowLeft:0,KeyD:1,ArrowRight:1}[c]; if(t!==undefined&&!e.repeat) askTeam(t); } return; }
  if(atHome){ if((c==='Space'||c==='Enter')&&!onButton()&&!e.repeat){ e.preventDefault(); $('homeGo').onclick(); } return; }
  if(G.phase==='menu'){
    const s=now(), n=picked(s), w=s.cols, num=/^Digit([1-4])$/.exec(c); if(num&&s.skill){ spend(num[1]-1,e.shiftKey?-1:1); return; }
    if(c==='Tab'&&tabs().length){ e.preventDefault(); const l=tabs(), i=l.findIndex(p=>p.k===(looking()?partTab:rackTab)); openPart(l[(i+(e.shiftKey?l.length-1:1))%l.length].k); return; }
    const go={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1,KeyW:-w,ArrowUp:-w,KeyS:w,ArrowDown:w}[c];
    if(go){ e.preventDefault(); const t=n+go; if(Math.abs(go)===1||(t>=0&&t<s.list.length)) choose(t,Math.sign(go)); document.activeElement.blur(); }
    else if((c==='Space'||c==='Enter'||c==='PageUp')&&!onButton()){ e.preventDefault(); if(!e.repeat) confirmStep(); }
    else if(c==='Escape') goBack();
    return;
  }
  if((c==='Escape'||c==='KeyP')&&!e.repeat){ setPause(!G.paused); return; }
  if(!e.repeat&&talkKey(c)) return;
  if(G.paused||idle()||showing()) return;                        // 멈춤, 결과 창에서는 버튼의 기본 동작을 살린다
  gameKey(e);
});
addEventListener('keyup',e=>freeKey(e.code));
addEventListener('blur',()=>{ if(netOn()){ keys.clear(); held.clear(); } else setPause(true); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden) setPause(true); });
// 크기가 정말 바뀌었을 때만 맞춘다. 눕힌 뒤 늦게 바뀌는 폰이 있어서 조금 뒤에 한 번씩 더 본다
const refit=()=>{ if(innerHeight!==seenH||(innerWidth!==seenW&&!strip.on)) resize(); };
addEventListener('resize',refit); addEventListener('orientationchange',()=>{ setTimeout(()=>{ stripEnd(); setTimeout(resize,150); },300); for(const t of [100,1000,1600]) setTimeout(refit,t); });
$('cards').onclick=e=>{ const b=e.target.closest('button.card'); if(b){ audioOn(); choose(+b.dataset.i,0); b.blur(); } };
$('next').onclick=e=>{ e.currentTarget.blur(); confirmStep(); }; $('back').onclick=e=>{ e.currentTarget.blur(); goBack(); };
$('homeGo').onclick=()=>{ audioOn(); sound('ok'); openMenu(0); document.activeElement.blur(); };
$('homeJoin').hidden=!useCode(); $('homeJoin').onclick=()=>$('join').onclick();
$('homeDress').onclick=()=>{ audioOn(); sound('ok'); openMenu(flow().indexOf('look')); homeStop=true; openStep(step3); };
$('toHome').onclick=$('endHome').onclick=()=>{ sound('back'); goHome(); };
$('wearT').onclick=e=>{ if(e.target.dataset.w){ e.target.blur(); openPart(e.target.dataset.w); } };
$('randB').onclick=e=>{ e.currentTarget.blur(); sound('ok'); const s=now(); PICK[s.who===2?'look2':'look']=anyLook(myLook(s),!looking()); savePick(); openStep(step3); };
$('baseB').onclick=e=>{ e.currentTarget.blur(); sound('ok'); const s=now(), k=s.who===2?'look2':'look'; PICK[k]=withRacket(HOSTS[PICK[k][0]],PICK[k]); savePick(); openStep(step3); };
$('evenB').onclick=e=>{ e.currentTarget.blur(); const s=now(); PICK[s.who===2?'pts2':'pts']=STATS.map(()=>CELLS/STATS.length); sound('ok'); savePick(); drawBars(s); };
$('bars').onclick=e=>{ const b=e.target.closest('button'); if(b){ const {p,d}=b.dataset; spend(+p,+d); $('bars').querySelector(`[data-p="${p}"][data-d="${d}"]`)?.blur(); } };
$('cards').oninput=e=>{ if(e.target.id==='anyC') setPart(now(),e.target.value.toLowerCase()); };
$('levels').onclick=e=>{ if(e.target.dataset.d){ pickLevel(+e.target.dataset.d); sound('move'); e.target.blur(); } };
$('sets').onclick=e=>{ if(e.target.dataset.n){ PICK.games=+e.target.dataset.n; sound('move'); showInfo(); try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{} e.target.blur(); } };
$('spot').onclick=e=>{ if(e.target.dataset.p){ PICK.side=+e.target.dataset.p; sound('move'); showInfo(); savePick(); e.target.blur(); } };
$('again').onclick=()=>online()?enterLobby():begin();
$('solo').onclick=e=>{ if(e.target.dataset.s){ PICK.here=+e.target.dataset.s; sound('move'); showInfo(); try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{} e.target.blur(); } };
$('far').onclick=e=>{ if(e.target.dataset.f){ PICK.far=+e.target.dataset.f; sound('move'); showInfo(); try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{} e.target.blur(); } };
function cancelLobby(){ leaveNet(); sound('back'); if(G.phase==='over') openMenu(0); }
$('lobX').onclick=cancelLobby; $('quit').onclick=()=>openMenu(0); $('change').onclick=()=>LINK.room?.code?pickAgain():openMenu(0);
$('buzzB').hidden=!CANBUZZ; const buzzText=()=>$('buzzB').textContent=`진동 ${buzzOn?'켬':'끔'}`; buzzText();
$('buzzB').onclick=()=>{ buzzOn=!buzzOn; buzzText(); sound('move'); buzz('perfect'); try{ localStorage.setItem('tennis-buzz',buzzOn?'1':'0'); }catch{} };
$('resume').onclick=()=>setPause(false); $('pause').onclick=()=>setPause(true);
$('mute').onclick=e=>{ audioOn(); setAudio((audioMode+1)%3); e.target.textContent=['소리 켬','노래만 끔','소리 끔'][audioMode]; e.target.blur(); };
// 브라우저는 첫 입력 전에는 소리를 막는다. 어떤 키나 클릭이든 바로 노래를 켠다
for(const k of ['keydown','pointerup','touchend','click']) addEventListener(k,audioOn,true);
$('kF').onpointerdown=()=>pressSwing('fore'); $('kB').onpointerdown=()=>pressSwing('back'); $('kS').onpointerdown=()=>pressSwing('auto',true); $('kM').onpointerdown=()=>pressSwing('smash');
// 조이스틱: 화면 왼쪽 아무 데나 누르면 그 자리가 가운데가 된다. 손을 떼면 원래 자리로 돌아간다
const pad=$('pad'), nub=pad.firstElementChild, STICK={dead:7, full:36, zone:.55, run:64, keep:54}, hand={id:null,x:0,y:0,far:false,ran:false};
const drag=e=>{
  const x=e.clientX-hand.x, y=e.clientY-hand.y, d=Math.hypot(x,y), n=Math.max(STICK.full,d), k=Math.min(50,Math.max(36,d*.75)); nub.style.transform=`translate(${x/n*(d>36?k:36)}px,${y/n*(d>36?k:36)}px)`;
  // 화면 끝에 가까운 쪽은 손가락이 더 갈 데가 없으므로 조금만 당겨도 달린다
  const room=Math.min(x>0?(innerWidth-hand.x)*d/x:x<0?-hand.x*d/x:1e9,y>0?(innerHeight-hand.y)*d/y:y<0?-hand.y*d/y:1e9), go=clamp(room*.8,44,STICK.run);
  hand.far=d>(hand.far?go-STICK.run+STICK.keep:go); if(!hand.far) hand.ran=false; padRun();
  if(d<STICK.dead){ stick.x=stick.y=0; return; } stick.x=x/n; stick.y=y/n;
};
// 멀리 당기고 있으면 달린다. 힘이 다 떨어지면 조금 놓았다가 다시 당겨야 또 달린다
function padRun(){
  if(hand.id===null) return; if(!hand.far) G.p.dash=false; else if(!hand.ran&&startDash(G.p)) hand.ran=true;
  pad.classList.toggle('run',hand.far&&G.p.dash);
}
const dropStick=()=>{ hand.id=null; hand.far=hand.ran=false; pad.classList.remove('run'); stick.x=stick.y=0; nub.style.transform=pad.style.translate=''; pad.classList.remove('on'); };
$('c').onpointerdown=e=>{
  if(G.phase==='intro') pressSwing('fore');
  if(!TOUCH||showing()||hand.id!==null||$('hud').hidden||e.clientX>innerWidth*STICK.zone) return;
  const r=pad.getBoundingClientRect();
  Object.assign(hand,{id:e.pointerId,x:e.clientX,y:e.clientY}); $('c').setPointerCapture(e.pointerId);
  pad.style.translate=`${e.clientX-r.left-r.width/2}px ${e.clientY-r.top-r.height/2}px`; pad.classList.add('on');
};
$('c').onpointermove=e=>{ if(e.pointerId===hand.id) drag(e); };
$('c').onpointerup=$('c').onpointercancel=$('c').onlostpointercapture=e=>{ if(e.pointerId===hand.id) dropStick(); };

// ───────── 시작 ─────────
let level=1;
try{ level=+(localStorage.getItem('tennis-level')??1); const s=JSON.parse(localStorage.getItem('tennis-pick')||'{}'); for(const {key,list,part} of Object.values(STEPS)) if(key&&!part&&list[s[key]]) PICK[key]=s[key]; for(const n of ['','2']){ if(Array.isArray(s['look'+n])){ const l=cleanLook(s['look'+n]), old=n?[1,2,8,'#f07a28',0,0,0,'#36b3ff',1,0]:[0,1,0,'#4a2c1f',0,0,0,'#ff4b3e',0,0]; PICK['look'+n]=myParts(l)===old.join()?withRacket(HOSTS[n?1:0],l):l; } const p=s['pts'+n]; if(Array.isArray(p)&&p.length===4&&p.every(v=>Number.isInteger(v)&&v>=0&&v<=CELLMAX)&&spare(p)>=0) PICK['pts'+n]=p; } PICK.here=s.here===2?2:1; if(SETS.includes(s.games)) PICK.games=s.games; PICK.far=s.far===1?1:0; PICK.side=s.side===1?1:0; }catch{}
if(TOUCH){ PICK.here=1; PICK.far=1; if(PICK.mode===3) PICK.mode=0; }
pickLevel(LEVELS[level]?level:1); goHome(); resize(); 
const font=document.fonts?Promise.race([document.fonts.load('20px Jua','스매시 테니스 명장면 랠리 번 결정구 필살샷 인하대학교'+COURTS.map(c=>c.name).join('')+WORDS.join('')).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]):Promise.resolve();
font.then(()=>{                                                  // 광고판 글씨 때문에 글꼴을 기다렸다가 그림을 찍는다
  pics=makePictures(); shown=null; resize(); goHome(); requestAnimationFrame(frame);
  // 페이지가 새 버전으로 바뀌어도 점수를 이어 간다
  const hot=window.claude?.hot;
  hot?.snapshot?.(()=>['menu','over','final'].includes(G.phase)||netOn()?{}:{pts:G.pts,games:G.games,server:G.server,level:G.level,best:G.best,pick:PICK,sv:G.sv,looks:[G.o,G.q,G.u].map(a=>[a.look,a.racket])});
  hot?.ready?.(d=>{ if(!d?.pts||!d.pick) return; Object.assign(PICK,d.pick); pickLevel(d.level); begin(); d.looks?.forEach(([l,r],i)=>Array.isArray(l)&&Object.assign([G.o,G.q,G.u][i],{look:l,racket:r})); Object.assign(G,{pts:d.pts,games:d.games,sv:d.sv||0,best:d.best}); setupServe(); dressMatch(); setPause(true); });
});
