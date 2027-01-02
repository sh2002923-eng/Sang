// 동아리 이벤트 기록 서버. 참가 등록, 둘이 한 팀, 온라인 경기 점수, 순위. 저장소는 Upstash Redis
// 참가 코드와 관리 열쇠는 코드에 적지 않고 환경 변수에 둔다: EVENT_CODE, EVENT_ADMIN, 그리고 기간 EVENT_FROM, EVENT_TO (예: 2027-03-02T00:00:00+09:00)
const C=require('crypto'), E=process.env, URL0=E.KV_REST_API_URL||E.UPSTASH_REDIS_REST_URL, TOK=E.KV_REST_API_TOKEN||E.UPSTASH_REDIS_REST_TOKEN;
const P=(E.EVENT_ID||'ev1')+':', CAP=3, DAY=86400;
class Say extends Error{}                                        // 사용자에게 알려 줄 까닭
const stop=w=>{ throw new Say(w); };
async function db(...cmds){                                      // 여러 명령을 한 번에 보낸다
  const r=await fetch(URL0+'/pipeline',{method:'POST',headers:{authorization:'Bearer '+TOK,'content-type':'application/json'},body:JSON.stringify(cmds),signal:AbortSignal.timeout(6000)});
  if(!r.ok) throw Error('db '+r.status); return (await r.json()).map(x=>{ if(x.error) throw Error(x.error); return x.result; });
}
const run=async(lua,keys,args)=>(await db(['EVAL',lua,keys.length,...keys,...args]))[0];
const obj=l=>{ if(!l) return {}; if(!Array.isArray(l)) return l; const o={}; for(let i=0;i<l.length;i+=2) o[l[i]]=l[i+1]; return o; };
const clean=v=>typeof v==='string'?[...v.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`\\]/gu,'').replace(/\s+/g,' ').trim()].slice(0,8).join('').trim():'';   // 게임의 cleanNick과 같다
const idOf=n=>n.toLowerCase().replace(/\s/g,''), U=n=>P+'u:'+idOf(n), T=c=>P+'t:'+c;
const same=(a,b)=>{ const h=v=>C.createHash('sha256').update(String(v)).digest(); return C.timingSafeEqual(h(a),h(b)); };
const hashPin=(pin,salt)=>new Promise((ok,no)=>C.scrypt(pin,salt,32,{N:4096},(e,k)=>e?no(e):ok(k.toString('hex'))));
let secret='';
const sec=async()=>{ if(E.EVENT_SECRET) return E.EVENT_SECRET; if(!secret) secret=(await db(['SET',P+'secret',C.randomBytes(32).toString('hex'),'NX'],['GET',P+'secret']))[1]; return secret; };
const keyOf=async(id,ver)=>C.createHmac('sha256',await sec()).update(id+'|'+ver).digest('base64url');
const lookOf=v=>{ const s=JSON.stringify(Array.isArray(v)?v.slice(0,24):[]); return s.length<400?s:'[]'; };
const open=(now=Date.now())=>(!E.EVENT_FROM||now>=Date.parse(E.EVENT_FROM))&&(!E.EVENT_TO||now<Date.parse(E.EVENT_TO));
const today=()=>new Date(Date.now()+9*3600e3).toISOString().slice(0,10);
// 너무 많이 틀리면 10분 쉰다. 학교 와이파이처럼 여럿이 한 주소를 쓸 수 있어서, 주소만으로 막을 때는 넉넉하게 둔다
const checkTries=async l=>{ const n=await db(...l.map(([k])=>['GET',P+'x:'+k])); if(n.some((v,i)=>+v>=l[i][1])) stop('wait'); };
const miss=l=>db(...l.flatMap(([k])=>[['INCR',P+'x:'+k],['EXPIRE',P+'x:'+k,600]]));

async function who(d){ const id=idOf(clean(d.name)), u=obj((await db(['HGETALL',P+'u:'+id]))[0]); if(!id||!u.name||typeof d.key!=='string'||!same(d.key,await keyOf(id,u.ver))) stop('login'); return {...u,id}; }
async function teamOut(code){
  if(!code) return null; const t=obj((await db(['HGETALL',T(code)]))[0]); if(!t.name) return null; const ids=[t.a,t.b].filter(Boolean), l=await db(...ids.map(i=>['HMGET',P+'u:'+i,'name','look']));
  return {name:t.name,code,pt:+t.pt||0,games:+t.games||0,wins:+t.wins||0,who:l.map(([name,look])=>({name,look:JSON.parse(look||'[]')}))};
}
const LUA={
  join:`if redis.call('EXISTS',KEYS[1])==1 then return 'taken' end redis.call('HSET',KEYS[1],'name',ARGV[1],'pin',ARGV[2],'salt',ARGV[3],'ver','1','look',ARGV[4],'at',ARGV[5]) redis.call('SADD',KEYS[2],ARGV[6]) return 'ok'`,
  make:`if redis.call('HGET',KEYS[1],'team') then return 'have' end if redis.call('EXISTS',KEYS[2])==1 then return 'again' end if redis.call('SETNX',KEYS[3],ARGV[1])==0 then return 'tname' end
    redis.call('HSET',KEYS[2],'name',ARGV[2],'a',ARGV[3],'pt','0','games','0','wins','0') redis.call('HSET',KEYS[1],'team',ARGV[1]) redis.call('SADD',KEYS[4],ARGV[1]) return 'ok'`,
  enter:`if redis.call('HGET',KEYS[1],'team') then return 'have' end if redis.call('EXISTS',KEYS[2])==0 then return 'team' end if redis.call('HEXISTS',KEYS[2],'b')==1 then return 'full' end redis.call('HSET',KEYS[2],'b',ARGV[1]) redis.call('HSET',KEYS[1],'team',ARGV[2]) return 'ok'`,
  // 양쪽 팀이 보낸 결과가 같을 때 한 번만 점수를 준다. 같은 두 팀은 하루 세 경기까지
  done:`local st=redis.call('HGET',KEYS[1],'st') if st then return st end redis.call('HSETNX',KEYS[1],ARGV[1],ARGV[2]) redis.call('EXPIRE',KEYS[1],${3*DAY}) local a,b=redis.call('HGET',KEYS[1],'0'),redis.call('HGET',KEYS[1],'1') if not a or not b then return 'wait' end return cjson.encode({a,b})`,
  give:`if redis.call('HSETNX',KEYS[1],'st',ARGV[1])==0 then return redis.call('HGET',KEYS[1],'st') end if ARGV[1]~='ok' then return ARGV[1] end
    if redis.call('INCR',KEYS[4])>${CAP} then redis.call('HSET',KEYS[1],'st','cap') return 'cap' end redis.call('EXPIRE',KEYS[4],${2*DAY})
    for i=1,2 do local w=tonumber(ARGV[i+1]) redis.call('HINCRBY',KEYS[i+1],'pt',1+w) redis.call('HINCRBY',KEYS[i+1],'games',1) redis.call('HINCRBY',KEYS[i+1],'wins',w) end redis.call('LPUSH',KEYS[5],ARGV[4]) redis.call('LTRIM',KEYS[5],0,4999) return 'ok'`,
  rank:`local o={} for _,c in ipairs(redis.call('SMEMBERS',KEYS[1])) do local t=redis.call('HMGET',ARGV[1]..c,'name','pt','games','wins','b') if t[1] and t[5] then o[#o+1]={t[1],tonumber(t[2]),tonumber(t[3]),tonumber(t[4])} end end return #o==0 and '[]' or cjson.encode(o)`};
const ACT={
  async join(d,ip){
    const name=clean(d.name), pin=String(d.pin||''), x=[['c:'+ip,60]]; if([...name].length<2||!/^\d{4}$/.test(pin)) stop('bad');
    await checkTries(x); if(!same(idOf(String(d.code||'')),idOf(E.EVENT_CODE))){ await miss(x); stop('code'); }
    const salt=C.randomBytes(12).toString('hex'), id=idOf(name), r=await run(LUA.join,[U(name),P+'users'],[name,await hashPin(pin,salt),salt,lookOf(d.look),Date.now(),id]); if(r!=='ok') stop(r); return {name,key:await keyOf(id,'1'),team:null};
  },
  async login(d,ip){
    const name=clean(d.name), id=idOf(name), x=[['p:'+id+':'+ip,5],['p:'+id,40]]; if(!id) stop('pin'); await checkTries(x);
    const u=obj((await db(['HGETALL',P+'u:'+id]))[0]); if(!u.name||!same(await hashPin(String(d.pin||''),u.salt),u.pin)){ await miss(x); stop('pin'); }
    return {name:u.name,key:await keyOf(id,u.ver),team:await teamOut(u.team)};
  },
  async look(d){ const u=await who(d); if(Array.isArray(d.look)) await db(['HSET',P+'u:'+u.id,'look',lookOf(d.look)]); return {team:await teamOut(u.team)}; },
  async make(d){
    const u=await who(d), n=clean(d.team); if([...n].length<2) stop('bad');
    for(let i=0;i<12;i++){ const c=String(1000+C.randomInt(9000)), r=await run(LUA.make,[P+'u:'+u.id,T(c),P+'n:'+idOf(n),P+'teams'],[c,n,u.id]); if(r==='ok') return {team:await teamOut(c)}; if(r!=='again') stop(r); } stop('net');
  },
  async enter(d){
    const u=await who(d), c=String(d.num||''), x=[['t:'+u.id,15]]; if(!/^\d{4}$/.test(c)) stop('team'); await checkTries(x); const r=await run(LUA.enter,[P+'u:'+u.id,T(c)],[u.id,c]); if(r==='team') await miss(x); if(r!=='ok') stop(r); return {team:await teamOut(c)};
  },
  // 경기가 끝나면 모두가 결과를 보낸다. m: 경기 열쇠, side: 내가 선 쪽(0, 1), n: 양쪽 이름, s: 게임 수
  async done(d){
    const u=await who(d), side=d.side===1?1:0, n=d.n, s=d.s; if(!open()) return {st:'closed'};
    if(typeof d.m!=='string'||!d.m||d.m.length>120||!Array.isArray(n)||n.length!==2||!n.every(l=>Array.isArray(l)&&l.length===n[0].length&&[1,2].includes(l.length))||!Array.isArray(s)||s.length!==2||!s.every(v=>Number.isInteger(v)&&v>=0&&v<8)||Math.max(...s)<3||s[0]===s[1]) return {st:'bad'};
    const N=n.map(l=>l.map(v=>idOf(clean(v))).sort()), t=u.team&&obj((await db(['HGETALL',T(u.team)]))[0]); if(!t?.b) return {st:'team'};
    if(!N[side].includes(u.id)||new Set(N.flat()).size!==N.flat().length||!N[side].every(i=>i===t.a||i===t.b)) return {st:'mate'};
    const mk=P+'m:'+C.createHash('sha256').update(d.m).digest('hex').slice(0,32); let r=await run(LUA.done,[mk],[side,JSON.stringify({t:u.team,N,s})]);
    if(r[0]==='{'||r[0]==='['){
      const [a,b]=JSON.parse(r).map(JSON.parse), fit=a.t!==b.t&&JSON.stringify([a.N,a.s])===JSON.stringify([b.N,b.s]), w=a.s[0]>a.s[1]?0:1, log=JSON.stringify({at:Date.now(),t:[a.t,b.t],n:a.N,s:a.s});
      r=await run(LUA.give,[mk,T(a.t),T(b.t),P+'d:'+today()+':'+[a.t,b.t].sort().join('-'),P+'log'],[fit?'ok':'differ',w?0:1,w?1:0,log]);
    }
    return {st:r,...r==='ok'&&{team:await teamOut(u.team)}};
  },
  // 운영진용: 명단, 경기 기록, 비밀번호 초기화, 점수 고치기
  async admin(d,ip){
    const x=[['a:'+ip,8]]; if(!E.EVENT_ADMIN||E.EVENT_ADMIN.length<8) stop('admin'); await checkTries(x); if(!same(d.admin||'',E.EVENT_ADMIN)){ await miss(x); stop('admin'); }
    if(d.do==='reset'){ const id=idOf(clean(d.who)), pin=String(C.randomInt(10000)).padStart(4,'0'), salt=C.randomBytes(12).toString('hex'); if(!(await db(['EXISTS',P+'u:'+id]))[0]) stop('who'); await db(['HSET',P+'u:'+id,'pin',await hashPin(pin,salt),'salt',salt],['HINCRBY',P+'u:'+id,'ver',1],['DEL',P+'x:p:'+id]); return {pin}; }
    if(d.do==='fix'){ const c=String(d.num||''), v=Math.round(+d.add); if(!/^\d{4}$/.test(c)||!Number.isFinite(v)||Math.abs(v)>1000||!(await db(['EXISTS',T(c)]))[0]) stop('team'); await db(['HINCRBY',T(c),'pt',v],['LPUSH',P+'log',JSON.stringify({at:Date.now(),fix:c,add:v})]); return {ok:1}; }
    const [us,ts,log]=await db(['SMEMBERS',P+'users'],['SMEMBERS',P+'teams'],['LRANGE',P+'log',0,499]), all=us.length+ts.length?await db(...us.map(i=>['HMGET',P+'u:'+i,'name','team','at']),...ts.map(c=>['HMGET',T(c),'name','a','b','pt','games','wins'])):[];
    return {users:all.slice(0,us.length),teams:all.slice(us.length).map((t,i)=>[ts[i],...t]),log:log.map(JSON.parse)};
  }};
let board={at:0,v:null,job:null};                                // 순위는 10초 동안 같은 것을 나눠 준다
const rank=()=>Date.now()-board.at<10000?board.v:board.job||=run(LUA.rank,[P+'teams'],[P+'t:']).then(v=>{ board={at:Date.now(),v:JSON.parse(v).sort((a,b)=>b[1]-a[1]||b[3]-a[3]||a[2]-b[2]),job:null}; return board.v; },e=>{ board.job=null; throw e; });
module.exports=async(q,r)=>{
  const send=(c,o,cache='no-store')=>{ r.statusCode=c; r.setHeader('content-type','application/json; charset=utf-8'); r.setHeader('cache-control',cache); r.end(JSON.stringify(o)); };
  try{
    if(!URL0||!TOK||!E.EVENT_CODE) return send(200,{on:false});
    if(q.method==='GET') return send(200,{on:true,title:E.EVENT_TITLE||'라품 이벤트',from:E.EVENT_FROM||'',to:E.EVENT_TO||'',open:open(),rank:await rank()},'public, s-maxage=10, stale-while-revalidate=30');
    if(q.method!=='POST') return send(405,{error:'net'});
    let d=q.body; if(d===undefined){ let s=''; for await(const c of q){ s+=c; if(s.length>8000) return send(413,{error:'bad'}); } d=s; } if(typeof d==='string') try{ d=JSON.parse(d); }catch{ d=null; } if(!d||typeof d!=='object'||!Object.hasOwn(ACT,d.act)) return send(400,{error:'bad'});
    send(200,await ACT[d.act](d,String(q.headers['x-real-ip']||q.headers['x-forwarded-for']||q.socket?.remoteAddress||'').split(',')[0].trim()));
  }catch(e){ if(e instanceof Say) return send(200,{error:e.message}); console.error('event',e.message); send(500,{error:'net'}); }
};
