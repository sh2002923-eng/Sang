// 온라인 공통 부분과, 노트북 두 대가 한 팀씩 맡는 대전(온라인 1 대 1). 방장이 가운데서 잇는 방식은 hub.js에 있다.
// 자기 팀의 이동과 타격은 자기 노트북이 정하고, 상대에게 온 공의 결과(아웃, 못 받음)는 받는 쪽이 정한다.
// 두 노트북 모두 자기 팀이 앞쪽(p)이라서, 상대가 보낸 좌표는 반 바퀴 돌려 쓴다.
const LINK={room:null, state:'off', id:'', peer:'', key:'', nonce:Math.floor(Math.random()*1e9), host:false, foe:null, mate:null, out:[], eid:0, seen:0, ack:0, sent:0, rtt:.12, echo:[0,0], got:0, stop:false, late:0, hold:0, err:null, sw:new Map(), sid:0, apply:false, hit:null, lost:0, guest:false};   // guest: 방 번호로 들어온 쪽. 모드, 코트, 난이도는 방을 따른다
const online = () => PICK.mode>=4||apart();
const netOn = () => LINK.state==='play';
const rival = () => G.versus||(netOn()&&PICK.mode!==2);               // 사람끼리 겨루는 경기인지
const buddy = () => PICK.mode===2?'파트너':'상대';
const modeName = m => `「${MODES[m].name}${m===2?', 노트북 2대':''}」${m===4?'을':'를'}`;
const halted = () => G.paused||(netOn()&&LINK.stop&&G.phase!=='final');
const netNow = () => performance.now();
const flipSv = i => i^1;
const r2 = v => Math.round(v*1000)/1000;
// 상대가 보낸 값은 믿지 않고 범위를 확인해서 쓴다
const num = (v,a,b,d=0) => typeof v==='number'&&isFinite(v)?clamp(v,a,b):d;
const cleanUlt = v => Math.round(num(v,0,ULTS.length-1));
const oneOf = (v,list) => list.includes(v)?v:list[0];

