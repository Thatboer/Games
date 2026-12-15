const Arcade = (function rules(){
const other=p=>3-p, range=n=>Array.from({length:n},(_,i)=>i), grid=(n,v=0)=>Array(n).fill(v), directions=[[1,0],[0,1],[1,1],[1,-1]];
const connectFourCore=(()=>{try{return globalThis.ConnectFourCore||require('./arcade-connect-four.js')}catch{return null}})();
const classicCore=(()=>{try{return globalThis.ClassicCore||require('./arcade-connect-four.js').ClassicCore}catch{return null}})();
const gomokuCore=(()=>{try{return globalThis.GomokuCore||require('./arcade-connect-four.js').GomokuCore}catch{return null}})();
const reversiCore=(()=>{try{return globalThis.ReversiCore||require('./arcade-connect-four.js').ReversiCore}catch{return null}})();
const ultimateCore=(()=>{try{return globalThis.UltimateCore||require('./arcade-connect-four.js').UltimateCore}catch{return null}})();
const dotsCore=(()=>{try{return globalThis.DotsCore||require('./arcade-connect-four.js').DotsCore}catch{return null}})();
const checkersCore=(()=>{try{return globalThis.CheckersCore||require('./arcade-connect-four.js').CheckersCore}catch{return null}})();
const names={classic:'Classic Tic-Tac-Toe',ultimate:'Ultimate Tic-Tac-Toe',connect:'Connect Four',gomoku:'Gomoku',dots:'Dots & Boxes',reversi:'Reversi',checkers:'Checkers',chess:'Chess',battleship:'Battleship',pong:'Pong',snake:'Snake Duel',draw:'Draw & Guess',golf:'Mini Golf',reaction:'Reaction Duel',uno:'UNO'};
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
const cell=(r,c,w,h)=>r>=0&&c>=0&&r<h&&c<w?r*w+c:-1;
function line(a,i,w,h,p,n){let r=Math.floor(i/w),c=i%w;return directions.some(([dr,dc])=>{let count=1;for(const d of [-1,1])for(let k=1;k<n;k++){let j=cell(r+d*k*dr,c+d*k*dc,w,h);if(j<0||a[j]!==p)break;count++}return count>=n})}
function flips(a,i,p){if(!valid(i,64)||a[i])return [];let out=[];for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){if(!dr&&!dc)continue;let q=[],r=Math.floor(i/8)+dr,c=i%8+dc,j=cell(r,c,8,8);while(j>=0&&a[j]===other(p)){q.push(j);r+=dr;c+=dc;j=cell(r,c,8,8)}if(j>=0&&a[j]===p)out.push(...q)}return out}
function checkMoves(a,p,from=-1){if(checkersCore)return checkersCore.legalMoves(a,p,from).map(({from,to})=>[from,to,Math.abs(Math.floor(to/8)-Math.floor(from/8))===2?(from+to)/2:-1]);let captures=[],normal=[];for(let i=0;i<64;i++){if(from!==-1&&from!==i||Math.abs(a[i])!==p)continue;let r=Math.floor(i/8),c=i%8;for(let dr of [-1,1])for(let dc of [-1,1]){let j=cell(r+dr,c+dc,8,8),k=cell(r+2*dr,c+2*dc,8,8);if(j<0)continue;if(k>=0&&(a[i]<0||(p===1?dr===-1:dr===1))&&Math.abs(a[j])===other(p)&&!a[k])captures.push([i,k,j]);if(!a[j]&&(a[i]<0||(p===1?dr===-1:dr===1)))normal.push([i,j,-1])}}return captures.length?captures:from!==-1?[]:normal}
const FLEET_SIZE=10;const shipSpecs=[{id:'carrier',name:'Carrier',len:5},{id:'battleship',name:'Battleship',len:4},{id:'cruiser',name:'Cruiser',len:3},{id:'submarine',name:'Submarine',len:3},{id:'destroyer',name:'Destroyer',len:2}];
function shipCells(ship){if(!ship||!valid(ship.row,FLEET_SIZE)||!valid(ship.col,FLEET_SIZE)||!['h','v'].includes(ship.dir)||!Number.isInteger(ship.len)||ship.len<2||ship.len>5)return null;let a=[];for(let k=0;k<ship.len;k++){let i=cell(ship.row+(ship.dir==='v'?k:0),ship.col+(ship.dir==='h'?k:0),FLEET_SIZE,FLEET_SIZE);if(i<0)return null;a.push(i)}return a}
function fleetGrid(ships){if(!Array.isArray(ships)||ships.length!==shipSpecs.length)return null;let a=grid(FLEET_SIZE*FLEET_SIZE);for(let k=0;k<ships.length;k++){let ship=ships[k],spec=shipSpecs[k];if(!ship||ship.id!==spec.id||ship.len!==spec.len)return null;let cells=shipCells(ship);if(!cells||cells.some(i=>a[i]))return null;for(const i of cells)a[i]=k+1}return a}
function randomFleet(){let a=grid(FLEET_SIZE*FLEET_SIZE),ships=[];for(let k=0;k<shipSpecs.length;k++){let spec=shipSpecs[k],choices=[];for(let row=0;row<FLEET_SIZE;row++)for(let col=0;col<FLEET_SIZE;col++)for(const dir of ['h','v']){let ship={...spec,row,col,dir},cells=shipCells(ship);if(cells&&cells.every(i=>!a[i]))choices.push(ship)}if(!choices.length)return randomFleet();let ship=choices[Math.floor(Math.random()*choices.length)];ships.push(ship);for(const i of shipCells(ship))a[i]=k+1}return ships}
function battleAction(s,p,m){let k=p-1;if(s.phase==='placement'){
if(s.ready[k])return false;
if(m.type==='place'){let n=s.placements[k].findIndex(x=>x.id===m.shipId);if(n<0)return false;let next=s.placements[k].map((ship,i)=>i===n?{...ship,row:m.row,col:m.col,dir:m.dir}:ship),a=fleetGrid(next);if(!a)return false;s.placements[k]=next;s.fleets[k]=a}
else if(m.type==='shuffle'){s.placements[k]=randomFleet();s.fleets[k]=fleetGrid(s.placements[k])}
else if(m.type==='ready'){if(!fleetGrid(s.placements[k]))return false;s.ready[k]=true;if(s.ready.every(Boolean)){s.phase='battle';s.turn=s.starter||1}else s.turn=other(p)}
else return false;
}else if(s.phase==='battle'){
if(p!==s.turn||!(m.type===undefined||m.type==='fire')||!valid(m.i,FLEET_SIZE*FLEET_SIZE)||s.shots[k][m.i])return false;let target=other(p)-1,ship=s.fleets[target][m.i];s.shots[k][m.i]=ship?2:1;if(ship){let cells=shipCells(s.placements[target][ship-1]);if(cells.every(i=>s.shots[k][i]===2))s.sunk[k].push({...s.placements[target][ship-1]})}if(s.sunk[k].length===shipSpecs.length)s.winner=p;else s.turn=other(p)
}else return false;s.rev++;return true}

/* Color Match / UNO-inspired 2–6 player round. Serializable state, unique card IDs.
   108-card deck, number-card opening, automatic UNO call, no stacking.
   Wild +4 is validated at play time (no bluff/challenge phase). */
const unoColors=['red','green','blue','yellow'];
function unoCard(id){
 if(!valid(id,108))return null;
 if(id>=100)return {id,color:null,value:id<104?'wild':'draw4'};
 const color=unoColors[Math.floor(id/25)],n=id%25;
 return {id,color,value:n===0?'0':n<=18?String(Math.ceil(n/2)):n<=20?'skip':n<=22?'reverse':'draw2'};
}
function unoShuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function unoFresh(s,players=2){
 if(!Number.isInteger(players)||players<2||players>6)throw new RangeError('Color Match requires 2–6 players');
 const deck=unoShuffle(range(108)),hands=range(players).map(()=>deck.splice(0,7));
 const index=deck.findIndex(id=>/^\d$/.test(unoCard(id).value));
 const top=deck.splice(index,1)[0];
 Object.assign(s,{players,direction:1,winnerSeat:null,drawGame:false,score:grid(players),deck,hands,discard:[top],color:unoCard(top).color,drawn:null,blocked:0,last:'Match a color or value.',points:0});
}
function unoCanPlay(s,p,id){
 if(!s||s.id!=='uno'||s.winner||s.turn!==p||!Array.isArray(s.hands?.[p-1])||!s.hands[p-1].includes(id))return false;
 if(s.drawn!==null&&s.drawn!==id)return false;
 const c=unoCard(id),top=unoCard(s.discard[s.discard.length-1]);
 if(!c||!top)return false;
 if(c.value==='draw4')return !s.hands[p-1].some(x=>unoCard(x)?.color===s.color);
 return c.value==='wild'||c.color===s.color||c.value===top.value;
}
function unoTake(s,p,n){
 let count=0;
 while(count<n){
  if(!s.deck.length&&s.discard.length>1){const top=s.discard.pop();s.deck=unoShuffle(s.discard);s.discard=[top]}
  if(!s.deck.length)break;
  s.hands[p-1].push(s.deck.pop());count++;
 }
 return count;
}
function unoValue(id){const c=unoCard(id);return c.color===null?50:/^\d$/.test(c.value)?Number(c.value):20}
function unoNext(s,p,steps=1){return ((p-1+s.direction*steps)%s.players+s.players)%s.players+1}
function unoApply(s,p,m){
 if(p!==s.turn)return false;
 const hand=s.hands[p-1],q=unoNext(s,p);
 if(m.type==='draw'){
  if(s.drawn!==null)return false;
  const count=unoTake(s,p,1);
  if(count){s.drawn=hand[hand.length-1];s.blocked=0;s.last='Player '+p+' drew a card.'}
  else{s.blocked++;s.turn=q;s.last='No cards left to draw.';if(s.blocked>=s.players){s.drawGame=true;s.winner=s.players===2?3:-1}}
 }else if(m.type==='pass'){
  if(s.drawn===null)return false;
  s.drawn=null;s.turn=q;s.last='Player '+p+' passed.';
 }else if(m.type==='play'){
  const id=m.card,c=unoCard(id);
  if(!unoCanPlay(s,p,id)||(!c.color&&!unoColors.includes(m.color)))return false;
  hand.splice(hand.indexOf(id),1);s.discard.push(id);s.color=c.color||m.color;s.drawn=null;s.blocked=0;
  const penalty=c.value==='draw2'?2:c.value==='draw4'?4:0;
  if(c.value==='reverse')s.direction*=-1;
  const target=unoNext(s,p),skip=penalty||c.value==='skip'||(c.value==='reverse'&&s.players===2);
  const taken=penalty?unoTake(s,target,penalty):0;
  s.turn=unoNext(s,p,skip?2:1);
  s.last=penalty?'Player '+target+' draws '+taken+' and misses a turn.':c.value==='reverse'&&s.players>2?'Direction reversed.':skip?'Player '+target+' misses a turn.':'Player '+p+' played a card.';
  if(hand.length===1)s.last+=' UNO! Player '+p+' has one card left.';
  if(!hand.length){s.winner=p;s.winnerSeat=p;s.points=s.hands.reduce((total,h,i)=>total+(i===p-1?0:h.reduce((n,id)=>n+unoValue(id),0)),0);s.score[p-1]=s.points;}
 }else return false;
 s.rev++;return true;
}
function unoMoves(s,p=s.turn){
 if(s.winner||s.turn!==p||!Array.isArray(s.hands?.[p-1]))return [];
 const moves=s.hands[p-1].filter(id=>unoCanPlay(s,p,id)).flatMap(card=>unoCard(card).color?[{type:'play',card}]:unoColors.map(color=>({type:'play',card,color})));
 moves.push({type:s.drawn===null?'draw':'pass'});return moves;
}

function fresh(id,options={}){
if(!Object.hasOwn(names,id))throw new RangeError('Unknown game');let s={id,turn:1,winner:0,score:[0,0],rev:0};
if(id==='classic'||id==='ultimate'){s.moves=[];s.boards=range(id==='classic'?1:9).map(()=>grid(9));s.claims=grid(s.boards.length);s.target=-1}
if(id==='connect')s.a=grid(42);
if(id==='gomoku')s.a=grid(225);
if(id==='reversi'){s.a=grid(64);s.a[27]=s.a[36]=2;s.a[28]=s.a[35]=1}
if(id==='checkers'){s.quiet=0;s.positions={};s.a=range(64).map(i=>(Math.floor(i/8)+i%8)%2?(i<24?2:i>=40?1:0):0);s.chain=-1;s.positions[s.a.join(',')+'|1']=1}
if(id==='dots'){s.h=grid(20);s.v=grid(20);s.box=grid(16)}
if(id==='chess'){s.history=[]}
if(id==='battleship'){s.phase='placement';s.ready=[false,false];s.placements=[randomFleet(),randomFleet()];s.fleets=s.placements.map(fleetGrid);s.shots=[grid(FLEET_SIZE*FLEET_SIZE),grid(FLEET_SIZE*FLEET_SIZE)];s.sunk=[[],[]]}
if(id==='pong'){s.y=[150,150];s.ball=[300,150,4,2];s.running=false}
if(id==='snake'){s.snakes=[[[4,8],[3,8],[2,8]],[[15,8],[16,8],[17,8]]];s.dir=[[1,0],[-1,0]];s.next=s.dir.map(d=>d.slice());s.food=[10,5];s.running=false}
if(id==='draw'){s.drawer=1;s.word=['apple','rocket','tree','cat','house','boat','moon','guitar','flower','pizza','kite','robot'][Math.floor(Math.random()*12)];s.strokes=[];s.turn=2;s.guesses=0}
if(id==='golf'){s.holed=[false,false];s.course=0;s.balls=[[55,150],[55,150]];s.hole=[545,150];s.done=[false,false];s.strokes=[0,0]}
if(id==='reaction'){s.phase='idle';s.goAt=0;s.started=0}
if(id==='uno')unoFresh(s,options.players??2);
const starter=options.starter;
if(Number.isInteger(starter)&&starter>=1&&starter<=(s.players??2)){
 s.starter=starter;s.turn=starter;
 if(id==='draw')s.drawer=starter;
 if(id==='pong')s.ball[2]=starter===1?4:-4;
 if(id==='checkers')s.positions={[s.a.join(',')+'|'+starter]:1};
}
return s}
function ticWin(a){for(let i=0;i<9;i++)if((a[i]===1||a[i]===2)&&line(a,i,3,3,a[i],3))return a[i];return a.every(Boolean)?3:0}
function chessGame(s){if(typeof Chess==='undefined'||!Array.isArray(s.history))return null;try{const c=new Chess();for(const m of s.history)if(!c.move(m))return null;return c}catch{return null}}
function apply(s,p,m,now=Date.now()){
if(!s||s.winner||!m||typeof m!=='object'||!Number.isInteger(p)||p<1||p>(s.id==='uno'?s.players:2))return false;let id=s.id,i=m.i,j=m.j;if(id==='battleship')return battleAction(s,p,m);if(id==='uno')return unoApply(s,p,m);
if(id==='pong'){if(m.type==='start'&&!s.running&&(!s.starter||s.starter===p)){s.running=true}else if(m.type==='paddle'&&Number.isFinite(m.y)&&s.running){s.y[p-1]=Math.max(28,Math.min(272,m.y))}else return false}
else if(id==='snake'){if(m.type==='start'&&!s.running&&(!s.starter||s.starter===p))s.running=true;else if(m.type==='dir'&&s.running&&valid(i,4)){let d=[[0,-1],[1,0],[0,1],[-1,0]][i];if(d[0]===-s.dir[p-1][0]&&d[1]===-s.dir[p-1][1])return false;s.next[p-1]=d}else return false}
else if(id==='reaction'){if(!Number.isFinite(now)||now<0)return false;if(m.type==='start'&&s.phase==='idle'&&(!s.starter||s.starter===p)){s.phase='wait';s.goAt=now+1500+Math.floor(Math.random()*3500)}else if(m.type==='hit'&&(s.phase==='wait'||s.phase==='go')){let green=s.phase==='go'||now>=s.goAt;s.winner=green?p:other(p);s.ms=green?Math.max(0,now-(s.phase==='go'?s.started:s.goAt)):null;s.phase='done'}else return false}
else if(id==='draw'){if(p===s.drawer&&m.type==='stroke'&&Array.isArray(m.points)&&m.points.length===4&&m.points.every(n=>Number.isFinite(n)&&n>=0&&n<=1)&&s.strokes.length<3500)s.strokes.push(m.points.slice());else if(p===s.drawer&&m.type==='clear')s.strokes=[];else if(p!==s.drawer&&m.type==='guess'&&typeof m.text==='string'&&m.text.trim().length>0&&m.text.length<=32){s.guesses++;if(m.text.trim().toLowerCase()===s.word)s.winner=p;else if(s.guesses>=10)s.winner=s.drawer}else return false}
else {
if(p!==s.turn)return false;
if(id==='classic'||id==='ultimate'){let b=m.b;if(!valid(b,s.boards.length)||!valid(i,9)||s.claims[b]||s.boards[b][i]||s.target!==-1&&s.target!==b)return false;if(id==='classic'&&classicCore){const next=classicCore.rules.apply(s.boards[0],p,{cell:i});if(!next)return false;s.boards[0]=next;s.moves.push({b:0,i,p});s.claims[0]=classicCore.winner(next);s.winner=s.claims[0]}else if(id==='ultimate'&&ultimateCore){const next=ultimateCore.rules.apply({boards:s.boards,claims:s.claims,target:s.target},p,{board:b,cell:i});if(!next)return false;s.boards=next.boards.map(board=>board.slice());s.claims=next.claims.slice();s.target=next.target;s.moves.push({b,i,p});s.winner=ultimateCore.outcome(s.claims)}else{s.boards[b][i]=p;s.moves.push({b,i,p});s.claims[b]=ticWin(s.boards[b]);s.winner=id==='classic'?s.claims[0]:ticWin(s.claims)}s.target=id==='ultimate'&&!ultimateCore&&!s.claims[i]?i:id==='ultimate'&&!ultimateCore?-1:s.target;s.turn=other(p)}
else if(id==='connect'){if(!valid(i,7))return false;if(connectFourCore){const result=connectFourCore.drop(s.a,p,i);if(!result)return false;s.a=result.board;s.winner=result.winner;s.turn=other(p)}else{let cell=-1;for(let row=5;row>=0;row--)if(!s.a[row*7+i]){cell=row*7+i;break}if(cell<0)return false;s.a[cell]=p;s.winner=line(s.a,cell,7,6,p,4)?p:s.a.every(Boolean)?3:0;s.turn=other(p)}}
else if(id==='gomoku'){if(!valid(i,225)||s.a[i])return false;if(gomokuCore){const next=gomokuCore.rules.apply(s.a,p,{cell:i});if(!next)return false;s.a=next;s.winner=gomokuCore.winner(next)}else{s.a[i]=p;s.winner=line(s.a,i,15,15,p,5)?p:s.a.every(Boolean)?3:0}s.turn=other(p)}
else if(id==='reversi'){if(reversiCore){const next=reversiCore.rules.apply(s.a,p,{cell:i});if(!next)return false;s.a=next;s.turn=other(p);if(!reversiCore.legalCells(s.a,s.turn).length){s.turn=p;if(!reversiCore.legalCells(s.a,p).length)s.winner=reversiCore.winner(s.a)}}else{let f=flips(s.a,i,p);if(!f.length)return false;s.a[i]=p;for(let j of f)s.a[j]=p;s.turn=other(p);if(!s.a.some((_,k)=>flips(s.a,k,s.turn).length)){s.turn=p;if(!s.a.some((_,k)=>flips(s.a,k,p).length)){let a=s.a.filter(v=>v===1).length,b=s.a.filter(v=>v===2).length;s.winner=a===b?3:a>b?1:2}}}}
else if(id==='checkers'){if(checkersCore){const next=checkersCore.rules.apply({board:s.a,turn:s.turn,chain:s.chain,quiet:s.quiet,positions:s.positions,winner:s.winner},p,{from:i,to:j});if(!next)return false;s.a=next.board.slice();s.turn=next.turn;s.chain=next.chain;s.quiet=next.quiet;s.positions={...next.positions};s.winner=next.winner}else{let a=checkMoves(s.a,p,s.chain).find(x=>x[0]===i&&x[1]===j);if(!a)return false;let piece=s.a[i];s.a[i]=0;s.a[j]=piece;if(a[2]>=0)s.a[a[2]]=0;let promoted=piece>0&&(p===1?j<8:j>=56);if(promoted)s.a[j]=-p;if(a[2]>=0&&!promoted&&checkMoves(s.a,p,j).length)s.chain=j;else{s.chain=-1;s.turn=other(p);s.quiet=(a[2]>=0||piece>0)?0:(s.quiet||0)+1;const key=s.a.join(',')+'|'+s.turn;s.positions=s.positions||{};s.positions[key]=(s.positions[key]||0)+1;if(!checkMoves(s.a,s.turn).length)s.winner=p;else if(s.quiet>=80||s.positions[key]>=3)s.winner=3}}}
else if(id==='dots'){if(dotsCore){const next=dotsCore.rules.apply({horizontal:s.h,vertical:s.v,boxes:s.box,score:s.score,turn:s.turn,winner:s.winner},p,{axis:m.axis,edge:i});if(!next)return false;s.h=next.horizontal.slice();s.v=next.vertical.slice();s.box=next.boxes.slice();s.score=next.score.slice();s.turn=next.turn;s.winner=next.winner}else{let a=m.axis==='h'?s.h:m.axis==='v'?s.v:null;if(!a||!valid(i,20)||a[i])return false;a[i]=p;let gained=0;for(let r=0;r<4;r++)for(let c=0;c<4;c++){let k=r*4+c;if(!s.box[k]&&s.h[r*4+c]&&s.h[(r+1)*4+c]&&s.v[r*5+c]&&s.v[r*5+c+1]){s.box[k]=p;gained++;s.score[p-1]++}}if(!gained)s.turn=other(p);if(s.box.every(Boolean))s.winner=s.score[0]===s.score[1]?3:s.score[0]>s.score[1]?1:2}}
else if(id==='chess'){const c=chessGame(s);if(!c||!valid(i,64)||!valid(j,64))return false;let square=k=>'abcdefgh'[k%8]+(8-Math.floor(k/8));let move;try{move=c.move({from:square(i),to:square(j),promotion:['q','r','b','n'].includes(m.promotion)?m.promotion:'q'})}catch{return false}if(!move)return false;s.history.push(move.san);s.turn=other(p);if(c.isGameOver())s.winner=c.isCheckmate()?p:3}
else if(id==='golf'){if(!Number.isFinite(m.angle)||!Number.isFinite(m.power)||m.power<5||m.power>250||s.done[p-1])return false;let [x,y]=s.balls[p-1],vx=Math.cos(m.angle)*m.power/12,vy=Math.sin(m.angle)*m.power/12;for(let k=0;k<100;k++){x+=vx;y+=vy;if(x<12||x>588){vx=-vx*.75;x=Math.max(12,Math.min(588,x))}if(y<12||y>288){vy=-vy*.75;y=Math.max(12,Math.min(288,y))}if(Math.hypot(x-s.hole[0],y-s.hole[1])<14&&Math.hypot(vx,vy)<11){x=s.hole[0];y=s.hole[1];s.done[p-1]=true;s.holed[p-1]=true;break}vx*=.96;vy*=.96;if(Math.hypot(vx,vy)<.15)break}s.balls[p-1]=[x,y];s.strokes[p-1]++;if(s.strokes[p-1]>=15)s.done[p-1]=true;if(s.done.every(Boolean)){s.winner=s.holed[0]!==s.holed[1]?(s.holed[0]?1:2):s.strokes[0]===s.strokes[1]?3:s.strokes[0]<s.strokes[1]?1:2}else s.turn=s.done[other(p)-1]?p:other(p)}
else return false}
s.rev++;return true}
function tick(s,now=Date.now()){
if(!s||s.winner)return false;
if(s.id==='reaction'&&s.phase==='wait'&&Number.isFinite(now)&&now>=s.goAt){s.phase='go';s.started=s.goAt;s.rev++;return true}
if(s.id==='pong'&&s.running){let [x,y,vx,vy]=s.ball;const oldX=x;x+=vx;y+=vy;if(y<8||y>292){vy=-vy;y=Math.max(8,Math.min(292,y))}for(let p=0;p<2;p++){let edge=p===0?24:576;if((p===0?vx<0&&oldX>=edge&&x<=edge:vx>0&&oldX<=edge&&x>=edge)&&Math.abs(y-s.y[p])<=38){vx=-vx*1.04;vx=Math.sign(vx)*Math.min(12,Math.abs(vx));vy=(y-s.y[p])/9;x=edge}}if(x<0||x>600){let p=x<0?2:1;s.score[p-1]++;if(s.score[p-1]>=5){s.winner=p;s.running=false}x=300;y=150;vx=p===1?4:-4;vy=2}s.ball=[x,y,vx,vy];s.rev++;return true}
if(s.id==='snake'&&s.running){s.dir=s.next.map(d=>d.slice());let heads=s.snakes.map((a,p)=>[a[0][0]+s.dir[p][0],a[0][1]+s.dir[p][1]]);const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];let eats=heads.map(h=>eq(h,s.food)),dead=heads.map((h,p)=>h[0]<0||h[0]>=20||h[1]<0||h[1]>=16||eq(heads[0],heads[1])||s.snakes.some((a,q)=>a.slice(0,eats[q]?a.length:-1).some(b=>eq(h,b))));if(dead.some(Boolean)){s.winner=dead.every(Boolean)?3:dead[0]?2:1;s.running=false}else{for(let p=0;p<2;p++){s.snakes[p].unshift(heads[p]);if(!eats[p])s.snakes[p].pop();else s.score[p]++}if(eats.some(Boolean)){let choices=range(320).map(i=>[i%20,Math.floor(i/20)]).filter(h=>!s.snakes.some(a=>a.some(b=>eq(h,b))));if(!choices.length){s.winner=3;s.running=false}else s.food=choices[Math.floor(Math.random()*choices.length)]}}s.rev++;return true}
return false}
function view(s,p){let t=JSON.parse(JSON.stringify(s));if(s.id==='battleship'&&!s.winner){t.fleets[other(p)-1]=null;t.placements[other(p)-1]=null;}if(s.id==='draw'&&p!==s.drawer&&!s.winner)t.word=null;if(s.id==='reaction'&&s.phase==='wait')t.goAt=0;if(s.id==='uno'){t.counts=s.hands.map(h=>h.length);t.deckCount=s.deck.length;t.deck=null;t.hands=t.hands.map((h,i)=>i===p-1?h:null);t.discard=[s.discard[s.discard.length-1]];if(s.turn!==p)t.drawn=null;}return t}
// Networked views are host-owned, but malformed snapshots must never reach the renderer.
function validView(s){
 if(!s||typeof s!=='object'||Array.isArray(s)||!Object.hasOwn(names,s.id)||typeof s.round!=='string'||!s.round.length||s.round.length>100||!Number.isSafeInteger(s.rev)||s.rev<0)return false;
 const limit=s.id==='uno'?s.players:2;
 if(s.starter!==undefined&&(!Number.isInteger(s.starter)||s.starter<1||s.starter>limit))return false;
 if(!Number.isInteger(limit)||limit<2||limit>6||!Number.isInteger(s.turn)||s.turn<1||s.turn>limit||!Number.isInteger(s.winner)||s.winner< -1||s.winner>Math.max(3,limit)||!Array.isArray(s.score)||s.score.length!==limit||s.score.some(n=>!Number.isFinite(n)||n<0))return false;
 const array=(v,n,check=()=>true)=>Array.isArray(v)&&v.length===n&&v.every(check),digit=v=>Number.isInteger(v)&&v>=0&&v<=2,finite=v=>Number.isFinite(v),pair=v=>array(v,2,finite);
 switch(s.id){
  case 'classic':case 'ultimate':{const n=s.id==='classic'?1:9;return array(s.boards,n,b=>array(b,9,digit))&&(s.id!=='classic'||!classicCore||classicCore.rules.isValidState(s.boards[0]))&&(s.id!=='ultimate'||!ultimateCore||ultimateCore.rules.isValidState({boards:s.boards,claims:s.claims,target:s.target}))&&array(s.claims,n,v=>Number.isInteger(v)&&v>=0&&v<=3)&&Number.isInteger(s.target)&&s.target>=-1&&s.target<n}
  case 'connect':return array(s.a,42,digit)&&(!connectFourCore||connectFourCore.isBoard(s.a));
  case 'gomoku':return array(s.a,225,digit)&&(!gomokuCore||gomokuCore.rules.isValidState(s.a));
  case 'reversi':return array(s.a,64,digit)&&(!reversiCore||reversiCore.rules.isValidState(s.a));
  case 'checkers':return array(s.a,64,v=>Number.isInteger(v)&&Math.abs(v)<=2)&&Number.isInteger(s.chain)&&s.chain>=-1&&s.chain<64&&(!checkersCore||checkersCore.rules.isValidState({board:s.a,turn:s.turn,chain:s.chain,quiet:s.quiet,positions:s.positions,winner:s.winner}));
  case 'chess':return Array.isArray(s.history)&&s.history.length<=2000&&s.history.every(v=>typeof v==='string'&&v.length<=16);
  case 'dots':return array(s.h,20,digit)&&array(s.v,20,digit)&&array(s.box,16,digit)&&(!dotsCore||dotsCore.rules.isValidState({horizontal:s.h,vertical:s.v,boxes:s.box,score:s.score,turn:s.turn,winner:s.winner}));
  case 'battleship':return ['placement','battle','done'].includes(s.phase)&&array(s.ready,2,v=>typeof v==='boolean')&&array(s.fleets,2,v=>v===null||array(v,100,n=>Number.isInteger(n)&&n>=0&&n<=5))&&array(s.placements,2,v=>v===null||Array.isArray(v)&&v.length===5&&!!fleetGrid(v))&&array(s.shots,2,v=>array(v,100,digit))&&array(s.sunk,2,v=>Array.isArray(v)&&v.length<=5);
  case 'pong':return pair(s.y)&&array(s.ball,4,finite)&&typeof s.running==='boolean';
  case 'snake':return array(s.snakes,2,v=>Array.isArray(v)&&v.length<=320&&v.every(pair))&&array(s.dir,2,pair)&&array(s.next,2,pair)&&pair(s.food)&&typeof s.running==='boolean';
  case 'draw':return (s.word===null||typeof s.word==='string'&&s.word.length<=32)&&Array.isArray(s.strokes)&&s.strokes.length<=3500&&s.strokes.every(v=>array(v,4,finite))&&Number.isInteger(s.drawer)&&[1,2].includes(s.drawer);
  case 'golf':return array(s.balls,2,pair)&&pair(s.hole)&&pair(s.strokes)&&array(s.done,2,v=>typeof v==='boolean');
  case 'reaction':return ['idle','wait','go','done'].includes(s.phase)&&finite(s.goAt)&&finite(s.started);
  case 'uno':return s.deck===null&&array(s.hands,limit,v=>v===null||Array.isArray(v)&&v.length<=108&&v.every(id=>!!unoCard(id)))&&array(s.counts,limit,v=>Number.isInteger(v)&&v>=0&&v<=108)&&array(s.discard,1,id=>!!unoCard(id))&&unoColors.includes(s.color)&&Number.isInteger(s.deckCount)&&s.deckCount>=0&&s.deckCount<=108;
 }
 return false
}
// Actor-specific network validation, in addition to the generic renderer shape.
function validPlayerView(s,p,count=2){
 if(!validView(s)||!Number.isInteger(p)||p<1||p>count||!Number.isInteger(count)||count<2||count>6)return false;
 if(s.id!=='uno'&&count!==2)return false;
 if(s.id==='uno'){
  if(s.players!==count||s.hands.some((hand,i)=>i===p-1?!Array.isArray(hand):hand!==null))return false;
  const hand=s.hands[p-1];
  if(s.counts[p-1]!==hand.length||new Set(hand).size!==hand.length||hand.includes(s.discard[0])||s.counts.reduce((a,b)=>a+b,0)+s.deckCount+1>108)return false;
  if(s.drawn!==null&&(s.turn!==p||!hand.includes(s.drawn)))return false;
  if(![-1,1].includes(s.direction)||typeof s.drawGame!=='boolean'||!Number.isFinite(s.points)||s.points<0)return false;
 }
 if(s.id==='battleship'&&!s.winner&&(s.fleets[p-1]===null||s.placements[p-1]===null||s.fleets[2-p]!==null||s.placements[2-p]!==null))return false;
 if(s.id==='draw'&&!s.winner&&p!==s.drawer&&s.word!==null)return false;
 if(s.id==='reaction'&&s.phase==='wait'&&s.goAt!==0)return false;
 return true
}
return {names,fresh,apply,tick,view,validView,validPlayerView,ticWin,flips,checkMoves,chessGame,shipCells,fleetGrid,randomFleet,FLEET_SIZE,SHIP_COUNT:shipSpecs.length,unoColors,unoCard,unoCanPlay,unoMoves}
})();
if(typeof module!=='undefined')module.exports=Arcade;
