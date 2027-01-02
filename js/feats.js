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
  ['all','도전왕','다른 도전 과제 모두 깨기',9,'hat',15]].map(([k,name,note,goal,part,item])=>({k,name,note,goal,item,part:PARTS.find(p=>p.k===part)}));
let FEAT=null, aces=0;
const courtsWon=v=>COURTS.reduce((n,_,i)=>n+(v>>i&1),0);
const featAt=f=>Math.min(f.goal,f.k==='all'?FEATS.filter(x=>x.k!=='all'&&featDone(x)).length:f.k==='courts'?courtsWon(FEAT.n.courts||0):FEAT.n[f.k]||0), featDone=f=>featAt(f)>=f.goal;
const giftName=f=>f.part.list[f.item].name;
// 아직 못 받은 선물이면 그 도전 과제를, 아니면 없음을 돌려준다
const lockOf=(part,i)=>FEATS.find(f=>f.part===part&&f.item===i&&!featDone(f));
try{ const s=JSON.parse(localStorage.getItem('tennis-feat')||'null'); if(s&&typeof s.n==='object') FEAT={n:Object.fromEntries(FEATS.map(f=>[f.k,Math.round(num(s.n[f.k],0,1e6))])),told:Array.isArray(s.told)?s.told.filter(k=>FEATS.some(f=>f.k===k)):[]}; }catch{}
// 처음이면 그동안 쌓인 경기 기록을 인정해 준다
if(!FEAT){ const mine=LOG.list.map(r=>r.p.find(q=>q[0]===NICK[0])).filter(Boolean); FEAT={n:{win:LOG.solo.reduce((a,s)=>a+s[0],0)+mine.filter(q=>q[1]).length,boss:LOG.solo[LEVELS.length-1][0],pals:mine.length},told:[]}; }
const saveFeat=()=>{ try{ localStorage.setItem('tennis-feat',JSON.stringify(FEAT)); }catch{} };
const featAdd=(k,v=1)=>FEAT.n[k]=(FEAT.n[k]||0)+v, featTop=(k,v)=>FEAT.n[k]=Math.max(FEAT.n[k]||0,v);
const featStart=()=>{ aces=0; };
// 한 점이 끝날 때. 내 마지막 공으로 딴 점수를 센다
function featPoint(winner){
  featTop('rally',G.rally); const a=G.by;
  if(a===G.p&&a.team===winner){ if(G.isServe) featTop('ace',++aces); else if(a.lastHit==='volley') featAdd('volley'); if(G.special) featAdd('ult'); }
  featCheck();
}
function featMatch(){
  if(rival()&&standing().filter(r=>r.human).length>1) featAdd('pals'); if(G.games.p>G.games.o){ featAdd('win'); if(!G.games.o) featAdd('clean'); if(!rival()&&G.level===LEVELS.length-1) featAdd('boss'); FEAT.n.courts=(FEAT.n.courts||0)|1<<(netOn()?LINK.court:PICK.court); }
  featCheck();
}
const featQ=[]; let featT=0;
function featCheck(){
  for(const f of FEATS) if(featDone(f)&&!FEAT.told.includes(f.k)){ FEAT.told.push(f.k); featQ.push(f); } saveFeat(); homeFeat(); if(!featT) featNext();
}
function featNext(){
  const f=featQ.shift(), e=$('featT'); if(!f){ featT=0; e.hidden=true; return; }
  e.innerHTML=`<b>도전 과제 달성!</b> ${f.name}<small>선물: ${giftName(f)}. 꾸미기에서 써 보세요</small>`; e.hidden=false; e.style.animation='none'; e.offsetWidth; e.style.animation=''; sound('full'); featT=setTimeout(featNext,3600);
}
const homeFeat=()=>{ $('homeFeat').innerHTML=`도전 과제 <b>${FEATS.filter(featDone).length}/${FEATS.length}</b>`; };
function openFeats(){
  $('featL').innerHTML=FEATS.map(f=>{ const n=featAt(f), ok=n>=f.goal; return `<div class="feat${ok?' ok':''}"><img alt="" src="${partPic(f.part,PICK.look,f.item,PICK.racket)}"><div><h3>${f.name}</h3><p>${f.note}</p><div class="fbar"><i style="width:${n/f.goal*100}%"></i></div><small>${ok?'받은 선물':'선물'}: ${giftName(f)}</small></div><em>${ok?'완료':`${n}/${f.goal}`}</em></div>`; }).join('');
  $('featP').hidden=false; $('featP').scrollTop=0; $('featOk').focus({preventScroll:true});
}
const closeFeats=()=>{ $('featP').hidden=true; document.activeElement.blur(); };
$('homeFeat').onclick=()=>{ audioOn(); sound('ok'); openFeats(); }; $('featOk').onclick=()=>{ sound('ok'); closeFeats(); };
homeFeat(); setTimeout(featCheck,2500);
