// 3D 화면. 게임 좌표 (x, y, z)는 화면에서 (x, z, y)가 된다
const V3=THREE.Vector3;
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true});
renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFShadowMap;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const M=(color,o={})=>new THREE.MeshStandardMaterial({color,roughness:.6,...o});
const mesh=(geo,mat,x=0,y=0,z=0,cast=true)=>{ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.castShadow=cast; return m; };
const BALL=new THREE.SphereGeometry(1,28,20), BALL2=new THREE.SphereGeometry(1,16,12), BALL3=new THREE.SphereGeometry(1,22,14), TUBE=new THREE.CylinderGeometry(1,1,1,14), BOX1=new THREE.BoxGeometry(1,1,1);
const blob=(mat,x,y,z,a,b=a,c=a)=>{ const m=mesh(BALL,mat,x,y,z); m.scale.set(a,b,c); return m; };
function paint(w,h,fn){ const c=document.createElement('canvas'); c.width=w; c.height=h; fn(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; }
const lerpA=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t)), ease=t=>t*t*(3-2*t);

// 서로 움직이지 않는 조각들을 한 덩어리로 합친다. 모양은 그대로고 폰이 그리는 횟수만 준다. skip에 든 것과 그 아래는 건드리지 않는다
function fuse(root,skip=[],flat=false){
  root.updateMatrixWorld(true); const inv=root.matrixWorld.clone().invert(), sets=new Map(), at=new V3();
  const visit=o=>{ for(const c of o.children){ if(skip.includes(c)) continue; if(!flat) visit(c); const m=c.material;
    if(!c.isMesh||c.isInstancedMesh||c.children.length||!c.visible||Array.isArray(m)) continue;
    const k=[m.type,m.roughness,m.side,m.transparent,m.opacity,m.depthWrite,m.map?.uuid,m.emissive?.getHex(),m.emissiveIntensity,m.emissiveMap?.uuid,c.castShadow,c.receiveShadow,c.renderOrder].join(); sets.has(k)?sets.get(k).push(c):sets.set(k,[c]); } };
  visit(root);
  for(const L of sets.values()){
    if(L.length<2) continue; const pos=[], nor=[], uv=[], col=[], idx=[], mx=new THREE.Matrix4(), nm=new THREE.Matrix3(), first=L[0].material, v=new V3();
    for(const o of L){
      const s=o.getWorldScale(at), g=o.geometry===BALL&&flat?BALL3:o.geometry===BALL&&Math.max(s.x,s.y,s.z)<.1?BALL2:o.geometry, P=g.attributes.position, N=g.attributes.normal, U=g.attributes.uv, base=pos.length/3, c=o.material.color, n=g.index?g.index.count:P.count;
      mx.multiplyMatrices(inv,o.matrixWorld); nm.getNormalMatrix(mx); const back=mx.determinant()<0;
      for(let i=0;i<P.count;i++){ v.fromBufferAttribute(P,i).applyMatrix4(mx); pos.push(v.x,v.y,v.z); v.fromBufferAttribute(N,i).applyMatrix3(nm).normalize(); nor.push(v.x,v.y,v.z); col.push(c.r,c.g,c.b); if(first.map) uv.push(U.getX(i),U.getY(i)); }
      for(let i=0;i<n;i+=3) for(const j of back?[0,2,1]:[0,1,2]) idx.push(base+(g.index?g.index.getX(i+j):i+j));
    }
    const g=new THREE.BufferGeometry(), set=(k,a,n)=>g.setAttribute(k,new THREE.Float32BufferAttribute(a,n)); set('position',pos,3); set('normal',nor,3); set('color',col,3); if(first.map) set('uv',uv,2); g.setIndex(idx);
    const own=first.userData; first.userData={}; const m=first.clone(); first.userData=own; m.userData=own; m.color.set('#ffffff'); m.vertexColors=true;
    const o=new THREE.Mesh(g,m), f=L[0]; o.castShadow=f.castShadow; o.receiveShadow=f.receiveShadow; o.renderOrder=f.renderOrder; for(const q of L) q.removeFromParent(); root.add(o);
  }
  return root;
}
// 그림자를 만들지 않아도 티가 안 나는 작은 조각
function smallDark(g){ g.updateMatrixWorld(true); const at=new V3(); g.traverse(o=>{ if(o.isMesh&&!o.isInstancedMesh&&o.castShadow){ o.geometry.boundingSphere||o.geometry.computeBoundingSphere(); const v=o.getWorldScale(at); if(o.geometry.boundingSphere.radius*Math.max(v.x,v.y,v.z)<.12) o.castShadow=false; } }); }

// ───────── 라켓 ─────────
const STRINGS=paint(128,128,(g,w)=>{ g.strokeStyle='#fff'; g.lineWidth=3; for(let i=6;i<w;i+=12){ g.beginPath(); g.moveTo(i,0); g.lineTo(i,w); g.moveTo(0,i); g.lineTo(w,i); g.stroke(); } });
function buildRacket(r,look){
  const k=racketSkin(look,r), tex=k.pat>1?framePaint(k.pat,k.a,k.b):null, g=new THREE.Group(), A=M(tex?'#ffffff':k.a,{roughness:.3,map:tex}), B=M(k.b,{roughness:.3}), top=.3, cy=top+r.h; if(tex) A.userData.own=tex;
  const rod=(x1,y1,x2,y2,w,m)=>{ const t=mesh(TUBE,m,(x1+x2)/2,(y1+y2)/2,0); t.scale.set(w,Math.hypot(x2-x1,y2-y1),w); t.rotation.z=-Math.atan2(x2-x1,y2-y1); g.add(t); }, arm=k.pat===1?M(k.a,{roughness:.3}):B;
  rod(0,-.1,0,.16,.028,M(k.grip)); rod(0,-.12,0,-.09,.036,B); rod(0,.15,-r.w*.62,cy-r.h*.72,.016,arm); rod(0,.15,r.w*.62,cy-r.h*.72,.016,arm);
  const ring=mesh(new THREE.TorusGeometry(1,.13,12,64),A,0,cy,0); ring.scale.set(r.w,r.h,.17); g.add(ring);
  if(!k.pat){ const t=mesh(new THREE.TorusGeometry(1,.145,10,24,Math.PI*.5),B,0,cy,0); t.geometry.rotateZ(Math.PI*.25); t.scale.set(r.w,r.h,.18); g.add(t); }
  const flat=(map,color,w,h,n)=>{ const s=mesh(new THREE.CircleGeometry(1,32),new THREE.MeshBasicMaterial({map,color,transparent:true,side:THREE.DoubleSide,depthWrite:false}),0,cy,0,false); s.scale.set(w,h,1); s.renderOrder=n; g.add(s); };
  flat(STRINGS,k.str,r.w*.95,r.h*.95,0); if(k.logo) flat(logoPaint(k.logo),k.logoc,r.w*.95,r.w*.95,1);
  if(k.charm) g.add(buildCharm(k.charm,k)); return fuse(g);
}
// 버리는 모형의 메모리를 비운다. 같이 쓰는 도형과 그림은 남긴다
function freeParts(g){ g.removeFromParent(); g.traverse(o=>{ if(o.isMesh){ if(!SHARED.has(o.geometry)) o.geometry.dispose(); if(o.isInstancedMesh) o.dispose(); o.material.userData.own?.dispose(); o.material.dispose(); } }); }

