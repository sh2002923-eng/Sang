// 게임 규칙과 물리. 화면(view.js)과 메뉴, 입력(ui.js)은 여기 있는 G를 읽는다
// ───────── 상수. 단위는 m, s. x: 좌우, y: 앞뒤(네트 0, 내 쪽 +), z: 높이 ─────────
const HALF_W = 4.115, HALF_L = 11.885, BOX = 6.4, NET = .95, GRAV = 11, STEP = 1/120;
const WIN_GAMES = 3;
const CONTACT = .13;      // 키를 누른 뒤 라켓이 공을 맞히는 이상적인 시점
const SWING = .5;         // 스윙 동작 길이
const TOSS_V = 6.4, TOSS_PEAK = TOSS_V/GRAV;
const SIDE = 1.12;        // 몸에서 라켓 중심까지의 거리
// 능력치는 1~5. 라켓의 값은 캐릭터 능력치에 더해진다
const STATS = [['spd','속도'],['pow','파워'],['tec','정확도'],['rng','범위']];
const CHARS = [
  {id:'haru', ult:'불꽃 스트라이크', fx:'fire', name:'하루', type:'만능형',   spd:3,pow:3,tec:3,rng:3, skin:'#ffd0a8', hair:'#4a2c1f', style:'short', shirt:'#ff4b3e', trim:'#ffffff', short:'#27406e', bulk:1},
  {id:'mina', ult:'회오리 커브', fx:'curve', name:'미나', type:'스피드형', spd:5,pow:2,tec:3,rng:2, skin:'#f3b98c', hair:'#e2662c', style:'pony',  shirt:'#17b6a7', trim:'#ffe14d', short:'#ffffff', bulk:.9, skirt:true},
  {id:'dan', ult:'대지 강타', fx:'quake',  name:'단',   type:'파워형',   spd:2,pow:5,tec:2,rng:3, skin:'#a86a44', hair:'#20202b', style:'spiky', shirt:'#ffb300', trim:'#2b2b3a', short:'#2b2b3a', bulk:1.18},
  {id:'sora', ult:'별똥별 분신', fx:'clone', name:'소라', type:'기술형',   spd:3,pow:2,tec:5,rng:2, skin:'#ffdcc2', hair:'#3d4fc4', style:'bob',   shirt:'#ffffff', trim:'#ff7fb0', short:'#ff7fb0', bulk:.92, skirt:true},
  {id:'gom', ult:'왕곰 발바닥', fx:'giant',  name:'곰곰', type:'철벽형',   spd:1,pow:4,tec:3,rng:5, skin:'#a56a3c', hair:'#a56a3c', style:'bear',  shirt:'#3b82f0', trim:'#ffffff', short:'#ffffff', bulk:1.3},
  {id:'tori', ult:'깡총 당근샷', fx:'hop', name:'토리', type:'질주형',   spd:5,pow:1,tec:4,rng:3, skin:'#fff4f4', hair:'#fff4f4', style:'rabbit',shirt:'#8c5bea', trim:'#ffe14d', short:'#ffe14d', bulk:.95}];
const RACKETS = [
  {id:'basic',   name:'올라운더', note:'어떤 캐릭터와도 잘 맞는 기본 라켓', spd:0,pow:0,tec:0,rng:0,  a:'#ff4b3e',b:'#ffffff', w:.165,h:.215, gauge:1},
  {id:'thunder', name:'썬더',     note:'공이 아주 빨라져요. 타이밍은 까다로워요', spd:0,pow:2,tec:-1,rng:0, a:'#ffc400',b:'#25253a', w:.155,h:.22, gauge:1},
  {id:'focus',   name:'포커스',   note:'타이밍이 조금 어긋나도 정확해요', spd:0,pow:-1,tec:2,rng:0, a:'#2f8bff',b:'#c9f1ff', w:.15,h:.2, gauge:1},
  {id:'wide',    name:'빅 헤드',  note:'머리가 커서 먼 공도 닿아요', spd:-1,pow:0,tec:0,rng:2, a:'#19b56b',b:'#eaff6b', w:.215,h:.255, gauge:1},
  {id:'feather', name:'깃털',     note:'가벼워서 빨리 뛰고, 필살 게이지가 빨리 차요', spd:1,pow:-1,tec:0,rng:0, a:'#ff7fc4',b:'#ffffff', w:.16,h:.21, gauge:1.6}];
