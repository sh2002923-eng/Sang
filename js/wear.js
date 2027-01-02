// 내 캐릭터 꾸미기. 능력치에는 영향이 없다
// 한 사람의 차림은 배열 하나로 저장하고 주고받는다: [성별, 피부, 머리 모양, 머리색, 모자, 얼굴, 장신구, 옷 색, 하의, 그리고 라켓의 프레임 색, 포인트 색, 줄 색, 그립 색, 무늬, 줄 그림, 그림 색, 장식, 그리고 상의]. 색은 '#rrggbb'
const named=l=>l.map(([name,note])=>({name,note}));
const SEXES=named([['남자','성별은 겉모습만 바꿔요'],['여자','성별은 겉모습만 바꿔요']]);
const SKINS=[['아주 밝은','#ffe6d6'],['밝은','#ffd0a8'],['살구빛','#f3b98c'],['황금빛','#dda06c'],['구릿빛','#c08050'],['갈색','#a86a44'],['짙은 갈색','#7c4a2e'],['아주 짙은','#54301f']].map(([n,c])=>({name:n+' 피부',note:'',c}));
const HAIRS=named([['짧은 머리','단정하고 시원하게'],['뾰족 머리','하늘로 솟은 머리'],['올백 머리','앞머리를 위로 넘겨서'],['가르마','가운데에서 양쪽으로'],['곱슬머리','동글동글 풍성하게'],['모히칸','가운데만 바짝'],['단발','턱까지 오는 길이'],['긴 생머리','등까지 찰랑찰랑'],['포니테일','뒤로 하나로 묶어서'],['양갈래','양쪽으로 묶어서'],['똥머리','위로 동그랗게'],['민머리','반짝반짝'],['덮은 머리','이마를 덮은 앞머리'],['긴 웨이브','앞머리 있는 긴 물결 머리']]);
const HAIRC=[['검정','#20202b'],['짙은 갈색','#4a2c1f'],['갈색','#7b4a2a'],['밝은 갈색','#b07a45'],['금발','#f2c84b'],['은발','#d8dbe6'],['하양','#ffffff'],['주황','#f07a28'],['빨강','#e0322c'],['분홍','#ff86bd'],['보라','#8c5bea'],['파랑','#2f6bff'],['하늘','#4cc9f0'],['초록','#22a65a'],['연두','#a5d83a']].map(([n,c])=>({name:n+' 머리',note:'',c}));
const HATS=named([['모자 없음','머리 모양 그대로'],['야구 모자','챙이 있는 빨간 모자'],['선캡','햇빛을 가려요'],['헤어밴드','땀을 막아 줘요'],['왕관','오늘은 내가 챔피언'],['리본','커다란 분홍 리본'],['꽃','머리에 꽃 한 송이'],['고깔모자','파티에 온 것처럼'],['새싹','머리 위에 쏙'],['천사 링','반짝이는 금빛 링'],['곰돌이 산타','곰 귀 머리띠에 작은 산타 모자'],['월계관','승리한 사람의 금빛 잎'],['번개 머리띠','번개 두 개가 까딱까딱'],['고양이 귀','네트 앞의 사냥꾼'],['토끼 귀','한쪽이 살짝 접힌 귀'],['다이아 왕관','모든 도전 과제를 깬 사람만'],['병아리 친구','머리 위에 올라앉은 병아리'],['프로펠러 모자','알록달록 모자 위에 바람개비'],['무지개 링','열다섯 시간을 함께한 사람의 빛'],['응원 머리띠','까딱까딱 하트 두 개'],['초승달 핀','달나라까지 띄운 사람']]);
const FACES=named([['장식 없음','맨얼굴'],['동그란 안경','똑똑해 보여요'],['선글라스','햇빛에도 끄떡없어요'],['하트 안경','눈에서 하트가 뿅'],['콧수염','점잖은 신사처럼'],['턱수염','듬직해 보여요'],['주근깨','콕콕 귀여운 점'],['별 스티커','볼에 별 하나'],['별 안경','나는야 슈퍼스타'],['픽셀 선글라스','완벽한 사람의 여유'],['하트 볼','양쪽 볼에 분홍 하트'],['불꽃 안경','지금은 아무도 못 말려요']]);
const ACCS=named([['액세서리 없음','가볍게'],['귀걸이','반짝이는 금 귀걸이'],['목걸이','금빛 목걸이'],['손목 밴드','선수처럼 양쪽 손목에'],['헤드폰','노래를 들으면서'],['스카프','목에 두른 빨간 스카프'],['나비넥타이','멋쟁이 신사'],['망토','달릴 때 펄럭펄럭'],['천사 날개','등에 달린 하얀 날개'],['금메달','최강을 이긴 증거'],['라켓 가방','라켓이 쏙 꽂힌 등가방'],['나비 날개','등에 달린 하늘빛 날개'],['챔피언 벨트','뒤집어 이긴 사람의 허리띠'],['날개 2쌍','한 시간을 함께한 하얀 날개'],['날개 3쌍','다섯 시간을 함께한 하얀 날개'],['날개 4쌍','열 시간을 함께한 대천사의 날개'],['황금 날개 4쌍','스무 시간을 함께한 전설']]);
const TINTS=[['빨강','#ff4b3e'],['주황','#ff8a2a'],['노랑','#ffc21a'],['연두','#9bd63a'],['초록','#1fae5f'],['청록','#17b6a7'],['하늘','#36b3ff'],['파랑','#2f6bff'],['남색','#27406e'],['보라','#8c5bea'],['분홍','#ff8fc4'],['갈색','#8a5a34'],['회색','#9aa3b5'],['검정','#2c2d3d'],['하양','#ffffff']].map(([n,c])=>({name:n+' 옷',note:'',c}));
const TOPS=named([['반팔 티','가볍고 시원하게'],['줄무늬 셔츠','얇은 줄무늬에 깔끔한 깃'],['겨울 니트','폭신한 털 깃과 눈꽃 무늬'],['후드티','편하게 뒤집어쓰는 모자'],['라품 테니스복','인하대 동아리 옷, 항상 검정']]);
const LEGS=named([['반바지','가장 기본'],['치마','팔랑팔랑'],['긴바지','다리까지 따뜻하게']]);
// 라켓 꾸미기. 색의 첫 칸은 고른 라켓의 원래 색
const RACKC=[['라켓 원래 색',''],['빨강','#ff4b3e'],['주황','#ff8a2a'],['노랑','#ffc21a'],['연두','#a5d83a'],['민트','#7fe3c8'],['하늘','#4cc3ff'],['파랑','#2f6bff'],['보라','#8c5bea'],['연보라','#cdb4ff'],['분홍','#ff6fb1'],['연분홍','#ffc9de'],['금색','#d9a520'],['검정','#22232f'],['하양','#ffffff']].map(([name,c])=>({name,note:c?'':'고른 라켓에 어울리는 색',c}));
const PATS=named([['위쪽 포인트','가장 기본'],['민무늬','한 가지 색으로 깔끔하게'],['반반','양쪽 색을 다르게'],['줄무늬','사탕처럼 알록달록'],['물방울','동글동글 점무늬'],['체크','바둑판처럼'],['무지개','일곱 빛깔'],['별가루','반짝반짝 하얀 별']]);
const LOGOS=named([['그림 없음','줄만 깔끔하게'],['하트','줄 위에 커다란 하트'],['별','줄 위에 커다란 별'],['스마일','웃는 얼굴'],['번개','찌릿찌릿'],['꽃','활짝 핀 꽃'],['고양이','귀 쫑긋'],['왕관','챔피언의 라켓']]);
const CHARMS=named([['장식 없음','가볍게'],['리본','목에 묶은 리본'],['하트','볼록한 하트'],['별','금빛 별'],['꽃','하얀 꽃 한 송이'],['날개','양쪽에 작은 날개'],['구슬 키링','손잡이 끝에 달랑달랑'],['방울','손잡이 끝에 금방울'],['금 트로피','네 코트를 정복한 라켓'],['테니스공','목에 매단 작은 공'],['다이아','필살샷을 모두 모은 빛']]);
// 제작자만 켤 수 있는 후광. maker는 제작자 코드를 확인한 기기에서만 켜진다 (maker.js)
let maker=false;
const AURAS=named([['후광 없음','평범한 척하기'],['금빛 후광','이 게임을 만든 사람의 빛'],['무지개 후광','일곱 빛깔로 빛나는 제작자']]);
// 꾸미기 탭. at: 배열에서의 자리, view: 카드 그림에서 볼 곳
const PARTS=[{k:'sex',tab:'성별',list:SEXES,view:'body'},{k:'skin',tab:'피부',list:SKINS},{k:'hair',tab:'머리',list:HAIRS},{k:'hairc',tab:'머리색',list:HAIRC,free:true},{k:'hat',tab:'모자',list:HATS,view:'hat'},{k:'face',tab:'얼굴',list:FACES},{k:'acc',tab:'액세서리',list:ACCS,view:'bust'},{k:'tint',tab:'옷 색',list:TINTS,free:true},{k:'legs',tab:'하의',list:LEGS,view:'body'},
  ...[['rframe','프레임',RACKC,1],['rpoint','포인트',RACKC,1],['rstr','줄 색',RACKC,1],['rgrip','그립',RACKC,1],['rpat','무늬',PATS],['rlogo','줄 그림',LOGOS],['rlogoc','그림 색',RACKC,1],['rcharm','장식',CHARMS]].map(([k,tab,list,free])=>({k,tab,list,free:!!free,rack:true})),
  {k:'top',tab:'상의',list:TOPS,view:'bust'},{k:'aura',tab:'후광',list:AURAS,view:'bust'}];
