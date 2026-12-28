// 메뉴, 화면 표시, 키보드와 터치 입력, 게임 루프
let step3=0, pics={chars:[],rackets:[],courts:[]};
const STEPS=[
  {key:'char',  title:'캐릭터 고르기', list:CHARS,   pic:'chars',   bg:['#ffd3cf','#c9f3ec','#ffe9a8','#dfe3ff','#cfe3ff','#e6d9ff']},
  {key:'racket',title:'라켓 고르기',   list:RACKETS, pic:'rackets', bg:['#ffe0dc','#fff0b8','#d6e9ff','#d5f5e2','#ffe0f1']},
  {key:'court', title:'코트 고르기',   list:COURTS,  pic:'courts',  bg:['#fff','#fff','#fff']}];
const idle=()=>['menu','over'].includes(G.phase);

function drawBars(){
  const c=CHARS[PICK.char], r=RACKETS[PICK.racket], withR=step3===1;
  $('bars').innerHTML=STATS.map(([k,n])=>{
    const base=c[k], now=withR?total(k):base;
    return `<div class="bar" aria-label="${n} ${now}"><span>${n}</span><div>${[1,2,3,4,5,6].map(i=>`<i class="${i<=Math.min(base,now)?'f':i<=now?'up':i<=base?'down':''}"></i>`).join('')}</div></div>`;
  }).join('');
}
function showInfo(){
  const s=STEPS[step3], it=s.list[PICK[s.key]];
  $('iN').textContent=it.name; $('iT').textContent=step3===0?`${it.type}, 필살샷 「${it.ult}」`:it.note;
  $('bars').hidden=step3===2; $('levels').hidden=$('modes').hidden=step3!==2; if(step3<2) drawBars();
  document.querySelectorAll('.card').forEach((c,i)=>c.setAttribute('aria-pressed',i===PICK[s.key]));
}
function openStep(n){
  step3=n; const s=STEPS[n]; $('mT').textContent=s.title;
  [...$('steps').children].forEach((l,i)=>l.classList.toggle('on',i===n));
  $('cards').innerHTML=s.list.map((it,i)=>`<button class="card ${s.key}" data-i="${i}" style="--c:${s.bg[i]}"><img alt="" src="${pics[s.pic][i]||''}"><span>${it.name}</span></button>`).join('');
  $('back').hidden=n===0; $('nav').style.gridTemplateColumns=n===0?'1fr':''; $('next').textContent=n===2?'경기 시작!':'결정'; showInfo();
}
function choose(i,quiet){
  const s=STEPS[step3], n=s.list.length; i=(i+n)%n; const same=PICK[s.key]===i; PICK[s.key]=i; showInfo();
  if(!same&&!quiet) sound('move'); if(step3<2) showDemo(step3===0?(i%2?'back':'fore'):'fore');
  try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{}
}
function confirmStep(){ audioOn(); sound('ok'); if(step3<2) openStep(step3+1); else begin(); }
function goBack(){ if(step3>0){ sound('back'); openStep(step3-1); } }
function openMenu(n=0){
  G.phase='menu'; G.paused=false; G.cine=G.review=null; $('ult').hidden=true; $('flash').style.opacity=0; G.ball.live=false; for(const a of crew()) a.mood=''; for(const id of ['stop','end','hud','pause','vs']) $(id).hidden=true;
  $('call').classList.remove('show'); $('tag').style.visibility='hidden'; $('menu').hidden=false; document.body.classList.add('menu'); openStep(n); showDemo('fore');
}
function pickLevel(d){
  G.level=d; document.querySelectorAll('#levels button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.d===d));
  try{ localStorage.setItem('tennis-level',d); }catch{}
}
function pickMode(m){ PICK.mode=m; document.querySelectorAll('#modes button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.m===m)); try{ localStorage.setItem('tennis-pick',JSON.stringify(PICK)); }catch{} }
function begin(){
  audioOn(); $('menu').hidden=$('end').hidden=true; $('hud').hidden=true; $('pause').hidden=false; document.body.classList.remove('menu'); document.activeElement.blur();
  newMatch(); dressMatch();
}
function dressMatch(){
  enterCourt(PICK.court); shown=null; placePeople(); P.length=0;
  $('nP').textContent=G.duo?'우리':'나'; $('nO').textContent=G.duo?'상대':CHARS[G.o.look].name; $('fP').src=pics.chars[G.p.look]; $('fO').src=pics.chars[G.o.look]; drawMatch(0,G.time,true);
}
function setPause(on){
  if(idle()) return;
  G.paused=on; keys.clear(); $('stop').hidden=!on; if(on) $('resume').focus(); else document.activeElement.blur();
}

// ───────── 매 프레임 ─────────
let prev=0, acc=0, clock=0, slowN=0; const pv=new V3();
function hud(){
  const b=G.ball, intro=G.phase==='intro'; $('hud').hidden=intro||idle()||!!G.cine||!!G.review;
  $('vs').hidden=!intro; if(intro){ const mine=G.t<1.7, a=mine?G.p:G.o, w=$('vs').firstElementChild, c=CHARS[a.look]; w.className=mine?'who':'who o'; const m=mine?G.q:G.u; w.children[0].textContent=c.name+(G.duo?' & '+CHARS[m.look].name:''); w.children[1].textContent=G.duo?(mine?'나와 파트너':'상대 팀'):`${mine?'나':'상대'}, ${c.type}, ${RACKETS[a.racket].name} 라켓`; }
  // 다가오는 공이 어느 쪽인지 키를 밝혀 알려 준다 (쉬움, 보통)
  let lit='';
  if(G.phase==='rally'&&G.last==='o'&&b.vy>0&&b.y<G.p.y+.5&&G.level<2&&(!G.plan||G.plan.who===G.p)) lit=b.x+b.vx*(contactY()-b.y)/b.vy>=G.p.x?'F':'B';
  $('kF').classList.toggle('lit',lit==='F'||(server()===G.p&&(G.phase==='serve'||G.phase==='toss'))); $('kB').classList.toggle('lit',lit==='B');
  const full=G.gauge>=100; $('gaugeI').style.width=G.gauge+'%'; $('gauge').classList.toggle('full',full); $('gaugeT').textContent=full?'필살샷 준비 완료!':'필살 게이지';
  const T=G.tag, e=$('tag'), age=T?(performance.now()-T.t)/900:2;
  if(age<1&&!intro&&!idle()&&!G.cine){ pv.set(T.x,T.z+1,T.y).project(cam); e.textContent=T.text; e.className='q'+T.q; e.style.visibility='visible'; const half=e.offsetWidth/2+8; e.style.opacity=Math.min(1,(1-age)*3); e.style.transform=`translate(${clamp((pv.x+1)/2*W,half,W-half)}px,${(1-pv.y)/2*H-age*46}px) translate(-50%,-100%) scale(${Math.min(1,.4+age*7)})`; } else e.style.visibility='hidden';
}
function frame(now){
  const dt=Math.min(.05,(now-prev)/1000); prev=now; if(!G.paused) clock+=dt;
  slowN=dt>.026?slowN+1:Math.max(0,slowN-1); if(slowN>50&&maxDPR>.75){ maxDPR=maxDPR>1?1:.75; slowN=0; resize(); }   // 느린 기기에서는 해상도를 낮춘다
  $('rev').hidden=!G.review;
  if(G.phase==='menu') drawMenu(dt,clock);
  else if(G.cine){
    if(!G.paused) G.cine.t+=dt; const c=CHARS[PICK.char], k=G.cine.t/CINE;
    $('ult').hidden=k<.2; $('ult').firstElementChild.textContent=c.name; $('ult').lastElementChild.textContent=c.ult; $('ult').style.setProperty('--u',c.shirt==='#ffffff'?c.trim:c.shirt);
    $('flash').style.opacity=k<.05?1-k*20:k>.88?(k-.88)*8:0;
    hud(); if(k>=1){ G.cine=null; $('ult').hidden=true; $('flash').style.opacity=0; placePeople(); if(G.tag) G.tag.t=performance.now(); sound('special'); drawMatch(0,clock); } else drawCine(clock);
  }else{
    if(!G.paused&&!idle()){
      let k=1; if(G.slow>0){ G.slow-=dt; k=.22; }                // 잘 맞은 순간은 느리게
      acc+=dt*k; while(acc>=STEP){ step(STEP); acc-=STEP; }
      if(G.ball.live){ G.ball.trail.push([G.ball.x,G.ball.y,G.ball.z]); if(G.ball.trail.length>18) G.ball.trail.shift(); }
    }
    hud(); drawMatch(G.paused?0:dt,clock);
  }
  requestAnimationFrame(frame);
}

// ───────── 입력 ─────────
const onButton=()=>document.activeElement?.tagName==='BUTTON';
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return; const c=e.code;
  if(G.phase==='menu'){
    const n=PICK[STEPS[step3].key], go={KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1,KeyW:-3,ArrowUp:-3,KeyS:3,ArrowDown:3}[c];
    if(go){ e.preventDefault(); const t=n+go; if(Math.abs(go)===1||(t>=0&&t<STEPS[step3].list.length)) choose(t); document.activeElement.blur(); }
    else if((c==='Space'||c==='Enter')&&!onButton()){ e.preventDefault(); if(!e.repeat) confirmStep(); }
    else if(c==='Escape') goBack();
    return;
  }
  if((c==='Escape'||c==='KeyP')&&!e.repeat){ setPause(!G.paused); return; }
  if(G.paused||idle()) return;                                   // 멈춤, 결과 창에서는 버튼의 기본 동작을 살린다
  if(/^Key[WASD]$/.test(c)){ keys.add(c); e.preventDefault(); }
  if(c==='Space'){ e.preventDefault(); if(!e.repeat) pressSwing('fore'); }
  if(c.startsWith('Shift')&&!e.repeat) pressSwing('back');
  if(c==='KeyQ'&&!e.repeat) pressSwing('back',true);
  if(c==='KeyE'&&!e.repeat) pressSwing('fore',true);
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>setPause(true));
document.addEventListener('visibilitychange',()=>{ if(document.hidden) setPause(true); });
addEventListener('resize',resize);
$('cards').onclick=e=>{ const b=e.target.closest('.card'); if(b){ audioOn(); choose(+b.dataset.i); b.blur(); } };
$('next').onclick=e=>{ e.currentTarget.blur(); confirmStep(); }; $('back').onclick=e=>{ e.currentTarget.blur(); goBack(); };
$('levels').onclick=e=>{ if(e.target.dataset.d){ pickLevel(+e.target.dataset.d); sound('move'); e.target.blur(); } };
$('modes').onclick=e=>{ if(e.target.dataset.m){ pickMode(+e.target.dataset.m); sound('move'); e.target.blur(); } };
$('again').onclick=begin; $('change').onclick=$('quit').onclick=()=>openMenu(0);
$('resume').onclick=()=>setPause(false); $('pause').onclick=()=>setPause(true);
$('mute').onclick=e=>{ audioOn(); setMuted(!muted); e.target.textContent=muted?'소리 끔':'소리 켬'; e.target.blur(); };
$('kF').onpointerdown=()=>pressSwing('fore'); $('kB').onpointerdown=()=>pressSwing('back'); $('kS').onpointerdown=()=>pressSwing('auto',true);
$('c').onpointerdown=()=>{ if(G.phase==='intro') pressSwing('fore'); };
const pad=$('pad'), nub=pad.firstElementChild;
const drag=e=>{ const r=pad.getBoundingClientRect(), x=(e.clientX-r.left-r.width/2)/45, y=(e.clientY-r.top-r.height/2)/45, n=Math.max(1,Math.hypot(x,y)); stick.x=x/n; stick.y=y/n; nub.style.transform=`translate(${stick.x*36}px,${stick.y*36}px)`; };
pad.onpointerdown=e=>{ pad.setPointerCapture(e.pointerId); drag(e); };
pad.onpointermove=e=>{ if(pad.hasPointerCapture(e.pointerId)) drag(e); };
pad.onpointerup=pad.onpointercancel=()=>{ stick.x=stick.y=0; nub.style.transform=''; };

// ───────── 시작 ─────────
let level=1;
try{ level=+(localStorage.getItem('tennis-level')??1); const s=JSON.parse(localStorage.getItem('tennis-pick')||'{}'); for(const {key,list} of STEPS) if(list[s[key]]) PICK[key]=s[key]; PICK.mode=s.mode?1:0; }catch{}
pickMode(PICK.mode);
pickLevel(LEVELS[level]?level:1); openMenu(0); resize(); 
const font=document.fonts?Promise.race([document.fonts.load('20px Jua','스매시 테니스'+COURTS.map(c=>c.name).join('')).catch(()=>{}),new Promise(r=>setTimeout(r,1500))]):Promise.resolve();
font.then(()=>{                                                  // 광고판 글씨 때문에 글꼴을 기다렸다가 그림을 찍는다
  pics=makePictures(); shown=null; resize(); openMenu(0); requestAnimationFrame(frame);
  // 페이지가 새 버전으로 바뀌어도 점수를 이어 간다
  const hot=window.claude?.hot;
  hot?.snapshot?.(()=>['menu','over','final'].includes(G.phase)?{}:{pts:G.pts,games:G.games,server:G.server,level:G.level,best:G.best,pick:PICK,sv:G.sv,looks:[G.o,G.q,G.u].map(a=>[a.look,a.racket])});
  hot?.ready?.(d=>{ if(!d?.pts||!d.pick) return; Object.assign(PICK,d.pick); pickLevel(d.level); begin(); d.looks?.forEach(([l,r],i)=>Object.assign([G.o,G.q,G.u][i],{look:l,racket:r})); Object.assign(G,{pts:d.pts,games:d.games,sv:d.sv||0,best:d.best}); setupServe(); dressMatch(); setPause(true); });
});
