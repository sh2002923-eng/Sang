// 방 번호로 노트북들을 바로 잇는다. 여러 대면 모두 방장과만 이어진다 (로그인이 필요 없는 웹사이트용).
// 처음 서로를 찾을 때만 PeerJS 공개 서버를 거치고, 그 뒤에는 WebRTC로 직접 주고받는다.
// net.js가 쓰는 claude.ai의 room과 같은 모양(peers, presence, onPeers)으로 만든다.
const P2P={prefix:'sang-smash-tennis-', options:{}};
const useCode = () => !window.claude?.use;
let peerLib=null;
const loadPeer = () => peerLib||=new Promise((ok,no)=>{ const s=document.createElement('script'); s.src='js/peerjs.min.js'; s.onload=ok; s.onerror=()=>{ peerLib=null; no(new Error('load')); }; document.head.append(s); });

// code가 없으면 새 방을 만들고, 있으면 그 방에 들어간다. 실패하면 이유를 담아 거절한다
async function openRoom(code){
  await loadPeer();
  const host=!code;
  for(let tries=0;tries<6;tries++){
    const num4=code||String(1000+Math.floor(Math.random()*9000));
    try{ return await tryRoom(num4,host); }catch(e){ if(!(host&&e.message==='unavailable-id')) throw e; }
  }
  throw new Error('unavailable-id');
}
function tryRoom(code,host){
  return new Promise((ok,no)=>{
    const peer=host?new Peer(P2P.prefix+code,P2P.options):new Peer(P2P.options);
    // 늦은 데이터는 버리고 새 데이터만 보내는 통로. 기본 통로는 잃어버린 것을 다시 보내느라 뒤가 밀려서 핑이 튄다
    const FAST={negotiated:true,id:100,ordered:false,maxRetransmits:0};
    let conn=null, mine={}, sent=0, done=false, lost=()=>{}; const links=new Map();   // 이어진 노트북들
    const me={peer:'',sameTab:true,kind:'viewer',presence:mine,updatedAt:0};
    const fail=why=>{ if(done) return; done=true; clearTimeout(timer); peer.destroy(); no(new Error(why)); };
    const timer=setTimeout(()=>fail(conn?'direct':'network'),15000);
    const room={code, host, open:true,
      peers:()=>[me,...[...links.values()].filter(l=>l.on).map(l=>l.p)],
      presence(q){ Object.assign(mine,q); sent++; const text=JSON.stringify({n:sent,p:mine}); for(const [c,l] of links){ if(!c.open) continue; if(l.fast?.readyState==='open'){ if(l.fast.bufferedAmount<6000) l.fast.send(text); } else if(!(c.dataChannel?.bufferedAmount>6000)) c.send({n:sent,p:mine}); } return Promise.resolve(); },
      onPeers(_,err){ lost=err||lost; },
      close(){ lost=()=>{}; setTimeout(()=>peer.destroy(),150); }};
    const ready=()=>{ if(!done){ done=true; clearTimeout(timer); ok(room); } };
    const attach=c=>{
      const l={on:false,seen:0,p:{peer:c.peer,sameTab:false,kind:'viewer',presence:{},updatedAt:Date.now()}}; links.set(c,l); if(host) setTimeout(()=>{ if(!l.on) links.delete(c); },15000);
      const take=d=>{ if(!links.has(c)||typeof d?.n!=='number'||d.n<=l.seen||typeof d.p!=='object'||!d.p) return; l.seen=d.n; l.p={...l.p,presence:d.p,updatedAt:Date.now()}; if(LINK.room===room&&netOn()) netTick(); };
      c.on('data',take);
      c.on('open',()=>{
        l.on=true; try{ l.fast=c.peerConnection.createDataChannel('fast',FAST); l.fast.onmessage=e=>{ try{ take(JSON.parse(e.data)); }catch{} }; }catch{ l.fast=null; }
        if(!host) ready(); const look=()=>{ if(links.has(c)){ route(c,l); setTimeout(look,4000); } }; setTimeout(look,1500);
      });
      const gone=()=>{ if(links.delete(c)&&!host&&done) lost(l.seen?'left':'full'); };
      c.on('close',gone); c.on('error',gone);
    };
    // 직접 이어졌는지, 다른 나라의 중계 서버를 거치는지 알아낸다. 거치면 핑이 높다
    const route=async(c,l)=>{ try{ const s=await c.peerConnection.getStats(); let t; s.forEach(r=>{ if(r.type==='transport'&&r.selectedCandidatePairId) t=s.get(r.selectedCandidatePairId); }); if(t) l.far=[t.localCandidateId,t.remoteCandidateId].some(i=>s.get(i)?.candidateType==='relay'); room.far=[...links.values()].some(l=>l.far); }catch{} };
    const room4=()=>PICK.mode===5?4:2;                            // 온라인 2 대 2만 네 대까지
    peer.on('open',id=>{ me.peer=id; if(host) ready(); else attach(conn=peer.connect(P2P.prefix+code,{serialization:'json',reliable:false})); });
    peer.on('connection',c=>{ if(!host||!room.open||links.size>=room4()-1) c.on('open',()=>c.close()); else attach(c); });
    peer.on('disconnected',()=>{ if(host) setTimeout(()=>{ if(!peer.destroyed&&peer.disconnected) peer.reconnect(); },1500); });
    peer.on('error',e=>fail(e.type||'network'));
    addEventListener('pagehide',()=>peer.destroy(),{once:true});
  });
}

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
    const room=await openRoom(code); if(gone()){ room.close(); return; }
    LINK.guest=!!code; LINK.room=room; listenRoom(); netTick();
  }catch(e){
    if(gone()) return; const bad='연결하지 못했어요', net='인터넷 연결을 확인하고 다시 해주세요.';
    if(!code){ lobbyText(bad,net); codeBox(false); return; }
    askCode(bad,e.message==='peer-unavailable'?`${code}번 방이 없어요. 번호를 다시 확인해 주세요.`:e.message==='direct'?'이 와이파이가 직접 연결을 막는 것 같아요. 둘 다 휴대폰 핫스팟으로 해보세요.':net);
  }
}
// 들어간 방의 모드를 받으면 캐릭터 고르기로 넘어간다
function follow(all){
  const g=all.find(p=>!p.sameTab)?.presence.g; if(!g||![2,4,5].includes(g.m)) return;
  PICK.mode=g.m; if(g.m===2) PICK.far=1; LINK.info=roomInfo(g); pickAgain();
}
const roomInfo=g=>[MODES[g.m].name,COURTS[Math.round(num(g.ct,0,COURTS.length-1))].name,oneOf(g.gm,SETS)+'게임',...g.m===2?['난이도 '+LEVELS[Math.round(num(g.lv,0,LEVELS.length-1,1))].name]:[]].join(', ');
function pickAgain(){
  if(LINK.room.host) LINK.info=roomInfo({m:PICK.mode,ct:PICK.court,gm:PICK.games,lv:G.level});
  LINK.state='pick'; LINK.sent=0; $('lobby').hidden=true; openMenu(0,true); }
$('codeMake').onclick=()=>joinCode();
$('go4').onclick=startHub; $('mix').onclick=shuffleTeams; $('re4').onclick=()=>pickAgain();
$('teams').onclick=e=>{ const {t,s}=e.target.dataset; if(s) swapSpot(+s); else if(t) askTeam(+t); };
$('join').onclick=()=>{ audioOn(); sound('ok'); askCode(); };
$('codeForm').onsubmit=e=>{ e.preventDefault(); const v=$('codeN').value.replace(/\D/g,''); if(v.length===4) joinCode(v); else { lobbyText('방 번호로 들어가기','방 번호는 숫자 네 자리예요.'); $('codeN').focus(); } };
