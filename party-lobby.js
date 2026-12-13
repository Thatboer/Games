/* Pure host-owned party lobby. A connection never chooses its own game actor. */
const PartyLobby=(()=>{
const CAP=6,token=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),x=>x.toString(16).padStart(2,'0')).join('');
const cleanName=(value,fallback)=>typeof value==='string'&&value.trim()?value.trim().slice(0,20):fallback;
// All cosmetic data is a bounded enum; no remote HTML, URLs, model files or arbitrary colors.
const APPEARANCE=Object.freeze({
 hair:Object.freeze(['none','crest','swept']),hat:Object.freeze(['none','cap','beanie']),
 shirt:Object.freeze(['classic','jacket','hoodie','bomber','varsity']),shirtColor:Object.freeze(['seat','violet','teal','navy','ivory']),
 trousers:Object.freeze(['charcoal','denim','sand']),shoes:Object.freeze(['black','white','violet']),
 accessory:Object.freeze(['none','headphones','backpack'])
});
const ROOM_STYLE=Object.freeze({
 walls:Object.freeze(['violet','onyx','midnight']),floor:Object.freeze(['slate','walnut','grid']),
 lighting:Object.freeze(['violet','warm','cool']),table:Object.freeze(['theme','onyx','brass','walnut']),
 lounge:Object.freeze(['minimal','sofa','plants']),furniture:Object.freeze(['center','left','right']),decor:Object.freeze(['none','neon','panels','aurora','gallery'])
});
function defaults(schema){return Object.fromEntries(Object.entries(schema).map(([key,values])=>[key,values[0]]))}
function cleanOptions(value,schema){
 if(!value||typeof value!=='object'||Array.isArray(value))return null;
 const keys=Object.keys(value);if(keys.length!==Object.keys(schema).length||keys.some(k=>!Object.hasOwn(schema,k)))return null;
 const result={};for(const [k,values] of Object.entries(schema)){if(typeof value[k]!=='string'||!values.includes(value[k]))return null;result[k]=value[k]}return result
}
const defaultAppearance=()=>defaults(APPEARANCE),cleanAppearance=v=>cleanOptions(v,APPEARANCE);
const defaultRoomStyle=()=>defaults(ROOM_STYLE);
function cleanRoomStyle(v){
 if(!v||typeof v!=='object'||Array.isArray(v))return null;
 // Existing 4.0 room saves gain default furniture placement and decoration.
 return cleanOptions({furniture:'center',decor:'none',...v},ROOM_STYLE)
}
const ROOM_PRESETS=Object.freeze({
 violet:Object.freeze({walls:'violet',floor:'slate',lighting:'violet',table:'theme',lounge:'minimal',furniture:'center',decor:'neon'}),
 onyx:Object.freeze({walls:'onyx',floor:'grid',lighting:'cool',table:'onyx',lounge:'plants',furniture:'center',decor:'panels'}),
 vintage:Object.freeze({walls:'midnight',floor:'walnut',lighting:'warm',table:'brass',lounge:'sofa',furniture:'left',decor:'panels'})
});
const furnitureX=style=>({center:0,left:-2.55,right:2.55}[style?.furniture]??0);
function cleanSlots(value,clean){
 if(!Array.isArray(value))return [null,null,null];
 return Array.from({length:3},(_,i)=>clean(value[i])||null)
}
// Shared lobby geometry: host and renderer use the same walkable bounds.
const ROOM_NAMES=Object.freeze({main:'Arcade hall',lounge:'Lounge'});
const POSE_OUTFITS=['seat','violet','slate','teal'];
const spawnPose=n=>({x:(n-3.5)*.68,z:2.55,heading:0,outfit:'seat'});
const roomAt=p=>p.z< -3.5?'lounge':'main';
function walkable(x,z,style=defaultRoomStyle()){
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>4.55||z< -8.65||z>2.65)return false;
 // A central opening connects the hall and lounge.
 if(Math.abs(z+3.5)<.34&&Math.abs(x)>1.05)return false;
 if(z> -3.5){
  if(Math.abs(x)<1.96&&Math.abs(z)<1.42)return false;
  // Cabinets and chairs are solid; keep a generous corridor between them.
  if(Math.abs(x)>3.30&&[-1.65,0,1.65].some(v=>Math.abs(z-v)<.76))return false;
  for(let n=1;n<=6;n++){const t=(n-1)*Math.PI/3;if(Math.hypot(x-Math.sin(t)*2.5,z-Math.cos(t)*2)<.49)return false}
 }else{
  const fx=furnitureX(style);
  if(style.lounge==='sofa'&&Math.abs(x-fx)<1.5&&z< -7.65)return false;
  if(style.lounge==='plants'&&[-.8,.8].some(side=>Math.hypot(x-fx-side,z+8.05)<.55))return false;
  if(Math.abs(x)>3.45&&[-5,-7].some(v=>Math.abs(z-v)<.75))return false;
 }
 return true
}
const LOBBY_HEADING = [[0,-1],[1,0],[0,1],[-1,0]];
function walkCameraPosition({x,z,heading}, style) {
 const [dx,dz]=LOBBY_HEADING[heading]||LOBBY_HEADING[0];
 const distanceMax=2.15, clearance=.08;
 const free=distance=>{
  const cx=x-dx*distance, cz=z-dz*distance;
  return walkable(cx,cz,style)&&walkable(cx+dz*clearance,cz-dx*clearance,style)
   &&walkable(cx-dz*clearance,cz+dx*clearance,style);
 };
 let distance=0;
 for(let i=1;i<=16;i++){
  const next=distanceMax*i/16;
  if(free(next)){distance=next;continue}
  let edge=next;
  for(let j=0;j<4;j++){
   const middle=(distance+edge)/2;
   if(free(middle))distance=middle;
   else edge=middle;
  }
  distance=Math.max(0,distance-clearance);
  break;
 }
 return {x:x-dx*distance,z:z-dz*distance};
}
function cleanPose(p,style){
 if(!p||!Number.isInteger(p.heading)||p.heading<0||p.heading>3||!POSE_OUTFITS.includes(p.outfit??'seat')||!walkable(p.x,p.z,style))return null;
 return {x:p.x,z:p.z,heading:p.heading,outfit:p.outfit??'seat'}
}
function moveAllowed(from,to,style,others=[]){
 const next=cleanPose(to,style);if(!next||!from||Math.hypot(next.x-from.x,next.z-from.z)>.46)return false;
 // Sampling along the step prevents crossing thin walls or clipping a corner.
 for(let i=1;i<=4;i++)if(!walkable(from.x+(next.x-from.x)*i/4,from.z+(next.z-from.z)*i/4,style))return false;
 const moving=Math.hypot(next.x-from.x,next.z-from.z)>.001;
 return !moving||!others.some(p=>Math.hypot(next.x-p.x,next.z-p.z)<.43&&Math.hypot(next.x-p.x,next.z-p.z)<Math.hypot(from.x-p.x,from.z-p.z))
}
function doorDestination(n,from,style,others=[]){
 const lounge=roomAt(from)==='main';
 const candidates=[(n-3.5)*.68,0,-.68,.68,-1.36,1.36,-2.04,2.04];
 for(const x of candidates){const p={...from,x,z:lounge?-4.55:-2.7,heading:lounge?0:2};if(cleanPose(p,style)&&!others.some(o=>Math.hypot(o.x-p.x,o.z-p.z)<.5))return p}
 return null
}
// Validate incoming public lobby state before any untrusted data reaches UI.
function validSnapshot(info,allowed){
 if(!info||typeof info!=='object'||!Array.isArray(allowed)||!allowed.includes(info.game)||!['lobby','game'].includes(info.phase)||!Array.isArray(info.seats)||info.seats.length<1||info.seats.length>CAP||!Array.isArray(info.active))return false;
 const seats=new Set();
 for(const s of info.seats){
  if(!s||!Number.isInteger(s.seat)||s.seat<1||s.seat>CAP||seats.has(s.seat)||typeof s.name!=='string'||s.name.length>20||['online','bot','ready'].some(k=>typeof s[k]!=='boolean')||s.secret!==undefined||s.appearance!==undefined&&!cleanAppearance(s.appearance))return false;
  seats.add(s.seat);
 }
 if(!seats.has(1)||info.seats.find(s=>s.seat===1).bot||info.roomStyle!==undefined&&!cleanRoomStyle(info.roomStyle))return false;
 if(info.locked!==undefined&&typeof info.locked!=='boolean')return false;
 if(info.phase==='lobby')return info.active.length===0;
 return info.active.length>=2&&info.active.length<=CAP&&info.active[0]===1&&new Set(info.active).size===info.active.length&&info.active.every(n=>seats.has(n));
}
function create(makeToken=token){
 const seats=[{seat:1,name:'Host',ready:true,online:true,bot:false,secret:makeToken(),appearance:defaultAppearance()}];
 let game='uno',phase='lobby',active=[],roomStyle=defaultRoomStyle(),locked=false;
 function join(secret,name){
  const old=typeof secret==='string'&&seats.find(s=>s.secret===secret&&!s.bot&&s.seat!==1);
  if(old){if(old.online)return null;old.online=true;return {seat:old.seat,secret:old.secret,rejoined:true}}
  if(locked||phase!=='lobby'||seats.length>=CAP)return null;
  const seat=Array.from({length:CAP-1},(_,i)=>i+2).find(n=>!seats.some(s=>s.seat===n));
  const s={seat,name:cleanName(name,'Player '+seat),ready:false,online:true,bot:false,secret:makeToken(),appearance:defaultAppearance()};
  seats.push(s);return {seat,secret:s.secret,rejoined:false}
 }
 function setLocked(seat,value){if(seat!==1||phase!=='lobby'||typeof value!=='boolean')return false;locked=value;return true}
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
 function snapshot(){return {game,phase,locked,roomStyle:{...roomStyle},active:active.slice(),seats:seats.slice().sort((a,b)=>a.seat-b.seat).map(({secret,...s})=>({...s,appearance:{...s.appearance}}))}}
 function isBot(seat){return seats.some(s=>s.seat===seat&&s.bot)}
 function paused(){return phase==='game'&&active.some(n=>!seats.some(s=>s.seat===n&&s.online))}
 return {join,setLocked,setReady,rename,bot,remove,disconnect,select,start,back,actor,snapshot,isBot,paused,setAppearance,setRoomStyle};
}
const SPECTATOR_BOARDS = Object.freeze({classic: 9, connect: 42});
const SPECTATOR_TURNS = new Set(['classic', 'ultimate', 'connect', 'gomoku', 'dots', 'reversi',
 'checkers', 'chess', 'battleship', 'golf', 'uno', 'groupGolf', 'memory']);

