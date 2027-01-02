// 방 번호로 노트북들을 바로 잇는다. 여러 대면 모두 방장과만 이어진다 (로그인이 필요 없는 웹사이트용).
// 처음 서로를 찾을 때만 우리 서버(api/peerjs)를 거치고, 그 뒤에는 WebRTC로 직접 주고받는다. 우리 서버가 쉬면 PeerJS 공개 서버를 쓴다.
// 통신사나 와이파이가 직접 연결을 막으면 우리 중계(relay.js)로 넘어간다.
// net.js가 쓰는 claude.ai의 room과 같은 모양(peers, presence, onPeers)으로 만든다.
const P2P={prefix:'sang-smash-tennis-', options:{config:{sdpSemantics:'unified-plan',iceServers:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},
  // 직접 이어지지 않을 때 거쳐 가는 PeerJS 공개 중계. UDP를 막는 인터넷을 위해 TCP 길도 같이 찾는다
  {urls:['eu-0','us-0'].flatMap(h=>['','?transport=tcp'].map(t=>`turn:${h}.turn.peerjs.com:3478${t}`)),username:'peerjs',credential:'peerjsp'}]}}};
// 우리 서버가 켜져 있는지 물어본다. 방장과 손님이 같은 답을 받아야 같은 곳에서 만난다
const ourPeer = async () => { if(!relayOk()) return false; try{ return (await (await fetch('/api/peerjs',{cache:'no-store',signal:AbortSignal.timeout?.(5000)})).json()).on===true; }catch{ return false; } };
const peerOptions = own => own?{...P2P.options,host:location.hostname,port:+location.port||(location.protocol==='https:'?443:80),secure:location.protocol==='https:',path:'/api/'}:P2P.options;
const useCode = () => !window.claude?.use;
let peerLib=null;
const loadPeer = () => peerLib||=new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='js/peerjs.min.js'; s.onload=ok; s.onerror=()=>{ peerLib=null; no(new Error('load')); }; document.head.append(s); });