// ───────── 상대 찾기 ─────────
function lobbyText(title,text){ $('lobT').textContent=title; $('lobS').textContent=text; }
async function enterLobby(){
  evNames();
  flushNick();
  LINK.bots=BOTS.map(b=>[b.look,Math.floor(Math.random()*RACKETS.length)]).sort(()=>Math.random()-.5); LINK.mate=pair()?[PICK.look2,PICK.racket2]:LINK.bots[0];
  Object.assign(LINK,{state:'wait',peer:'',key:'',foe:null,cand:null,out:[],nonce:LINK.nonce+1,lost:0,stop:false,watch:false}); $('lobby').hidden=false; $('end').hidden=$('note').hidden=true; $('lobX').focus();
  $('ping').hidden=$('codeBox').hidden=$('room4').hidden=true; LINK.drew=''; lobbyText('연결하는 중','잠시만 기다려 주세요');
  if(!LINK.room){
    if(useCode()){ if(LINK.guest) roomGone(); else joinCode(); return; }
    const late=setTimeout(()=>{ if(LINK.state==='wait'&&!LINK.room) noRoom(); },12000);
    try{ LINK.room=await window.claude?.use?.('room')||null; }catch{ LINK.room=null; }
    clearTimeout(late);
    if(!LINK.room){ if(LINK.state==='wait') noRoom(); return; }
    listenRoom();
  }
  LINK.room.open=true; netTick();
}
const listenRoom=()=>LINK.room.onPeers(()=>{},why=>{ LINK.room=null; if(netOn()&&!['over','final'].includes(G.phase)) netEnd(LINK.guest&&PICK.mode===4?'방이 닫혔어요':buddy()+'와 연결이 끊어졌어요'); else if(!netOn()&&LINK.guest) roomGone(why); else if(LINK.state==='wait'&&!useCode()) noRoom(); });
const roomGone=why=>netEnd(why==='full'?'방이 꽉 찼거나 이미 경기 중이에요':'방이 닫혔어요');
const noRoom=()=>lobbyText('연결할 수 없어요','클로드에 로그인한 상태로 claude.ai 링크에서 열어야 해요. 다른 계정이라면 주인이 공유 버튼으로 초대해 줘야 해요.');
function leaveNet(){ if(LINK.state==='off') return; LINK.state='off'; LINK.guest=false; ringReset(); LINK.links={}; LINK.teams={}; LINK.wants={}; LINK.want=[-1,0]; LINK.spotN=0; $('room4').hidden=true; if(LINK.lv!=null){ G.level=LINK.lv; LINK.lv=null; } LINK.peer=LINK.key=''; LINK.fin=null; LINK.stop=false; $('lobby').hidden=true; $('ping').hidden=true; try{ LINK.room?.presence({g:null}).catch(()=>{}); }catch{} if(LINK.room?.close){ LINK.room.close(); LINK.room=null; } }
function netEnd(why){ openMenu(0); $('note').textContent=why; $('note').hidden=false; setTimeout(()=>$('note').hidden=true,5000); }
const team2 = () => [[PICK.look,PICK.racket,NICK[0],PICK.ult],pair()?[PICK.look2,PICK.racket2,NICK[1],PICK.ult2]:[...(LINK.mate||[PICK0,0]),'',0]];
function matchUp(all){
  const me=all.find(p=>p.sameTab); if(!me) return; LINK.id=me.peer; if(useCode()) for(const p of all) if(!p.sameTab) hearLog(p.peer,p.presence.g);
  // 상대가 한발 먼저 시작했으면 바로 따라 들어간다
  if(LINK.key&&LINK.cand&&all.some(p=>p.peer===LINK.peer&&p.presence.g?.st==='play'&&p.presence.g.k===LINK.key)) return startNet(LINK.cand);
  const others=all.filter(p=>!p.sameTab&&p.kind==='viewer'&&p.presence.g?.st==='wait'&&Date.now()-p.updatedAt<6000);
  // 같은 모드로 기다리는 사람을 이름표 순서로 둘씩 짝짓는다. 모두 같은 순서를 보므로 서로를 고르게 된다
  const line=[me,...others.filter(p=>p.presence.g.m===PICK.mode)].sort((a,b)=>a.peer<b.peer?-1:1), i=line.indexOf(me), foe=line[i^1];
  if(!foe){
    LINK.peer=''; LINK.key='';
    const code=LINK.room.code; if(code){
      if(LINK.guest) lobbyText('준비 완료','방을 만든 친구를 기다리고 있어요.');
      else if(all.some(p=>!p.sameTab&&p.presence.g?.st==='pick')) lobbyText('친구가 들어왔어요','캐릭터, 능력치, 라켓을 고르고 있어요. 다 고르면 바로 시작해요.');
      else lobbyText(`방 번호 ${code}`,'다른 노트북이나 휴대폰에서 「방 번호로 들어가기」를 누르고 이 번호를 입력하면 돼요. 번호를 보낸 뒤에는 이 화면으로 돌아와 켜 두세요.');
      return;
    }
    const eul=modeName, wrong=others.find(p=>p.presence.g.m!==PICK.mode&&MODES[p.presence.g.m]);
    lobbyText(buddy()+'를 기다리는 중',wrong?`상대가 ${eul(wrong.presence.g.m)} 골랐어요. 같은 모드를 골라야 이어져요.`:others.length?'한 명 더 필요해요.':`다른 노트북에서 같은 링크를 열고 ${eul(PICK.mode)} 고르면 자동으로 이어져요.`);
    return;
  }
  LINK.peer=foe.peer; LINK.host=LINK.room.code?LINK.room.host:me.peer<foe.peer; const g=foe.presence.g; LINK.cand=g;
  LINK.key=LINK.host?`${me.peer}-${LINK.nonce}`:g.w===me.peer&&typeof g.k==='string'?g.k:'';
  lobbyText(buddy()+'를 찾았어요','곧 시작해요');
  if(g.w===me.peer&&LINK.key&&g.k===LINK.key) startNet(g);
}
function startNet(g){
  const list=Array.isArray(g.lo)?g.lo:[], ok=e=>[cleanLook(e?.[0]),Math.round(num(e?.[1],0,RACKETS.length-1)),cleanNick(e?.[2]),cleanUlt(e?.[3])];
  LINK.foe=[ok(list[0]),ok(list[1])]; LINK.foe[0][2]||='상대';
  Object.assign(LINK,{state:'play',out:[],eid:0,seen:0,ack:0,got:netNow(),late:0,hold:0,err:null,hit:null,stop:false,last:null,fin:null,finAt:0,games:LINK.host&&!g.mt?PICK.games:oneOf(g.gm,SETS), court:LINK.host&&!g.mt?PICK.court:Math.round(num(g.ct,0,COURTS.length-1))}); LINK.sw.clear();
  if(LINK.room.host&&!ring()) LINK.room.open=false; $('lobby').hidden=true; $('ping').hidden=false; begin(); LINK.sent=0; netTick();
}

