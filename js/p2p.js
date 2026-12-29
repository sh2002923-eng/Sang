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
function askCode(){
  lobbyText('노트북 두 대 연결','한 명은 방을 만들고, 다른 노트북에서 그 번호를 입력하세요.'); $('codeBox').hidden=false; $('codeN').value=''; $('codeMake').focus();
}
async function joinCode(code){
  const turn=LINK.nonce; $('codeBox').hidden=true; lobbyText(code?'방을 찾는 중':'방을 만드는 중','잠시만 기다려 주세요');
  try{
    const room=await openRoom(code); if(LINK.state!=='wait'||turn!==LINK.nonce){ room.close(); return; }
    LINK.room=room; listenRoom(); netTick();
  }catch(e){
    if(LINK.state!=='wait'||turn!==LINK.nonce) return; askCode();
    lobbyText('연결하지 못했어요',e.message==='peer-unavailable'?`${code}번 방이 없어요. 번호를 다시 확인해 주세요.`:e.message==='direct'?'이 와이파이가 직접 연결을 막는 것 같아요. 둘 다 휴대폰 핫스팟으로 해보세요.':'인터넷 연결을 확인하고 다시 해주세요.');
  }
}
$('codeMake').onclick=()=>joinCode();
$('codeForm').onsubmit=e=>{ e.preventDefault(); const v=$('codeN').value.replace(/\D/g,''); if(v.length===4) joinCode(v); else { lobbyText('노트북 두 대 연결','방 번호는 숫자 네 자리예요.'); $('codeN').focus(); } };
