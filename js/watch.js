// 온라인 1 대 1의 대기실과 관전. 방 번호로 들어온 사람 가운데 둘이 선수이고 나머지는 관전한다(방장도 관전할 수 있다).
// 관전은 선수 한 명의 화면을 생중계하는 방식이다. 선수들의 계산과 주고받기에는 끼어들지 않으므로, 관전하는 사람이 느려도 경기는 그대로다.
// 손님끼리는 이어져 있지 않아서 방장이 가운데서 전한다. 방장이 선수면 방장 화면을, 방장이 관전하면 첫째 선수의 화면을 중계한다.
const ring = () => useCode()&&PICK.mode===4&&!!LINK.room?.code;
const showing = () => LINK.state==='play'&&!!LINK.watch;
const WATCHMAX=4;
// seats: 선수 둘(방장이 정한다), line: 온 순서, lo: 저마다의 차림, match: 지금 경기, st: 저마다의 상태(ready는 「준비 완료」를 누른 것), rdy: 내가 눌렀는지, lost: 방금 진 사람, done: 끝까지 본 경기(다시 들어가지 않는다)
const ringNew = () => ({seats:['',''],line:[],lo:{},st:{},match:null,rdy:false,ready:false,lost:'',done:'',pick:'',sent:0,feedAt:0,mtAt:0});
const RING=ringNew(), ringReset=()=>{ Object.assign(RING,ringNew()); FANS.clear(); LINK.watch=false; LINK.fanN=0; };
const okCast = e => [cleanLook(e?.[0]),Math.round(num(e?.[1],0,RACKETS.length-1)),cleanNick(e?.[2])||'선수',cleanUlt(e?.[3])];
const SEATST=['wait','pick','play','show','ready'];
const playing = id => !!RING.match&&RING.match.ids.includes(id)&&netOn();