PARTS.forEach((p,i)=>p.at=i);
const partIndex=(p,look)=>p.free?p.list.findIndex(t=>t.c===look[p.at]):look[p.at];
const myParts=look=>look.filter((_,i)=>!PARTS[i].rack&&PARTS[i].k!=='aura').join(), withRacket=(host,look)=>host.map((v,i)=>PARTS[i].rack||PARTS[i].k==='aura'?look[i]:v);
const isHost=look=>myParts(look)===myParts(HOSTS[look[0]]);
// 기본 캐릭터 그대로일 때 성별을 바꾸면 그 성별의 기본 캐릭터가 된다
const partSet=(p,look,v)=>p.k==='sex'&&isHost(look)?withRacket(HOSTS[v],look):look.map((o,i)=>i===p.at?v:o);
// 두 기본 캐릭터가 한 팀인지. 모자나 액세서리는 달라도 된다
const isPair=list=>list.length===2&&[0,1].every(s=>list.some(a=>[0,2,3,17].every(i=>a.look[i]===HOSTS[s][i])));
const partValue=(p,i)=>p.free?p.list[i].c:i;
const okColor=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v.toLowerCase():d;
// 저장된 값과 상대가 보낸 값은 범위를 확인하고 쓴다
const cleanLook=v=>PARTS.map((p,i)=>p.free?okColor(v?.[i],PICK0[i]):Math.round(num(v?.[i],0,p.list.length-1,PICK0[i])));
// 캐릭터나 라켓 한쪽만 아무거나
const anyLook=(look,rack=false)=>PARTS.map((p,i)=>!!p.rack!==rack||p.k==='aura'?look[i]:['hat','face','acc'].includes(p.k)&&Math.random()<.4?0:partValue(p,oneOf0(p.list.map((_,n)=>n).filter(n=>!lockOf(p,n)))));
const oneOf0=l=>l[Math.floor(Math.random()*l.length)];
// 라켓에 실제로 칠할 색과 장식
const racketSkin=(k,r)=>({a:k[9]||r.a,b:k[10]||r.b,str:k[11]||'#ffffff',grip:k[12]||'#2b2b3a',pat:k[13],logo:k[14],logoc:k[15]||k[9]||r.a,charm:k[16]});
// 옷 색에 어울리는 줄무늬와 바지 색
const lightOf=c=>{ const n=parseInt(c.slice(1),16); return ((n>>16)*.3+(n>>8&255)*.59+(n&255)*.11)/255; };
const shade=(c,k)=>'#'+[16,8,0].map(s=>Math.round((parseInt(c.slice(1),16)>>s&255)*k).toString(16).padStart(2,'0')).join('');
const clothes=c=>{ const l=lightOf(c); return {shirt:c,trim:l>.9?'#36b3ff':l<.25?'#ffd23c':'#ffffff',short:l>.9?'#36b3ff':l<.25?'#e9ecf5':l>.62?'#3a3f58':shade(c,.42)}; };
const bodySpec=k=>({sex:k[0],skin:SKINS[k[1]].c,style:k[2],hair:k[3],hat:k[4],face:k[5],acc:k[6],...clothes(k[7]),...k[17]&&lightOf(k[7])>.9?{short:'#33405f',trim:'#ffffff'}:{},...k[17]===4?{shirt:'#1c1d25',short:'#262833',trim:'#ffffff'}:{},top:k[17]||0,aura:k[18]||0,skirt:k[8]===1,pants:k[8]===2,bulk:k[0]?.92:1.04});

// 컴퓨터 선수들
const BOTS=[['하루',[0,1,0,'#4a2c1f',3,0,0,'#1fae5f',0]],['미나',[1,2,8,'#f07a28',2,0,0,'#8c5bea',1]],['단',[0,5,1,'#20202b',0,0,3,'#ffc21a',0]],['소라',[1,0,6,'#2f6bff',5,0,0,'#ff8fc4',1]],['준',[0,3,3,'#20202b',0,1,0,'#36b3ff',2],3],['유리',[1,1,9,'#f2c84b',6,6,0,'#17b6a7',1]],['태오',[0,4,2,'#7b4a2a',0,2,2,'#2c2d3d',0],1],['루나',[1,6,4,'#20202b',0,0,1,'#ff8a2a',0]]].map(([name,look,top=0])=>({name,look:[...look,...RACK0,top,0]}));
const botName=look=>BOTS.find(b=>b.look===look||b.look.join()===look.join())?.name||'선수';