// ───────── 캐릭터 ─────────
const HIP=.6, SHO=1.04, HEAD=1.47;
function buildHead(c){
  const h=new THREE.Group(), skin=M(c.skin), hair=M(c.hair,{roughness:.75}), dark=M('#1d1a26',{roughness:.2}), white=new THREE.MeshBasicMaterial({color:'#fff'}), deep=lightOf(c.skin)<.5;
  h.add(blob(skin,0,0,0,.34,.325,.325)); const eyes=new THREE.Group(); h.add(eyes);
  for(const s of [-1,1]){
    const e=[blob(dark,s*.125,.0,-.298,.044,.068,.03),blob(white,s*.125-.014,.028,-.326,.014,.018,.008)];
    if(c.sex) for(const [x,y,r] of [[.045,.05,.75],[.055,.025,.35]]){ const l=blob(dark,s*(.125+x),y,-.292,.026,.009,.012); l.rotation.z=s*r; e.push(l); }   // 속눈썹
    eyes.add(...e);
    const bl=blob(M(deep?'#c9604e':'#ff9a8d',{transparent:true,opacity:c.sex?.8:.6}),s*.205,-.09,-.25,.05,.03,.02); bl.castShadow=false; h.add(bl);
    h.add(blob(skin,s*.335,-.02,.01,.06,.075,.045)); const br=blob(c.style===11||lightOf(c.hair)>.95?M('#6b5140'):hair,s*.125,.112,-.3,.055,c.sex?.01:.016,.014); br.rotation.z=-s*.15; h.add(br);
  }
  // 기쁠 때는 눈이 ^^ 모양이 된다
  const glad=new THREE.Group(); glad.visible=false; h.add(glad);
  for(const s of [-1,1]) glad.add(mesh(new THREE.TorusGeometry(.055,.016,8,16,Math.PI),dark,s*.125,-.02,-.315));
  const lip=M(c.sex?'#d9465a':'#8b2f2f'); glad.add(blob(lip,0,-.125,-.3,.06,.05,.02));
  // 울 때는 눈을 꼭 감고 입을 벌린 채 눈물을 쏟는다. 처음 울 때 만든다
  let cry=null; const tears=[];
  const weep=()=>{ cry=new THREE.Group(); h.add(cry); const wet=M('#62c8ff',{transparent:true,opacity:.9,roughness:.15});
    for(const s of [-1,1]){ const e=mesh(new THREE.TorusGeometry(.055,.016,8,16,Math.PI),dark,s*.125,.02,-.315); e.rotation.z=Math.PI; const f=blob(wet,s*.14,-.12,-.3,.03,.1,.02); f.rotation.z=s*.12; cry.add(e,f); for(let k=0;k<4;k++){ const d=blob(wet,0,0,0,.03,.042,.03); d.userData={s,k}; tears.push(d); cry.add(d); } }
    cry.add(blob(M('#7a1f2b'),0,-.15,-.295,.062,.055,.02),blob(M('#ff8a8a'),0,-.178,-.302,.036,.02,.014)); };
  h.userData.face=(on,sob,t=0)=>{ glad.visible=on; eyes.visible=!on&&!sob; if(sob&&!cry) weep(); if(cry) cry.visible=!!sob;
    if(sob) for(const d of tears){ const {s,k}=d.userData, u=(t*1.3+k/4+(s>0?.12:0))%1; d.position.set(s*(.17+u*.42),.05+u*.75-u*u*1.5,-.33-u*.12); d.scale.setScalar(.034*Math.min(1,(1-u)*4)); } };
  const mouth=mesh(new THREE.TorusGeometry(.055,c.sex?.015:.012,8,16,Math.PI),lip,0,-.09,-.318); mouth.rotation.z=Math.PI; eyes.add(mouth); h.add(blob(skin,0,-.035,-.33,.03,.026,.03));
  const hat=buildHat(c.hat,c.trim==='#ffffff'?c.shirt:c.trim); if(c.hat>3&&[2,4,5,10].includes(c.style)) hat.position.y+=.09;   // 풍성한 머리 위에는 조금 높게 얹는다
  h.add(buildHair(c.style,hair,c.hat),hat,buildFace(c.face,c),buildEar(c.acc)); h.userData.parts=[eyes,glad]; return h;
}
// 제작자의 후광. 보는 쪽에서 늘 몸 뒤에 놓이고, 빛살이 천천히 돈다. 그림은 모두가 같이 쓴다
const auraMaps={};
function buildAura(i){
  const T=auraMaps[i]||=(()=>{ const rgb=i===2?['#ff6b6b','#ffb13d','#ffe45c','#62dd7c','#55c2ff','#7d8bff','#d07bff']:['#ffd23c','#ffe98a'];
    const fade=(g,l)=>{ const q=g.createRadialGradient(128,128,0,128,128,128); for(const [a,o] of l) q.addColorStop(a,`rgba(0,0,0,${o})`); g.globalCompositeOperation='destination-in'; g.fillStyle=q; g.fillRect(0,0,256,256); g.globalCompositeOperation='source-over'; };
    const rays=paint(256,256,g=>{ for(let k=0;k<14;k++){ const q=k*Math.PI/7, w=k%2?.1:.16; g.fillStyle=rgb[k%rgb.length]; g.beginPath(); g.moveTo(128,128); g.lineTo(128+Math.cos(q-w)*(k%2?100:128),128+Math.sin(q-w)*(k%2?100:128)); g.lineTo(128+Math.cos(q+w)*(k%2?100:128),128+Math.sin(q+w)*(k%2?100:128)); g.fill(); } fade(g,[[0,.9],[.45,.85],[1,0]]); });
    const glow=paint(256,256,g=>{ if(i===2&&g.createConicGradient){ const q=g.createConicGradient(0,128,128); [...rgb,rgb[0]].forEach((c,k)=>q.addColorStop(k/7,c)); g.fillStyle=q; } else g.fillStyle=rgb[0]; g.fillRect(0,0,256,256); fade(g,[[0,1],[.5,.8],[.72,.3],[1,0]]); g.strokeStyle=i===2?'#ffffff':'#fff6c8'; g.lineWidth=5; g.globalAlpha=.85; g.beginPath(); g.arc(128,128,88,0,7); g.stroke(); });
    return [rays,glow]; })(), o=new THREE.Group(), at=new V3(), eye=new V3();
  T.forEach((map,n)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false,opacity:n?.62:.8})); s.position.y=1.12; s.scale.setScalar(n?2.05:2.75); s.renderOrder=-2+n;
    s.onBeforeRender=(r,sc,cam)=>{ s.updateWorldMatrix(true,false); const e=s.matrixWorld.elements, k=s.parent.getWorldScale(at).x; at.setFromMatrixPosition(s.matrixWorld); eye.setFromMatrixPosition(cam.matrixWorld); eye.subVectors(at,eye).normalize().multiplyScalar((n?.55:.6)*k); e[12]+=eye.x; e[13]+=eye.y; e[14]+=eye.z; s.material.rotation=n?0:performance.now()*.00025; }; o.add(s); });
  return o;
}
const UP=new V3(0,1,0), tmpA=new V3(), tmpB=new V3(), tmpM=new THREE.Matrix4();
function buildPerson(look3){
  const c=bodySpec(look3), g=new THREE.Group(), body=new THREE.Group(), b=c.bulk, skin=M(c.skin), cloth=c.top===1||c.top===2?clothPaint(c.top,c.shirt):null, shirt=M(cloth?'#ffffff':c.shirt,{map:cloth}), short=M(c.short), trim=M(c.trim), sock=M('#fff'), shoe=M(c.trim==='#ffffff'?c.shirt:c.trim,{roughness:.35});
  if(cloth) shirt.userData.own=cloth;
  g.add(body);
  const torso=c.top===4?clubCoat(b):mesh(new THREE.CapsuleGeometry(.215,.24,8,24),shirt,0,.26,0); torso.scale.set(b,1,b*.82); body.add(torso);
  if(cloth){ const P=torso.geometry.attributes.position, U=torso.geometry.attributes.uv; for(let i=0;i<P.count;i++) U.setY(i,P.getY(i)/.67+.5); }   // 무늬가 늘어나지 않게 높이대로 다시 편다
  const stripe=mesh(new THREE.CylinderGeometry(.219,.219,.075,28),trim,0,.27,0); stripe.scale.set(b,1,b*.82); if(c.top) body.add(buildTop(c.top,c,shirt,b)); else body.add(stripe);
  if(c.skirt){ const k=mesh(new THREE.CylinderGeometry(.2,.33,.2,28),short,0,-.02,0); k.scale.set(b,1,b*.88); body.add(k); } else body.add(blob(short,0,.02,0,.225*b,.15,.19*b));
  if(c.aura) g.add(buildAura(c.aura));
  const neck=buildNeck(c.acc,b,[7,13].includes(c.style)?.16:0); body.add(neck);
  body.add(blob(skin,0,.5,0,.085,.1,.085));
  const head=buildHead(c); body.add(head); head.position.y=HEAD-HIP;
  // 팔다리는 통과 공 두 가지 모양뿐이라 한 번에 모아 그린다. 무늬 있는 소매만 따로 둔다
  const sticks=[], limb=(r,m)=>{ const t=mesh(TUBE,m), k=mesh(BALL2,m,0,0,0,false); if(m.map) g.add(t,k); else sticks.push([t,k]); return (p,q)=>{ tmpA.set(p[0],p[2],-p[1]); tmpB.set(q[0],q[2],-q[1]); k.position.copy(tmpB); k.scale.setScalar(r); t.position.copy(tmpA).add(tmpB).multiplyScalar(.5); tmpB.sub(tmpA); const l=tmpB.length()||.001; t.scale.set(r,l,r); t.quaternion.setFromUnitVectors(UP,tmpB.divideScalar(l)); }; };
  const s=.9+.1*b, arms=[0,1].map(()=>({slv:limb(.088*s,shirt),up:limb((c.top?.074:.062)*s,c.top?shirt:skin),lo:limb((c.top?.068:.058)*s,c.top?shirt:skin),hand:g.add(blob(skin,0,0,0,.082*s))&&g.children.at(-1)}));
  const legs=[0,1].map(()=>({th:limb(.105*s,c.skirt?skin:short),sh:limb(.07*s*(c.pants?1.18:1),c.pants?short:skin),so:limb(.078*s,sock),foot:g.add(blob(shoe,0,0,0,.095,.075,.155))&&g.children.at(-1)}));
  const bands=c.acc===3?[0,1].map(()=>limb(.075*s,M(c.trim==='#ffffff'?c.shirt:c.trim))):null;
  const bunch=(geo,l,cast)=>{ const im=new THREE.InstancedMesh(geo,M('#ffffff'),l.length); l.forEach((o,i)=>im.setColorAt(i,o.material.color)); im.castShadow=cast; im.frustumCulled=false; g.add(im); return ()=>{ l.forEach((o,i)=>{ o.updateMatrix(); im.setMatrixAt(i,o.matrix); }); im.instanceMatrix.needsUpdate=true; }; };
  const gather=[bunch(TUBE,sticks.map(s=>s[0]),true),bunch(BALL2,sticks.map(s=>s[1]),false)];
  let racket=null, rid=-1; const holder=new THREE.Group(); g.add(holder);
  const api={g,head,holder,setRacket(i){ if(i===rid) return; rid=i; if(racket) freeParts(racket); racket=buildRacket(RACKETS[i],look3); racket.scale.setScalar(1.25); holder.add(racket); },
    // a: 게임의 선수 상태, look: 바라볼 방향(라디안), t: 시간
    pose(a,t,look=0){
      const po=poseOf(a,t); head.userData.face(!!po.glad,po.sob,t);
      const sp=Math.hypot(a.vx,a.vy), amp=clamp(sp/6,0,1), r=a.r, f=a.f;
      const idle=a.swing?0:Math.sin(t*5)*.018, bob=Math.abs(Math.sin(a.run))*amp*.07+idle+(po.jump||0), sm=sp>.3?a.vx*r/sp:0, fm=sp>.3?a.vy*f/sp:0;
      if(neck.userData.cape) neck.userData.cape.rotation.x=.1+amp*.5+Math.sin(t*(4+amp*8))*(.03+amp*.06);
      const lean=clamp(a.vx*r/36,-.18,.18);
      body.position.set(0,HIP+bob-.02,0); body.rotation.set((po.bow||0)-amp*Math.max(0,fm)*.18,po.turn,-lean+(po.sway||0)); g.rotation.y+=(po.spin||0)-(po.yaw||0); 
      head.rotation.set(po.nod||0,clamp(look*(po.yaw===undefined?1:.35)-po.turn,-1.1,1.1),0);
      const ct=Math.cos(po.turn), st=Math.sin(po.turn), sh=k=>[k*.2*b*ct+lean*.45,k*.2*b*st,SHO+bob];
      [[-1,po.off],[1,po.hand]].forEach(([k,h],i)=>{ const p=sh(k), q=[h[0],h[1],h[2]], m=lerpA(p,q,.5); m[2]-=.1-(po.el||0)*.6; m[0]+=k*(.07+(po.el||0)); const A=arms[i]; A.slv(lerpA(p,m,.8),p); A.up(p,m); A.lo(m,q); if(bands) bands[i](lerpA(m,q,.5),lerpA(m,q,.72)); A.hand.position.set(q[0],q[2],-q[1]); });
      [-1,1].forEach((k,i)=>{ const ph=a.run+(i?Math.PI:0), w=Math.sin(ph)*amp, up=Math.max(0,Math.cos(ph))*amp*.24, wide=a.swing?.28:.17, step=a.swing&&a.swing.kind!=='serve'?k*(a.swing.kind==='fore'?-1:1)*.14:0;
        const foot=[k*wide*b+w*sm*.38,w*fm*.42+step,.075+up+(po.jump||0)], hip=[k*.105*b,0,HIP-.03+bob], kn=[(hip[0]+foot[0])/2+k*.03,(hip[1]+foot[1])/2+.09,(hip[2]+foot[2])/2+.02], L=legs[i];
        L.th(hip,lerpA(hip,kn,c.skirt?1:.85)); L.sh(kn,foot); L.so(lerpA(foot,kn,.45),foot); L.foot.position.set(foot[0],foot[2],-foot[1]-.045); });
      const y=tmpA.set(po.dir[0],po.dir[2],-po.dir[1]).normalize().clone(), z=new V3(0,0,-1); z.addScaledVector(y,-z.dot(y)); if(z.length()<.35){ z.set(0,1,0); z.addScaledVector(y,-z.dot(y)); } z.normalize();
      holder.quaternion.setFromRotationMatrix(tmpM.makeBasis(new V3().crossVectors(y,z),y,z)); holder.position.set(po.hand[0],po.hand[2],-po.hand[1]); gather.forEach(f=>f());
    }};
  smallDark(g); { const [eyes,glad]=head.userData.parts; fuse(eyes); fuse(glad); fuse(head,[eyes,glad]); const cape=neck.userData.cape; fuse(body,[head,cape]); if(cape) fuse(cape); }
  api.setRacket(0); smallDark(holder);
  return api;
}
// 자세: 라켓 손, 라켓 방향, 반대 손 [옆, 앞, 높이]
// 준비 자세에서는 반대 손과 몸이 공을 보낼 쪽을 가리킨다. 치는 순간만 몸을 조금 풀어 라켓이 공에 닿게 한다
function poseOf(a,t){
  if(a.mood||!(a.swing||a.toss||a.prep>0)) return basePose(a,t);
  const s=a.swing, p=basePose(a,t), k=a.prep||0; if(a.ready) a.held=a.ready;
  if(!s&&!a.toss&&k>0&&a.held){
    const h=a.held, q=basePose({...a,swing:{...h,t:0}},t), e=ease(k); if(h.kind==='fore'&&h.style!=='smash') q.off=[-.12,.62,1.16];
    for(const n of ['hand','dir','off']) p[n]=lerpA(p[n],q[n],e); for(const n of ['turn','bow','nod','jump']) p[n]=lerp(p[n]||0,q[n]||0,e);
    p.bow+=h.far*.2*e; p.jump-=.05*e;                             // 로브는 뒤로 젖히고, 드롭샷은 앞으로 숙인다
  }
  if(!s||s.t<CONTACT) p.turn*=.45;
  p.yaw=(a.yaw||0)*(s?1-.5*clamp(1-Math.abs(s.t-CONTACT)/.1,0,1):1); return p;
}
function basePose(a,t){
  const s=a.swing;
  if(a.mood==='heart'){ const w=Math.sin(t*4); return {glad:true,hand:[.05,.06,2.0],dir:[.75,0,.65],off:[-.05,.06,2.0],el:.3,turn:0,nod:.05,sway:w*.12,jump:Math.abs(w)*.05}; }   // 머리 위로 큰 하트
  if(a.mood==='cheer') return cheerPose(CHEERS[(a.ult||0)%6],t);
  if(a.mood==='ult') return ultPose(a.k);
  if(a.mood==='champ'){ const j=Math.abs(Math.sin(t*5))*.1, w=Math.sin(t*10); return {glad:true,hand:[.5,.12,1.58+j],dir:[0,0,1],off:[-.5,.06,1.42+w*.1],turn:0,nod:.06,jump:j}; }   // 트로피 들고 손 흔들기
  if(a.mood==='cry'){ const s=Math.abs(Math.sin(t*7))*.035, w=Math.sin(t*9)*.025; return {sob:true,hand:[.25+w,.42,1.3-s],dir:[0,0,1],off:[-.25+w,.42,1.3-s],turn:0,bow:-.14,nod:-.05,jump:-.03-s,sway:Math.sin(t*2)*.05}; }                    // 눈가를 비비며 훌쩍
  if(a.mood==='wail'){ const s=Math.abs(Math.sin(t*6))*.04; return {sob:true,hand:[.36,.16,.72-s],dir:[0,0,1],off:[-.36,.16,.72-s],turn:0,bow:.08,nod:.2+s*2,jump:-.02-s,sway:Math.sin(t*3)*.07}; }                                                  // 고개 들고 엉엉
  if(a.mood==='sad') return {hand:[.3,.12,.62],dir:[.12,.35,-.8],off:[-.3,.12,.6],turn:0,bow:-.22,nod:-.45};
  if(a.mood==='pose'){ const w=Math.sin(t*3)*.03; return {hand:[.42,.2,1.0+w],dir:[.35,.12,1],off:[-.33,.02,.72],turn:-.12}; }
  if(a.toss) return {hand:[.36,-.22,1.2],dir:[.1,-.45,.75],off:[-.15,.35,1.62],turn:-.5,nod:.3};
  if(!s){ const b=Math.sin(t*5)*.02; return {hand:[.13,.4,.86+b],dir:[-.45,.35,.75],off:[-.08,.42,.95+b],turn:0}; }
  if(s.style==='smash'&&s.t<CONTACT){ const k=ease(s.t/CONTACT); return {hand:lerpA([.35,-.3,1.3],[.22,.15,1.68],k),dir:lerpA([.1,-.6,-.3],[.05,.2,1],k),off:lerpA([-.2,.3,1.65],[-.3,.25,1.1],k),turn:-.4*(1-k),jump:.22*k,nod:.3}; }
  if(s.style==='slice'||s.style==='volley'){                    // 깎기: 위에서 아래로, 발리: 짧게 밀기
    const v=s.style==='volley', u=s.t<CONTACT?ease(s.t/CONTACT)*.5:.5+.5*ease(clamp((s.t-CONTACT)/.2,0,1)), fo=s.kind==='fore';
    const ang=v?(fo?lerp(-.35,1.05,u):lerp(3.5,2.1,u)):(fo?lerp(-1.1,1.5,u):lerp(4.3,1.7,u)), c=Math.cos(ang), n=Math.sin(ang);
    const z=v?clamp(s.z-.15,.55,1.4):u<.5?lerp(1.5,clamp(s.z,.4,1.45),u*2):lerp(clamp(s.z,.4,1.45),.55,(u-.5)*2), rad=v?.5+.12*Math.sin(u*Math.PI):.56;
    return {hand:[c*rad,n*rad+.1,z],dir:[c,n,v?.55:lerp(.8,-.25,u)],off:fo?[-.42,.25,1.1]:[-.15+.5*u,-.25*u+.2,1.1],turn:(fo?u-.5:.5-u)*(v?.5:.9),bow:s.z<.7?-.2:-.06};
  }
  if(s.kind==='serve'||s.style==='smash'){ const k=ease(clamp((s.t-CONTACT)/.3,0,1)); return {hand:lerpA([.22,.15,1.68],[-.25,.5,.7],k),dir:lerpA([.05,.2,1],[-.4,.5,-.7],k),off:[-.3,.2,.9],turn:.4*k,jump:.14*(1-k)}; }
  const u=s.t<CONTACT?ease(s.t/CONTACT)*.45:.45+.55*ease(clamp((s.t-CONTACT)/.22,0,1));
  const ang=s.kind==='fore'?lerp(-1.5,2.5,u):lerp(4.5,.35,u), z=u<.45?lerp(.8,s.z,u/.45):lerp(s.z,1.45,(u-.45)/.55);
  const c=Math.cos(ang), n=Math.sin(ang), hand=[c*.56,n*.56+.1,clamp(z,.5,1.45)], dir=[c,n,clamp(z-.95,-.5,.6)];
  return {hand,dir,off:s.kind==='back'?[hand[0]+dir[0]*.1,hand[1]+dir[1]*.1,hand[2]]:[-.4,.3,1.05],turn:(s.kind==='fore'?u-.45:.45-u)*1.2};
}

// 득점 세리머니. 고른 필살샷에 따라 다르다
const CHEERS=['haru','mina','dan','sora','gom','tori'];
function cheerPose(id,t){
  const b=Math.abs(Math.sin(t*6)), w=Math.sin(t*6), o={glad:true,turn:0,nod:.08};
  if(id==='haru') return {...o,hand:[.32,.12,1.2+b*.5],dir:[.15,.1,1],off:[-.26,.3,1.0-b*.12],jump:b*.16,sway:-.08};                                  // 주먹 불끈
  if(id==='mina'){ const j=Math.abs(Math.sin(t*3))*.24; return {...o,hand:[.6,.0,1.3],dir:[.8,0,.5],off:[-.6,0,1.35],jump:j,spin:ease(t*3/Math.PI%1)*Math.PI*2}; }  // 빙글 점프
  if(id==='dan') return {...o,hand:[.5,.06,1.32+b*.05],dir:[-.15,.1,1],off:[-.5,.06,1.36+b*.05],bow:.1,sway:Math.sin(t*3)*.12,jump:-.05*b};                 // 알통 자랑
  if(id==='sora') return {...o,hand:[.1+b*.12,.34,1.15],dir:[.5,.1,1],off:[-.1-b*.12,.34,1.15],sway:w*.16,jump:b*.06,nod:0};                              // 짝짝 박수
  if(id==='gom') return {...o,hand:[.5,.1,1.2+w*.4],dir:[.3,.1,1],off:[-.5,.1,1.2-w*.4],sway:w*.26,turn:w*.35,jump:b*.05};                               // 엉덩이춤
  return {...o,hand:[.3,.05,1.6],dir:[.2,0,1],off:[-.3,.05,1.6],jump:Math.abs(Math.sin(t*7.5))*.42,sway:Math.sin(t*3.75)*.1};                             // 깡총깡총
}
// 필살샷 컷신 자세. k: 0 기 모으기 → 1 라켓 치켜들기
function ultPose(k){
  const u=ease(clamp((k-.5)/.18,0,1)), sh=(1-u)*Math.sin(k*160)*.012;
  return {hand:lerpA([.5+sh,-.1,.75],[.42,.1,1.68],u),dir:lerpA([.7,-.4,-.2],[.35,.1,1],u),off:lerpA([-.42+sh,.3,.95],[-.5,.05,.72],u),turn:lerp(-.35,.12,u),bow:lerp(-.16,.1,u),jump:lerp(-.09,.05,u),nod:lerp(-.12,.1,u)};
}