// ───────── 대기실 ─────────
function ringTick(all,now){
  const me=all.find(p=>p.sameTab), others=all.filter(p=>!p.sameTab); if(!me?.peer) return; LINK.id=me.peer;
  if(!netOn()) for(const p of others) hearLog(p.peer,p.presence.g);
  LINK.room.host?bossTick(others,now):guestTick(others[0],now);
}
function bossTick(others,now){
  const R=RING, ids=[LINK.id,...others.map(p=>p.peer)]; R.line=R.line.filter(i=>ids.includes(i)); for(const i of ids) if(!R.line.includes(i)) R.line.push(i);
  R.seats=R.seats.map(i=>ids.includes(i)?i:''); for(const k of [0,1]) if(!R.seats[k]) R.seats[k]=R.line.find(i=>!R.seats.includes(i))||'';
  R.lo[LINK.id]=team2()[0]; R.st[LINK.id]=LINK.state==='wait'?'ready':LINK.state; for(const id of Object.keys(R.lo)) if(!ids.includes(id)){ delete R.lo[id]; delete R.st[id]; FANS.delete(id); }
  LINK.hostId=LINK.id; LINK.fanN=ids.length-2;
  for(const p of others){
    const g=p.presence.g; if(!g) continue; if(Array.isArray(g.lo)&&g.lo!==R.lo[p.peer]?.from){ R.lo[p.peer]=Object.assign(okCast(g.lo[0]),{from:g.lo}); } R.st[p.peer]=g.st==='wait'&&g.rd?'ready':oneOf(g.st,['pick','wait','play','show']);
    const l=linkOf(p.peer); if(netOn()&&g!==l.last){ l.last=g; if(g.st==='show') hearWord(fanOf(p.peer,g.n),g.y); if(LINK.watch&&playing(p.peer)&&g.k===LINK.key) passOn(p.peer,g); }
    if(p.feed&&p.feed!==l.feed){ l.feed=p.feed; if(LINK.watch&&p.peer===R.match?.ids[0]&&p.feed.k===LINK.key){ const q=withFans(p.feed); LINK.room.to(ids.filter(i=>i!==LINK.id&&!playing(i)),{g:q},true); showHear(q,now); } }
  }
  if(!netOn()){
    const was=R.ready; R.ready=LINK.state==='wait'&&R.seats.every(i=>i&&R.st[i]==='ready'); if(LINK.state==='wait'){ if(R.ready&&!was) sound('ok'); drawRing(ringTable(),R.seats); }
    if(!LINK.sent||now-LINK.sent>400){ LINK.sent=now; LINK.room.presence({g:{st:LINK.state,m:4,ct:PICK.court,gm:PICK.games,tb:ringTable(),se:R.seats,rk:shareLog(),lo:team2()}}); } return;
  }
  const M=R.match, over=['over','final'].includes(G.phase), yet=i=>{ const g=linkOf(i).last; return !(g?.st==='play'&&g.k===M.k); };
  if(!LINK.watch){ hear([...others],now); if(!netOn()) return; if(!LINK.sent||now-LINK.sent>=36){ LINK.sent=now; const rest=ids.filter(i=>!M.ids.includes(i)); LINK.room.to([LINK.peer],{g:{...withFans(packet(now)),...yet(LINK.peer)&&{mt:M}}}); if(rest.length) sendShow(now,g=>LINK.room.to(rest,{g:withFans(g)},true)); } return; }
  if(now-R.sent>150){ R.sent=now; const call=M.ids.filter(i=>ids.includes(i)&&yet(i)); if(call.length&&!over) LINK.room.to(call,{g:{st:'call',m:4,k:M.k,mt:M}}); }
  if(!over&&M.ids.some(i=>!ids.includes(i))) return ringBack('선수가 나가서 경기가 끝났어요'); showCheck(now,['wait','pick','ready'].includes(R.st[M.ids[0]]));
}
// 방장이 관전할 때: 한 선수의 소식을 다른 선수에게 그대로 전한다
function passOn(from,g){ const to=RING.match.ids.find(i=>i!==from), l=linkOf(to).last; if(l?.st==='play'&&l.k===LINK.key) LINK.room.to([to],{g:withFans(g)}); }
function guestTick(h,now){
  const g=h?.presence.g, R=RING; if(!h) return; LINK.hostId=h.peer; const mt=h.mt, live=g&&mt&&['play','show','call'].includes(g.st)&&mt.k===g.k&&mt.k!==R.done&&Array.isArray(mt.ids);
  if(g) LINK.fanN=Math.round(num(g.fn,0,WATCHMAX));
  if(LINK.state==='wait'||LINK.state==='pick'){
    if(LINK.state==='pick') R.rdy=false;
    if(live&&LINK.state==='wait') return mt.ids.includes(LINK.id)?ringPlay(mt):startShow(mt);
    if(LINK.state==='wait'){ if(Array.isArray(g?.tb)&&Array.isArray(g.se)){ drawRing(g.tb.slice(0,WATCHMAX+2).map(t=>[String(t?.[0]),cleanLook(t?.[1]),cleanNick(t?.[2])||'선수',oneOf(t?.[3],SEATST)]),g.se.map(String)); } else if(g){ $('room4').hidden=true; lobbyText('준비 완료','방장을 기다리고 있어요.'); } }
    if(!LINK.sent||now-LINK.sent>400){ LINK.sent=now; LINK.room.presence({g:{st:LINK.state,m:4,rd:R.rdy?1:0,lo:team2(),rk:shareLog()}}); } return;
  }
  if(!netOn()) return;
  if(LINK.watch){
    if(g?.st==='show'&&g.k===LINK.key&&g!==LINK.last){ LINK.last=g; showHear(g,now); }
    if(!LINK.sent||now-LINK.sent>500){ LINK.sent=now; const y=talkOf(fanMe()); LINK.room.presence({g:{st:'show',m:4,k:LINK.key,n:NICK[0],lo:[team2()[0]],...y&&{y}}}); }
    showCheck(now,['wait','pick'].includes(g?.st)); return;
  }
  hear([h],now); if(!netOn()||LINK.sent&&now-LINK.sent<36) return; LINK.sent=now; LINK.room.presence({g:packet(now)}); if(feeding()) sendShow(now,q=>LINK.room.feed(q));
}
const ringTable = () => RING.line.map(i=>[i,RING.lo[i]?.[0]||PICK0,RING.lo[i]?.[2]||'선수',RING.st[i]||'pick']);
// 손님이 「준비 완료」를 누르거나 푼다. 한 경기가 끝나면 다시 눌러야 한다
function ringReady(){ if(LINK.state!=='wait') return; RING.rdy=!RING.rdy; sound(RING.rdy?'ok':'back'); LINK.sent=0; LINK.drew=''; netTick(); }
// 선수 둘을 정해 모두에게 알리고 시작한다. 방장이 선수면 늘 첫째 자리라서 중계도 방장이 한다
function ringStart(){
  const R=RING; if(LINK.state!=='wait'||!LINK.room.host||!R.ready) return; const ids=[...R.seats]; if(ids[1]===LINK.id) ids.reverse();
  R.match={k:`${LINK.id}-${LINK.nonce}-${Math.round(netNow())}`,ids,lo:ids.map(i=>[...R.lo[i]]),ct:PICK.court,gm:PICK.games}; R.sent=0; for(const l of Object.values(LINK.links)) l.last=null;
  ids.includes(LINK.id)?ringPlay(R.match):startShow(R.match);
}
function ringPlay(mt){
  const i=mt.ids.indexOf(LINK.id); Object.assign(LINK,{mt,key:mt.k,host:i===0,peer:LINK.room.host?mt.ids[1-i]:LINK.hostId,watch:false,last:null,lost:0}); RING.rdy=false; showReset(); startNet({lo:[mt.lo?.[1-i]],gm:mt.gm,ct:mt.ct,mt:1});
}
// 경기가 중간에 끝나도 방은 그대로 두고 대기실로 돌아간다
function ringBack(why){ RING.done=LINK.key; openMenu(0,true); enterLobby(); $('note').textContent=why; $('note').hidden=false; setTimeout(()=>$('note').hidden=true,5000); }
// 방이 살아 있으면 대기실로, 아니면 처음 화면으로
const matchGone = why => ring()&&LINK.room.peers().length>(LINK.room.host?0:1)?ringBack(why):netEnd(why);
// 경기가 끝났을 때 방장이 진 사람을 기억한다. 「이긴 사람 계속」에 쓴다
function ringDone(){ if(ring()) RING.done=LINK.key; if(ring()&&LINK.room.host&&RING.match) RING.lost=RING.match.ids[G.games.p>G.games.o?1:0]; }
function ringKeep(){
  const R=RING, k=R.seats.indexOf(R.lost), next=R.line.find(i=>!R.seats.includes(i)); if(k<0||!next) return;
  R.seats[k]=next; R.line=[...R.line.filter(i=>i!==R.lost),R.lost]; R.lost=''; R.pick=''; sound('ok'); LINK.sent=0; netTick();
}
// 방장이 관전하는 사람을 누르고, 바꿀 선수를 누르면 자리가 바뀐다
function ringSwap(id){
  const R=RING; if(!LINK.room?.host||LINK.state!=='wait') return; sound('move');
  const k=R.seats.indexOf(id); if(k<0) R.pick=R.pick===id?'':id; else if(R.line.includes(R.pick)){ R.seats[k]=R.pick; R.pick=''; R.lost=''; } LINK.sent=0; netTick();
}
function drawRing(tb,seats){
  const host=LINK.room.host, R=RING, by=i=>tb.find(t=>t[0]===i), fans=tb.filter(t=>!seats.includes(t[0])), mine=R.rdy, slow=tb.filter(t=>t[3]!=='ready'&&!seats.includes(t[0])).length; if(R.pick&&!fans.some(t=>t[0]===R.pick)) R.pick='';
  const keep=host&&!!R.lost&&seats.includes(R.lost)&&fans.length>0, sig=JSON.stringify(['ring',tb,seats,R.pick,R.ready,keep,R.rdy]); if(LINK.drew===sig&&!$('room4').hidden) return; LINK.drew=sig;
  lobbyText(`방 번호 ${LINK.room.code}`,host?'친구가 「방 번호로 들어가기」를 누르고 입력해요. 번호를 보낸 뒤 이 화면을 켜 두세요.':seats.includes(LINK.id)?'이번 경기의 선수예요.':'이번 경기는 관전해요. 경기가 시작되면 바로 보여요.');
  if($('room4').hidden&&document.activeElement===$('lobX')) $('lobX').blur(); $('room4').hidden=false;
  const row=(t,player)=>{ if(!t) return `<div class="seat bot"><img alt="" src="${facePic(PICK0)}"><span>빈자리<small>${player?'친구를 기다려요':''}</small></span></div>`; const me=t[0]===LINK.id, btn=!host||!fans.length?'':player?R.pick?'여기로':'':R.pick===t[0]?'취소':'선수로';
    return `<div class="seat${me?' me':''}${R.pick===t[0]?' sel':''}"><img alt="" src="${facePic(t[1])}"><span>${t[2]}<small>${[me?'나':'',t[0]===LINK.hostId?'방장':'',t[3]==='pick'?'고르는 중':t[3]==='wait'?'아직 준비 안 함':t[3]==='play'||t[3]==='show'?'결과 보는 중':''].filter(Boolean).join(', ')||'준비 완료'}</small></span>${btn?`<button data-w="${t[0]}">${btn}</button>`:''}</div>`; };
  $('teams').innerHTML=`<div class="team t0 ring"><h3>선수</h3>${row(by(seats[0]),1)}${row(by(seats[1]),1)}</div><div class="team t1 ring"><h3>관전 ${fans.length}/${WATCHMAX}</h3>${fans.length?fans.map(t=>row(t,0)).join(''):'<p>셋째로 들어온 친구부터 여기에서 구경해요.</p>'}</div>`;
  $('go4').hidden=false; $('go4').disabled=host&&!R.ready; $('go4').textContent=host?'경기 시작!':mine?'준비 취소':'준비 완료'; $('go4').classList.toggle('off',!host&&mine); $('mix').hidden=!keep; $('mix').textContent='이긴 사람 계속';
  $('tip4').textContent=R.pick?'누구와 바꿀지 선수 쪽에서 「여기로」를 누르세요.':!host?(mine?'준비됐어요. 방장이 시작하면 경기가 열려요.':'준비됐으면 「준비 완료」를 누르세요.'):tb.length<2?'친구가 들어와서 준비하면 시작할 수 있어요.':!R.ready?'선수가 「준비 완료」를 누르면 시작할 수 있어요.':slow?`시작할 수 있어요. 관전하는 친구 ${slow}명은 아직 준비 중이에요.`:'모두 준비됐어요. 「경기 시작!」을 누르세요.';
}

