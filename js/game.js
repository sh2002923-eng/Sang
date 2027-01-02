// 게임 규칙과 물리. 화면(view.js)과 메뉴, 입력(ui.js)은 여기 있는 G를 읽는다
// ───────── 상수. 단위는 m, s. x: 좌우, y: 앞뒤(네트 0, 내 쪽 +), z: 높이 ─────────
const HALF_W = 4.115, HALF_L = 11.885, BOX = 6.4, NET = .95, GRAV = 11, BACK = 17.4, STEP = 1/120;
const SETS = [3,4,6];                                           // 고를 수 있는 판 수. 먼저 이만큼 따면 승리
const winGames = () => netOn()?LINK.games:PICK.games;             // 온라인은 방을 만든 사람의 설정
const CONTACT = .13;      // 키를 누른 뒤 라켓이 공을 맞히는 이상적인 시점
const SWING = .5;         // 스윙 동작 길이
const TOSS_V = 6.4, TOSS_PEAK = TOSS_V/GRAV;
const SIDE = 1.12;        // 몸에서 라켓 중심까지의 거리
// 능력치: 20칸을 네 가지에 나눠 넣는다. 한 가지에 10칸까지. 라켓의 값은 칸 수에 더해진다
const STATS = [['spd','속도'],['pow','파워'],['tec','정확도'],['rng','범위']];
const CELLS = 20, CELLMAX = 10, CELLTOP = 12;
// 필살샷. 능력치와 상관없이 마음대로 고르고, 나가는 것도 효과도 서로의 능력치와 상관없다
const ULTEASE = 1.11;     // 필살샷이 나가는 타이밍의 너비. 정확도를 가득 채운 사람과 같다
const ULTS = [
  {fx:'fire',  name:'불꽃 스트라이크', note:'가장 빠른 공. 받아 낸 상대가 라켓을 놓쳐요'},
  {fx:'curve', name:'회오리 커브',     note:'날아가면서 옆으로 크게 휘어요'},
  {fx:'quake', name:'대지 강타',       note:'땅이 흔들려 상대 발이 묶이고, 공은 머리 위로 튀어요'},
  {fx:'clone', name:'별똥별 분신',     note:'공이 셋으로 보여요. 네트를 넘을 때 진짜만 남아요'},
  {fx:'giant', name:'왕공 폭탄',       note:'무거운 공. 받아 낸 상대가 뒤로 쭉 밀려나요'},
  {fx:'hop',   name:'용수철 바운드',   note:'땅에 닿는 순간 상대 반대쪽으로 확 튀어요'},
  {fx:'ice',   name:'꽁꽁 얼음샷',     note:'받아 낸 상대의 발이 그 자리에 얼어붙어요'},
  {fx:'ghost', name:'유령 공',         note:'네트를 넘으면 공이 투명해져요. 바닥 그림자를 보고 받아야 해요'}];
const RACKETS = [
  {id:'basic',   name:'올라운더', note:'누구에게나 잘 맞는 기본 라켓', spd:0,pow:0,tec:0,rng:0,  a:'#ff4b3e',b:'#ffffff', w:.165,h:.215, gauge:1},
  {id:'thunder', name:'썬더',     note:'공이 아주 빨라져요. 타이밍은 까다로워요', spd:0,pow:5,tec:-2,rng:0, a:'#ffc400',b:'#25253a', w:.155,h:.22, gauge:1},
  {id:'focus',   name:'포커스',   note:'타이밍이 조금 어긋나도 정확해요', spd:0,pow:-2,tec:5,rng:0, a:'#2f8bff',b:'#c9f1ff', w:.15,h:.2, gauge:1},
  {id:'wide',    name:'빅 헤드',  note:'머리가 커서 먼 공도 닿아요', spd:-2,pow:0,tec:0,rng:5, a:'#19b56b',b:'#eaff6b', w:.215,h:.255, gauge:1},
  {id:'feather', name:'깃털',     note:'가벼워서 빨리 뛰고, 필살 게이지가 빨리 차요', spd:3,pow:-2,tec:0,rng:0, a:'#ff7fc4',b:'#ffffff', w:.16,h:.21, gauge:1.6}];
const COURTS = [
  {name:'클레이 스타디움', note:'햇살 좋은 낮'},
  {name:'나이트 시티', note:'불빛 가득한 밤'},
  {name:'인하대 잔디', note:'모래 섞인 인조 잔디와 아파트 숲'},
  {name:'인하대 하드', note:'파란 하드 코트와 소나무'},
  {name:'실내 코트', note:'햇살 드는 나무 지붕 아래 주황 코트'},
  {name:'블랙 아레나', note:'조명이 쏟아지는 검은 코트 결승전'}];
const MODES = [
  {name:'혼자 단식', note:'나 대 컴퓨터, 1 대 1'},
  {name:'혼자 복식', note:'나와 컴퓨터 파트너, 2 대 2'},
  {name:'둘이 한 팀', note:'친구와 한 팀, 컴퓨터와 2 대 2'},
  {name:'둘이 대결', note:'1P 대 2P, 화면을 나눠서 1 대 1'},
  {name:'온라인 1 대 1', note:'다른 노트북에 있는 친구와 한 명씩'},
  {name:'온라인 2 대 2', note:'노트북이나 휴대폰 2~4대로 네 명까지, 대기실에서 팀 정하기'}];
// 이 노트북에서 두 사람이 하는 모드인지. 온라인 2 대 2는 한 노트북에 한 명이나 두 명이 앉는다
const apart = () => PICK.mode===2&&PICK.far===1;              // 둘이 한 팀을 노트북 두 대로
const pair = () => (PICK.mode===2&&!apart())||PICK.mode===3||(PICK.mode===5&&PICK.here===2);
const RACK0 = ['','','','',0,0,'',0];                          // 라켓 꾸미기의 처음 값. 색이 ''이면 라켓 원래 색
const PICK0 = [0,1,0,'#4a2c1f',0,0,0,'#ff4b3e',0,...RACK0,0]; // 값이 빠졌을 때 쓰는 차림. 순서는 wear.js의 PARTS
// 남자와 여자의 기본 캐릭터. 둘이 한 팀이 되면 숨은 연출이 나온다 (isPair)
const HOSTS = [[0,1,12,'#1d1b22',0,0,0,'#ffffff',2,...RACK0,1],[1,0,13,'#5b3526',0,0,0,'#ffffff',1,...RACK0,2]];
// side: 복식에서 내(1P) 자리. 0 오른쪽(포), 1 왼쪽(백)
const PICK = {mode:0, side:0, racket:0, racket2:0, court:0, here:1, games:6, look:HOSTS[0], look2:HOSTS[1], pts:[5,5,5,5], pts2:[5,5,5,5], ult:0, ult2:1};
const cells = (pts,r) => STATS.map(([k],i)=>clamp(pts[i]+RACKETS[r][k],0,CELLTOP));
const cell = (k,a) => cells(a.pts,a.racket)[STATS.findIndex(s=>s[0]===k)], total = (k,a) => 1+.4*cell(k,a);
// 구질: 중력(회전에 따른 체공), 바운드 높이, 바운드 뒤 남는 속도
const SPIN = {
  top:   {g:11,  up:.76, go:.8,  name:'스트로크'},
  moon:  {g:11,  up:.8,  go:.8,  name:'문볼'},                  // 높이 띄워 깊게 떨어뜨리는 공
  slice: {g:7.4, up:.5,  go:.8,  name:'슬라이스'},
  drop:  {g:8,   up:.5,  go:.42, name:'드롭샷'},
  volley:{g:11,  up:.62, go:.74, name:'발리'},
  smash: {g:11,  up:.86, go:.86, name:'스매시'},
  quake: {g:16,  up:1.4,  go:.45, name:'대지 강타'}};          // 필살샷. 세게 내리찍혀 높이 솟는다