// ───────── 코트 6종 ─────────
const THEMES=[
  {sky:['#3aa7ee','#aee4ff','#fff1cf'],sun:'#fff0d0',sunI:2.6,hemi:['#d6f0ff','#e0885a',1.5],court:'#ee7c42',edge:'#d9683a',wall:'#0f7a5c',wall2:'#ffffff',far:'#7cc36b',seat:['#ffe9c2','#ffd48a']},
  {sky:['#140f3d','#43298a','#e0568f'],sun:'#dcd6ff',sunI:2.2,hemi:['#d9d0ff','#8a62b8',1.9],court:'#0fa894',edge:'#3a2f9c',wall:'#1b1450',wall2:'#ffd84a',far:'#251a5e',seat:['#4a3aa8','#3b2d8e']},
  {sky:['#3b8fd8','#9fd0f0','#eaf4f6'],sun:'#fff3da',sunI:2.6,hemi:['#e0f0ff','#a3ad84',1.5],court:'#8ea56c',edge:'#8ea56c',wall:'#171d26',wall2:'#20262f',far:'#7f8f62',seat:['#f1f1ec','#dfe0da']},
  {sky:['#3f9fe6','#b4e0fb','#f4f8f2'],sun:'#fff6e0',sunI:2.7,hemi:['#e2f2ff','#9dbb96',1.5],court:'#1f57bd',edge:'#5b9560',wall:'#171d26',wall2:'#20262f',far:'#8d9a6e',seat:['#f1f1ec','#dfe0da']},
  {sky:['#3b3331','#4d4442','#5a5250'],sun:'#fff4e2',sunI:2.3,hemi:['#fffaf0','#d8c6ae',2],court:'#ea6236',edge:'#6faea5',wall:'#2d5a6b',wall2:'#3b5560',far:'#3a3635',seat:['#b9bcb9','#a9adaa']},
  {sky:['#05060a','#0b0d16','#141828'],sun:'#ffffff',sunI:2.9,hemi:['#eaf0ff','#4a5064',1.5],court:'#2c2f38',edge:'#16181e',wall:'#0b0c11',wall2:'#f2f4f8',far:'#0b0c10',seat:['#1b1e28','#15171f']}];