// ───────── 모형 ─────────
const starShape=(a,b)=>{ const s=new THREE.Shape(); for(let i=0;i<10;i++){ const r=i%2?b:a, q=i*Math.PI/5+Math.PI/2; s[i?'lineTo':'moveTo'](Math.cos(q)*r,Math.sin(q)*r); } return s; };
const thick=(s,d,m)=>mesh(new THREE.ExtrudeGeometry(s,{depth:d,bevelSize:.008,bevelThickness:.008,bevelSegments:2}),m);
// 머리카락. 모자를 쓰면 튀어나오는 부분은 만들지 않는다 (hat 1: 야구 모자)
function buildHair(i,m,hat){
  const g=new THREE.Group(), cap=hat===1||hat===17, B=(...a)=>{ const o=blob(m,...a); g.add(o); return o; }; if(i===11) return g;
  const dome=mesh(new THREE.SphereGeometry(.365,32,18,0,Math.PI*2,0,Math.PI*.52),m); dome.rotation.x=.62; m.side=THREE.DoubleSide; g.add(dome);
  const bangs=()=>{ if(!cap){ B(-.12,.2,-.22,.17,.11,.12); B(.16,.18,-.2,.12,.12,.12); } };
  if(i===0&&!cap) for(const [x,y,z,a] of [[-.16,.24,-.2,.13],[.02,.27,-.22,.14],[.18,.22,-.18,.12]]) B(x,y,z,a,a*.75,a);
  if(i===1&&!cap) for(let k=0;k<13;k++){ const a=k*2.4, r=.09+.022*k, s=mesh(new THREE.ConeGeometry(.095,.27,10),m), d=new V3(Math.cos(a)*r,.34,Math.sin(a)*r+.06).normalize(); s.position.copy(d).multiplyScalar(.4); s.quaternion.setFromUnitVectors(UP,d); g.add(s); }
  if(i===2&&!cap){ B(0,.31,-.17,.25,.13,.19); B(-.12,.27,-.24,.12,.11,.1); B(.12,.27,-.24,.12,.11,.1); B(0,.33,.03,.24,.09,.22); }
  if(i===3){ for(const s of [-1,1]){ if(!cap){ const o=B(s*.16,.2,-.19,.17,.1,.13); o.rotation.z=-s*.55; } B(s*.3,.02,-.09,.07,.15,.12); } }
  if(i===4) for(let k=0;k<30;k++){ const y=1-k/29*1.25, r=Math.sqrt(Math.max(0,1-y*y)), a=k*2.4, x=Math.cos(a)*r, z=Math.sin(a)*r; if((z<-.35&&y<.5)||(cap&&y>.15)) continue; B(x*.37,y*.35+.04,z*.36+.03,.125); }
  if(i===5&&!cap) for(let k=0;k<7;k++){ const a=-.95+k*.42, c=mesh(new THREE.ConeGeometry(.075,.3,10),m,0,Math.cos(a)*.42,Math.sin(a)*.42); c.rotation.x=a; g.add(c); }
  if(i===6){ B(0,-.02,.09,.385,.36,.32); for(const s of [-1,1]) B(s*.31,-.14,-.02,.09,.2,.15); if(!cap) B(0,.22,-.2,.25,.1,.13); }
  if(i===7){ B(0,-.1,.12,.375,.42,.27); B(0,-.42,.22,.3,.36,.13); for(const s of [-1,1]) B(s*.31,-.2,-.01,.085,.3,.14); bangs(); }
  if(i===8){ bangs(); g.add(blob(M('#ff5fa2'),0,.18,.36,.065)); B(0,.06,.5,.13,.2,.14); B(0,-.17,.54,.09,.17,.09); }
  if(i===9){ bangs(); for(const s of [-1,1]){ g.add(blob(M('#ff5fa2'),s*.36,.06,.1,.055)); B(s*.46,-.06,.12,.1,.17,.11); B(s*.48,-.27,.12,.07,.14,.08); } }
  // 앞머리 가닥. 이마의 둥근 면을 따라 놓는다
  const fringe=(l,w,h,y0)=>{ if(!cap) for(const [x,dy,r] of l){ const y=y0+dy, z=-Math.sqrt(Math.max(.01,.128-x*x*.95-y*y*.55)); const o=B(x,y,z,w,h,.055); o.rotation.z=r; } };
  // 뒷머리 가닥. 뒤통수의 겉면을 따라 내려가며 물결친다 (shape: 뒷머리를 이루는 타원들 [y,z,가로,세로,앞뒤])
  const backWave=(shape,n,wide,top,len,r,amp)=>{ for(let k=0;k<n;k++){ const u=n>1?k/(n-1)*2-1:0, L=len*(1-.13*u*u)*(k%2?.94:1), pts=Array.from({length:10},(_,j)=>{ const q=j/9, y=top-q*L, x=u*wide*Math.min(1,.62+q*1.3)+Math.sin(q*11+k*1.15)*amp*Math.min(1,q*4);
      let z=-1; for(const [cy,cz,a,b,c] of shape){ const d=1-(x/a)**2-((y-cy)/b)**2; if(d>0) z=Math.max(z,cz+c*Math.sqrt(d)); } return [x,y,z]; }).filter(p=>p[2]>-1).map(p=>new THREE.Vector3(p[0],p[1],p[2]-r*.3)); if(pts.length<4) continue;
      g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),16,r,7),m)); const e=pts.at(-1); B(e.x,e.y,e.z,r,r*1.5,r); } };
  if(i===12){ fringe([[-.28,-.045,-.35],[-.2,-.01,-.32],[-.115,.012,-.26],[-.03,-.012,-.2],[.06,.014,-.12],[.15,-.008,.12],[.23,.0,.3],[.29,-.045,.38]],.066,.12,.195); B(0,.25,-.1,.29,.13,.22); B(0,.08,.12,.36,.27,.27); for(const s of [-1,1]) B(s*.325,.05,-.05,.055,.15,.11); backWave([[0,0,.365,.365,.365],[.08,.12,.36,.27,.27]],9,.29,cap?.06:.27,cap?.3:.5,.05,.024); }
  if(i===13){ fringe([[-.24,.0,-.35],[-.15,-.01,-.14],[-.06,.005,.08],[.04,-.012,-.1],[.13,.0,.14],[.23,.0,.36]],.054,.115,.195); B(0,.24,-.1,.27,.13,.21); B(0,-.04,.13,.375,.38,.27); B(0,-.42,.2,.31,.34,.13);
    // 구불구불한 가닥을 양쪽에 네 줄씩
    for(const s of [-1,1]) for(const [k,x,z,len] of [[0,.3,-.13,.86],[1,.335,-.04,.95],[2,.335,.06,.98],[3,.27,-.17,.6]]){ const at=n=>new THREE.Vector3(s*(x*Math.min(1,.8+n*1.6)+n*.05+Math.sin(n*9+k*1.3)*.032*Math.min(1,n*3)),.16-n*len,z-n*.03+Math.cos(n*9+k*1.3)*.025), pts=Array.from({length:9},(_,n)=>at(n/8)); const o=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),22,k===3?.036:.056,8),m); g.add(o); const e=pts[8], r=k===3?.036:.056; B(e.x,e.y,e.z,r,r*1.5,r); }
    backWave([[0,0,.365,.365,.365],[-.04,.13,.375,.38,.27],[-.42,.2,.31,.36,.13]],8,.27,cap?.06:.26,cap?.8:1,.056,.032); }
  if(i===10){ bangs(); B(0,cap?.12:.4,cap?.42:.12,.15,.13,.15); if(!cap) g.add(blob(M('#ff5fa2'),0,.33,.09,.12,.035,.12)); }
  return g;
}
function buildHat(i,trim){
  const g=new THREE.Group();
  if(i===1){ const m=M('#e8362b'), d=mesh(new THREE.SphereGeometry(.4,32,14,0,Math.PI*2,0,Math.PI/2),m); d.scale.set(1,.9,1); m.side=THREE.DoubleSide; const brim=blob(M('#c42218'),0,-.01,-.47,.26,.024,.24); brim.rotation.x=-.12; g.add(d,brim,blob(M('#fff'),0,.365,0,.035)); const p=blob(M('#fff'),0,.18,-.352,.055,.055,.03); p.rotation.x=.4; g.add(p); g.position.set(0,.105,.025); g.rotation.x=.1; }
  if(i===2){ const v=mesh(new THREE.CylinderGeometry(.39,.39,.03,32,1,false,Math.PI*.68,Math.PI*.64),M('#fff'),0,.15,-.07); v.rotation.x=-.12; const b=mesh(new THREE.TorusGeometry(.355,.035,10,40),M('#fff'),0,.14,0); b.rotation.x=Math.PI/2; g.add(v,b); }
  if(i===3){ const b=mesh(new THREE.TorusGeometry(.355,.034,10,40),M(trim),0,.11,0); b.rotation.x=Math.PI/2+.12; g.add(b); }
  if(i===4){ const m=M('#ffc61a',{roughness:.25,metalness:.25}), b=mesh(new THREE.CylinderGeometry(.24,.22,.11,32,1,true),m,0,.4,0); m.side=THREE.DoubleSide; g.add(b);
    for(let k=0;k<6;k++){ const q=k*Math.PI/3+Math.PI/6, c=mesh(new THREE.ConeGeometry(.075,.15,4),m,Math.sin(q)*.225,.51,Math.cos(q)*.225); g.add(c,blob(M(k%2?'#ff4b3e':'#36b3ff'),Math.sin(q)*.235,.59,Math.cos(q)*.235,.028)); } }
  if(i===5){ const m=M('#ff5fa2'); for(const s of [-1,1]){ const w=blob(m,s*.15,.41,-.05,.155,.105,.06); w.rotation.z=s*.35; g.add(w); } g.add(blob(M('#ff9cc7'),0,.39,-.07,.06)); }
  if(i===6){ const m=M('#ffffff'), f=new THREE.Group(); f.position.set(.2,.3,-.14); f.rotation.set(-.6,0,-.45); for(let k=0;k<6;k++){ const q=k*Math.PI/3; f.add(blob(m,Math.cos(q)*.085,.03,Math.sin(q)*.085,.062,.025,.062)); } f.add(blob(M('#ffc61a'),0,.045,0,.05)); for(const s of [-1,1]) f.add(blob(M('#2fae5f'),s*.13,-.005,.06,.075,.015,.04)); g.add(f); }
  if(i===7){ const c=mesh(new THREE.ConeGeometry(.19,.44,28),M('#36b3ff'),0,.53,0), y=M('#ffd23c'); g.add(c,blob(M('#ff5fa2'),0,.77,0,.06)); for(let k=0;k<9;k++){ const h=.36+k%3*.12, r=.19*(1-(h-.31)/.44), q=k*2.1; g.add(blob(y,Math.sin(q)*r,h,Math.cos(q)*r,.026)); } g.rotation.z=-.12; }
  if(i===8){ const m=M('#35b85a'), t=mesh(TUBE,m,0,.42,0); t.scale.set(.016,.2,.016); g.add(t); for(const s of [-1,1]){ const l=blob(m,s*.1,.55,0,.115,.025,.065); l.rotation.z=s*.45; g.add(l); } }
  if(i===9){ const r=mesh(new THREE.TorusGeometry(.2,.025,10,40),M('#ffd84a',{emissive:'#ffb700',emissiveIntensity:.5}),0,.56,.02); r.rotation.x=Math.PI/2-.15; g.add(r); }
  if(i===10){ const fur=M('#b98a5c',{roughness:.95}), red=M('#e8362b'), b=mesh(new THREE.TorusGeometry(.372,.026,10,40,Math.PI),fur,0,.03,0); g.add(b); for(const s of [-1,1]) g.add(blob(fur,s*.27,.36,0,.125,.12,.06),blob(M('#e6c39a',{roughness:.95}),s*.27,.355,-.04,.075,.07,.035));
    const h=new THREE.Group(); h.position.set(.02,.4,0); h.rotation.z=-.25; const r=mesh(new THREE.TorusGeometry(.105,.036,10,24),M('#ffffff',{roughness:.95})); r.rotation.x=Math.PI/2; h.add(r,mesh(new THREE.ConeGeometry(.105,.2,20),red,0,.1,0),blob(M('#ffffff',{roughness:.95}),0,.215,0,.045)); g.add(h); }
  // 도전 과제 선물
  const band=m=>g.add(mesh(new THREE.TorusGeometry(.372,.024,10,40,Math.PI),m,0,.03,0));
  if(i===11){ const m=goldM(), R=.385; for(const s of [-1,1]) for(let k=0;k<8;k++){ const q=.16+k*.36, x=Math.sin(q)*R*s, z=-Math.cos(q)*R; for(const u of [0,1]){ const l=blob(m,x*(1+u*.05),.15+u*.055+k*.004,z*(1+u*.05),.075,.03,.016); l.rotation.set(0,s*q+(s<0?Math.PI:0),(u?.65:-.25)*-1); g.add(l); } } g.add(blob(M('#ff4b3e',{roughness:.2}),0,.18,-R-.015,.035)); }
  if(i===12){ band(M('#2b2b3a')); const sh=new THREE.Shape(); [[.03,.13],[-.07,-.01],[-.01,-.01],[-.04,-.13],[.07,.03],[.01,.03],[.06,.13]].forEach((p,n)=>sh[n?'lineTo':'moveTo'](...p)); for(const s of [-1,1]){ const t=mesh(TUBE,M('#2b2b3a'),s*.19,.45,0); t.scale.set(.012,.16,.012); t.rotation.z=-s*.3; const z=thick(sh,.03,M('#ffd21a',{emissive:'#ffae00',emissiveIntensity:.35})); z.scale.setScalar(1.15); z.position.set(s*.23,.64,.015); z.rotation.set(0,Math.PI,s*.15); g.add(t,z); } }
  if(i===13) { band(M('#2b2b3a')); for(const s of [-1,1]){ const o=mesh(new THREE.ConeGeometry(.125,.23,20),M('#2b2b3a'),s*.22,.4,0), p=mesh(new THREE.ConeGeometry(.075,.15,20),M('#ff9cc7'),s*.22,.385,-.035); for(const e of [o,p]){ e.scale.z=.45; e.rotation.z=-s*.3; } g.add(o,p); } }
  if(i===14){ const w=M('#ffffff',{roughness:.9}), p=M('#ffb3d1'); band(w); const ear=(x,y,r,k)=>{ const e=blob(w,x,y,0,.075,k,.045), n=blob(p,x,y,-.028,.042,k*.74,.03); e.rotation.z=n.rotation.z=r; g.add(e,n); }; ear(-.15,.58,.12,.24); ear(.16,.49,-.16,.15); ear(.27,.58,-1.15,.12); }
  if(i===15){ const m=M('#f4faff',{roughness:.2,emissive:'#9fc8ee',emissiveIntensity:.35,side:THREE.DoubleSide}), d=M('#5fe0ff',{roughness:.05,emissive:'#1aa8e0',emissiveIntensity:.45}), b=mesh(new THREE.CylinderGeometry(.29,.25,.11,36,1,true),m,0,.37,0); g.add(b); for(let k=0;k<8;k++){ const q=k*Math.PI/4, h=k%2?.13:.22, c=mesh(new THREE.ConeGeometry(.075,h,4),m,Math.sin(q)*.275,.42+h/2,-Math.cos(q)*.275), j=mesh(new THREE.OctahedronGeometry(k%2?.032:.05),d,Math.sin(q)*.285,.44+h,-Math.cos(q)*.285); g.add(c,j); if(!(k%2)){ const u=mesh(new THREE.OctahedronGeometry(.036),k%4?M('#ff5fa2',{roughness:.05}):d,Math.sin(q)*.285,.37,-Math.cos(q)*.285); g.add(u); } } }
  if(i===16){ const y=M('#ffd94a',{roughness:.9}), k=M('#ff9a2a'), d=M('#2b2340',{roughness:.2}); g.add(blob(y,0,.46,.02,.15,.125,.16),blob(y,0,.62,-.06,.105,.1,.1),blob(y,0,.5,.19,.05,.06,.06),blob(k,0,.605,-.165,.032,.02,.035)); for(const s of [-1,1]){ const w=blob(y,s*.145,.47,.03,.035,.075,.1); w.rotation.z=s*.35; g.add(w,blob(d,s*.045,.64,-.145,.014,.018,.012)); } const t=blob(y,0,.73,-.05,.014,.04,.014); t.rotation.x=.4; g.add(t); }
  if(i===17){ const C=['#ff4b3e','#ffd23c','#36b3ff','#4fcf63'], h=new THREE.Group(); h.position.set(0,.105,.025); h.rotation.x=.1; for(let k=0;k<8;k++){ const d=mesh(new THREE.SphereGeometry(.4,6,12,k*Math.PI/4,Math.PI/4,0,Math.PI/2),M(C[k%4],{side:THREE.DoubleSide})); d.scale.y=.9; h.add(d); } const r=mesh(new THREE.TorusGeometry(.395,.022,8,40),M('#ffffff')); r.rotation.x=Math.PI/2; const p=mesh(TUBE,M('#9aa3b5'),0,.41,0); p.scale.set(.014,.09,.014); h.add(r,p,blob(M('#ff4b3e'),0,.465,0,.032)); for(const s of [-1,1]){ const w=blob(M(s>0?'#36b3ff':'#ffd23c'),s*.14,.465,0,.13,.014,.045); w.rotation.x=s*.4; h.add(w); } g.add(h); }
  if(i===18) RAINBOW.forEach((c,k)=>{ const r=mesh(new THREE.TorusGeometry(.27-k*.021,.0125,8,48),M(c,{emissive:c,emissiveIntensity:.35}),0,.57,.02); r.rotation.x=Math.PI/2-.35; g.add(r); });
  if(i===19){ band(M('#ffffff')); for(const s of [-1,1]){ const t=mesh(TUBE,M('#ffffff'),s*.19,.46,0), m=M('#ff3f7a',{roughness:.25}), o=new THREE.Group(); t.scale.set(.012,.18,.012); t.rotation.z=-s*.3; o.position.set(s*.235,.65,0); o.rotation.z=-s*.2; o.add(blob(m,0,-.035,0,.062,.07,.04)); for(const q of [-1,1]){ const w=blob(m,q*.042,.022,0,.058,.06,.04); w.rotation.z=q*.4; o.add(w); } g.add(t,o); } }
  if(i===20){ const s=new THREE.Shape(); s.absarc(0,0,.13,.7,Math.PI*2-.7,false); s.absarc(.075,0,.095,Math.PI*2-1.1,1.1,true); const m=M('#ffe27a',{emissive:'#ffb700',emissiveIntensity:.4}), o=thick(s,.03,m), e=thick(starShape(.045,.02),.02,m); o.position.set(.22,.34,-.16); o.rotation.set(-.35,Math.PI+.35,.5); o.scale.setScalar(1.1); e.position.set(.17,.37,-.2); e.rotation.set(-.35,Math.PI-.35,.2); g.add(o,e); }
  return g;
}
function buildFace(i,c){
  const g=new THREE.Group(), z=-.345;
  const arms=m=>{ for(const s of [-1,1]){ const a=mesh(BOX1,m,s*.285,.015,-.18); a.scale.set(.014,.02,.3); a.rotation.y=s*.42; g.add(a); } const b=mesh(BOX1,m,0,.02,z-.005); b.scale.set(.06,.016,.016); g.add(b); };
  if(i===1){ const m=M('#2b2b3a'); for(const s of [-1,1]) g.add(mesh(new THREE.TorusGeometry(.095,.013,10,32),m,s*.13,.005,z)); arms(m); }
  if(i===2){ const m=M('#17171f',{roughness:.12}); for(const s of [-1,1]){ g.add(blob(m,s*.13,0,z+.01,.105,.08,.028)); const h=blob(new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.55}),s*.13-.035,.03,z-.017,.026,.013,.006); h.castShadow=false; g.add(h); } arms(m); }
  if(i===3){ const m=M('#ff3f7a',{roughness:.2}), s0=new THREE.Shape(); s0.moveTo(0,-.1); s0.bezierCurveTo(-.17,.01,-.1,.12,0,.05); s0.bezierCurveTo(.1,.12,.17,.01,0,-.1); for(const s of [-1,1]){ const h=thick(s0,.015,m); h.position.set(s*.13,.005,z-.012); g.add(h); } arms(m); }
  if(i===4||i===5){ const m=M(c.hair,{roughness:.75}); if(i===4) for(const s of [-1,1]){ const h=blob(m,s*.055,-.077,-.335,.068,.026,.025); h.rotation.z=-s*.28; g.add(h); }
    else{ for(const s of [-1,1]){ g.add(blob(m,s*.27,-.13,-.13,.055,.12,.08)); const h=blob(m,s*.14,-.23,-.2,.12,.075,.08); h.rotation.z=-s*.45; g.add(h); } g.add(blob(m,0,-.265,-.2,.13,.085,.09)); } }
  if(i===6){ const m=M(shade(c.skin,.66)); for(const [x,y] of [[.15,-.075],[.2,-.055],[.24,-.085],[.19,-.105]]) for(const s of [-1,1]){ const d=Math.sqrt(1-(x/.34)**2-(y/.325)**2)*.325; g.add(blob(m,s*x,y,-d-.002,.011,.011,.006)); } }
  if(i===7){ const h=thick(starShape(.062,.028),.01,M('#ffc61a')); h.position.set(.2,-.085,-.295); h.rotation.set(0,Math.PI-.6,.2); g.add(h); }
  if(i===8){ const m=M('#ffc61a',{roughness:.2}), k=M('#2b2340',{roughness:.1}); for(const s of [-1,1]){ const o=thick(starShape(.15,.078),.014,m), n=thick(starShape(.1,.052),.012,k); o.position.set(s*.14,.005,z-.006); n.position.set(s*.14,.005,z-.024); g.add(o,n); } arms(m); }
  if(i===9){ const m=M('#101018',{roughness:.2}), w=M('#ffffff'), px=(x,y,a,b,c=m,d=0)=>{ const o=mesh(BOX1,c,x,y,z-.012-d); o.scale.set(a,b,.03); g.add(o); }; px(0,.055,.58,.036); for(const s of [-1,1]){ px(s*.14,.02,.216,.036); px(s*.14,-.016,.18,.036); px(s*.14,-.052,.108,.036); } for(const s of [-1,1]){ px(s*.14+.05,.02,.036,.034,w,.004); px(s*.14+.014,-.016,.036,.034,w,.004); } arms(m); }
  if(i===10){ const m=M('#ff6f9f',{roughness:.5}), h=new THREE.Shape(); h.moveTo(0,-.045); h.bezierCurveTo(-.085,.01,-.05,.062,0,.026); h.bezierCurveTo(.05,.062,.085,.01,0,-.045); for(const s of [-1,1]){ const o=thick(h,.006,m); o.position.set(s*.205,-.085,-.272); o.rotation.set(.15,Math.PI-s*.62,-s*.12); g.add(o); } }
  if(i===11){ const a=M('#ff5a1f',{roughness:.3}), y=M('#ffc61a',{roughness:.3}), k=M('#2b1830',{roughness:.1}), fl=q=>{ const h=new THREE.Shape(); [[-.1,-.03],[-.085,.07],[-.045,.045],[-.01,.145],[.03,.06],[.075,.12],[.1,0],[.07,-.075],[0,-.1],[-.07,-.085]].forEach((p,n)=>h[n?'lineTo':'moveTo'](p[0]*q,p[1]*q)); return h; }; for(const s of [-1,1]){ const o=thick(fl(1.2),.012,a), n=thick(fl(.95),.01,y), e=blob(k,s*.14,-.012,z-.026,.066,.052,.014); o.position.set(s*.14,0,z-.004); n.position.set(s*.14,0,z-.016); o.scale.x=n.scale.x=s; a.side=y.side=THREE.DoubleSide; g.add(o,n,e); } arms(a); }
  return g;
}
// 상의 옷감. 1 줄무늬 셔츠, 2 겨울 니트
const clothPaint=(top,c)=>paint(512,256,(g,w,h)=>{
  const pale=lightOf(c)>.6; g.fillStyle=c; g.fillRect(0,0,w,h);
  if(top===1){ g.fillStyle=pale?'#7f93b8':'#ffffffb0'; for(let x=4;x<w;x+=16) g.fillRect(x,0,2.5,h); }
  if(top===2){ const A=pale?'#5f6f8f':'#ffffff', B2=pale?'#a9cdf0':'#ffffffa0', dia=(x,y,r,f)=>{ g.fillStyle=f; g.beginPath(); g.moveTo(x,y-r); g.lineTo(x+r*.8,y); g.lineTo(x,y+r); g.lineTo(x-r*.8,y); g.fill(); };
    for(let i=0;i<16;i++){ const x=i*32+16; dia(x,128,19,A); dia(x,128,8,c); dia(x+16,128,7,B2); for(const y of [92,164]){ dia(x,y,6,B2); dia(x+16,y,5,A); } dia(x+(i%2?0:16),58,7,B2); dia(x+(i%2?16:0),204,7,A); } }
});
// 라품 테니스복. 그림 한 장을 모두가 같이 쓴다. 가운데가 등, 양 끝이 지퍼가 있는 앞이다
const SLAB={   // 등의 큰 글씨. 폰마다 글꼴이 달라서 모양을 직접 그린다. [너비, 네모들, 다각형들, 파낼 곳]
  L:[8,[[0,0,5,2],[1.2,0,2.6,10],[0,8,8,2],[6,5.6,2,4.4]]],
  A:[10,[],[[3.4,0,6.6,0,9.2,8,10,8,10,10,5.9,10,5.9,8,6.6,8,6.2,6.7,3.8,6.7,3.4,8,4.1,8,4.1,10,0,10,0,8,.8,8]],[[5,2.5,5.7,5,4.3,5]]],
  P:[8.6,[[0,0,5,2],[1.2,0,2.7,10],[0,8,5.2,2]],[[3.9,0,6.3,0,7.8,.8,8.6,2.2,8.6,4.2,7.8,5.6,6.3,6.4,3.9,6.4]],[[3.9,1.9,5.4,1.9,6,2.5,6,3.9,5.4,4.5,3.9,4.5]]],
  U:[9.4,[[0,0,4.6,2],[4.9,0,4.5,2],[1,0,2.6,7],[5.8,0,2.6,7]],[[1,6.5,3.6,6.5,3.9,7.6,4.7,8,5.5,7.6,5.8,6.5,8.4,6.5,8,8.6,6.6,9.8,4.7,10.1,2.8,9.8,1.4,8.6]]],
  M:[11.6,[[0,0,3.6,2],[8,0,3.6,2],[1,0,2.4,10],[8.2,0,2.4,10],[0,8,4.4,2],[7.2,8,4.4,2]],[[1,0,3.8,0,5.8,4.4,7.8,0,10.6,0,6.8,8,4.8,8]]],
  E:[8.2,[[0,0,8,2],[1.2,0,2.6,10],[0,8,8.2,2],[6,0,2,3.6],[6.2,6.2,2,3.8],[3,4.1,3,1.8],[4.9,3.2,1.5,3.6]]]};
