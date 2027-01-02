// 경기 끝 시상식. 이긴 팀은 단상 위에서 트로피를 들고, 진 팀은 단상 옆에서 운다. 결과창은 그 옆에 뜬다
const award={on:false,t:0,g:null,cup:null,box:null,look:0,next:0}, awardCam=new THREE.PerspectiveCamera(26,1,.3,300), AWZ=4.6, TOP=.72;
function buildCup(){
  const g=new THREE.Group(), m=M('#ffc61a',{roughness:.2,metalness:.35,side:THREE.DoubleSide,emissive:'#8a5a00',emissiveIntensity:.25});
  g.add(mesh(new THREE.LatheGeometry([[.0,.13],[.05,.135],[.13,.2],[.175,.32],[.185,.42],[.165,.42]].map(p=>new THREE.Vector2(...p)),28),m));
  const stem=mesh(TUBE,m,0,.1,0); stem.scale.set(.03,.1,.03); const foot=mesh(TUBE,M('#7a3b22'),0,.025,0); foot.scale.set(.1,.07,.1); g.add(stem,foot);
  for(const s of [-1,1]){ const h=mesh(new THREE.TorusGeometry(.08,.018,8,20),m,s*.2,.31,0); h.scale.y=1.2; g.add(h); }
  const st=thick(starShape(.075,.034),.02,M('#ffffff')); st.position.set(0,.31,-.2); g.add(st); g.scale.setScalar(1.15); return g;
}
function buildPodium(w){
  const g=new THREE.Group(), box=(x,h,z,y,m)=>{ const o=mesh(BOX1,m,0,y,0); o.scale.set(x,h,z); o.receiveShadow=true; g.add(o); return o; };
  box(w+.5,.2,1.5,.1,M('#ff4b3e')); box(w,.5,1.1,.45,M('#ffffff',{emissive:'#ffffff',emissiveIntensity:.22})); box(w+.06,.07,1.16,.685,M('#ffc61a',{roughness:.3}));
  const one=paint(256,256,c=>{ c.fillStyle='#ffc61a'; c.beginPath(); c.arc(128,128,118,0,7); c.fill(); c.lineWidth=12; c.strokeStyle='#fff3c0'; c.beginPath(); c.arc(128,128,98,0,7); c.stroke(); c.fillStyle='#fff'; c.font='150px Jua,"Noto Sans KR",sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('1',128,136); });
  const m=new THREE.MeshBasicMaterial({map:one,transparent:true}); m.userData.own=one; g.add(mesh(new THREE.PlaneGeometry(.42,.42),m,0,.44,.556,false)); return g;
}
// 선수마다 설 자리
const awardTeams=()=>{ const win=G.games.p>G.games.o?'p':'o'; return [team(win),team(other(win))]; };
function awardStart(){
  placePeople(); const [W1,L1]=awardTeams(), duo=W1.length>1; Object.assign(award,{on:true,t:0,next:1.2,look:0,g:new THREE.Group()});
  award.podium=buildPodium(duo?2.5:1.45); award.g.add(award.podium); award.g.position.z=AWZ; award.cup=buildCup(); award.pair=isPair(W1); if(award.pair){ award.podium.add(award.cup); award.cup.position.set(0,TOP,-.05); for(const a of W1) model(a).holder.visible=false; } else{ model(W1[0]).g.add(award.cup); model(W1[0]).holder.visible=false; }
  // 진 사람의 라켓은 바닥에 떨어져 있다
  award.lost=L1.map((a,i)=>{ const r=buildRacket(RACKETS[a.racket],a.look), s=duo&&i?1:-1; r.scale.setScalar(1.25); r.rotation.set(-Math.PI/2,0,s*1.1); r.position.set((duo?2.15:1.6)*s-s*.1,.04,1.15); award.g.add(r); model(a).holder.visible=false; return r; });
  award.spots=[...W1.map((a,i)=>({a,x:duo?(i?.6:-.6):0,z:0,win:true,cup:!i&&!award.pair})),...L1.map((a,i)=>{ const s=duo&&i?1:-1; return {a,x:s*(duo?2.15:1.6),z:.55,s,i}; })];
  award.wide=duo?6.2:4.1; award.mid=duo?0:-.5; award.film=FILM.best.length>0; if(award.film){ const s=buildScreen(duo?4.5:3.7); s.position.set(award.mid,2.3,-1.9); award.g.add(s); } dyn.add(award.g);
}
function awardEnd(){ if(!award.on) return; award.on=false; filmOff(); freeParts(award.cup); freeParts(award.g); }
// 결과창을 뺀 빈자리. 눕힌 화면은 결과창 왼쪽, 세운 화면은 결과창 위쪽
function awardRoom(){
  const r=$('end').firstElementChild.getBoundingClientRect(), side=r.width&&r.left>innerWidth*.3; if(!r.width) return {x:0,y:0,w:W,h:H};
  return side?{x:bleed,y:0,w:r.left,h:H}:{x:0,y:0,w:W,h:Math.max(H*.3,r.top)};
}
function drawAward(dt,t){
  if(!award.on) awardStart(); const A=award; A.t+=dt; if(A.film) drawFilm(dt,t); for(const o of [ball,spot,mark,...twins,...trail]) o.visible=false;
  const up=calm?1:ease(clamp((A.t-.1)/.7,0,1)); A.podium.position.y=(up-1)*.8;
  for(const {a,x,z,win,cup,s,i} of A.spots){
    const q=model(a), j=cup?Math.abs(Math.sin(t*5))*.1:0; q.g.visible=true; q.g.scale.setScalar(1); q.g.position.set(x,win?TOP*up:0,AWZ+z); q.g.rotation.y=Math.PI+(win?-x*.12:-s*.22);
    q.pose({...a,vx:0,vy:0,swing:null,toss:false,prep:0,ready:null,mood:win?award.pair?'heart':cup?'champ':'cheer':i?'wail':'cry'},t+(i||0)*.7+(cup?0:x),0); if(cup) A.cup.position.set(.5,1.6+j,-.12);
  }
  if((A.next-=dt)<0&&!calm){ A.next=1.1; G.fx.push({k:'party',x:A.mid,y:AWZ,z:0,w:A.wide}); }
  if((A.look-=dt)<0||!A.room){ A.look=.4; A.room=awardRoom(); }
  const R=A.room, ppu=Math.min(R.w/A.wide,R.h/(A.film?5.6:3.85),185), c=awardCam, dist=H/ppu/(2*Math.tan(c.fov*Math.PI/360)); c.aspect=W/H;
  c.position.set(A.mid+(calm?0:Math.sin(t*.35)*.35),2.3,AWZ+dist); c.lookAt(A.mid,A.film?2.3:1.58,AWZ); c.setViewOffset(W,H,W/2-(R.x+R.w/2),H/2-(R.y+R.h/2),W,H); c.updateProjectionMatrix();
  updateFx(dt,t); sceneNow.userData.crowd(t,G.hype); sceneNow.userData.move.forEach(f=>f(t)); $('split').hidden=true; eyes[1].on=false; drawLabels(false,c.fov);
  renderer.render(sceneNow,c);
}