const seedRand=n=>()=>(n=(n*16807)%2147483647)/2147483647;
const scenes=[];
// 밤 코트: 조명이 바닥에 둥글게 고이고, 벽 위 네온이 바닥에 비친다
function nightGlow(add,paint){
  const spot=paint(128,128,g=>{ const k=g.createRadialGradient(64,64,0,64,64,64); k.addColorStop(0,'rgba(255,255,255,.95)'); k.addColorStop(.45,'rgba(255,255,255,.4)'); k.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=k; g.fillRect(0,0,128,128); });
  const pool=(w,d,c,o,x,z)=>{ const m=add(mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:spot,color:c,transparent:true,opacity:o,depthWrite:false,blending:THREE.AdditiveBlending}),x,.02,z,false)); m.rotation.x=-Math.PI/2; };
  for(const x of [-4.5,4.5]) for(const z of [-7.5,7.5]) pool(13,15,'#c9fff0',.24,x,z);
  for(const [x,c] of [[-12.9,'#ff5fc0'],[12.9,'#48e0ff']]){ pool(7,40,c,.6,x,-3); const l=add(mesh(BOX1,new THREE.MeshBasicMaterial({color:c}),x*1.083,1.58,-3.2,false)); l.scale.set(.16,.12,30); }
  pool(34,6,'#ffd84a',.42,0,-16.6); const b=add(mesh(BOX1,new THREE.MeshBasicMaterial({color:'#ffe27a'}),0,1.58,-18.02,false)); b.scale.set(28.4,.12,.16);
  // 관중석 위로 늘어진 꼬마전구
  for(const [x0,z0,x1,z1,n] of [[-19,-23,0,-23,15],[0,-23,19,-23,15],[-19,-23,-19,4,20],[19,-23,19,4,20]]) for(let k=0;k<=n;k++){ const u=k/n, m=add(mesh(BOX1,new THREE.MeshBasicMaterial({color:['#ffe08a','#ff9bd0','#8fe6ff'][k%3]}),x0+(x1-x0)*u,8.6-Math.sin(u*Math.PI)*1.9,z0+(z1-z0)*u,false)); m.scale.setScalar(.24); m.rotation.set(.6,.6,0); }
}
// 블랙 아레나: 검은 코트만 조명으로 비추고, 둘레는 빨강 팀과 파랑 팀 색 LED 띠
function arena(T,add,box,paint,R,sc){
  const q=Math.PI/2, RED='#ff4438', BLUE='#2f9bff', B=(...a)=>{ const m=box(...a); m.castShadow=false; return m; }, lit=(c,w,h,d,x,y,z)=>{ const m=add(mesh(BOX1,new THREE.MeshBasicMaterial({color:c}),x,y,z,false)); m.scale.set(w,h,d); return m; };
  const face=(w,h,o,x,y,z,ry=0,rx=0)=>{ const m=add(mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial(o),x,y,z,false)); m.rotation.order='YXZ'; m.rotation.set(rx,ry,0); return m; };
  const ADD={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending};
  // LED 광고 띠
  const led=(a,b,n)=>paint(2048,104,(g,w,h)=>{ const k=g.createLinearGradient(0,0,w,0); k.addColorStop(0,a); k.addColorStop(.5,'#10121a'); k.addColorStop(1,b); g.fillStyle=k; g.fillRect(0,0,w,h); g.fillStyle='#00000030'; for(let y=0;y<h;y+=4) g.fillRect(0,y,w,1.5); g.fillStyle='#ffffff'; g.font='60px Jua,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; for(let j=0;j<n;j++) g.fillText(['스매시 테니스','SMASH','블랙 아레나'][j%3],w*(j+.5)/n,h*.53); g.fillStyle='#ffffff66'; g.fillRect(0,0,w,4); });
  const ribbon=(w,map,x,z,ry)=>{ face(w,1.5,{map,color:'#8a8a8a'},x,.75,z,ry); };   // 눈부시지 않게 밝기를 낮춘다
  ribbon(28.4,led(RED,BLUE,5),0,-18.1,0); ribbon(30,led(RED,RED,5),-14.2,-3.2,q); ribbon(30,led(BLUE,BLUE,5),14.2,-3.2,-q); ribbon(40,led(BLUE,RED,7),0,20.5,Math.PI);
  B(28.7,1.5,.2,T.wall,0,.75,-18.25); for(const s of [-1,1]) B(.2,1.5,30,T.wall,s*14.35,.75,-3.2);
  // 바닥에 비친 LED 빛과 천장 조명이 고인 자리
  const spot=paint(128,128,g=>{ const k=g.createRadialGradient(64,64,0,64,64,64); k.addColorStop(0,'rgba(255,255,255,.95)'); k.addColorStop(.5,'rgba(255,255,255,.42)'); k.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=k; g.fillRect(0,0,128,128); });
  const pool=(w,d,color,opacity,x,z)=>face(w,d,{map:spot,color,opacity,...ADD},x,.02,z,0,-q);
  pool(6,38,RED,.24,-13.2,-3); pool(6,38,BLUE,.24,13.2,-3); pool(15,4,RED,.17,-8,-17); pool(15,4,BLUE,.17,8,-17); pool(19,34,'#cdd8ff',.24,0,0);
  // 위층 관중석: 어둠 속에서 반짝이는 휴대폰 불빛
  const dark=paint(1024,256,(g,w,h)=>{ const k=g.createLinearGradient(0,0,0,h); k.addColorStop(0,'#04050a'); k.addColorStop(1,'#171a28'); g.fillStyle=k; g.fillRect(0,0,w,h); for(let y=14;y<h;y+=17) for(let x=(y%2)*6;x<w;x+=12){ const u=.25+.75*y/h; g.globalAlpha=(.25+R()*.35)*u; g.fillStyle=['#5a6080','#7a5560','#4f6a8c','#6d6a7c'][R()*4|0]; g.beginPath(); g.arc(x+R()*3,y+R()*3,4.2,0,7); g.fill(); } for(let j=0;j<150;j++){ g.globalAlpha=.5+R()*.5; g.fillStyle=['#ffffff','#dff0ff','#fff2cf'][R()*3|0]; g.beginPath(); g.arc(R()*w,R()*h,1+R()*1.4,0,7); g.fill(); } });
  face(64,16,{map:dark},0,11.6,-29.5,0,.5); for(const s of [-1,1]) face(64,16,{map:dark},s*25.5,11,-4,-s*q,.5); face(64,20,{map:dark},0,9.5,27,Math.PI,.3);
  { const r='#8f2a24', b='#1f5f9c'; lit(r,17,.12,.1,-8.5,5.35,-24.6); lit(b,17,.12,.1,8.5,5.35,-24.6); lit(r,.1,.12,30,-19.4,4.6,-4.5); lit(b,.1,.12,30,19.4,4.6,-4.5); }
  // 매달린 큰 화면
  const scr=paint(1024,300,(g,w,h)=>{ g.fillStyle='#0a0c14'; g.fillRect(0,0,w,h); let k=g.createLinearGradient(0,0,w*.5,0); k.addColorStop(0,RED); k.addColorStop(1,'#ff443800'); g.fillStyle=k; g.fillRect(0,0,w/2,h); k=g.createLinearGradient(w,0,w*.5,0); k.addColorStop(0,BLUE); k.addColorStop(1,'#2f9bff00'); g.fillStyle=k; g.fillRect(w/2,0,w/2,h); g.fillStyle='#ffffff'; g.textAlign='center'; g.textBaseline='middle'; g.font='118px Jua,sans-serif'; g.fillText('스매시 테니스',w/2,h*.42); g.font='46px Jua,sans-serif'; g.fillText('BLACK ARENA',w/2,h*.8); });
  B(15.4,4.7,.5,'#0c0e14',0,8.4,-23.7); face(15,4.4,{map:scr,color:'#9a9a9a'},0,8.4,-23.4);
  // 천장 트러스와 조명
  for(const z of [-16,-5,6]){ for(const y of [13,13.9]) B(36,.12,.12,'#3a3f4e',0,y,z); for(let x=-17;x<18;x+=2) B(.08,1.15,.08,'#3a3f4e',x,13.45,z).rotation.z=(x%4?-1:1)*.9; for(let x=-14;x<15;x+=4){ B(.7,.5,.5,'#14161d',x,12.6,z); lit('#f6f9ff',.5,.08,.38,x,12.32,z); } }
  for(const s of [-1,1]) B(.14,.14,40,'#3a3f4e',s*16,13.4,-4);
  // 천천히 움직이는 빛줄기. 공을 가리지 않게 코트 뒤쪽과 옆에만 둔다
  const ray=paint(8,128,(g,w,h)=>{ const k=g.createLinearGradient(0,0,0,h); k.addColorStop(0,'rgba(255,255,255,.9)'); k.addColorStop(.5,'rgba(255,255,255,.28)'); k.addColorStop(1,'rgba(255,255,255,0)'); g.fillStyle=k; g.fillRect(0,0,w,h); }), cone=new THREE.CylinderGeometry(.12,1.5,15,18,1,true); cone.translate(0,-7.5,0);
  [[-13,-16,RED],[-8,-17,'#ffffff'],[-3.5,-17,RED],[3.5,-17,BLUE],[8,-17,'#ffffff'],[13,-16,BLUE],[-15,-5,RED],[15,-5,BLUE]].forEach(([x,z,c],j)=>{ const g=add(new THREE.Group()), m=mesh(cone,new THREE.MeshBasicMaterial({map:ray,color:c,opacity:.2,side:THREE.DoubleSide,...ADD}),0,0,0,false); g.add(m); g.position.set(x,12.5,z); sc.userData.move.push(t=>g.rotation.set(-.12+Math.sin(t*.5+j)*.12,0,-Math.sign(x)*.1+Math.sin(t*.37+j*1.7)*.26)); });
  // 팀 소파와 작은 탁자
  for(const [s,c] of [[-1,'#c8342b'],[1,'#1f6fc4']]){ B(.95,.45,3.5,c,s*10.5,.42,-7.6); B(.3,.85,3.5,c,s*11,.75,-7.6); for(const z of [-9.4,-5.8]) B(.95,.62,.3,c,s*10.5,.55,z); B(.6,.4,.6,'#f2f4f8',s*10.4,.2,-4.9); B(.16,.36,.16,'#8fe6ff',s*10.4,.58,-4.9); }
  // 바닥 큰 글씨
  const mark=paint(1024,256,(g,w,h)=>{ g.fillStyle='#ffffff'; g.font='italic 210px Jua,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.letterSpacing='34px'; g.fillText('SMASH',w/2,h/2+10); });
  for(const s of [1,-1]){ const m=add(mesh(new THREE.PlaneGeometry(10.4,2.6),new THREE.MeshBasicMaterial({map:mark,transparent:true,opacity:.38,depthWrite:false}),0,.03,s*14.7,false)); m.rotation.set(-q,0,s>0?0:Math.PI); }
}
// 실내 코트의 벽과 지붕. 안쪽 면만 그려서, 카메라가 벽 뒤에 있어도 벽이 앞을 가리지 않는다
const HALL={x:12,z:21,eave:7.4,top:12.4};
function hall(T,add,box,paint,R){
  const {x:X,z:Z,eave:E,top:H}=HALL, q=Math.PI/2, steel='#f4efe4', B=(...a)=>{ const m=box(...a); m.castShadow=false; return m; };
  const face=(w,h,map,x,y,z,ry=0)=>{ const m=add(mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}),x,y,z,false)); m.rotation.y=ry; return m; };
  // 등불 자리마다 벽이 환해지는 그림
  const glow=(g,x,y,r,a)=>{ const k=g.createRadialGradient(x,y,0,x,y,r); k.addColorStop(0,`rgba(255,244,220,${a})`); k.addColorStop(1,'rgba(255,244,220,0)'); g.fillStyle=k; g.fillRect(x-r,y-r,r*2,r*2); };
  const leaf=['#5fae5c','#7cc36b','#4a9a55','#93cf7a'], flagC=['#ff5a4d','#ffd23c','#36b3ff','#3ccf8e','#ff8fc0','#8c6bf0'];
  const side=right=>paint(2048,360,(g,w,h)=>{
    const k=g.createLinearGradient(0,0,0,h); k.addColorStop(0,'#fff3dc'); k.addColorStop(1,'#f0dcba'); g.fillStyle=k; g.fillRect(0,0,w,h);
    g.fillStyle='#c98f5a'; g.fillRect(0,h*.86,w,h*.14); g.fillStyle='#00000012'; for(let x=0;x<w;x+=24) g.fillRect(x,h*.86,3,h*.14); g.fillStyle='#ffffff'; g.fillRect(0,h*.845,w,7);
    for(let n=0;n<6;n++) glow(g,w*(n+.5)/6,h*.06,190,.7);
    // 창밖의 하늘과 나무
    for(let n=0;n<6;n++){ const x0=w*n/6+40, W=w/6-80, y0=h*.4, V=h*.42; g.fillStyle='#ffffff'; g.fillRect(x0-8,y0-8,W+16,V+16); g.save(); g.beginPath(); g.rect(x0,y0,W,V); g.clip();
      const v=g.createLinearGradient(0,y0,0,y0+V); v.addColorStop(0,'#7cc8f6'); v.addColorStop(.75,'#dff4ff'); g.fillStyle=v; g.fillRect(x0,y0,W,V);
      g.fillStyle='#ffffffdd'; for(let j=0;j<4;j++){ g.beginPath(); g.ellipse(x0+R()*W,y0+V*(.15+R()*.25),22+R()*26,8+R()*7,0,0,7); g.fill(); }
      for(let j=0;j<16;j++){ g.fillStyle=leaf[R()*4|0]; g.beginPath(); g.arc(x0+R()*W,y0+V*(.78+R()*.3),20+R()*26,0,7); g.fill(); }
      g.restore(); g.fillStyle='#ffffff'; for(let j=1;j<5;j++) g.fillRect(x0+j*W/5-3,y0,6,V); g.fillRect(x0,y0+V*.34,W,5); }
    // 벽 위쪽 색깔 깃발 줄
    for(let x=0,j=right?3:0;x<w;x+=32,j++){ const y=h*.19+Math.abs(Math.sin(x/w*6*Math.PI))*16; g.fillStyle=flagC[j%6]; g.beginPath(); g.moveTo(x+2,y); g.lineTo(x+30,y); g.lineTo(x+16,y+32); g.fill(); }
  });
  face(Z*2,E,side(false),-X,E/2,0,q); face(Z*2,E,side(true),X,E/2,0,-q);
  // 앞뒤 벽: 위층 창, 문, 비상구 표시, 시계, 응원 글씨
  const gable=sign=>paint(1024,530,(g,w,h)=>{ const U=w/(X*2), Y=v=>h-v*U;
    const k=g.createLinearGradient(0,0,0,h); k.addColorStop(0,'#ffeecb'); k.addColorStop(1,'#f3e0bf'); g.fillStyle=k; g.fillRect(0,0,w,h); g.fillStyle='#00000014'; for(let x=0;x<w;x+=64) g.fillRect(x,0,3,h); g.fillStyle='#c98f5a'; g.fillRect(0,Y(1.04),w,h); g.fillStyle='#00000012'; for(let x=0;x<w;x+=14) g.fillRect(x,Y(1.04),2,h); g.fillStyle='#ffffff'; g.fillRect(0,Y(1.14),w,5); g.fillRect(0,Y(7.4),w,5);
    for(let x=0,j=0;x<w;x+=26,j++){ const y=Y(7.25)+Math.abs(Math.sin(x/w*4*Math.PI))*18; g.fillStyle=flagC[j%6]; g.beginPath(); g.moveTo(x+2,y); g.lineTo(x+24,y); g.lineTo(x+13,y+26); g.fill(); }
    glow(g,w*.2,Y(6.6),170,.6); glow(g,w*.8,Y(6.6),170,.6);
    if(!sign) return;
    const win=(x,y,W,V,c)=>{ g.fillStyle='#ffffff'; g.fillRect(w/2+x*U-4,Y(y+V)-4,W*U+8,V*U+8); g.fillStyle=c; g.fillRect(w/2+x*U,Y(y+V),W*U,V*U); g.fillStyle='#ffffff'; g.fillRect(w/2+(x+W/2)*U-2,Y(y+V),4,V*U); };
    win(-4.8,3.9,3,1.9,'#8a6a4c'); glow(g,w/2-3.3*U,Y(5),60,.6); win(-6.6,8.2,2.4,.8,'#4aa3e8'); win(-4.6,0,2.2,2.4,'#3b7f92'); g.fillStyle='#c9a06a'; g.fillRect(w/2-2.1*U,Y(2.3),1.1*U,2.3*U); g.fillStyle='#2fbf6a'; g.fillRect(w/2-1.95*U,Y(2.85),.8*U,.36*U);
    g.fillStyle='#ffffff'; g.beginPath(); g.arc(w/2-7.3*U,Y(2.4),.34*U,0,7); g.fill(); g.strokeStyle='#33373a'; g.lineWidth=2.5; g.stroke(); g.beginPath(); g.moveTo(w/2-7.3*U,Y(2.62)); g.lineTo(w/2-7.3*U,Y(2.4)); g.lineTo(w/2-7.12*U,Y(2.32)); g.stroke();
    g.fillStyle='#2f8f9e'; g.beginPath(); g.roundRect(w/2+.6*U,Y(5.9),8.2*U,1.7*U,14); g.fill(); g.fillStyle='#ffffff'; g.font='50px Jua,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('스매시 테니스',w/2+4.7*U,Y(5.02));
  });
  face(X*2,H,gable(true),0,H/2,-Z); face(X*2,H,gable(false),0,H/2,Z,Math.PI);
  // 지붕판과 철골
  const tilt=Math.atan2(H-E,X), len=Math.hypot(H-E,X), sheet=paint(256,1024,(g,w,h)=>{ const k=g.createLinearGradient(0,0,w,0); k.addColorStop(0,'#d9a871'); k.addColorStop(.5,'#cf9a61'); k.addColorStop(1,'#deb07a'); g.fillStyle=k; g.fillRect(0,0,w,h); g.fillStyle='#8a552a22'; for(let y=0;y<h;y+=17) g.fillRect(0,y,w,3); for(let n=0;n<6;n++){ const y=h*(n+.5)/6-34; g.fillStyle='#ffffff'; g.fillRect(w*.24,y-4,w*.52,76); g.fillStyle='#9ddcff'; g.fillRect(w*.26,y,w*.48,68); g.fillStyle='#ffffffbb'; g.beginPath(); g.ellipse(w*(.36+R()*.25),y+34,26,13,0,0,7); g.fill(); g.fillStyle='#ffffff'; g.fillRect(w*.5-2,y,4,68); } });
  for(const s of [-1,1]){
    const m=face(len,Z*2,sheet,s*X/2,(E+H)/2,0); m.rotation.order='ZXY'; m.rotation.set(q,0,-s*tilt);
    for(let n=0;n<=6;n++){ const u=n/6; B(.12,.16,Z*2,'#f4efe4',s*X*(1-u),E+(H-E)*u-.14,0); }
    for(let n=0;n<=6;n++){ const z=-Z+.2+n*(Z*2-.4)/6; B(.34,E,.4,steel,s*(X-.17),E/2,z); B(len,.5,.26,steel,s*X/2,(E+H)/2-.42,z).rotation.z=-s*tilt; B(1.5,.34,.3,steel,s*.7,H-.98,z).rotation.z=-s*tilt*.5;
      if(n<6){ const c=z+(Z*2-.4)/12; B(.5,.16,1.1,'#3a3d40',s*(X-.75),E-.35,c); const l=add(mesh(BOX1,new THREE.MeshBasicMaterial({color:'#fffdf2'}),s*(X-.78),E-.46,c,false)); l.scale.set(.42,.08,1); } }
    B(.14,.14,Z*2,steel,s*(X-.3),3.9,0);
  }
  // 등불 둘레의 빛무리
  const halo=new THREE.SpriteMaterial({map:paint(128,128,g=>glow(g,64,64,64,.95)),transparent:true,depthWrite:false}); for(const s of [-1,1]) for(let n=0;n<6;n++){ const o=add(new THREE.Sprite(halo)); o.position.set(s*(X-.8),E-.5,-Z+.2+(n+.5)*(Z*2-.4)/6); o.scale.setScalar(2.6); }
  // 긴 의자, 파란 의자, 에어컨, 공 바구니
  const bench=(x,z)=>{ B(.7,.1,2.4,'#d5d7d3',x,.55,z); for(const d of [-.9,.9]) B(.6,.55,.12,'#8e9290',x,.27,z+d); };
  bench(-11,-9); bench(-11,4.8); bench(11,-10); bench(11,-2.1); bench(11,4.8); for(const z of [-5.2,-4.4,-3.6]){ B(.6,.1,.66,'#2f7fe0',-11,.55,z); B(.1,.7,.66,'#2f7fe0',-11.3,.9,z); B(.12,.5,.12,'#4a4e52',-11,.26,z); }
  B(.7,2,1,'#f0f1ee',11,1,-13.4); B(.05,.5,.8,'#9aa0a3',10.63,1.5,-13.4); B(.7,2,.9,'#f0f1ee',9.4,1,-20.3);
  B(.8,.7,.6,'#3a6fd0',-10.6,.5,-13.6); const R2=[[0,0],[.2,.1],[-.2,.12],[.05,-.15],[-.22,-.12],[.22,-.1]]; for(const [a,b] of R2) add(blob(M('#d8f02e'),-10.6+a,.9,-13.6+b,.11)).castShadow=false;
  // 창으로 들어온 햇살: 창살 모양 그대로 비스듬히 바닥에 눕는다
  const beam=paint(256,256,(g,w,h)=>{ const k=g.createLinearGradient(0,0,w,0); k.addColorStop(0,'rgba(255,255,255,.95)'); k.addColorStop(1,'rgba(255,255,255,.25)'); g.fillStyle=k; for(let n=0;n<5;n++) for(const [a,b] of [[.02,.33],[.37,.98]]){ const y=h*(n*.155+.01), q0=h*.2; g.beginPath(); g.moveTo(w*a,y+q0*a); g.lineTo(w*b,y+q0*b); g.lineTo(w*b,y+q0*b+h*.135); g.lineTo(w*a,y+q0*a+h*.135); g.fill(); } });
  for(let n=0;n<6;n++){ const m=add(mesh(new THREE.PlaneGeometry(7.4,6.6),new THREE.MeshBasicMaterial({map:beam,color:'#ffdf9a',transparent:true,opacity:.27,depthWrite:false,blending:THREE.AdditiveBlending}),-7.6,.022,-Z+.2+(n+.5)*(Z*2-.4)/6+.6,false)); m.rotation.x=-q; }
  // 바닥 큰 글씨
  const mark=paint(1024,256,(g,w,h)=>{ g.fillStyle='#ffffff'; g.font='italic 210px Jua,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.letterSpacing='34px'; g.fillText('SMASH',w/2,h/2+10); });
  for(const s of [1,-1]){ const m=add(mesh(new THREE.PlaneGeometry(10.4,2.6),new THREE.MeshBasicMaterial({map:mark,transparent:true,opacity:.6,depthWrite:false}),0,.03,s*14.7,false)); m.rotation.set(-q,0,s>0?0:Math.PI); }
}
function buildCourt(i){
  if(scenes[i]) return scenes[i];
  const T=THEMES[i], sc=new THREE.Scene(), R=seedRand(11+(i&&i+1)*97), add=o=>(sc.add(o),o);
  sc.background=paint(8,256,(g,w,h)=>{ const k=g.createLinearGradient(0,0,0,h*.62); T.sky.forEach((c,j)=>k.addColorStop(j/2,c)); g.fillStyle=k; g.fillRect(0,0,w,h); });
  add(new THREE.HemisphereLight(...T.hemi)); const sun=add(new THREE.DirectionalLight(T.sun,T.sunI)); sun.position.set(-12,24,12); sun.castShadow=true; sun.shadow.mapSize.set(1536,1536); Object.assign(sun.shadow.camera,{left:-17,right:17,top:20,bottom:-20,far:70}); sun.shadow.bias=-.0004; sun.shadow.normalBias=.03;
  const flat=(w,d,c,x,z,y,o={})=>{ const m=add(mesh(new THREE.PlaneGeometry(w,d),M(c,{roughness:.9,...o}),x,y,z,false)); m.rotation.x=-Math.PI/2; m.receiveShadow=true; return m; };
  const box=(w,h,d,c,x,y,z,o)=>{ const m=add(mesh(BOX1,typeof c==='string'?M(c,o):c,x,y,z)); m.scale.set(w,h,d); m.receiveShadow=true; return m; };
  // 클레이: 솔로 쓸어 낸 결, 물 먹은 얼룩, 미끄러진 발자국. 베이스라인 둘레가 가장 많이 패어 있다
  const clayMap=(W0,H0,out)=>paint(W0,H0,(g,w,h)=>{ g.fillStyle='#f0e6e0'; g.fillRect(0,0,w,h); const X=w/(out?28:10.97), Z=h/(out?46:HALF_L*2);
    for(let k=0;k<(out?150:110);k++){ g.globalAlpha=.03+R()*.045; g.fillStyle=R()<.5?'#a8553a':'#ffffff'; g.beginPath(); g.ellipse(R()*w,R()*h,(.4+R()*1.7)*X,(.4+R()*2)*Z,R()*3,0,7); g.fill(); }
    g.lineWidth=2; for(let k=0;k<(out?900:700);k++){ g.globalAlpha=.05+R()*.1; g.strokeStyle=R()<.5?'#9c4a2c':'#ffffff'; const x=R()*w,y=R()*h,a=(1+R()*2.5)*X; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+a*.5,y+(R()-.5)*Z*.7,x+a,y+(R()-.5)*Z*.3); g.stroke(); }
    const bases=out?[h/2-3*Z-HALF_L*Z-.8*Z,h/2-3*Z+HALF_L*Z+.8*Z]:[.9*Z,h-.9*Z]; g.lineCap='round';
    for(const y0 of bases) for(let k=0;k<70;k++){ const x=w/2+(R()+R()-1)*5.2*X, y=y0+(R()+R()-1)*1.5*Z, l=(.25+R()*.9)*X, a=(R()-.5)*.9; g.globalAlpha=.1+R()*.14; g.strokeStyle=R()<.65?'#8f3f22':'#fff6ee'; g.lineWidth=(.07+R()*.09)*X; g.beginPath(); g.moveTo(x,y); g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l); g.stroke(); } });
  const hallFloor=()=>{                                         // 실내: 긁힌 자국이 있는 밝은 회색 바닥
    const tex=paint(1024,1792,(g,w,h)=>{ g.fillStyle='#ffffff'; g.fillRect(0,0,w,h); for(let k=0;k<420;k++){ g.globalAlpha=.05+R()*.1; g.strokeStyle=R()<.7?'#5d8f86':'#ffffff'; g.lineWidth=1+R()*2.5; const x=R()*w,y=R()*h,a=R()*6.3,d=10+R()*50; g.beginPath(); g.moveTo(x,y); g.quadraticCurveTo(x+Math.cos(a)*d,y+Math.sin(a)*d,x+Math.cos(a+.5)*d*1.6,y+Math.sin(a+.5)*d*1.6); g.stroke(); } });
    tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.repeat.set(2.5,2.4); flat(60,100,T.edge,0,0,0,{map:tex});   // 벽 뒤에서 볼 때도 바닥이 끊기지 않게 넓게 깐다
  };
  flat(260,200,T.far,0,-20,-.06); if(i===4) hallFloor(); else if(i!==2) flat(i===3?64:28,46,T.edge,i===3?-18:0,3,0,i?{}:{map:clayMap(1024,1680,1)});
  // 두 가지 톤의 줄무늬 바닥
  const stripes=paint(64,512,(g,w,h)=>{ for(let k=0;k<12;k++){ g.fillStyle=k%2?'#ffffff':'#ececec'; g.fillRect(0,k*h/12,w,h/12+1); } });
  if(i===2){                                                    // 모래를 뿌린 인조 잔디: 빛바랜 바닥에 코트 길이 방향으로 난 결, 모래가 쓸린 곳은 진한 초록
    const turf=paint(2048,1472,(g,w,h)=>{ g.fillStyle='#a3b083'; g.fillRect(0,0,w,h);
      for(let k=0;k<150;k++){ g.globalAlpha=.07+R()*.1; g.fillStyle=R()<.68?'#3f8a3c':'#d2cfa4'; const x=R()*w,y=R()*h,a=20+R()*70,d=80+R()*230; for(let j=0;j<4;j++){ g.beginPath(); g.ellipse(x+(R()-.5)*a,y+(R()-.5)*d,a*(.4+R()*.6),d*(.4+R()*.6),0,0,7); g.fill(); } }
      for(let k=0;k<3600;k++){ g.globalAlpha=.06+R()*.14; g.fillStyle=R()<.55?'#3c7f3a':'#dcd9b2'; g.fillRect(R()*w,R()*h,1+R()*2.5,30+R()*170); } });
    flat(64,46,'#ffffff',-18,3,0,{map:turf,roughness:1});
  }else flat(10.97,HALF_L*2,T.court,0,0,.012,{map:i?stripes:clayMap(1024,2048,0)});
  if(i===1) nightGlow(add,paint);
  const line=(x,z,w,d)=>flat(w,d,'#ffffff',x,z,.026,{emissive:'#ffffff',emissiveIntensity:.25});
  for(const x of [-5.485,-HALF_W,HALF_W,5.485]) line(x,0,.09,HALF_L*2+.09);
  for(const z of [-HALF_L,HALF_L]) line(0,z,11.06,.12); for(const z of [-BOX,BOX]) line(0,z,HALF_W*2,.09); line(0,0,.09,BOX*2); for(const z of [-1,1]) line(0,z*(HALF_L-.15),.09,.3);
  // 네트
  const net=paint(1024,96,(g,w,h)=>{ g.strokeStyle=i===1?'#e8e2ff':'#1c2836'; g.lineWidth=2; g.beginPath(); for(let x=0;x<w;x+=13){ g.moveTo(x,0); g.lineTo(x,h); } for(let y=0;y<h;y+=13){ g.moveTo(0,y); g.lineTo(w,y); } g.stroke(); });
  add(mesh(new THREE.PlaneGeometry(11.9,NET),new THREE.MeshBasicMaterial({map:net,transparent:true,side:THREE.DoubleSide,opacity:.7}),0,NET/2,0,false));
  box(11.9,.1,.05,'#ffffff',0,NET-.03,0); box(.07,NET,.04,'#ffffff',0,NET/2,0);
  for(const x of [-6,6]){ const p=add(mesh(TUBE,M(T.wall2),x,.55,0)); p.scale.set(.08,1.1,.08); add(blob(M(i>=2?T.wall2:'#ff4b3e'),x,1.14,0,.12)); }
  // 심판
  for(const [x,z] of [[-7.6,-.3],[-7.0,-.3],[-7.6,.3],[-7.0,.3]]) box(.07,1.7,.07,'#ffffff',x,.85,z); box(.85,.1,.8,T.wall,-7.3,1.7,0); box(.85,.7,.08,T.wall,-7.65,2.05,0).rotation.y=Math.PI/2;
  add(blob(M('#27406e'),-7.3,2.08,0,.22,.34,.22)); add(blob(M('#ffd0a8'),-7.3,2.58,0,.22)); add(blob(M('#ffffff'),-7.3,2.7,0,.235,.13,.235));
  // 광고 벽
  const ad=(w,txt)=>paint(2048,96,(g,W,h)=>{ g.fillStyle=T.wall; g.fillRect(0,0,W,h); g.fillStyle=T.wall2; g.globalAlpha=.38; g.font='58px Jua,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; for(let k=0;k<5;k++){ g.fillText(txt[k%2],W*(k+.5)/5,h/2+4); g.beginPath(); g.arc(W*(k+1)/5,h/2,12,0,7); g.fill(); } });
  const wallT=ad(0,['스매시 테니스',COURTS[i].name]), lit=i===1?{emissive:'#ffffff',emissiveMap:wallT,emissiveIntensity:.5}:{};
  const wall=(w,x,z,ry)=>{ const m=add(mesh(BOX1,M('#ffffff',{map:wallT,...lit}),x,.75,z)); m.scale.set(w,1.5,.3); m.rotation.y=ry; m.receiveShadow=true; };
  if(i<2){ wall(28.6,0,-18.2,0); wall(30,-14.2,-3.2,Math.PI/2); wall(30,14.2,-3.2,-Math.PI/2); }
  // 관중석과 관중
  const spots=[]; if(i===5){                                    // 세 면을 꽉 채운 관중, 코트 옆 소파에 앉은 팀 동료
    for(let r=0;r<5;r++){ const y=1.5+r*.85, c=T.seat[r%2]; box(32+r*2,.85,1.15,c,0,y-.1,-19.3-r*1.1); for(let x=-15-r;x<15.5+r;x+=.94) if(R()<.93) spots.push([x+R()*.2,y+.6,-19.3-r*1.1,0]);
      if(r<4) for(const s of [-1,1]){ box(1.15,.85,30,c,s*(15.4+r*1.1),y-.1,-4.5); for(let z=-18;z<9;z+=.96) if(R()<.92) spots.push([s*(15.4+r*1.1),y+.6,z,-s*Math.PI/2]); } }
    for(const s of [-1,1]) for(const z of [-8.6,-7.6,-6.6]) spots.push([s*10.4,.98,z,-s*Math.PI/2]);
  }else if(i===4){                                    // 양쪽 긴 의자와 파란 의자에 앉은 몇 사람
    for(const [x,z] of [[-10.9,-9.4],[-10.9,-8.5],[-10.9,-5.2],[-10.9,-3.6],[-10.9,4.3],[-10.9,5.3]]) spots.push([x,.95,z,Math.PI/2]); for(const z of [-10.4,-9.4,-2.6,-1.6,3.5,6.2]) spots.push([10.9,.95,z,-Math.PI/2]); for(const x of [-4.1,-3.3,-2.5]) spots.push([x,4.65,-HALL.z-.5,0]);
  }else if(i>=2){                                     // 오른쪽 흰 계단에 앉은 학생들, 울타리 너머에서 구경하는 학생들
    for(let r=0;r<5;r++){ const y=.35+r*.5; box(1.15,y+.2,30,T.seat[r%2],14.3+r*1.1,y/2,-4); for(let z=-17.5;z<10;z+=.92) if(R()<.62) spots.push([14.3+r*1.1,y+.6,z,-Math.PI/2]); }
    if(i===3) for(let x=-9;x<12;x+=.95) if(R()<.6) spots.push([x+R()*.3,.55,-20.2-R()*.8,0]);
  }else for(let r=0;r<4;r++){
    const back=r<3;
    const y=1.3+r*.75, c=T.seat[r%2]; if(back) box(36+r*2,.75,1.15,c,0,y-.1,-19.1-r*1.1);
    if(back) for(let x=-17-r;x<17+r;x+=.92) if(R()<.86) spots.push([x+R()*.2,y+.55,-19.1-r*1.1,0]);
    for(const s of [-1,1]){ box(1.15,.75,28,c,s*(15.1+r*1.1),y-.1,-4.5); for(let z=-17;z<9;z+=.92) if(R()<.86) spots.push([s*(15.1+r*1.1),y+.55,z,-s*Math.PI/2]); }
  }
  const N=spots.length, bodies=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.25,.3,2,7),M('#ffffff'),N), heads=new THREE.InstancedMesh(new THREE.SphereGeometry(.23,9,6),M('#ffffff'),N), hats=new THREE.InstancedMesh(new THREE.SphereGeometry(.25,9,4,0,Math.PI*2,0,Math.PI*.5),M('#ffffff'),N);
  const col=new THREE.Color(), pick=a=>col.set(a[R()*a.length|0]);
  spots.forEach((s,k)=>{ s.push(R()*6.3,R()); bodies.setColorAt(k,pick(['#ff5a4d','#ffd23c','#36b3ff','#ffffff','#3ccf8e','#ff8fc0','#8c6bf0'])); heads.setColorAt(k,pick(['#ffd6b3','#f0b98c','#b8794e','#8a5638'])); hats.setColorAt(k,pick(['#3a2a22','#1f1d28','#8c5a34','#ffffff','#ff5a4d','#ffd23c'])); });
  if(i===5) for(const m of [bodies,heads,hats]) m.material.color.set('#8b90ac');   // 조명 밖 관중은 어둡게
  add(bodies); add(heads); add(hats); [bodies,heads,hats].forEach(m=>m.frustumCulled=false);
  const mt=new THREE.Matrix4(); sc.userData.crowd=(t,hype)=>{ spots.forEach((s,k)=>{ const h=Math.min(1,hype), y=s[1]+Math.abs(Math.sin(t*(3+4*h)+s[4]))*(.03+.4*h*s[5]); mt.makeTranslation(s[0],y,s[2]); bodies.setMatrixAt(k,mt); mt.makeTranslation(s[0],y+.52,s[2]); heads.setMatrixAt(k,mt); mt.makeTranslation(s[0],y+.56,s[2]); hats.setMatrixAt(k,mt); }); for(const m of [bodies,heads,hats]) m.instanceMatrix.needsUpdate=true; }; sc.userData.crowd(0,0);
  // 배경
  sc.userData.move=[];
  const cloud=(x,y,z,s,c='#ffffff')=>{ const g=add(new THREE.Group()), m=new THREE.MeshBasicMaterial({color:c}); for(const [a,b,r] of [[0,0,1.5],[1.6,-.2,1.1],[-1.6,-.3,1.2],[.7,.7,1],[-.7,.5,1]]) g.add(blob(m,a,b,0,r,r*.8,r*.6)); g.children.forEach(o=>o.castShadow=false); fuse(g); g.position.set(x,y,z); g.scale.setScalar(s); sc.userData.move.push(t=>g.position.x=x+Math.sin(t*.05+x)*4); };
  const tree=(x,z,s,c)=>{ const m=M(c); const t=add(mesh(TUBE,M('#8a5a34'),x,1.5*s,z,false)); t.scale.set(.35*s,3*s,.35*s); for(const [a,b,r] of [[0,4.2,2],[-1.1,3.4,1.4],[1.1,3.5,1.4]]) add(blob(m,x+a*s,b*s,z,r*s)).castShadow=false; };
  // 작은 둥근 모양은 모아 두었다가 한 번에 그린다 (폰에서 느려지지 않게)
  const puffs=[], puff=(...a)=>puffs.push(a);
  if(i===5) arena(T,add,box,paint,R,sc);
  else if(i===4) hall(T,add,box,paint,R);
  else if(i===0){
    for(let x=-46;x<47;x+=4.2) tree(x+R()*2,-26.5-R()*2.5,.8+R()*.45,['#3fae5a','#2f9850','#62c25e','#8acb62'][R()*4|0]);
    // 붉은 지붕 마을과 시계탑, 그 뒤로 파란 산
    const B=(...a)=>{ const m=box(...a); m.castShadow=false; return m; }, front=paint(128,128,(g,w,h)=>{ g.fillStyle='#ffffff'; g.fillRect(0,0,w,h); for(const y of [20,72]) for(const x of [14,52,90]){ g.fillStyle='#8a6a55'; g.fillRect(x-3,y-3,30,40); g.fillStyle='#6fb3d2'; g.fillRect(x,y,24,34); g.fillStyle='#ffffff'; g.fillRect(x+11,y,2,34); } });
    const roof=(w,h,d,c,x,y,z)=>{ const m=add(mesh(new THREE.ConeGeometry(.7072,1,4),M(c),x,y+h/2,z,false)); m.geometry.rotateY(Math.PI/4); m.scale.set(w,h,d); };
    for(let x=-50,k=0;x<51;x+=7.4,k++){ const w=5.6+R()*1.6, h=7+R()*4.5, z=-36-R()*5; B(w,h,5,M(['#fff1d6','#ffd9b0','#f7e3c3','#ffe6e0'][k%4],{map:front}),x,h/2,z); roof(w+1,2.3,6,['#d9583a','#c94a34','#e0704a'][k%3],x,h,z); }
    B(3.4,17,3.4,'#fff1d6',-9,8.5,-43); roof(4.4,4.6,4.4,'#c94a34',-9,17,-43); { const c=add(mesh(new THREE.CircleGeometry(1.1,24),new THREE.MeshBasicMaterial({color:'#ffffff'}),-9,14.6,-41.25,false)); B(.14,.8,.05,'#33404a',-9,14.95,-41.2); B(.55,.14,.05,'#33404a',-8.8,14.6,-41.2); }
    for(const [x,w,h,c] of [[-58,40,15,'#8fb9d6'],[-20,46,20,'#7fabcd'],[26,50,17,'#96bfda'],[66,38,14,'#86b2d0']]) { const m=add(blob(M(c,{roughness:1}),x,-2,-82,w,h,8)); m.castShadow=false; }
    // 관중석 뒤에서 나부끼는 깃발
    [-15.5,-11,-6.5,-2.2,2.2,6.5,11,15.5].forEach((x,k)=>{ B(.1,4.6,.1,'#ffffff',x,5.1,-22.6); B(.24,.24,.24,'#ffd23c',x,7.45,-22.6); const g=add(new THREE.Group()), m=mesh(new THREE.PlaneGeometry(1.9,1.15,6,1),new THREE.MeshBasicMaterial({color:['#ff5a4d','#ffd23c','#36b3ff','#ffffff'][k%4],side:THREE.DoubleSide}),.98,0,0,false), P0=m.geometry.attributes.position; g.add(m); g.position.set(x,6.75,-22.6); sc.userData.move.push(t=>{ for(let j=0;j<P0.count;j++){ const u=P0.getX(j)+.95; P0.setZ(j,Math.sin(t*5-u*3+k)*.17*u); } P0.needsUpdate=true; g.rotation.y=Math.sin(t*.9+k)*.25-.25; }); });
    for(const s of [-1,1]) for(let z=-22;z<10;z+=6) tree(s*(26+R()*4),z,1.2+R()*.5,['#3fae5a','#62c25e'][R()*2|0]);
    [[-24,19,-60,2],[8,22,-70,2.6],[34,18,-62,2.2]].forEach(a=>cloud(...a));
  }else if(i>=2){                                               // 인하대 테니스장: 2는 인조 잔디 면, 3은 하드 면
    const P=(w,h,c,x,y,z,o={})=>{ const m=add(mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:c,transparent:true,...o}),x,y,z,false)); return m; }, B=(...a)=>{ const m=box(...a); m.castShadow=false; return m; };
    // 왼쪽으로 이어지는 옆 코트 두 면. 선까지 그림 한 장
    const side=paint(256,512,(g,w,h)=>{ const X=v=>w/2+v*w/11.3, Y=v=>h/2+v*h/24.1; if(i===3){ g.fillStyle=T.court; g.fillRect(0,0,w,h); } g.strokeStyle='#ffffff'; g.lineWidth=2.5; for(const a of [5.485,HALF_W]) g.strokeRect(X(-a),Y(-HALF_L),X(a)-X(-a),Y(HALF_L)-Y(-HALF_L)); g.strokeRect(X(-HALF_W),Y(-BOX),X(HALF_W)-X(-HALF_W),Y(BOX)-Y(-BOX)); g.beginPath(); g.moveTo(w/2,Y(-BOX)); g.lineTo(w/2,Y(BOX)); g.stroke(); });
    const sign=paint(128,80,(g,w,h)=>{ g.fillStyle=T.wall; g.fillRect(0,0,w,h); g.fillStyle='#ffffff'; g.font='40px Jua,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText('인하',w/2,h/2+3); });
    for(const x of [-17,-34]){ flat(11.3,24.1,'#ffffff',x,0,.012,{map:side,transparent:i===2,depthWrite:i===3}); P(11.9,NET,'#ffffff',x,NET/2,0,{map:net,side:THREE.DoubleSide,opacity:.7}); B(11.9,.09,.05,'#ffffff',x,NET-.03,0); }
    for(const x of [-23,-11,-6.15,6.15]) P(1.1,.72,'#ffffff',x+(x===-11||x===6.15?.5:-.5),.5,.03,{map:sign,side:THREE.DoubleSide});
    // 바닥에 쓴 흰 글씨
    const mark=paint(512,160,(g,w,h)=>{ g.fillStyle='#ffffff'; g.textAlign='center'; g.font='92px Jua,sans-serif'; g.fillText('INHA',w/2,88); g.font='42px Jua,sans-serif'; g.fillText('인하대학교 테니스장',w/2,140); });
    if(i===3) for(const [x,z] of [[6.4,-15]]){ const m=P(6.4,4,'#ffffff',x,.03,z,{map:mark,opacity:.92,depthWrite:false}); m.rotation.x=-Math.PI/2; }
    // 검은 조명탑: 코트 사이는 네 갈래, 끝은 두 갈래
    const lamp=(x,z,arms)=>{ box(.2,8.2,.2,T.wall,x,4.1,z); for(const a of arms){ const c=Math.cos(a), n=Math.sin(a), m=B(1.5,.08,.08,T.wall,x+c*.75,7.9,z+n*.75); m.rotation.y=-a; const l=B(.5,.32,.3,'#2b323c',x+c*1.5,8,z+n*1.5); l.rotation.y=-a; B(.4,.06,.24,'#fffbe6',x+c*1.5,7.82,z+n*1.5); } };
    const q=Math.PI/2; lamp(-9.9,-.9,[0,q,2*q,3*q]); lamp(-26,0,[0,q,2*q,3*q]); lamp(-8.5,-17.4,[q*.5,q*1.5]); lamp(9.5,-17.4,[q*.5,q*1.5]); lamp(-25.5,-17.4,[q*.5,q*1.5]);
    if(i===3){
    // 울타리와 산책길, 층층이 다듬은 소나무
    B(64,.45,.4,'#3a4048',-18,.22,-18.5); const mesh2=paint(64,64,(g,w,h)=>{ g.strokeStyle='#171d26'; g.lineWidth=3; g.beginPath(); for(let k=-64;k<129;k+=16){ g.moveTo(k,0); g.lineTo(k+64,64); g.moveTo(k+64,0); g.lineTo(k,64); } g.stroke(); }); mesh2.wrapS=mesh2.wrapT=THREE.RepeatWrapping; mesh2.repeat.set(64,2.4); P(64,2.4,'#ffffff',-18,1.6,-18.5,{map:mesh2,opacity:.3,depthWrite:false});
    for(let x=-49;x<15;x+=3.5) B(.1,2.8,.1,T.wall,x,1.5,-18.5); B(64,.08,.08,T.wall,-18,2.8,-18.5);
    flat(90,3.4,'#a5744e',-10,-23.2,-.03); flat(90,4,'#d9cbb4',-10,-27,-.03);
    const pine=(x,z,s)=>{ const t=add(mesh(TUBE,M('#7a5236'),x,1.6*s,z,false)); t.scale.set(.16*s,3.2*s,.16*s); for(const [a,b,d,r] of [[0,3.7,0,.85],[-.95,2.9,.2,.68],[.9,2.5,.1,.7],[-.6,1.9,.3,.6],[.45,1.5,.35,.55]]) for(const [e,f] of [[0,0],[.5,-.06],[-.5,-.04]]) puff(['#2f7a35','#3d8f3f','#266a30'][R()*3|0],x+(a+e*r)*s,(b+f)*s,z+d*s,r*s*.72,r*s*.52,r*s*.7); };
    for(let x=-7;x<20;x+=3.3) pine(x+R()*.8,-23-R()*.6,1.05+R()*.3); for(let x=-44;x<-22;x+=3.6) pine(x+R(),-23-R()*.6,1.05+R()*.3);
    // 파란 2층 컨테이너 건물: 어두운 창, 흰 테두리, 흰 지붕
    for(const y of [1.5,4.5]){ B(11,2.8,4,'#1d3f9a',-15,y,-23); B(11.1,.22,4.1,'#4f9a58',-15,y+1.45,-23); for(const x of [-18.4,-15,-11.6]){ B(2.9,1.8,.1,'#ffffff',x,y,-20.95); B(2.65,1.55,.12,'#24463a',x,y,-20.93); } } B(12,.35,5,'#ffffff',-15,6.35,-23);
    for(let x=-58;x<50;x+=5.5) tree(x+R()*2,-33-R()*4,1.7+R()*.7,['#2c6b38','#3d8445','#56994a'][R()*3|0]); for(let z=-20;z<12;z+=6) tree(25+R()*3,z,1.5+R()*.4,['#3d8445','#56994a'][R()*2|0]);
    }else{
    // 검은 가림막에 흰 글씨, 그 위로 나무와 아파트 숲, 유리 뾰족지붕 건물
    const cloth=paint(2048,96,(g,w,h)=>{ g.fillStyle='#171e22'; g.fillRect(0,0,w,h); g.globalAlpha=.16; g.fillStyle='#5f7a6a'; for(let k=0;k<60;k++) g.fillRect(R()*w,h*(.35+R()*.3),20+R()*50,h*.5); g.globalAlpha=.85; g.fillStyle='#ffffff'; g.font='50px Jua,sans-serif'; g.textAlign='center'; g.textBaseline='middle'; for(let k=0;k<7;k++) g.fillText(['인하대학교','스매시 테니스','INHA'][k%3],w*(k+.5)/7,h*.42); });
    { const m=P(64,3,'#ffffff',-18,1.5,-18.5,{map:cloth,transparent:false}); m.receiveShadow=false; } for(let x=-49;x<15;x+=3.5) B(.12,3.3,.12,T.wall,x,1.65,-18.6);
    for(let x=-50;x<46;x+=4.9) tree(x+R()*2,-22-R()*2.5,.62+R()*.3,['#3f7a35','#5b8a3a','#7d9340','#2f6b33'][R()*4|0]); for(let z=-20;z<12;z+=6) tree(25+R()*3,z,1.5+R()*.4,['#3f7a35','#5b8a3a'][R()*2|0]);
    const front=(base,pane,n)=>new THREE.MeshBasicMaterial({map:paint(64,256,(g,w,h)=>{ g.fillStyle=base; g.fillRect(0,0,w,h); g.fillStyle=pane; for(let y=4;y<h;y+=8) for(let k=0;k<n;k++) g.fillRect(4+k*(w-4)/n,y,(w-4)/n-4,4); })}), apt=[front('#aebac6','#8394a5',4),front('#c3ccd4','#93a2b0',3),front('#9aa8b7','#73859a',5)];
    for(const [x,h,w] of [[-52,27,7],[-40,34,7],[-28,25,5],[-22.5,29,5],[-17,27,5],[-11.5,24,5],[-5,31,5],[9,30,5.5],[15,34,5.5],[38,22,8],[47,28,7]]) B(w,h,5,apt[R()*3|0],x,h/2,-40-R()*6);
    B(44,5,3,'#d7dde0',-8,2.5,-31); { const w=add(mesh(new THREE.CylinderGeometry(2.7,3.7,5.4,4),M('#f2f4f5'),4,6.6,-30,false)), t=add(mesh(new THREE.CylinderGeometry(2.8,2.9,.5,4),M('#c8323a'),4,9.4,-30,false)), p=add(mesh(new THREE.ConeGeometry(2.75,2.7,4),M('#cfe4ee',{roughness:.3}),4,11,-30,false)); for(const m of [w,t,p]) m.rotation.y=Math.PI/4; }
    B(9,17,6,front('#4f86b8','#2f5f92',4),25,8.5,-36);
    }
    [[-28,21,-64,2.2],[14,24,-74,2.8],[40,19,-62,2]].forEach(a=>cloud(...a));
  }else{
    const win=k=>paint(64,128,(g,w,h)=>{ g.fillStyle=['#2a2070','#35237d','#1f1a5c'][k]; g.fillRect(0,0,w,h); for(let y=6;y<h;y+=12) for(let x=6;x<w;x+=12) if(R()<.6){ g.fillStyle=['#ffe08a','#8fe6ff','#ff9bd0','#fff6d8'][R()*4|0]; g.fillRect(x,y,6,7); } }), mats=[0,1,2].map(k=>new THREE.MeshBasicMaterial({map:win(k)}));
    for(let x=-64;x<65;x+=6){ const h=11+R()*17; box(5.2,h,5,mats[R()*3|0],x+R()*2,h/2,-42-R()*14).castShadow=false; }
    const moon=add(blob(new THREE.MeshBasicMaterial({color:'#fff4c8'}),24,25,-75,4)); moon.castShadow=false;
    const st=new Float32Array(600).map((_,k)=>k%3===0?(R()-.5)*180:k%3===1?14+R()*45:-85); const sg=new THREE.BufferGeometry(); sg.setAttribute('position',new THREE.BufferAttribute(st,3)); add(new THREE.Points(sg,new THREE.PointsMaterial({color:'#ffffff',size:.45})));
    for(const x of [-19,19]) for(const z of [-23,4]){ const p=box(.35,11,.35,'#cfc6ff',x,5.5,z); p.castShadow=false; const l=box(3.4,1.6,.4,new THREE.MeshBasicMaterial({color:'#fffbe2'}),x,11.3,z); l.castShadow=false; l.rotation.y=-Math.sign(x)*.4; }
  }
  if(puffs.length){ const im=add(new THREE.InstancedMesh(new THREE.SphereGeometry(1,10,7),M('#ffffff'),puffs.length)), m4=new THREE.Matrix4(); puffs.forEach(([c,x,y,z,a,b2,d],k)=>{ im.setMatrixAt(k,m4.makeScale(a,b2,d).setPosition(x,y,z)); im.setColorAt(k,col.set(c)); }); im.frustumCulled=false; }
  return scenes[i]=fuse(sc,[],true);
}

