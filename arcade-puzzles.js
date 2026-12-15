/* Original local-only puzzle engines. No online ranking or external word service. */
const ArcadePuzzles=(()=>{
'use strict';
function shuffle(values,rng=Math.random){const a=values.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function spawn(board,rng){const empty=board.map((v,i)=>v?null:i).filter(i=>i!==null);if(empty.length)board[empty[Math.floor(rng()*empty.length)]]=rng()<.9?2:4;return board}
function mergeLine(values){
 const a=values.filter(Boolean),out=[];let gained=0;
 for(let i=0;i<a.length;i++){if(a[i]===a[i+1]){const n=a[i]*2;out.push(n);gained+=n;i++}else out.push(a[i])}
 while(out.length<4)out.push(0);
 return {line:out,gained}
}
function canMove(board){return board.includes(0)||board.some((v,i)=>(i%4<3&&v===board[i+1])||(i<12&&v===board[i+4]))}
function tileNew(rng=Math.random){return {board:spawn(spawn(Array(16).fill(0),rng),rng),score:0,moves:0,won:false,over:false}}
function tileMove(state,direction,rng=Math.random){
 if(!['left','right','up','down'].includes(direction)||state.over)return state;
 const next=state.board.slice();let gained=0;
 for(let r=0;r<4;r++){
  const indexes=Array.from({length:4},(_,c)=>direction==='left'?r*4+c:direction==='right'?r*4+3-c:direction==='up'?c*4+r:(3-c)*4+r);
  const result=mergeLine(indexes.map(i=>state.board[i]));gained+=result.gained;
  indexes.forEach((i,k)=>next[i]=result.line[k])
 }
 if(next.every((v,i)=>v===state.board[i]))return state;
 spawn(next,rng);return {board:next,score:state.score+gained,moves:state.moves+1,won:state.won||next.some(v=>v>=2048),over:!canMove(next)}
}
const row=i=>Math.floor(i/9),col=i=>i%9,block=i=>Math.floor(row(i)/3)*3+Math.floor(col(i)/3);
function candidates(board,i){const used=new Set();for(let j=0;j<81;j++)if(j!==i&&board[j]&&(row(j)===row(i)||col(j)===col(i)||block(j)===block(i)))used.add(board[j]);return [1,2,3,4,5,6,7,8,9].filter(n=>!used.has(n))}
function countSolutions(board,limit=2){
 if(!Array.isArray(board)||board.length!==81||board.some(v=>!Number.isInteger(v)||v<0||v>9)||!Number.isInteger(limit)||limit<1)return 0;
 const grid=board.slice(),rows=Array(9).fill(0),cols=Array(9).fill(0),boxes=Array(9).fill(0);
 for(let i=0;i<81;i++){const v=grid[i];if(!v)continue;const bit=1<<v,r=row(i),c=col(i),b=block(i);if((rows[r]|cols[c]|boxes[b])&bit)return 0;rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit}
 let count=0;
 function search(){
  let best=-1,mask=0,min=10;
  for(let i=0;i<81;i++)if(!grid[i]){
   const options=0x3fe&~(rows[row(i)]|cols[col(i)]|boxes[block(i)]);let n=0;for(let m=options;m;m&=m-1)n++;
   if(!n)return;if(n<min){best=i;mask=options;min=n;if(n===1)break}
  }
  if(best<0){count++;return}
  const r=row(best),c=col(best),b=block(best);
  for(let m=mask;m&&count<limit;m&=m-1){const bit=m&-m;grid[best]=Math.log2(bit);rows[r]|=bit;cols[c]|=bit;boxes[b]|=bit;search();rows[r]^=bit;cols[c]^=bit;boxes[b]^=bit;grid[best]=0}
 }
 search();return count
}
function sudokuNew(level='medium',rng=Math.random){
 const target={easy:38,medium:33,hard:28}[level]||33;
 const groups=()=>shuffle([0,1,2],rng).flatMap(g=>shuffle([0,1,2],rng).map(n=>g*3+n));
 const rr=groups(),cc=groups(),digits=shuffle([1,2,3,4,5,6,7,8,9],rng);
 const solution=rr.flatMap(r=>cc.map(c=>digits[(r*3+Math.floor(r/3)+c)%9]));
 const given=solution.slice();let left=81;
 for(const i of shuffle(Array.from({length:81},(_,i)=>i),rng)){if(left<=target)break;const v=given[i];given[i]=0;if(countSolutions(given,2)===1)left--;else given[i]=v}
 return {given,board:given.slice(),level,won:false,moves:0}
}
function sudokuConflicts(board){return board.map((n,i)=>n&&!candidates(board,i).includes(n)?i:-1).filter(i=>i>=0)}
function sudokuSet(state,index,value){
 if(state.won||!Number.isInteger(index)||index<0||index>=81||state.given[index]||!Number.isInteger(value)||value<0||value>9||state.board[index]===value)return state;
 const board=state.board.slice();board[index]=value;return {...state,board,moves:state.moves+1,won:board.every(Boolean)&&sudokuConflicts(board).length===0}
}
const WORDS=Object.freeze(['AMBER','APPLE','BEACH','BIRCH','BLOOM','BRAVE','BREAD','BRICK','BRUSH','CANDY','CHARM','CLOUD','COAST','CRANE','CREST','CROWN','DANCE','DREAM','EARTH','EMBER','FIELD','FLAME','FLINT','FLOOD','FROST','GLASS','GLOBE','GRAPE','GREEN','GROVE','HONEY','HOUSE','IVORY','JEWEL','LIGHT','LILAC','MAPLE','METAL','MINTY','MUSIC','NIGHT','OCEAN','OLIVE','PAINT','PEACH','PEARL','PIANO','PLANT','PLUME','POINT','PRISM','RAVEN','RIVER','ROBIN','ROCKY','SCALE','SHORE','SLATE','SNAKE','SOLAR','SPARK','STONE','STORM','SUGAR','SWIFT','TABLE','THORN','TIGER','TOAST','TRAIL','TULIP','VIVID','WATER','WHEAT','WORLD','ZEBRA']);
function scoreWord(answer,guess){
 const marks=Array(5).fill('absent'),remaining={};
 for(let i=0;i<5;i++){if(answer[i]===guess[i])marks[i]='correct';else remaining[answer[i]]=(remaining[answer[i]]||0)+1}
 for(let i=0;i<5;i++)if(marks[i]!=='correct'&&remaining[guess[i]]>0){marks[i]='present';remaining[guess[i]]--}
 return marks
}
function wordNew(rng=Math.random){return {answer:WORDS[Math.floor(rng()*WORDS.length)],guesses:[],won:false,over:false}}
function wordGuess(state,value){
 const guess=typeof value==='string'?value.trim().toUpperCase():'';
 if(state.over||!/^[A-Z]{5}$/.test(guess))return state;
 const guesses=[...state.guesses,{word:guess,marks:scoreWord(state.answer,guess)}],won=guess===state.answer;
 return {...state,guesses,won,over:won||guesses.length===6}
}

// Original layered solitaire. A tile is open if nothing covers it and at least
// one horizontal side is clear. Assign pairs along a known legal removal order.
const MAHJONG_FACES=['Bamboo 1','Bamboo 2','Bamboo 3','Bamboo 4','Bamboo 5','Circle 1','Circle 2','Circle 3','Circle 4','Circle 5','Character 1','Character 2','Character 3','Character 4','Character 5','East','West'];
function mahjongOpen(tiles,t){
 if(!t||t.removed)return false;
 const active=tiles.filter(v=>!v.removed);
 if(active.some(v=>v.x===t.x&&v.y===t.y&&v.z>t.z))return false;
 return !active.some(v=>v.z===t.z&&v.y===t.y&&v.x===t.x-1)||!active.some(v=>v.z===t.z&&v.y===t.y&&v.x===t.x+1)
}
function mahjongNew(rng=Math.random){
 const tiles=[];
 for(const [z,x0,y0,w,h] of [[0,0,0,8,6],[1,2,1,4,4],[2,3,2,2,2]])
  for(let y=y0;y<y0+h;y++)for(let x=x0;x<x0+w;x++)tiles.push({id:tiles.length,x,y,z,face:null,removed:false});
 const work=tiles.map(t=>({...t})),faces=shuffle(MAHJONG_FACES.flatMap(f=>[f,f]),rng);
 for(const face of faces){
  const open=shuffle(work.filter(t=>mahjongOpen(work,t)),rng);
  if(open.length<2)throw Error('Layer layout cannot be paired');
  // Remove two tiles from the highest available layer first, preserving
  // even row lengths and guaranteeing a legal pair sequence.
  const top=Math.max(...work.filter(t=>!t.removed).map(t=>t.z));
  const choices=open.filter(t=>t.z===top);
  if(choices.length<2)throw Error('Unpaired top layer');
  for(const t of choices.slice(0,2)){t.removed=true;tiles[t.id].face=face}
 }
 return {tiles,moves:0,won:false,over:false}
}
function mahjongPairs(s){
 const open=s.tiles.filter(t=>mahjongOpen(s.tiles,t)),pairs=[];
 for(let i=0;i<open.length;i++)for(let j=i+1;j<open.length;j++)if(open[i].face===open[j].face)pairs.push([open[i].id,open[j].id]);
 return pairs
}
function mahjongMatch(s,a,b){
 if(s.over||a===b||!Number.isInteger(a)||!Number.isInteger(b))return s;
 const x=s.tiles[a],y=s.tiles[b];
 if(!x||!y||x.face!==y.face||!mahjongOpen(s.tiles,x)||!mahjongOpen(s.tiles,y))return s;
 const tiles=s.tiles.map(t=>t.id===a||t.id===b?{...t,removed:true}:t),won=tiles.every(t=>t.removed);
 const next={tiles,moves:s.moves+1,won,over:won};next.over=won||mahjongPairs(next).length===0;return next
}
function dominoSet(){const a=[];for(let x=0;x<=6;x++)for(let y=x;y<=6;y++)a.push([x,y]);return a}
function dominoNew(rng=Math.random){
 const deck=shuffle(dominoSet(),rng);
 return {hands:[deck.slice(0,7),deck.slice(7,14)],stock:deck.slice(14),chain:[],turn:0,passes:0,winner:null,moves:0,last:'Your turn'}
}
function dominoMoves(s,p=s.turn){
 if(s.winner!==null||p!==s.turn)return [];
 const out=[],left=s.chain[0]?.[0],right=s.chain.at(-1)?.[1];
 s.hands[p].forEach(([a,b],i)=>{
  if(!s.chain.length){out.push({i,end:'right'});return}
  if(a===left||b===left)out.push({i,end:'left'});
  if(a===right||b===right)out.push({i,end:'right'})
 });return out
}
function dominoPips(hand){return hand.reduce((sum,[a,b])=>sum+a+b,0)}
function dominoPlay(s,m){
 if(s.winner!==null||!m||!dominoMoves(s).some(v=>v.i===m.i&&v.end===m.end))return s;
 const hands=s.hands.map(h=>h.slice()),chain=s.chain.slice(),tile=hands[s.turn].splice(m.i,1)[0], [a,b]=tile;
 if(!chain.length)chain.push([a,b]);else if(m.end==='left')chain.unshift(b===chain[0][0]?[a,b]:[b,a]);else chain.push(a===chain.at(-1)[1]?[a,b]:[b,a]);
 return {...s,hands,chain,turn:1-s.turn,passes:0,moves:s.moves+1,winner:hands[s.turn].length?null:s.turn,last:(s.turn?'Computer':'You')+' played '+a+'–'+b}
}
function dominoDraw(s){
 if(s.winner!==null||dominoMoves(s).length)return s;
 if(s.stock.length){const hands=s.hands.map(h=>h.slice());hands[s.turn].push(s.stock[0]);return {...s,hands,stock:s.stock.slice(1),last:(s.turn?'Computer':'You')+' drew a tile'}}
 const passes=s.passes+1,a=dominoPips(s.hands[0]),b=dominoPips(s.hands[1]);
 return {...s,turn:1-s.turn,passes,winner:passes>=2?(a===b?2:a<b?0:1):null,last:(s.turn?'Computer':'You')+' passed'}
}
function dominoBot(s){
 // Move choice uses only the acting hand and visible chain, not other hand
 // or stock contents. Drawing is handled by the rules engine.
 if(s.turn!==1||s.winner!==null)return s;
 let t=s;
 while(t.turn===1&&t.winner===null){
  const moves=dominoMoves(t);
  if(moves.length){const best=moves.reduce((a,b)=>dominoPips([t.hands[1][b.i]])>dominoPips([t.hands[1][a.i]])?b:a);return dominoPlay(t,best)}
  const next=dominoDraw(t);if(next===t)return t;t=next
 }
 return t
}


// Two-seat Ludo: opposite starting squares, protected stars, exact finish.
// No blockades or three-sixes penalty in this explicitly documented variant.
const LUDO_END=56,LUDO_SAFE=new Set([1,9,14,22,27,35,40,48]);
const ludoSquare=(p,n)=>([1,27][p]+n)%52;
function ludoNew(){return {tokens:[[-1,-1,-1,-1],[-1,-1,-1,-1]],turn:0,die:null,winner:null,moves:0,last:'Roll the die'}}
function ludoMoves(s){if(s.winner!==null||!s.die)return [];return s.tokens[s.turn].map((n,i)=>n===-1?s.die===6?i:-1:n<LUDO_END&&n+s.die<=LUDO_END?i:-1).filter(i=>i>=0)}
function ludoRoll(s,rng=Math.random){if(s.winner!==null||s.die!==null)return s;const die=1+Math.min(5,Math.floor(rng()*6));const next={...s,die,last:(s.turn?'Computer':'You')+' rolled '+die};return ludoMoves(next).length?next:{...next,die:null,turn:1-s.turn,last:next.last+'; no legal move'}}
function ludoMove(s,i){if(!ludoMoves(s).includes(i))return s;const p=s.turn,tokens=s.tokens.map(t=>t.slice()),from=tokens[p][i],to=from===-1?0:from+s.die;tokens[p][i]=to;let captured=0;if(to<=50){const square=ludoSquare(p,to);if(!LUDO_SAFE.has(square))tokens[1-p]=tokens[1-p].map(n=>{if(n>=0&&n<=50&&ludoSquare(1-p,n)===square){captured++;return -1}return n})}const winner=tokens[p].every(n=>n===LUDO_END)?p:null;return {...s,tokens,die:null,turn:s.die===6?p:1-p,winner,moves:s.moves+1,last:(p?'Computer':'You')+' moved token '+(i+1)+(captured?' and captured '+captured:'')}}
function ludoBot(s,rng=Math.random){let t=s;for(let count=0;count<100&&t.turn===1&&t.winner===null;count++){if(t.die===null){t=ludoRoll(t,rng);continue}const moves=ludoMoves(t);if(!moves.length)break;const score=i=>{const n=ludoMove(t,i);return (n.winner===1?1000:0)+(n.tokens[0].filter(v=>v===-1).length-t.tokens[0].filter(v=>v===-1).length)*100+(t.tokens[1][i]===-1?25:0)+n.tokens[1][i]};t=ludoMove(t,moves.reduce((a,b)=>score(b)>score(a)?b:a))}return t}
// Backgammon: standard single-game movement, no doubling cube or wagers.
function backNew(){const board=Array(24).fill(0);for(const [i,n] of [[23,2],[12,5],[7,3],[5,5],[0,-2],[11,-5],[16,-3],[18,-5]])board[i]=n;return {board,bar:[0,0],off:[0,0],turn:0,dice:[],winner:null,rolled:false,last:'Roll two dice'}}
function backRoll(s,rng=Math.random){if(s.winner!==null||s.rolled)return s;const a=1+Math.min(5,Math.floor(rng()*6)),b=1+Math.min(5,Math.floor(rng()*6));const next={...s,rolled:true,dice:a===b?[a,a,a,a]:[a,b],last:'Rolled '+a+' and '+b};return backMoves(next).length?next:{...next,rolled:false,dice:[],turn:1-s.turn,last:next.last+'; no legal move'}}
function backRaw(s){if(s.winner!==null)return [];const p=s.turn,sign=p?-1:1,dir=p?1:-1,board=s.board,home=i=>p?i>=18:i<=5,owned=i=>board[i]*sign>0,allHome=!s.bar[p]&&board.every((v,i)=>v*sign<=0||home(i));const out=[];
 for(const d of new Set(s.dice)){const froms=s.bar[p]?[-1]:board.map((v,i)=>owned(i)?i:-2).filter(i=>i>=0);for(const from of froms){const to=from===-1?(p?d-1:24-d):from+dir*d;if(to>=0&&to<24){if(board[to]*sign>=-1)out.push({from,to,die:d});continue}if(!allHome||from<0)continue;const distance=p?24-from:from+1;if(d===distance||d>distance&&!board.some((v,i)=>v*sign>0&&(p?i<from:i>from)))out.push({from,to:24,die:d})}}
 return out}
function backApply(s,m){const p=s.turn,sign=p?-1:1,board=s.board.slice(),bar=s.bar.slice(),off=s.off.slice(),dice=s.dice.slice();dice.splice(dice.indexOf(m.die),1);if(m.from===-1)bar[p]--;else board[m.from]-=sign;if(m.to===24)off[p]++;else{if(board[m.to]===-sign){bar[1-p]++;board[m.to]=0}board[m.to]+=sign}return {...s,board,bar,off,dice,winner:off[p]===15?p:null,last:(p?'Computer':'You')+' moved '+m.die}}
function backDepth(s,memo){if(!s.dice.length||s.winner!==null)return 0;const key=s.board.join(',')+'|'+s.bar+'|'+s.off+'|'+s.dice.slice().sort().join(',');if(memo.has(key))return memo.get(key);let best=0;for(const m of backRaw(s))best=Math.max(best,1+backDepth(backApply(s,m),memo));memo.set(key,best);return best}
function backMoves(s){if(!s.rolled||s.winner!==null)return [];const raw=backRaw(s),memo=new Map();const scored=raw.map(m=>({m,n:1+backDepth(backApply(s,m),memo)}));const max=Math.max(0,...scored.map(v=>v.n));let valid=scored.filter(v=>v.n===max).map(v=>v.m);if(max===1&&s.dice.length===2&&s.dice[0]!==s.dice[1]){const high=Math.max(...valid.map(m=>m.die));valid=valid.filter(m=>m.die===high)}return valid}
function backMove(s,m){if(!m||!backMoves(s).some(v=>v.from===m.from&&v.to===m.to&&v.die===m.die))return s;const t=backApply(s,m);return t.winner!==null||backMoves(t).length?t:{...t,dice:[],rolled:false,turn:1-s.turn}}
function backBot(s,rng=Math.random){let t=s;for(let i=0;i<8&&t.turn===1&&t.winner===null;i++){if(!t.rolled){t=backRoll(t,rng);continue}const moves=backMoves(t);if(!moves.length)break;const value=m=>{const x=backApply(t,m);return (x.off[1]-t.off[1])*100+(x.bar[0]-t.bar[0])*30+(m.from===-1?20:0)+m.die+(m.to<24&&x.board[m.to]<-1?5:0)};t=backMove(t,moves.reduce((a,b)=>value(b)>value(a)?b:a))}return t}
// Ten-pin bowling, scored from actual delivery history (including tenth-frame fill balls).
function bowlingScore(rolls){let i=0,total=0,frames=[];for(let frame=0;frame<10;frame++){const a=rolls[i];if(a===undefined)break;let value=null,balls=[];if(frame===9){const b=rolls[i+1],c=rolls[i+2];balls=rolls.slice(i,i+3);if(b!==undefined&&(a+b<10||c!==undefined))value=a+b+(c??0)}else if(a===10){balls=[a];if(rolls[i+2]!==undefined)value=10+rolls[i+1]+rolls[i+2];i++}else{const b=rolls[i+1];balls=rolls.slice(i,i+2);if(b!==undefined&&(a+b<10||rolls[i+2]!==undefined))value=a+b+(a+b===10?rolls[i+2]:0);i+=2}if(value!==null)total+=value;frames.push({balls,value,total:value===null?null:total})}return {frames,total,over:frames.length===10&&frames[9].value!==null}}
const bowlingRack=()=>Array.from({length:10},(_,i)=>i);
function bowlingNew(){return {rolls:[],pins:bowlingRack(),frame:0,ball:0,last:null,over:false}}
function bowlingDelivery(s,aim,power){if(s.over||!Number.isFinite(aim)||!Number.isFinite(power)||Math.abs(aim)>1||power<.2||power>1)return s;const coords=[[0,0],[-.22,1],[.22,1],[-.44,2],[0,2],[.44,2],[-.66,3],[-.22,3],[.22,3],[.66,3]],standing=new Set(s.pins),hit=new Set();let impact=aim;for(let row=0;row<4;row++){const contacts=s.pins.filter(i=>coords[i][1]===row&&Math.abs(coords[i][0]-impact)<.13+power*.12);for(const n of contacts)hit.add(n);if(contacts.length)break;impact*=.96}for(let pass=0;pass<4;pass++)for(const i of [...hit])for(const j of standing){const [x,y]=coords[i],[a,b]=coords[j];if(b>=y&&b-y<=1&&Math.abs(a-x)<=.23&&power>.45+(b===y?.25:0))hit.add(j)}if(hit.has(0)&&power>=.89&&Math.abs(aim)<.12)for(const i of standing)hit.add(i);return bowlingRecord(s,hit)}
function bowlingRecord(s,hit){const pins=s.pins.filter(i=>!hit.has(i)),count=s.pins.length-pins.length,rolls=[...s.rolls,count],result=bowlingScore(rolls);let frame=s.frame,ball=s.ball+1,nextPins=pins;if(frame<9&&(count===10&&s.ball===0||ball===2)){frame++;ball=0;nextPins=bowlingRack()}else if(frame===9&&!result.over){if(!pins.length)nextPins=bowlingRack()}return {...s,rolls,pins:nextPins,frame,ball,last:count,over:result.over}}


// Four local table sports. Fixed simulation steps keep motion independent of display rate.
const SPORT_W=600,SPORT_H=320,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const ball=(x,y,r=9)=>({x,y,vx:0,vy:0,r});
const speed=b=>Math.hypot(b.vx,b.vy);
function limitSpeed(b,max){const v=speed(b);if(v>max){b.vx*=max/v;b.vy*=max/v}}
function collide(a,b,restitution=.96){
 let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),over=a.r+b.r-d;if(over<=0)return false;
 if(d<.0001){dx=1;dy=0;d=1}
 const nx=dx/d,ny=dy/d;a.x-=nx*over/2;b.x+=nx*over/2;a.y-=ny*over/2;b.y+=ny*over/2;
 const relative=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(relative>0){const impulse=relative*(1+restitution)/2;a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny}
 return true
}
function wall(b,xmin=12,xmax=588,ymin=12,ymax=308,bounce=.94){
 if(b.x-b.r<xmin){b.x=xmin+b.r;b.vx=Math.abs(b.vx)*bounce}
 if(b.x+b.r>xmax){b.x=xmax-b.r;b.vx=-Math.abs(b.vx)*bounce}
 if(b.y-b.r<ymin){b.y=ymin+b.r;b.vy=Math.abs(b.vy)*bounce}
 if(b.y+b.r>ymax){b.y=ymax-b.r;b.vy=-Math.abs(b.vy)*bounce}
}
function moveBall(b,dt,friction=1){b.x+=b.vx*dt;b.y+=b.vy*dt;b.vx*=friction;b.vy*=friction;if(speed(b)<1)b.vx=b.vy=0}
function movePaddle(p,x,y,max,dt){const dx=x-p.x,dy=y-p.y,d=Math.hypot(dx,dy),k=d?Math.min(1,max*dt/d):0;p.vx=dt?dx*k/dt:0;p.vy=dt?dy*k/dt:0;p.x+=dx*k;p.y+=dy*k}
function paddleHit(p,b,boost=1){
 let dx=b.x-p.x,dy=b.y-p.y,d=Math.hypot(dx,dy),over=p.r+b.r-d;if(over<=0)return false;if(d<.0001){dx=1;dy=0;d=1}
 const nx=dx/d,ny=dy/d;b.x=p.x+nx*(p.r+b.r+.05);b.y=p.y+ny*(p.r+b.r+.05);
 const rel=(p.vx-b.vx)*nx+(p.vy-b.vy)*ny;if(rel>0){b.vx+=nx*rel*(1+boost);b.vy+=ny*rel*(1+boost)}
 return true
}
const sportIds=['pool','airhockey','tabletennis','foosball'];
const pockets=[[16,16],[300,11],[584,16],[16,304],[300,309],[584,304]];
function sportNew(id,options={}){
 if(!sportIds.includes(id))throw RangeError('Unknown table sport');
 const s={id,score:[0,0],winner:null,ticks:0,running:false,last:'Ready',target:{x:110,y:160},puck:ball(300,160,9)};
 if(id==='pool'){
  s.balls=[{...ball(140,160,8),n:0,down:false}];let n=1;
  for(let row=0;row<5;row++)for(let col=0;col<=row;col++)s.balls.push({...ball(385+row*14.1,160+(col-row/2)*16.4,8),n:([1,9,2,10,8,3,11,4,12,5,6,13,7,14,15])[n++-1],down:false});
  Object.assign(s,{shots:0,fouls:0,potted:0,aim:0,power:.7,firstHit:null,scratch:false,versus:options.versus===true,turn:options.starter===1?1:0,shotPots:0,eight:options.eight===true,groups:[null,null],spinX:0,spinY:0,ballInHand:false})
 }else if(id==='airhockey'){s.paddles=[ball(105,160,23),ball(495,160,23)];s.puck.r=10}
 else if(id==='foosball'){s.rods=[{x:120,y:160,team:0},{x:220,y:160,team:1},{x:280,y:160,team:0},{x:320,y:160,team:1},{x:380,y:160,team:0},{x:480,y:160,team:1}];s.puck.r=7;s.kick=0}
 else {s.paddles=[{x:48,y:160},{x:552,y:160}];s.puck.r=7;s.bounces=0;s.lastSide=0;s.lastHit=0;s.swing=0;s.z=0;s.vz=0;s.serveSide=options.starter===1?1:0;s.rally=0}
 return s
}
function sportAim(s,x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return false;s.target={x:clamp(x,15,585),y:clamp(y,20,300)};return true}
function sportStart(s){
 if(s.winner!==null||s.running||s.id==='pool')return false;
 if(s.id==='tabletennis'){const p=s.serveSide,dir=p?-1:1;s.puck={...ball(p?510:90,160,7),vx:dir*280,vy:0};s.z=12;s.vz=120;s.bounces=0;s.lastHit=p;s.lastSide=p;s.rally=0}
 else{s.puck.x=300;s.puck.y=160;s.puck.vx=s.score[0]>s.score[1]?-160:160;s.puck.vy=48}
 s.running=true;s.last='Playing';return true
}
function sportStrike(s,angle,power){
 if(s.id!=='pool'||s.winner!==null||s.running||s.ballInHand||!Number.isFinite(angle)||!Number.isFinite(power)||power<.1||power>1)return false;
 const cue=s.balls[0];cue.vx=Math.cos(angle)*power*650;cue.vy=Math.sin(angle)*power*650;s.shots++;s.firstHit=null;s.scratch=false;s.shotPots=0;s.pocketed=[];s.hitRail=false;s.clearedGroup=!!s.groups[s.turn]&&!s.balls.some(b=>!b.down&&poolGroup(b.n)===s.groups[s.turn]);s.effect={side:s.spinX,follow:s.spinY,vx:cue.vx,vy:cue.vy};s.spinX=s.spinY=0;s.running=true;s.last='Shot '+s.shots;return true
}
function scoreSport(s,p){s.score[p]++;s.running=false;s.last=p?'Computer scored':'You scored';const target=s.id==='tabletennis'?11:7;if(s.score[p]>=target&&(s.id!=='tabletennis'||s.score[p]-s.score[1-p]>=2)){s.winner=p;s.last=p?'Computer wins':'You win'}else if(s.id==='tabletennis')s.serveSide=Math.floor((s.score[0]+s.score[1])/((s.score[0]>=10&&s.score[1]>=10)?1:2))%2}
const poolGroup=n=>n>=1&&n<=7?'solids':n>=9&&n<=15?'stripes':null;
function poolPlace(s,x,y){
 if(!s.ballInHand||s.running||!Number.isFinite(x)||!Number.isFinite(y))return false;
 if(x<28||x>572||y<28||y>292||pockets.some(([px,py])=>Math.hypot(x-px,y-py)<24))return false;
 if(s.balls.some(b=>b.n&&!b.down&&Math.hypot(x-b.x,y-b.y)<17))return false;
 Object.assign(s.balls[0],{x,y,down:false,vx:0,vy:0});
 s.ballInHand=false;s.last='Cue ball placed';return true
}
function finishEightBall(s){
 const opponent=1-s.turn, group=s.groups[s.turn];
 const wrongFirst=s.firstHit===null||
  (s.clearedGroup?s.firstHit!==8:group?poolGroup(s.firstHit)!==group:s.firstHit===8);
 const foul=s.scratch||wrongFirst||(!s.pocketed.length&&!s.hitRail);
 if(s.pocketed.includes(8)){
  s.winner=s.clearedGroup&&!foul?s.turn:opponent;
  s.last='Player '+(s.winner+1)+(s.winner===s.turn?' wins with the 8-ball':' wins after an illegal 8-ball');return
 }
 if(!foul&&!group&&s.shots>1){
  const groups=new Set(s.pocketed.map(poolGroup).filter(Boolean));
  if(groups.size===1){
   s.groups[s.turn]=[...groups][0];s.groups[opponent]=s.groups[s.turn]==='solids'?'stripes':'solids';
  }
 }
 if(foul){
  s.fouls++;s.turn=opponent;s.ballInHand=true;s.last='Foul · Player '+(s.turn+1)+' has ball in hand';return
 }
 if(!s.pocketed.some(n=>poolGroup(n)&&(!s.groups[s.turn]||poolGroup(n)===s.groups[s.turn])))s.turn=opponent;
 s.last='Player '+(s.turn+1)+' to shoot'
}
// Cue spin and speed-based substeps adapted from Pool 2026 (MIT).
// Source: https://github.com/fraternebahirwe/pool-game-2026
function poolStep(s,dt){
 const live=s.balls.filter(b=>!b.down);
 const subSteps=Math.max(1,Math.ceil(Math.max(0,...live.map(speed))*dt/3));
 for(let step=0;step<subSteps;step++){
  for(const b of live)if(!b.down)moveBall(b,dt/subSteps,1);
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){
   const a=live[i],b=live[j];
   if(a.down||b.down||!collide(a,b)||a.n!==0||s.firstHit!==null)continue;
   s.firstHit=b.n;
   if(s.effect){a.vx+=s.effect.vx*s.effect.follow*.24;a.vy+=s.effect.vy*s.effect.follow*.24}
  }
  for(const b of live){
   if(b.down)continue;
   if(pockets.some(([x,y])=>Math.hypot(b.x-x,b.y-y)<15)){
    b.down=true;b.vx=b.vy=0;
    if(!b.n)s.scratch=true;
    else{s.potted++;s.shotPots++;(s.pocketed??=[]).push(b.n)}
    continue
   }
   const vx=b.vx,vy=b.vy;
   wall(b,12,588,12,308);
   if(b.vx!==vx||b.vy!==vy){
    if(s.firstHit!==null)s.hitRail=true;
    if(!b.n&&s.effect){
     const kick=s.effect.side*speed(b)*.12;
     if(b.vx!==vx)b.vy+=kick;else b.vx+=kick;
     s.effect.side*=.45
    }
   }
  }
 }
 const friction=Math.pow(.989,dt*120);
 for(const b of live){b.vx*=friction;b.vy*=friction}
 if(s.balls.some(b=>!b.down&&speed(b)>2))return;
 s.running=false;for(const b of live)b.vx=b.vy=0;
 if(s.eight){finishEightBall(s);return}
 const cue=s.balls[0];if(s.scratch){s.fouls++;cue.down=false;for(const x of [100,130,70,160,40,190]){cue.x=x;cue.y=160;if(!s.balls.some(b=>b.n&&!b.down&&dist(cue,b)<17))break}}
 if(s.firstHit===null&&!s.scratch)s.fouls++;
 s.last='Potted '+s.potted+' / 15 · Fouls '+s.fouls;
 if(s.versus){
  s.score[s.turn]+=s.shotPots;
  if(s.score[s.turn]>=8){s.winner=s.turn;s.last='Player '+(s.turn+1)+' wins the rack';return}
  if(s.scratch||s.firstHit===null||!s.shotPots)s.turn=1-s.turn;
  s.last='Player '+(s.turn+1)+' to shoot'+(s.scratch?' · Scratch':s.firstHit===null?' · No contact':'');
 }else if(s.potted===15){s.winner=0;s.last='Table cleared in '+s.shots+' shots · Fouls '+s.fouls}
}
function hockeyStep(s,dt){
 const [a,b]=s.paddles,puck=s.puck;movePaddle(a,clamp(s.target.x,35,275),clamp(s.target.y,35,285),510,dt);
 const attack=puck.x>305&&puck.vx>=-80;movePaddle(b,attack?clamp(puck.x+18,325,550):520,clamp(puck.y,35,285),315,dt);
 moveBall(puck,dt,Math.pow(.998,dt*120));paddleHit(a,puck,.9);paddleHit(b,puck,.85);limitSpeed(puck,850);
 if(puck.y>103&&puck.y<217&&(puck.x<8||puck.x>592)){scoreSport(s,puck.x>592?0:1);return}
 if(puck.y>103&&puck.y<217)wall(puck,-100,700,12,308);else wall(puck,12,588,12,308);
}
function foosStep(s,dt){
 const p=s.puck;s.kick=Math.max(0,s.kick-dt);moveBall(p,dt,Math.pow(.996,dt*120));
 for(const rod of s.rods){const old=rod.y,want=rod.team?clamp(p.y,75,245):clamp(s.target.y,75,245);rod.y+=clamp(want-rod.y,-(rod.team?220:380)*dt,(rod.team?220:380)*dt);
  for(const offset of [-65,0,65]){const player={x:rod.x,y:rod.y+offset,r:12,vx:rod.team?(p.x>rod.x?-90:-210):s.kick?430:0,vy:(rod.y-old)/dt};if(paddleHit(player,p,.85)){p.vx+=(rod.team?-1:1)*(rod.team?115:s.kick?260:70)}}
 }
 limitSpeed(p,780);if(p.y>105&&p.y<215&&(p.x<8||p.x>592)){scoreSport(s,p.x>592?0:1);return}
 if(p.y>105&&p.y<215)wall(p,-100,700,12,308);else wall(p,12,588,12,308)
}
function tennisStep(s,dt){
 const p=s.puck,oldX=p.x;s.swing=Math.max(0,s.swing-dt);moveBall(p,dt);s.z+=s.vz*dt;s.vz-=520*dt;
 s.paddles[0].y+=clamp(s.target.y-s.paddles[0].y,-420*dt,420*dt);
 s.paddles[1].y+=clamp(p.y-s.paddles[1].y,-240*dt,240*dt);
 if((oldX<300&&p.x>=300||oldX>300&&p.x<=300)&&s.z<16){scoreSport(s,1-s.lastHit);return}
 if(s.z<=0){s.z=0;s.vz=Math.abs(s.vz)*.82;const side=p.x>=300?1:0;
  if(side===s.lastHit){if(s.rally>0||s.bounces>0){scoreSport(s,1-s.lastHit);return} // serve must bounce on own side
  }else if(s.bounces>=(s.rally===0?2:1)){scoreSport(s,s.lastHit);return}
  if(s.rally===0&&s.bounces===0&&side===s.lastHit)s.vz=210;
  s.bounces++;s.lastSide=side;
 }
 const side=p.vx<0?0:1,pad=s.paddles[side],near=side?p.x>=pad.x-10:p.x<=pad.x+10;
 if(near&&Math.abs(p.y-pad.y)<40&&s.z<65&&s.lastSide===side&&s.bounces>=(s.rally===0?2:1)&&(side===1||s.swing>0)){
  p.x=side?pad.x-11:pad.x+11;p.vx=(side?-1:1)*Math.min(410,300+s.rally*10);p.vy=clamp((p.y-pad.y)*3,-100,100);s.z=10;s.vz=side?222:232;s.bounces=0;s.lastHit=side;s.rally++;s.swing=0;return
 }
 if(p.x<10||p.x>590||p.y<12||p.y>308){scoreSport(s,s.lastSide===1-s.lastHit?s.lastHit:1-s.lastHit)}
}
function sportStep(s,dt=1/120){
 if(!s.running||s.winner!==null||!Number.isFinite(dt)||dt<=0||dt>1/60)return false;s.ticks++;
 if(s.id==='pool')poolStep(s,dt);else if(s.id==='airhockey')hockeyStep(s,dt);else if(s.id==='foosball')foosStep(s,dt);else tennisStep(s,dt);return true
}
function sportAction(s){if(s.id==='foosball')s.kick=.16;else if(s.id==='tabletennis')s.swing=.24;else return false;return true}

return {poolPlace,sportNew,sportStep,sportAim,sportStart,sportStrike,sportAction,sportIds,collide,ludoNew,ludoRoll,ludoMoves,ludoMove,ludoBot,ludoSquare,backNew,backRoll,backMoves,backMove,backBot,bowlingNew,bowlingScore,bowlingDelivery,bowlingRecord,mahjongOpen,mahjongNew,mahjongPairs,mahjongMatch,dominoSet,dominoNew,dominoMoves,dominoPlay,dominoDraw,dominoBot,mergeLine,canMove,tileNew,tileMove,countSolutions,sudokuNew,sudokuSet,sudokuConflicts,scoreWord,wordNew,wordGuess}
})();
if(typeof module!=='undefined')module.exports=ArcadePuzzles;
if(typeof document!=='undefined')(()=>{
'use strict';
const panel=document.getElementById('puzzleGame');if(!panel)return;
const $p=id=>document.getElementById(id),E=ArcadePuzzles,root=$p('puzzleSurface'),status=$p('puzzleStatus');
const names={tiles:'2048',sudoku:'Sudoku',word:'Word Guess',mahjong:'Mahjong Solitaire',domino:'Draw Dominoes',ludo:'Ludo',backgammon:'Backgammon',bowling:'Ten-pin Bowling',pool:'Pool',airhockey:'Air Hockey',tabletennis:'Table Tennis',foosball:'Foosball'},rules={pool:'Clear all fifteen object balls in as few shots as possible. Aim on the table or use the angle control, choose power and shoot. Scratches and missing every object ball count as fouls. In two-player 8-ball, claim solids or stripes after the break. Clear your group before sinking the 8-ball. After a foul, tap an open spot to place the cue ball. In race mode, the first player to pocket eight balls wins. A dry shot or foul passes the cue. A clean pot keeps the turn.',airhockey:'Move your violet striker with your pointer, touch, or arrow keys. Defend your goal and score seven against the computer.',tabletennis:'Move your paddle and press Swing or Space as the ball approaches after a legal bounce. First to 11, winning by two. Top-down arcade adaptation with serves, net and bounce faults.',foosball:'Move your three violet rods up and down together with touch, pointer or arrow keys. Press Kick or Space to strike harder. Score seven against the computer.',ludo:'Two-player Ludo: roll a six to enter, move clockwise, capture on unprotected squares, finish all four tokens with exact rolls. Six grants another roll. No blockades.',backgammon:'Single-game backgammon. Move all 15 checkers home and bear off. Enter from the bar first, use both dice when possible, and use the higher die when only one can be played. No doubling cube.',bowling:'Aim and set delivery power. Clear ten pins in each frame. Strikes and spares receive standard bonus balls and scoring, including the tenth frame.',mahjong:'Match identical open tiles. A tile must have nothing above it and at least one free horizontal side. Clear all 68 tiles.',domino:'Match a tile to either open end of the chain. Draw if no tile fits; pass if the stock is empty. Empty your hand to win. If both pass, the lower pip total wins.',tiles:'Slide all tiles. Equal numbers merge once per move. Reach 2048, then keep playing if you like.',sudoku:'Fill the grid with 1–9. Every row, column and outlined 3×3 box must contain each number once.',word:'Find the five-letter word in six guesses. Green means correct position; amber means a different position. Any five letters are accepted.'};
let kind=null,state=null,selected=0,matchTile=null,level='medium',draft='',best=0,sportFrame=0,sportKeys=new Set();
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const btn=(label,fn,cls='btn')=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;return b};
const getBest=()=>{try{const n=Number(localStorage.getItem('boer.arcade.puzzle.2048.best'));return Number.isSafeInteger(n)&&n>=0?n:0}catch{return 0}};
function newPuzzle(){const previous=state?.id===kind?state:null;const starter=previous?.winner;stopSport();selected=0;matchTile=null;draft='';state=E.sportIds.includes(kind)?E.sportNew(kind,{versus:previous?.versus,eight:previous?.eight,starter}):kind==='tiles'?E.tileNew():kind==='sudoku'?E.sudokuNew(level):kind==='mahjong'?E.mahjongNew():kind==='domino'?E.dominoNew():kind==='ludo'?E.ludoNew():kind==='backgammon'?E.backNew():kind==='bowling'?E.bowlingNew():E.wordNew();if(starter===1){
 if(kind==='domino')state=E.dominoBot({...state,turn:1});
 if(kind==='ludo')state=E.ludoBot({...state,turn:1});
 if(kind==='backgammon')state=E.backBot({...state,turn:1});
}best=getBest();render()}
function open(id){
 if(!Object.hasOwn(names,id))return;
 home();screen='puzzle';$p('home').hidden=true;$p('game').hidden=true;panel.hidden=false;kind=id;
 $p('puzzleName').textContent=names[id];$p('puzzleSelect').value=id;$p('puzzleRules').textContent=rules[id];newPuzzle();window.scrollTo({top:0,behavior:'instant'});$p('puzzleName').focus()
}
function close(){stopSport();panel.hidden=true;kind=null;state=null;root.replaceChildren()}
function applyTiles(direction){if(kind!=='tiles')return;const next=E.tileMove(state,direction);if(next===state)return;state=next;if(state.score>best){best=state.score;try{localStorage.setItem('boer.arcade.puzzle.2048.best',String(best))}catch{}}render()}
function selectCell(index,focus=false){selected=index;render();if(focus)root.querySelector('[data-index="'+index+'"]')?.focus()}
function sudokuNumber(n){if(kind!=='sudoku')return;state=E.sudokuSet(state,selected,n);render();root.querySelector('[data-index="'+selected+'"]')?.focus()}
function wordSubmit(){
 const next=E.wordGuess(state,draft);
 if(next===state){status.textContent='Enter exactly five letters.';return}
 state=next;draft='';render();root.querySelector('input')?.focus()
}

function stopSport(){if(sportFrame)cancelAnimationFrame(sportFrame);sportFrame=0;sportKeys.clear()}
function sportUI(){
 const s=state,canvas=make('canvas','sport-canvas');canvas.width=600;canvas.height=320;canvas.tabIndex=0;canvas.setAttribute('aria-label',names[kind]+' playing field');const ctx=canvas.getContext('2d'),controls=make('div','sport-controls');
 const button=btn(s.id==='pool'?'Shoot':'Serve / restart point',()=>{if(s.id==='pool')E.sportStrike(s,s.aim,s.power);else E.sportStart(s);canvas.focus()},'btn primary');
 const action=btn(s.id==='foosball'?'Kick':'Swing',()=>{E.sportAction(s);canvas.focus()});
 const statusText=()=>s.id==='pool'?(s.eight?(s.shots?s.last:'Player '+(s.turn+1)+' to break')+' · '+s.groups.map((g,i)=>'P'+(i+1)+': '+(g||'open')).join(' · '):s.versus?'Player 1 '+s.score[0]+' · Player 2 '+s.score[1]+' · '+(s.shots?s.last:'Player '+(s.turn+1)+' to break'):s.last+' · Shots '+s.shots):s.score[0]+' : '+s.score[1]+' · '+s.last;
 let angle,power;
 if(s.id==='pool'){
  const mode=make('select');
  mode.setAttribute('aria-label','Pool mode');
  for(const [value,label] of [['practice','Solo practice'],['eight','Two-player 8-ball'],['race','Two-player race to eight']]){
   const option=make('option','',label);option.value=value;mode.append(option);
  }
  mode.value=s.eight?'eight':s.versus?'race':'practice';
  mode.onchange=()=>{state=E.sportNew('pool',{versus:mode.value==='race',eight:mode.value==='eight'});render();root.querySelector('[aria-label="Pool mode"]').focus()};
  const modeLabel=make('label','','Mode');modeLabel.append(mode);controls.append(modeLabel);
  angle=make('input');angle.type='range';angle.min=-180;angle.max=180;angle.step=1;angle.value=0;angle.setAttribute('aria-label','Shot angle');angle.oninput=()=>s.aim=Number(angle.value)*Math.PI/180;
  power=make('input');power.type='range';power.min=.1;power.max=1;power.step=.05;power.value=s.power;power.setAttribute('aria-label','Shot power');power.oninput=()=>s.power=Number(power.value);
  const a=make('label','','Angle'),b=make('label','','Power');a.append(angle);b.append(power);controls.append(a,b);
  for(const [field,label] of [['spinX','Side spin'],['spinY','Top / back spin']]){
   const slider=make('input');slider.type='range';slider.min=-1;slider.max=1;slider.step=.1;slider.value=0;
   slider.oninput=()=>{if(!s.running)s[field]=Number(slider.value)};
   const spin=make('label','',label);spin.append(slider);controls.append(spin);
   slider.dataset.spin=field;
  }
 }else if(s.id!=='airhockey')controls.append(action);
 controls.append(button);root.append(canvas,controls);
 const spinInputs=Array.from(controls.querySelectorAll('[data-spin]'));
 const pointer=e=>{const rect=canvas.getBoundingClientRect(),x=(e.clientX-rect.left)*600/rect.width,y=(e.clientY-rect.top)*320/rect.height;if(s.id==='pool'&&!s.running){const cue=s.balls[0];s.aim=Math.atan2(y-cue.y,x-cue.x);angle.value=Math.round(s.aim*180/Math.PI)}else E.sportAim(s,x,y)};
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture?.(e.pointerId);if(s.id==='pool'&&s.ballInHand){const rect=canvas.getBoundingClientRect();E.poolPlace(s,(e.clientX-rect.left)*600/rect.width,(e.clientY-rect.top)*320/rect.height)}else pointer(e);canvas.focus()});canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)pointer(e)});
 canvas.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)){e.preventDefault();if(e.key===' '){if(!s.running)button.click();else E.sportAction(s)}else sportKeys.add(e.key)}});
 canvas.addEventListener('keyup',e=>sportKeys.delete(e.key));canvas.addEventListener('blur',()=>sportKeys.clear());
 function disc(b,color,label){ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#ffffff55';ctx.lineWidth=1;ctx.stroke();if(label){ctx.fillStyle='#fff';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,b.x,b.y)}}
 function paint(){
  ctx.clearRect(0,0,600,320);ctx.fillStyle=s.id==='pool'?'#174e43':s.id==='tabletennis'?'#294875':s.id==='foosball'?'#236044':'#192337';ctx.fillRect(0,0,600,320);
  ctx.strokeStyle='#b8abc8';ctx.lineWidth=2;ctx.strokeRect(12,12,576,296);
  if(s.id==='pool'){
   const felt=ctx.createLinearGradient(0,0,600,320);
   felt.addColorStop(0,'#24604e');felt.addColorStop(1,'#123e34');
   ctx.fillStyle=felt;ctx.fillRect(12,12,576,296);
   ctx.strokeStyle='#46312c';ctx.lineWidth=12;ctx.strokeRect(6,6,588,308);
   ctx.strokeStyle='#77ab87';ctx.lineWidth=2;ctx.strokeRect(12,12,576,296);
   ctx.fillStyle='#090d16';for(const [x,y] of [[16,16],[300,11],[584,16],[16,304],[300,309],[584,304]]){ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.fill()}
   const colors=['#f2e9df','#d9ae31','#386cce','#bf4249','#793bb6','#d48035','#278968','#88423a','#171823'];
   for(const b of s.balls)if(!b.down)disc(b,colors[b.n>8?b.n-7:b.n]||'#8154b4',b.n?String(b.n):'');
   if(!s.running&&s.winner===null&&!s.ballInHand){
    const cue=s.balls[0],dx=Math.cos(s.aim),dy=Math.sin(s.aim);
    const offset=12+22*s.power;
    ctx.strokeStyle='#e9bb7a';ctx.lineWidth=4;ctx.beginPath();
    ctx.moveTo(cue.x-dx*offset,cue.y-dy*offset);
    ctx.lineTo(cue.x-dx*(offset+80),cue.y-dy*(offset+80));ctx.stroke();
    ctx.lineWidth=1;
    const b=cue;ctx.setLineDash([5,5]);ctx.strokeStyle='#fff9';ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x+Math.cos(s.aim)*200,b.y+Math.sin(s.aim)*200);ctx.stroke();ctx.setLineDash([])}
  }else{
   ctx.strokeStyle='#e4dfef88';ctx.beginPath();ctx.moveTo(300,12);ctx.lineTo(300,308);ctx.stroke();
   if(s.id!=='tabletennis'){ctx.strokeStyle='#bd99ff';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(12,104);ctx.lineTo(12,216);ctx.moveTo(588,104);ctx.lineTo(588,216);ctx.stroke()}
   if(s.id==='airhockey'){ctx.beginPath();ctx.arc(300,160,48,0,Math.PI*2);ctx.strokeStyle='#c7b7de66';ctx.stroke();s.paddles.forEach((b,i)=>disc(b,i?'#28b9c5':'#8f00ff'))}
   if(s.id==='foosball')for(const rod of s.rods){ctx.strokeStyle='#b5c2d0aa';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(rod.x,12);ctx.lineTo(rod.x,308);ctx.stroke();for(const d of [-65,0,65])disc({x:rod.x,y:rod.y+d,r:12},rod.team?'#28b9c5':'#8f00ff')}
   if(s.id==='tabletennis')s.paddles.forEach((p,i)=>{ctx.fillStyle=i?'#28b9c5':'#8f00ff';ctx.fillRect(p.x-5,p.y-36,10,72)});
   disc(s.puck,'#f3e9dc');
  }
  for(const input of spinInputs){input.disabled=s.running;input.value=s[input.dataset.spin]}
  status.textContent=statusText();button.disabled=s.running||!!s.ballInHand||s.winner!==null;if(action)action.disabled=!s.running||s.winner!==null;
 }
 let last=performance.now(),acc=0;function loop(now){if(state!==s||!canvas.isConnected){sportFrame=0;return}const elapsed=Math.min(.05,Math.max(0,(now-last)/1000));last=now;if(document.hidden){acc=0;sportFrame=requestAnimationFrame(loop);return}
  if(sportKeys.size){const dx=(sportKeys.has('ArrowRight')?1:0)-(sportKeys.has('ArrowLeft')?1:0),dy=(sportKeys.has('ArrowDown')?1:0)-(sportKeys.has('ArrowUp')?1:0);if(s.id==='pool'){s.aim+=dx*elapsed*1.8;s.power=Math.min(1,Math.max(.1,s.power+dy*elapsed*.6));angle.value=Math.round(s.aim*180/Math.PI);power.value=s.power}else E.sportAim(s,s.target.x+dx*340*elapsed,s.target.y+dy*340*elapsed)}
  acc+=elapsed;while(acc>=1/120){E.sportStep(s);acc-=1/120}paint();sportFrame=requestAnimationFrame(loop)
 }
 paint();sportFrame=requestAnimationFrame(loop)
}