// ───────── 마지막 소식 ─────────
// 경기가 끝나면 최종 결과를 새 경기 전까지 계속 알린다. 마지막 득점 소식을 놓쳤거나 늦은 기기도 시상식을 보게 된다
function lastSay(){ if(hubOn()?!LINK.host:LINK.fin) return; const h=hubOn(); LINK.fin={k:LINK.key,s:h?[G.games[teamOf(0)],G.games[teamOf(1)]]:[G.games.p,G.games.o],b:G.best,...h&&{t:LINK.crew.map(a=>[a.won,a.lost])}}; LINK.sent=0; }
function lastHear(F,now){
  if(!F||F.k!==LINK.key||!netOn()||G.phase==='over'||G.phase==='menu'||G.paused) return; LINK.finAt||=now; if(now-LINK.finAt<3600) return;   // 보통은 이 안에 스스로 끝난다
  const n=i=>Math.round(num(F.s?.[i],0,9)), h=hubOn(), a=n(0), b=n(1); if(a===b) return; G.games=h?{[teamOf(0)]:a,[teamOf(1)]:b}:{p:b,o:a}; G.pts={p:0,o:0}; G.best=Math.max(G.best,Math.round(num(F.b,0,999)));
  if(h&&Array.isArray(F.t)) LINK.crew.forEach((q,i)=>{ q.won=Math.round(num(F.t[i]?.[0],0,200)); q.lost=Math.round(num(F.t[i]?.[1],0,200)); });
  G.review=G.close=G.cine=G.wait=null; G.special=false; G.winner=G.games.p>G.games.o?'p':'o'; LINK.stop=false; $('ult').hidden=true; document.body.classList.remove('cine'); $('flash').style.opacity=0; placePeople(); finish();
}
// ───────── 주고받기 ─────────
function push(kind,data){
  if(kind==='pt') showEv('pt',{w:data.w,y:whyCode(data.y),g:G.pts[data.w]>2&&G.pts[data.w]-G.pts[other(data.w)]>0?1:0}); else if(kind==='fa'||kind==='rev') showEv(kind,data);
  if(hubOn()){ if(!LINK.apply) hubPush(kind,data); } else if(netOn()&&!LINK.apply){ LINK.out.push([++LINK.eid,kind,data]); if(LINK.out.length>6) LINK.out.shift(); LINK.sent=0; } }
