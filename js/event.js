// 동아리 이벤트 참가 등록. 둘이 한 팀이고, 이름과 비밀번호 네 자리로 어느 기기에서든 이어진다
// 기록 서버(api/event)가 켜져 있다고 알려 줄 때만 홈 화면에 버튼이 보인다
const EVENT={on:false, title:'라품 이벤트', from:'', to:'', open:true, rank:[], call:async(act,data)=>{ const r=await fetch('/api/event',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({act,...data})}); return r.json(); }};
// me: 등록한 이름과 열쇠, team: 우리 팀. 비밀번호는 기기에 남기지 않고 서버가 준 열쇠만 남긴다
let evMe=null, evTeam=null, evAt='start', evBusy=false, evSaid='';
const EVERR={code:'참가 코드가 달라요. 톡방 공지를 확인해 주세요',taken:'이미 있는 이름이에요. 등록한 적이 있으면 「이미 등록했어요」를 눌러 주세요',pin:'이름이나 비밀번호가 달라요',wait:'여러 번 틀렸어요. 10분 뒤에 다시 해 주세요',team:'그런 팀 번호가 없어요',full:'이미 두 명이 모인 팀이에요',tname:'이미 있는 팀 이름이에요',login:'다시 들어와 주세요. 비밀번호가 바뀌었거나 등록이 안 된 이름이에요',have:'이미 팀이 있어요',bad:'적은 내용을 다시 확인해 주세요',net:'서버와 이어지지 않아요. 잠시 뒤에 다시 해 주세요'};
const cleanTeam=t=>t&&typeof t==='object'&&cleanNick(t.name)?{name:cleanNick(t.name),code:/^\d{4}$/.test(t.code)?t.code:'',pt:Math.round(num(t.pt,0,1e6)),games:Math.round(num(t.games,0,1e6)),wins:Math.round(num(t.wins,0,1e6)),who:(Array.isArray(t.who)?t.who:[]).slice(0,2).map(w=>({name:cleanNick(w?.name)||'선수',look:cleanLook(w?.look)}))}:null;
try{ const s=JSON.parse(localStorage.getItem('tennis-event')||'null'); if(s&&cleanNick(s.name)&&typeof s.key==='string') evMe={name:cleanNick(s.name),key:s.key.slice(0,80)}; }catch{}
const evSave=()=>{ try{ evMe?localStorage.setItem('tennis-event',JSON.stringify(evMe)):localStorage.removeItem('tennis-event'); }catch{} };
// 이벤트가 열려 있는지와 순위를 받는다
async function evNews(){ try{ const d=await (await fetch('/api/event')).json(); Object.assign(EVENT,{on:d.on===true,title:cleanNick2(d.title)||EVENT.title,from:String(d.from||''),to:String(d.to||''),open:d.open!==false,rank:(Array.isArray(d.rank)?d.rank:[]).slice(0,200).map(t=>[cleanNick(t?.[0]),...[1,2,3].map(i=>Math.round(num(t?.[i],-1e5,1e6)))]).filter(t=>t[0])}); evHome(); if(!$('evP').hidden&&evAt==='rank') evShow('rank'); }catch{} }
const cleanNick2=v=>typeof v==='string'?[...v.replace(/[<>&"'`\\]/g,'')].slice(0,20).join('').trim():'';
const evDay=s=>{ const d=new Date(s); return isNaN(d)?'':`${d.getMonth()+1}월 ${d.getDate()}일 ${d.getHours()}시`; };
const evWhen=()=>EVENT.to?`${EVENT.from?evDay(EVENT.from)+'부터 ':''}${evDay(EVENT.to)}까지`:'';
const evRank=n=>{ const mine=evTeam?.name; let last=null, at=0; const L=EVENT.rank.map((t,i)=>{ if(!last||last[1]!==t[1]||last[3]!==t[3]) at=i+1; last=t; return Object.assign([at,t[0],t[1],t[2],t[3]],{on:t[0]===mine}); }), top=L.slice(0,n), me=L.find(r=>r.on); if(me&&!top.includes(me)) top.push(me); return top.length?table(['','팀','점수','경기','승리'],top):'<p>아직 경기를 마친 팀이 없어요. 첫 팀이 되어 보세요.</p>'; };
const evHome=()=>{ const b=$('evB'); b.hidden=!EVENT.on; $('homeN').hidden=EVENT.on; b.textContent=!evMe?`${EVENT.title} 참가하기`:!evTeam?'이벤트 팀 만들기':evTeam.who.length<2?`${evTeam.name} 팀, 짝을 기다려요`:`${evTeam.name} 팀 ${evTeam.pt}점`; };

const evField=(id,label,attr,hint='')=>`<label for="${id}">${label}<input id="${id}" autocomplete="off" spellcheck="false" ${attr}>${hint?`<small>${hint}</small>`:''}</label>`;
const evName=v=>evField('evName','이름',`maxlength="${NICK_MAX}" value="${v}"`,'누군지 알 수 있게 실명이나 동아리에서 쓰는 이름으로 적어 주세요');
const EVPAGE={
  start:()=>[EVENT.title,'둘이 한 팀으로 온라인 경기를 하고 점수를 모아요. 그냥 즐길 때는 등록하지 않아도 돼요.'+(evWhen()?' 기간은 '+evWhen()+'예요.':''),
    `<ol class="evHow"><li>이름과 비밀번호 네 자리 정하기</li><li>짝과 팀 만들기</li><li>온라인에서 다른 팀과 경기하기</li></ol><button class="go" data-go="new">참가 등록</button><div class="evTwo"><button data-go="old">이미 등록했어요</button><button data-go="rank">팀 순위</button></div>`],
  new:()=>['참가 등록','',`<form data-act="join">${evField('evCode','동아리 참가 코드','maxlength="12" placeholder="톡방 공지에 있어요"')}${evName(/^선수\d{3}$/.test(NICK[0])?'':NICK[0])}${evField('evPin','비밀번호 네 자리','inputmode="numeric" maxlength="4"','다른 기기에서 이어 할 때 써요. 은행이나 폰에서 쓰는 번호는 쓰지 마세요')}<button class="go">등록하기</button></form>`,'start'],
  old:()=>['다시 들어오기','등록할 때 정한 이름과 비밀번호를 적어 주세요.',`<form data-act="login">${evField('evName','이름',`maxlength="${NICK_MAX}"`)}${evField('evPin','비밀번호 네 자리','class="pin" inputmode="numeric" maxlength="4"','잊었으면 운영진에게 초기화해 달라고 하세요')}<button class="go">들어가기</button></form>`,'start'],
  team:()=>[`${evMe.name} 선수, 반가워요`,'이제 짝과 한 팀이 되면 끝이에요. 둘 중 한 명만 팀을 만들면 돼요.',
    `<form data-act="make">${evField('evTeam','팀 만들기','maxlength="8" placeholder="팀 이름"')}<button class="go">만들기</button></form><form data-act="enter">${evField('evNum','짝 팀에 들어가기','inputmode="numeric" maxlength="4" placeholder="팀 번호"')}<button class="go blue">들어가기</button></form>`],
  mine:()=>{ const t=evTeam, full=t.who.length>1, man=w=>`<figure><img alt="" src="${facePic(w.look,'face',200)}"><figcaption>${w.name}</figcaption></figure>`;
    return [`${t.name} 팀`,full?'팀이 완성됐어요. 온라인에서 다른 팀과 경기하면 점수가 쌓여요.':'짝에게 이 번호를 알려 주세요. 짝이 번호를 넣으면 팀이 완성돼요.',
      `<div class="evTeam">${t.who.map(man).join('')}${full?'':`<figure class="none"><b>?</b><figcaption>짝을 기다려요</figcaption></figure>`}</div>${full?`<dl class="evPt"><div><dt>점수</dt><dd>${t.pt}</dd></div><div><dt>경기</dt><dd>${t.games}</dd></div><div><dt>승리</dt><dd>${t.wins}</dd></div></dl>`:`<p class="evNum"><small>팀 번호</small>${t.code}</p>`}<div class="evTwo"><button data-go="rank">팀 순위</button><button data-go="out">다른 사람으로 들어가기</button></div>`]; },
  rank:()=>['팀 순위','한 경기 마치면 1점, 이기면 1점을 더 받아요. 같은 팀과는 하루 3경기까지 세요.',`<div class="evRank">${evRank(50)}</div>`,evMe?evTeam?'mine':'team':'start']};
function evShow(at=evAt,say=''){
  evAt=at; evSaid=say; const [h,p,body,back]=EVPAGE[at](); $('evT').textContent=h; $('evS').textContent=p; $('evS').hidden=!p; $('evL').innerHTML=body; $('evE').textContent=say; $('evE').hidden=!say; $('evOk').textContent=back?'뒤로':'닫기'; $('evOk').dataset.to=back||''; evHome();
}
function openEvent(){ $('evP').hidden=false; $('evP').scrollTop=0; evShow(!evMe?'start':evTeam?'mine':'team'); if(evMe) evLook(); evNews(); }
const closeEvent=()=>{ $('evP').hidden=true; document.activeElement.blur(); };
const evFail=e=>{ evSaid=EVERR[e]||EVERR.net; $('evE').textContent=evSaid; $('evE').hidden=false; sound('back'); };
async function evAsk(act,data){
  if(evBusy) return null; evBusy=true; $('evL').classList.add('busy');
  try{ const r=await EVENT.call(act,{...evMe&&{name:evMe.name,key:evMe.key},...data}); if(!r||r.error){ if(r?.error==='login'&&evMe){ evMe=evTeam=null; evSave(); evShow('start'); } evFail(r?.error); return null; } return r; }catch{ evFail('net'); return null; }finally{ evBusy=false; $('evL').classList.remove('busy'); }
}
// 팀 소식을 새로 받는다
async function evLook(){ const r=await evAsk('look',{}); if(!r) return; evTeam=cleanTeam(r.team); if(!$('evP').hidden&&['team','mine'].includes(evAt)&&!$('evL').querySelector('input:focus')) evShow(evTeam?'mine':'team'); evHome(); }
async function evSend(act){
  const v=id=>$(id)?.value.trim()||'', bad=(id,say)=>{ $('evE').textContent=say; $('evE').hidden=false; sound('back'); $(id).focus(); return true; }, d={};
  if($('evCode')&&act==='join'){ d.code=v('evCode'); if(!d.code&&bad('evCode','참가 코드를 적어 주세요')) return; }
  if(act==='join'||act==='login'){ d.name=cleanNick(v('evName')); d.pin=v('evPin'); if([...d.name].length<2&&bad('evName','이름을 두 글자 이상 적어 주세요')) return; if(!/^\d{4}$/.test(d.pin)&&bad('evPin','비밀번호는 숫자 네 자리예요')) return; }
  if(act==='make'){ d.team=cleanNick(v('evTeam')); if([...d.team].length<2&&bad('evTeam','팀 이름을 두 글자 이상 적어 주세요')) return; }
  if(act==='enter'){ d.num=v('evNum'); if(!/^\d{4}$/.test(d.num)&&bad('evNum','팀 번호는 숫자 네 자리예요')) return; }
  d.look=PICK.look; const r=await evAsk(act,d); if(!r) return; sound('ok'); document.activeElement.blur();
  if(r.key){ evMe={name:cleanNick(r.name)||d.name,key:String(r.key)}; evSave(); NICK[0]=evMe.name; if(NICK[1]===NICK[0]) NICK[1]=newNick(); saveNicks(); $('nick1').value=NICK[0]; $('nick2').value=NICK[1]; }   // 게임 안 이름도 등록한 이름으로 맞춘다
  evTeam=cleanTeam(r.team); evShow(evTeam?'mine':'team'); $('evP').scrollTop=0;
}
$('evB').onclick=()=>{ audioOn(); sound('ok'); openEvent(); };
$('evOk').onclick=()=>{ sound('ok'); const to=$('evOk').dataset.to; to?evShow(to):closeEvent(); };
$('evL').onclick=e=>{ const b=e.target.closest('[data-go]'); if(!b) return; sound('ok'); if(b.dataset.go==='out'){ evMe=evTeam=null; evSave(); evShow('start'); } else evShow(b.dataset.go); $('evP').scrollTop=0; if(b.dataset.go==='rank') evNews(); };
$('evL').onsubmit=e=>{ e.preventDefault(); evSend(e.target.dataset.act); };
$('evL').onkeydown=e=>{ if(e.code!=='Escape') e.stopPropagation(); };
$('evL').oninput=e=>{ const t=e.target; if(t.inputMode==='numeric') t.value=t.value.replace(/\D/g,''); $('evE').hidden=true; };
// ───────── 경기 결과 보내기 ─────────
// 온라인 경기를 끝까지 하면 모두가 결과를 보내고, 서버는 양쪽 팀의 결과가 같을 때만 점수를 준다. 못 보낸 결과는 이 기기에 남겨 뒀다가 다시 보낸다
let evOut=[], evSending=false; try{ const l=JSON.parse(localStorage.getItem('tennis-event-out')||'[]'); if(Array.isArray(l)) evOut=l.filter(r=>r&&typeof r.m==='string').slice(-20); }catch{}
const evKeep=()=>{ try{ localStorage.setItem('tennis-event-out',JSON.stringify(evOut)); }catch{} };
// 이벤트에 등록했으면 온라인에서는 등록한 이름으로 뛴다. 한 기기에서 둘이 하면 2P는 짝의 이름
function evNames(){ if(!evMe||!EVENT.on||!useCode()) return; NICK[0]=evMe.name; const mate=evTeam?.who.find(w=>w.name!==evMe.name); if(mate) NICK[1]=mate.name; $('nick1').value=NICK[0]; $('nick2').value=NICK[1]; saveNicks(); }
function evMatch(){
  const e=$('endEv'); e.hidden=true; if(!evMe||!EVENT.on||!netOn()||!useCode()||!rival()||!LINK.key) return;
  const me=hubOn()?(teamOf(0)==='p'?0:1):LINK.host?0:1, L=me?['o','p']:['p','o'], n=L.map(t=>team(t).map(a=>a.nick));
  e.hidden=false; if(n.flat().some(v=>!v)){ e.textContent='컴퓨터와 함께한 경기는 이벤트 점수에 들어가지 않아요'; return; }
  e.textContent=EVENT.title+' 점수를 확인하고 있어요'; evOut.push({who:evMe.name,m:LINK.key,side:me,n,s:L.map(t=>G.games[t]),at:Date.now()}); evOut=evOut.slice(-20); evKeep(); evFlush();
}
const EVST={cap:'같은 팀과는 하루 3경기까지만 점수를 받아요',closed:'이벤트 기간이 아니라 점수에 들어가지 않아요',team:'팀을 완성해야 이벤트 점수를 받아요',mate:'이벤트 짝과 한 팀일 때만 점수를 받아요',differ:'두 기기의 결과가 다르거나 같은 팀끼리 한 경기라 점수가 없어요',bad:'이벤트 점수에 들어가지 않는 경기예요',wait:'상대도 이벤트에 참가했으면 곧 점수가 들어와요'};
async function evFlush(n=0){
  if(evSending||!evMe||!evOut.length) return; evSending=true; let again=false;
  for(const r of [...evOut]){ if(r.who!==evMe.name) continue;
    try{ const a=await EVENT.call('done',{name:evMe.name,key:evMe.key,m:r.m,side:r.side,n:r.n,s:r.s}), last=r.m===LINK.key, old=Date.now()-r.at>864e5; if(a.error){ if(a.error!=='net'||old) evOut=evOut.filter(q=>q!==r); else again=true; continue; }
      if(a.st==='wait'){ if(old) evOut=evOut.filter(q=>q!==r); else again=true; } else evOut=evOut.filter(q=>q!==r); if(a.team) evTeam=cleanTeam(a.team);
      if(last) $('endEv').textContent=a.st==='ok'?`${EVENT.title} +${r.s[r.side]>r.s[1-r.side]?2:1}점! ${evTeam?evTeam.name+' 팀 '+evTeam.pt+'점':''}`:EVST[a.st]||EVST.bad;
    }catch{ again=true; if(r.m===LINK.key) $('endEv').textContent='인터넷이 불안해서 점수를 나중에 다시 보낼게요'; } }
  evSending=false; evKeep(); evHome(); if(again&&n<5) setTimeout(()=>evFlush(n+1),[2500,5000,12000,30000,60000][n]*(.8+Math.random()*.4));
}
evHome(); if(location.protocol.startsWith('http')) evNews().then(()=>{ if(EVENT.on&&evMe){ EVENT.call('look',{name:evMe.name,key:evMe.key}).then(r=>{ if(r.team) evTeam=cleanTeam(r.team); evHome(); },()=>{}); evFlush(); } });
