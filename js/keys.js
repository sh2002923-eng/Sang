// 조작키. 혼자 쓸 때와 한 컴퓨터를 둘이 쓸 때를 따로 두고, 화면에서 바꿀 수 있다.
// 이동은 게임 안에서 늘 1P는 W A S D, 2P는 화살표라는 이름으로 쓰고, 실제로 누른 키를 여기서 그 이름으로 바꾼다.
const ACTS=[['up','위'],['left','왼쪽'],['down','아래'],['right','오른쪽'],['back','백핸드'],['fore','포핸드, 서브'],['slice','슬라이스'],['smash','스매시']];
const WASD={up:'KeyW',left:'KeyA',down:'KeyS',right:'KeyD'}, ARROWS={up:'ArrowUp',left:'ArrowLeft',down:'ArrowDown',right:'ArrowRight'}, CANON=[WASD,ARROWS];
const BASIC={one:[{...WASD,back:'ShiftLeft',fore:'Space',slice:'KeyQ',smash:'KeyE'}], two:[{...WASD,back:'KeyF',fore:'KeyG',slice:'KeyV',smash:'KeyB'},{...ARROWS,back:'KeyK',fore:'KeyL',slice:'Semicolon',smash:'Quote'}]};
// 예전부터 쓰던 키. 다른 곳에 정해 두지 않았으면 그대로 통한다
const SPARE1={Space:[0,'fore'],ShiftLeft:[0,'back'],KeyQ:[0,'back',true]};
const SPARE={one:{...SPARE1,ShiftRight:[0,'back']}, two:{...SPARE1,PageUp:[1,'fore'],Numpad9:[1,'fore'],Period:[1,'fore'],PageDown:[1,'back'],Numpad3:[1,'back'],Comma:[1,'back'],Home:[1,'fore',true],End:[1,'back',true],Slash:[1,'auto',true]}};
const BIND=structuredClone(BASIC); let easyHit=false;
try{
  const s=JSON.parse(localStorage.getItem('tennis-keys')||'{}'); easyHit=s.easy===true;
  for(const m of ['one','two']){
    const used=Object.values(s[m]||{}).flatMap(o=>Object.values(o||{}));    // 스매시 키가 생기기 전에 저장한 설정에는 안 쓰는 키를 골라 채운다
    for(const [i,o] of (Array.isArray(s[m])?s[m]:[]).entries()) if(o&&!o.smash&&BIND[m][i]){ o.smash=[BASIC[m][i].smash,'KeyR','KeyT','KeyC','KeyX','KeyM','KeyN'].find(c=>!used.includes(c)); used.push(o.smash); }
    const all=BIND[m].map((b,i)=>ACTS.map(([a])=>s[m]?.[i]?.[a])), flat=all.flat();
    if(flat.every(c=>typeof c==='string'&&/^\w{2,20}$/.test(c))&&new Set(flat).size===flat.length) BIND[m].forEach((b,i)=>ACTS.forEach(([a],j)=>b[a]=all[i][j]));
  }
}catch{}
const saveKeys=()=>{ try{ localStorage.setItem('tennis-keys',JSON.stringify({...BIND,easy:easyHit})); }catch{} };
const NAMES={Space:'Space',ShiftLeft:'Shift',ShiftRight:'오른쪽 Shift',ArrowUp:'↑',ArrowLeft:'←',ArrowDown:'↓',ArrowRight:'→',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',BracketLeft:'[',BracketRight:']',Minus:'-',Equal:'=',Backquote:'`',Enter:'Enter',Backspace:'지우기',Tab:'Tab',CapsLock:'Caps',PageUp:'PgUp',PageDown:'PgDn',Home:'Home',End:'End',Insert:'Ins',Delete:'Del'};
const codeName=c=>NAMES[c]||c.replace(/^Key|^Digit/,'').replace('Numpad','숫자판 ');
const keyLabel=(who,act,m=G.two?'two':'one')=>codeName(BIND[m][who][act]);
const moveLabel=(who,m)=>{ const b=BIND[m][who]; return ARROWS.up===b.up&&ARROWS.left===b.left&&ARROWS.down===b.down&&ARROWS.right===b.right?'화살표':['up','left','down','right'].map(a=>codeName(b[a])).join(' '); };
// 누른 키가 누구의 무슨 동작인지: {who, act} 또는 예전 키 {who, hit}
function readKey(c){
  const m=G.two?'two':'one', B=BIND[m];
  for(let who=0;who<B.length;who++) for(const [act] of ACTS) if(B[who][act]===c) return {who,act};
  if(m==='one'&&/^Arrow/.test(c)) return {who:0,move:c};         // 혼자 할 때는 화살표로도 움직인다
  const s=SPARE[m][c]; return s?{who:s[0],hit:[s[1],!!s[2]]}:null;
}
const held=new Map();                                            // 누르고 있는 키가 뜻하는 이동
function gameKey(e){
  const k=readKey(e.code); if(!k) return; e.preventDefault(); const a=k.who?(G.versus?G.o:G.q):G.p, move=k.move||CANON[k.who][k.act];
  if(move){ held.set(e.code,move); keys.add(move); if(!e.repeat) tapMove(a,move); return; }
  if(e.repeat) return; const [kind,slice]=k.hit||(k.act==='slice'?['auto',true]:[k.act,false]); pressSwing(easyHit&&kind!=='smash'?'auto':kind,slice,a);
}
function freeKey(c){ const m=held.get(c); held.delete(c); if(m&&![...held.values()].includes(m)) keys.delete(m); }

// ───────── 조작키 바꾸기 화면 ─────────
let keyTab='one', waiting=null;
function drawKeys(msg=''){
  document.querySelectorAll('#keyTabs button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===keyTab)); $('easy').setAttribute('aria-pressed',easyHit); $('easy').textContent=`한 키로 치기: ${easyHit?'켬':'끔'}`;
  $('keyCards').className=keyTab; $('keyCards').innerHTML=BIND[keyTab].map((b,i)=>`<div class="kc k${i}"><h3>${keyTab==='two'?i+1+'P':'내 키'}</h3><div class="kg">${ACTS.map(([a,n])=>{ const on=waiting?.[0]===i&&waiting[1]===a; return `<button class="k-${a}${on?' on':''}" data-w="${i}" data-a="${a}" aria-label="${n}, 지금 ${codeName(b[a])}"><b>${on?'?':codeName(b[a])}</b><small>${n}</small></button>`; }).join('')}</div></div>`).join('');
  $('keyMsg').textContent=msg||(waiting?'쓰고 싶은 키를 누르세요. Esc는 취소예요.':easyHit?'포핸드 키나 백핸드 키 중 아무거나 눌러도 공이 오는 쪽으로 쳐요.':'바꾸고 싶은 칸을 누르고 새 키를 누르세요.');
}
function openKeys(){ keyTab=(G.phase==='menu'?pair():G.two)?'two':'one'; waiting=null; $('keysP').hidden=false; drawKeys(); $('keyOk').focus(); }
function closeKeys(){ waiting=null; $('keysP').hidden=true; labelKeys(); if(G.paused) $('resume').focus(); else document.activeElement.blur(); }
function setKey(e){
  const c=e.code; if(!waiting){ if(c==='Escape') closeKeys(); return; }
  e.preventDefault(); if(e.repeat) return; if(c==='Escape'){ waiting=null; drawKeys(); return; }
  if(!c||c==='KeyP'||/^(F\d+|Control|Alt|Meta|OS|Context|Lang|Kana|Convert|NonConvert|Print|NumLock|ScrollLock)/.test(c)){ drawKeys('이 키는 쓸 수 없어요. 다른 키를 눌러 주세요.'); return; }
  const [i,a]=waiting, B=BIND[keyTab], old=B[i][a]; let msg='';
  B.forEach((b,j)=>ACTS.forEach(([x,n])=>{ if(b[x]===c&&!(i===j&&a===x)){ b[x]=old; msg=`${keyTab==='two'?j+1+'P ':''}${n}에 쓰던 키라서 서로 바꿨어요.`; } }));
  B[i][a]=c; waiting=null; saveKeys(); sound('ok'); drawKeys(msg); document.querySelector(`#keyCards [data-w="${i}"][data-a="${a}"]`).focus();
}
// 메뉴 설명, 멈춤 창, 경기 화면의 키 이름을 지금 설정에 맞춘다
function labelKeys(){
  const two=G.phase==='menu'?pair():G.two, m=two?'two':'one', say=i=>`${moveLabel(i,m)} 이동(두 번 톡톡 대시), ${keyLabel(i,'fore',m)} 포핸드, ${keyLabel(i,'back',m)} 백핸드, ${keyLabel(i,'slice',m)} 슬라이스, ${keyLabel(i,'smash',m)} 스매시`;
  const hand='화면 왼쪽을 누르고 밀어서 이동(더 멀리 당기면 달리기), 오른쪽 버튼으로 치기';
  $('k1').textContent=TOUCH?'손':two?'1P':'키'; $('k1t').textContent=TOUCH?hand:say(0); if(two) $('k2t').textContent=say(1);
  const put=(id,who,a)=>$(id).firstElementChild.textContent=keyLabel(who,a,m); put('kF',0,'fore'); put('kB',0,'back'); put('kS',0,'slice'); put('kM',0,'smash'); $('move').firstElementChild.textContent=moveLabel(0,m); if(two){ put('kF2',1,'fore'); put('kB2',1,'back'); put('kS2',1,'slice'); put('kM2',1,'smash'); $('mv2').textContent=moveLabel(1,m); }
  $('stop1').textContent=TOUCH?'손':two?'1P':'키'; $('stop1t').textContent=TOUCH?hand:say(0); $('stop2').hidden=$('stop2t').hidden=!two; if(two) $('stop2t').textContent=say(1);
}
if(TOUCH){ $('dashT').textContent='조이스틱을 가고 싶은 쪽으로 더 멀리 당기기. 파란 막대가 남은 힘'; $('keyB').textContent=$('keyB2').textContent='버튼 위치'; $('keyB').onclick=$('keyB2').onclick=()=>{ audioOn(); sound('ok'); openPlace(); }; document.body.classList.add('touch'); }
else $('keyB').onclick=$('keyB2').onclick=()=>{ audioOn(); sound('ok'); openKeys(); };
$('keyTabs').onclick=e=>{ const k=e.target.dataset.k; if(k){ keyTab=k; waiting=null; sound('move'); drawKeys(); } };
$('keyCards').onclick=e=>{ const b=e.target.closest('button'); if(b){ waiting=[+b.dataset.w,b.dataset.a]; sound('move'); drawKeys(); } };
$('easy').onclick=()=>{ easyHit=!easyHit; waiting=null; saveKeys(); sound('move'); drawKeys(); };
$('keyReset').onclick=()=>{ BIND[keyTab]=structuredClone(BASIC[keyTab]); waiting=null; saveKeys(); sound('back'); drawKeys('처음 키로 되돌렸어요.'); };
$('keyOk').onclick=()=>{ sound('ok'); closeKeys(); };

