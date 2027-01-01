// 두 기기가 직접 이어지지 않을 때만 쓰는 중계. 같은 표(t)를 가진 방장(h)과 손님(g)의 말을 그대로 건네준다. 아무것도 저장하지 않는다.
// 서버가 여러 대로 나뉘면 서로 못 만날 수 있어서, 서버 이름(#)과 만났는지(+)를 알려 준다. 못 만나면 기기 쪽이 다른 서버로도 들어온다 (js/relay.js)
const http=require('http'), {WebSocketServer}=require('ws');
const name='#'+Math.random().toString(36).slice(2,10), rooms=new Map(), server=http.createServer((q,r)=>{ r.writeHead(200,{'content-type':'text/plain','cache-control':'no-store'}); r.end('ok'); });
const wss=new WebSocketServer({noServer:true,maxPayload:16384,perMessageDeflate:false});
server.on('upgrade',(q,sock,head)=>{
  let u, from; try{ u=new URL(q.url,'http://x'); from=q.headers.origin&&new URL(q.headers.origin).host; }catch{ return sock.destroy(); }
  const t=u.searchParams.get('t')||'', s=u.searchParams.get('s'), here=[q.headers.host,q.headers['x-forwarded-host']];
  if(!/^[a-z0-9]{20,40}$/.test(t)||!['h','g'].includes(s)||(from&&!here.includes(from))||rooms.size>500) return sock.destroy();
  wss.handleUpgrade(q,sock,head,ws=>join(ws,t,s));
});
function join(ws,t,s){
  const room=rooms.get(t)||{}, other=s==='h'?'g':'h'; rooms.set(t,room); room[s]?.close(4000); room[s]=ws;
  const say=(w,m)=>{ if(w?.readyState===1) w.send(m); }, lone=setTimeout(()=>{ if(!room[other]) ws.close(4001); },30000);
  let n=0, from=Date.now();
  ws.on('message',(d,bin)=>{ if(bin) return; const now=Date.now(); if(now-from>1000){ from=now; n=0; } if(++n>200) return; const o=room[other]; if(o?.readyState===1&&o.bufferedAmount<30000) o.send(d.toString()); });   // 밀리면 새 소식만 남도록 버린다
  ws.on('error',()=>{}); ws.on('close',()=>{ clearTimeout(lone); if(room[s]!==ws) return; delete room[s]; if(room[other]) say(room[other],'-'); else rooms.delete(t); });
  say(ws,name); if(room[other]){ say(ws,'+'); say(room[other],'+'); }
}
module.exports=server;