const SMASH = 1.5;        // 스매시로 칠 수 있는 가장 낮은 높이
const NET_ZONE = 8;       // 이 안쪽에서 바운드 전에 치면 발리
const LEVELS = [          // 공 비행시간, 속도, 앞으로 달려들 때 배율, 반응, 실수율, 코너 공략, 서브 비행시간, 빈 곳을 노릴 확률, 짧은 각도, 드롭샷 확률, 칠 곳을 정하고 자세를 잡는 시점(치기 몇 초 전), 내 타이밍 폭
  {name:'쉬움',   T:1.5,  speed:2.8, dash:1.35, react:.32, err:.10,  wide:2.1,  serve:1.1, smart:.45, short:7.2, drop:0, read:0.7, win:1.15},
  {name:'보통',   T:1.15, speed:3.8, dash:1.6,  react:.24, err:.065, wide:3.0,  serve:.88, smart:.7, short:6.2, drop:.05, read:0.55, win:.95},
  {name:'어려움', T:1.02, speed:4.4, dash:1.75, react:.17, err:.04,  wide:3.4,  serve:.74, smart:.85, short:5.2, drop:.08, read:0.46, win:.88},
  {name:'최강',   T:.9,   speed:5.1, dash:1.9,  react:.12, err:.02,  wide:3.65, serve:.66, smart:.95, short:4.6, drop:.11, read:0.38, win:.78}];
const MATE = {T:1.15, speed:4.2, dash:1.3, react:.2, err:.05, wide:2.9, serve:.9, smart:.7, short:6.2, drop:.03, read:.5};   // 복식 파트너
const $ = id => document.getElementById(id);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v)), lerp = (a,b,t) => a+(b-a)*t;
const rnd = (a,b) => a+Math.random()*(b-a);

// ───────── 상태 ─────────
const person = (team,me=false) => ({me, team, x:0, y:0, r:team==='p'?1:-1, f:team==='p'?-1:1, home:1, net:false, vx:0, vy:0, run:0, swing:null, toss:false, mood:'', look:PICK0, racket:0, pts:PICK.pts, ult:0, dir:0, yaw:0, ready:null, prep:0, gauge:0, stam:1, dash:false, tap:''});
const G = {phase:'menu', paused:false, level:1, t:0, time:0,
  duo:false, sv:0, recv:null, weak:false,
  p:person('p',true), o:person('o'), q:person('p'), u:person('o'),   // 나, 상대, 파트너, 상대 2
  ball:{x:0,y:0,z:-9,vx:0,vy:0,vz:0,ax:0,g:GRAV,spin:'top',live:false,trail:[]},
  pts:{p:0,o:0}, games:{p:0,o:0}, server:'p', second:false,
  last:null, bounces:0, isServe:false, netHit:false, rally:0, best:0, land:null, plan:null, fx:[],
  two:false, versus:false, special:false, slow:0, shake:0, hype:0,
  cine:null, review:null, close:null, hist:[], winner:'', dead:false, wait:null};
for(const k of ['p','o','q','u']) G[k].slot=k;                    // 3D 몸을 넣어 둘 자리
const isMe = a => a.me;
// 키보드는 같은 방향을 빠르게 두 번, 조이스틱은 멀리 당기면 대시(ui.js의 padRun). 힘이 남은 만큼 달린다
const DASH={gap:280, speed:1.65, use:1.1, rest:2.2, min:.3};
function tapMove(a,code,now=performance.now()){
  const twice=a.tap===code&&now-a.tapT<DASH.gap; a.tap=twice?'':code; a.tapT=now;
  if(twice) startDash(a);
}
function startDash(a){
  if(a.dash||a.stam<DASH.min||G.paused||G.cine?.who===a||G.phase!=='rally') return false;
  a.dash=true; sound('dash'); G.fx.push({k:'dust',x:a.x,y:a.y,z:.05}); return true;
}
// 화면에 쓰는 이름
// 받침이 있으면 '이', 없으면 '가'
const ga = n => { const c=n.charCodeAt(n.length-1)-0xac00; return n+(c>=0&&c<11172?c%28?'이':'가':/[013678LMNRlmnr]$/.test(n)?'이':'가'); };
const TOUCH = matchMedia('(pointer:coarse)').matches;            // 휴대폰, 태블릿. 키보드를 나눠 쓰는 모드는 뺀다
const nameOf = a => G.two&&a.me?(a===G.p?'1P':'2P'):a===G.p?'나':a.nick?a.nick:a===G.q?'파트너':'상대';
const keys = new Set(), stick = {x:0,y:0};
const L = () => LEVELS[G.level];
const other = w => w==='p'?'o':'p';
const side = () => (G.pts.p+G.pts.o)%2===0 ? 1 : -1;           // 듀스 코트 1, 애드 코트 -1
const serveSign = () => side()*(G.server==='p'?1:-1);           // 서버가 서는 x 부호

// ───────── 화면 글자 ─────────
let callTimer=0;
function call(big,small='',sec=1.1){
  const e=$('call'); e.textContent=big;
  if(small){const s=document.createElement('small'); s.textContent=small; e.append(s);}
  e.classList.add('show'); callTimer=sec;
}
// 공을 친 자리에 떠오르는 판정 글자
function tag(text,q,who=G.p){ G.tag={text,q,who,...pos(),t:performance.now()}; }
function drawBoard(){
  const {p,o}=G.pts, name=(a,b)=>a>=3&&b>=3?(a>b?'AD':'40'):['0','15','30','40'][Math.min(a,3)];
  $('sP').textContent=name(p,o); $('sO').textContent=name(o,p);
  $('gP').textContent=G.games.p; $('gO').textContent=G.games.o;
  $('rowP').classList.toggle('on',G.server==='p'); $('rowO').classList.toggle('on',G.server==='o');
}

