// 방장이 가운데서 잇는 온라인. 둘이 한 팀(노트북 2대)과 온라인 2 대 2(노트북 2~4대)가 쓴다.
// 자기 스윙은 각자 자기 노트북이 판정한다. 컴퓨터 선수, 득점과 아웃은 방장이 정해서 모두에게 알린다.
// 주고받는 좌표와 점수는 빨강 팀(0)이 앞쪽인 기준이다. 파랑 팀(1)의 노트북은 반 바퀴 돌려서 쓴다.
const hub = () => useCode()&&(apart()||PICK.mode===5);
const hubOn = () => netOn()&&hub();
const TEAMS=['빨강 팀','파랑 팀'];
Object.assign(LINK,{links:{}, seats:[], crew:[], S:1, lg:[], plan:null, teams:{}, wants:{}, want:[-1,0], spotN:0, spotAt:0, drew:''});
const teamNo = t => (t==='p')===(LINK.S>0)?0:1, teamOf = i => (i===0)===(LINK.S>0)?'p':'o';
const linkOf = id => LINK.links[id]||={seen:0,rtt:.12,echo:[0,0],got:netNow(),last:null,lost:0,stop:false,ack:0};
const okPick = e => [cleanLook(e?.[0]),Math.round(num(e?.[1],0,RACKETS.length-1))];

