// 방 번호로 두 노트북을 바로 잇는다 (로그인이 필요 없는 웹사이트용).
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
    let conn=null, mine={}, theirs=null, seen=0, sent=0, done=false, lost=()=>{};
    const me={peer:'',sameTab:true,kind:'viewer',presence:mine,updatedAt:0};
    const fail=why=>{ if(done) return; done=true; clearTimeout(timer); peer.destroy(); no(new Error(why)); };
    const timer=setTimeout(()=>fail(conn?'direct':'network'),15000);
    const room={code, host,
      peers:()=>theirs?[me,theirs]:[me],
      presence(p){ Object.assign(mine,p); if(conn?.open&&!(conn.dataChannel?.bufferedAmount>30000)) conn.send({n:++sent,p:mine}); return Promise.resolve(); },
      onPeers(_,err){ lost=err||lost; },
      close(){ lost=()=>{}; setTimeout(()=>peer.destroy(),150); }};
    const ready=()=>{ if(!done){ done=true; clearTimeout(timer); ok(room); } };
    const attach=c=>{
      conn=c;
      c.on('open',()=>{ theirs={peer:c.peer,sameTab:false,kind:'viewer',presence:{},updatedAt:Date.now()}; seen=0; if(!host) ready(); });
      c.on('data',d=>{ if(c!==conn||!theirs||typeof d?.n!=='number'||d.n<=seen||typeof d.p!=='object'||!d.p) return; seen=d.n; theirs={...theirs,presence:d.p,updatedAt:Date.now()}; });
      const gone=()=>{ if(c!==conn) return; conn=theirs=null; if(!host&&done) lost(seen?'left':'full'); };
      c.on('close',gone); c.on('error',gone);
    };
    peer.on('open',id=>{ me.peer=id; if(host) ready(); else attach(peer.connect(P2P.prefix+code,{serialization:'json',reliable:false})); });
    peer.on('connection',c=>{ if(!host||conn) c.on('open',()=>c.close()); else attach(c); });   // 방에는 한 팀만 더 들어올 수 있다
    peer.on('disconnected',()=>{ if(host&&!conn&&!peer.destroyed) peer.reconnect(); });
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
  $('codeBox').hidden=true; lobbyText(code?'방을 찾는 중':'방을 만드는 중','잠시만 기다려 주세요'); $('lobX').focus();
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
  PICK.mode=g.m; if(g.m===2) PICK.far=1; LINK.info=[MODES[g.m].name,COURTS[Math.round(num(g.ct,0,COURTS.length-1))].name,...g.m===2?['난이도 '+LEVELS[Math.round(num(g.lv,0,LEVELS.length-1,1))].name]:[]].join(', ');
  pickAgain();
}
function pickAgain(){ LINK.state='pick'; LINK.sent=0; $('lobby').hidden=true; openMenu(0,true); }
$('codeMake').onclick=()=>joinCode();
$('join').onclick=()=>{ audioOn(); sound('ok'); askCode(); };
$('codeForm').onsubmit=e=>{ e.preventDefault(); const v=$('codeN').value.replace(/\D/g,''); if(v.length===4) joinCode(v); else { lobbyText('방 번호로 들어가기','방 번호는 숫자 네 자리예요.'); $('codeN').focus(); } };