// ───────── 경기 진행 ─────────
function newMatch(){
  G.duo=[1,2,5].includes(PICK.mode); G.two=pair(); G.versus=PICK.mode===3; G.sv=0; G.cine=null;
  for(const a of [G.p,G.o,G.q,G.u]) Object.assign(a,{to:null,swSeen:0,me:false,remote:false}); G.p.me=true; G.q.me=G.duo&&G.two; G.o.me=G.versus; G.o.remote=G.u.remote=netOn(); for(const a of [G.p,G.o,G.q,G.u]) a.gauge=0;
  const rest=[...BOTS].sort(()=>Math.random()-.5);
  for(const a of [G.p,G.o,G.q,G.u]) Object.assign(a,{nick:'',won:0,lost:0,look:rest.pop().look,racket:Math.floor(Math.random()*RACKETS.length),pts:[5,5,5,5],ult:Math.floor(Math.random()*ULTS.length)});
  const mine=(a,n,i)=>Object.assign(a,{look:PICK['look'+n],racket:PICK['racket'+n],pts:PICK['pts'+n],ult:PICK['ult'+n],nick:NICK[i]}); G.by=null; G.p.ad=PICK.side; G.q.ad=1-PICK.side; G.o.ad=0; G.u.ad=1; mine(G.p,'',0); if(G.two) mine(G.versus?G.o:G.q,2,1);
  if(hubOn()) castHub();
  else if(showing()) castShow();
  else if(netOn()){
    [G.o,G.u].forEach((a,i)=>{ [a.look,a.racket,a.nick,a.ult]=LINK.foe[i]; }); if(!G.duo) G.u.nick=''; if(G.o.nick===G.p.nick){ const a=LINK.host?G.o:G.p; a.nick=[...a.nick].slice(0,NICK_MAX-1).join('')+'2'; } G.sv=LINK.host?0:1;
    if(!G.two) [G.q.look,G.q.racket]=LINK.mate;
  }
  G.pts={p:0,o:0}; G.games={p:0,o:0}; G.server='p'; G.second=false; G.best=0; filmReset(); setupServe();
  if(G.duo){ G.q.x=G.p.x-1.35; G.q.y=G.p.y; G.u.x=G.o.x+1.35; G.u.y=G.o.y; }   // 소개 장면에서는 나란히 선다
  G.phase='intro'; SHOW.ev=[]; $('call').classList.remove('show');
}
const spotNames = ['오른쪽 (포)','왼쪽 (백)'];
// 복식은 네 명이 게임마다 돌아가며 서브한다
// 방장이 잇는 온라인에서는 모든 화면이 같은 순서(자리표)를 쓴다. 나는 어느 화면에서나 G.p
const crew = () => hubOn()?LINK.crew:G.duo?[G.p,G.o,G.q,G.u]:[G.p,G.o];
const team = t => crew().filter(a=>a.team===t);
const server = () => crew()[G.sv];
const halfW = () => G.duo?5.485:HALF_W;
function setupServe(){
  G.phase='serve'; G.t=0; G.last=null; G.bounces=0; G.netHit=false; G.rally=0; G.land=null; G.plan=null; G.weak=G.isServe=false;
  G.ball.live=false; G.ball.trail=[]; G.special=false; G.review=G.close=G.wait=null; G.dead=false; G.hist=[];
  G.server=server().team;
  const s=serveSign(), sv=server(), foes=team(other(G.server));
  G.recv=G.duo?foes.find(a=>a.ad===(side()<0?1:0)):foes[0];     // 복식: 듀스 코트는 포 자리, 애드 코트는 백 자리 사람이 받는다
  for(const a of crew()){
    const mine=a.team===G.server, back=a===sv||a===G.recv, x=(mine?s:-s)*(back?(mine?(G.duo?1.9:1.1):2.9):-2.5), y=back?(mine?12.15:12.9):mine?4.2:5;
    Object.assign(a,{x,y:-a.f*y,home:Math.sign(x),net:!back,swing:null,toss:false,ready:null,dir:0,vx:0,vy:0,mood:'',stam:1,dash:false,stand:12.6,free:0,stun:0,shove:0,ice:0});
  }
  const what=G.second?'세컨드 서브':'서브', got=G.duo?`${G.recv===G.p&&!G.two?'내가':ga(nameOf(G.recv))} 받아요`:'';
  if(sv.me) call(sv===G.p&&!G.two?(G.second?what:'내 서브'):`${nameOf(sv)} ${what}`,`${TOUCH?'포핸드 버튼으':keyLabel(sv===G.p?0:1,'fore')+' 키'}로 공을 띄우고 가장 높을 때 한 번 더`,2.2);
  else call(`${nameOf(sv)} ${what}`,G.duo&&sv.team==='o'?got:'',1.2);
  showEv('sv',{c:score(),n:G.second?1:0}); drawBoard();
}
// 몸을 트는 각도. 공이 실제로 갈 방향을 멀리서도 보이게 키운 값이고, 친 사람의 오른쪽이 +
const heading = (a,tx,ty,x,y) => clamp(Math.atan2((tx-x)*a.r,Math.max(3,(ty-y)*a.f))*3.2,-.95,.95);
function toss(a){
  if(!a.me&&!a.remote){ a.shot=serveShot(a); a.dir=heading(a,a.shot.x,a.shot.y,a.x,a.y); }
  if(a.team==='p'||hubOn()) push('toss',{c:score()});
  G.phase='toss'; G.t=0; a.toss=true;
  Object.assign(G.ball,{x:a.x+a.r*.25,y:a.y+a.f*.35,z:1.35,vx:0,vy:0,vz:TOSS_V,ax:0,g:GRAV,spin:'top',live:true,trail:[]});
}
// 목표 지점과 비행시간으로 발사 속도를 정하고, 네트를 넘을 때까지 더 높게 띄운다
// pow: 세게 친 만큼 같은 궤적을 더 빠르게 날아간다. 시간만 줄이면 네트를 넘기느라 도로 느려져서 힘이 티가 안 난다
function launch(who,tx,ty,T,margin=.3,spin='top',ax=0,pow=1){
  // 대결에서는 랠리가 길어질수록 같은 궤적을 더 빠르게 날아가서 승부가 난다
  const b=G.ball, pace=Math.min(2,(rival()?Math.min(1.6,1+G.rally*.03):1)*pow), gr=SPIN[spin].g*pace*pace; T/=pace; ax*=pace*pace; Object.assign(b,{g:gr,spin,ax,hop:0});
  const frac=b.y/(b.y-ty);
  for(let i=0;i<80;i++,T+=.03){
    b.vz=(gr*T*T/2-b.z)/T;
    const tn=frac*T;
    if(frac<=0||b.z+b.vz*tn-gr*tn*tn/2>NET+margin) break;
  }
  b.vx=(tx-b.x)/T-ax*T/2; b.vy=(ty-b.y)/T; b.trail=[];
  G.by.dir=heading(G.by,tx,ty,b.x,b.y); LINK.hit=G.by; G.dead=false; G.wait=null; G.last=who; G.bounces=0; G.netHit=false; G.land={x:tx,y:ty}; G.rally++; G.phase='rally';
  G.best=Math.max(G.best,G.rally);
  makePlan(other(who));
}
// 누른 방향. x는 자기 오른쪽, y는 자기 뒤쪽이 +
function aim(a=G.p){
  const k=c=>keys.has(c)?1:0;
  const ar={x:k('ArrowRight')-k('ArrowLeft'), y:k('ArrowDown')-k('ArrowUp')};
  if(a!==G.p) return ar;
  if(G.two) ar.x=ar.y=0;                                       // 혼자 할 때는 화살표로도 움직인다
  return {x:clamp(k('KeyD')-k('KeyA')+ar.x+stick.x,-1,1), y:clamp(k('KeyS')-k('KeyW')+ar.y+stick.y,-1,1)};
}
// 컴퓨터는 공을 띄울 때 서브 코스를 정한다. 몸이 그쪽을 보므로 미리 읽을 수 있다
// 바깥쪽, 가운데 선, 몸쪽. 세컨드 서브는 느리고 안전하게. 강한 첫 서브 뒤에는 가끔 네트로 나간다
function serveShot(a){
  const k=brain(a), s=serveSign(), fault=!G.second&&Math.random()<.1, pro=Math.random()<k.smart, spot=Math.random(), x=!pro?-s*rnd(.6,3.6):G.second?-s*rnd(1.2,3):spot<.42?-s*rnd(3.1,3.75):spot<.8?-s*rnd(.3,.75):clamp(G.recv.x*.55,-3.4,3.4);
  return {x,y:a.f*(fault?rnd(6.6,7.6):pro&&spot<.42?rnd(4.4,5.4):rnd(4.9,6.1)),net:pro&&!G.second&&!fault&&Math.random()<(G.duo?.4:k.smart>.8?.2:0)};
}
function hitServe(a){
  G.by=a; const who=a.team, k=brain(a), s=serveSign(); a.toss=false; a.swing={kind:'serve',t:CONTACT,z:2.8,hit:true}; G.isServe=true;
  if(a.me){
    const err=Math.abs(G.t-TOSS_PEAK), m=aim(a);
    const q=err<.07?0:err<.16?1:2, long=Math.max(0,err-.2)*14;
    launch(who, -s*2.05+m.x*a.r*1.55+(q===2?rnd(-.5,.5):0), a.f*(5.2+long), [.78,.95,1.2][q], .15, 'top', 0, power(a));
    tag(['완벽한 서브!','좋은 서브','느린 서브'][q],q,a); G.fx.push({k:q?'hit':'star',...pos()}); if(!q) charge(a,12); punch(a,q);
  }else{
    const p=a.shot||serveShot(a); a.shot=null; a.stand=12.6; a.net=p.net;
    launch(who, p.x, p.y, k.serve*(G.second?1.25:1), .15); punch(a,1); G.fx.push({k:'hit',...pos()});
  }
}
const pos = () => ({x:G.ball.x,y:G.ball.y,z:G.ball.z});
const power = a => 1+.032*(cell('pow',a)-5);
function charge(a,n){
  const was=a.gauge; a.gauge=Math.min(100,a.gauge+n*RACKETS[a.racket].gauge);
  if(was<100&&a.gauge>=100) sound('full');
}
// 아래 함수들은 선수 기준 좌표를 쓴다. 코트 건너편 선수도 같은 식으로 계산하려고 앞뒤, 좌우를 뒤집는다
const contactY = (a=G.p) => Math.abs(a.y)-.45;
const coming = a => G.phase==='rally'&&G.last!==a.team&&G.ball.vy*a.f<0;
// 다가오는 공이 내 옆에 왔을 때: 남은 시간, 내 오른쪽으로 떨어진 거리, 높이
// 다가오는 공을 a가 맡는지: 정해진 계획이 있으면 그대로, 사람끼리면 더 가까운 쪽
function ballFor(a){
  const w=G.plan?G.plan.who:hubOn()?LINK.plan:null; if(w) return w===a;
  const m=G.versus?null:team(a.team).find(o=>o!==a); return !m||Math.abs(incoming(a).dx)<=Math.abs(incoming(m).dx);
}
function incoming(a){
  const b=G.ball, v=-b.vy*a.f, t=v>0?Math.max(0,(contactY(a)+b.y*a.f)/v):0;
  return {t,dx:(b.x+b.vx*t-a.x)*a.r,z:b.z+b.vz*t-b.g*t*t/2};
}
const styleAt = (z,slice,a) => {
  if(G.bounces===0&&Math.abs(a.y)<NET_ZONE) return slice?'slice':'volley';
  return slice?'slice':'top';
};
// slice: 깎아 치기. kind가 'auto'면 공이 오는 쪽으로 고른다. 'smash'는 머리 위로 내리치기라 높은 공에만 맞는다
function pressSwing(kind,slice=false,a=G.p){
  if(G.paused||!a.me) return;
  if(halted()) return;
  if(G.cine){ if(G.cine.who===a&&!cutIn()&&G.cine.t>.2&&!netOn()) G.cine.t=9; return; }   // 혼자 보는 내 필살샷 장면만 눌러서 넘긴다
  if(G.phase==='review'){ if(G.t>.3&&!netOn()) G.t=9; return; }
  if(G.phase==='point'){ if(G.t>1&&!netOn()) G.t=9; return; }
  if(G.phase==='intro'){ if(G.t>.5) setupServe(); return; }
  if(G.phase==='serve'&&server()===a){ if(G.t>.25) toss(a); return; }
  if(G.phase==='toss'&&server()===a){ if(G.t>.3) hitServe(a); return; }
  if(!['serve','toss','rally'].includes(G.phase)) return;
  if(a.swing&&a.swing.t<.34||a.free>G.time) return;
  const at=incoming(a), live=coming(a)&&at.t<.6;
  if(kind==='auto') kind=at.dx>=0?'fore':'back';
  if(kind==='smash'){ a.swing={kind:'fore',slice:false,over:true,style:'smash',t:0,z:live?clamp(at.z,1.4,1.9):1.9,hit:false,why:''}; return; }
  a.swing={kind,slice,style:live?styleAt(at.z,slice,a):slice?'slice':'top',t:0,z:clamp(live?at.z:1,.4,1.9),hit:false,why:''};
}
function trySwing(a){
  const s=a.swing, b=G.ball, by=-b.y*a.f, v=-b.vy*a.f;
  if(!s||s.hit||s.t<.03||s.t>.31||!coming(a)||by<=0||G.dead) return;
  if(G.isServe&&(G.bounces===0||G.recv!==a)) return;
  const dy=by-contactY(a);
  if(dy<-.12||dy>1.7) return;
  const dx=(b.x-a.x)*a.r, on=s.kind==='fore'?dx:-dx, over=!!s.over, style=over?'smash':styleAt(b.z,s.slice,a);
  if(over&&b.z<SMASH){ s.why='공이 낮아서 스매시가 안 맞았어요'; return; }
  if(on<(over?-1.3:-.35)){ s.why=over?'공이 너무 멀어요':s.kind==='fore'?'공이 왼쪽이에요. 백핸드로 치세요':'공이 오른쪽이에요. 포핸드로 치세요'; return; }
  if(on>1.72+.11*total('rng',a)||b.z>(over?3.2:2.7)){ s.why='공이 너무 멀어요'; return; }
  // err > 0: 일찍 휘두름, err < 0: 늦게 휘두름
  const err=s.t-CONTACT-dy/v, e=Math.abs(err), ease=(rival()?.88:L().win)*(style==='slice'?1.35:style==='volley'?1.2:1), k=ease*(.88+.04*total('tec',a)), hard=G.special, drop=hard==='fire';
  const sp=a.gauge>=100&&!drop&&e<.095*ease*ULTEASE, q=drop?2:Math.max(hard==='giant'?1:0,e<.045*k?0:sp||e<.095*k?1:2), m=aim(a);   // 필살샷이 나가는 타이밍은 정확도 칸과 상관없이 누구나 똑같이 넉넉하다
  G.by=a; takeHard(a,hard,drop); a.lastHit=style; s.hit=true; s.style=style; G.isServe=false;
  const pull=err*10/k*(s.kind==='fore'?-1:1);                    // 빠르면 당겨지고 늦으면 밀린다
  const ult=ULTS[a.ult], foe=team(other(a.team))[0]; G.special=sp?ult.fx:false;
  G.fx.push({k:sp?'special':q&&!over?'hit':'star',c:racketSkin(a.look,RACKETS[a.racket]).a,...pos()});
  if(sp){ a.gauge=0; G.slow=.2; G.shake=.35; G.cine={t:0,who:a}; } else { charge(a,[20,9,2][q]); }
  G.weak=q===2; let pw=power(a); const wild=q===2?e*6:0, reach=G.duo?4.5:3.2; let spin=style, tx=m.x*reach+pull, depth=m.y<-.3?10.6:8.8, T=[.92,1.1,1.5][q], ax=0, margin=.3;
  if(style==='top'&&m.y>.5){ spin='moon'; depth=[10.6,9.9,7.6][q]; T=[1.95,1.9,1.75][q]; }   // 뒤로 누른 채 치면 문볼. 타이밍이 나쁘면 짧아서 스매시를 맞는다
  if(style==='slice'){ depth=m.y<-.3?10.7:9.4; T=[1.3,1.4,1.55][q]; if(m.y>.3){ spin='drop'; depth=[2.6,3.4,5][q]; T=[1.15,1.2,1.3][q]; margin=.12; } }
  if(style==='volley'){ depth=m.y>.3?3:8.6; T=[.62,.75,1.1][q]; margin=.12; if(m.y>.3){ spin='drop'; T=.95; } }
  if(spin==='moon'||spin==='drop'||style==='slice') pw=1;        // 힘을 빼고 치는 공
  const iced=hard==='ice'; if(iced){ T*=1.3; pw=Math.min(pw,1); }      // 손까지 굳어 되받은 공이 느려진다
  if(hard==='giant'){ T*=1.45; pw=Math.min(pw,1); }              // 무거워서 되받은 공이 느려진다
  if(over){ depth=8.8; T=[.5,.58,.85][q]; margin=.08; pw*=[1.25,1.15,1][q]; }
  if(sp){ spin=ult.fx==='quake'?'quake':'top'; pw*={fire:1.7,curve:1.1,quake:1.3,giant:1.12,clone:1.1,ice:1.15,ghost:1.1}[ult.fx]||1; depth=9.2; T=.66; tx=clamp(tx,-reach,reach); if(ult.fx==='curve') ax=(m.x||Math.sign(-foe.x*a.r)||1)*(rival()?20:26); }
  launch(a.team,tx*a.r,a.f*(depth+wild),T,margin,spin,ax*a.r,pw); b.real=Math.floor(Math.random()*3);
  if(sp&&ult.fx==='hop') b.hop=(foe.x>tx*a.r?-1:1)*7;
  // 타이밍이 아주 나쁘면 네트에 걸린다 (쉬움에서는 봐준다)
  if(!sp&&!drop&&(G.level||rival())&&e>.15*k&&by>2){ const t=-b.y/b.vy; b.vz=(NET-.3-b.z)/t+b.g*t/2; }
  punch(a,q,sp);
  const nm=SPIN[spin].name;
  if(!drop) tag(sp?ult.name+'!!':q===2?(err>0?'조금 빨랐어요':'조금 늦었어요'):spin==='top'?['완벽해요!','좋아요'][q]:`${q?'좋은':'완벽한'} ${nm}!`,sp?3:q,a);
}
// 공이 날아가는 동안 누가 어디서 받을지 미리 정한다 (t: 받는 팀)
const brain = a => a.team==='o'&&PICK.mode!==5?L():MATE;
// 강한 필살샷을 받아 내면 몸이 흔들린다. 불꽃: 라켓이 튕겨 나간다. 왕공: 뒤로 밀린다
function takeHard(a,hard,drop){
  if(drop){ a.free=G.time+1; sound('hit'); G.fx.push({k:'star',...pos()}); tag(a.me?'라켓을 놓쳤어요!':'라켓이 날아갔어요!',2,a); }
  else if(hard==='ice'){ a.ice=G.time+1.7; a.dash=false; sound('hit'); tag(a.me?'발이 얼었어요!':'꽁꽁!',2,a); }
  else if(hard==='giant'){ a.shove=G.time+.55; G.fx.push({k:'dust',x:a.x,y:a.y,z:.05}); tag(a.me?'묵직해요!':'밀려났어요!',1,a); }
}
// 그동안 발이 얼마나 느려지는지
const limp = a => a.ice>G.time?0:(a.stun>G.time?.18:1)*(a.free>G.time?.6:1);
const shoved = (a,dt) => { if(a.shove>G.time) a.y-=a.f*6.5*dt; };
function makePlan(t){
  if(team(t).every(a=>a.me||a.remote)){ G.plan=null; return; }             // 사람끼리는 스스로 정한다
  const b={...G.ball}, sg=t==='o'?-1:1, ai=team(t).filter(a=>!a.me&&!a.remote); let n=G.bounces, T=0, vol=null; const slowed={fire:.22,curve:.2,quake:.45,clone:.42,giant:.3,hop:.1,ice:.25,ghost:.5}[G.special]||0;
  while(T<5){
    T+=STEP; b.vz-=b.g*STEP; b.vx+=b.ax*STEP; b.x+=b.vx*STEP; b.y+=b.vy*STEP; b.z+=b.vz*STEP;
    // 네트 앞에 있는 선수는 바운드 전에 끊는다
    if(!n&&!vol&&!G.isServe&&!G.special) for(const a of ai) if(Math.abs(a.y)<NET_ZONE&&!a.skip&&b.y*sg>Math.abs(a.y)-.45){ a.skip=1; const far=Math.abs(b.x-a.x)-SIDE, k=brain(a); if(b.z>.35&&b.z<2.75&&far<(T-k.react)*k.speed*.8&&Math.random()<.6+k.smart*.35) vol={who:a,x:b.x,y:b.y,t:T,z:b.z}; }
    if(b.z<0){ if(n++) break; b.z=0; b.vz*=-SPIN[b.spin].up; b.vx*=SPIN[b.spin].go; b.vy*=SPIN[b.spin].go; b.ax=0; }
    if(n&&(b.y*sg>13||(b.vz<0&&b.z<1.15))) break;
  }
  for(const a of ai) a.skip=0;
  const out=Math.abs(G.land.x)>halfW()+.35||G.land.y*sg>HALF_L+.35; let c=vol&&!out?vol:{x:b.x,y:b.y,t:T};
  if(!c.who){
    if(G.isServe) c.who=G.recv;
    else{ const cost=a=>Math.abs(c.x-a.x)+Math.max(0,Math.abs(c.y-a.y)/Math.max(.3,T)-3.5)*(a.me||a.remote?.4:1.2); c.who=team(t).reduce((m,a)=>cost(a)<cost(m)?a:m); }
  }
  const a=c.who, gap=c.x-a.x;
  G.plan={...c,team:t,vol:c===vol,go:G.time+brain(a).react+(t==='o'?slowed:0),at:G.time+c.t,slice:c!==vol&&Math.random()<.22,side:Math.abs(gap)>.4?Math.sign(gap):Math.random()<.5?1:-1,out};
  if(t==='p'&&a===G.q&&!a.remote&&!out) G.tag={text:'맡겨!',q:1,who:a,x:a.x,y:a.y,z:1.4,t:performance.now()};
}
function moveAI(a,dt){
  const pl=G.plan, k=brain(a), rally=G.phase==='rally', mine=rally&&pl&&pl.team===a.team&&G.last!==a.team&&pl.who===a, sg=-a.f; let tx=a.x, ty=a.y, sp=k.speed;
  if(mine){
    if(G.time>=pl.go&&!pl.out){ tx=pl.x-pl.side*SIDE; ty=pl.y+sg*.4; if(Math.abs(pl.y)<9||a===G.q) sp*=k.dash; }
  }else if(rally){
    // 단식: 친 공의 반대쪽으로 조금 치우친 곳이 양쪽을 다 막기 좋은 자리. 네트에서는 공이 간 쪽을 막는다
    if(!G.duo){ tx=(G.land&&G.last===a.team?G.land.x:0)*(a.net?.4:-.14); ty=sg*(a.net?3.9:a.stand||12.6); }
    else{                                                      // 짝과 반대쪽 절반을 지킨다
      const m=team(a.team).find(q=>q!==a); if(m.x*a.home>1.2) a.home=-a.home;
      tx=a.home*2.6+clamp(G.ball.x*.15,-.6,.6); ty=sg*(a.net&&Math.abs(m.y)>NET_ZONE?4.2:12.3);
    }
  }
  if(G.special&&a.team==='o') sp*=.75; sp*=limp(a); shoved(a,dt);
  const dx=tx-a.x, dy=ty-a.y, d=Math.hypot(dx,dy), v=d>.05?Math.min(sp,d/dt):0, e=1-Math.exp(-16*dt);
  a.vx=lerp(a.vx,d?dx/d*v:0,v*dt>=d?1:e); a.vy=lerp(a.vy,d?dy/d*v:0,v*dt>=d?1:e); a.x+=a.vx*dt; a.y=sg*Math.max(1,(a.y+a.vy*dt)*sg);
  a.ready=null; if(!mine||pl.out) return;
  const left=pl.at-G.time, gap=pl.x-a.x, near=Math.hypot(gap,pl.y-a.y);
  // 치기 전에 칠 곳을 먼저 정하고, 그쪽으로 몸을 튼 채 라켓을 뒤로 뺀다
  if(!pl.shot&&left<k.read&&G.time>=pl.go) pl.shot=pickShot(a,k,pl,Math.max(0,near-SIDE-sp*Math.max(0,left)));
  const p=pl.shot; if(p&&!(a.swing&&a.swing.hit)){ a.dir=heading(a,p.x,p.y,pl.x,pl.y); if(!a.swing&&near<5) a.ready={kind:pl.side*a.r>=0?'fore':'back',style:p.pose,z:clamp(pl.z||1,.4,1.9),far:p.far}; }
  if(left<CONTACT&&!a.swing&&near<2.6&&!(a.free>G.time)) a.swing={kind:gap*a.r>=0?'fore':'back',style:p?p.pose:'top',t:0,z:clamp(pl.z||G.ball.z,.4,1.9),hit:false};
  if(left<=0&&a.swing&&!a.swing.hit){ a.swing.hit=true; if(Math.hypot(G.ball.x-a.x,G.ball.y-a.y)<=2) hitAI(a,k,pl.shot||=pickShot(a,k,pl,0)); }
}
// 프로 선수처럼 상황을 보고 칠 곳을 고른다: 몰리면 높고 깊은 대각선으로 시간을 벌고, 비슷하면 깊은 대각선으로 버티다가,
// 짧은 공이 오면 빈 곳으로 몰아치고 네트로 나간다. x는 코트 좌표, y는 네트에서의 깊이, T는 비행시간 배율
function tactic(a,k,st,stretch,bx){
  const foes=team(other(a.team)), up=foes.filter(f=>Math.abs(f.y)<6.5), edge=k.wide+(G.duo?1.1:0), cross=-Math.sign(bx||a.x||1), R=Math.random();
  const room=x=>Math.min(...foes.map(f=>Math.abs(x-f.x-f.vx*.3)+(Math.abs(f.y)<NET_ZONE?0:.6))), open=room(edge*.9)>room(-edge*.9)?1:-1, back=foes.reduce((m,f)=>Math.abs(f.y)>Math.abs(m.y)?f:m), deep=()=>rnd(9.5,10.9);
  if(st==='smash'||st==='volley'){                               // 네트 앞: 빈 곳으로 끝낸다. 복식은 둘 사이도 노린다
    if(G.duo&&up.length<2&&R<.35) return {x:(foes[0].x+foes[1].x)/2,y:rnd(7.5,9.5),T:1};
    if(st==='volley'&&foes.every(f=>Math.abs(f.y)>12)&&R<k.drop*2) return {x:open*edge*rnd(.5,.8),y:3.2,T:1.35,st:'drop'};
    return {x:open*edge*rnd(.6,.92),y:rnd(7,9.6),T:1};
  }
  if(stretch>.6) return up.length?{x:cross*edge*rnd(.2,.6),y:10.7,lob:true}:{x:cross*edge*rnd(.35,.8),y:deep(),T:1.25,st:R<.45?'slice':st,stand:13.4};
  if(G.duo){
    if(up.length===2) return R<.3?{x:-Math.sign(up[0].x+up[1].x||1)*rnd(1,3),y:10.7,lob:true}:R<.75?{x:(up[0].x+up[1].x)/2+rnd(-.4,.4),y:rnd(5,7),T:.9}:{x:open*edge*.95,y:rnd(6.5,8.5),T:.88};
    if(up.length===1){ const n=up[0]; if(R<.14) return {x:n.x+rnd(-.6,.6),y:10.7,lob:true}; if(R<.3) return {x:Math.sign(n.x||1)*edge*.97,y:rnd(8,10),T:.88};
      return {x:-Math.sign(n.x||1)*edge*rnd(.55,.95),y:deep(),T:1.02,go:R>.72}; }                     // 네트 앞 사람을 피해 뒷사람에게
    if(R<.35) return {x:(foes[0].x+foes[1].x)/2,y:deep(),T:.98,go:R<.15};
  }else if(up.length) return R<.36?{x:-Math.sign(up[0].x||1)*edge*rnd(.2,.6),y:10.7,lob:true}:{x:open*edge*.95,y:rnd(6.5,9),T:.88};   // 네트로 나온 상대: 로브나 옆으로 빼기
  const easy=stretch<.3&&(Math.abs(a.y)<10.4||(a.team==='o'&&G.weak)||Math.abs(back.x)>3);
  if(easy){                                                      // 기회: 빈 곳, 뛰어가는 반대쪽, 드롭샷
    if(foes.every(f=>Math.abs(f.y)>11)&&R<k.drop*2.2) return {x:open*edge*rnd(.5,.85),y:rnd(2.6,3.8),st:'drop'};
    if(Math.abs(back.vx)>2&&R<.45) return {x:clamp(back.x-Math.sign(back.vx)*1.6,-edge,edge),y:deep(),T:.93,go:R<.2,stand:11.7};
    return {x:open*edge*rnd(.8,.98),y:rnd(8.2,10.4),T:.9,go:R<(Math.abs(a.y)<12.2?.6:k.smart*.3),stand:11.7};
  }
  if(R<.6) return {x:cross*edge*rnd(.55,.95),y:deep(),T:1.04};   // 깊은 대각선
  if(R<.76) return {x:-cross*edge*rnd(.75,.95),y:rnd(9,10.6),T:.97};   // 줄을 따라 방향 바꾸기
  if(R<.88) return {x:cross*edge,y:rnd(k.short,k.short+1.4),T:1.08};   // 짧은 각도로 끌어내기
  return {x:rnd(-1,1),y:10.7,T:1.02,st:R>.95?'slice':st};          // 발밑으로 깊게
}
// 칠 곳, 구질, 실수까지 한꺼번에 정한다. late: 공까지 모자라는 거리
function pickShot(a,k,pl,late){
  const base=pl.vol?(pl.z>1.85?'smash':'volley'):pl.slice?'slice':'top', stretch=clamp(late+.12,0,1), HW=halfW(), wide=k.wide+(G.duo?1.1:0);
  const miss=Math.random()<k.err+stretch*.18+(G.ball.spin==='slice'?.03:0), p=Math.random()<k.smart?tactic(a,k,base,stretch,pl.x):{x:rnd(-wide,wide),y:rnd(k.short,10.8),T:1};
  let {x,y}=p; const lob=p.lob&&base!=='smash'&&base!=='volley', st=lob?'top':p.st||base;
  if(miss){ if(Math.random()<.5) x=Math.sign(x||1)*(HW+rnd(.15,1.1)); else y=rnd(12.05,13.2); }
  const vol=base==='volley', T=lob?1.95:st==='drop'?1.15:st==='smash'?.6:vol?k.T*.72*p.T:k.T*(1+stretch*.22)*(st==='slice'?1.15:1)*(p.T||1);
  return {x,y:a.f*y,T,st,vol,go:!!p.go&&!miss,stand:p.stand||12.6,weak:!lob&&st!=='drop'&&st!=='smash'&&!vol,pose:vol||base==='smash'?base:st==='drop'?'slice':st,far:lob?1:st==='drop'?-1:0};
}
function hitAI(a,k,p){
  const hard=G.special, drop=hard==='fire'; G.by=a; takeHard(a,hard,drop); if(drop) p={...p,y:Math.min(p.y,7.5),T:1.5,st:'top',weak:false}; else if(hard==='giant') p={...p,T:p.T*1.45}; else if(hard==='ice') p={...p,T:p.T*1.3};
  G.isServe=false; G.special=false; G.fx.push({k:p.st==='smash'?'star':'hit',...pos()}); a.net=Math.abs(a.y)<NET_ZONE||p.go; a.stand=p.stand;
  launch(a.team,p.x,p.y,p.T*(p.weak&&a.team==='o'&&G.weak?.87:1),p.st==='smash'||p.vol?.12:.3,p.st); punch(a,1);
}
function movePlayer(a,dt){
  const m=aim(a), sg=-a.f, serving=server()===a&&(G.phase==='serve'||G.phase==='toss');
  let v=(G.phase==='toss'&&serving)||G.phase==='point'||G.phase==='final'?0:(4.35+.2*cell('spd',a))*limp(a); if(a.swing) v*=.55;
  if(a.dash&&((!m.x&&!m.y)||a.stam<=0||G.phase!=='rally')) a.dash=false;
  if(a.dash){ v*=DASH.speed; a.stam=Math.max(0,a.stam-dt/DASH.use/(.7+.06*cell('spd',a))); if((a.puff=(a.puff||0)-dt)<0){ a.puff=.13; G.fx.push({k:'dust',x:a.x,y:a.y,z:.05}); } } else a.stam=Math.min(1,a.stam+dt/DASH.rest);
  const n=Math.max(1,Math.hypot(m.x,m.y)), k=1-Math.exp(-14*dt);
  a.vx=lerp(a.vx,m.x*a.r/n*v,k); a.vy=lerp(a.vy,serving?0:m.y*sg/n*v,k);
  a.x+=a.vx*dt; a.y+=a.vy*dt; shoved(a,dt);
  if(serving){ const s=serveSign(); a.x=s>0?clamp(a.x,.3,3.9):clamp(a.x,-3.9,-.3); }
  a.x=clamp(a.x,-7.6,7.6); a.y=sg*clamp(a.y*sg,1.2,BACK);
  // 스윙 중에는 공 쪽으로 살짝 발을 뻗어 준다
  const s=a.swing;
  // 누르고 있는 방향으로 몸을 튼다. 친 뒤에는 공이 실제로 간 쪽을 본다
  if(a.toss) a.dir=heading(a,-serveSign()*2.05+m.x*a.r*1.55,a.f*5.2,a.x,a.y); else if(s&&!s.hit) a.dir=heading(a,m.x*(G.duo?4.5:3.2)*a.r,a.f*8.8,a.x,a.y);
  if(s&&!s.hit&&coming(a)){
    const at=incoming(a), d=at.dx-(s.kind==='fore'?1:-1)*SIDE;
    if(at.t>0&&at.t<.3&&Math.abs(d)<1.4) a.x+=clamp(d,-2.6*dt,2.6*dt)*a.r;
  }
}
// 온라인: 상대에게 보낸 공의 결과는 상대 노트북이 정해서 알려 준다
const notMine = () => netOn()&&!LINK.apply&&(hubOn()?!LINK.host:G.last==='p');
// 방장이 잇는 온라인: 판정은 방장이 한다. 다른 노트북의 선수가 이미 쳤을 수 있는 공은 소식이 올 시간만큼 기다린다
function verdict(h,end){
  if(hubOn()){ G.dead=true; if(!LINK.host) return; const t=graceFor(other(h)); if(t){ G.wait={t:Math.min(.45,t),end}; return; } }
  end();
}
function endPoint(winner,why){
  if(G.phase==='point'||notMine()) return;
  tally(winner); push('pt',{w:winner,y:why,c:score(),...hubOn()&&{t:LINK.crew.map(a=>[a.won,a.lost])}});
  G.wait=null; G.phase='point'; G.t=0; G.isServe=false; G.winner=winner; G.special=false; G.second=false;
  for(const a of crew()) a.mood=a.team===winner?'cheer':'sad'; G.hype=1.8;
  const w=G.pts; w[winner]++;
  const vs=G.versus?(winner==='p'?'1P ':'2P '):''; let big=vs?vs+'득점':winner==='p'?'득점':'실점', small=why;
  if(w[winner]>=4&&w[winner]-w[other(winner)]>=2){
    G.games[winner]++; G.pts={p:0,o:0}; { const n=crew().length, f=netOn()&&!hubOn()&&!LINK.host; G.sv=f?flipSv((flipSv(G.sv)+1)%n):(G.sv+1)%n; }
    big=vs?vs+'게임 획득':winner==='p'?'게임 획득':'게임 내줌';
    if(G.games[winner]>=winGames()){ G.phase='final'; if(netOn()) lastSay(); }
  }else if(w.p>=3&&w.p===w.o){ small+=', 듀스'; }
  call(big,small,1.7); if(!netSad()) sound(vs||winner==='p'?'cheer':'aww'); drawBoard();
  if((vs||winner==='p')&&!big.endsWith('득점')) G.fx.push({k:'confetti'});
}
function fault(why){
  if(notMine()) return;
  if(G.second){ endPoint(other(G.server),'더블 폴트'); return; }
  push('fa',{y:why}); G.second=true; G.phase='fault'; G.t=0; G.isServe=false; call('폴트',why,1.1);
}
// 공 자국이 선을 넘은 거리(m). 0보다 크면 아웃. 자국 반지름 5cm에 선 두께의 절반을 더해 잰다
function overLine(serve,far){
  const b=G.ball, y=b.y*far;
  if(y<0) return [9,false];
  const ax=Math.abs(b.x)-(serve?HALF_W:halfW())-.095, ys=y-(serve?BOX+.095:HALF_L+.11), xs=serve?Math.max(ax,b.x*serveSign()-.095):ax;
  return [Math.max(xs,ys),xs>ys];                              // [거리, 옆줄 기준인지]
}
function after(){ const b={...G.ball}, r=[]; for(let i=0;i<16;i++){ b.vz-=b.g*STEP; b.x+=b.vx*STEP; b.y+=b.vy*STEP; b.z+=b.vz*STEP; r.push([b.x,b.y,Math.max(0,b.z)]); } return r; }
// 아슬아슬한 공은 느린 화면으로 판독한다
const REVIEW={show:1.4, end:2.4};
function review(r,then){
  if(notMine()) return;
  if(netOn()&&(!LINK.apply||feeding())){ const a=Math.max(0,r.base-26); push('rev',{x:r2(r.x),y:r2(r.y),m:r2(r.m),s:r.side?1:0,o:r.out?1:0,b:r.base-a,p:r.path.slice(a,r.base+15).map(q=>q.map(v=>Math.round(v*100)/100))}); }
  G.phase='review'; G.t=0; G.review={...r,then,said:false}; G.isServe=false; G.fx.length=0; for(const a of crew()) a.swing=null; call('비디오 판독','선에 닿았을까요?',9); sound('drum');
}
function stepReview(dt){
  const r=G.review, b=G.ball, k=clamp(G.t/REVIEW.show,0,1), n=r.path.length-1;
  // 바운드에 가까울수록 느려진다
  const at=k<.72?r.base*(1-(1-k/.72)**2.2):r.base+(n-r.base)*((k-.72)/.28), i=Math.min(n-1,Math.floor(at)), f=at-i, p=r.path[i], q=r.path[i+1]||p;
  b.x=lerp(p[0],q[0],f); b.y=lerp(p[1],q[1],f); b.z=lerp(p[2],q[2],f); r.landed=k>=.72; G.hype=Math.max(G.hype,.25);
  if(!r.said&&G.t>=REVIEW.show){
    r.said=true; const cm=Math.max(1,Math.round(Math.abs(r.m)*100));
    call(r.out?'아웃!':'인!',r.out?`${cm}cm 차이로 나갔어요`:'선에 닿았어요',1); sound(r.out?'aww':'full');
  }
  if(G.t>=REVIEW.end){ const go=r.then; G.review=G.close=null; b.trail=[]; G.phase='rally'; $('call').classList.remove('show'); go(); return; }
  if(callTimer>0&&(callTimer-=dt)<=0) $('call').classList.remove('show');
}
const sideName = t => t==='p'?'1P':'2P';
const lostWhy = (h,serve) => G.versus?(serve?'서브 에이스':`${sideName(other(h))}가 못 받았어요`):h==='p'?(serve?'서브 에이스':'상대가 못 받았어요'):(G.missWhy||'공을 놓쳤어요');
function wonBy(who,why){ const c=G.close; G.close=null; c?review(c,()=>endPoint(who,why)):endPoint(who,why); }
// 네트에 걸린 공은 힘을 잃고 네트 앞에 툭 떨어진다. 우리 공이면 관중 소리도 내지 않는다
const netSad = () => G.netHit&&(G.versus||G.last==='p');
function netDrop(b,y0){
  b.y=y0+Math.sign(y0)*.06; b.vy=Math.sign(y0)*Math.min(.9,Math.abs(b.vy)*.05); b.vx*=.1; b.vz=Math.min(0,b.vz)*.3; b.ax=0; b.hop=0;
  if(G.netHit) return; G.netHit=true; sound('net');
}
function bounce(){
  const b=G.ball; const sp=SPIN[b.spin], late=b.z/b.vz; b.x-=b.vx*late; b.y-=b.vy*late; b.z=0;   // 땅에 닿은 순간의 자리로 되돌린다
  b.vz*=-(G.netHit?.34:sp.up); b.vx*=sp.go; b.vy*=sp.go; b.ax=0;
  // 거의 멈춘 공은 조용히 눕힌다. 안 그러면 매 순간 튄 것으로 쳐서 「투투투투」 소리와 먼지가 쏟아진다
  const live=G.phase==='rally'&&!G.bounces&&!G.netHit;
  if(b.vz>(live?0:1)){ sound(G.netHit?'drop':'bounce'); if(!G.netHit) G.fx.push({k:'dust',x:b.x,y:b.y,z:.05}); } else if(!live) b.vz=0;
  if(G.phase!=='rally'||G.dead) return;
  const h=G.last, far=h==='p'?-1:1, serve=G.isServe;
  G.bounces++;
  if(G.netHit) return verdict(h,()=>serve?fault('네트'):endPoint(other(h),G.versus?`${sideName(h)} 공이 네트에 걸렸어요`:h==='p'?'네트에 걸렸어요':'상대 네트'));
  if(G.bounces===1){
    const [m,side]=overLine(serve,far), out=m>0, mk=()=>({x:b.x,y:b.y,m,side,out,path:[...G.hist.slice(-60),[b.x,b.y,0],...after()],base:Math.max(0,Math.min(60,G.hist.length))});
    if(b.hop&&!out){ b.vx+=b.hop; b.hop=0; makePlan(other(h)); if(G.plan) G.plan.go=G.time+.16; G.fx.push({k:'star',...pos()}); }
    if(G.special==='quake'&&!out){ G.shake=.4; G.fx.push({k:'quake',x:b.x,y:b.y,z:.05}); for(const a of team(other(h))) a.stun=G.time+.75-.03*cell('spd',a); }
    G.close=!out&&m>-.1?mk():null;
    if(out){
      const end=()=>serve?fault('서비스 박스 밖'):endPoint(other(h),G.versus?`${sideName(h)} 아웃`:h==='p'?'아웃':'상대 아웃');
      const r=m<.3?mk():null; if(!(hubOn()&&!LINK.host&&m<.06)) verdict(h,()=>r?review(r,end):end());
    }
  }else{
    verdict(h,()=>wonBy(h, lostWhy(h,serve)));
  }
}
// 필살샷 장면이 나오는 동안 공은 멈춰 있지만, 친 사람 말고는 계속 움직여서 미리 자리를 잡을 수 있다
// 이 화면에 그런 사람이 있으면 장면 위에도 조이스틱과 버튼을 남겨 둔다
const cutIn = () => !!G.cine&&crew().some(a=>a.me&&a!==G.cine.who);
function stepCine(dt){
  for(const a of crew()){ if(a===G.cine.who) continue; if(a.remote) movePuppet(a,dt); else if(a.me) movePlayer(a,dt); else continue; a.run+=Math.hypot(a.vx,a.vy)*dt*2.6; a.yaw=lerp(a.yaw,a.dir,1-Math.exp(-16*dt)); }
}
function step(dt){
  G.time+=dt; G.t+=dt; const b=G.ball;
  if(G.phase==='review'){ stepReview(dt); return; }
  for(const a of crew()) a.remote?movePuppet(a,dt):a.me?movePlayer(a,dt):moveAI(a,dt);
  for(const a of crew()){
    a.run+=Math.hypot(a.vx,a.vy)*dt*2.6; if(G.phase!=='rally') a.ready=null;
    if(!a.swing&&!a.toss&&!a.ready) a.dir=0; a.yaw=lerp(a.yaw,a.dir,1-Math.exp(-16*dt)); a.prep=clamp(a.prep+(a.ready?dt:-dt)/.16,0,1);
    if(a.swing&&(a.swing.t+=dt)>SWING){ if(a.me&&!a.swing.hit) G.missWhy=a.swing.why||G.missWhy; a.swing=null; }
  }
  for(const a of crew()) if(a.me) trySwing(a);
  sendHit();
  if(b.live){
    const h=ballTime(dt), y0=b.y; b.vz-=b.g*h; b.vx+=b.ax*h; b.x+=b.vx*h; b.y+=b.vy*h; b.z+=b.vz*h;
    if(y0*b.y<0&&b.z<NET&&Math.abs(b.x)<5.95){ netDrop(b,y0); }
    if(b.z<=0&&b.vz<0) G.phase==='toss'?0:bounce();
    if(G.phase==='rally'){ G.hist.push([b.x,b.y,Math.max(0,b.z)]); if(G.hist.length>66) G.hist.shift(); }
    if((G.phase==='rally')&&Math.abs(b.y)>17.5&&G.bounces===1&&!G.dead){ const h=G.last, serve=G.isServe; verdict(h,()=>wonBy(h,lostWhy(h,serve))); }
    if(G.wait&&G.phase==='rally'&&(G.wait.t-=dt)<=0){ const {end}=G.wait; G.wait=null; end(); }
    if(Math.abs(b.y)>17.6&&b.z<3){ b.vy=0; b.vx*=.5; b.y=Math.sign(b.y)*17.5; }
  }
  if(G.phase==='rally'&&G.last==='p') G.missWhy='';
  G.hype=Math.max(0,G.hype-dt);
  if(G.phase==='intro'){ if(G.t>3.4) setupServe(); }
  else if(G.phase==='serve'&&!server().me&&!server().remote&&G.t>1.3) toss(server());
  else if(G.phase==='toss'){
    if(!server().me&&!server().remote&&G.t>=TOSS_PEAK) hitServe(server());
    else if(b.z<1.2&&b.vz<0){ G.phase='serve'; G.t=0; b.live=false; server().toss=false; call('다시 띄우세요','가장 높을 때 치세요',1.2); }
  }
  else if(G.phase==='fault'&&G.t>1.2) setupServe();
  else if(G.phase==='point'&&G.t>(netOn()?2.6:G.versus||G.winner==='p'?3:1.9)) setupServe();
  else if(G.phase==='final'&&G.t>2.4) finish();
  if(callTimer>0&&(callTimer-=dt)<=0) $('call').classList.remove('show');
}
// 치던 손이 버튼을 잘못 눌러 시상식을 건너뛰지 않게, 결과창 버튼은 두드리던 손이 잠깐 멈춘 뒤에 켜진다(길어도 6초)
let endLock=0, endFrom=0;
function lockEnd(first){ const now=performance.now(); if(first){ endFrom=now; $('end').classList.add('wait'); } else if(!$('end').classList.contains('wait')) return; clearTimeout(endLock); endLock=setTimeout(()=>$('end').classList.remove('wait'),clamp(Math.max(endFrom+2200,now+700),now,endFrom+6000)-now); }
addEventListener('pointerdown',()=>lockEnd(),true);
function finish(){
  G.phase='over'; G.ball.live=false; const win=G.games.p>G.games.o;
  for(const a of crew()) a.mood=(a.team==='p')===win?'cheer':'sad'; G.hype=6;
  G.fx.push({k:'confetti'}); if(win||G.versus||showing()) sound('cheer');
  $('endT').textContent=G.versus?(win?'1P 승리!':'2P 승리!'):win?'승리!':'아쉬운 패배';
  $('endS').textContent=`${MODES[PICK.mode].name}${rival()?'':', '+L().name+' 난이도'}, 게임 스코어 ${G.games.p} 대 ${G.games.o}, 가장 긴 랠리 ${G.best}번`;
  ringDone(); if(showing()){ $('endT').textContent=`${tagName(win?G.p:G.o)} 승리!`; $('endEv').hidden=true; } else saveMatch(); $('again').textContent=ring()&&(showing()||LINK.fanN>0)?'대기실로':'한 번 더'; count('done'); showResult(); $('end').hidden=false; lockEnd(true);
  $('hud').hidden=$('pause').hidden=true; $('call').classList.remove('show');
}
