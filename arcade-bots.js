const Bots = (function createBots(A){
const clone=s=>JSON.parse(JSON.stringify(s)), pick=a=>a[Math.floor(Math.random()*a.length)], other=p=>3-p;
const directions=[[1,0],[0,1],[1,1],[1,-1]];
function moves(s){let a=[];if(!s||s.winner)return a;let p=s.turn;switch(s.id){
case 'uno':return A.unoMoves(s,p);
case 'classic':case 'ultimate':s.boards.forEach((b,j)=>{if(!s.claims[j]&&(s.target<0||s.target===j))b.forEach((v,i)=>{if(!v)a.push({b:j,i})})});break;
case 'connect':for(let i=0;i<7;i++)if(!s.a[i])a.push({i});break;
case 'gomoku':s.a.forEach((v,i)=>{if(!v)a.push({i})});break;
case 'reversi':s.a.forEach((v,i)=>{if(A.flips(s.a,i,p).length)a.push({i})});break;
case 'checkers':a=A.checkMoves(s.a,p,s.chain).map(([i,j])=>({i,j}));break;
case 'dots':for(const axis of ['h','v'])s[axis].forEach((v,i)=>{if(!v)a.push({axis,i})});break;
case 'battleship':if(s.phase!=='battle')break;s.shots[p-1].forEach((v,i)=>{if(!v)a.push({i})});break;
case 'chess':{const c=A.chessGame(s);if(c){const n=q=>'abcdefgh'.indexOf(q[0])+(8-Number(q[1]))*8;a=c.moves({verbose:true}).map(m=>({i:n(m.from),j:n(m.to),promotion:m.promotion||'q'}))}break}
}return a}
function lines(a,w,h,n,p){let out=0;const q=other(p);for(let r=0;r<h;r++)for(let c=0;c<w;c++)for(const [dy,dx] of directions){let rr=r+dy*(n-1),cc=c+dx*(n-1);if(rr<0||rr>=h||cc<0||cc>=w)continue;let x=0,y=0,blocked=false;for(let k=0;k<n;k++){let v=a[(r+k*dy)*w+c+k*dx];if(v===p)x++;else if(v===q)y++;else if(v)blocked=true}if(!blocked){if(!y)out+=Math.pow(4,x)-1;if(!x)out-=Math.pow(4,y)-1}}return out}
function score(s,p){if(s.winner)return s.winner===p?100000:s.winner===3?0:-100000;const q=other(p);switch(s.id){
case 'classic':return lines(s.boards[0],3,3,3,p);
case 'ultimate':return lines(s.claims,3,3,3,p)*20+s.boards.reduce((v,b,i)=>v+(s.claims[i]===p?120:s.claims[i]===q?-120:s.claims[i]?0:lines(b,3,3,3,p)),0);
case 'connect':return lines(s.a,7,6,4,p)+s.a.reduce((v,x,i)=>v+(i%7===3?(x===p?4:x===q?-4:0):0),0);
case 'gomoku':return lines(s.a,15,15,5,p);
case 'reversi':return s.a.reduce((v,x,i)=>v+(x===p?1:x===q?-1:0)*([0,7,56,63].includes(i)?25:1),0)+4*(s.a.filter((v,i)=>A.flips(s.a,i,p).length).length-s.a.filter((v,i)=>A.flips(s.a,i,q).length).length);
case 'checkers':return s.a.reduce((v,x,i)=>v+(Math.abs(x)===p?1:Math.abs(x)===q?-1:0)*(x<0?175:100),0);
case 'dots':{let v=40*(s.score[p-1]-s.score[q-1]);for(let r=0;r<4;r++)for(let c=0;c<4;c++)if(!s.box[r*4+c]){let n=[s.h[r*4+c],s.h[(r+1)*4+c],s.v[r*5+c],s.v[r*5+c+1]].filter(Boolean).length;if(n===3)v+=s.turn===p?12:-12;}return v}
case 'chess':{const c=A.chessGame(s),values={p:100,n:320,b:330,r:500,q:900,k:0};if(!c)return 0;return c.board().flat().reduce((v,x,i)=>v+(x?((x.color==='w'?(s.starter||1):3-(s.starter||1))===p?1:-1)*(values[x.type]+(x.type!=='k'?7-Math.abs(3.5-i%8)-Math.abs(3.5-Math.floor(i/8)):0)):0),0)}
}return 0}
function child(s,m){let t=clone(s);return A.apply(t,t.turn,m)?t:null}
function search(s,p,depth,alpha,beta){if(!depth||s.winner)return score(s,p);let all=moves(s);if(!all.length)return score(s,p);let maximize=s.turn===p,best=maximize?-Infinity:Infinity;for(const m of all){let t=child(s,m);if(!t)continue;let v=search(t,p,depth-1,alpha,beta);if(maximize){best=Math.max(best,v);alpha=Math.max(alpha,best)}else{best=Math.min(best,v);beta=Math.min(beta,best)}if(beta<=alpha)break}return Number.isFinite(best)?best:score(s,p)}
function classicHard(s){
 const board=s.boards[0].slice(),memo=new Map(),player=s.turn;
 function evaluate(turn){
  const winner=A.ticWin(board);
  if(winner)return winner===3?0:winner===player?1:-1;
  const key=board.join('')+turn;
  if(memo.has(key))return memo.get(key);
  const maximize=turn===player;
  let best=maximize?-1:1;
  for(let i=0;i<board.length;i++){
   if(board[i])continue;
   board[i]=turn;
   const value=evaluate(other(turn));
   board[i]=0;
   best=maximize?Math.max(best,value):Math.min(best,value);
   if(best===(maximize?1:-1))break;
  }
  memo.set(key,best);
  return best
 }
 let best=-Infinity,choice=null;
 for(const move of moves(s)){
  board[move.i]=player;
  const value=100000*evaluate(other(player))+lines(board,3,3,3,player);
  board[move.i]=0;
  if(value>best){best=value;choice=move}
 }
 return choice
}

// Iterative, bounded minimax for public-board strategy games. Root choices
// are always legal; a completed shallower search is retained on budget exit.
const connectSegments=[];
for(let y=0;y<6;y++)for(let x=0;x<7;x++)for(const [dy,dx] of directions){const yy=y+3*dy,xx=x+3*dx;if(yy>=0&&yy<6&&xx>=0&&xx<7)connectSegments.push(Array.from({length:4},(_,k)=>(y+k*dy)*7+x+k*dx))}
function connectTurn(s,level){
 const board=s.a.slice(),me=s.turn,order=[3,2,4,1,5,0,6],height=Array.from({length:7},(_,x)=>{let i=35+x;while(i>=0&&board[i])i-=7;return i});
 const legal=()=>order.filter(c=>height[c]>=0);
 const put=(c,p)=>{const i=height[c];board[i]=p;height[c]-=7;return i};
 const undo=c=>{height[c]+=7;board[height[c]]=0};
 function win(i,p){const row=Math.floor(i/7),col=i%7;for(const [dy,dx] of directions){let n=1;for(const d of [-1,1])for(let k=1;k<4;k++){const y=row+dy*k*d,x=col+dx*k*d;if(y<0||y>=6||x<0||x>=7||board[y*7+x]!==p)break;n++}if(n>=4)return true}return false}
 function evalBoard(p){let value=0,q=other(p);for(const seg of connectSegments){let a=0,b=0;for(const i of seg){a+=board[i]===p;b+=board[i]===q}if(!b)value+=[0,1,9,65,100000][a];else if(!a)value-=[0,1,9,75,100000][b]}for(let y=0;y<6;y++){const v=board[y*7+3];value+=v===p?4:v===q?-4:0}return value}
 const available=legal();if(!available.length)return null;
 const immediate=(p)=>available.filter(c=>{const i=put(c,p),ok=win(i,p);undo(c);return ok});
 const wins=immediate(me);if(wins.length)return {i:wins[0]};
 const threats=immediate(other(me));if(threats.length===1)return {i:threats[0]};
 if(level==='easy'&&Math.random()<.75)return {i:pick(available)};
 const maxDepth=level==='expert'?8:level==='hard'?6:level==='medium'?4:2,limit=level==='expert'?60000:level==='hard'?24000:7000;
 let nodes=0,aborted=false;
 function solve(p,depth,alpha,beta,ply){
  if(++nodes>limit){aborted=true;return 0}
  if(!depth)return evalBoard(p);
  const cols=legal();if(!cols.length)return 0;let best=-Infinity;
  for(const c of cols){const i=put(c,p);let v=win(i,p)?100000-ply:-solve(other(p),depth-1,-beta,-alpha,ply+1);undo(c);if(aborted)return 0;if(v>best)best=v;if(v>alpha)alpha=v;if(alpha>=beta)break}
  return best
 }
 let chosen=available[0];for(let d=1;d<=maxDepth;d++){let best=-Infinity,next=chosen;for(const c of [chosen,...available.filter(v=>v!==chosen)]){const i=put(c,me),v=-solve(other(me),d-1,-Infinity,-best,1);undo(c);if(aborted)break;if(v>best){best=v;next=c}}if(aborted)break;chosen=next;if(best>99000)break}
 return {i:chosen}
}
function ultimateThreat(s,p){
 if(s.winner)return s.winner===p;
 for(let b=0;b<s.boards.length;b++){
  if(s.claims[b]||s.target>=0&&s.target!==b)continue;
  const claims=s.claims.slice();claims[b]=p;if(A.ticWin(claims)!==p)continue;
  const board=s.boards[b].slice();for(let i=0;i<9;i++)if(!board[i]){board[i]=p;const win=A.ticWin(board)===p;board[i]=0;if(win)return true}
 }return false
}
function boundedStrategy(s,level){
 const me=s.turn,all=moves(s);if(!all.length)return null;
 const ranked=all.map(m=>({m,t:child(s,m)})).filter(v=>v.t).map(v=>({...v,v:score(v.t,me)}));
 if(!ranked.length)return null;const win=ranked.find(v=>v.t.winner===me);if(win)return win.m;
 let candidates=ranked;
 if(s.id==='ultimate'){
  const safe=ranked.filter(x=>x.t.winner||x.t.turn===me||!ultimateThreat(x.t,other(me)));
  if(safe.length)candidates=safe;
 }
 candidates.sort((a,b)=>b.v-a.v);
 if(level==='easy')return pick(candidates.slice(0,Math.min(8,candidates.length))).m;
 const depth=s.id==='checkers'?(level==='expert'?5:level==='hard'?4:2):(level==='expert'?4:level==='hard'?3:2);
 let nodes=0,aborted=false;const budget=level==='expert'?10000:level==='hard'?4200:1800;
 function search(t,d,alpha,beta){
  if(++nodes>budget){aborted=true;return 0}
  if(!d||t.winner)return score(t,me);
  const maximizing=t.turn===me,children=moves(t).map(m=>child(t,m)).filter(Boolean).map(t=>({t,v:score(t,me)})).sort((a,b)=>maximizing?b.v-a.v:a.v-b.v);
  if(!children.length)return score(t,me);let best=maximizing?-Infinity:Infinity;
  const width=s.id==='ultimate'?12:children.length;
  for(const {t:c} of children.slice(0,width)){const v=search(c,d-1,alpha,beta);if(aborted)return 0;if(maximizing){best=Math.max(best,v);alpha=Math.max(alpha,best)}else{best=Math.min(best,v);beta=Math.min(beta,best)}if(beta<=alpha)break}
  return best
 }
 let chosen=candidates[0].m;
 for(let d=1;d<=depth;d++){let best=-Infinity,next=chosen;for(const x of candidates){const v=search(x.t,d-1,best,Infinity);if(aborted)break;if(v>best){best=v;next=x.m}}if(aborted)break;chosen=next}
 return chosen
}
function chessTurn(s,level){
 const c=A.chessGame(s);if(!c)return null;const legal=c.moves({verbose:true});if(!legal.length)return null;
 const idx=q=>'abcdefgh'.indexOf(q[0])+(8-Number(q[1]))*8,toAction=m=>({i:idx(m.from),j:idx(m.to),promotion:m.promotion||'q'});
 const mate=legal.find(m=>m.san.endsWith('#'));if(mate)return toAction(mate);
 if(level==='easy'&&Math.random()<.65)return toAction(pick(legal));
 const values={p:100,n:320,b:330,r:500,q:900,k:0},me=c.turn();
 function evaluate(){if(c.isCheckmate())return c.turn()===me?-100000:100000;if(c.isDraw())return 0;return c.board().flat().reduce((v,x,i)=>{if(!x)return v;const y=Math.floor(i/8),file=i%8,advance=x.color==='w'?6-y:y-1;let bonus=x.type==='p'?advance*9:x.type==='n'||x.type==='b'?14-3*Math.abs(3.5-file)-3*Math.abs(3.5-y):0;return v+(x.color===me?1:-1)*(values[x.type]+bonus)},0)}
 const priority=m=>(m.san.endsWith('#')?100000:0)+(m.captured?10*values[m.captured]-values[m.piece]:0)+(m.promotion?values[m.promotion]:0)+(m.san.includes('+')?30:0);
 const order=a=>a.sort((x,y)=>priority(y)-priority(x)),roots=order(legal);
 let nodes=0,aborted=false,limit=level==='expert'?1800:level==='hard'?700:180;
 function walk(d,alpha,beta){
  if(++nodes>limit){aborted=true;return 0}
  if(!d)return evaluate();const ms=order(c.moves({verbose:true}));if(!ms.length)return evaluate();
  const max=c.turn()===me;let best=max?-Infinity:Infinity;
  for(const m of ms){c.move(m);const v=walk(d-1,alpha,beta);c.undo();if(aborted)return 0;if(max){best=Math.max(best,v);alpha=Math.max(alpha,best)}else{best=Math.min(best,v);beta=Math.min(beta,best)}if(alpha>=beta)break}
  return best
 }
 let chosen=roots[0];for(let depth=1;depth<=(level==='expert'?3:level==='hard'?2:1);depth++){
  let best=-Infinity,next=chosen;for(const m of [chosen,...roots.filter(x=>x!==chosen)]){c.move(m);const v=walk(depth-1,best,Infinity);c.undo();if(aborted)break;if(v>best){best=v;next=m}}
  if(aborted)break;chosen=next;if(best>99000)break
 }
 return toAction(chosen)
}
function turn(s,level='medium'){let p=s.turn;if(s.id==='classic'&&['hard','expert'].includes(level))return classicHard(s);if(s.id==='chess')return chessTurn(s,level);if(s.id==='connect')return connectTurn(s,level);if(s.id==='checkers'||s.id==='ultimate')return boundedStrategy(s,level);if(level==='expert')level='hard';
if(s.id==='uno'){const all=A.unoMoves(s,p),plays=all.filter(m=>m.type==='play');if(!plays.length)return all[0]||null;if(level==='easy')return pick(plays);const hand=s.hands[p-1],counts=s.counts||s.hands.map(h=>h?.length??7),next=((p-1+(s.direction===-1?-1:1))+s.players)%s.players,threat=counts[next]<=2;
 const weight=m=>{const c=A.unoCard(m.card),color=m.color||c.color,following=hand.filter(id=>id!==m.card&&A.unoCard(id).color===color).length;let value=(c.value==='draw2'?8:c.value==='skip'||c.value==='reverse'?7:c.value==='draw4'?5:c.value==='wild'?1:3)+following*.7;
 if(level==='hard'){if(hand.length===1)return 10000;value+=following*2.1;if(threat&&['draw2','draw4','skip'].includes(c.value))value+=12;if(c.value==='reverse'&&threat&&s.players===2)value+=12;if(['wild','draw4'].includes(c.value)&&hand.length>3&&!threat)value-=5}
 return value};return plays.reduce((best,m)=>weight(m)>weight(best)?m:best)}
if(s.id==='golf'){let [x,y]=s.balls[p-1],angle=Math.atan2(s.hole[1]-y,s.hole[0]-x),best=null,bestV=Infinity;for(let power=5;power<=250;power+=5){let m={angle,power},t=child(s,m);if(!t)continue;let v=t.holed[p-1]?-1000:Math.hypot(t.balls[p-1][0]-s.hole[0],t.balls[p-1][1]-s.hole[1]);if(v<bestV){bestV=v;best=m}}if(!best)return null;let err=level==='easy'?.18:level==='medium'?.045:.006;return {angle:best.angle+(Math.random()-.5)*err,power:Math.max(5,Math.min(250,best.power+(Math.random()-.5)*err*100))}}
let all=moves(s);if(!all.length)return null;if(level==='easy'&&Math.random()<.7)return pick(all);
if(s.id==='battleship'){
const shots=s.shots[p-1],size=A.FLEET_SIZE,sunk=new Set(s.sunk[p-1].flatMap(A.shipCells)),remaining=[5,4,3,3,2];for(const ship of s.sunk[p-1]){const i=remaining.indexOf(ship.len);if(i>=0)remaining.splice(i,1)}
const known=shots.map((v,i)=>v===2&&!sunk.has(i)?i:-1).filter(i=>i>=0);
let heat=Array(size*size).fill(0);for(const len of remaining)for(let row=0;row<size;row++)for(let col=0;col<size;col++)for(const dir of ['h','v']){const cells=A.shipCells({row,col,dir,len});if(!cells||cells.some(i=>shots[i]===1||sunk.has(i)))continue;const hits=cells.filter(i=>known.includes(i)).length;const weight=known.length?(hits?Math.pow(6,hits):0):1;for(const i of cells)if(!shots[i])heat[i]+=weight}
let best=-Infinity,choice=all[0];for(const m of all){const parity=!known.length&&level==='hard'&&((Math.floor(m.i/size)+m.i%size)%2===0)?1.5:0;const v=heat[m.i]+parity+Math.random()*(level==='hard'?.05:1);if(v>best){best=v;choice=m}}return choice}

if(s.id==='gomoku'&&s.a.every(v=>!v))return {i:112};
if(s.id==='gomoku')all=all.filter(({i})=>s.a.some((v,j)=>v&&Math.abs(i%15-j%15)<=2&&Math.abs(Math.floor(i/15)-Math.floor(j/15))<=2));
const depth=s.id==='classic'?2:s.id==='reversi'&&level==='hard'?1:0;
let ranked=all.map(m=>({m,t:child(s,m)})).filter(x=>x.t).map(x=>({...x,v:score(x.t,p)})).sort((a,b)=>b.v-a.v);if(!ranked.length)return null;if(ranked[0].v>=100000)return ranked[0].m;
if(s.id==='gomoku'){let threats=ranked.slice(0,level==='hard'?10:5);for(const x of threats){if(x.t.turn!==p&&!x.t.winner){let replies=moves(x.t);let loses=replies.some(m=>{const t=child(x.t,m);return t&&t.winner===other(p)});if(loses)x.v-=200000}}return threats.sort((a,b)=>b.v-a.v)[0].m}
let best=ranked[0].m,bestV=-Infinity;for(const x of ranked){let v=depth?search(x.t,p,depth,-Infinity,Infinity):x.v;if(v>bestV){bestV=v;best=x.m}}return best}
function snake(s,level) {
 const player=1,width=20,height=16,areaLimit=55;
 const [headX,headY]=s.snakes[player][0];
 const [dirX,dirY]=s.dir[player];
 const directions=[[0,-1],[1,0],[0,1],[-1,0]];
 const occupied=new Set(s.snakes.flat().map(([x,y])=>y*width+x));
 const open=(x,y)=>x>=0&&x<width&&y>=0&&y<height&&!occupied.has(y*width+x);
 let best=-Infinity,choice=null;
 for(const [direction,[dx,dy]] of directions.entries()){
  if(dx===-dirX&&dy===-dirY)continue;
  const x=headX+dx,y=headY+dy;
  if(!open(x,y))continue;
  const start=y*width+x,seen=new Set([start]),queue=[start];
  // A larger open region gives the same score once it reaches this cap.
  for(let i=0;i<queue.length&&queue.length<areaLimit;i++){
   const cell=queue[i], column=cell%width,row=Math.floor(cell/width);
   for(const [stepX,stepY] of directions){
    const nextX=column+stepX,nextY=row+stepY,next=nextY*width+nextX;
    if(queue.length>=areaLimit)break;
    if(open(nextX,nextY)&&!seen.has(next)){seen.add(next);queue.push(next);}
   }
  }
  const value=queue.length*.2-Math.abs(x-s.food[0])-Math.abs(y-s.food[1])+
   Math.random()*(level==='easy'?8:level==='medium'?2:.3);
  if(value>best){best=value;choice=direction;}
 }
 return choice===null?null:{type:'dir',i:choice};
}
function predictPong(s){let [x,y,vx,vy]=s.ball;if(![x,y,vx,vy].every(Number.isFinite)||vx<=0)return 150;for(let i=0;i<200&&x<576;i++){x+=vx;y+=vy;if(y<8||y>292){y=Math.max(8,Math.min(292,y));vy=-vy}}return y}
function pong(s,level,now){let target=150;if(s.ball[2]>0){const impact=predictPong(s);target=level==='hard'?impact:level==='medium'?(impact+s.ball[1])/2+Math.sin(now/480)*18:s.ball[1]+Math.sin(now/480)*48}let delta=target-s.y[1],speed=level==='easy'?2.8:level==='medium'?4.8:6.8;return {type:'paddle',y:Math.max(28,Math.min(272,s.y[1]+Math.max(-speed,Math.min(speed,delta))))}}
const pictures={
apple:[[[.5,.32],[.36,.24],[.24,.38],[.27,.66],[.42,.8],[.5,.73],[.58,.8],[.73,.66],[.76,.38],[.64,.24],[.5,.32]],[[.5,.32],[.52,.12],[.65,.09]]],
rocket:[[[.5,.08],[.35,.35],[.35,.7],[.65,.7],[.65,.35],[.5,.08]],[[.35,.52],[.23,.76],[.35,.7]],[[.65,.52],[.77,.76],[.65,.7]],[[.43,.72],[.5,.94],[.57,.72]],[[.45,.35],[.55,.35],[.55,.46],[.45,.46],[.45,.35]]],
tree:[[[.45,.88],[.45,.55],[.25,.48],[.22,.3],[.35,.14],[.55,.1],[.75,.28],[.78,.48],[.55,.55],[.55,.88],[.45,.88]]],
cat:[[[.27,.34],[.24,.12],[.43,.27],[.57,.27],[.76,.12],[.73,.34],[.78,.58],[.66,.78],[.34,.78],[.22,.58],[.27,.34]],[[.38,.46],[.42,.46]],[[.58,.46],[.62,.46]],[[.47,.57],[.53,.57],[.5,.62],[.47,.57]],[[.15,.53],[.38,.57]],[[.62,.57],[.85,.53]],[[.16,.69],[.38,.62]],[[.62,.62],[.84,.69]]],
house:[[[.22,.42],[.5,.1],[.78,.42],[.7,.42],[.7,.86],[.3,.86],[.3,.42],[.22,.42]],[[.45,.86],[.45,.58],[.57,.58],[.57,.86]],[[.34,.48],[.42,.48],[.42,.59],[.34,.59],[.34,.48]]],
boat:[[[.15,.62],[.85,.62],[.7,.82],[.3,.82],[.15,.62]],[[.5,.62],[.5,.12],[.76,.55],[.5,.55]],[[.46,.2],[.24,.55],[.46,.55]]],
moon:[[[.68,.13],[.48,.17],[.31,.34],[.28,.55],[.39,.76],[.6,.86],[.78,.72],[.57,.73],[.44,.61],[.42,.42],[.52,.23],[.68,.13]]],
guitar:[[[.46,.55],[.36,.45],[.23,.5],[.18,.7],[.3,.87],[.47,.85],[.55,.71],[.52,.62],[.76,.19],[.69,.12],[.46,.55]],[[.34,.67],[.41,.6],[.46,.67],[.41,.74],[.34,.67]],[[.37,.67],[.72,.16]]],
flower:[[[.5,.55],[.5,.92]],[[.5,.73],[.28,.62],[.34,.79],[.5,.81]],[[.5,.8],[.7,.62],[.67,.79],[.5,.8]],[[.5,.35],[.35,.16],[.25,.32],[.39,.45],[.28,.59],[.45,.65],[.5,.47],[.58,.65],[.75,.54],[.61,.43],[.75,.28],[.6,.14],[.5,.35]]],
pizza:[[[.5,.12],[.16,.78],[.34,.87],[.66,.87],[.84,.78],[.5,.12]],[[.2,.72],[.39,.8],[.61,.8],[.8,.72]],[[.43,.47],[.49,.43],[.55,.47],[.52,.55],[.44,.55],[.43,.47]],[[.32,.66],[.38,.62],[.44,.66],[.38,.73],[.32,.66]],[[.58,.66],[.64,.62],[.7,.66],[.64,.73],[.58,.66]]],
kite:[[[.5,.08],[.75,.4],[.5,.72],[.25,.4],[.5,.08]],[[.25,.4],[.75,.4]],[[.5,.08],[.5,.72],[.57,.79],[.47,.86],[.57,.95]]],
robot:[[[.31,.16],[.69,.16],[.69,.48],[.31,.48],[.31,.16]],[[.5,.16],[.5,.05]],[[.39,.27],[.43,.27]],[[.57,.27],[.61,.27]],[[.4,.39],[.6,.39]],[[.37,.48],[.3,.77],[.7,.77],[.63,.48]],[[.3,.55],[.16,.73]],[[.7,.55],[.84,.73]],[[.4,.77],[.37,.94]],[[.6,.77],[.63,.94]]]
};
function drawing(word){return (pictures[word]||pictures.house).flatMap(path=>path.slice(1).map((p,i)=>[...path[i],...p]))}
// Lightweight template matching of public drawing strokes. Normalization
// permits translation and scaling; this is a heuristic, not a vision model.
function drawingPoints(strokes){
 const raw=[];for(const v of strokes.slice(-3000)){if(!Array.isArray(v)||v.length!==4||!v.every(Number.isFinite))continue;const [x,y,a,b]=v;for(let k=0;k<=4;k++)raw.push([x+(a-x)*k/4,y+(b-y)*k/4])}
 if(!raw.length)return [];
 const xs=raw.map(p=>p[0]),ys=raw.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys),scale=Math.max(.001,Math.max(...xs)-minX,Math.max(...ys)-minY);
 const sample=raw.filter((_,i)=>i%Math.max(1,Math.ceil(raw.length/120))===0);
 return sample.map(([x,y])=>[(x-minX)/scale,(y-minY)/scale])
}
function guessDrawing(strokes,level='medium',attempt=0){
 const names=Object.keys(pictures),pts=drawingPoints(Array.isArray(strokes)?strokes:[]);
 if(!pts.length||level==='easy')return names[Math.max(0,attempt)%names.length];
 const nearest=(a,b)=>a.reduce((sum,p)=>sum+Math.min(...b.map(q=>(q[0]-p[0])**2+(q[1]-p[1])**2)),0)/a.length;
 const ranked=names.map(word=>{const ref=drawingPoints(drawing(word));return {word,value:nearest(pts,ref)+nearest(ref,pts)}}).sort((a,b)=>a.value-b.value);
 return ranked[Math.max(0,attempt)%ranked.length].word
}
return {turn,moves,snake,pong,predictPong,drawing,guessDrawing}
})(Arcade);
