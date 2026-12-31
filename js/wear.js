// 캐릭터 꾸미기: 모자, 얼굴 장식, 옷 색. 능력치에는 영향이 없다
// 한 사람의 차림은 숫자 하나로 주고받는다: 모자 + 얼굴*10 + 옷 색*100
const HATS=[['기본','원래 모습 그대로'],['야구 모자','챙이 있는 빨간 모자'],['왕관','오늘은 내가 챔피언'],['리본','커다란 분홍 리본'],['꽃','머리에 꽃 한 송이'],['고깔모자','파티에 온 것처럼'],['새싹','머리 위에 쏙'],['천사 링','반짝이는 금빛 링']].map(([name,note])=>({name,note}));
const FACES=[['기본','아무것도 없이'],['동그란 안경','똑똑해 보여요'],['선글라스','햇빛에도 끄떡없어요'],['하트 안경','눈에서 하트가 뿅'],['콧수염','점잖은 신사처럼'],['별 스티커','볼에 별 하나']].map(([name,note])=>({name,note}));
const TINTS=[['기본'],['빨강','#ff4b3e','#ffffff','#7a1f1a'],['주황','#ff8a2a','#ffffff','#5a3a1c'],['초록','#1fae5f','#eaff6b','#ffffff'],['파랑','#2f6bff','#ffffff','#1c2f6b'],['분홍','#ff8fc4','#ffffff','#ffffff'],['검정','#2c2d3d','#ffd23c','#2c2d3d'],['하양','#ffffff','#36b3ff','#36b3ff']].map(([name,shirt,trim,short],i)=>({name,note:i?'셔츠, 바지, 신발 색이 바뀌어요':'캐릭터의 원래 옷',shirt,trim,short}));
const wearOf=n=>(PICK['hat'+n]||0)+(PICK['face'+n]||0)*10+(PICK['tint'+n]||0)*100;
const splitWear=v=>[v%10,Math.floor(v/10)%10,Math.floor(v/100)];
function cleanWear(v){ const [h,f,t]=splitWear(Math.round(num(v,0,999))); return (HATS[h]?h:0)+(FACES[f]?f*10:0)+(TINTS[t]?t*100:0); }

// ───────── 모형 ─────────
const starShape=(a,b)=>{ const s=new THREE.Shape(); for(let i=0;i<10;i++){ const r=i%2?b:a, q=i*Math.PI/5+Math.PI/2; s[i?'lineTo':'moveTo'](Math.cos(q)*r,Math.sin(q)*r); } return s; };
const thick=(s,d,m)=>mesh(new THREE.ExtrudeGeometry(s,{depth:d,bevelSize:.008,bevelThickness:.008,bevelSegments:2}),m);
function buildHat(i){
  const g=new THREE.Group();
  if(i===1){ const m=M('#e8362b'), d=mesh(new THREE.SphereGeometry(.4,32,14,0,Math.PI*2,0,Math.PI/2),m); d.scale.set(1,.9,1); m.side=THREE.DoubleSide; const brim=blob(M('#c42218'),0,-.01,-.47,.26,.024,.24); brim.rotation.x=-.12; g.add(d,brim,blob(M('#fff'),0,.365,0,.035)); const p=blob(M('#fff'),0,.18,-.352,.055,.055,.03); p.rotation.x=.4; g.add(p); g.position.set(0,.105,.025); g.rotation.x=.1; }
  if(i===2){ const m=M('#ffc61a',{roughness:.25,metalness:.25}), b=mesh(new THREE.CylinderGeometry(.24,.22,.11,32,1,true),m,0,.4,0); m.side=THREE.DoubleSide; g.add(b);
    for(let k=0;k<6;k++){ const q=k*Math.PI/3+Math.PI/6, c=mesh(new THREE.ConeGeometry(.075,.15,4),m,Math.sin(q)*.225,.51,Math.cos(q)*.225); g.add(c,blob(M(k%2?'#ff4b3e':'#36b3ff'),Math.sin(q)*.235,.59,Math.cos(q)*.235,.028)); } }
  if(i===3){ const m=M('#ff5fa2'); for(const s of [-1,1]){ const w=blob(m,s*.15,.41,-.05,.155,.105,.06); w.rotation.z=s*.35; g.add(w); } g.add(blob(M('#ff9cc7'),0,.39,-.07,.06)); }
  if(i===4){ const m=M('#ffffff'); g.position.set(.2,.3,-.14); g.rotation.set(-.6,0,-.45); for(let k=0;k<6;k++){ const q=k*Math.PI/3; g.add(blob(m,Math.cos(q)*.085,.03,Math.sin(q)*.085,.062,.025,.062)); } g.add(blob(M('#ffc61a'),0,.045,0,.05)); for(const s of [-1,1]) g.add(blob(M('#2fae5f'),s*.13,-.005,.06,.075,.015,.04)); }
  if(i===5){ const c=mesh(new THREE.ConeGeometry(.19,.44,28),M('#36b3ff'),0,.53,0), y=M('#ffd23c'); g.add(c,blob(M('#ff5fa2'),0,.77,0,.06)); for(let k=0;k<9;k++){ const h=.36+k%3*.12, r=.19*(1-(h-.31)/.44), q=k*2.1; g.add(blob(y,Math.sin(q)*r,h,Math.cos(q)*r,.026)); } g.rotation.z=-.12; }
  if(i===6){ const m=M('#35b85a'), t=mesh(TUBE,m,0,.42,0); t.scale.set(.016,.2,.016); g.add(t); for(const s of [-1,1]){ const l=blob(m,s*.1,.55,0,.115,.025,.065); l.rotation.z=s*.45; g.add(l); } }
  if(i===7){ const r=mesh(new THREE.TorusGeometry(.2,.025,10,40),M('#ffd84a',{emissive:'#ffb700',emissiveIntensity:.5}),0,.56,.02); r.rotation.x=Math.PI/2-.15; g.add(r); }
  return g;
}
function buildFace(i,bear){
  const g=new THREE.Group(), z=-.345;
  const arms=m=>{ for(const s of [-1,1]){ const a=mesh(BOX1,m,s*.285,.015,-.18); a.scale.set(.014,.02,.3); a.rotation.y=s*.42; g.add(a); } const b=mesh(BOX1,m,0,.02,z-.005); b.scale.set(.06,.016,.016); g.add(b); };
  if(i===1){ const m=M('#2b2b3a'); for(const s of [-1,1]) g.add(mesh(new THREE.TorusGeometry(.095,.013,10,32),m,s*.13,.005,z)); arms(m); }
  if(i===2){ const m=M('#17171f',{roughness:.12}); for(const s of [-1,1]){ g.add(blob(m,s*.13,0,z+.01,.105,.08,.028)); const h=blob(new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.55}),s*.13-.035,.03,z-.017,.026,.013,.006); h.castShadow=false; g.add(h); } arms(m); }
  if(i===3){ const m=M('#ff3f7a',{roughness:.2}), s0=new THREE.Shape(); s0.moveTo(0,-.1); s0.bezierCurveTo(-.17,.01,-.1,.12,0,.05); s0.bezierCurveTo(.1,.12,.17,.01,0,-.1); for(const s of [-1,1]){ const h=thick(s0,.015,m); h.position.set(s*.13,.005,z-.012); g.add(h); } arms(m); }
  if(i===4){ const m=M('#4a2c1f'), d=bear?-.375:-.335; for(const s of [-1,1]){ const h=blob(m,s*.055,-.077,d,.068,.026,.025); h.rotation.z=-s*.28; g.add(h); } }
  if(i===5){ const h=thick(starShape(.062,.028),.01,M('#ffc61a')); h.position.set(.2,-.085,-.295); h.rotation.set(0,Math.PI-.6,.2); g.add(h); }
  return g;
}