function cleanSpectatorSummary(value, game, active) {
 if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
 const {board, turn, winners, draw} = value;
 const cells = Object.hasOwn(SPECTATOR_BOARDS, game) ? SPECTATOR_BOARDS[game] : 0;
 if (cells) {
  if (!Array.isArray(board) || board.length !== cells || board.includes(undefined) ||
      !board.every(cell => cell === 0 || cell === 1 || cell === 2)) return null;
 } else if (board !== null) return null;
 if (turn !== null && (!SPECTATOR_TURNS.has(game) || !active.includes(turn))) return null;
 if (typeof draw !== 'boolean' || !Array.isArray(winners) || winners.length > active.length ||
     winners.includes(undefined) || winners.some(seat => !active.includes(seat)) ||
     new Set(winners).size !== winners.length) return null;
 if ((draw && winners.length) || ((draw || winners.length) && turn !== null)) return null;
 return {board: cells ? board.slice() : null, turn, winners: winners.slice(), draw};
}
function spectatorSummary(state, active, draw) {
 const board = state.id === 'classic' ? state.boards[0] : state.id === 'connect' ? state.a : null;
 const turnVisible = SPECTATOR_TURNS.has(state.id) && (state.id !== 'battleship' || state.phase === 'battle');
 const turn = turnVisible && !state.winner ? active[state.turn - 1] ?? null : null;
 const winners = state.winner && !draw ? (state.winners?.length ? state.winners : [state.winner])
  .map(player => active[player - 1]) : [];
 return cleanSpectatorSummary({board, turn, winners, draw: Boolean(draw)}, state.id, active);
}
return {create,validSnapshot,spectatorSummary,cleanSpectatorSummary,CAP,cleanName,APPEARANCE,ROOM_STYLE,defaultAppearance,cleanAppearance,defaultRoomStyle,cleanRoomStyle,ROOM_PRESETS,furnitureX,cleanSlots,ROOM_NAMES,spawnPose,roomAt,walkable,walkCameraPosition,cleanPose,moveAllowed,doorDestination};
})();if(typeof module!=='undefined')module.exports=PartyLobby;