const COURTS = [
  {name:'클레이 스타디움', note:'햇살 좋은 낮'},
  {name:'바닷가 코트', note:'야자수와 파도'},
  {name:'나이트 시티', note:'불빛 가득한 밤'}];
const PICK = {char:0, racket:0, court:0};
const total = k => clamp(CHARS[PICK.char][k]+RACKETS[PICK.racket][k],1,6);
// 구질: 중력(회전에 따른 체공), 바운드 높이, 바운드 뒤 남는 속도
const SPIN = {
  top:   {g:11,  up:.76, go:.8,  name:'스트로크'},
  slice: {g:7.4, up:.5,  go:.8,  name:'슬라이스'},
  drop:  {g:8,   up:.5,  go:.42, name:'드롭샷'},
  volley:{g:11,  up:.62, go:.74, name:'발리'},
  smash: {g:11,  up:.86, go:.86, name:'스매시'}};
const NET_ZONE = 8;       // 이 안쪽에서 바운드 전에 치면 발리
const LEVELS = [          // 공 비행시간, 상대 속도, 반응, 실수율, 코너 공략, 서브 비행시간
  {name:'쉬움',   T:1.6,  speed:2.5, dash:1.3, react:.35, err:.12, wide:1.9, serve:1.15},
  {name:'보통',   T:1.35, speed:2.9, dash:1.55, react:.28, err:.10, wide:2.7, serve:.95},
  {name:'어려움', T:1.12, speed:3.4, dash:1.75, react:.2, err:.07, wide:3.3, serve:.8}];
const $ = id => document.getElementById(id);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v)), lerp = (a,b,t) => a+(b-a)*t;
const rnd = (a,b) => a+Math.random()*(b-a);

// ───────── 상태 ─────────
const person = me => ({me, x:0, y:me?12.6:-12.6, r:me?1:-1, f:me?-1:1, vx:0, vy:0, run:0, swing:null, toss:false, mood:'', look:0, racket:0});
const G = {phase:'menu', paused:false, level:1, t:0, time:0,
  p:person(true), o:person(false),
  ball:{x:0,y:0,z:-9,vx:0,vy:0,vz:0,ax:0,g:GRAV,spin:'top',live:false,trail:[]},
  pts:{p:0,o:0}, games:{p:0,o:0}, server:'p', second:false,
  last:null, bounces:0, isServe:false, netHit:false, rally:0, best:0, land:null, plan:null, fx:[],
  gauge:0, special:false, slow:0, shake:0, hype:0,
  cine:null, review:null, close:null, hist:[], winner:''};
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
function tag(text,q){ G.tag={text,q,...pos(),t:performance.now()}; }
function drawBoard(){
  const {p,o}=G.pts, name=(a,b)=>a>=3&&b>=3?(a>b?'AD':'40'):['0','15','30','40'][Math.min(a,3)];
  $('sP').textContent=name(p,o); $('sO').textContent=name(o,p);
  $('gP').textContent=G.games.p; $('gO').textContent=G.games.o;
  $('rowP').classList.toggle('on',G.server==='p'); $('rowO').classList.toggle('on',G.server==='o');
}