// ───────── 움직이는 것들 ─────────
const dyn=new THREE.Group();
// 3D 몸은 자리마다 하나씩 두고, 차림이 바뀌면 새로 만든다
const bodies={}, SHARED=new Set([BALL,BALL2,TUBE,BOX1]);
function bodyFor(slot,look){
  const old=bodies[slot]; if(old&&(old.look===look||old.key===look.join())) return old;
  const q=buildPerson(look); q.look=look; q.key=look.join(); bodies[slot]=q;
  if(old){ q.g.position.copy(old.g.position); q.g.rotation.copy(old.g.rotation); q.g.scale.copy(old.g.scale); q.holder.visible=old.holder.visible; old.g.parent?.add(q.g); freeParts(old.g); }
  return q;
}
const model=a=>bodyFor(a.slot,a.look);
const clearBodies=()=>{ awardEnd(); Object.values(bodies).forEach(q=>q.g.removeFromParent()); };
const ball=blob(M('#e4ff3a',{emissive:'#b7e000',emissiveIntensity:.55}),0,-9,0,.115); dyn.add(ball);
const spot=mesh(new THREE.CircleGeometry(.16,20),new THREE.MeshBasicMaterial({color:'#000',transparent:true,opacity:.35,depthWrite:false}),0,.035,0,false); spot.rotation.x=-Math.PI/2; dyn.add(spot);
const trail=Array.from({length:18},(_,i)=>{ const m=blob(new THREE.MeshBasicMaterial({color:'#fffbb0',transparent:true,opacity:i/18*.5,depthWrite:false}),0,-9,0,.1); m.castShadow=false; dyn.add(m); return m; });
const waves=Array.from({length:5},()=>{ const m=mesh(new THREE.RingGeometry(.75,1,40),new THREE.MeshBasicMaterial({color:'#fff',transparent:true,side:THREE.DoubleSide,depthWrite:false}),0,-9,0,false); m.userData.t=9; dyn.add(m); return m; });
const MAXP=260, bits=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshBasicMaterial({color:'#fff'}),MAXP), P=[]; bits.frustumCulled=false; dyn.add(bits);
const tc=new THREE.Color(); for(let i=0;i<MAXP;i++) bits.setColorAt(i,tc.set('#fff'));
const POP=['#ff4b3e','#ffd23c','#36b3ff','#3ccf8e','#ff8fc0','#ffffff'];
function spawn(f){
  const put=(n,fn)=>{ for(let i=0;i<n;i++){ if(P.length>=MAXP) P.shift(); P.push(fn(i)); } };
  const wave=(c,s,x=f.x,y=f.y,z=f.z)=>{ const w=waves.reduce((a,b)=>a.userData.t>b.userData.t?a:b); w.userData={t:0,s}; w.material.color.set(c); w.position.set(x,z,y); };
  const burst=(n,cs,v,s)=>put(n,()=>({p:[f.x,f.z,f.y],v:[rnd(-v,v),rnd(-v*.4,v),rnd(-v,v)],s:rnd(s*.6,s),c:cs[Math.random()*cs.length|0],t:rnd(.35,.6),g:4}));
  if(f.k==='dust') burst(9,[THREE_DUST[netOn()?LINK.court:PICK.court]],1.4,.09);
  if(f.k==='hit'){ wave('#ffffff',.6); burst(5,['#ffffff'],2.4,.06); }
  if(f.k==='star'){ wave('#fff04a',1.1); burst(18,['#fff04a','#ffffff','#ffb300'],4.4,.1); }
  if(f.k==='special'){ wave('#ff4b3e',2.4); wave('#fff04a',1.5); burst(50,[f.c,'#fff04a','#ffffff'],7,.14); }
  if(f.k==='quake'){ wave(THREE_DUST[netOn()?LINK.court:PICK.court],4); burst(40,[THREE_DUST[netOn()?LINK.court:PICK.court],'#8a5a34'],6,.2); }
  if(f.k==='party') put(36,()=>({p:[f.x+rnd(-.6,.6)*f.w,rnd(3.4,5),f.y+rnd(-1.6,1.2)],v:[rnd(-.4,.4),rnd(-1,0),rnd(-.4,.4)],s:rnd(.07,.12),c:POP[Math.random()*6|0],t:rnd(3,4.5),g:.35,flat:1}));
  if(f.k==='confetti') put(200,()=>({p:[rnd(-9,9),rnd(7,13),rnd(-8,14)],v:[rnd(-1,1),rnd(-1.5,0),rnd(-1,1)],s:rnd(.1,.17),c:POP[Math.random()*6|0],t:rnd(3,5),g:.5,flat:1}));
}
const THREE_DUST=['#ffc79a','#b8f1f4','#dccf9f','#a9cfa6','#f0b39a','#aab4c8'], dummy=new THREE.Object3D();
// 세리머니 때 떠오르는 하트, 별, 음표
const ICON=['#ff5a8a','#ffd23c','#36b3ff'].map((c,k)=>paint(96,96,g=>{ g.translate(48,50); g.fillStyle=c; g.strokeStyle='#fff'; g.lineWidth=8; g.lineJoin='round'; g.beginPath();
  if(k===0){ g.moveTo(0,30); g.bezierCurveTo(-50,-4,-26,-42,0,-16); g.bezierCurveTo(26,-42,50,-4,0,30); }
  if(k===1) for(let i=0;i<10;i++){ const r=i%2?15:36, a=i*Math.PI/5-Math.PI/2; g.lineTo(Math.cos(a)*r,Math.sin(a)*r); }
  if(k===2){ g.ellipse(-10,22,15,11,-.3,0,7); g.moveTo(3,20); g.lineTo(3,-32); g.quadraticCurveTo(26,-24,24,-2); g.quadraticCurveTo(18,-14,9,-14); g.lineTo(9,20); }
  g.closePath(); g.stroke(); g.fill(); }));
