// 방문 수와 경기 수를 이름 없이 센다. 닉네임, 방 번호, 점수는 보내지 않는다.
// 경기는 /play/모드/코트, 끝까지 한 경기는 /done/모드/코트 라는 가짜 주소로 남긴다. 온라인은 방장만 센다
const COUNTON=location.protocol==='https:'&&location.hostname==='smash-tennis-nine.vercel.app';
let counted='';
window.va=window.va||function(){ (window.vaq=window.vaq||[]).push(arguments); };
if(COUNTON){ const s=document.createElement('script'); s.defer=true; s.src='/_vercel/insights/script.js'; document.head.append(s); }
function count(what){
  if(what===counted||(what==='done'&&!counted)) return; counted=what; if(netOn()&&!LINK.host) return;
  const mode=['solo','solo-doubles',PICK.far?'team-online':'team-one-device','versus-one-device','online-1v1','online-2v2'][PICK.mode], court=['clay','night','grass','hard'][netOn()?LINK.court:PICK.court], path=`/${what}/${mode}/${court}`;
  if(COUNTON) window.va('pageview',{route:path,path}); return path;
}