// ───────── 경기 진행 ─────────
function newMatch(){
  G.gauge=0; G.cine=null; G.p.look=PICK.char; G.p.racket=PICK.racket;
  G.o.look=(PICK.char+1+Math.floor(Math.random()*(CHARS.length-1)))%CHARS.length;
  G.o.racket=Math.floor(Math.random()*RACKETS.length);
  G.pts={p:0,o:0}; G.games={p:0,o:0}; G.server='p'; G.second=false; G.best=0; setupServe();
  G.phase='intro'; $('call').classList.remove('show');
}
function setupServe(){
  G.phase='serve'; G.t=0; G.last=null; G.bounces=0; G.netHit=false; G.rally=0; G.land=null; G.plan=null;
  G.ball.live=false; G.ball.trail=[]; G.special=false; G.review=G.close=null; G.hist=[]; G.p.mood=G.o.mood='';
  const s=serveSign(), mine=G.server==='p';
  Object.assign(G.p,{x:mine?s*1.1:-s*2.9, y:mine?12.15:12.9, swing:null, toss:false, vx:0, vy:0});
  Object.assign(G.o,{x:mine?-s*2.9:s*1.1, y:mine?-12.9:-12.15, swing:null, toss:false, vx:0, vy:0});
  if(mine) call(G.second?'세컨드 서브':'내 서브','Space로 공을 띄우고 가장 높을 때 Space',2.2);
  else call(G.second?'상대 세컨드 서브':'상대 서브','',1);
  drawBoard();
}
function toss(who){
  const a=G[who]; G.phase='toss'; G.t=0; a.toss=true;
  Object.assign(G.ball,{x:a.x+a.r*.25,y:a.y+a.f*.35,z:1.35,vx:0,vy:0,vz:TOSS_V,ax:0,g:GRAV,spin:'top',live:true,trail:[]});
}
// 목표 지점과 비행시간으로 발사 속도를 정하고, 네트를 넘을 때까지 더 높게 띄운다
function launch(who,tx,ty,T,margin=.3,spin='top',ax=0){
  const b=G.ball, gr=SPIN[spin].g; Object.assign(b,{g:gr,spin,ax,hop:0});
  const frac=b.y/(b.y-ty);
  for(let i=0;i<80;i++,T+=.03){
    b.vz=(gr*T*T/2-b.z)/T;
    const tn=frac*T;
    if(frac<=0||b.z+b.vz*tn-gr*tn*tn/2>NET+margin) break;
  }
  b.vx=(tx-b.x)/T-ax*T/2; b.vy=(ty-b.y)/T; b.trail=[];
  G.last=who; G.bounces=0; G.netHit=false; G.land={x:tx,y:ty}; G.rally++; G.phase='rally';
  G.best=Math.max(G.best,G.rally);
  if(who==='p') planOpponent();
}
function aim(){
  const k=c=>keys.has(c)?1:0;
  return {x:clamp(k('KeyD')-k('KeyA')+stick.x,-1,1), y:clamp(k('KeyS')-k('KeyW')+stick.y,-1,1)};
}
function hitServe(who){
  const a=G[who], s=serveSign(); a.toss=false; a.swing={kind:'serve',t:CONTACT,z:2.8,hit:true}; G.isServe=true;
  if(who==='p'){
    const err=Math.abs(G.t-TOSS_PEAK), m=aim();
    const q=err<.07?0:err<.16?1:2, long=Math.max(0,err-.2)*14;
    launch('p', -s*2.05+m.x*1.55+(q===2?rnd(-.5,.5):0), -(5.2+long), [.78,.95,1.2][q]*power(), .15);
    tag(['완벽한 서브!','좋은 서브','느린 서브'][q],q); G.fx.push({k:q?'hit':'star',...pos()}); if(!q) charge(12); sound(q?'hit':'good');
  }else{
    const fault=!G.second&&Math.random()<.12;
    launch('o', -s*rnd(.7,3.4), fault?rnd(6.9,7.8):rnd(4.4,5.9), L().serve*(G.second?1.25:1), .15); sound('hit'); G.fx.push({k:'hit',...pos()});
  }
}
const pos = () => ({x:G.ball.x,y:G.ball.y,z:G.ball.z});
const power = () => 1.12-.04*total('pow');
function charge(n){
  const was=G.gauge; G.gauge=Math.min(100,G.gauge+n*RACKETS[PICK.racket].gauge);
  if(was<100&&G.gauge>=100) sound('full');
}
const contactY = () => G.p.y-.45;
// 다가오는 공이 내 옆에 왔을 때의 위치
function incoming(){
  const b=G.ball, t=b.vy>0?Math.max(0,(contactY()-b.y)/b.vy):0;
  return {t,x:b.x+b.vx*t,z:b.z+b.vz*t-b.g*t*t/2};
}
const styleAt = (z,slice) => {
  if(G.bounces===0&&G.p.y<NET_ZONE) return z>1.85?'smash':slice?'slice':'volley';
  return slice?'slice':'top';
};
// slice: 깎아 치기. kind가 'auto'면 공이 오는 쪽으로 고른다 (터치 버튼)
function pressSwing(kind,slice=false){
  if(G.paused) return;
  if(G.cine){ if(G.cine.t>.4) G.cine.t=9; return; }
  if(G.phase==='review'){ if(G.t>.5) G.t=9; return; }
  if(G.phase==='point'){ if(G.t>1) G.t=9; return; }
  if(kind==='auto') kind=incoming().x>=G.p.x?'fore':'back';
  if(G.phase==='intro'){ if(G.t>.5) setupServe(); return; }
  if(G.phase==='serve'&&G.server==='p'&&G.t>.25){ toss('p'); return; }
  if(G.phase==='toss'&&G.server==='p'){ if(G.t>.3) hitServe('p'); return; }
  if(G.phase!=='rally'&&!(G.server==='o'&&(G.phase==='serve'||G.phase==='toss'))) return;
  if(G.p.swing&&G.p.swing.t<.34) return;
  const at=incoming(), live=G.phase==='rally'&&G.last==='o'&&at.t<.6;
  G.p.swing={kind,slice,style:live?styleAt(at.z,slice):slice?'slice':'top',t:0,z:clamp(live?at.z:1,.4,1.9),hit:false,why:''};
}
function trySwing(){
  const s=G.p.swing, b=G.ball, p=G.p;
  if(!s||s.hit||s.t<.03||s.t>.31||G.phase!=='rally'||G.last!=='o'||b.vy<=0||b.y<=0) return;
  if(G.isServe&&G.bounces===0) return;
  const dy=b.y-contactY();
  if(dy<-.12||dy>1.7) return;
  const dx=b.x-p.x, on=s.kind==='fore'?dx:-dx, style=styleAt(b.z,s.slice), over=style==='smash';
  if(on<(over?-1.1:-.35)){ s.why=s.kind==='fore'?'공이 왼쪽이에요. Shift로 백핸드':'공이 오른쪽이에요. Space로 포핸드'; return; }
  if(on>1.72+.11*total('rng')||b.z>(over?3.2:2.7)){ s.why='공이 너무 멀어요'; return; }
  // err > 0: 일찍 휘두름, err < 0: 늦게 휘두름
  const err=s.t-CONTACT-dy/b.vy, e=Math.abs(err), k=(.76+.08*total('tec'))*(style==='slice'?1.35:style==='volley'?1.2:1), q=e<.045*k?0:e<.095*k?1:2, m=aim();
  s.hit=true; s.style=style; G.isServe=false;
  const pull=err*7/k*(s.kind==='fore'?-1:1);                     // 빠르면 당겨지고 늦으면 밀린다
  const sp=G.gauge>=100&&q<2, ult=CHARS[PICK.char]; G.special=sp?ult.fx:false;
  G.fx.push({k:sp?'special':q&&!over?'hit':'star',...pos()});
  if(sp){ G.gauge=0; G.slow=.35; G.shake=.35; G.cine={t:0}; } else { charge([26,12,3][q]); if(!q) G.slow=.07; }
  const pw=power(), wild=q===2?e*6:0; let spin=style, tx=m.x*3.2+pull, depth=m.y<-.3?10.6:m.y>.3?4.2:8.8, T=m.y>.3?1.15:[.92,1.1,1.5][q]*pw, ax=0, margin=.3;
  if(style==='slice'){ depth=m.y<-.3?10.7:9.4; T=[1.3,1.4,1.55][q]; if(m.y>.3){ spin='drop'; depth=[2.6,3.4,5][q]; T=[1.15,1.2,1.3][q]; margin=.12; } }
  if(style==='volley'){ depth=m.y>.3?3:8.6; T=[.62,.75,1.1][q]*pw; margin=.12; if(m.y>.3){ spin='drop'; T=.95; } }
  if(over){ depth=8.8; T=[.5,.58,.85][q]*pw; margin=.08; }
  if(sp){ spin=ult.fx==='quake'?'smash':'top'; depth=9.2; T=.66; tx=clamp(tx,-3.3,3.3); if(ult.fx==='curve') ax=(m.x||Math.sign(-G.o.x)||1)*26; }
  launch('p',tx,-(depth+wild),T,margin,spin,ax);
  if(sp&&ult.fx==='hop') b.hop=(G.o.x>tx?-1:1)*5.5;
  sound(sp?'charge':q&&!over?'hit':'good');
  const nm=SPIN[spin].name;
  tag(sp?ult.ult+'!!':q===2?(err>0?'조금 빨랐어요':'조금 늦었어요'):style==='top'?['완벽해요!','좋아요'][q]:`${q?'좋은':'완벽한'} ${nm}!`,sp?3:q);
}
// 상대가 공을 만날 지점을 미리 계산한다
function planOpponent(){
  const b={...G.ball}; let n=0,t=0;
  while(t<5){
    t+=STEP; b.vz-=b.g*STEP; b.vx+=b.ax*STEP; b.x+=b.vx*STEP; b.y+=b.vy*STEP; b.z+=b.vz*STEP;
    if(b.z<0){ if(n++) break; b.z=0; b.vz*=-SPIN[b.spin].up; b.vx*=SPIN[b.spin].go; b.vy*=SPIN[b.spin].go; b.ax=0; }
    if(n&&(b.y<-13||(b.vz<0&&b.z<1.15))) break;
  }
  const back=Math.random()<.5?1:-1;                            // 몸 옆 어느 쪽에 공을 둘지
  G.plan={x:b.x,y:b.y,t,go:G.time+L().react+({fire:.22,curve:.2,quake:.45,clone:.42,giant:.3,hop:.1}[G.special]||0),at:G.time+t,slice:Math.random()<.22,side:b.x>1?-1:b.x<-1?1:back,
          out:Math.abs(G.land.x)>HALF_W+.35||G.land.y<-HALF_L-.35};
}
function moveOpponent(dt){
  const o=G.o, pl=G.plan; let tx=0, ty=-12.6;
  if(G.phase==='rally'&&G.last==='p'&&pl){
    if(G.time<pl.go||pl.out){ tx=o.x; ty=o.y; } else { tx=pl.x-pl.side*SIDE; ty=pl.y-.4; }
  }else if(G.phase!=='rally'){ tx=o.x; ty=o.y; }
  const dx=tx-o.x, dy=ty-o.y, d=Math.hypot(dx,dy), v=d>.05?Math.min(L().speed*(G.special?.75:1)*(pl&&G.last==='p'&&pl.y>-9?L().dash:1),d/dt):0;
  o.vx=d?dx/d*v:0; o.vy=d?dy/d*v:0; o.x+=o.vx*dt; o.y=Math.min(-1,o.y+o.vy*dt);
  if(G.phase!=='rally'||G.last!=='p'||!pl||pl.out) return;
  const left=pl.at-G.time, gap=(pl.x-o.x), reach=Math.hypot(gap,pl.y-o.y);
  if(left<CONTACT&&!o.swing&&reach<2.6) o.swing={kind:gap*o.r>=0?'fore':'back',style:pl.slice?'slice':'top',t:0,z:clamp(G.ball.z,.5,1.9),hit:false};
  if(left<=0&&o.swing&&!o.swing.hit){
    o.swing.hit=true;
    if(Math.hypot(G.ball.x-o.x,G.ball.y-o.y)>2){ return; }
    G.isServe=false;
    const stretch=clamp((Math.abs(G.ball.x-o.x)-1)/1,0,1), miss=Math.random()<L().err+stretch*.22+(G.ball.spin==='slice'?.04:0), lob=G.p.y<6.5&&Math.random()<.4;
    const w=L().wide; let x=Math.random()<.6?-Math.sign(G.p.x||1)*rnd(.4,w):rnd(-w,w), y=rnd(7,10.2);
    if(miss){ if(Math.random()<.5) x=Math.sign(x||1)*rnd(4.5,5.4); else y=rnd(12.3,13.4); }
    if(lob&&!miss) y=10.6;
    G.special=false; G.fx.push({k:'hit',...pos()});
    launch('o',x,y,lob?1.95:L().T*(1+stretch*.25)*(pl.slice?1.15:1),.3,pl.slice&&!lob?'slice':'top'); sound('hit');
  }
}
function movePlayer(dt){
  const p=G.p, m=aim(), serving=G.server==='p'&&(G.phase==='serve'||G.phase==='toss');
  let v=(G.phase==='toss'&&serving)||G.phase==='point'||G.phase==='final'?0:5.7+.4*total('spd'); if(p.swing) v*=.55;
  const n=Math.max(1,Math.hypot(m.x,m.y));
  const k=1-Math.exp(-14*dt);
  p.vx=lerp(p.vx,m.x/n*v,k); p.vy=lerp(p.vy,serving?0:m.y/n*v,k);
  p.x+=p.vx*dt; p.y+=p.vy*dt;
  if(serving){ const s=serveSign(); p.x=s>0?clamp(p.x,.3,3.9):clamp(p.x,-3.9,-.3); }
  p.x=clamp(p.x,-7,7); p.y=clamp(p.y,1.2,15.3);
  // 스윙 중에는 공 쪽으로 살짝 발을 뻗어 준다
  const s=p.swing, b=G.ball;
  if(s&&!s.hit&&G.phase==='rally'&&G.last==='o'&&b.vy>0){
    const tt=(contactY()-b.y)/b.vy, want=b.x+b.vx*tt-(s.kind==='fore'?1:-1)*SIDE, d=want-p.x;
    if(tt>0&&tt<.3&&Math.abs(d)<1.4) p.x+=clamp(d,-2.6*dt,2.6*dt);
  }
}
function endPoint(winner,why){
  if(G.phase==='point') return;
  G.phase='point'; G.t=0; G.isServe=false; G.winner=winner; G.special=false; G.second=false;
  G.p.mood=winner==='p'?'cheer':'sad'; G.o.mood=winner==='o'?'cheer':'sad'; G.hype=1.8;
  const w=G.pts; w[winner]++;
  let big=winner==='p'?'득점':'실점', small=why;
  if(w[winner]>=4&&w[winner]-w[other(winner)]>=2){
    G.games[winner]++; G.pts={p:0,o:0}; G.server=other(G.server);
    big=winner==='p'?'게임 획득':'게임 내줌';
    if(G.games[winner]>=WIN_GAMES) G.phase='final';
  }else if(w.p>=3&&w.p===w.o){ small+=', 듀스'; }
  call(big,small,1.7); sound(winner==='p'?'cheer':'aww'); drawBoard();
  if(winner==='p'&&big!=='득점') G.fx.push({k:'confetti'});
}
function fault(why){
  if(G.second){ endPoint(other(G.server),'더블 폴트'); return; }
  G.second=true; G.phase='fault'; G.t=0; G.isServe=false; call('폴트',why,1.1);
}
// 공 자국이 선을 넘은 거리(m). 0보다 크면 아웃. 자국 반지름 5cm에 선 두께의 절반을 더해 잰다
function overLine(serve,far){
  const b=G.ball, y=b.y*far;
  if(y<0) return [9,false];
  const ax=Math.abs(b.x)-HALF_W-.095, ys=y-(serve?BOX+.095:HALF_L+.11), xs=serve?Math.max(ax,b.x*serveSign()-.095):ax;
  return [Math.max(xs,ys),xs>ys];                              // [거리, 옆줄 기준인지]
}
function after(){ const b={...G.ball}, r=[]; for(let i=0;i<16;i++){ b.vz-=b.g*STEP; b.x+=b.vx*STEP; b.y+=b.vy*STEP; b.z+=b.vz*STEP; r.push([b.x,b.y,Math.max(0,b.z)]); } return r; }
// 아슬아슬한 공은 느린 화면으로 판독한다
const REVIEW={show:2.5, end:4.1};
function review(r,then){
  G.phase='review'; G.t=0; G.review={...r,then,said:false}; G.isServe=false; G.fx.length=0; G.p.swing=G.o.swing=null; call('비디오 판독','선에 닿았을까요?',9); sound('drum');
}
function stepReview(dt){
  const r=G.review, b=G.ball, k=clamp(G.t/REVIEW.show,0,1), n=r.path.length-1;
  // 바운드에 가까울수록 느려진다
  const at=k<.72?r.base*(1-(1-k/.72)**2.2):r.base+(n-r.base)*((k-.72)/.28), i=Math.min(n-1,Math.floor(at)), f=at-i, p=r.path[i], q=r.path[i+1]||p;
  b.x=lerp(p[0],q[0],f); b.y=lerp(p[1],q[1],f); b.z=lerp(p[2],q[2],f); r.landed=k>=.72; G.hype=Math.max(G.hype,.25);
  if(!r.said&&G.t>=REVIEW.show){
    r.said=true; const cm=Math.max(1,Math.round(Math.abs(r.m)*100));
    call(r.out?'아웃!':'인!',r.out?`${cm}cm 차이로 나갔어요`:'선에 닿았어요',1.6); sound(r.out?'aww':'full');
  }
  if(G.t>=REVIEW.end){ const go=r.then; G.review=G.close=null; b.trail=[]; G.phase='rally'; $('call').classList.remove('show'); go(); return; }
  if(callTimer>0&&(callTimer-=dt)<=0) $('call').classList.remove('show');
}
function wonBy(who,why){ const c=G.close; G.close=null; c?review(c,()=>endPoint(who,why)):endPoint(who,why); }
function bounce(){
  const b=G.ball; const sp=SPIN[b.spin], late=b.z/b.vz; b.x-=b.vx*late; b.y-=b.vy*late; b.z=0;   // 땅에 닿은 순간의 자리로 되돌린다
  b.vz*=-sp.up; b.vx*=sp.go; b.vy*=sp.go; b.ax=0; sound('bounce');
  G.fx.push({k:'dust',x:b.x,y:b.y,z:.05});
  if(G.phase!=='rally') return;
  const h=G.last, far=h==='p'?-1:1, serve=G.isServe;
  G.bounces++;
  if(G.netHit) return serve?fault('네트'):endPoint(other(h),h==='p'?'네트에 걸렸어요':'상대 네트');
  if(G.bounces===1){
    const [m,side]=overLine(serve,far), out=m>0, mk=()=>({x:b.x,y:b.y,m,side,out,path:[...G.hist.slice(-60),[b.x,b.y,0],...after()],base:Math.max(0,Math.min(60,G.hist.length))});
    if(b.hop&&!out){ b.vx+=b.hop; b.hop=0; planOpponent(); G.plan.go=G.time+.16; G.fx.push({k:'star',...pos()}); }
    if(G.special==='quake'&&!out){ G.shake=.4; G.fx.push({k:'quake',x:b.x,y:b.y,z:.05}); }
    G.close=!out&&m>-.18?mk():null;
    if(out){
      const end=()=>serve?fault('서비스 박스 밖'):endPoint(other(h),h==='p'?'아웃':'상대 아웃');
      m<.5?review(mk(),end):end();
    }
  }else{
    wonBy(h, h==='p'?(serve?'서브 에이스':'상대가 못 받았어요'):(G.missWhy||'공을 놓쳤어요'));
  }
}
function step(dt){
  G.time+=dt; G.t+=dt; const b=G.ball;
  if(G.phase==='review'){ stepReview(dt); return; }
  movePlayer(dt); moveOpponent(dt);
  for(const a of [G.p,G.o]){
    a.run+=Math.hypot(a.vx,a.vy)*dt*2.6;
    if(a.swing&&(a.swing.t+=dt)>SWING){ if(a.me&&!a.swing.hit) G.missWhy=a.swing.why||G.missWhy; a.swing=null; }
  }
  trySwing();
  if(b.live){
    const y0=b.y; b.vz-=b.g*dt; b.vx+=b.ax*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; b.z+=b.vz*dt;
    if(y0*b.y<0&&b.z<NET&&Math.abs(b.x)<5.3){ b.y=y0; b.vy*=-.12; b.vx*=.3; b.vz*=.3; G.netHit=true; sound('net'); }
    if(b.z<=0&&b.vz<0) G.phase==='toss'?0:bounce();
    if(G.phase==='rally'){ G.hist.push([b.x,b.y,Math.max(0,b.z)]); if(G.hist.length>66) G.hist.shift(); }
    if((G.phase==='rally')&&Math.abs(b.y)>17.5&&G.bounces===1) wonBy(G.last,G.last==='p'?'상대가 못 받았어요':(G.missWhy||'공을 놓쳤어요'));
    if(Math.abs(b.y)>17.6&&b.z<3){ b.vy=0; b.vx*=.5; b.y=Math.sign(b.y)*17.5; }
  }
  if(G.phase==='rally'&&G.last==='p') G.missWhy='';
  G.hype=Math.max(0,G.hype-dt);
  if(G.phase==='intro'){ if(G.t>3.4) setupServe(); }
  else if(G.phase==='serve'&&G.server==='o'&&G.t>1.3) toss('o');
  else if(G.phase==='toss'){
    if(G.server==='o'&&G.t>=TOSS_PEAK) hitServe('o');
    else if(b.z<1.2&&b.vz<0){ G.phase='serve'; G.t=0; b.live=false; G[G.server].toss=false; call('다시 띄우세요','가장 높을 때 Space',1.2); }
  }
  else if(G.phase==='fault'&&G.t>1.2) setupServe();
  else if(G.phase==='point'&&G.t>(G.winner==='p'?3:1.9)) setupServe();
  else if(G.phase==='final'&&G.t>2.4) finish();
  if(callTimer>0&&(callTimer-=dt)<=0) $('call').classList.remove('show');
}
function finish(){
  G.phase='over'; G.ball.live=false; const win=G.games.p>G.games.o;
  G.p.mood=win?'cheer':'sad'; G.o.mood=win?'sad':'cheer'; G.hype=6; G.fx.push({k:'confetti'}); if(win) sound('cheer');
  $('endT').textContent=win?'승리!':'아쉬운 패배';
  $('endS').textContent=`${L().name} 난이도, 게임 스코어 ${G.games.p} 대 ${G.games.o}, 가장 긴 랠리 ${G.best}번`;
  $('end').hidden=false; $('hud').hidden=true; $('call').classList.remove('show');
}