function clubPaint(){
  if(clubPaint.tex) return clubPaint.tex;
  const INK='#1c1d25', t=paint(2048,1024,(g,w,h)=>{
    g.fillStyle=INK; g.fillRect(0,0,w,h); g.textAlign='center'; g.textBaseline='middle'; g.lineJoin=g.lineCap='round';
    const words=(s,y,size,wide)=>{ g.save(); g.translate(w/2,y); g.font=`700 ${size}px Georgia,"Times New Roman","Noto Serif",serif`; g.scale(wide/g.measureText(s).width,1); g.fillText(s,0,0); g.restore(); };
    const poly=p=>{ g.beginPath(); for(let i=0;i<p.length;i+=2) g[i?'lineTo':'moveTo'](p[i],p[i+1]); g.fill(); };
    // 등: INHA UNIVERSITY, LAPAUME, 교차한 라켓과 공, TENNIS CLUB
    g.save(); g.translate(0,-62); g.fillStyle='#ffffff'; words('INHA UNIVERSITY',272,72,540);
    const T=[...'LAPAUME'], gap=.7, W=T.reduce((a,c)=>a+SLAB[c][0]+gap,-gap), k=650/W; g.save(); g.translate(w/2-325,326); g.scale(k,16.6);
    for(const c of T){ const [cw,rs,ps=[],hs=[]]=SLAB[c]; g.fillStyle='#ffffff'; for(const q of rs) g.fillRect(...q); ps.forEach(poly); g.fillStyle=INK; hs.forEach(poly); g.translate(cw+gap,0); } g.restore();
    for(const s of [-1,1]){ g.save(); g.translate(w/2,706); g.scale(1.08,1.04); g.rotate(s*.72); g.strokeStyle='#ffffff'; g.lineWidth=3; g.save(); g.beginPath(); g.ellipse(0,-128,47,64,0,0,7); g.clip(); for(let i=-4;i<5;i++){ g.beginPath(); g.moveTo(i*11,-200); g.lineTo(i*11,-60); g.stroke(); } for(let i=-6;i<7;i++){ g.beginPath(); g.moveTo(-50,-128+i*11); g.lineTo(50,-128+i*11); g.stroke(); } g.restore();
      g.lineWidth=9; g.beginPath(); g.ellipse(0,-128,47,64,0,0,7); g.stroke(); g.beginPath(); g.moveTo(-20,-70); g.lineTo(0,-34); g.lineTo(20,-70); g.moveTo(0,-34); g.lineTo(0,10); g.stroke(); g.lineWidth=17; g.beginPath(); g.moveTo(0,10); g.lineTo(0,58); g.stroke(); g.restore(); }
    g.strokeStyle='#ffffff'; g.lineWidth=5; g.beginPath(); g.arc(w/2,560,21,0,7); g.stroke(); g.lineWidth=3; g.beginPath(); g.arc(w/2-22,548,24,-.5,1.3); g.stroke();
    g.fillStyle='#ffffff'; words('TENNIS CLUB',818,68,440); g.restore();
    // 옆구리의 은색 줄 두 가닥씩
    g.strokeStyle='#c3c7d2'; g.lineWidth=9; for(const s of [-1,1]) for(const [a,b2,y] of [[400,330,420],[545,600,470]]){ g.beginPath(); g.moveTo(w/2+s*470,y); g.bezierCurveTo(w/2+s*a,y+150,w/2+s*b2,y+300,w/2+s*b2,h); g.stroke(); }
    // 앞: 지퍼와 왼쪽 가슴의 학교 마크
    for(const x of [0,w]){ g.fillStyle='#0b0c11'; g.fillRect(x-20,0,40,h); g.fillStyle='#aeb3c0'; for(let y=0;y<h;y+=12) g.fillRect(x-8,y,16,8); }
    const cx=212, cy=345, R=78; g.fillStyle='#ffffff'; g.beginPath(); g.arc(cx,cy,R,0,7); g.fill(); g.strokeStyle='#1f3f8f'; g.lineWidth=3; g.beginPath(); g.arc(cx,cy,R-4,0,7); g.stroke(); g.beginPath(); g.arc(cx,cy,R-29,0,7); g.stroke();
    g.fillStyle='#16306f'; const ring=(s,a,step,f,up)=>{ g.font=f; [...s].forEach((c,i)=>{ const q=a+(i-(s.length-1)/2)*step; g.save(); g.translate(cx+Math.cos(q)*(R-16),cy+Math.sin(q)*(R-16)); g.rotate(q+(up?1:-1)*Math.PI/2); g.fillText(c,0,0); g.restore(); }); };
    ring('인하대학교',-Math.PI/2,.42,'700 21px sans-serif',true); ring('INHA UNIVERSITY',Math.PI/2,-.19,'700 15px Georgia,serif',false);
    g.fillStyle='#2f6fe0'; poly([cx-31,cy-25,cx-14,cy-25,cx-14,cy-34,cx+14,cy-34,cx+14,cy-25,cx+31,cy-25,cx+31,cy+18,cx,cy+37,cx-31,cy+18]); g.fillStyle='#8fb8ff'; poly([cx-31,cy-4,cx-10,cy+6,cx+10,cy-2,cx+31,cy+6,cx+31,cy-25,cx+14,cy-25,cx+14,cy-34,cx-14,cy-34,cx-14,cy-25,cx-31,cy-25]);
    g.strokeStyle='#ffffff'; g.lineWidth=6; g.beginPath(); g.moveTo(cx-5,cy-25); g.lineTo(cx-5,cy+2); g.lineTo(cx-14,cy+8); g.moveTo(cx+7,cy-25); g.lineTo(cx+7,cy+4); g.stroke();
  });
  t.wrapS=THREE.RepeatWrapping; return clubPaint.tex=t;
}
// 엉덩이까지 내려오는 겉옷 모양. 옆으로 돌아가는 자리를 반 바퀴 밀어 그림 가운데가 등에 오게 한다
function clubCoat(b){
  const o=new THREE.LatheGeometry([[.19,-.075],[.236,-.07],[.241,-.03],[.234,.06],[.225,.16],[.22,.28],[.213,.34],[.192,.4],[.15,.45],[.1,.485],[.001,.49]].map(([x,y])=>new THREE.Vector2(x,y)),40), P=o.attributes.position, U=o.attributes.uv;
  for(let i=0;i<P.count;i++) U.setXY(i,U.getX(i)+.5,(P.getY(i)+.08)/.57); const m=mesh(o,M('#ffffff',{map:clubPaint()})); m.scale.set(b,1,b*.82); return m;
}
// 깃, 단추, 모자처럼 옷에 붙는 것
function buildTop(top,c,cloth,b){
  const g=new THREE.Group();
  if(top===1){ const m=M(c.shirt); for(const s of [-1,1]){ const f=blob(m,s*.08,.415,-.16*b,.085,.032,.05); f.rotation.set(.5,s*.3,-s*.55); g.add(f); } for(let i=0;i<4;i++) g.add(blob(M('#8c98b0'),0,.33-i*.095,-(.178+(i&&i<3?.004:0))*b,.013,.013,.007)); }
  if(top===2){ const m=M(lightOf(c.shirt)>.6?'#ffffff':'#f6efe6',{roughness:1}); for(let i=0;i<13;i++){ const a=i/13*Math.PI*2; g.add(blob(m,Math.sin(a)*.17*b,.425+Math.cos(a)*.02,Math.cos(a)*.145,.082,.07,.078)); } }
  if(top===3){ const h=blob(cloth,0,.4,.13,.19*b,.13,.12), p=blob(cloth,0,.12,-.155*b,.12,.07,.045); g.add(h,p); for(const s of [-1,1]){ g.add(blob(cloth,s*.09,.44,-.08,.09,.05,.07)); const l=mesh(TUBE,M(c.trim),s*.05,.33,-.185*b); l.scale.set(.009,.12,.009); g.add(l); } }
  if(top===4){   // 목까지 올라오는 깃과 끝까지 잠근 지퍼
    const k=mesh(new THREE.LatheGeometry([[.168,.405],[.158,.44],[.143,.475],[.136,.505],[.128,.514],[.118,.508],[.114,.47]].map(([x,y])=>new THREE.Vector2(x,y)),32),M('#262832',{side:THREE.DoubleSide})); k.scale.set(b,1,b*.86); g.add(k);
    const zip=M('#aeb3c0',{roughness:.3}), up=mesh(BOX1,zip,0,.462,-.132*b); up.scale.set(.011,.095,.012); up.rotation.x=.3; g.add(up); g.add(blob(zip,0,.4,-.166*b,.014,.03,.011)); }
  return g;
}
const goldM=()=>M('#ffc61a',{roughness:.22,metalness:.3});
// 머리에 다는 장신구
function buildEar(i){
  const g=new THREE.Group();
  if(i===1) for(const s of [-1,1]){ const r=mesh(new THREE.TorusGeometry(.05,.014,8,24),goldM(),s*.385,-.135,-.01); r.rotation.y=Math.PI/2; g.add(r); }
  if(i===4){ const m=M('#2c2d3d',{roughness:.3}), b=mesh(new THREE.TorusGeometry(.405,.028,10,36,Math.PI),m,0,0,.02); g.add(b); for(const s of [-1,1]) g.add(blob(m,s*.39,-.02,.01,.06,.115,.105),blob(M('#ff4b3e',{roughness:.3}),s*.435,-.02,.01,.028,.075,.07)); }
  return g;
}
// 몸에 두르는 장신구
function buildNeck(i,b,far=0){   // far: 긴 머리에 묻히지 않게 등에서 더 떼는 거리
  const g=new THREE.Group();
  if(i===2){ const r=mesh(new THREE.TorusGeometry(.145,.014,8,32),goldM(),0,.42,-.03); r.rotation.x=Math.PI/2-.42; r.scale.set(b,1,1); g.add(r,blob(goldM(),0,.345,-.2*b,.035)); }
  if(i===5){ const m=M('#e8362b'), r=mesh(new THREE.TorusGeometry(.125,.055,10,28),m,0,.46,0); r.rotation.x=Math.PI/2; const t=blob(m,.07,.31,-.195*b,.05,.14,.03); t.rotation.z=.2; g.add(r,t); }
  if(i===6){ const m=M('#e8362b'); for(const s of [-1,1]){ const w=blob(m,s*.07,.4,-.17*b,.07,.05,.035); w.rotation.z=s*.25; g.add(w); } g.add(blob(M('#a81f17'),0,.4,-.19*b,.026)); }
  if(i===7){ const m=M('#d3222f',{side:THREE.DoubleSide}), k=mesh(new THREE.CylinderGeometry(.17,.36,.72,20,1,true,-1.05,2.1),m,0,.1,.07); g.add(k); const r=mesh(new THREE.TorusGeometry(.13,.035,8,28),M('#ffc61a'),0,.455,0); r.rotation.x=Math.PI/2; g.add(r); g.userData.cape=k; }
  if(i===8){ const m=M('#ffffff',{roughness:.9,emissive:'#ffffff',emissiveIntensity:.12}); for(const s of [-1,1]){ for(let n=0;n<5;n++){ const w=blob(m,s*(.2+n*.075),.4-n*.085+(n<2?n*.05:.05),.21*b+.03,.17-n*.014,.06,.035); w.rotation.z=s*(.75-n*.3); g.add(w); } g.add(blob(m,s*.1,.3,.19*b,.08,.1,.05)); } }
  if(i===9){ const r=M('#2f6bff'), q=mesh(new THREE.TorusGeometry(.15,.02,8,32),r,0,.43,-.02); q.rotation.x=Math.PI/2-.4; q.scale.set(b,1,1); g.add(q); for(const s of [-1,1]){ const t=mesh(BOX1,r,s*.045,.29,-.222*b); t.scale.set(.035,.17,.012); t.rotation.set(-.12,0,-s*.42); g.add(t); } const d=mesh(new THREE.CylinderGeometry(.088,.088,.028,32),goldM(),0,.19,-.25*b); d.rotation.x=Math.PI/2; const e=thick(starShape(.05,.022),.01,M('#fff3c0')); e.position.set(0,.19,-.25*b-.028); g.add(d,e); }
  if(i===10){ const m=M('#2f6bff'), l=M('#1d3f9c'), w=M('#ffffff'), a=mesh(new THREE.CapsuleGeometry(.15,.16,6,18),m,0,.24,.2*b+far+.07), p=blob(l,0,.15,.2*b+far+.17,.115,.085,.07); a.scale.set(1,1,.62); g.add(a,p,blob(w,0,.17,.2*b+far+.235,.022,.022,.012)); for(const s of [-1,1]){ const t=mesh(new THREE.TorusGeometry(.15,.02,8,24,Math.PI*1.1),l,s*.13*b,.28,0); t.rotation.set(0,Math.PI/2,0); t.rotation.z=-.15; t.scale.set(1.12*b,1,1); g.add(t); }
    const h=mesh(TUBE,M('#2b2b3a'),.09,.5,.2*b+far+.06); h.scale.set(.022,.2,.022); h.rotation.z=-.3; const r=blob(M('#c8f04a',{roughness:.9}),-.07,.45,.2*b+far+.06,.055); g.add(h,r); }
  if(i===11){ const A=M('#58c8ff',{roughness:.4,side:THREE.DoubleSide,emissive:'#1f8fe0',emissiveIntensity:.25}), P=M('#c9a2ff',{roughness:.4}), w=M('#ffffff'); g.add(blob(M('#2b2b3a'),0,.28,.2*b+far+.03,.03,.14,.03)); for(const s of [-1,1]){ const o=new THREE.Group(); o.position.set(s*.02,.3,.2*b+far+.035); o.rotation.y=-s*.28; const u=blob(A,s*.22,.14,0,.235,.17,.018), d=blob(A,s*.17,-.13,0,.165,.13,.018), u2=blob(P,s*.24,.15,.006,.15,.1,.02), d2=blob(P,s*.18,-.135,.006,.09,.07,.02); u.rotation.z=u2.rotation.z=s*.5; d.rotation.z=d2.rotation.z=-s*.5; o.add(u,d,u2,d2); for(const [x,y] of [[.37,.27],[.41,.19],[.28,-.2]]) o.add(blob(w,s*x,y,.008,.022,.022,.018)); g.add(o); } }
  // 플레이 시간 선물. 위에서 아래로 부채처럼 펼친 여러 쌍의 날개
  if(i>12){ const n=Math.min(4,i-11), gold=i===16, m=gold?M('#ffd24a',{roughness:.35,metalness:.2,emissive:'#ff9d00',emissiveIntensity:.35}):M('#ffffff',{roughness:.9,emissive:'#ffffff',emissiveIntensity:.12}), tip=gold?M('#fff0b0',{emissive:'#ffc94a',emissiveIntensity:.5}):M('#dcebff',{roughness:.9,emissive:'#bcd8ff',emissiveIntensity:.2});
    for(let p=0;p<n;p++){ const u=p/(n-1), ang=.62-u*(n===2?1.05:n===3?1.35:1.6), len=(1-.3*Math.abs(u-.3))*(n===2?.92:1); for(const s of [-1,1]){ const o=new THREE.Group(); o.position.set(s*.06,.36-u*.16,.21*b+.03+far+p*.028); o.rotation.z=s*ang; o.scale.set(len,len*(n===2?1.5:n===3?1.2:1),len); for(let k=0;k<5;k++){ const w=blob(k===4?tip:m,s*(.13+k*.1),.03-k*.012,0,.15-k*.01,.055-k*.004,.026), v=blob(m,s*(.14+k*.085),-.045-k*.004,.004,.09,.05,.022); v.rotation.z=-s*(.75-k*.1); w.rotation.z=s*(.12-k*.03); o.add(w,v); } g.add(o); } } }
  if(i===12){ const k=M('#2b2340'), t=mesh(new THREE.CylinderGeometry(.24,.24,.085,32,1,true),k,0,.1,0), d=mesh(new THREE.CylinderGeometry(.1,.1,.03,32),goldM(),0,.1,-.24*b*.86-.005), e=thick(starShape(.062,.027),.012,M('#ff4b3e')); k.side=THREE.DoubleSide; t.scale.set(b,1,b*.86); d.rotation.x=Math.PI/2; d.scale.x=1.25; e.position.set(0,.1,-.24*b*.86-.034); g.add(t,d,e); for(const s of [-1,1]){ const q=mesh(new THREE.CylinderGeometry(.05,.05,.025,24),goldM(),s*.16*b,.1,-.18*b*.86-.018); q.rotation.set(Math.PI/2,0,s*.72); g.add(q); } }
  return g;
}

