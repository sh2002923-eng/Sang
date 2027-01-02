// 방 번호로 서로를 찾아 주는 우리 서버. PeerJS 공개 서버와 같은 말을 써서 게임 쪽은 주소만 바꾸면 된다
// 사람이 몰려 서버가 여러 대로 나뉘어도, 같은 소식 통로(Redis 구독)를 듣고 있다가 자기한테 붙은 사람에게 전해 준다
// 경기 내용은 지나가지 않는다. 처음 이어질 때 주고받는 몇 마디뿐이다
const http=require('http'), {randomUUID}=require('crypto'), {WebSocketServer}=require('ws'), E=process.env, URL0=E.KV_REST_API_URL||E.UPSTASH_REDIS_REST_URL, TOK=E.KV_REST_API_TOKEN||E.UPSTASH_REDIS_REST_TOKEN;
const P='sig:', CH=P+'all', HOST=/^sang-smash-tennis-\d{4}$/, GUEST=/^[a-z0-9]{16,40}$/, AUTH={authorization:'Bearer '+TOK}, here=new Map();
async function db(...cmds){ const r=await fetch(URL0+'/pipeline',{method:'POST',headers:{...AUTH,'content-type':'application/json'},body:JSON.stringify(cmds),signal:AbortSignal.timeout(5000)}); if(!r.ok) throw Error('db '+r.status); return (await r.json()).map(x=>{ if(x.error) throw Error(x.error); return x.result; }); }
// 부름(OFFER)은 통로와 대기줄 두 길로 올 수 있어서, 번호(n)를 보고 한 번만 전한다
const say=(id,m)=>{ const c=here.get(id); if(c?.ws.readyState!==1) return false; if(m.n){ if(c.seen.has(m.n)) return true; c.seen.add(m.n); } c.ws.send(JSON.stringify(m)); return true; };

// ───────── 서버끼리 듣는 통로 ─────────
let ear=null;
function listen(){
  if(ear) return ear.ready; const me=ear={stop:new AbortController()}; me.ready=new Promise((ok,no)=>{ (async()=>{
    try{
      const late=setTimeout(()=>me.stop.abort(),6000), r=await fetch(`${URL0}/subscribe/${CH}`,{method:'POST',headers:{...AUTH,accept:'text/event-stream'},signal:me.stop.signal}); if(!r.ok) throw Error('sub '+r.status);
      const dec=new TextDecoder(); let buf='';
      for await(const part of r.body){
        buf+=dec.decode(part,{stream:true}); let i; while((i=buf.indexOf('\n'))>=0){
          const l=buf.slice(0,i).trim(); buf=buf.slice(i+1); if(!l.startsWith('data:')) continue; const d=l.slice(5).trim();
          if(d.startsWith('subscribe,')){ clearTimeout(late); me.heard=Date.now(); ok(); } else if(d.startsWith('message,'+CH+',')){ let m; try{ m=JSON.parse(d.slice(9+CH.length)); if(typeof m==='string') m=JSON.parse(m); }catch{ continue; } me.heard=Date.now(); if(m.dst) say(m.dst,m); }
        }
      }
      throw Error('sub end');
    }catch(e){ no(e); clearInterval(me.pulse); if(ear===me) ear=null; if(wss.clients.size) setTimeout(()=>listen().catch(()=>{}),800+Math.random()*700); }
  })(); });
  // 통로가 조용히 죽는 일이 있어서, 가끔 스스로 말을 걸어 들리는지 본다. 안 들리면 끊고 새로 듣는다
  me.pulse=setInterval(async()=>{ const t=Date.now(); try{ await db(['PUBLISH',CH,'{}']); }catch{} setTimeout(()=>{ if(!(me.heard>=t)) me.stop.abort(); },4000); },40000); me.pulse.unref?.();
  me.ready.catch(()=>{}); return me.ready;
}
const rest=()=>{ if(!wss.clients.size&&ear){ const e=ear; ear=null; e.stop.abort(); } };   // 아무도 없으면 통로를 닫는다

