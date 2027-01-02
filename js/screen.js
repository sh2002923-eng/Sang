// 전체 화면, 두 번 눌러 확대되는 것 막기, 화질 조절
const root=document.documentElement, askFull=root.requestFullscreen||root.webkitRequestFullscreen, isFull=()=>!!(document.fullscreenElement||document.webkitFullscreenElement);
const asApp=navigator.standalone===true||matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches, canFull=!!askFull&&(document.fullscreenEnabled??document.webkitFullscreenEnabled)!==false;
// 카카오톡 안에서 열면 위아래가 잘린다. 사파리나 크롬으로 다시 여는 버튼을 대신 보여 준다
const inKakao=/KAKAOTALK/i.test(navigator.userAgent);
if(inKakao){ $('fullB').textContent='크게 열기'; $('fullB').classList.add('kakao'); $('fullB').onclick=()=>{ location.href='kakaotalk://web/openExternal?url='+encodeURIComponent(location.href); }; }
else if(asApp||(!canFull&&!TOUCH)) $('fullB').remove();               // 홈 화면에서 연 앱은 이미 전체 화면
else $('fullB').onclick=async e=>{
  e.currentTarget.blur(); audioOn(); sound('ok'); if(!canFull){ $('viewI').textContent='화면 정보: '+viewInfo()+', '+audioInfo(); $('appP').hidden=false; return; }   // 아이폰은 브라우저가 전체 화면을 허락하지 않는다
  try{ if(isFull()) await (document.exitFullscreen||document.webkitExitFullscreen).call(document); else{ await askFull.call(root,{navigationUI:'hide'}); if(TOUCH) await screen.orientation?.lock?.('landscape'); } }catch{}
};
for(const n of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(n,()=>{ if($('fullB')&&!inKakao) $('fullB').textContent=isFull()?'작은 화면':'전체 화면'; resize(); });
$('appOk').onclick=()=>{ sound('ok'); $('appP').hidden=true; };

// 확대: 손가락 설정에 따라 기기마다 다르게 확대돼서, 경기 화면의 터치는 브라우저가 건드리지 못하게 한다
const hold=e=>{ if(e.cancelable) e.preventDefault(); };
for(const id of ['c','pad','right','left','hud2']) $(id).addEventListener('touchstart',hold,{passive:false});
document.addEventListener('gesturestart',hold,{passive:false}); document.addEventListener('dblclick',hold);
document.addEventListener('touchmove',e=>{ if(e.touches.length>1||!e.target.closest?.('.panel,#menu')) hold(e); },{passive:false});
// 위쪽 버튼: 조이스틱을 잡은 채 다른 손가락으로 누르면 아이폰은 클릭으로 쳐 주지 않고, 손가락이 조금만 밀려도 취소된다. 그래서 손가락을 직접 따라간다
const taps=new Map();
for(const b of document.querySelectorAll('#tools button,#diaB')) b.addEventListener('touchstart',e=>{ hold(e); for(const t of e.changedTouches) taps.set(t.identifier,b); b.classList.add('down'); },{passive:false});
for(const n of ['touchend','touchcancel']) document.addEventListener(n,e=>{ for(const t of e.changedTouches){ const b=taps.get(t.identifier); if(!b) continue; taps.delete(t.identifier); b.classList.remove('down'); const r=b.getBoundingClientRect(), m=28; if(n==='touchend'&&t.clientX>r.left-m&&t.clientX<r.right+m&&t.clientY>r.top-m&&t.clientY<r.bottom+m) b.click(); } });
let lastTap=0; document.addEventListener('touchend',e=>{ const t=e.timeStamp, twice=t-lastTap<350; lastTap=t; if(twice&&!e.target.closest?.('button,input')) hold(e); },{passive:false});

// 화질: 느리면 한 단계 낮춰 보고, 낮춰도 빨라지지 않으면(절전 모드처럼 화면 속도가 묶인 경우) 되돌린다
const TOPQ=TOUCH?2:1.5, LOWQ=TOUCH?1.25:.75; maxDPR=TOPQ; let qN=0,qT=0,qWas=0,qOld=0,qDone=false;
const freshQ=()=>{ qN=qT=qWas=0; qDone=false; };
function tuneQ(now){
  if(qDone||document.hidden) return; if(!qT||now-qLast>250){ qT=now; qN=0; } qLast=now; qN++; if(now-qT<1600) return;
  const ft=(now-qT)/qN; qT=now; qN=0;
  if(qWas){ if(ft>qWas*.92){ maxDPR=qOld; qDone=true; resize(); return; } qWas=0; }
  const top=Math.min(maxDPR,devicePixelRatio||1); if(ft>19.5&&top>LOWQ){ qWas=ft; qOld=maxDPR; maxDPR=Math.max(LOWQ,top-.5); resize(); }
}
let qLast=0;