// ───────── 차림까지 찍은 얼굴 그림 ─────────
const faceShots={};
function facePic(look,wear=0){
  if(!wear) return pics.chars[look]||''; const k=look+'/'+wear; if(faceShots[k]) return faceShots[k];
  const q=people[look], was=[q.g.parent,q.g.position.clone(),q.g.rotation.clone(),q.g.scale.x,q.g.visible,q.wear], tall=CHARS[look].style==='rabbit', sc=new THREE.Scene(), pc=new THREE.PerspectiveCamera(24,1,.1,30);
  sc.add(new THREE.HemisphereLight('#fff','#ffd9b0',2.2)); const l=new THREE.DirectionalLight('#fff',2.2); l.position.set(-2,3,4); sc.add(l);
  q.dress(wear); q.holder.visible=false; q.g.visible=true; q.pose({...demo,mood:'pose'},0); q.g.position.set(0,0,0); q.g.rotation.set(0,Math.PI-.2,0); q.g.scale.setScalar(1); sc.add(q.g);
  pc.position.set(0,1.6,tall?3.3:2.9); pc.lookAt(0,tall?1.5:1.44,0);
  const r=renderer.getPixelRatio(), w=renderer.getSize(new THREE.Vector2()); faceShots[k]=shoot(sc,pc,160,160); renderer.setPixelRatio(r); renderer.setSize(w.x,w.y,false);
  q.dress(was[5]); q.holder.visible=true; q.g.position.copy(was[1]); q.g.rotation.copy(was[2]); q.g.scale.setScalar(was[3]); q.g.visible=was[4]; if(was[0]) was[0].add(q.g); else q.g.removeFromParent();
  return faceShots[k];
}
const swatch=i=>{ const t=i?TINTS[i]:CHARS[PICK[now().who===2?'char2':'char']]; return 'data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="M34 18 12 30l8 20 10-4v32h40V46l10 4 8-20-22-12q-16 14-32 0z" fill="${t.shirt}" stroke="#25305a" stroke-opacity=".25" stroke-width="2"/><path d="M30 56h40v8H30z" fill="${t.trim}"/><path d="M30 74h40v18H53l-3-8-3 8H30z" fill="${t.short}" stroke="#25305a" stroke-opacity=".25" stroke-width="2"/></svg>`); };
