// 타격감. 공이 맞는 순간을 화면과 소리로만 강조한다. 공과 선수의 실제 계산은 건드리지 않아서 온라인에서도 어긋나지 않는다
// pow: 맞는 순간의 세기, hold: 화면에서 멈칫하는 시간, back: 실제 위치를 따라잡는 시간
const HIT={special:[1,.06],smash:[1,.065],perfect:[.75,.05],slice:[.2,.02],volley:[.25,.02],hit:[.2,.02],miss:[0,0]};
const IMP={t:9,pow:0,hold:0,back:.09,q:1,a:null,sw:null,st:0,fresh:false,ball:true,at:[0,0,0],kick:[new V3(),new V3()]};
// q: 타이밍 0 완벽, 1 좋음, 2 빗맞음
// 휴대폰 진동: 내가 친 순간에만 짧게. 안드로이드만 되고, 아이폰은 웹에서 진동을 막아 두어 설정 버튼도 보이지 않는다
const CANBUZZ=TOUCH&&typeof navigator.vibrate==='function'&&!/iPhone|iPad|iPod/.test(navigator.userAgent);
const BUZZ={slice:16,volley:18,hit:22,perfect:32,serve:32,smash:45,special:30,miss:[12,35,12],boom:70,drop:[50,40,50]}; let buzzOn=true; try{ buzzOn=localStorage.getItem('tennis-buzz')!=='0'; }catch{}
function buzz(k){ if(CANBUZZ&&buzzOn) try{ navigator.vibrate(BUZZ[k]); }catch{} }
function punch(a,q,sp=false,said=false){
  const b=G.ball, s=b.spin, kind=sp?'special':q===2?'miss':s==='smash'?'smash':s==='slice'||s==='drop'?'slice':q===0?'perfect':s==='volley'?'volley':'hit', [p,hold]=HIT[kind==='slice'&&q===0?'perfect':kind];
  showEv('h',{i:a===G.o?1:0,q,f:sp?1:0,v:G.isServe?1:0,s,w:a.swing&&[swNo(a.swing),a.swing.kind,a.swing.style||'top',r2(a.swing.z||1)]});
  Object.assign(IMP,{t:0,fresh:true,pow:p,hold,q,a,sw:a.swing,st:a.swing?.t||0,ball:!said,at:[b.x,b.y,b.z]}); sound(sp?'charge':G.isServe&&q<2?'serve':kind,a.team==='o'&&!a.me); if(a.me&&!said) buzz(a.free>G.time?'drop':!sp&&G.isServe&&q<2?'serve':kind);
}
const flare=new THREE.Sprite(new THREE.SpriteMaterial({map:paint(128,128,g=>{ g.translate(64,64); for(const [r,w,c] of [[62,13,'#ffd23c'],[50,9,'#ffffff']]){ g.fillStyle=c; g.beginPath(); for(let i=0;i<16;i++){ const a=i*Math.PI/8, k=i%2?w*1.5:i%4?r*.62:r; g.lineTo(Math.cos(a)*k,Math.sin(a)*k); } g.fill(); } }),transparent:true,depthWrite:false})); flare.visible=false; dyn.add(flare);
// 그릴 때마다 한 번. 보여 줄 공의 자리와 따라잡은 정도(0~1)를 돌려준다
function impact(dt,off){
  eyes.forEach((e,i)=>{ e.cam.position.sub(IMP.kick[i]); IMP.kick[i].set(0,0,0); });
  if(IMP.fresh) IMP.fresh=false; else IMP.t+=dt;
  if(off||!G.ball.live) IMP.t=9;
  const t=IMP.t, f=ease(clamp((t-IMP.hold)/IMP.back,0,1)), b=G.ball, k=t/.11; flare.visible=k<1&&IMP.pow>.5;
  if(flare.visible){ const [x,y,z]=IMP.at; flare.position.set(x,z+.1,y); flare.position.addScaledVector(tmpA.copy(flare.position).sub(cam.position).normalize(),.35);   // 공 바로 뒤에서 번쩍여 찌그러진 공이 보이게
    flare.scale.setScalar(IMP.pow*(IMP.a.team==='o'?1.9:1.5)*(.75+.5*ease(k))); flare.material.opacity=1-k*k; flare.material.rotation=IMP.at[0]*7; }
  return f<1&&IMP.ball?{...b,x:lerp(IMP.at[0],b.x,f),y:lerp(IMP.at[1],b.y,f),z:lerp(IMP.at[2],b.z,f)}:b;
}
// 치는 사람도 같은 만큼 멈칫했다가 따라온다
function holdPose(a,draw){
  const s=a.swing; if(a!==IMP.a||!s||s!==IMP.sw||IMP.t>=IMP.hold+IMP.back) return draw();
  const t=s.t; s.t=lerp(IMP.st,t,ease(clamp((IMP.t-IMP.hold)/IMP.back,0,1))); draw(); s.t=t;
}
// 맞는 동안 납작해졌다가, 날아가는 쪽으로 길게 늘어난다
function squash(m,b){
  const t=IMP.t-IMP.hold, p=IMP.pow; if(t>.25||p<.1) return;
  const v=Math.hypot(b.vx,b.vy,b.vz)||1, e=t<0?-.5*p:1.7*p*(1-t/.25), w=t<0?1+.45*p:1-.22*p*(1-t/.25);
  m.lookAt(m.position.x+b.vx/v,m.position.y+b.vz/v,m.position.z+b.vy/v); m.scale.set(m.scale.x*w,m.scale.y*w,m.scale.z*(1+e));
}
// 카메라가 짧게 다가가며 쿵 흔들린다. 상대가 친 공은 약하게
function kickCam(split){
  if(calm||IMP.t>.4||IMP.pow<.1) return; const i=split&&IMP.a.team==='o'?1:0, {cam:c,look:l}=eyes[i], t=IMP.t, e=(t<.03?t/.03:Math.exp((.03-t)*11))*IMP.pow*(IMP.a.me?1:.4);
  const k=IMP.kick[i].copy(l).sub(c.position).multiplyScalar(.045*e); k.x+=Math.sin(t*95)*.09*e; k.y+=Math.cos(t*110)*.13*e; c.position.add(k);
}
const blaze=()=>IMP.pow>.5&&IMP.t<.3?1-IMP.t/.3:0;
