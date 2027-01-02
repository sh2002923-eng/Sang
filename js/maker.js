// 제작자 확인. 코드는 여기에 적지 않고 지문(SHA-256)만 둔다. 코드를 아는 기기에서만 후광이 열린다
const MAKERSUM='c612c7588ca5ed71d2fae1f458b60748122de9b93a2775ee29f4a25a12b1ca14';
async function makerIs(v){
  v=String(v||'').toLowerCase().replace(/[^a-z0-9]/g,''); if(!v||v.length>30) return ''; 
  try{ const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('smash-tennis:'+v)); return [...new Uint8Array(b)].map(n=>n.toString(16).padStart(2,'0')).join('')===MAKERSUM?v:''; }catch{ return ''; }
}
const auraAt=PARTS.find(p=>p.k==='aura').at, setAura=v=>{ PICK.look=PICK.look.map((o,i)=>i===auraAt?v:o); };
// 처음 확인되면 후광을 켜 준다. 그 뒤로는 꾸미기의 「후광」에서 고른 대로 둔다
async function makerOn(v,fresh){
  const ok=await makerIs(v); if(!ok) return false; maker=true; try{ localStorage.setItem('tennis-maker',ok); }catch{}
  if(fresh){ setAura(1); savePick(); if(G.phase==='menu') atHome?goHome():openStep(step3); } $('makeB').textContent='제작자 확인됨'; return true;
}
const makerSay=t=>{ $('makeS').textContent=t; $('makeS').hidden=false; };
$('makeB').onclick=()=>{ sound('move'); if(maker) return makerSay('꾸미기의 「후광」에서 켜고 끌 수 있어요.'); $('makeF').hidden=!$('makeF').hidden; if(!$('makeF').hidden) $('makeN').focus(); };
$('makeF').onsubmit=async e=>{ e.preventDefault(); const ok=await makerOn($('makeN').value,true); sound(ok?'full':'back'); $('makeN').value=''; if(ok) $('makeF').hidden=true; makerSay(ok?'제작자님, 반가워요! 후광을 켰어요.':'코드가 맞지 않아요.'); };
{ const q=/^#maker=([\w-]+)$/.exec(location.hash), old=(()=>{ try{ return localStorage.getItem('tennis-maker'); }catch{ return ''; } })(); if(q) history.replaceState(null,'',location.pathname+location.search);
  // 확인되지 않은 기기에 후광이 저장돼 있으면 끈다
  (async()=>{ if(old&&await makerOn(old,false)) return; const on=q&&await makerOn(q[1],true); if(on){ openDiary(); makerSay('제작자님, 반가워요! 후광을 켰어요.'); } else if(PICK.look[auraAt]){ setAura(0); savePick(); } })(); }