const icons=Array.from({length:14},(_,i)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ICON[i%3],transparent:true,depthWrite:false})); s.userData.t=9; s.visible=false; dyn.add(s); return s; }); let iconT=0;
function updateIcons(dt){
  const a=['point','final','over'].includes(G.phase)&&crew().filter(q=>q.mood==='cheer').sort(()=>Math.random()-.5)[0];
  if(a&&(iconT-=dt)<0){ iconT=.16; const s=icons.reduce((m,n)=>m.userData.t>n.userData.t?m:n); s.userData={t:0,w:rnd(0,6)}; s.material.map=ICON[isPair(team(a.team))?0:icons.indexOf(s)%3]; const at=G.phase==='over'?model(a).g.position:{x:a.x,y:0,z:a.y}; s.position.set(at.x+rnd(-.75,.75),at.y+rnd(1,1.6),at.z+rnd(-.2,.3)); }
  for(const s of icons){ const u=s.userData; u.t+=dt; s.visible=u.t<1.3; if(s.visible){ s.position.y+=dt*.75; s.position.x+=Math.sin(u.t*5+u.w)*dt*.35; s.scale.setScalar(.3*Math.min(1,u.t*6,(1.3-u.t)*4)); } }
}
// 머리 위 이름표. 화면에서 늘 같은 크기로 보인다
const TAGC={me:'#ff4b3e',mate:'#ff8a3d',foe:'#2f8bff',bot:'#5a648ccc'};
const labels=Array.from({length:4},()=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,depthTest:false,sizeAttenuation:false})); s.renderOrder=5; s.visible=false; s.center.set(.5,0); dyn.add(s); return s; });
function drawLabels(hide,fov=cam.fov){
  const C=crew(), px=(W<960?22:28), size=2*Math.tan(fov*Math.PI/360)*px/H;
  labels.forEach((s,i)=>{ const a=C[i]; s.visible=!!a&&!hide; if(!s.visible) return;
    const text=(G.two&&a.me?(a===G.p?'1P ':'2P '):'')+tagName(a), color=a.me?(a===G.p?TAGC.me:TAGC.foe):!a.nick?TAGC.bot:a.team==='p'?TAGC.mate:TAGC.foe, sig=text+color;
    if(s.userData.sig!==sig){ s.userData.sig=sig; const font='44px Jua,"Noto Sans KR",sans-serif', m=document.createElement('canvas').getContext('2d'); m.font=font; const w=Math.ceil(m.measureText(text).width)+44; s.material.map?.dispose();
      s.material.map=paint(w,76,g=>{ g.fillStyle=color; g.beginPath(); g.roundRect(3,3,w-6,60,30); g.moveTo(w/2-11,62); g.lineTo(w/2,75); g.lineTo(w/2+11,62); g.fill(); g.fillStyle='#fff'; g.font=font; g.textAlign='center'; g.textBaseline='middle'; g.fillText(text,w/2,35); }); s.material.needsUpdate=true; s.userData.r=w/76; }
    if(award.on){ const p=model(a).g.position; s.position.set(p.x,p.y+(a.look[4]>3?2.3:2),p.z); } else s.position.set(a.x,2.05*(a.team==='o'?1.3:1),a.y); s.scale.set(size*s.userData.r,size,1); });
}
const mark=mesh(new THREE.CircleGeometry(.05,28),new THREE.MeshBasicMaterial({color:'#2a1408',transparent:true,opacity:.8,depthWrite:false}),0,.032,0,false); mark.rotation.x=-Math.PI/2; dyn.add(mark);
const twins=[0,1].map(()=>{ const m=ball.clone(); m.visible=false; dyn.add(m); return m; });
function updateFx(dt,t){
  updateIcons(dt);
  G.fx.splice(0).forEach(spawn);
  for(let i=P.length-1;i>=0;i--){ const q=P[i]; if((q.t-=dt)<0){ P.splice(i,1); continue; } q.v[1]-=q.g*dt; for(let k=0;k<3;k++) q.p[k]+=q.v[k]*dt; if(q.p[1]<.05) q.p[1]=.05; }
  P.forEach((q,i)=>{ dummy.position.set(...q.p); dummy.rotation.set(t*4+i,t*3+i*2,i); const s=q.s*Math.min(1,q.t*4); dummy.scale.set(s,q.flat?s*.12:s,s*(q.flat?.6:1)); dummy.updateMatrix(); bits.setMatrixAt(i,dummy.matrix); bits.setColorAt(i,tc.set(q.c)); });
  bits.count=P.length; bits.instanceMatrix.needsUpdate=true; bits.instanceColor.needsUpdate=true;
  for(const w of waves){ const u=w.userData; u.t+=dt; const k=u.t/.35; w.visible=k<1; if(k<1){ w.scale.setScalar(.15+u.s*ease(k)); w.material.opacity=1-k; w.quaternion.copy(cam.quaternion); } }
}

