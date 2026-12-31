// 홈 화면. 고른 코트 위에 여섯 명이 모여 있고, 내 캐릭터가 맨 앞에 선다
let atHome=false, homeDress=false;
const homeCam=new THREE.PerspectiveCamera(30,1,.3,300), homeCrew=new THREE.Group(), homeSwing={s:null,next:2};
const HOMEAT=[[-1.12,-.6],[1.12,-.6],[-2.05,-1.5],[2.05,-1.5],[.56,-1.9]];
function goHome(){
  openMenu(0); atHome=true; $('menu').hidden=true; $('home').hidden=false; document.body.classList.add('home'); homeSwing.s=null;
  $('homeN').textContent=`${NICK[0]} 선수, 오늘도 한 판 어때요?`; shown=null; people.forEach(q=>q.g.removeFromParent());
}
function leaveHome(){ atHome=false; $('home').hidden=true; document.body.classList.remove('home'); homeCrew.removeFromParent(); homeCrew.clear(); people.forEach(q=>q.holder.visible=true); dyn.visible=true; }
function drawHome(dt,t){
  const sc=enterCourt(PICK.court), z0=4.6; dyn.visible=false; if(homeCrew.parent!==sc) sc.add(homeCrew);
  const order=[PICK.char,...CHARS.map((_,i)=>i).filter(i=>i!==PICK.char)], h=homeSwing;
  if((h.next-=dt)<0){ h.next=rnd(2.5,4.5); h.s={kind:Math.random()<.5?'fore':'back',t:-.12,z:1}; } if(h.s&&(h.s.t+=dt*.9)>.62) h.s=null;
  order.forEach((i,k)=>{
    const q=people[i], me=k===0, [x,z]=me?[0,0]:HOMEAT[k-1]; if(q.g.parent!==homeCrew){ homeCrew.add(q.g); q.setRacket(me?PICK.racket:(i*2)%RACKETS.length); q.dress(me?wearOf(''):0); }
    q.g.visible=true; q.holder.visible=me; q.g.scale.setScalar(1); q.g.position.set(x,0,z0+z); q.g.rotation.y=Math.PI-x*.16+(me?Math.sin(t*.7)*.2:0);
    const cheer=!me&&Math.floor(t/1.6)%5===k-1, s=me&&h.s?{...h.s,t:Math.max(0,h.s.t)}:null; q.pose({...demo,look:i,swing:s,mood:s?'':cheer?'cheer':'pose'},t+k*.7);
  });
  const tall=innerWidth<760&&innerHeight>480, sway=calm?0:Math.sin(t*.25)*.5; homeCam.aspect=W/H; homeCam.fov=tall?44:30;
  homeCam.position.set(sway,1.75,z0+(tall?9.3:innerHeight<=480?7.1:6.6)); homeCam.lookAt(0,1.12,z0-.6); homeCam.setViewOffset(W,H,tall?0:-W*.18,tall?H*.06:0,W,H); homeCam.updateProjectionMatrix();
  sc.userData.crowd(t,.25); sc.userData.move.forEach(f=>f(t)); renderer.render(sc,homeCam);
}