function render(){
 stopSport();root.replaceChildren();root.dataset.puzzle=kind;status.textContent='';
 $p('puzzleDifficultyWrap').hidden=kind!=='sudoku';$p('puzzleDifficulty').value=level;
 if(E.sportIds.includes(kind)){sportUI();return}
 if(kind==='tiles'){
  status.textContent=(state.over?'No moves left. ':state.won?'2048 reached! Keep playing. ':'')+'Score '+state.score+' · Best '+best;
  const grid=make('div','puzzle-tile-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','2048 board');
  state.board.forEach((v,i)=>{const c=make('span','puzzle-number',v?String(v):'');c.dataset.value=String(v);c.setAttribute('aria-label','Tile '+(i+1)+': '+(v||'empty'));grid.append(c)});
  let start=null;grid.addEventListener('pointerdown',e=>{start=[e.clientX,e.clientY];grid.setPointerCapture?.(e.pointerId)});
  grid.addEventListener('pointerup',e=>{if(!start)return;const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;applyTiles(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up')});
  grid.addEventListener('pointercancel',()=>start=null);
  const controls=make('div','puzzle-directions');for(const d of ['up','left','down','right'])controls.append(btn(d[0].toUpperCase()+d.slice(1),()=>applyTiles(d)));
  root.append(grid,controls);
 }else if(kind==='sudoku'){
  const conflicts=new Set(E.sudokuConflicts(state.board));
  status.textContent=state.won?'Puzzle solved!':conflicts.size?'Some numbers conflict.':'Choose a square, then a number.';
  const grid=make('div','puzzle-sudoku-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','Sudoku board');
  state.board.forEach((v,i)=>{const c=btn(v?String(v):'',()=>selectCell(i,true),'puzzle-sudoku-cell');c.dataset.index=String(i);c.dataset.given=String(!!state.given[i]);c.dataset.selected=String(i===selected);c.dataset.conflict=String(conflicts.has(i));c.setAttribute('aria-label','Row '+(Math.floor(i/9)+1)+', column '+(i%9+1)+': '+(v||'empty')+(state.given[i]?', fixed':''));c.setAttribute('aria-pressed',String(i===selected));c.tabIndex=i===selected?0:-1;grid.append(c)});
  const numbers=make('div','puzzle-numberpad');for(let n=1;n<=9;n++)numbers.append(btn(String(n),()=>sudokuNumber(n)));numbers.append(btn('Erase',()=>sudokuNumber(0)));
  root.append(grid,numbers)
 }else if(kind==='mahjong'){
  const remaining=state.tiles.filter(t=>!t.removed).length,pairs=E.mahjongPairs(state);
  status.textContent=state.won?'Board cleared!':state.over?'No matching open pairs. Start a new board.':remaining+' tiles · '+pairs.length+' available pairs';
  const grid=make('div','mahjong-board');grid.setAttribute('role','group');grid.setAttribute('aria-label','Layered Mahjong board');
  for(const t of state.tiles){if(t.removed)continue;const open=E.mahjongOpen(state.tiles,t),tile=btn(t.face,()=>{if(matchTile===null){matchTile=t.id;render();return}if(matchTile===t.id){matchTile=null;render();return}const next=E.mahjongMatch(state,matchTile,t.id);if(next===state){matchTile=t.id}else{state=next;matchTile=null}render()},'mahjong-tile');tile.disabled=!open||state.over;tile.dataset.tile=String(t.id);tile.dataset.layer=String(t.z);tile.dataset.selected=String(matchTile===t.id);tile.setAttribute('aria-pressed',String(matchTile===t.id));tile.setAttribute('aria-label',t.face+', layer '+(t.z+1)+(open?', open':', blocked'));tile.style.setProperty('--x',t.x);tile.style.setProperty('--y',t.y);tile.style.setProperty('--z',t.z);grid.append(tile)}
  const hint=btn('Show available pair',()=>{const pair=E.mahjongPairs(state)[0];if(pair){matchTile=pair[0];render();for(const id of pair)root.querySelector('[data-tile="'+id+'"]')?.classList.add('hint-pair')}});hint.disabled=state.over;root.append(grid,hint);
 }else if(kind==='domino'){
  const moves=E.dominoMoves(state),finished=state.winner!==null;
  status.textContent=finished?(state.winner===2?'Draw':state.winner===0?'You win!':'Computer wins.'):state.last+' · Your turn';
  const meta=make('p','domino-meta','Computer: '+state.hands[1].length+' tiles · Stock: '+state.stock.length);
  const chain=make('div','domino-chain');chain.setAttribute('role','group');chain.setAttribute('aria-label','Played domino chain');
  const tileView=(tile)=>{const el=make('span','domino-piece');for(const pip of tile){const half=make('span','domino-half',String(pip));el.append(half)}return el};
  for(const t of state.chain)chain.append(tileView(t));if(!state.chain.length)chain.append(make('span','domino-meta','Play any tile to start'));
  const hand=make('div','domino-hand');hand.setAttribute('role','group');hand.setAttribute('aria-label','Your dominoes');
  state.hands[0].forEach((t,i)=>{const wrap=make('div','domino-hand-item');wrap.append(tileView(t));for(const end of ['left','right']){const play=btn(end==='left'?'Left':'Right',()=>{state=E.dominoBot(E.dominoPlay(state,{i,end}));render()});play.setAttribute('aria-label','Play '+t.join('–')+' on '+end);play.disabled=finished||!moves.some(m=>m.i===i&&m.end===end);wrap.append(play)}hand.append(wrap)});
  const draw=btn(state.stock.length?'Draw tile':'Pass',()=>{state=E.dominoBot(E.dominoDraw(state));render()},'btn primary');draw.disabled=finished||moves.length>0;root.append(meta,chain,hand,draw);
 }else if(kind==='ludo'){
  status.textContent=state.winner!==null?(state.winner===0?'You win!':'Computer wins.'):state.last+(state.die?' · Choose a token':' · Roll');
  const track=[];for(let c=0;c<=5;c++)track.push([6,c]);for(let r=5;r>=0;r--)track.push([r,6]);track.push([0,7],[0,8]);for(let r=1;r<=5;r++)track.push([r,8]);for(let c=9;c<=14;c++)track.push([6,c]);track.push([7,14],[8,14]);for(let c=13;c>=9;c--)track.push([8,c]);for(let r=9;r<=14;r++)track.push([r,8]);track.push([14,7],[14,6]);for(let r=13;r>=9;r--)track.push([r,6]);for(let c=5;c>=0;c--)track.push([8,c]);track.push([7,0]);
  const board=make('div','ludo-board');board.setAttribute('aria-label','Ludo board');const slots=new Map(),put=(r,c,cls)=>{const el=make('div','ludo-cell '+cls);el.style.gridRow=String(r+1);el.style.gridColumn=String(c+1);board.append(el);return el};
  track.forEach(([r,c],i)=>slots.set('t'+i,put(r,c,[1,9,14,22,27,35,40,48].includes(i)?'safe':'')));
  for(let i=0;i<6;i++){slots.set('h0-'+i,put(7,i+1,'violet'));slots.set('h1-'+i,put(7,13-i,'teal'))}
  for(let p=0;p<2;p++)for(let i=0;i<4;i++){const n=state.tokens[p][i],spot=n<0?put(p?10+Math.floor(i/2)*2:1+Math.floor(i/2)*2,p?10+i%2*2:1+i%2*2,'yard'):n<=50?slots.get('t'+E.ludoSquare(p,n)):slots.get('h'+p+'-'+(n-51));const dot=make('span','ludo-token p'+p,String(i+1));dot.setAttribute('aria-label',(p?'Computer':'Your')+' token '+(i+1));spot?.append(dot)}
  const controls=make('div','ludo-controls'),roll=btn('Roll die',()=>{state=E.ludoBot(E.ludoRoll(state));render()},'btn primary');roll.disabled=state.die!==null||state.winner!==null;controls.append(roll);
  const moves=E.ludoMoves(state);for(let i=0;i<4;i++){const b=btn('Token '+(i+1),()=>{state=E.ludoBot(E.ludoMove(state,i));render()});b.disabled=!moves.includes(i)||state.turn!==0;controls.append(b)}root.append(board,controls);
 }else if(kind==='backgammon'){
  status.textContent=state.winner!==null?(state.winner===0?'You win!':'Computer wins.'):state.last+' · Dice: '+(state.dice.join(', ')||'roll');
  const board=make('div','back-board');board.setAttribute('aria-label','Backgammon board');
  for(const i of [...Array.from({length:12},(_,j)=>23-j),...Array.from({length:12},(_,j)=>j)]){const v=state.board[i],el=make('div','back-point');el.dataset.side=v>0?'you':v<0?'cpu':'empty';el.append(make('span','back-number',String(i+1)),make('span','back-count',v?String(Math.abs(v)):'·'));el.setAttribute('aria-label','Point '+(i+1)+': '+(v?Math.abs(v)+(v>0?' your checkers':' computer checkers'):'empty'));board.append(el)}
  const bar=make('p','domino-meta','Bar: '+state.bar.join(' / ')+' · Borne off: '+state.off.join(' / '));
  const roll=btn('Roll dice',()=>{state=E.backBot(E.backRoll(state));render()},'btn primary');roll.disabled=state.rolled||state.winner!==null;
  const moves=make('div','back-moves');for(const m of E.backMoves(state)){moves.append(btn((m.from<0?'Bar':m.from+1)+' → '+(m.to===24?'Off':m.to+1)+' ('+m.die+')',()=>{state=E.backBot(E.backMove(state,m));render()}))}
  root.append(board,bar,roll,moves);
 }else if(kind==='bowling'){
  const result=E.bowlingScore(state.rolls);status.textContent=state.over?'Final score: '+result.total:'Frame '+(state.frame+1)+' · Ball '+(state.ball+1)+(state.last===null?'':' · Last: '+state.last+' pins');
  const board=make('div','bowling-board');board.setAttribute('aria-label','Bowling lane');const rack=make('div','bowling-rack');for(let i=0;i<10;i++){const el=make('span','bowling-pin',String(i+1));el.dataset.standing=String(state.pins.includes(i));rack.append(el)}board.append(rack,make('div','bowling-lane'));
  const controls=make('div','bowling-controls'),aim=make('input'),power=make('input');for(const [el,min,max,step,value,label] of [[aim,-1,1,.05,0,'Aim left or right'],[power,.2,1,.05,.8,'Delivery power']]){el.type='range';el.min=min;el.max=max;el.step=step;el.value=value;el.setAttribute('aria-label',label);const l=make('label','bowling-label',label);l.append(el);controls.append(l)}
  const roll=btn('Bowl',()=>{state=E.bowlingDelivery(state,Number(aim.value),Number(power.value));render()},'btn primary');roll.disabled=state.over;
  const frames=make('div','bowling-frames');for(let i=0;i<10;i++){const f=result.frames[i];frames.append(make('span','bowling-frame',(i+1)+' · '+(f?f.balls.join('/')+' | '+(f.total??'…'):'—')))}root.append(board,controls,roll,frames);
 }else{
  status.textContent=state.won?'Correct! '+state.answer:state.over?'The word was '+state.answer:'Guess '+(state.guesses.length+1)+' of 6';
  const grid=make('div','puzzle-word-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','Word guesses');
  for(let r=0;r<6;r++)for(let c=0;c<5;c++){const g=state.guesses[r],cell=make('span','puzzle-letter',g?.word[c]||'');cell.dataset.mark=g?.marks[c]||'empty';cell.setAttribute('aria-label',g?g.word[c]+', '+g.marks[c]:'Empty');grid.append(cell)}
  const legend=make('p','puzzle-legend','Correct position · Different position · Not in word');
  const form=make('form','puzzle-word-form'),input=make('input');input.type='text';input.maxLength=5;input.autocomplete='off';input.autocapitalize='characters';input.spellcheck=false;input.placeholder='5 letters';input.setAttribute('aria-label','Five-letter guess');input.value=draft;input.disabled=state.over;input.oninput=()=>{draft=input.value.toUpperCase().replace(/[^A-Z]/g,'').slice(0,5);input.value=draft};
  const submit=btn('Guess',wordSubmit,'btn primary');submit.disabled=state.over;submit.type='submit';submit.onclick=null;form.onsubmit=e=>{e.preventDefault();wordSubmit()};form.append(input,submit);root.append(grid,legend,form)
 }
}
$p('puzzleBack').onclick=()=>home();$p('puzzleReset').onclick=()=>{if(kind)newPuzzle()};$p('puzzleSelect').onchange=e=>open(e.target.value);$p('puzzleDifficulty').onchange=e=>{level=e.target.value;newPuzzle()};
document.querySelectorAll('[data-open-puzzle]').forEach(b=>b.onclick=()=>open(b.dataset.openPuzzle));
document.addEventListener('keydown',e=>{
 if(screen!=='puzzle'||!state||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.altKey||e.ctrlKey||e.metaKey)return;
 const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'},direction=map[e.key];
 if(kind==='tiles'&&direction){e.preventDefault();applyTiles(direction)}
 else if(kind==='sudoku'){
  if(direction){e.preventDefault();const r=Math.floor(selected/9),c=selected%9;selectCell(direction==='left'?r*9+Math.max(0,c-1):direction==='right'?r*9+Math.min(8,c+1):direction==='up'?Math.max(0,r-1)*9+c:Math.min(8,r+1)*9+c,true)}
  else if(/^[1-9]$/.test(e.key)||['Backspace','Delete','0'].includes(e.key)){e.preventDefault();sudokuNumber(/^[1-9]$/.test(e.key)?Number(e.key):0)}
 }
});
window.arcadePuzzles={open,close};
})();