// ───────── 대기실 ─────────
// 각자 바라는 팀을 보내면 방장이 자리를 정한다. 꽉 찬 팀은 그쪽에서도 바꾸고 싶어 할 때 서로 바뀐다
function seatUp(all){
  const me=all.find(p=>p.sameTab), list=all.map(p=>{ const mine=p===me, g=mine?null:p.presence.g||{}; return {id:p.peer,st:mine?LINK.state:oneOf(g.st,['pick','wait','play']),two:mine?pair():g.tw===1&&g.st!=='pick',lo:(mine?team2():Array.isArray(g.lo)?g.lo:[]).slice(0,2),w:mine?LINK.want:g.w4, sp:mine?[PICK.side,LINK.spotN]:g.sp}; });
  for(let n=list.reduce((s,p)=>s+(p.two?2:1),0),i=list.length-1;n>4&&i>=0;i--) if(list[i].two){ list[i].two=false; n--; }   // 자리가 모자라면 늦게 온 노트북은 1P만 앉는다
  for(const id of Object.keys(LINK.teams)) if(!list.some(p=>p.id===id)) delete LINK.teams[id];
  for(const p of list){ const w=LINK.wants[p.id]||={t:-1,n:0}, n=num(p.w?.[1],0,1e9); if(n>w.n){ w.n=n; w.t=oneOf(p.w[0],[-1,0,1]); } if(w.t===LINK.teams[p.id]) w.t=-1;
    const m=num(p.sp?.[1],0,1e9); w.side=p.sp?.[0]===1?1:0; if(m>(w.m||0)){ w.m=m; w.at=++LINK.spotAt; } }
  if(PICK.mode===2) list.forEach(p=>LINK.teams[p.id]=0);
  else{
    let best=null, top=-99;
    for(let k=0;k<1<<list.length;k++){
      const load=[0,0]; let s=0; list.forEach((p,i)=>{ const t=k>>i&1; load[t]+=p.two?2:1; if(LINK.wants[p.id].t===t) s+=3; if(LINK.teams[p.id]===t) s+=2; });
      s-=Math.abs(load[0]-load[1])*.2; if(load[0]<=2&&load[1]<=2&&s>top){ top=s; best=k; }
    }
    if(best!==null) list.forEach((p,i)=>{ const t=best>>i&1; if(LINK.wants[p.id].t===t) LINK.wants[p.id].t=-1; LINK.teams[p.id]=t; });
  }
  const side=t=>list.filter(p=>LINK.teams[p.id]===t).flatMap(p=>(p.two?[0,1]:[0]).map(n=>[p.id,n,...okPick(p.lo[n]),p.st,cleanNick(p.lo[n]?.[2])||'선수',cleanUlt(p.lo[n]?.[3])])), A=side(0), B=side(1), seats=[A[0],B[0],A[1],B[1]].map(s=>s||null);
  // 닉네임이 겹치면 뒤에 번호를 붙인다
  const used=new Set(); for(const s of seats) if(s){ let n=s[5]; for(let i=2;used.has(n);i++) n=[...s[5]].slice(0,NICK_MAX-1).join('')+i; used.add(s[5]=n); }
  const spare=[...LINK.bots];                // 빈자리는 컴퓨터
  LINK.seats=seats.map(s=>s||['',0,...spare.shift(),'wait','',0]);
  // 포, 백 자리는 한 팀에서 가장 나중에 바꾼 사람의 뜻대로. 아무도 안 바꿨으면 방장, 먼저 온 사람 순서
  for(const t of [0,1]){
    const w=list.filter(p=>LINK.teams[p.id]===t).sort((a,b)=>(LINK.wants[b.id].at||0)-(LINK.wants[a.id].at||0)||(b.id===me.peer)-(a.id===me.peer))[0], i=w?[t,t+2].find(k=>LINK.seats[k][0]===w.id&&!LINK.seats[k][1]):t, s=w?LINK.wants[w.id].side:0;
    for(const k of [t,t+2]) LINK.seats[k][7]=k===i?s:1-s;
  }
  LINK.ready=list.every(p=>p.id===me.peer||p.st==='wait'); LINK.people=list.length;
}
function askTeam(t){ if(LINK.state!=='wait'||PICK.mode!==5||!hub()) return; LINK.want=[t,LINK.want[1]+1]; LINK.sent=0; sound('move'); netTick(); }
// 우리 팀의 포, 백 자리를 서로 바꾼다
function swapSpot(now){ if(LINK.state!=='wait'||PICK.mode!==5||!hub()) return; PICK.side=1-now; LINK.spotN++; savePick(); LINK.sent=0; sound('move'); netTick(); }
function shuffleTeams(){
  const ids=Object.keys(LINK.teams).sort(()=>Math.random()-.5), size=id=>LINK.seats.filter(s=>s[0]===id).length, load=[0,0];
  ids.sort((a,b)=>size(b)-size(a)).forEach(id=>{ const n=size(id), t=load[0]===load[1]?Math.random()<.5?0:1:load[0]<load[1]?0:1; load[t]+=n; LINK.teams[id]=t; if(LINK.wants[id]) LINK.wants[id].t=-1; }); sound('ok'); LINK.sent=0; netTick();
}
function drawRoom(seats,asks,ct){
  const host=LINK.host, mine=seats.filter(s=>s[0]===LINK.id), ready=LINK.ready, sig=JSON.stringify([seats,asks,host,ready,LINK.people]); if(LINK.drew===sig&&!$('room4').hidden) return; LINK.drew=sig;
  const my=seats.findIndex(s=>s[0]===LINK.id)%2, spot=seats.find(s=>s[0]===LINK.id)?.[7]||0, name=LINK.room.code;
  lobbyText(`방 번호 ${name}`,`친구가 「방 번호로 들어가기」를 누르고 입력해요. 번호를 보낸 뒤 이 화면을 켜 두세요. ${COURTS[ct].name}`);
  if($('room4').hidden&&document.activeElement===$('lobX')) $('lobX').blur();   // Space를 눌러 방에서 나가지 않게
  $('room4').hidden=false;
  $('teams').innerHTML=[0,1].map(t=>`<div class="team t${t}"><h3>${TEAMS[t]}</h3>${[seats[t],seats[t+2]].map(s=>{ const me=s[0]===LINK.id, two=seats.filter(q=>q[0]&&q[0]===s[0]).length>1;
    return `<div class="seat${s[0]?'':' bot'}${me?' me':''}"><img alt="" src="${facePic(s[2])}"><span>${s[0]?s[5]:'빈자리'}<small>${!s[0]?'컴퓨터가 채워요':[me?'나':'',s[0]===LINK.hostId?'방장':'',two?`${s[1]+1}P`:'',s[4]==='pick'?'고르는 중':s[4]==='play'?'결과 보는 중':'',asks.includes(s[0])?'팀 바꾸고 싶어요':''].filter(Boolean).join(', ')||'준비 완료'}</small></span><em>${s[7]?'백':'포'}</em></div>`; }).join('')}<button data-t="${t}" ${my===t&&!asks.includes(LINK.id)?`data-s="${spot}"`:''}>${my===t?(asks.includes(LINK.id)?'그냥 있을게요':'포, 백 바꾸기'):asks.includes(LINK.id)?'기다리는 중':'이 팀으로'}</button></div>`).join('');
  $('go4').hidden=$('mix').hidden=!host; $('mix').textContent='팀 섞기'; $('go4').textContent='경기 시작!'; $('go4').classList.remove('off'); $('go4').disabled=!ready;
  $('tip4').textContent=PICK.here===2&&mine.length===1?'자리가 모자라서 1P만 들어가요.':host?(LINK.people<2?'친구가 들어오면 여기에 나타나요. 지금 시작하면 컴퓨터와 해요.':ready?(seats.some(s=>!s[0])?'올 친구가 더 있으면 기다려 주세요. 시작하면 빈자리는 컴퓨터가 하고, 끝날 때까지 못 들어와요.':'모두 준비됐어요.'):'아직 준비하지 않은 친구가 있어요.'):'방장이 시작하면 바로 경기가 열려요.';
}
function startHub(){
  if(LINK.state!=='wait'||!LINK.host||!LINK.ready) return;
  LINK.key=`${LINK.id}-${LINK.nonce}-${Math.round(netNow())}`; LINK.room.open=false; beginHub();
}
function beginHub(){
  Object.assign(LINK,{state:'play',out:[],eid:0,late:0,hold:0,err:null,hit:null,stop:false,fin:null,finAt:0,plan:null,lg:[]}); LINK.sw.clear();
  for(const l of Object.values(LINK.links)) Object.assign(l,{seen:0,ack:0,lost:0,got:netNow(),stop:false});
  LINK.court=LINK.host?PICK.court:LINK.court; if(LINK.host) LINK.games=PICK.games; $('lobby').hidden=true; $('ping').hidden=LINK.host&&!Object.keys(LINK.links).length; begin(); LINK.sent=0; netTick();
}
// 자리표를 보고 이 노트북의 선수(p), 파트너(q), 상대(o, u)를 정한다
function castHub(){
  const s=LINK.seats, i=Math.max(0,s.findIndex(q=>q[0]===LINK.id)), t=i%2; LINK.S=t?-1:1;
  LINK.crew=[]; LINK.crew[i]=G.p; LINK.crew[(i+2)%4]=G.q; LINK.crew[1-t]=G.o; LINK.crew[3-t]=G.u;
  LINK.crew.forEach((a,k)=>{ const [id,n,look,r,,nick,ult]=s[k], me=id===LINK.id; Object.assign(a,{id,seat:k,me,remote:!me&&(!LINK.host||!!id),look,racket:r,nick:id?nick:'',ult,ad:s[k][7]?1:0,...me&&{pts:PICK[n?'pts2':'pts']},lag:0,got:netNow()}); });
  G.two=G.q.me;
}

