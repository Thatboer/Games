/* Pure host-owned party lobby. A connection never chooses its own game actor. */
const PartyLobby=(()=>{
const CAP=6,token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
const cleanName=(value,fallback)=>typeof value==='string'&&value.trim()?value.trim().slice(0,20):fallback;
function create(makeToken=token){
 const seats=[{seat:1,name:'Host',ready:true,online:true,bot:false,secret:makeToken()}];
 let game='uno',phase='lobby',active=[];
 function join(secret,name){
  const old=typeof secret==='string'&&seats.find(s=>s.secret===secret&&!s.bot&&s.seat!==1);
  if(old){if(old.online)return null;old.online=true;return {seat:old.seat,secret:old.secret,rejoined:true}}
  if(phase!=='lobby'||seats.length>=CAP)return null;
  const seat=Array.from({length:CAP-1},(_,i)=>i+2).find(n=>!seats.some(s=>s.seat===n));
  const s={seat,name:cleanName(name,'Player '+seat),ready:false,online:true,bot:false,secret:makeToken()};
  seats.push(s);return {seat,secret:s.secret,rejoined:false}
 }
 function setReady(seat,value){const s=seats.find(x=>x.seat===seat);if(!s||!s.online||s.bot||phase!=='lobby'||typeof value!=='boolean')return false;s.ready=value;return true}
 function rename(seat,name){const s=seats.find(x=>x.seat===seat);if(!s||s.bot||!s.online||phase!=='lobby')return false;s.name=cleanName(name,'Player '+seat);return true}
 function bot(){if(phase!=='lobby'||seats.length>=CAP)return false;const seat=Array.from({length:CAP-1},(_,i)=>i+2).find(n=>!seats.some(s=>s.seat===n));seats.push({seat,name:'CPU '+seat,ready:true,online:true,bot:true,secret:makeToken()});return true}
 function remove(seat){const i=seats.findIndex(s=>s.seat===seat);if(i<0||seat===1||phase!=='lobby')return false;seats.splice(i,1);return true}
 function disconnect(seat){const s=seats.find(x=>x.seat===seat);if(s&&!s.bot&&seat!==1){s.online=false;s.ready=false}}
 function select(id,allowed){if(phase!=='lobby'||!allowed.includes(id))return false;game=id;for(const s of seats)if(s.seat!==1&&!s.bot)s.ready=false;return true}
 function start(max){const present=seats.filter(s=>s.online).sort((a,b)=>a.seat-b.seat);if(phase!=='lobby'||present.length<2||present.some(s=>!s.ready))return null;active=present.slice(0,max).map(s=>s.seat);phase='game';return active.slice()}
 function back(){phase='lobby';active=[];for(const s of seats)s.ready=s.seat===1||s.bot}
 function actor(seat){const n=active.indexOf(seat);return n<0?0:n+1}
 function snapshot(){return {game,phase,active:active.slice(),seats:seats.slice().sort((a,b)=>a.seat-b.seat).map(({secret,...s})=>({...s}))}}
 function isBot(seat){return seats.some(s=>s.seat===seat&&s.bot)}
 function paused(){return phase==='game'&&active.some(n=>!seats.some(s=>s.seat===n&&s.online))}
 return {join,setReady,rename,bot,remove,disconnect,select,start,back,actor,snapshot,isBot,paused};
}
return {create,CAP,cleanName};
})();if(typeof module!=='undefined')module.exports=PartyLobby;