// ───────── 카메라와 그리기 ─────────
const cam=new THREE.PerspectiveCamera(36,1,.3,300), look=new V3(0,0,0), camTo=new V3(), lookTo=new V3();
const menuScene=new THREE.Scene(); { menuScene.add(new THREE.HemisphereLight('#ffffff','#ffcf8a',2)); const l=new THREE.DirectionalLight('#ffffff',2.4); l.position.set(-3,5,5); l.castShadow=true; l.shadow.mapSize.set(1024,1024); Object.assign(l.shadow.camera,{left:-2,right:2,top:3,bottom:-2}); l.shadow.normalBias=.02; menuScene.add(l);
  const d=mesh(new THREE.CylinderGeometry(.82,.9,.16,56),M('#ffffff'),0,-.08,0); d.receiveShadow=true; const e=mesh(new THREE.CylinderGeometry(.95,1,.1,56),M('#ff4b3e'),0,-.18,0); menuScene.add(d,e); }
const menuCam=new THREE.PerspectiveCamera(28,1,.1,50);
const demo={me:true,look:0,r:1,f:-1,x:0,y:0,vx:0,vy:0,run:0,swing:null,toss:false,mood:'pose'}; let shown=null;
let W=0,H=0,maxDPR=1.5, bleed=0, seenW=0, seenH=0;
// 아이폰을 눕히면 브라우저가 노치 옆을 페이지 밖으로 남겨 둘 때가 있다. 그때는 그림을 양옆으로 더 넓게 그려 빈 띠를 덮는다
const IPHONE=/iPhone|iPod/.test(navigator.userAgent), insetL=()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sl'))||0;
// 띠를 채우는 방법: 문서를 넓혀 옆으로 밀면 띠 자리에도 문서가 보인다. 밀면 폭이 달라져 보이는 폰이 있어서
// 눕힐 때 한 번만 하고 폭을 다시 재지 않는다. 버튼 자리가 어긋났으면 바로 그만두고 다시 하지 않는다
const ROOT=document.documentElement, probe=document.createElement('div'), strip={on:false, off:false, fix:0, turn:0, said:''}; probe.style.cssText='position:fixed;inset:0;visibility:hidden;pointer-events:none'; document.body.append(probe);
function stripEnd(){ if(!strip.on) return; strip.on=false; strip.turn++; ROOT.classList.remove('strip'); ROOT.style.width=''; scrollTo(0,0); }
function stripStart(){
  strip.on=true; strip.fix=0; const turn=++strip.turn; ROOT.classList.add('strip'); ROOT.style.width=`calc(100% + ${bleed}px)`; scrollTo(bleed,0);
  for(const t of [350,1200]) setTimeout(()=>{ if(!strip.on||turn!==strip.turn) return; const w=probe.getBoundingClientRect().width, x=renderer.domElement.getBoundingClientRect().left; strip.said=`${Math.round(w)}/${seenW}, ${Math.round(x)}`; if(Math.abs(w-seenW)>2||Math.abs(x+bleed)>2){ strip.off=true; stripEnd(); resize(); } },t);
}
addEventListener('scroll',()=>{ if(strip.on&&scrollX!==bleed&&strip.fix<3&&document.activeElement?.tagName!=='INPUT'){ strip.fix++; setTimeout(()=>{ if(strip.on) scrollTo(bleed,0); },200); } });
// 홈 화면에 추가한 아이폰 앱은 처음 열 때 세로 높이를 위쪽 상태 줄만큼 짧게 알려 줘서 아래에 빈 띠가 남는다.
// 문서와 경기 그림을 실제 화면 높이까지 늘려 덮는다. 아이폰이 나중에 높이를 바로잡으면 0이 된다
let drop=0;
function fillDown(wide){
  const app=IPHONE&&navigator.standalone===true&&!wide, full=Math.max(screen.width,screen.height), d=full-innerHeight; drop=app&&d>8&&d<80?d:0;
  ROOT.classList.toggle('deep',drop>0); if(drop) ROOT.style.minHeight=full+'px'; else if(!app) ROOT.style.minHeight='';
}
addEventListener('scroll',()=>{ if(!strip.on&&scrollY&&ROOT.style.minHeight&&document.activeElement?.tagName!=='INPUT') scrollTo(0,0); });
const viewInfo=()=>`${innerWidth}x${innerHeight}, ${screen.width}x${screen.height}, ${bleed}, ${drop}, ${strip.on?'on':strip.off?'off':'-'}, ${strip.said}`;
function resize(){
  const wide=innerWidth>innerHeight;
  if(strip.on&&wide) seenH=innerHeight;
  else{
    stripEnd(); seenW=innerWidth; seenH=innerHeight; const R=ROOT.style; R.removeProperty('--sl'); R.removeProperty('--sr');
    // 크롬은 노치 자리를 페이지에서 빼놓고도 여백 값을 또 알려 준다. 줄어든 폭이 그 값보다 훨씬 크면 이미 뺀 것이다
    const gap=IPHONE&&wide&&Math.max(screen.width,screen.height)-seenW>insetL()+30; bleed=gap?72:0;
    if(gap){ R.setProperty('--sl','0px'); R.setProperty('--sr','0px'); if(!strip.off) stripStart(); }
    const c=renderer.domElement.style; c.left=-bleed+'px'; c.width=bleed?seenW+bleed*2+'px':'100%';
  }
  if(!strip.on) fillDown(wide); W=seenW+bleed*2; H=seenH+drop; renderer.domElement.style.height=drop?H+'px':''; renderer.setPixelRatio(Math.min(maxDPR,devicePixelRatio||1)); renderer.setSize(W,H,false);
  cam.aspect=menuCam.aspect=W/H; const half=Math.max(.325,.36/cam.aspect); cam.fov=2*Math.atan(half)*180/Math.PI; cam.updateProjectionMatrix();
  // 메뉴의 캐릭터 자리: 세우면 위쪽, 노트북은 왼쪽 절반, 눕힌 폰은 왼쪽 3분의 1
  const low=innerHeight<=480, tall=!low&&innerWidth<760; menuCam.fov=tall?54:low?32:28; menuCam.setViewOffset(W,H,tall?0:low?W/2-bleed-seenW*.17:W*.25,tall?H*.25:low?-H*.05:0,W,H); menuCam.updateProjectionMatrix();
}
const TRAILC={top:'#fffbb0',moon:'#ff6fc4',slice:'#7fe3ff',drop:'#c9a8ff',volley:'#a8ffb0',smash:'#ff9a3c',quake:'#ffb300'}, ULTC={fire:['#ff4b3e','#ffd23c'],curve:['#5ff0d8','#ffffff'],quake:['#a86a3c','#ffb300'],clone:['#fff6a0','#ff9ed0'],giant:['#d8f02e','#ffffff'],hop:['#ff8a2a','#5fd35f'],ice:['#8fe6ff','#ffffff'],ghost:['#f4f1ff','#8f7bd8']};
// 선수 뒤를 따라가는 카메라 자리
function chase(a,c,l){
  let x=a.x*a.r, y=Math.abs(a.y);
  if(G.two&&G.duo){ x=(G.p.x+G.q.x)/2; y=Math.max(G.p.y,G.q.y); }   // 한 팀: 두 사람이 다 보이게
  c.set(x*.22,8.6,25.2+(y-12.6)*1.1); l.set(x*.12,0,1.6+(y-12.6)*.75);
}
function aspect(c,r){ if(Math.abs(c.aspect-r)<.001) return; c.aspect=r; c.fov=2*Math.atan(Math.max(.325,.36/r))*180/Math.PI; c.updateProjectionMatrix(); }
const eyes=[{cam,look},{cam:new THREE.PerspectiveCamera(36,1.01,.3,300),look:new V3(),on:false,was:false}];
let sceneNow=null;
function enterCourt(i){ const s=buildCourt(i); if(sceneNow!==s){ sceneNow=s; } s.add(dyn); return s; }
function placePeople(){ clearBodies(); for(const a of crew()){ const q=model(a); q.setRacket(a.racket); q.holder.visible=true; dyn.add(q.g); } }
function drawMatch(dt,t,snap){
  if(G.phase==='over') return drawAward(dt,t);
  const rev=G.review, b=impact(dt,!!rev), hero=(G.versus||showing())&&G.winner==='o'?G.o:G.p, both=G.versus||showing(), party=(G.winner==='p'||both)&&(G.phase==='point'||G.phase==='final')&&G.t>.3, high=G.special?0:clamp((b.z-2)/2.5,0,1), size=G.special==='giant'?3.4:1+high*.8;   // 높이 뜬 공은 관중 색에 묻히지 않게 크게
  for(const a of crew()){ const near=a.team==='p';
    const q=model(a); if(q.g.parent!==dyn) continue; q.g.position.set(a.x,0,a.y);
    const face=party&&hero===G.p; q.g.visible=!rev; q.g.rotation.y=(near?0:Math.PI)+(face&&near?Math.PI:0)+(G.phase==='intro'&&near?Math.PI*clamp(1-(G.t-1.4)/.5,0,1):0);
    const lk=b.live?clamp(Math.atan2(-(b.x-a.x)*a.r,Math.max(.5,(b.y-a.y)*a.f)),-1,1):0; q.g.scale.setScalar(near||G.phase==='intro'?1:1.3);        // 멀리 있는 상대는 조금 크게
    holdPose(a,()=>q.pose(G.phase==='intro'?{...a,mood:'pose'}:a.mood==='cheer'&&isPair(team(a.team))?{...a,mood:'heart'}:a,t,lk));
    if(a.ice>G.time){ if(!q.ice){ q.ice=mesh(new THREE.IcosahedronGeometry(.42,0),new THREE.MeshStandardMaterial({color:'#a5ecff',transparent:true,opacity:.72,roughness:.15,flatShading:true}),0,.16,0); q.ice.scale.y=.62; q.g.add(q.ice); } } if(q.ice) q.ice.visible=a.ice>G.time;
    if(a.free>G.time){ const k=clamp(1-(a.free-G.time),0,1), h=Math.sin(Math.PI*k), o=q.holder; o.position.x+=h*1.5; o.position.y+=h*1.5; o.rotateX(k*19); }   // 놓친 라켓이 빙글빙글 날아갔다가 돌아온다
  }
  ball.visible=spot.visible=b.live; if(b.live){ ball.scale.setScalar(rev?.07:.115*size); ball.position.set(b.x,b.z+(rev?.055:.1*size),b.y); squash(ball,b); spot.position.set(b.x,.035,b.y); spot.scale.setScalar(clamp(1.3-b.z*.15,.5,1.3)*(rev?.35:size)); }
  // 분신: 셋이 똑같이 생겼고 진짜가 가운데라는 법도 없다. 꼬리와 바닥 표시는 진짜를 알려 주므로 감춘다. 찍기가 되지 않게 네트를 넘는 순간 가짜가 사라진다
  // 유령 공: 네트를 넘은 뒤 땅에 닿을 때까지 안 보인다. 바닥 그림자는 진하게 남아서, 그걸 보고 따라가면 받을 수 있다
  const gost=b.live&&G.special==='ghost'&&!G.bounces&&!rev&&b.y*b.vy>0; if(gost){ ball.visible=false; spot.scale.multiplyScalar(1.7); } spot.material.opacity=gost?.6:.35;
  const fake=b.live&&G.special==='clone'&&!G.bounces&&!rev&&b.y*b.vy<=0; if(fake) spot.visible=false;
  twins.forEach((m,i)=>{ m.visible=fake; if(fake){ m.position.copy(ball.position); m.quaternion.copy(ball.quaternion); m.scale.copy(ball.scale); m.position.x+=[[1,2],[-1,1],[-2,-1]][b.real||0][i]*Math.min(1.3,Math.max(0,IMP.t-.05)*3); } });
  mark.visible=!!rev?.landed; if(mark.visible){ mark.position.x=rev.x; mark.position.z=rev.y; }
  const hot=blaze(), [hx,hy]=IMP.at, gone=b===G.ball?99:Math.hypot(b.x-hx,b.y-hy);   // 공이 멈칫하는 동안에는 꼬리도 공보다 앞서지 않는다
  trail.forEach((m,i)=>{ const p=b.live&&b.trail[b.trail.length-18+i]; m.visible=!!p&&!rev&&!fake&&!gost&&(gone>98||Math.hypot(p[0]-hx,p[1]-hy)<=gone); if(m.visible){ m.position.set(p[0],p[2]+.1,p[1]); m.scale.setScalar((G.special?.26*Math.sqrt(size):b.spin==='smash'?.16:b.spin==='moon'?.17:.1)*(i+3)/20*(1+hot)); m.material.color.set(G.special?ULTC[G.special][i%2]:hot>.45?'#ffffff':TRAILC[b.spin]); m.material.opacity=i/18*(G.special?.85:b.spin==='moon'?.8:.45+.5*hot); } });
  // 카메라
  if(G.phase==='intro'&&!calm){
    const k=G.t, w=G.duo?.68:0, z=G.duo?4.9:4.2; if(k<1.7){ camTo.set(G.p.x-w+1.6-k*.5,1.5,G.p.y+z); lookTo.set(G.p.x-w+.35,.95,G.p.y); } else { camTo.set(G.o.x+w-1.6+(k-1.7)*.5,1.5,G.o.y+z); lookTo.set(G.o.x+w-.3,.95,G.o.y); } snap=k<.05||(k>1.7&&k<1.75);
  }else if(rev){                                                  // 판독: 선 높이에서 공 자국을 본다
    const side=rev.side, z=lerp(3,1.15,ease(clamp(G.t/REVIEW.show,0,1)));
    if(side) camTo.set(rev.x,z*.62,rev.y+z); else camTo.set(rev.x-(Math.sign(rev.x)||1)*z,z*.62,rev.y); lookTo.set(rev.x,.03,rev.y); snap=snap||G.t<.06;
  }else if(party){ const s=innerWidth<760?0:1.3; camTo.set(hero.x-s,1.5,hero.y+5.2); lookTo.set(hero.x-s,innerWidth<760?1.6:1.35,hero.y);
  }else chase(showing()?{...G.p,x:G.p.x*.5}:G.p,camTo,lookTo);
  const k=snap?1:1-Math.exp(-dt*(G.phase==='intro'?6:4)); cam.position.lerp(camTo,k); look.lerp(lookTo,k); cam.lookAt(look);
  if(G.shake>0&&!calm){ G.shake-=dt; cam.position.x+=rnd(-1,1)*G.shake*.3; cam.position.y+=rnd(-1,1)*G.shake*.3; }
  const split=G.versus&&!rev&&!party&&G.phase!=='intro'; kickCam(split); updateFx(dt,t); sceneNow.userData.crowd(t,G.hype); sceneNow.userData.move.forEach(f=>f(t));
  $('split').hidden=!split;
  aspect(cam,split?W/2/H:W/H); eyes[1].on=split; drawLabels(!!rev||G.phase==='intro'||party);
  if(!split){ renderer.render(sceneNow,cam); return; }
  // 대결: 같은 경기장에서 선수들만 반 바퀴 돌려 2P 시점을 만든다
  chase(G.o,camTo,lookTo); const e=eyes[1], k2=e.was?k:1; e.was=true; e.cam.position.lerp(camTo,k2); e.look.lerp(lookTo,k2); e.cam.lookAt(e.look); aspect(e.cam,W/2/H);
  renderer.setScissorTest(true); renderer.setViewport(0,0,W/2,H); renderer.setScissor(0,0,W/2,H); renderer.render(sceneNow,cam);
  dyn.rotation.y=Math.PI; for(const a of crew()) model(a).g.scale.setScalar(a.team==='o'?1:1.3);
  renderer.setViewport(W/2,0,W/2,H); renderer.setScissor(W/2,0,W/2,H); renderer.render(sceneNow,e.cam);
  dyn.rotation.y=0; renderer.setScissorTest(false); renderer.setViewport(0,0,W,H);
}
// ───────── 필살샷 컷신 ─────────
const cineScene=new THREE.Scene(), CINEBG={fire:'#ff9d1c',curve:'#0f8f88',quake:'#7a4524',clone:'#6a4fd6',giant:'#2f8f4e',hop:'#6cc93f',ice:'#2a8fd6',ghost:'#3a2f6b'}, cineCam=new THREE.PerspectiveCamera(32,1,.1,60), CINE=1.15;
cineScene.add(new THREE.HemisphereLight('#ffffff','#ffd0a0',2)); { const l=new THREE.DirectionalLight('#ffffff',2.6); l.position.set(-3,4,5); cineScene.add(l); }
const rays=mesh(new THREE.CircleGeometry(16,64),new THREE.MeshBasicMaterial({color:'#fff'}),0,1,-7,false); cineScene.add(rays);
const props=new THREE.Group(); cineScene.add(props); let cineFor=-1;
function cineProp(fx){
  const g=new THREE.Group(), [a,b]=ULTC[fx], A=M(a,{emissive:a,emissiveIntensity:.35}), B=M(b,{emissive:b,emissiveIntensity:.35});
  if(fx==='fire'){ const o=mesh(new THREE.ConeGeometry(.17,.55,14),A,0,.1,0), i=mesh(new THREE.ConeGeometry(.1,.34,14),B,0,.04,.09); g.add(blob(A,0,-.13,0,.17),o,i,blob(B,0,-.12,.09,.1)); }
  if(fx==='curve'){ const o=mesh(new THREE.TorusGeometry(.26,.05,10,30,5),A), i=mesh(new THREE.TorusGeometry(.13,.04,10,24,5),B); g.add(o,i); }
  if(fx==='quake') g.add(mesh(new THREE.DodecahedronGeometry(.24),A),mesh(new THREE.DodecahedronGeometry(.11),B,.24,-.12,.05));
  if(fx==='clone'){ const s=new THREE.Shape(); for(let i=0;i<10;i++){ const r=i%2?.12:.28, q=i*Math.PI/5+Math.PI/2; s[i?'lineTo':'moveTo'](Math.cos(q)*r,Math.sin(q)*r); } g.add(mesh(new THREE.ExtrudeGeometry(s,{depth:.07,bevelSize:.03,bevelThickness:.03,bevelSegments:3}),A)); }
  if(fx==='giant'){ g.add(blob(A,0,0,0,.25)); for(const x of [-.15,.15]){ const l=mesh(new THREE.TorusGeometry(.2,.016,8,36),B,x,0,0); l.rotation.y=Math.PI/2; g.add(l); } }
  if(fx==='hop') for(let k=0;k<4;k++){ const c=mesh(new THREE.TorusGeometry(.17,.035,10,28),k%2?B:A,0,-.2+k*.13,0); c.rotation.x=Math.PI/2-.22; g.add(c); }
  if(fx==='ice'){ for(let k=0;k<3;k++){ const c=mesh(new THREE.BoxGeometry(.07,.56,.07),k?A:B,0,0,0); c.rotation.z=k*Math.PI/3; g.add(c); for(const s of [-1,1]){ const d=mesh(new THREE.OctahedronGeometry(.075),B,-Math.sin(c.rotation.z)*.27*s,Math.cos(c.rotation.z)*.27*s,0); g.add(d); } } g.add(mesh(new THREE.OctahedronGeometry(.12),A,0,0,.03)); }
  if(fx==='ghost'){ g.add(blob(A,0,.06,0,.21),mesh(new THREE.CylinderGeometry(.21,.22,.2,20),A,0,-.05,0)); for(let k=0;k<6;k++){ const q=k*Math.PI/3; g.add(blob(A,Math.cos(q)*.15,-.16,Math.sin(q)*.15,.075,.09,.075)); } for(const x of [-.075,.075]) g.add(blob(M('#2b2350'),x,.07,.185,.033,.05,.03)); g.add(blob(M('#2b2350'),0,-.03,.2,.03,.035,.03)); }
  return g;
}
function dressCine(){
  const id=G.cine.who.ult, c=ULTS[id]; if(cineFor!==id){ cineFor=id; props.clear(); for(let i=0;i<9;i++) { const w=new THREE.Group(), o=cineProp(c.fx); if(c.fx==='giant') o.scale.setScalar(.6); w.add(o); props.add(w); }
    rays.material.map=paint(1024,1024,g=>{ g.translate(512,512); g.fillStyle=CINEBG[c.fx]; g.fillRect(-512,-512,1024,1024); const R=seedRand(5); for(let i=0;i<34;i++){ const q=i/34*6.283, w=.03+R()*.07; g.fillStyle=i%3?'#ffffff44':ULTC[c.fx][1]; g.beginPath(); g.moveTo(Math.cos(q)*70,Math.sin(q)*70); g.lineTo(Math.cos(q-w)*760,Math.sin(q-w)*760); g.lineTo(Math.cos(q+w)*760,Math.sin(q+w)*760); g.fill(); } }); rays.material.needsUpdate=true; }
  const q=model(G.cine.who); cineScene.add(q.g); q.g.visible=true; q.g.position.set(0,0,0); q.g.scale.setScalar(1);
}
function drawCine(t){
  const k=clamp(G.cine.t/CINE,0,1), q=model(G.cine.who); if(q.g.parent!==cineScene) dressCine();
  q.g.rotation.y=Math.PI-.15+(k<.5?0:.25*ease(clamp((k-.5)/.2,0,1))); q.pose({...demo,mood:'ult',k},t); if(!calm) rays.rotation.z=t*.5;
  const out=ease(clamp((k-.22)/.3,0,1)), burst=ease(clamp((k-.5)/.2,0,1)); cineCam.aspect=W/H; const far=innerWidth<760?1.55:1;
  cineCam.position.set(lerp(.35,-.25,out),lerp(1.5,1.25,out),lerp(1.75,6,out)*far-(k>.86?(k-.86)*14:0)); cineCam.lookAt(0,lerp(1.42,1.08,out),0); cineCam.updateProjectionMatrix();
  props.children.forEach((o,i)=>{ const a=i/9*6.283+t*(1.6+burst*3), r=.75+out*.35+burst*1.1; o.position.set(Math.cos(a)*r,1.05+Math.sin(a*2+i)*.35+burst*Math.sin(a)*.5,Math.sin(a)*r*.7-.1-burst*2.4); o.scale.setScalar(ease(clamp((k-.12-i*.02)/.15,0,1))*(1+burst*.35)); o.rotation.set(0,Math.sin(t*3+i)*.5,Math.sin(t*4+i)*.3); });
  renderer.render(cineScene,cineCam);
}
let bigR=null, demoP=1;                                                     // 메뉴에서 보여 줄 선수 (1P, 2P)
function showDemo(swing){
  const n=demoP===2?2:'', q=bodyFor('demo',PICK['look'+n]); if(shown!==q){ clearBodies(); menuScene.add(q.g); shown=q; q.g.position.set(0,0,0); q.g.scale.setScalar(1); q.g.visible=q.holder.visible=true; }
  q.setRacket(PICK['racket'+n]); q.g.visible=true;
  // 라켓을 꾸미는 동안에는 받침대 위에 라켓만 크게 세운다
  const big=now().part?.rack&&G.phase==='menu'&&!atHome, k=big?PICK['racket'+n]+PICK['look'+n].slice(9).join():''; if((bigR?.k||'')!==k){ if(bigR) freeParts(bigR.g); bigR=big?{k,g:buildRacket(RACKETS[PICK['racket'+n]],PICK['look'+n])}:null; if(big){ bigR.g.scale.setScalar(1.8); bigR.g.position.set(0,.6,0); menuScene.add(bigR.g); } }
  if(swing) demo.swing={kind:swing,t:-.12,z:1};
}
// 꾸미는 동안 끌거나 버튼을 눌러 돌려 본다. y: 지금 돈 정도, to: 갈 곳, sway: 저절로 살랑거리는 크기
const SPIN3={y:0,to:0,sway:.35,id:null,x:0,from:0}, facingBack=()=>Math.cos(SPIN3.to)<0;
const menuSpot=(y=.9)=>{ const v=new V3(0,y,0).project(menuCam); return [(v.x+1)/2*W-bleed,(1-v.y)/2*H].map(Math.round); };
function drawMenu(dt,t){
  if(atHome) return drawHome(dt,t);
  if(shown?.g.parent!==menuScene){ shown=null; showDemo(); }
  if(demo.swing&&(demo.swing.t+=dt*.8)>.62) demo.swing=null; demo.mood=demo.swing?'':'pose';
  const s=demo.swing; if(s&&s.t<0){ demo.swing={...s,t:0}; shown.pose(demo,t); demo.swing=s; } else shown.pose(demo,t);
  SPIN3.y=lerp(SPIN3.y,SPIN3.to,1-Math.exp(-dt*(SPIN3.id===null?7:30))); SPIN3.sway=lerp(SPIN3.sway,SPIN3.id!==null?0:Math.abs(Math.sin(SPIN3.to))<.05&&!facingBack()?.35:.12,1-Math.exp(-dt*4));
  shown.g.rotation.y=Math.PI+SPIN3.y+Math.sin(t*.7)*SPIN3.sway; menuCam.position.set(0,1.35,5.6); menuCam.lookAt(0,.88,0);
  if(bigR){ shown.g.visible=false; bigR.g.rotation.set(0,SPIN3.y+Math.sin(t*.8)*SPIN3.sway*2.1,-.12); }
  renderer.render(menuScene,menuCam); placeTurn();
}
// 선택 카드에 쓸 그림을 3D 모델에서 바로 찍는다
function shoot(sc,cm,w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; renderer.setPixelRatio(1); renderer.setSize(w,h,false); renderer.render(sc,cm); c.getContext('2d').drawImage(renderer.domElement,0,0); return c.toDataURL('image/png'); }
function makePictures(){
  const s=new THREE.Scene(); s.add(new THREE.HemisphereLight('#fff','#ffd9b0',2.2)); const l=new THREE.DirectionalLight('#fff',2.2); l.position.set(-2,3,4); s.add(l);
  const pc=new THREE.PerspectiveCamera(24,1,.1,30), out={};
  // 모드 그림
  out.modes=[[[0,-.35,0]],[[0,-.55,.45],[4,-.1,-.5]],[[0,-.25,.5,'cheer'],[1,.25,-.5,'cheer']],[[0,-1.05,.62],[2,1.05,-.62]],[[0,-.9,.7],[3,.9,-.7]],[[0,-.8,1.15],[1,-.8,.45],[3,.8,-.45],[5,.8,-1.15]]].map(list=>{ for(const [i,ry,x,mood] of list){ const q=bodyFor('shot'+i,BOTS[i].look); q.holder.visible=true; q.pose({...demo,ult:i,mood:mood||'pose'},.45); q.g.position.set(-x,0,0); q.g.rotation.y=Math.PI+ry; s.add(q.g); } pc.aspect=1.6; pc.updateProjectionMatrix(); pc.position.set(0,1.35,6.2); pc.lookAt(0,1.22,0); const u=shoot(s,pc,320,200); clearBodies(); return u; });
  out.ults=ULTS.map(u=>{ const g=cineProp(u.fx); g.rotation.set(.15,-.3,0); s.add(g); pc.aspect=1; pc.updateProjectionMatrix(); pc.position.set(0,.05,2.1); pc.lookAt(0,.05,0); const p=shoot(s,pc,200,200); s.remove(g); return p; });
  const cc=new THREE.PerspectiveCamera(40,1.6,.3,300); cc.position.set(0,9.5,27); cc.lookAt(0,1.6,-3); out.courts=COURTS.map((_,i)=>shoot(buildCourt(i),cc,320,200)); return out;
}