const score = () => hubOn()?hubScore():[G.pts.p,G.pts.o,G.games.p,G.games.o,G.sv,G.second?1:0];
function setScore(s){ if(!Array.isArray(s)) return; const n=(i,m)=>Math.round(num(s[i],0,m)); G.pts={p:n(1,99),o:n(0,99)}; G.games={p:n(3,9),o:n(2,9)}; G.sv=flipSv(n(4,crew().length-1)); G.second=!!s[5]; }
function packet(now){
  if(hub()) return hubPacket(now);
  const F=LINK.fin?{F:LINK.fin}:{};
  const g={...F,st:LINK.state,m:PICK.mode,w:LINK.peer,k:LINK.key,c:Math.round(now),r:[LINK.echo[0],Math.round(now-LINK.echo[1])]};
  if(!netOn()) return {...g,lo:team2(),ct:PICK.court,gm:PICK.games,...useCode()&&{rk:shareLog()}};
  g.z=G.paused?1:0; if(talkOf(G.p)) g.y=talkOf(G.p); g.a=LINK.seen; g.E=LINK.out=LINK.out.filter(e=>e[0]>LINK.ack);   // 상대가 받았다고 한 사건은 다시 보내지 않는다
  g.P=team('p').map(a=>{ if(a.swing&&a.swing!==LINK.sw.get(a)){ LINK.sw.set(a,a.swing); a.swId=++LINK.sid; } const s=a.swing; return [r2(a.x),r2(a.y),r2(a.vx),r2(a.vy),s?a.swId:0,s?[s.kind,s.style||'top',r2(s.z)]:0,a.dash?1:0,r2(a.dir),a.ready?[a.ready.kind,a.ready.style,r2(a.ready.z),a.ready.far]:0]; });
  return g;
}
const pingText=v=>`지연 ${Math.round(v*500)}ms${LINK.room?.far?', 직접 연결이 안 돼서 먼 서버를 거치는 중':LINK.room?.mid?', 중계로 이어짐':''}`;
function netTick(){
  if(LINK.state==='off'||!LINK.room) return; const now=netNow(), all=LINK.room.peers();
  if(LINK.state==='join'){ follow(all); if(ring()&&LINK.state!=='join') return; } else if(ring()) return ringTick(all,now); else if(hub()) hubTick(all,now); else if(LINK.state==='wait') matchUp(all); else if(netOn()) hear(all,now);
  if(LINK.state==='off'||!LINK.room||now-LINK.sent<(netOn()?36:400)) return;
  LINK.sent=now; let g=packet(now); while(g.E?.length>2&&JSON.stringify(g).length>3700) g={...g,E:LINK.out=LINK.out.slice(1)};   // 한 번에 보낼 수 있는 크기는 4KB
  LINK.room.presence({g}).catch(()=>{});
}
setInterval(()=>netTick(),500);                                  // 창이 가려져 화면이 멈춰도 연결은 알린다
function hear(all,now){
  const p=all.find(q=>q.peer===LINK.peer), g=p?.presence.g; if(g?.F) lastHear(g.F,now);
  if(!g||g.k!==LINK.key||g.st!=='play'){
    // 상대가 아직 대기실이면(내가 먼저 시작) 조금 기다린다. 나간 것이면 끝낸다
    if(['over','final'].includes(G.phase)) return;
    LINK.lost||=now; if(now-LINK.lost>(p&&!LINK.last&&(ring()||g?.st==='wait'&&g.w===LINK.id)?8000:3500)) matchGone('상대가 나갔어요'); return;
  }
  LINK.lost=0; const fresh=g!==LINK.last; LINK.last=g;
  if(fresh){
    LINK.ack=num(g.a,0,1e9); LINK.got=now; LINK.echo=[num(g.c,0,1e15),now];
    if(g.r?.[0]>0){ const t=(now-num(g.r[0],0,1e15)-num(g.r[1],0,1e6))/1000; if(t>=0&&t<3) LINK.rtt+=(Math.min(t,.6)-LINK.rtt)*.1; }
    const stop=!!g.z; if(stop!==LINK.stop){ LINK.stop=stop; if(stop) call('상대가 멈췄어요','다시 시작하면 이어져요',99); else $('call').classList.remove('show'); }
    for(const e of Array.isArray(g.E)?g.E:[]) if(Array.isArray(e)&&e[0]>LINK.seen){ LINK.seen=num(e[0],0,1e9); LINK.apply=true; try{ HEAR[e[1]]?.(e[2]||{}); }finally{ LINK.apply=false; } }
    team('o').forEach((a,i)=>{ const q=g.P?.[i]; if(!Array.isArray(q)) return; a.to=[-num(q[0],-8,8),-num(q[1],0,18),-num(q[2],-15,15),-num(q[3],-15,15)]; a.dash=!!q[6]&&G.phase==='rally';
      if(q[4]&&q[4]!==a.swSeen){ a.swSeen=q[4]; const s=q[5]; if(!a.swing&&Array.isArray(s)&&s[0]!=='serve') a.swing={kind:oneOf(s[0],['fore','back']),style:oneOf(s[1],Object.keys(SPIN)),t:.03,z:num(s[2],.4,3,1),hit:true,live:true}; } hearPose(a,q); });
    hearWord(G.o,g.y); hearFans(g.fs); $('ping').textContent=pingText(LINK.rtt)+(LINK.fanN>0?`, 관전 ${LINK.fanN}명`:'');
  }else if(now-LINK.got>20000&&!LINK.stop) matchGone('상대와 연결이 끊어졌어요');
}
// 내 팀이 공을 친 순간의 상태를 그대로 보낸다
function sendHit(){
  const a=LINK.hit; if(!a) return; LINK.hit=null; if(hubOn()) return hubHit(a); if(!netOn()||a.team!=='p') return; const b=G.ball;
  push('hit',{i:a===G.q?1:0,b:[b.x,b.y,b.z,b.vx,b.vy,b.vz,b.ax,b.g,b.hop||0].map(r2),s:b.spin,l:[r2(G.land.x),r2(G.land.y)],f:G.special||0,rl:b.real||0,dr:a.free>G.time?1:a.ice>G.time?2:0,v:G.isServe?1:0,e:IMP.q,n:G.rally,w:[a.swing?.kind||'fore',a.swing?.style||'top',r2(a.swing?.z||1)],c:score()});
  LINK.late=0; LINK.hold=Math.min(.5,LINK.rtt/2+.05);              // 상대의 응답이 돌아올 시간만큼 건너편에서 공을 천천히 보낸다
}
const other2 = i => team('o')[i?1:0]||G.o;
// 진짜 공이 몇 번째인지, 친 사람이 라켓을 놓쳤는지
function heardHard(a,d){ G.ball.real=Math.round(num(d.rl,0,2)); if(d.dr===2){ a.ice=G.time+1.7; tag('꽁꽁!',2,a); } else if(d.dr){ a.free=G.time+1; tag('라켓이 날아갔어요!',2,a); } }
const HEAR={
  toss(d){ const was=score()+''; setScore(d.c); if(!['serve','toss'].includes(G.phase)||score()+''!==was) setupServe(); const a=server(); if(a.team==='o') toss(a); },
  hit(d){
    if(!Array.isArray(d.b)) return; if(d.v){ setScore(d.c); if(!['serve','toss'].includes(G.phase)) setupServe(); }
    const a=G.by=other2(d.i), b=G.ball, was=[b.x,b.y,b.z,b.live&&G.phase==='rally'], v=d.b;
    Object.assign(b,{x:-num(v[0],-9,9),y:-num(v[1],-.5,18,12),z:num(v[2],0,5,1),vx:-num(v[3],-60,60),vy:-num(v[4],-90,0,-12),vz:num(v[5],-40,40),ax:-num(v[6],-90,90),g:num(v[7],3,60,11),hop:-num(v[8],-12,12),spin:oneOf(d.s,Object.keys(SPIN)),live:true,trail:[]});
    LINK.err=was[3]?[was[0]-b.x,was[1]-b.y,was[2]-b.z,1]:null;
    a.toss=false; a.swing={kind:oneOf(d.w?.[0],['fore','back','serve']),style:oneOf(d.w?.[1],Object.keys(SPIN)),t:CONTACT,z:num(d.w?.[2],.4,3,1),hit:true};
    a.ready=null; a.dir=heading(a,-num(d.l?.[0],-20,20),-num(d.l?.[1],-20,20),b.x,b.y);
    Object.assign(G,{last:'o',bounces:0,netHit:false,land:{x:-num(d.l?.[0],-20,20),y:-num(d.l?.[1],-20,20)},rally:Math.round(num(d.n,1,999,1)),phase:'rally',isServe:!!d.v,review:null,close:null,hist:[],missWhy:'',weak:false}); G.best=Math.max(G.best,G.rally);
    G.special=ULTS.some(c=>c.fx===d.f)?d.f:false; heardHard(a,d);
    LINK.late=Math.min(.4,LINK.rtt/2+.02); LINK.hold=0;
    if(G.special){ G.slow=.2; G.shake=.35; G.cine={t:0,who:a}; } G.fx.push({k:G.special?'special':'hit',c:racketSkin(a.look,RACKETS[a.racket]).a,...pos()}); punch(a,Math.round(num(d.e,0,2,1)),!!G.special,true);
    makePlan('p'); if(G.plan){ G.plan.at-=LINK.late; G.plan.go-=LINK.late; }
  },
  pt(d){ setScore(d.c); G.review=G.close=null; if(G.phase==='point') G.phase='rally'; endPoint(d.w==='p'?'o':'p',d.w==='p'?(FLIP[d.y]||'아웃'):FLIP[d.y]||(G.isServe&&G.rally===1?'서브 에이스':'상대가 못 받았어요')); },
  fa(d){ G.review=G.close=null; G.second=false; fault(oneOf(d.y,['서비스 박스 밖','네트'])); },
  rev(d){
    const path=(Array.isArray(d.p)?d.p:[]).slice(0,80).map(q=>[-num(q?.[0],-20,20),-num(q?.[1],-20,20),num(q?.[2],0,9)]); if(path.length<4) return;
    G.phase='rally'; review({x:-num(d.x,-20,20),y:-num(d.y,-20,20),m:num(d.m,-1,1),side:!!d.s,out:!!d.o,path,base:Math.min(path.length-2,Math.round(num(d.b,0,80)))},()=>{ G.ball.live=false; });
  }};