// ───────── 카드에 넣을 그림 ─────────
const lookShots=new Map();
function facePic(look,view='face',size=160){
  const k=look.join()+view; if(lookShots.has(k)) return lookShots.get(k); if(lookShots.size>150) lookShots.clear();
  const q=bodyFor('photo',look), sc=facePic.sc||=(()=>{ const s=new THREE.Scene(); s.add(new THREE.HemisphereLight('#fff','#ffd9b0',2.2)); const l=new THREE.DirectionalLight('#fff',2.2); l.position.set(-2,3,4); s.add(l); return s; })(), pc=facePic.pc||=new THREE.PerspectiveCamera(24,1,.1,30), back=view==='back'||view==='print', bust=back||view==='bust';
  q.holder.visible=false; q.g.visible=true; q.pose({...demo,mood:'pose'},0); q.g.position.set(0,0,0); q.g.rotation.set(0,view==='print'?-.12:back?-.5:Math.PI-.2,0); q.g.scale.setScalar(1); sc.add(q.g);
  if(view==='hat'){ pc.position.set(0,1.75,3.7); pc.lookAt(0,1.62,0); } else if(view==='face'){ pc.position.set(0,1.6,2.9); pc.lookAt(0,1.44,0); } else if(bust){ pc.position.set(0,1.4,3.7); pc.lookAt(0,1.13,0); } else{ pc.position.set(0,1.25,4.6); pc.lookAt(0,.93,0); }
  const r=renderer.getPixelRatio(), w=renderer.getSize(new THREE.Vector2()), u=shoot(sc,pc,size,size); renderer.setPixelRatio(r); renderer.setSize(w.x,w.y,false); q.g.removeFromParent(); lookShots.set(k,u); return u;
}
const partPic=(p,look,i,kind)=>p.rack?racketPic(partSet(p,look,partValue(p,i)),kind,p.k==='rcharm'?'neck':'head'):facePic(partSet(p,look,partValue(p,i)),p.k==='acc'&&[7,8,10,11,13,14,15,16].includes(i)?'back':p.k==='top'&&i===4?'print':p.view||'face',120);
// 라켓만 크게 찍은 그림
// near: 'head'는 줄과 프레임, 'neck'은 목과 손잡이를 가까이
function racketPic(look,kind,near=''){
  const k='r'+kind+near+look.slice(9).join(); if(lookShots.has(k)) return lookShots.get(k); if(lookShots.size>150) lookShots.clear();
  const sc=racketPic.sc||=(()=>{ const s=new THREE.Scene(); s.add(new THREE.HemisphereLight('#fff','#ffe9d0',2.4)); const l=new THREE.DirectionalLight('#fff',2); l.position.set(-2,3,4); s.add(l); return s; })(), pc=racketPic.pc||=new THREE.PerspectiveCamera(24,1,.1,30);
  const g=buildRacket(RACKETS[kind],look); g.rotation.set(0,.3,-.5); sc.add(g); const [x,y,z]=near==='head'?[.24,.44,1.35]:near==='neck'?[.05,.1,1.4]:[.15,.27,2.05]; pc.position.set(x,y,z); pc.lookAt(x,y,0);
  const r=renderer.getPixelRatio(), w=renderer.getSize(new THREE.Vector2()), u=shoot(sc,pc,160,160); renderer.setPixelRatio(r); renderer.setSize(w.x,w.y,false); freeParts(g); lookShots.set(k,u); return u;
}

