// 도전 과제. 깨면 꾸미기 선물을 받는다. 기록은 이 기기에만 저장한다
// [열쇠, 이름, 할 일, 목표, 선물이 있는 탭, 선물 번호]
const FEATS=[
  ['win','첫 승리','경기에서 한 번 이기기',1,'hat',11],
  ['rally','끈질긴 승부','한 포인트에서 20번 주고받기',20,'hat',14],
  ['ace','번개 서브','한 경기에서 서브 에이스 3번',3,'hat',12],
  ['volley','네트의 고양이','발리로 10점 따기',10,'hat',13],
  ['ult','필살의 한 방','필살샷으로 10점 따기',10,'face',8],
  ['clean','완벽한 경기','한 게임도 안 내주고 이기기',1,'face',9],
  ['pals','우리는 친구','친구와 10경기 하기',10,'acc',8],
  ['boss','최강을 꺾다','최강 난이도에서 이기기',1,'acc',9],
  ['courts','코트 정복','서로 다른 코트 네 곳에서 이기기',4,'rcharm',8],
  ['streak','연승 행진','경기에서 3번 연속으로 이기기',3,'face',11],
  ['back','역전의 용사','두 게임 뒤지다가 뒤집어 이기기',1,'acc',12],
  ['slice','깎아치기 장인','슬라이스로 10점 따기',10,'rcharm',9],
  ['moon','달나라 문볼','문볼로 5점 따기',5,'hat',20],
  ['ults','필살샷 수집가','여덟 가지 필살샷으로 모두 점수 따기',8,'rcharm',10],
  ['watch','열혈 응원단','온라인 1 대 1을 3번 끝까지 관전하기',3,'hat',19],
  ['all','도전왕','다른 도전 과제 모두 깨기',15,'hat',15],
  // 플레이 시간 선물. 목표는 분이고, 실제로 경기한 시간만 센다
  ['t10','10분','',10,'hat',16],['t30','30분','',30,'face',10],['t60','1시간','',60,'acc',13],['t120','2시간','',120,'acc',10],['t180','3시간','',180,'hat',17],
  ['t300','5시간','',300,'acc',14],['t420','7시간','',420,'acc',11],['t600','10시간','',600,'acc',15],['t900','15시간','',900,'hat',18],['t1200','20시간','',1200,'acc',16]
].map(([k,name,note,goal,part,item])=>({k,name,note,goal,item,time:/^t\d/.test(k),part:PARTS.find(p=>p.k===part)}));
const TASKS=FEATS.filter(f=>!f.time), TIMES=FEATS.filter(f=>f.time);
let FEAT=null, aces=0, behind=0;
// courts와 ults는 번호마다 한 칸씩 켜는 수, sec은 플레이 시간(초), run은 지금 이어지는 연승
const onBits=v=>{ let n=0; for(v=v||0;v;v>>=1) n+=v&1; return n; }, FEATN=[...TASKS.map(f=>f.k),'sec','run'];
const featAt=f=>FEAT.told.includes(f.k)?f.goal:Math.min(f.goal,f.time?Math.floor((FEAT.n.sec||0)/60):f.k==='all'?TASKS.filter(x=>x.k!=='all'&&featDone(x)).length:f.k==='courts'||f.k==='ults'?onBits(FEAT.n[f.k]):FEAT.n[f.k]||0), featDone=f=>featAt(f)>=f.goal;
const giftName=f=>f.part.list[f.item].name, giftPic=f=>partPic(f.part,PICK.look,f.item,PICK.racket);
const hourText=s=>{ const m=Math.floor(s/60), h=Math.floor(m/60); return h?`${h}시간${m%60?` ${m%60}분`:''}`:`${m}분`; };
// 아직 못 받은 선물이면 그 도전 과제를, 아니면 없음을 돌려준다
const lockOf=(part,i)=>FEATS.find(f=>f.part===part&&f.item===i&&!featDone(f));
const lockText=f=>f.time?`플레이 시간 ${f.name} 선물이에요. 지금까지 ${hourText(FEAT.n.sec||0)} 했어요`:`도전 과제 「${f.name}」 선물이에요. ${f.note} (${featAt(f)}/${f.goal})`;
try{ const s=JSON.parse(localStorage.getItem('tennis-feat')||'null'); if(s&&typeof s.n==='object') FEAT={n:Object.fromEntries(FEATN.filter(k=>k!=='sec'||typeof s.n.sec==='number').map(k=>[k,Math.round(num(s.n[k],0,1e8))])),told:Array.isArray(s.told)?s.told.filter(k=>FEATS.some(f=>f.k===k)):[]}; }catch{}
// 처음이면 그동안 쌓인 경기 기록을 인정해 준다. 플레이 시간은 한 경기를 3분으로 친다
{ const mine=LOG.list.map(r=>r.p.find(q=>q[0]===NICK[0])).filter(Boolean);
  if(!FEAT) FEAT={n:{win:LOG.solo.reduce((a,s)=>a+s[0],0)+mine.filter(q=>q[1]).length,boss:LOG.solo[LEVELS.length-1][0],pals:mine.length},told:[]};
  if(FEAT.n.sec===undefined) FEAT.n.sec=180*(mine.length+LOG.solo.reduce((a,s)=>a+s[0]+s[1],0)); }