// code가 없으면 새 방을 만들고, 있으면 그 방에 들어간다. 실패하면 이유를 담아 거절한다
// 들어가는 쪽은 잠시 계속 다시 찾는다. 방장이 번호를 보내러 다른 앱에 가 있으면 그동안 방장 쪽이 멈춰 있기 때문이다
async function openRoom(code,gone=()=>false,tell=()=>{}){
  const [own]=await Promise.all([ourPeer(),loadPeer()]); let turn=0;
  const host=!code, from=Date.now(); let until=from+45000;
  while(!host) try{ return await tryRoom(code,false,turn++%3===2?!own&&await ourPeer():own); }catch(e){
    const busy=e.message==='busy', now=Date.now(); if(busy&&now-from<1.2e6) until=now+45000;      // 경기 중이면 끝날 때까지 기다린다
    if(gone()||!busy&&!['peer-unavailable','direct'].includes(e.message)||now>until) throw e; tell(e.message); await new Promise(r=>setTimeout(r,busy?5000:2000)); if(gone()) throw e; }
  for(let tries=0;tries<6;tries++){
    const num4=code||String(1000+Math.floor(Math.random()*9000));
    try{ return await tryRoom(num4,host,own); }catch(e){ if(!(host&&e.message==='unavailable-id')) throw e; }
  }
  throw new Error('unavailable-id');
}
function tryRoom(code,host,own){
  return new Promise((ok,no)=>{
    const peer=host?new Peer(P2P.prefix+code,peerOptions(own)):new Peer(relayTicket(),peerOptions(own));
    // 늦은 데이터는 버리고 새 데이터만 보내는 통로. 기본 통로는 잃어버린 것을 다시 보내느라 뒤가 밀려서 핑이 튄다
    const FAST={negotiated:true,id:100,ordered:false,maxRetransmits:0};
    let conn=null, picked=null, mine={}, sent=0, done=false, lost=()=>{}; const drop=[], links=new Map();   // 이어진 노트북들
    const me={peer:'',sameTab:true,kind:'viewer',presence:mine,updatedAt:0};
    const fail=why=>{ if(done) return; done=true; clearTimeout(timer); document.removeEventListener('visibilitychange',back); peer.destroy(); drop.forEach(r=>r.close()); no(new Error(why)); };
    const timer=setTimeout(()=>fail(conn?'direct':'network'),host?15000:14000);
    const room={code, host, open:true,
      peers:()=>[me,...[...links.values()].filter(l=>l.on).map(l=>l.p)],
      presence(q){ Object.assign(mine,q); sent++; const text=JSON.stringify({n:sent,p:mine}); for(const [c,l] of links){ if(!c.open) continue; if(l.fast?.readyState==='open'){ if(l.fast.bufferedAmount<6000) l.fast.send(text); } else if(!(c.dataChannel?.bufferedAmount>6000)) c.send({n:sent,p:mine}); } return Promise.resolve(); },
      // 정한 사람에게만 보낸다(방장이 쓴다). 관전 중계(slow)는 밀려 있으면 건너뛰어 선수의 소식을 먼저 보낸다
      to(ids,q,slow){ if(!ids.length) return; const m={n:++sent,p:q}, text=JSON.stringify(m), most=slow?2500:6000; for(const [c,l] of links){ if(!c.open||!l.on||!ids.includes(l.p.peer)) continue; if(l.fast?.readyState==='open'){ if(l.fast.bufferedAmount<most) l.fast.send(text); } else if(!(c.dataChannel?.bufferedAmount>most)) c.send(m); } },
      feed(q){ const m={n:++sent,q}; for(const [c,l] of links){ if(!c.open) continue; if(l.fast?.readyState==='open'){ if(l.fast.bufferedAmount<2500) l.fast.send(JSON.stringify(m)); } else if(!(c.dataChannel?.bufferedAmount>2500)) c.send(m); } },
      onPeers(_,err){ lost=err||lost; },
      close(){ lost=()=>{}; document.removeEventListener('visibilitychange',back); stayOn(false); setTimeout(()=>{ peer.destroy(); drop.forEach(r=>r.close()); },150); }};
    // 다른 앱에 갔다 돌아온 방장은 서버 연결이 겉만 살아 있을 수 있어 새로 잇는다. 이미 이어진 친구와의 연결은 그대로다
    let hid=0; const back=()=>{ if(document.hidden){ hid=Date.now(); return; } if(room.open) stayOn(true); if(host&&hid&&Date.now()-hid>4000&&!peer.destroyed&&!peer.disconnected) peer.disconnect(); hid=0; };
    document.addEventListener('visibilitychange',back);
    const wake=host&&(relayWake(),setInterval(()=>{ if(peer.destroyed) clearInterval(wake); else if(room.open&&!document.hidden) relayWake(); },20000));
    const ready=()=>{ if(!done){ done=true; clearTimeout(timer); stayOn(true); ok(room); if(own&&!host) setTimeout(()=>{ if(!peer.destroyed&&!peer.disconnected) peer.disconnect(); },20000); } };   // 손님은 들어간 뒤에 길 찾는 서버가 필요 없어 놓아준다. 경기 연결은 그대로다
    const attach=c=>{
      const l={on:false,seen:0,p:{peer:c.peer,sameTab:false,kind:'viewer',presence:{},updatedAt:Date.now()}}; links.set(c,l); if(host) setTimeout(()=>{ if(!l.on) links.delete(c); },15000);
      const take=d=>{ if(!host&&!done&&c===picked&&d?.no) return fail(d.no==='play'?'busy':'full'); if(links.has(c)&&l.on&&d?.q&&typeof d.q==='object'&&typeof d.n==='number'){ if(d.n>(l.fed||0)){ l.fed=d.n; l.p.feed=d.q; if(LINK.room===room&&netOn()) netTick(); } return; } if(!links.has(c)||typeof d?.n!=='number'||d.n<=l.seen||typeof d.p!=='object'||!d.p) return; l.seen=d.n; l.p={...l.p,presence:d.p,updatedAt:Date.now(),...d.p.g?.mt&&{mt:d.p.g.mt}}; if(!host) ready(); if(LINK.room===room&&netOn()) netTick(); };   // 손님은 방장의 첫 소식을 받아야 들어간 것으로 친다
      c.on('data',take);
      c.on('open',()=>{
        if(host&&seated(c.peer)>=room4()-1){ links.delete(c); refuse(c); return; } if(picked){ links.delete(c); c.close(); return; } if(!host) picked=c;   // 손님은 먼저 열린 길 하나만 쓴다
        for(const [o,q] of links) if(o!==c&&o.peer===c.peer&&(!host||c.relay)){ links.delete(o); o.close(); }
        l.on=true; try{ l.fast=c.relay?null:c.peerConnection.createDataChannel('fast',FAST); if(l.fast) l.fast.onmessage=e=>{ try{ take(JSON.parse(e.data)); }catch{} }; }catch{ l.fast=null; }
        room.mid=[...links].some(([o,q])=>q.on&&o.relay); const look=()=>{ if(links.has(c)){ route(c,l); setTimeout(look,4000); } }; setTimeout(look,1500);
      });
      const gone=()=>{ if(links.delete(c)&&!host&&c===picked) done?lost('left'):fail('full'); };
      c.on('close',gone); c.on('error',gone);
    };
    // 직접 이어졌는지, 다른 나라의 중계 서버를 거치는지 알아낸다. 거치면 핑이 높다
    const route=async(c,l)=>{ try{ const s=await c.peerConnection.getStats(); let t; s.forEach(r=>{ if(r.type==='transport'&&r.selectedCandidatePairId) t=s.get(r.selectedCandidatePairId); }); if(t) l.far=[t.localCandidateId,t.remoteCandidateId].some(i=>s.get(i)?.candidateType==='relay'); room.far=[...links.values()].some(l=>l.far); }catch{} };
    // 못 들어오는 까닭(경기 중, 자리 없음)을 알려 주고 끊는다
    const refuse=c=>{ try{ c.send({no:room.open?'full':'play'}); }catch{} setTimeout(()=>c.close(),900); };
    const seated=not=>[...links.values()].filter(l=>l.on&&l.p.peer!==not).length;  // 들어오다 만 연결은 자리로 치지 않는다
    const room4=()=>PICK.mode===5?4:PICK.mode===4?2+WATCHMAX:2;   // 온라인 1 대 1은 선수 둘과 관전하는 사람까지
    peer.on('open',id=>{ me.peer=id; if(host) ready(); else {
      const t=relayOk()?relayTicket():''; attach(conn=peer.connect(P2P.prefix+code,{serialization:'json',reliable:false,metadata:{relay:t}}));
      if(t) setTimeout(()=>{ if(!done&&!peer.destroyed){ const r=relayLink(t,'g',P2P.prefix+code); attach(r); drop.push(r); } },RELAY.wait);   // 잠깐 기다려도 직접 이어지지 않으면 중계도 같이 두드린다
    } });
    peer.on('connection',c=>{
      if(!host) return; const no=!room.open||seated()>=room4()-1, meet=c=>no?c.on('open',()=>refuse(c)):attach(c), t=c.metadata?.relay; meet(c);
      if(relayOk()&&typeof t==='string'&&/^[a-z0-5]{24}$/.test(t)){ const r=relayLink(t,'h',c.peer); meet(r); drop.push(r); setTimeout(()=>{ if(!r.open) r.close(); },15000); }
    });
    peer.on('disconnected',()=>{ if(host) setTimeout(()=>{ if(!peer.destroyed&&peer.disconnected) peer.reconnect(); },600); });
    peer.on('error',e=>fail(e.type||'network'));
    addEventListener('pagehide',()=>{ peer.destroy(); drop.forEach(r=>r.close()); },{once:true});
  });
}