// ───────── 라켓 무늬와 장식 ─────────
const RAINBOW=['#ff4b3e','#ff9a2a','#ffd23c','#4fcf63','#36b3ff','#5a6bff','#b05bea'];
// 프레임에 두르는 무늬. 가로가 둘레 한 바퀴, 세로가 굵기 한 바퀴
const framePaint=(p,a,b)=>paint(1024,128,(g,w,h)=>{
  const R=seedRand(7), dot=(x,y,r,c)=>{ g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,7); g.fill(); }; g.fillStyle=a; g.fillRect(0,0,w,h); g.fillStyle=b;
  if(p===2) g.fillRect(w/4,0,w/2,h);
  if(p===3) for(let i=0;i<16;i++){ const x=i*64; g.beginPath(); g.moveTo(x,0); g.lineTo(x+32,0); g.lineTo(x+64,h); g.lineTo(x+32,h); g.fill(); }
  if(p===4) for(let i=0;i<24;i++) for(let j=0;j<2;j++) dot(i*w/24+(j?21:0)+10,j*64+32,13,b);
  if(p===5) for(let i=0;i<32;i++) for(let j=0;j<4;j++) if((i+j)%2) g.fillRect(i*32,j*32,32,32);
  if(p===6) RAINBOW.forEach((c,i)=>{ g.fillStyle=c; g.fillRect(i*w/7,0,w/7+1,h); });
  if(p===7) for(let i=0;i<150;i++) dot(R()*w,R()*h,2+R()*5,i%4?'#ffffff':b);
});
// 줄 위에 찍는 그림. 흰색으로 그려 두고 색은 재질에서 입힌다
const logoMaps=[];
const logoPaint=i=>logoMaps[i]||=paint(256,256,g=>{
  g.fillStyle='#fff'; g.translate(128,128); const cut=f=>{ g.globalCompositeOperation='destination-out'; f(); g.globalCompositeOperation='source-over'; }, dot=(x,y,r,q=r)=>{ g.beginPath(); g.ellipse(x,y,r,q,0,0,7); g.fill(); }, poly=l=>{ g.beginPath(); l.forEach(([x,y],k)=>g[k?'lineTo':'moveTo'](x,y)); g.closePath(); g.fill(); };
  if(i===1){ g.beginPath(); g.moveTo(0,78); g.bezierCurveTo(-130,-10,-70,-100,0,-38); g.bezierCurveTo(70,-100,130,-10,0,78); g.fill(); }
  if(i===2) poly(Array.from({length:10},(_,k)=>{ const r=k%2?38:88, q=k*Math.PI/5-Math.PI/2; return [Math.cos(q)*r,Math.sin(q)*r]; }));
  if(i===3){ dot(0,0,82); cut(()=>{ dot(-28,-20,10,15); dot(28,-20,10,15); g.lineWidth=12; g.lineCap='round'; g.beginPath(); g.arc(0,8,42,.35,Math.PI-.35); g.stroke(); }); }
  if(i===4) poly([[22,-92],[-52,12],[-6,12],[-24,92],[54,-22],[8,-22]]);
  if(i===5){ for(let k=0;k<6;k++) dot(Math.cos(k*Math.PI/3)*50,Math.sin(k*Math.PI/3)*50,31); cut(()=>dot(0,0,24)); }
  if(i===6){ dot(0,14,74,62); poly([[-72,8],[-66,-82],[-12,-42]]); poly([[72,8],[66,-82],[12,-42]]); cut(()=>{ dot(-28,6,8,13); dot(28,6,8,13); dot(0,32,8,6); }); }
  if(i===7){ poly([[-78,54],[-88,-48],[-38,2],[0,-74],[38,2],[88,-48],[78,54]]); cut(()=>{ g.fillRect(-76,28,152,7); }); }
});
function buildCharm(i,k){
  const g=new THREE.Group(), y=.215, pink=()=>M(k.b==='#ffffff'?'#ff5fa2':k.b);
  if(i===1){ const m=pink(); for(const s of [-1,1]){ const w=blob(m,s*.052,y,0,.052,.036,.03); w.rotation.z=s*.35; g.add(w); const t=blob(m,s*.026,y-.055,0,.014,.04,.012); t.rotation.z=s*.35; g.add(t); } g.add(blob(M(k.a),0,y,0,.022,.022,.034)); }
  if(i===2){ const m=M('#ff3f7a',{roughness:.25}), t=blob(m,0,y-.022,0,.036,.044,.03); g.add(t); for(const s of [-1,1]){ const w=blob(m,s*.024,y+.012,0,.034,.036,.03); w.rotation.z=s*.4; g.add(w); } }
  if(i===3){ const h=thick(starShape(.07,.032),.03,goldM()); h.position.set(0,y,-.015); g.add(h); }
  if(i===4){ const m=M('#ffffff'); for(let n=0;n<6;n++){ const q=n*Math.PI/3; g.add(blob(m,Math.cos(q)*.042,y+Math.sin(q)*.042,0,.028,.028,.018)); } g.add(blob(M('#ffc61a'),0,y,0,.024,.024,.03)); }
  if(i===5){ const m=M('#ffffff'); for(const s of [-1,1]) for(let n=0;n<3;n++){ const w=blob(m,s*(.1+n*.012),y+.045-n*.032,0,.07-n*.014,.02,.014); w.rotation.z=s*(.6-n*.2); g.add(w); } }
  if(i===6) for(let n=0;n<4;n++) g.add(blob(n===3?goldM():M(RAINBOW[(n*2+4)%7],{roughness:.2}),.006*n,-.15-n*.042,0,n===3?.03:.021));
  if(i===7){ g.add(blob(goldM(),0,-.175,0,.045),blob(M('#4a3410'),0,-.2,0,.014)); const r=mesh(new THREE.TorusGeometry(.045,.007,8,24),goldM(),0,-.175,0); r.rotation.x=Math.PI/2; g.add(r); }
  if(i===8){ const m=goldM(), c=mesh(new THREE.CylinderGeometry(.045,.022,.07,20),m,0,y+.02,0), st=mesh(TUBE,m,0,y-.035,0), f=mesh(TUBE,M('#7a3b22'),0,y-.06,0); st.scale.set(.01,.04,.01); f.scale.set(.032,.018,.032); g.add(c,st,f); for(const s of [-1,1]){ const h=mesh(new THREE.TorusGeometry(.02,.006,8,16),m,s*.052,y+.025,0); g.add(h); } const e=thick(starShape(.022,.01),.006,M('#ffffff')); e.position.set(0,y+.022,.038); g.add(e); }
  if(i===9){ g.add(blob(M('#cdf045',{roughness:.9}),0,y,0,.058)); for(const s of [-1,1]){ const c=mesh(new THREE.TorusGeometry(.039,.005,6,28),M('#ffffff'),s*.044,y,0); c.rotation.y=Math.PI/2; g.add(c); } }
  if(i===10){ const m=M('#7fe6ff',{roughness:.05,emissive:'#1aa8e0',emissiveIntensity:.4,flatShading:true}), t=mesh(new THREE.CylinderGeometry(.04,.066,.03,8),m,0,y+.03,0), d=mesh(new THREE.ConeGeometry(.066,.09,8),m,0,y-.03,0); d.rotation.x=Math.PI; g.add(t,d); }
  return g;
}