// 게임이 먼저 물어본다. 저장소가 없거나 아프면 꺼졌다고 답하고, 그러면 게임은 공개 서버를 쓴다
let well={at:0,on:false,job:null};
const health=()=>!URL0||!TOK?false:Date.now()-well.at<15000?well.on:well.job||=db(['PING']).then(()=>true,()=>false).then(on=>{ well={at:Date.now(),on,job:null}; return on; });
const server=http.createServer(async(q,r)=>{ const on=await health(); r.writeHead(200,{'content-type':'application/json','cache-control':'no-store'}); r.end(JSON.stringify({on})); });
const wss=new WebSocketServer({noServer:true,maxPayload:32768,perMessageDeflate:false});
server.on('upgrade',(q,sock,head)=>{
  let u, from; try{ u=new URL(q.url,'http://x'); from=q.headers.origin&&new URL(q.headers.origin).host; }catch{ return sock.destroy(); }
  const id=u.searchParams.get('id')||'', token=u.searchParams.get('token')||'', ours=[q.headers.host,q.headers['x-forwarded-host']];
  if(!URL0||!TOK||!(HOST.test(id)||GUEST.test(id))||!/^\w{1,40}$/.test(token)||(from&&!ours.includes(from))||here.size>2000) return sock.destroy();
  wss.handleUpgrade(q,sock,head,ws=>join(ws,id,token));
});
// 방 번호는 먼저 잡은 방장의 것. 같은 방장이 다시 이어지면 그대로 쓴다
const CLAIM=`local t=redis.call('GET',KEYS[1]) if t and t~=ARGV[1] then return 0 end redis.call('SET',KEYS[1],ARGV[1],'EX',600) return 1`, FREE=`if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('EXPIRE',KEYS[1],20) end return 0`;
async function join(ws,id,token){
  const host=HOST.test(id), me={ws,token,seen:new Set()}, k=P+'h:'+id, early=[]; let on=false, n=0, from=Date.now(), beat=null;
  const out=m=>{ if(ws.readyState===1) ws.send(JSON.stringify(m)); };
  const hear=async m=>{
    const {type,dst,payload}=m||{}; if(!['OFFER','ANSWER','CANDIDATE','LEAVE'].includes(type)||typeof dst!=='string'||!(HOST.test(dst)||GUEST.test(dst))) return;
    const o={type,src:id,dst,payload}; if(say(dst,o)) return; if(type==='LEAVE') return;
    if(type==='OFFER') o.n=randomUUID(); const text=JSON.stringify(o), q=P+'q:'+dst;
    try{
      if(type==='OFFER'&&HOST.test(dst)){ if(!(await db(['EXISTS',P+'h:'+dst]))[0]) return out({type:'EXPIRE',src:dst,dst:id,payload:{}}); await db(['PUBLISH',CH,text],['RPUSH',q,text],['LTRIM',q,-8,-1],['EXPIRE',q,8]); }   // 방장이 잠깐 끊긴 사이에 온 부름은 돌아왔을 때 전한다
      else await db(['PUBLISH',CH,text]);
    }catch(e){ console.error('peer',e.message); if(type==='OFFER') out({type:'EXPIRE',src:dst,dst:id,payload:{}}); }
  };
  ws.on('message',d=>{ const now=Date.now(); if(now-from>1000){ from=now; n=0; } if(++n>60) return; let m; try{ m=JSON.parse(d); }catch{ return; } if(m?.type==='HEARTBEAT') return; on?hear(m):early.length<60&&early.push(m); });
  ws.on('error',()=>{}); ws.on('close',()=>{ clearInterval(beat); if(here.get(id)===me){ here.delete(id); if(host&&on) db(['EVAL',FREE,1,k,token]).catch(()=>{}); } setTimeout(rest,3000); });
  try{
    await listen(); if(host&&!(await db(['EVAL',CLAIM,1,k,token]))[0]){ out({type:'ID-TAKEN',payload:{msg:'ID is taken'}}); return ws.close(); } if(ws.readyState!==1) return;
    const old=here.get(id); if(old&&old.token!==token){ out({type:'ID-TAKEN',payload:{msg:'ID is taken'}}); return ws.close(); } here.set(id,me); old?.ws.close(); on=true; out({type:'OPEN'});
    if(host){ beat=setInterval(()=>db(['EVAL',CLAIM,1,k,token]).catch(()=>{}),200000); const q=P+'q:'+id, l=(await db(['LRANGE',q,0,-1],['DEL',q]))[0]||[]; for(const t of l) say(id,JSON.parse(t)); }
    for(const m of early) hear(m);
  }catch(e){ console.error('peer',e.message); well.at=0; ws.close(); }
}
module.exports=server;