// ───────── 관전하는 사람의 한마디 ─────────
const FANS=new Map();
function fanOf(id,nick){ let f=FANS.get(id); if(!f) FANS.set(id,f={fan:true,team:'w',look:PICK0}); const n=cleanNick(nick); f.nick=n||f.nick||'관전'; return f; }
const fanMe = () => fanOf(LINK.id,NICK[0]), mouth = () => showing()?fanMe():G.p;
function withFans(g){ const fs=[]; for(const [id,f] of FANS){ const q=talkOf(f); if(q) fs.push([id,f.nick,...q]); } return {...g,fn:LINK.fanN,...fs.length&&{fs}}; }
function hearFans(l){ if(Array.isArray(l)) for(const q of l.slice(0,WATCHMAX+2)) if(Array.isArray(q)&&typeof q[0]==='string'&&q[0]!==LINK.id) hearWord(fanOf(q[0],q[1]),[q[2],q[3]]); }

// ───────── 중계 보내기 ─────────
// 내 화면에 그려지는 공과 선수를 짧게 나눠 적어 보낸다. 몇 개 빠져도 다음 것으로 이어지게 조금씩 겹쳐 보낸다
const SHOW={b:[],bt:0,ev:[],id:0,at:0, q:[],balls:[],todo:[],seen:-1,clock:0,tick:0,off:1e18,wait:160,got:0,sc:'',sw:new Map()};
const MOODS=['','cheer','sad'], SHOWFX=['dust','hit','star','special','quake'], SHOWSND=['bounce','drop','net','dash'];
function showReset(){ Object.assign(SHOW,{b:[],bt:0,ev:[],at:0,q:[],balls:[],todo:[],seen:-1,clock:0,tick:0,off:1e18,wait:160,got:netNow(),sc:''}); SHOW.sw.clear(); RING.mtAt=RING.feedAt=0; }
const feeding = () => netOn()&&!LINK.watch&&ring()&&(LINK.room.host?LINK.room.peers().length>2:LINK.host);
function showEv(k,d){ if(!feeding()) return; const t=netNow(); SHOW.ev.push([++SHOW.id,Math.round(t),k,d]); while(SHOW.ev.length>16||SHOW.ev[0]?.[1]<t-900) SHOW.ev.shift(); }
// 화면을 그리기 직전마다 부른다
function showRec(){
  if(!feeding()) return; const t=netNow(), b=G.ball;
  for(const f of G.fx) if(!f.sent){ f.sent=true; if(SHOWFX.includes(f.k)) showEv('x',[f.k,r2(f.x),r2(f.y),r2(f.z),f.c||0]); }
  if(t-SHOW.bt>=20){ SHOW.bt=t; SHOW.b.push([Math.round(t),r2(b.x),r2(b.y),r2(b.z),b.live?1:0]); if(SHOW.b.length>6) SHOW.b.shift(); }
}
const swNo = s => { let n=SHOW.sw.get(s); if(!n){ if(SHOW.sw.size>40) SHOW.sw.clear(); SHOW.sw.set(s,n=++SHOW.id); } return n; };
function sendShow(now,send){
  const R=RING, end=G.phase==='over'; if(now-R.feedAt<(end?400:LINK.rtt>.25?85:43)) return; R.feedAt=now; const b=G.ball, t=Math.round(now), left=v=>v>G.time?r2(v-G.time):0;
  const g={st:'show',m:4,k:LINK.key,c:t,ph:G.phase,gt:r2(G.t),z:halted()?1:0,s:score(),w:G.winner||0,b:SHOW.b.map(q=>[t-q[0],...q.slice(1)]),i:[G.bounces,G.rally,G.isServe?1:0,b.real||0,G.last||0,G.best],sp:G.special||0,sn:b.spin,
    a:crew().map(a=>{ const s=a.swing, r=a.ready; return [r2(a.x),r2(a.y),r2(a.vx),r2(a.vy),r2(a.yaw),r2(a.prep),s?[swNo(s),s.kind,s.style||'top',r2(s.z),r2(s.t)]:0,r?[r.kind,r.style,r2(r.z)]:0,a.toss?1:0,MOODS.indexOf(a.mood),left(a.ice),left(a.free),a.won,a.lost]; }), E:SHOW.ev.filter(e=>e[1]>now-900)};
  if(G.cine) g.cn=[crew().indexOf(G.cine.who),r2(G.cine.t)]; const y=crew().map(talkOf); if(y.some(Boolean)) g.y=y;
  if(now-R.mtAt>450){ R.mtAt=now; g.mt=R.match||LINK.mt; } send(g);
}