const saveFeat=()=>{ try{ localStorage.setItem('tennis-feat',JSON.stringify(FEAT)); }catch{} };
const featAdd=(k,v=1)=>FEAT.n[k]=(FEAT.n[k]||0)+v, featTop=(k,v)=>FEAT.n[k]=Math.max(FEAT.n[k]||0,v);
const featStart=()=>{ aces=0; behind=0; };
// 경기한 시간. 멈췄을 때와 관전할 때는 세지 않고, 서브를 안 넣고 오래 두면 거기서 멈춘다
let secs=0;
function featTime(dt){ if(!['serve','toss','rally','point'].includes(G.phase)||G.phase==='serve'&&G.t>15) return; secs+=dt; if(secs<10) return; FEAT.n.sec+=Math.floor(secs); secs%=1; featCheck(); }
function featWatch(){ featAdd('watch'); featCheck(); }
// 한 점이 끝날 때. 내 마지막 공으로 딴 점수를 센다
function featPoint(winner){
  featTop('rally',G.rally); behind=Math.max(behind,G.games.o-G.games.p); const a=G.by;
  if(a===G.p&&a.team===winner){ if(G.isServe) featTop('ace',++aces); else if(['volley','slice'].includes(a.lastHit)) featAdd(a.lastHit); else if(G.ball.spin==='moon') featAdd('moon'); if(G.special){ featAdd('ult'); FEAT.n.ults=(FEAT.n.ults||0)|1<<ULTS.findIndex(u=>u.fx===G.special); } }
  featCheck();
}
function featMatch(){
  if(rival()&&standing().filter(r=>r.human).length>1) featAdd('pals'); if(G.games.p>G.games.o){ featAdd('win'); featAdd('run'); featTop('streak',FEAT.n.run); if(behind>1) featAdd('back'); if(!G.games.o) featAdd('clean'); if(!rival()&&G.level===LEVELS.length-1) featAdd('boss'); FEAT.n.courts=(FEAT.n.courts||0)|1<<(netOn()?LINK.court:PICK.court); } else FEAT.n.run=0;
  featCheck();
}
const featQ=[]; let featT=0;
function featCheck(){
  for(const f of FEATS) if(featDone(f)&&!FEAT.told.includes(f.k)){ FEAT.told.push(f.k); featQ.push(f); } saveFeat(); homeFeat(); if(!featT) featNext();
}
function featNext(){
  const f=featQ.shift(), e=$('featT'); if(!f){ featT=0; e.hidden=true; return; }
  e.innerHTML=`<b>${f.time?'플레이 시간':'도전 과제 달성!'}</b> ${f.name}${f.time?' 돌파!':''}<small>선물: ${giftName(f)}. 꾸미기에서 써 보세요</small>`; e.hidden=false; e.style.animation='none'; e.offsetWidth; e.style.animation=''; sound('full'); featT=setTimeout(featNext,3600);
}
const homeFeat=()=>{ $('homeFeat').innerHTML=`도전 과제 <b>${FEATS.filter(featDone).length}/${FEATS.length}</b>`; };
function openFeats(){
  const bar=(f,n)=>`<div class="fbar"><i style="width:${n/f.goal*100}%"></i></div>`, sec=FEAT.n.sec||0, next=TIMES.find(f=>!featDone(f));
  const tile=f=>{ const ok=featDone(f); return `<div class="ftile${ok?' ok':''}"><img alt="" src="${giftPic(f)}"><b>${f.name}</b>${ok?'받았어요':giftName(f)}${bar(f,featAt(f))}</div>`; };
  const row=f=>{ const n=featAt(f), ok=n>=f.goal; return `<div class="feat${ok?' ok':''}"><img alt="" src="${giftPic(f)}"><div><h3>${f.name}</h3><p>${f.note}</p>${bar(f,n)}<small>${ok?'받은 선물':'선물'}: ${giftName(f)}</small></div><em>${ok?'완료':`${n}/${f.goal}`}</em></div>`; };
  $('featL').innerHTML=`<h3 class="ft">플레이 시간 ${hourText(sec)}<small>${next?`다음 선물까지 ${hourText(next.goal*60-Math.floor(sec/60)*60)}`:'모든 선물을 받았어요'}</small></h3><div id="featTime">${TIMES.map(tile).join('')}</div><h3 class="ft">도전 과제<small>${TASKS.filter(featDone).length}/${TASKS.length}</small></h3>${TASKS.map(row).join('')}`;
  $('featP').hidden=false; $('featP').scrollTop=0; $('featOk').focus({preventScroll:true});
}
const closeFeats=()=>{ $('featP').hidden=true; document.activeElement.blur(); };
$('homeFeat').onclick=()=>{ audioOn(); sound('ok'); openFeats(); }; $('featOk').onclick=()=>{ sound('ok'); closeFeats(); };
homeFeat(); setTimeout(featCheck,2500);
