// 명장면. 랠리를 짧게 적어 두었다가 제일 멋진 셋을 시상식 뒤 전광판에서 다시 보여 준다
const FILM={f:[],t:0,last:0,tail:-1,done:false,rev:false,best:[]}, FILM_STEP=1/20, FILM_MAX=150;
const filmReset=()=>{ FILM.best=[]; filmClear(); };
const filmClear=()=>Object.assign(FILM,{f:[],t:0,last:G.time,tail:-1,done:false,rev:false});
// 매 프레임 부른다. 판독 화면 동안은 시간이 흐르지 않은 것으로 친다
function filmTick(){
  const F=FILM, d=clamp(G.time-F.last,0,.1); F.last=G.time; if(G.phase==='review'){ F.rev=true; return; }
  if(!['toss','rally','point','final'].includes(G.phase)){ if(F.f.length||F.done) filmClear(); return; } if(F.done) return;
  const end=G.phase==='point'||G.phase==='final'; F.t+=d;
  if(end&&F.tail<0){ F.tail=F.t+.9; F.info=filmInfo(); }
  if(end&&F.t>=F.tail){ filmCut(); return; }
  if(F.f.length&&F.t-F.f[F.f.length-1].t<FILM_STEP) return; const b=G.ball;
  F.f.push({t:F.t,b:[b.x,b.y,b.z],on:b.live,sp:G.special||'',c:b.spin,a:crew().map(a=>({x:a.x,y:a.y,vx:a.vx,vy:a.vy,run:a.run,yaw:a.yaw,prep:a.prep,toss:a.toss,mood:a.mood,swing:a.swing&&{...a.swing},ready:a.ready&&{...a.ready}}))});
  if(F.f.length>FILM_MAX) F.f.shift(); if(G.special) F.ult=F.t;
}
function filmInfo(){
  const a=G.by, n=G.rally, win=a&&a.team===G.winner, ult=FILM.f.some(q=>q.sp);
  return {score:n+(win?5:0)+(ult&&win?5:0)+(FILM.rev?3:0)+(G.phase==='final'?2:0),text:`랠리 ${Math.max(1,n)}번${win?`, ${tagName(a)} ${ult?'필살샷':'결정구'}`:''}`};
}
function filmCut(){
  const F=FILM; F.done=true; if(F.f.length>14&&G.rally>0){ F.best.push({f:F.f,...F.info}); F.best.sort((a,b)=>b.score-a.score); F.best.length=Math.min(3,F.best.length); } F.f=[];
}
// ───────── 전광판 ─────────
function buildScreen(w){
  const h=w*9/16, g=new THREE.Group(), dark=M('#1d2440',{roughness:.5}), box=(x,y,z,a,b,c,m)=>{ const o=mesh(BOX1,m,x,y,z,false); o.scale.set(a,b,c); g.add(o); };
  const rt=new THREE.WebGLRenderTarget(640,360,{type:THREE.HalfFloatType,samples:TOUCH?0:4});
  box(0,h/2+.2,-.08,w+.2,h+.6,.12,dark); for(const s of [-1,1]) box(s*w*.36,-1.2,-.1,.14,2.6,.14,dark);
  const pic=mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:rt.texture}),0,h/2,0,false), bar=mesh(new THREE.PlaneGeometry(w,.36),new THREE.MeshBasicMaterial(),0,h+.21,0,false); g.add(pic,bar);
  return Object.assign(FILM,{g,rt,bar,w,i:0,at:0,wait:0,n:0}), g;
}
function filmOff(){ FILM.rt?.dispose(); FILM.bar?.material.map?.dispose(); FILM.g=FILM.rt=FILM.bar=null; }
function filmTitle(){
  const c=FILM.best[FILM.i], m=FILM.bar.material; m.map?.dispose(); m.map=paint(920,72,(g,w,h)=>{ g.fillStyle='#1d2440'; g.fillRect(0,0,w,h); g.font='44px Jua,"Noto Sans KR",sans-serif'; g.textBaseline='middle'; g.fillStyle='#ffd23c'; const a=`명장면 ${FILM.i+1}`; g.fillText(a,16,h/2+3); const x=g.measureText(a).width+38; g.fillStyle='#ffffff'; g.fillText(c.text,x,h/2+3,w-x-12); }); m.needsUpdate=true;
}
const filmCam=new THREE.PerspectiveCamera(30,16/9,.3,300);
const filmBall=(f,t)=>{ let i=f.findIndex(q=>q.t>t); if(i<0) i=f.length-1; if(i<1) i=1; const a=f[i-1], b=f[i], k=clamp((t-a.t)/(b.t-a.t||1),0,1); return [a,b,k,lerpA(a.b,b.b,k)]; };
// 시상식 인물을 잠깐 그때 자세로 돌려놓고 작은 그림으로 찍는다. 시상식 자세는 바로 뒤에 다시 잡는다
function drawFilm(dt,t){
  const F=FILM; if(!F.g) return; const f=F.best[F.i].f, end=f[f.length-1].t, from=f[0].t;
  if(!F.at){ F.at=from; filmTitle(); }
  const slow=F.at>end-2.1&&F.at<end-.8; F.at+=dt*(slow?.45:1.1);          // 마지막 한 방은 느린 화면
  if(F.at>=end){ F.at=end; if((F.wait+=dt)>.9){ F.wait=0; F.i=(F.i+1)%F.best.length; F.at=0; return; } }
  if(calm) F.at=end-1; if(F.n++%(TOUCH?3:2)) return;
  const [p,q,k,b]=filmBall(f,F.at), C=crew(), was=dyn.children.map(o=>o.visible), cup=award.cup; dyn.children.forEach(o=>o.visible=false); if(cup) cup.visible=false; const hold=C.map(a=>model(a).holder.visible);
  C.forEach((a,i)=>{
    const m=model(a), u=p.a[i], v=q.a[i], s={...a,...u,held:u.ready||a.held}; if(!u||!v) return; for(const n of ['x','y','vx','vy','run','yaw','prep']) s[n]=lerp(u[n],v[n],k);
    if(u.swing) s.swing={...u.swing,t:v.swing?.kind===u.swing.kind&&v.swing.t>u.swing.t?lerp(u.swing.t,v.swing.t,k):u.swing.t+k*FILM_STEP};
    m.g.visible=true; m.holder.visible=true; m.g.position.set(s.x,0,s.y); m.g.rotation.y=a.team==='p'?0:Math.PI; m.g.scale.setScalar(a.team==='p'?1.1:1.35);
    m.pose(s,F.at,p.on?clamp(Math.atan2(-(b[0]-s.x)*a.r,Math.max(.5,(b[1]-s.y)*a.f)),-1,1):0);
  });
  const size=p.sp==='giant'?3.4:1.5; ball.visible=spot.visible=p.on; ball.scale.setScalar(.115*size); ball.position.set(b[0],b[2]+.1*size,b[1]); spot.position.set(b[0],.035,b[1]); spot.scale.setScalar(size);
  trail.forEach((m,i)=>{ const at=F.at-(18-i)*.02; if(!(m.visible=p.on&&at>from)) return; const o=filmBall(f,at)[3]; m.position.set(o[0],o[2]+.12,o[1]); m.scale.setScalar((p.sp?.3:.15)*(i+3)/20); m.material.color.set(p.sp?ULTC[p.sp][i%2]:TRAILC[p.c]); m.material.opacity=i/18*.8; });
  filmCam.position.set(b[0]*.25,8.2,26.5); filmCam.lookAt(b[0]*.3,0,4.4);
  renderer.setRenderTarget(F.rt); renderer.render(sceneNow,filmCam); renderer.setRenderTarget(null);
  dyn.children.forEach((o,i)=>o.visible=was[i]); if(cup) cup.visible=true; C.forEach((a,i)=>model(a).holder.visible=hold[i]);
}