// ───────── 관전하기 ─────────
function startShow(mt){
  RING.rdy=false;
  const ids=mt.ids.map(String), lo=[0,1].map(i=>okCast(mt.lo?.[i])); if(lo[0][2]===lo[1][2]) lo[1][2]=[...lo[1][2]].slice(0,NICK_MAX-1).join('')+'2';
  LINK.cast=lo; Object.assign(LINK,{state:'play',watch:true,key:mt.k,host:false,peer:'',last:null,lost:0,stop:false,fin:null,finAt:0,err:null,hit:null,out:[],games:oneOf(mt.gm,SETS),court:Math.round(num(mt.ct,0,COURTS.length-1))});
  showReset(); $('lobby').hidden=$('ping').hidden=true; begin(); LINK.sent=0; netTick();
}
// 관전에서는 둘 다 다른 사람이다. newMatch가 부른다
function castShow(){ [G.p,G.o].forEach((a,i)=>{ [a.look,a.racket,a.nick,a.ult]=LINK.cast[i]; a.me=false; a.remote=true; a.ad=0; }); G.sv=0; }
function showHear(g,now){
  const S=SHOW, c=num(g.c,0,1e15), q=S.q; hearFans(g.fs); if(Array.isArray(g.y)) [G.p,G.o].forEach((a,i)=>hearWord(a,g.y[i]));
  if(!Array.isArray(g.a)||g.a.length!==2||!g.a.every(Array.isArray)||q.length&&c<=q[q.length-1].c) return; S.got=now; S.off=Math.min(S.off+.05,now-c);
  for(const p of (Array.isArray(g.b)?g.b:[]).slice(0,8)){ const t=c-num(p?.[0],0,2000); if(t>(S.balls.at(-1)?.[0]??-1)+5) S.balls.push([t,num(p[1],-40,40),num(p[2],-40,40),num(p[3],-1,40),!!p[4]]); }
  const E=(Array.isArray(g.E)?g.E:[]).filter(e=>Array.isArray(e)&&typeof e[0]==='number'&&e[0]>S.seen&&typeof e[1]==='number'); if(S.seen<0){ S.seen=Math.max(0,...E.map(e=>e[0])); } else for(const e of E){ S.seen=e[0]; S.todo.push(e); }
  q.push({...g,c}); if(q.length>60) q.shift(); while(S.balls.length>120) S.balls.shift();
}
// 중계가 끊겼을 때. gone: 방장이 이미 대기실로 돌아갔거나, 방장 자신이 보고 있는지
function showCheck(now,gone){
  if(!showing()||G.phase==='over') return; const quiet=now-SHOW.got; if(quiet<(gone&&SHOW.q.length?1500:20000)) return;
  const end=SHOW.q.at(-1); if(['final','over'].includes(end?.ph)&&end){ showOver(end); return; } matchGone(gone?'경기가 중간에 끝났어요':'중계가 끊어졌어요');
}
const SHOWN={
  s(d){ if(SHOWSND.includes(d)) sound(d); },
  x(d){ if(Array.isArray(d)&&SHOWFX.includes(d[0])) G.fx.push({k:d[0],x:num(d[1],-40,40),y:num(d[2],-40,40),z:num(d[3],-1,40),c:/^#[0-9a-f]{6}$/i.test(d[4])?d[4]:'#ffffff'}); },
  // 서브 차례. 이름을 알려 준다
  sv(d){ showScore(d.c); call(`${tagName(server())} ${d.n?'세컨드 서브':'서브'}`,'',1.2); },
  h(d){ const a=d.i?G.o:G.p; G.by=a; if(Array.isArray(d.w)) a.swing=swingOf(a,[...d.w,CONTACT]); G.isServe=!!d.v; G.ball.spin=oneOf(d.s,Object.keys(SPIN)); if(d.f) G.shake=.35; punch(a,Math.round(num(d.q,0,2)),!!d.f,true); },
  pt(d){
    const w=d.w==='p'?'p':'o', a=w==='p'?G.p:G.o, big=d.g?'게임 획득':'득점'; G.review=G.close=null; G.winner=w; G.hype=1.8;
    call(`${tagName(a)} ${big}`,{df:'더블 폴트',ace:'서브 에이스',out:'상대 아웃',net:'상대 네트'}[d.y]||'상대가 못 받았어요',1.7); if(d.y!=='net') sound('cheer'); if(d.g) G.fx.push({k:'confetti'});
  },
  fa(d){ G.review=G.close=null; call('폴트',oneOf(d.y,['서비스 박스 밖','네트']),1.1); },
  rev(d){ const path=(Array.isArray(d.p)?d.p:[]).slice(0,80).map(q=>[num(q?.[0],-20,20),num(q?.[1],-20,20),num(q?.[2],0,9)]); if(path.length<4) return; LINK.apply=true; try{ review({x:num(d.x,-20,20),y:num(d.y,-20,20),m:num(d.m,-1,1),side:!!d.s,out:!!d.o,path,base:Math.min(path.length-2,Math.round(num(d.b,0,80)))},()=>{ G.ball.live=false; }); }finally{ LINK.apply=false; } }};
function showScore(s){ if(!Array.isArray(s)||s+''===SHOW.sc) return; SHOW.sc=s+''; const n=(i,m)=>Math.round(num(s[i],0,m)); G.pts={p:n(0,99),o:n(1,99)}; G.games={p:n(2,9),o:n(3,9)}; G.sv=n(4,1); G.second=!!s[5]; G.server=server().team; drawBoard(); }
// 같은 스윙이면 같은 것을 이어 쓴다
function swingOf(a,s){ const [id,kind,style,z,t]=s; if(a.swing?.no!==id) a.swing={no:id,kind:oneOf(kind,['fore','back','serve']),style:oneOf(style,Object.keys(SPIN)),z:num(z,.4,3,1),t:0,hit:true}; a.swing.t=num(t,0,2); return a.swing; }
function showTick(dt){
  if(idle()||G.paused) return; const S=SHOW, q=S.q, now=netNow(), gone=clamp(now-(S.tick||now),0,1000); S.tick=now; G.time+=dt; G.hype=Math.max(0,G.hype-dt); if(callTimer>0&&(callTimer-=dt)<=0) $('call').classList.remove('show'); if(!q.length) return;
  // 도착 간격이 들쭉날쭉해도 매끄럽게 보이도록 조금 늦은 시각을 일정하게 따라간다. 모자라면 조금 더 늦춘다
  const want=now-S.off-S.wait, d=want-S.clock; if(!S.clock||Math.abs(d)>1000){ S.clock=want; S.balls=S.balls.filter(b=>b[0]>want-400); S.todo=S.todo.filter(e=>e[1]>want-400); } else S.clock+=gone*(1+clamp(d/800,-.15,.15));   // 화면이 느린 기기에서도 실제 시간대로 따라간다
  const at=S.clock; if(at>q.at(-1).c+20&&now-S.got<1500) S.wait=Math.min(600,S.wait+dt*400);
  while(q.length>1&&q[1].c<=at) q.shift(); const A=q[0], B=q[1]||A, k=B===A?0:clamp((at-A.c)/(B.c-A.c),0,1), gap=B===A?0:clamp((at-A.c)/1000,0,.2); if(A.c>at+400) return;
  if(A.ph==='over'){ showOver(A); return; }
  const stop=!!A.z; if(stop!==LINK.stop){ LINK.stop=stop; if(stop) call('경기가 잠깐 멈췄어요','다시 시작하면 이어져요',99); else $('call').classList.remove('show'); }
  while(S.balls.length>2&&S.balls[1][0]<=at) S.balls.shift();
  const was=G.phase;
  if(!G.review){
    G.phase=A.ph==='review'?'rally':oneOf(A.ph,['serve','intro','toss','rally','point','fault','final']); G.t=num(A.gt,0,1e4)+(B.ph===A.ph&&B.gt>A.gt?(B.gt-A.gt)*k:0); if(was==='intro'&&G.phase!=='intro') snap=true; if(['serve','toss'].includes(G.phase)&&was!==G.phase){ G.ball.trail=[]; }
    [G.p,G.o].forEach((a,i)=>{
      const u=A.a[i], v=B.a[i], f=(j,lo,hi)=>{ const x=num(u[j],lo,hi), y=num(v[j],lo,hi); return lerp(x,y,k); }, far=Math.hypot(u[0]-v[0],u[1]-v[1])>2.5;
      a.x=far?num(u[0],-12,12):f(0,-12,12); a.y=far?num(u[1],-22,22):f(1,-22,22); a.vx=f(2,-15,15); a.vy=f(3,-15,15); a.yaw=f(4,-3,3); a.prep=f(5,0,1); a.run+=Math.hypot(a.vx,a.vy)*dt*2.6;
      const s=u[6], e=v[6]; if(Array.isArray(s)) swingOf(a,[...s.slice(0,4),Array.isArray(e)&&e[0]===s[0]?lerp(s[4],e[4],k):num(s[4],0,2)+gap]); else if(!(a.swing&&Array.isArray(e)&&e[0]===a.swing.no)) a.swing=null;
      const r=u[7]; a.ready=Array.isArray(r)?{kind:oneOf(r[0],['fore','back']),style:oneOf(r[1],Object.keys(SPIN)),z:num(r[2],.4,3,1)}:null; a.toss=!!u[8]; a.mood=MOODS[u[9]]||''; a.ice=u[10]?G.time+num(u[10],0,3)-gap:0; a.free=u[11]?G.time+num(u[11],0,3)-gap:0; a.won=Math.round(num(u[12],0,200)); a.lost=Math.round(num(u[13],0,200));
    });
    const b=G.ball, [n,m]=S.balls, i=A.i||[]; if(n){ const e=m&&m[0]>n[0]?m:n, h=e===n?0:clamp((at-n[0])/(e[0]-n[0]),0,1), s=(e[0]-n[0])/1000; b.live=n[4]; if(s>0&&Math.hypot(e[1]-n[1],e[2]-n[2])<60*s+.5){ [b.x,b.y,b.z]=[1,2,3].map(j=>lerp(n[j],e[j],h)); [b.vx,b.vy,b.vz]=[1,2,3].map(j=>(e[j]-n[j])/s); } else [b.x,b.y,b.z]=[n[1],n[2],n[3]]; }
    b.spin=oneOf(A.sn,Object.keys(SPIN)); b.real=Math.round(num(i[3],0,2)); G.bounces=Math.round(num(i[0],0,9)); G.rally=Math.round(num(i[1],0,999)); G.isServe=!!i[2]; G.last=i[4]==='p'||i[4]==='o'?i[4]:null; G.best=Math.round(num(i[5],0,999)); G.special=ULTS.some(c=>c.fx===A.sp)?A.sp:false; if(A.w==='p'||A.w==='o') G.winner=A.w; showScore(A.s);
  }else if(!stop){ G.t+=dt; stepReview(dt); }
  while(S.todo.length&&S.todo[0][1]<=at){ const e=S.todo.shift(); if(Object.hasOwn(SHOWN,e[2])) SHOWN[e[2]](e[3]||{}); }
  // 필살샷 장면
  const c=Array.isArray(A.cn)&&[G.p,G.o][A.cn[0]]; if(c){ const t=num(A.cn[1],0,CINE)+(Array.isArray(B.cn)?(B.cn[1]-A.cn[1])*k:0); if(!G.cine&&t<CINE*.9) G.cine={t,who:c}; if(G.cine) G.cine.t=Math.min(t,CINE*.99); } else if(G.cine) G.cine.t=9;
}
function showOver(q){ G.review=G.close=G.cine=null; $('ult').hidden=true; document.body.classList.remove('cine'); $('flash').style.opacity=0; LINK.stop=false; G.special=false; showScore(q.s); [G.p,G.o].forEach((a,i)=>{ a.swing=null; a.won=Math.round(num(q.a[i][12],0,200)); a.lost=Math.round(num(q.a[i][13],0,200)); }); placePeople(); finish(); }