// ───────── 휴대폰: 치는 버튼 위치 옮기기 ─────────
// 손 크기와 화면이 저마다 달라서, 버튼 묶음을 끌어다 놓을 수 있다. 세로 화면과 가로 화면을 따로 기억한다. 값은 처음 자리에서 옮긴 거리(px)
const PLACE={}; let placing=null; try{ const s=JSON.parse(localStorage.getItem('tennis-place')||'{}'); for(const k of ['tall','wide']) if(Array.isArray(s[k])&&s[k].length===2&&s[k].every(Number.isFinite)) PLACE[k]=s[k]; }catch{}
const placeKey=()=>innerWidth>innerHeight?'wide':'tall';
// 화면 밖이나 조이스틱 자리까지는 못 가게 막는다
function setPlace(x,y){
  const r=$('right'); r.style.translate=''; const b=r.getBoundingClientRect(); if(!b.width) return; const left=Math.min(b.left,Math.max(8,innerWidth*.28)), v=[clamp(x,left-b.left,Math.max(0,innerWidth-8-b.right)),clamp(y,Math.min(0,innerHeight*.3-b.top),Math.max(0,innerHeight-8-b.bottom))].map(Math.round);
  PLACE[placeKey()]=v; r.style.translate=`${v[0]}px ${v[1]}px`;
}
function fitPlace(){ if(!TOUCH) return; const v=PLACE[placeKey()]; if(v?.[0]||v?.[1]) setPlace(...v); else $('right').style.translate=''; }
let placeHud=false;
function openPlace(){ placeHud=$('hud').hidden; $('hud').hidden=false; document.body.classList.add('place'); $('placeP').hidden=false; fitPlace(); $('placeOk').focus(); }
function closePlace(){ try{ localStorage.setItem('tennis-place',JSON.stringify(PLACE)); }catch{} placing=null; document.body.classList.remove('place'); $('placeP').hidden=true; $('hud').hidden=placeHud; }
$('right').addEventListener('pointerdown',e=>{ if($('placeP').hidden) return; const v=PLACE[placeKey()]||[0,0]; placing={id:e.pointerId,x:e.clientX-v[0],y:e.clientY-v[1]}; $('right').setPointerCapture(e.pointerId); e.preventDefault(); e.stopPropagation(); },true);
$('right').addEventListener('pointermove',e=>{ if(placing?.id===e.pointerId) setPlace(e.clientX-placing.x,e.clientY-placing.y); });
for(const k of ['pointerup','pointercancel']) $('right').addEventListener(k,()=>placing=null);
$('placeX').onclick=()=>{ delete PLACE[placeKey()]; fitPlace(); sound('back'); }; $('placeOk').onclick=()=>{ sound('ok'); closePlace(); };
addEventListener('resize',()=>{ if(!$('hud').hidden) fitPlace(); }); new MutationObserver(()=>{ if(!$('hud').hidden) fitPlace(); }).observe($('hud'),{attributes:true,attributeFilter:['hidden']});
