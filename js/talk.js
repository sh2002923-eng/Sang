// 경기 중 한마디. 멀리 있는 사람끼리 정해진 말을 말풍선으로 주고받는다.
// 마지막으로 한 말을 [번호, 말]로 잠깐 동안 계속 실어 보낸다. 소식이 몇 번 빠져도 닿고, 공 소식을 밀어내지 않는다
const WORDS=['나이스!','까비~','굿샷!','미안!','가자!','ㅋㅋㅋ','내가 칠게!','부탁해!','흥!','나 삐짐','ㅠㅠ','뚁땅해','한번 더!'];
const FEEL=k=>k>11?'':k>9?' sad':k>7?' huff':'', WKEY=i=>'1234567890-=⌫'[i];   // 슬픈 말은 연한 파랑, 삐진 말은 분홍
const TALK={n:0,at:-1e9,k:0,keep:2600,gap:700,on:[]};
const talkable=()=>netOn()&&!$('hud').hidden||netOn()&&['over','final'].includes(G.phase);
// 보낼 것: 내가 방금 한 말. 방장은 모두의 말을 자리 순서대로 전한다
const talkOf=a=>a.say&&netNow()-a.say.at<TALK.keep?[a.say.n,a.say.k]:0;
function sayWord(k){
  const t=netNow(); if(!netOn()||!WORDS[k]||t-TALK.at<TALK.gap) return; TALK.at=t;
  const a=mouth(); a.say={n:++TALK.n,k,at:t}; openTalk(false); popWord(a); LINK.sent=0; netTick();
}
function hearWord(a,q){
  if(!a||!Array.isArray(q)) return; const n=Math.round(num(q[0],0,1e9)), k=Math.round(num(q[1],0,WORDS.length-1)), t=netNow(); if(!n||n===a.heard) return;
  a.heard=n; if(t-(a.say?.at??-1e9)<300) return; a.say={n,k,at:t}; popWord(a);
}
const talkBox=document.createElement('div'); talkBox.id='talks'; document.body.append(talkBox);
function popWord(a){
  TALK.on=TALK.on.filter(q=>q.a!==a||(q.e.remove(),false)); const e=document.createElement('div'), b=document.createElement('b'), s=document.createElement('span');
  e.className='talk '+(a.fan?'fan':a.team==='p'?'mine':'foe')+FEEL(a.say.k); b.textContent=(a.fan?'관전 ':'')+tagName(a); s.textContent=WORDS[a.say.k]; e.append(b,s); talkBox.append(e); TALK.on.push({a,e,at:netNow(),low:!!a.fan}); sound('word');
}
// 말한 사람이 화면에 보이면 머리 위에, 안 보이거나(득점 장면, 시상식) 안내 문구와 겹치면 왼쪽에 이름과 함께 띄운다
const talkAt=new V3();
function talkTick(){
  const show=talkable(); if($('talkB').hidden===show){ $('talkB').hidden=!show; if(!show) openTalk(false); }
  if(!TALK.on.length) return; const t=netNow(), free=['serve','toss','rally','fault'].includes(G.phase)&&!G.cine&&!G.review; let row=0;
  for(const q of [...TALK.on]){
    if(t-q.at>TALK.keep||!netOn()){ q.e.remove(); TALK.on.splice(TALK.on.indexOf(q),1); continue; }
    q.w||=[q.e.offsetWidth,q.e.offsetHeight]; const [w,h]=q.w; let x=0, y=0, up=free&&!q.low;
    if(up){ talkAt.set(q.a.x,2.05*(q.a.team==='o'?1.3:1),q.a.y).project(cam); x=(talkAt.x+1)/2*W-bleed; y=(1-talkAt.y)/2*H-(W<960?27:34); if(q.a.team==='o'&&$('call').classList.contains('show')) q.low=true; up=!q.low&&talkAt.z<1&&x>20&&x<seenW-20&&y>h*.5&&y<H; }
    if(up!==q.up){ q.up=up; q.e.classList.toggle('side',!up); q.w=null; }
    if(up) q.e.style.transform=`translate(${clamp(x,w/2+8,seenW-w/2-8)}px,${Math.max(h+6,y)}px) translate(-50%,-100%)`; else q.e.style.transform=`translate(0,${row++*46}px)`;
  }
}
function openTalk(on){ $('talkP').hidden=!on; $('talkB').setAttribute('aria-expanded',on); }
$('talkP').innerHTML=WORDS.map((w,i)=>`<button data-k="${i}" class="${FEEL(i).trim()}"><kbd>${WKEY(i)}</kbd>${w}</button>`).join('');
$('talkB').onclick=()=>{ openTalk($('talkP').hidden); document.activeElement.blur(); };
$('talkP').onpointerdown=e=>{ const k=e.target.closest('button')?.dataset.k; if(k===undefined) return; e.preventDefault(); sayWord(+k); };
// 노트북에서는 숫자 키 1~9, 0과 그 옆의 -, =, 지우기 키로 바로 말한다. 그 키를 조작키로 쓰고 있으면 조작이 먼저다
function talkKey(c){ const m=/^(?:Digit|Numpad)([0-9])$/.exec(c), k=m?(+m[1]+9)%10:['Minus','Equal','Backspace'].indexOf(c)+10; if(k<10&&!m||!talkable()||G.paused||readKey(c)) return false; sayWord(k); return true; }