// ───────── 주고받기 ─────────
function hubPacket(now){
  const g={st:LINK.state,m:PICK.mode,k:LINK.key,c:Math.round(now),z:G.paused&&netOn()?1:0,...LINK.host&&LINK.fin&&{F:LINK.fin}}, echo=l=>[l.echo[0],Math.round(now-l.echo[1])];
  if(LINK.host){ g.r={}; for(const [id,l] of Object.entries(LINK.links)){ g.r[id]=echo(l); if(netOn()&&l.stop) g.z=1; } if(!netOn()||Object.values(LINK.links).some(l=>l.last?.k!==LINK.key||l.last.st!=='play')) Object.assign(g,{ct:PICK.court,gm:PICK.games,lv:G.level,se:LINK.seats}); if(!netOn()) g.as=Object.keys(LINK.teams).filter(id=>LINK.wants[id]?.t>=0); }
  else Object.assign(g,{r:echo(linkOf(LINK.hostId)),lo:team2(),tw:pair()?1:0,w4:LINK.want,sp:[PICK.side,LINK.spotN]});
  if(!netOn()){ g.rk=shareLog(); return g; }
  // 모두 받았다고 한 사건은 다시 보내지 않는다
  const L=LINK.host?[...new Set(LINK.crew.filter(a=>a.remote).map(a=>a.id))].map(linkOf):[linkOf(LINK.hostId)], ack=L.length?Math.min(...L.map(l=>l.ack)):1e9; LINK.out=LINK.out.filter(e=>e[0]>ack);
  if(LINK.host){ const y=LINK.crew.map(talkOf); if(y.some(Boolean)) g.y=y; } else if(talkOf(G.p)) g.y=talkOf(G.p);
  g.a=LINK.host?Object.fromEntries(Object.entries(LINK.links).map(([id,l])=>[id,l.seen])):linkOf(LINK.hostId).seen; g.E=LINK.out; if(LINK.host) g.lg=LINK.crew.map(a=>r2(lagOf(a)));
  g.P=LINK.crew.map(a=>{ if(!LINK.host&&!a.me) return 0; const s=a.swing, S=LINK.S; if(s&&s!==LINK.sw.get(a)){ LINK.sw.set(a,s); a.swId=++LINK.sid; } return [r2(S*a.x),r2(S*a.y),r2(S*a.vx),r2(S*a.vy),s?a.swId:0,s?[s.kind,s.style||'top',r2(s.z)]:0,a.dash?1:0,r2(a.dir),a.ready?[a.ready.kind,a.ready.style,r2(a.ready.z),a.ready.far]:0]; });
  return g;
}
function hubTick(all,now){
  const me=all.find(p=>p.sameTab), others=all.filter(p=>!p.sameTab); if(!me?.peer) return; LINK.id=me.peer; LINK.host=LINK.room.host; if(!netOn()) for(const p of others) hearLog(p.peer,p.presence.g);
  LINK.hostId=LINK.host?LINK.id:others[0]?.peer||LINK.hostId;
  for(const p of others){
    const g=p.presence.g, l=linkOf(p.peer); if(!g||g===l.last) continue; l.last=g; l.got=now; l.echo=[num(g.c,0,1e15),now];
    const r=LINK.host?g.r:g.r?.[LINK.id]; if(r?.[0]>0){ const t=(now-num(r[0],0,1e15)-num(r[1],0,1e6))/1000; if(t>=0&&t<3) l.rtt+=(Math.min(t,.6)-l.rtt)*.1; }
    if(!LINK.host) LINK.rtt=l.rtt;
    if(netOn()&&g.st==='play'&&g.k===LINK.key) hubHear(p.peer,l,g);
  }
  if(LINK.host){
    for(const id of Object.keys(LINK.links)) if(!others.some(p=>p.peer===id)) delete LINK.links[id];
    if(netOn()){
      for(const id of new Set(LINK.crew.filter(a=>a.remote).map(a=>a.id))){ const l=LINK.links[id], g=l?.last, on=g?.st==='play'&&g.k===LINK.key; if(l&&on) l.lost=0; if(!l||now-l.got>9000&&!l.stop||!on&&now-(l.lost||=now)>7000) dropOut(id); }
      const stop=Object.values(LINK.links).some(l=>l.stop); holdOn(stop);
    }else{ seatUp(all); if(LINK.state==='wait'){ if(PICK.mode===5) drawRoom(LINK.seats,Object.keys(LINK.teams).filter(id=>LINK.wants[id]?.t>=0),PICK.court); else if(others.length&&LINK.ready) startHub(); else others.length?lobbyText('친구가 들어왔어요','캐릭터, 능력치, 라켓을 고르고 있어요. 다 고르면 바로 시작해요.'):lobbyText(`방 번호 ${LINK.room.code}`,'다른 노트북이나 휴대폰에서 「방 번호로 들어가기」를 누르고 이 번호를 입력하면 돼요.'); } }
    return;
  }
  const g=others[0]?.presence.g; if(!g) return; if(g.F) lastHear(g.F,now);
  if(LINK.state==='wait'){
    const seats=Array.isArray(g.se)&&g.se.length===4?g.se.map((s,k)=>[String(s?.[0]||''),s?.[1]?1:0,...okPick([s?.[2],s?.[3]]),oneOf(s?.[4],['wait','pick','play']),cleanNick(s?.[5]),cleanUlt(s?.[6]),(s?.[7]??(k>1?1:0))?1:0]):null;
    LINK.court=Math.round(num(g.ct,0,COURTS.length-1)); if(!netOn()) LINK.games=oneOf(g.gm,SETS);
    if(g.st==='play'&&seats&&typeof g.k==='string'&&g.k!==LINK.key&&seats.some(s=>s[0]===LINK.id)){ LINK.seats=seats; LINK.key=g.k; if(PICK.mode===2){ LINK.lv??=G.level; G.level=Math.round(num(g.lv,0,LEVELS.length-1,1)); } beginHub(); return; }
    if(PICK.mode===5&&seats&&seats.some(s=>s[0]===LINK.id)) drawRoom(seats,Array.isArray(g.as)?g.as:[],LINK.court); else{ $('room4').hidden=true; lobbyText('준비 완료','방을 만든 친구를 기다리고 있어요.'); }
  }else if(netOn()&&!['over','final'].includes(G.phase)){
    const l=linkOf(LINK.hostId); if(g.k!==LINK.key||g.st!=='play'){ if(now-(l.lost||=now)>4000) netEnd('방장이 경기를 끝냈어요'); } else if(now-l.got>20000&&!LINK.stop) netEnd('방장과 연결이 끊어졌어요');
  }
}
function holdOn(stop){ if(stop===LINK.stop) return; LINK.stop=stop; if(stop) call('친구가 멈췄어요','다시 시작하면 이어져요',99); else $('call').classList.remove('show'); }
function hubHear(id,l,g){
  l.ack=num(LINK.host?g.a:g.a?.[LINK.id],0,1e9);
  if(LINK.host){ l.stop=!!g.z; $('ping').textContent=pingText(Math.max(...Object.values(LINK.links).map(q=>q.rtt))); } else{ holdOn(!!g.z&&!G.paused); if(Array.isArray(g.lg)) LINK.lg=g.lg.map(v=>num(v,0,.6)); $('ping').textContent=pingText(LINK.rtt); }
  for(const e of Array.isArray(g.E)?g.E:[]) if(Array.isArray(e)&&e[0]>l.seen){ l.seen=num(e[0],0,1e9); LINK.apply=true; try{ HUB[e[1]]?.(e[2]||{},id,l); }finally{ LINK.apply=false; } }
  if(LINK.host) hearWord(LINK.crew.find(a=>a.id===id),g.y); else if(Array.isArray(g.y)) LINK.crew.forEach((a,i)=>{ if(!a.me) hearWord(a,g.y[i]); });
  const S=LINK.S; LINK.crew.forEach((a,i)=>{
    const q=g.P?.[i]; if(!Array.isArray(q)||!a.remote||(LINK.host&&a.id!==id)) return;
    a.to=[S*num(q[0],-8,8),S*num(q[1],-18,18),S*num(q[2],-15,15),S*num(q[3],-15,15)]; a.got=l.got; a.lag=l.rtt/2; a.dash=!!q[6]&&G.phase==='rally';
    if(q[4]&&q[4]!==a.swSeen){ a.swSeen=q[4]; const s=q[5]; if(!a.swing&&Array.isArray(s)&&s[0]!=='serve') a.swing={kind:oneOf(s[0],['fore','back']),style:oneOf(s[1],Object.keys(SPIN)),t:.03,z:num(s[2],.4,3,1),hit:true,live:true}; } hearPose(a,q);
  });
}
// 경기 중에 나간 친구의 자리는 컴퓨터가 이어서 한다
function dropOut(id){
  LINK.crew.forEach((a,i)=>{ if(a.id!==id) return; Object.assign(a,{id:'',remote:false,to:null,dash:false,home:Math.sign(a.x)||1}); emit('bye',{i}); bye(a); a.nick=''; });
  if(G.phase==='rally'){ G.wait=null; makePlan(other(G.last)); }
}
function bye(a){ $('note').textContent=`${a===G.q?'파트너':'상대'} ${ga(tagName(a))} 나가서 컴퓨터가 대신해요`; $('note').hidden=false; setTimeout(()=>$('note').hidden=true,5000); }