// 친구를 기다리거나 경기하는 동안 폰 화면이 저절로 꺼지지 않게 한다. 안 되는 기기에서는 아무 일도 없다
let awake=null, wantOn=false;
async function stayOn(on){ wantOn=on; try{ if(!on){ awake?.release(); awake=null; } else if(!awake||awake.released){ const w=await navigator.wakeLock?.request('screen'); if(wantOn) awake=w; else w?.release(); } }catch{} }

// ───────── 방 만들기, 들어가기 화면 ─────────
// 방을 만드는 쪽은 모드부터 코트까지 고른 뒤에 번호를 받고, 들어가는 쪽은 번호부터 넣고 캐릭터와 라켓만 고른다
function codeBox(join){ $('codeBox').hidden=false; $('codeMake').hidden=join; $('codeForm').hidden=!join; (join?$('codeN'):$('codeMake')).focus(); }
function askCode(title='방 번호로 들어가기',text='친구 화면에 나온 번호 네 자리를 입력하세요.'){
  if(LINK.state==='off') LINK.nonce++; LINK.state='join'; $('note').hidden=true; $('lobby').hidden=false; $('codeN').value=''; lobbyText(title,text); codeBox(true);
}
async function joinCode(code){
  const turn=LINK.nonce, st=LINK.state, gone=()=>LINK.state!==st||turn!==LINK.nonce;
  $('codeBox').hidden=$('room4').hidden=true; lobbyText(code?'방을 찾는 중':'방을 만드는 중','잠시만 기다려 주세요'); $('lobX').focus();
  try{
    const room=await openRoom(code,gone,why=>why==='busy'?lobbyText('지금 경기 중이에요',`${code}번 방은 먼저 경기를 시작했어요. 이 화면을 켜 두면, 경기가 끝나고 방장이 대기실로 돌아올 때 저절로 들어가져요.`):lobbyText('계속 찾는 중',why==='direct'?`${code}번 방은 있는데 아직 이어지지 않아요. 방장이 게임 화면을 켜 두면 바로 들어가져요.`:`${code}번 방이 아직 안 보여요. 번호가 맞는지, 방장이 게임 화면을 켜 두었는지 확인해 주세요.`)); if(gone()){ room.close(); return; }
    LINK.guest=!!code; LINK.room=room; listenRoom(); netTick();
  }catch(e){
    if(gone()) return; const bad='연결하지 못했어요', net='인터넷 연결을 확인하고 다시 해주세요.';
    if(!code){ lobbyText(bad,net); codeBox(false); return; }
    askCode(bad,e.message==='full'?`${code}번 방은 자리가 꽉 찼어요.`:e.message==='busy'?`${code}번 방이 아직 경기 중이에요.`:e.message==='peer-unavailable'?`${code}번 방이 없어요. 번호가 맞는지, 방장이 게임 화면을 켜 두었는지 확인해 주세요.`:e.message==='direct'?'방장이 게임 화면을 켜 두었는데도 안 되면 인터넷이 직접 연결을 막는 거예요. 한 명이 와이파이와 데이터를 바꿔서 다시 해보세요.':net);
  }
}
// 들어간 방의 모드를 받으면 캐릭터 고르기로 넘어간다
function follow(all){
  const g=all.find(p=>!p.sameTab)?.presence.g; if(!g||![2,4,5].includes(g.m)) return;
  // 1 대 1 경기 중에 들어왔으면 바로 관전한다
  if(g.m===4&&['play','show','call'].includes(g.st)){ const h=all.find(p=>!p.sameTab); if(h.mt&&h.mt.k===g.k&&Array.isArray(h.mt.ids)){ PICK.mode=4; LINK.info=roomInfo({m:4,ct:h.mt.ct,gm:h.mt.gm}); LINK.hostId=h.peer; startShow(h.mt); } return; }
  PICK.mode=g.m; if(g.m===2) PICK.far=1; LINK.info=roomInfo(g); pickAgain();
}
const roomInfo=g=>[MODES[g.m].name,COURTS[Math.round(num(g.ct,0,COURTS.length-1))].name,oneOf(g.gm,SETS)+'게임',...g.m===2?['난이도 '+LEVELS[Math.round(num(g.lv,0,LEVELS.length-1,1))].name]:[]].join(', ');
function pickAgain(){
  if(LINK.room.host) LINK.info=roomInfo({m:PICK.mode,ct:PICK.court,gm:PICK.games,lv:G.level});
  LINK.state='pick'; LINK.sent=0; $('lobby').hidden=true; openMenu(0,true); }
$('codeMake').onclick=()=>joinCode();
$('go4').onclick=()=>ring()?LINK.room.host?ringStart():ringReady():startHub(); $('mix').onclick=()=>ring()?ringKeep():shuffleTeams(); $('re4').onclick=()=>pickAgain();
$('teams').onclick=e=>{ const {t,s,w}=e.target.dataset; if(w) ringSwap(w); else if(s) swapSpot(+s); else if(t) askTeam(+t); };
$('join').onclick=()=>{ audioOn(); sound('ok'); askCode(); };
$('codeForm').onsubmit=e=>{ e.preventDefault(); const v=$('codeN').value.replace(/\D/g,''); if(v.length===4) joinCode(v); else { lobbyText('방 번호로 들어가기','방 번호는 숫자 네 자리예요.'); $('codeN').focus(); } };
