// 닉네임, 경기 기록, 친구 랭킹. 서버가 없어서 기록은 각 기기에 저장하고, 대기실에서 만나면 서로 합친다.
const NICK_MAX=8;
// 다른 사람이 보낸 글자이기도 해서 화면을 망가뜨릴 수 있는 글자는 뺀다
const cleanNick=v=>typeof v==='string'?[...v.normalize('NFC').replace(/[\p{C}\p{Zl}\p{Zp}<>&"'`\\]/gu,'').replace(/\s+/g,' ').trim()].slice(0,NICK_MAX).join('').trim():'';
const newNick=()=>'선수'+Math.floor(100+Math.random()*900);
const NICK=['tennis-nick','tennis-nick2'].map(k=>{ let v=''; try{ v=cleanNick(localStorage.getItem(k)); }catch{} return v||newNick(); });
const saveNicks=()=>{ try{ NICK.forEach((v,i)=>localStorage.setItem(['tennis-nick','tennis-nick2'][i],v)); }catch{} }; saveNicks();
['nick1','nick2'].forEach((id,i)=>{ const e=$(id); e.value=NICK[i];
  e.onchange=()=>{ NICK[i]=cleanNick(e.value)||NICK[i]; if(NICK[1]===NICK[0]) NICK[1]=cleanNick([...NICK[0]].slice(0,NICK_MAX-1).join('')+'2'); saveNicks(); $('nick1').value=NICK[0]; $('nick2').value=NICK[1]; LINK.sent=0; };
  e.onkeydown=k=>{ k.stopPropagation(); if(k.key==='Enter'&&!k.isComposing) e.blur(); }; });
const flushNick=()=>{ if(document.activeElement?.closest?.('#nickBox')) document.activeElement.blur(); };
// 머리 위와 점수판에 쓰는 이름. 컴퓨터는 정해 둔 이름
const tagName=a=>a.nick||botName(a.look);

// ───────── 경기 안의 성적 ─────────
// 점수를 따낸 마지막 공은 결정구, 아웃이나 네트로 준 점수는 실수
function tally(winner){ featPoint(winner); const a=G.by; if(!a||!crew().includes(a)) return; a.team===winner?a.won++:a.lost++; }
const shine=(w,e)=>w*2-e;                                       // 경기 점수
const standing=()=>crew().map(a=>({name:tagName(a),human:!!a.nick,win:(a.team==='p')===(G.games.p>G.games.o),w:a.won,e:a.lost})).sort((a,b)=>shine(b.w,b.e)-shine(a.w,a.e)||b.win-a.win);

// ───────── 저장 ─────────
let LOG={solo:LEVELS.map(()=>[0,0]),list:[]}, heardLog={};
const okMatch=r=>{
  if(!r||typeof r.k!=='string'||!r.k||r.k.length>90||!Array.isArray(r.p)||r.p.length<2||r.p.length>4) return null;
  const p=r.p.map(q=>[cleanNick(q?.[0]),q?.[1]?1:0,Math.round(num(q?.[2],0,200)),Math.round(num(q?.[3],0,200))]); return p.every(q=>q[0])?{k:r.k,t:Math.round(num(r.t,0,1e9)),p}:null;
};
function mergeLog(list){
  if(!Array.isArray(list)) return; const have=new Set(LOG.list.map(r=>r.k)), add=list.slice(0,40).map(okMatch).filter(r=>r&&!have.has(r.k)&&have.add(r.k)); if(!add.length) return;
  LOG.list=[...LOG.list,...add].sort((a,b)=>a.t-b.t).slice(-400); saveLog();
}
const saveLog=()=>{ try{ localStorage.setItem('tennis-log',JSON.stringify(LOG)); }catch{} };
try{ const s=JSON.parse(localStorage.getItem('tennis-log')||'{}'); LEVELS.forEach((_,i)=>LOG.solo[i]=[0,1].map(j=>Math.round(num(s.solo?.[i]?.[j],0,1e6)))); if(Array.isArray(s.list)) LOG.list=s.list.slice(-400).map(okMatch).filter(Boolean); }catch{}
const shareLog=()=>LOG.list.slice(-20);                          // 대기실에서 서로 나누는 최근 기록
function hearLog(id,g){ if(!Array.isArray(g?.rk)) return; const sig=g.rk.length+':'+g.rk.map(r=>r?.k).join(); if(heardLog[id]===sig) return; heardLog[id]=sig; mergeLog(g.rk); }
function saveMatch(){
  featMatch(); evMatch(); const T=standing(), H=T.filter(r=>r.human), won=G.games.p>G.games.o;
  if(rival()){ if(H.length>1) mergeLog([{k:netOn()?LINK.key:`h${Date.now()}-${Math.floor(Math.random()*1e6)}`,t:Math.round(Date.now()/60000),p:H.map(r=>[r.name,r.win?1:0,r.w,r.e])}]); }
  else{ LOG.solo[G.level][won?0:1]++; saveLog(); }
}
// 승리 3점, 그 경기에서 제일 잘한 사람(MVP) 2점
function ranking(){
  const M={}; for(const r of LOG.list){
    const top=[...r.p].sort((a,b)=>shine(b[2],b[3])-shine(a[2],a[3])||b[1]-a[1])[0];
    for(const q of r.p){ const m=M[q[0]]||={name:q[0],win:0,loss:0,mvp:0,w:0,e:0}; q[1]?m.win++:m.loss++; if(q===top) m.mvp++; m.w+=q[2]; m.e+=q[3]; }
  }
  const L=Object.values(M); for(const m of L) m.pt=m.win*3+m.mvp*2;
  return L.sort((a,b)=>b.pt-a.pt||b.win/(b.win+b.loss)-a.win/(a.win+a.loss)||shine(b.w,b.e)-shine(a.w,a.e));
}
// ───────── 화면 ─────────
const table=(head,rows)=>`<table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr class="${r.on?'me':''}">${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const mineRow=(r,n)=>Object.assign(r,{on:n===NICK[0]});
function showResult(){
  const T=standing(); $('stats').innerHTML=table(['','이름','결정구','실수','점수'],T.map((r,i)=>mineRow([i?i+1:'MVP',r.name,r.w,r.e,shine(r.w,r.e)],r.human?r.name:'')));
  const R=ranking(), i=R.findIndex(r=>r.name===(G.p.nick||NICK[0])), s=LOG.solo[G.level];
  $('endR').textContent=showing()?'':rival()?i>=0?`친구 랭킹 ${i+1}위, 통산 ${R[i].win}승 ${R[i].loss}패`:'':`${L().name} 난이도 통산 ${s[0]}승 ${s[1]}패`;
}
function openRecord(){
  flushNick(); const R=ranking(); $('recF').innerHTML=R.length?table(['','닉네임','승점','승패','MVP','결정구'],R.slice(0,20).map((r,i)=>mineRow([i+1,r.name,r.pt,`${r.win}승 ${r.loss}패`,r.mvp,r.w],r.name))):'<p>아직 친구와 한 경기가 없어요. 온라인이나 둘이 대결을 끝까지 하면 여기에 쌓여요.</p>';
  $('recS').innerHTML=table(['난이도','승','패','승률'],LEVELS.map((l,i)=>{ const [w,x]=LOG.solo[i]; return [l.name,w,x,w+x?Math.round(w/(w+x)*100)+'%':'-']; }));
  $('recP').hidden=false; $('recOk').focus();
}
const closeRecord=()=>{ $('recP').hidden=true; document.activeElement.blur(); };
$('recB').onclick=()=>{ audioOn(); sound('ok'); openRecord(); }; $('recOk').onclick=()=>{ sound('ok'); closeRecord(); };