// ───────── 사건: 서브 띄우기, 타격, 득점, 폴트, 판독 ─────────
function emit(kind,data){ LINK.out.push([++LINK.eid,kind,data]); if(LINK.out.length>8) LINK.out.shift(); LINK.sent=0; }
const WHY={p:{miss:'상대가 못 받았어요',out:'상대 아웃',net:'상대 네트',df:'더블 폴트',ace:'서브 에이스'},o:{miss:'',out:'아웃',net:'네트에 걸렸어요',df:'더블 폴트',ace:''}};
const whyCode = y => y.endsWith('아웃')?'out':y.includes('네트')?'net':y==='더블 폴트'?'df':y==='서브 에이스'?'ace':'miss';
function hubPush(kind,d){
  if(!LINK.host&&kind!=='toss') return; const S=LINK.S;
  if(kind==='pt') d={...d,w:teamNo(d.w),y:whyCode(d.y)}; else if(kind==='rev') d={...d,x:S*d.x,y:S*d.y,p:d.p.map(q=>[S*q[0],S*q[1],q[2]])};
  emit(kind,d);
}
const hubScore = () => { const a=teamOf(0), b=teamOf(1); return [G.pts[a],G.pts[b],G.games[a],G.games[b],G.sv,G.second?1:0]; };
function setHubScore(s){ if(!Array.isArray(s)) return; const n=(i,m)=>Math.round(num(s[i],0,m)), a=teamOf(0), b=teamOf(1); G.pts={[a]:n(0,99),[b]:n(1,99)}; G.games={[a]:n(2,9),[b]:n(3,9)}; G.sv=n(4,3); G.second=!!s[5]; }
const lagOf = a => LINK.host?(a.remote?(LINK.links[a.id]?.rtt||.1)/2:0):a.me?0:(LINK.lg[a.seat]||0)+LINK.rtt/2;
// 공을 칠 사람이 이 노트북에 있으면 실제보다 늦지 않게 따라잡고, 다른 노트북에만 있으면 소식이 올 만큼 천천히 보낸다
function syncBall(have,to){ const T=team(to), want=T.some(a=>!a.remote)?0:Math.max(...T.map(lagOf))+.02; LINK.late=clamp(have-want,0,.45); LINK.hold=clamp(want-have,0,.5); LINK.gave=0; }
const graceFor = t => { const T=team(t).filter(a=>a.remote); return !T.length?0:T.length===2?.16:lagOf(T[0])+.12; };
function sendBall(a,lag){
  const b=G.ball, S=LINK.S; emit('hit',{i:a.seat,h:r2(lag),pl:G.plan?G.plan.who.seat:-1,k:G.weak?1:0,b:[S*b.x,S*b.y,b.z,S*b.vx,S*b.vy,b.vz,S*b.ax,b.g,S*(b.hop||0)].map(r2),s:b.spin,l:[r2(S*G.land.x),r2(S*G.land.y)],f:G.special||0,rl:b.real||0,dr:a.free>G.time?1:a.ice>G.time?2:0,v:G.isServe?1:0,e:IMP.q,n:G.rally,w:[a.swing?.kind||'fore',a.swing?.style||'top',r2(a.swing?.z||1)],c:hubScore()});
}
function hubHit(a){ LINK.plan=null; sendBall(a,0); syncBall(0,other(a.team)); }
const HUB={
  toss(d,id){
    if(LINK.host){ if(['intro','fault','point'].includes(G.phase)) setupServe(); const a=server(); if(['serve','toss'].includes(G.phase)&&a.remote&&a.id===id){ toss(a); emit('toss',{c:hubScore()}); } return; }
    if(LINK.crew[Math.round(num(d.c?.[4],0,3))].me) return;                     // 내가 띄운 공이 되돌아온 소식
    const was=hubScore()+''; setHubScore(d.c); if(!['serve','toss'].includes(G.phase)||hubScore()+''!==was) setupServe(); if(server().remote) toss(server());
  },
  hit(d,id,l){
    if(!Array.isArray(d.b)) return; const S=LINK.S, a=LINK.crew[Math.round(num(d.i,0,3))], b=G.ball, v=d.b;
    if(LINK.host){                                                // 다른 사람이 먼저 쳤거나 이미 끝난 공이면 받지 않는다
      if(!a.remote||a.id!==id||(d.v?!(['serve','toss'].includes(G.phase)&&server()===a):!(G.phase==='rally'&&G.last!==a.team&&d.n===G.rally+1))) return;
    }else{
      LINK.plan=d.pl>=0?LINK.crew[Math.round(num(d.pl,0,3))]:null; if(a.me) return;
      if(d.v){ setHubScore(d.c); if(!['serve','toss'].includes(G.phase)) setupServe(); }
    }
    G.by=a; const was=b.live&&G.phase==='rally'&&[b.x,b.y,b.z], lag=l.rtt/2+(LINK.host?0:num(d.h,0,.6));
    Object.assign(b,{x:S*num(v[0],-9,9),y:S*num(v[1],-18,18),z:num(v[2],0,5,1),vx:S*num(v[3],-60,60),vy:S*num(v[4],-90,90),vz:num(v[5],-40,40),ax:S*num(v[6],-90,90),g:num(v[7],3,60,11),hop:S*num(v[8],-12,12),spin:oneOf(d.s,Object.keys(SPIN)),live:true,trail:[]});
    LINK.err=was?[was[0]-b.x,was[1]-b.y,was[2]-b.z,1]:null;
    a.toss=false; a.swing={kind:oneOf(d.w?.[0],['fore','back','serve']),style:oneOf(d.w?.[1],Object.keys(SPIN)),t:CONTACT,z:num(d.w?.[2],.4,3,1),hit:true};
    a.ready=null; a.dir=heading(a,S*num(d.l?.[0],-20,20),S*num(d.l?.[1],-20,20),b.x,b.y);
    Object.assign(G,{last:a.team,dead:false,wait:null,bounces:0,netHit:false,land:{x:S*num(d.l?.[0],-20,20),y:S*num(d.l?.[1],-20,20)},rally:Math.round(num(d.n,1,999,1)),phase:'rally',isServe:!!d.v,review:null,close:null,hist:[],missWhy:'',weak:!!d.k}); G.best=Math.max(G.best,G.rally);
    G.special=ULTS.some(c=>c.fx===d.f)?d.f:false; heardHard(a,d); syncBall(lag,other(a.team));
    if(G.special){ G.slow=.2; G.shake=.35; G.cine={t:0,who:a}; } G.fx.push({k:G.special?'special':'hit',c:racketSkin(a.look,RACKETS[a.racket]).a,...pos()}); punch(a,Math.round(num(d.e,0,2,1)),!!G.special,true);
    makePlan(other(a.team)); if(G.plan){ G.plan.at-=LINK.late; G.plan.go-=LINK.late; }
    if(LINK.host) emit('hit',{...d,i:a.seat,h:r2(lag),pl:G.plan?G.plan.who.seat:-1,c:hubScore()});
  },
  pt(d){
    if(LINK.host) return; setHubScore(d.c); G.review=G.close=null; if(G.phase==='point') G.phase='rally';
    const w=teamOf(d.w===1?1:0); endPoint(w,WHY[w][d.y]||G.missWhy||'공을 놓쳤어요');
    if(Array.isArray(d.t)) LINK.crew.forEach((a,i)=>{ a.won=Math.round(num(d.t[i]?.[0],0,200)); a.lost=Math.round(num(d.t[i]?.[1],0,200)); });   // 성적은 방장 것이 기준
  },
  fa(d){ if(LINK.host) return; G.review=G.close=null; G.second=false; fault(oneOf(d.y,['서비스 박스 밖','네트'])); },
  rev(d){
    if(LINK.host) return; const S=LINK.S, path=(Array.isArray(d.p)?d.p:[]).slice(0,80).map(q=>[S*num(q?.[0],-20,20),S*num(q?.[1],-20,20),num(q?.[2],0,9)]); if(path.length<4) return;
    G.phase='rally'; review({x:S*num(d.x,-20,20),y:S*num(d.y,-20,20),m:num(d.m,-1,1),side:!!d.s,out:!!d.o,path,base:Math.min(path.length-2,Math.round(num(d.b,0,80)))},()=>{ G.ball.live=false; });
  },
  bye(d){ if(LINK.host) return; const a=LINK.crew[Math.round(num(d.i,0,3))]; bye(a); a.nick=''; }};
function hubBall(dt){
  const b=G.ball, near=b.y*(G.last==='p'?1:-1)>0;                 // 아직 친 쪽 코트에 있는지
  const T=team(other(G.last)), mine=T.filter(a=>a.me), mate=T.find(a=>a.remote);
  // 파트너가 다른 노트북에 있으면: 파트너가 칠 공은 소식이 올 만큼 천천히 보내고, 다시 내 공이 되면 따라잡는다
  if(!near&&mine.length===1&&mate){
    const left=lagOf(mate)+.02-LINK.gave;
    if(!ballFor(mine[0])){ if(left>0){ const e=Math.min(dt*.5,left); LINK.gave+=e; return dt-e; } }
    else if(LINK.gave>0){ const e=Math.min(dt*.5,LINK.gave); LINK.gave-=e; return dt+e; }
  }
  if(LINK.late>0&&(near||!mine.length)){ const e=Math.min(dt*.5,LINK.late); LINK.late-=e; return dt+e; }
  if(LINK.hold>0&&!near){ const e=Math.min(dt*.5,LINK.hold); LINK.hold-=e; return dt-e; }
  return dt;
}
