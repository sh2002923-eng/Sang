// 직접 연결이 막힌 인터넷을 위한 중계 통로. PeerJS의 연결과 같은 모양(on, send, close, open)이라 p2p.js가 똑같이 쓴다.
// 서버는 한 연결을 몇 분만 열어 주므로, 끊기기 전에 새 연결로 갈아탄다. 같은 소식이 두 번 와도 번호(n)로 걸러진다.
// 사람이 몰리면 서버가 여러 대로 나뉜다. 만날 때까지 서로 다른 서버에 하나씩 연결을 늘려 가며 찾는다
const RELAY={path:'/api/relay', wait:2500, roll:200000, late:12000, hunt:700, most:6};
const relayOk=()=>location.protocol==='https:'||RELAY.test;
const relayTicket=()=>[...crypto.getRandomValues(new Uint8Array(24))].map(v=>'abcdefghijklmnopqrstuvwxyz012345'[v&31]).join('');
function relayLink(ticket,side,peer){
  const on={data:[],open:[],close:[],error:[]}, fire=(k,v)=>on[k].slice().forEach(f=>f(v)); let socks=[], timer=0, over=false, seen=performance.now(), made=0;
  const best=()=>socks.findLast(s=>s.met&&s.ws.readyState===1);
  const c={peer, relay:true, open:false, on:(k,f)=>on[k].push(f), dataChannel:{get bufferedAmount(){ return best()?.ws.bufferedAmount||0; }},
    send(d){ best()?.ws.send(JSON.stringify(d)); },
    close(){ if(over) return; if(c.open) try{ best()?.ws.send('{"bye":1}'); }catch{} end(); }};
  const end=()=>{ if(over) return; over=true; c.open=false; clearInterval(timer); for(const s of socks) s.ws.close(); socks=[]; fire('close'); };
  const up=()=>{ if(!c.open){ c.open=true; fire('open'); } };
  const dial=()=>{
    let ws; try{ ws=new WebSocket(`${location.protocol==='https:'?'wss':'ws'}://${location.host}${RELAY.path}?t=${ticket}&s=${side}`); }catch{ return; }
    const s={ws,met:false,at:performance.now()}; made=s.at; socks.push(s); while(socks.length>RELAY.most) socks.shift().ws.close();
    ws.onclose=()=>{ socks=socks.filter(q=>q!==s); };
    ws.onmessage=e=>{
      if(over||typeof e.data!=='string') return; seen=performance.now();
      if(e.data==='+'){ s.met=true; s.at=seen; if(side==='g'){ ws.send('{"go":1}'); up(); } return; } if(e.data==='-'){ s.met=false; return; }
      if(e.data[0]==='#'){ s.name=e.data; if(!c.open) for(const q of socks.filter(q=>q!==s&&q.name===s.name)){ socks=socks.filter(v=>v!==q); q.ws.close(); } return; }   // 같은 서버에 둘일 필요는 없다
      let d; try{ d=JSON.parse(e.data); }catch{ return; } if(d?.bye) return end();
      if(d?.roll){ if(performance.now()-made>3000) dial(); return; }
      if(d?.go) return up();                                     // 방장 쪽은 손님이 이 통로를 쓰겠다고 해야 열린다
      fire('data',d);
    };
  };
  const look=()=>{
    const now=performance.now(), b=best(); if(now-seen>RELAY.late&&c.open&&!b) return end();
    if(!b){ if(now-made>RELAY.hunt+Math.random()*400&&!socks.some(s=>s.ws.readyState===0&&now-s.at<4000)) dial(); } else if(side==='g'&&now-b.at>RELAY.roll&&now-made>10000){ b.ws.send('{"roll":1}'); dial(); }
  };
  dial(); timer=setInterval(look,200); return c;
}
// 방장이 기다리는 동안 서버 한 대를 깨워 둔다. 깨어 있는 서버가 있으면 모두 그리로 모인다
const relayWake=()=>{ if(relayOk()) fetch(RELAY.path,{cache:'no-store'}).catch(()=>{}); };
