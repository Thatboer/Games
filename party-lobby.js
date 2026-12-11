/* Pure host-owned party lobby. A connection never chooses its own game actor. */
const PartyLobby=(()=>{
const CAP=6,token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
const cleanName=(value,fallback)=>typeof value==='string'&&value.trim()?value.trim().slice(0,20):fallback;
// All cosmetic data is a bounded enum; no remote HTML, URLs, model files or arbitrary colors.
const APPEARANCE=Object.freeze({
 hair:Object.freeze(['none','crest','swept']),hat:Object.freeze(['none','cap','beanie']),
 shirt:Object.freeze(['classic','jacket','hoodie']),shirtColor:Object.freeze(['seat','violet','teal','navy','ivory']),
 trousers:Object.freeze(['charcoal','denim','sand']),shoes:Object.freeze(['black','white','violet']),
 accessory:Object.freeze(['none','headphones','backpack'])
});
const ROOM_STYLE=Object.freeze({
 walls:Object.freeze(['violet','onyx','midnight']),floor:Object.freeze(['slate','walnut','grid']),
 lighting:Object.freeze(['violet','warm','cool']),table:Object.freeze(['theme','onyx','brass','walnut']),
 lounge:Object.freeze(['minimal','sofa','plants'])
});
function defaults(schema){return Object.fromEntries(Object.entries(schema).map(([key,values])=>[key,values[0]]))}
function cleanOptions(value,schema){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const keys=Object.keys(value);if(keys.length!==Object.keys(schema).length||keys.some(k=>!Object.hasOwn(schema,k)))return null;
 const result={};for(const [k,values] of Object.entries(schema)){if(typeof value[k]!=='string'||!values.includes(value[k]))return null;result[k]=value[k]}return result
}
const defaultAppearance=()=>defaults(APPEARANCE),cleanAppearance=v=>cleanOptions(v,APPEARANCE);
const defaultRoomStyle=()=>defaults(ROOM_STYLE),cleanRoomStyle=v=>cleanOptions(v,ROOM_STYLE);
function create(makeToken=token){
 const seats=[{seat:1,name:'Host',ready:true,online:true,bot:false,secret:makeToken(),appearance:defaultAppearance()}];
 let game='uno',phase='lobby',active=[],roomStyle=defaultRoomStyle();
 function join(secret,name){
  const old=typeof secret==='string'&&seats.find(s=>s.secret===secret&&!s.bot&&s.seat!==1);
  if(old){if(old.online)return null;old.online=true;return {seat:old.seat,secret:old.secret,rejoined:true}}
  if(phase!=='lobby'||seats.length>=CAP)return null;
  const seat=Array.from({length:CAP-1},(_,i)=>i+2).find(n=>!seats.some(s=>s.seat===n));
  const s={seat,name:cleanName(name,'Player '+seat),ready:false,online:true,bot:false,secret:makeToken(),appearance:defaultAppearance()};
  seats.push(s);return {seat,secret:s.secret,rejoined:false}
 }
 function setReady(seat,value){const s=seats.find(x=>x.seat===seat);if(!s||!s.online||s.bot||phase!=='lobby'||typeof value!=='boolean')return false;s.ready=value;return true}
 function rename(seat,name){const s=seats.find(x=>x.seat===seat);if(!s||s.bot||!s.online||phase!=='lobby')return false;s.name=cleanName(name,'Player '+seat);return true}
 function bot(){if(phase!=='lobby'||seats.length>=CAP)return false;const seat=Array.from({length:CAP-1},(_,i)=>i+2).find(n=>!seats.some(s=>s.seat===n));seats.push({seat,name:'CPU '+seat,ready:true,online:true,bot:true,secret:makeToken(),appearance:defaultAppearance()});return true}
 function remove(seat){const i=seats.findIndex(s=>s.seat===seat);if(i<0||seat===1||phase!=='lobby')return false;seats.splice(i,1);return true}
 function disconnect(seat){const s=seats.find(x=>x.seat===seat);if(s&&!s.bot&&seat!==1){s.online=false;s.ready=false}}
 function select(id,allowed){if(phase!=='lobby'||!allowed.includes(id))return false;game=id;for(const s of seats)if(s.seat!==1&&!s.bot)s.ready=false;return true}
 function start(max){const present=seats.filter(s=>s.online).sort((a,b)=>a.seat-b.seat);if(phase!=='lobby'||present.length<2||present.some(s=>!s.ready))return null;active=present.slice(0,max).map(s=>s.seat);phase='game';return active.slice()}
 function back(){phase='lobby';active=[];for(const s of seats)s.ready=s.seat===1||s.bot}
 function actor(seat){const n=active.indexOf(seat);return n<0?0:n+1}
 function setAppearance(seat,value){const s=seats.find(x=>x.seat===seat),clean=cleanAppearance(value);if(!clean||!s||s.bot||!s.online||phase!=='lobby')return false;s.appearance=clean;return true}
 function setRoomStyle(seat,value){const clean=cleanRoomStyle(value);if(seat!==1||phase!=='lobby'||!clean)return false;roomStyle=clean;return true}
 function snapshot(){return {game,phase,roomStyle:{...roomStyle},active:active.slice(),seats:seats.slice().sort((a,b)=>a.seat-b.seat).map(({secret,...s})=>({...s,appearance:{...s.appearance}}))}}
 function isBot(seat){return seats.some(s=>s.seat===seat&&s.bot)}
 function paused(){return phase==='game'&&active.some(n=>!seats.some(s=>s.seat===n&&s.online))}
 return {join,setReady,rename,bot,remove,disconnect,select,start,back,actor,snapshot,isBot,paused,setAppearance,setRoomStyle};
}
return {create,CAP,cleanName,APPEARANCE,ROOM_STYLE,defaultAppearance,cleanAppearance,defaultRoomStyle,cleanRoomStyle};
})();if(typeof module!=='undefined')module.exports=PartyLobby;