const FLIP={'상대 네트':'네트에 걸렸어요','상대 아웃':'아웃','더블 폴트':'더블 폴트'};
// 공 계산에 쓰는 시간: 받을 공은 건너편에서 빨리 따라잡고, 보낸 공은 건너편에서 천천히 간다
function ballTime(dt){
  if(!netOn()||G.phase!=='rally') return dt; if(hubOn()) return hubBall(dt); const b=G.ball;
  if(G.last==='o'&&LINK.late>0&&b.y<0){ const e=Math.min(dt*.5,LINK.late); LINK.late-=e; return dt+e; }
  if(G.last==='p'&&LINK.hold>0&&b.y<0){ const e=Math.min(dt*.4,LINK.hold); LINK.hold-=e; return dt-e; }
  return dt;
}
// 상대가 몸을 튼 방향과 준비 자세. 이미 친 스윙이면 공의 소식으로 정한 방향을 지킨다
function hearPose(a,q){
  const r=q[8]; a.ready=Array.isArray(r)&&!a.swing&&G.last!==a.team?{kind:oneOf(r[0],['fore','back']),style:oneOf(r[1],Object.keys(SPIN)),z:num(r[2],.4,3,1),far:num(r[3],-1,1)}:null;
  if(a.swing?a.swing.live:a.ready||a.toss) a.dir=num(q[7],-1,1);
}
function movePuppet(a,dt){
  const q=a.to; if(!q) return; const age=Math.min(.25,(netNow()-(hubOn()?a.got:LINK.got))/1000+(hubOn()?a.lag:LINK.rtt/2)), k=1-Math.exp(-14*dt), x=clamp(q[0]+q[2]*age,-7.6,7.6), y=a.team==='p'?clamp(q[1]+q[3]*age,1,BACK):clamp(q[1]+q[3]*age,-BACK,-1);
  if(G.phase==='serve'||G.phase==='toss'||G.phase==='rally'){ if(Math.hypot(x-a.x,y-a.y)>4&&G.phase!=='rally') return; a.x=lerp(a.x,x,k); a.y=lerp(a.y,y,k); }
  a.vx=lerp(a.vx,q[2],k); a.vy=lerp(a.vy,q[3],k);
}
