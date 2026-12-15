/* Group variants use a distinct state adapter, leaving existing duel rules intact. */
const PartyGames=(()=>{
const names={groupReaction:'Reaction Rush',groupGolf:'Mini Golf Party',groupDraw:'Draw & Guess Party',groupSnake:'Snake Arena',groupPong:'Pong Doubles',memory:'Memory Match',quiz:'Trivia Sprint',rps:'Rock Paper Scissors'};
const words=['apple','rocket','tree','cat','house','boat','moon','guitar','flower','pizza','kite','robot'];
const questions=[
['Which planet is known as the Red Planet?',['Mars','Venus','Jupiter','Mercury'],0],
['How many sides does a hexagon have?',['Five','Six','Seven','Eight'],1],
['What is the largest ocean?',['Atlantic','Arctic','Indian','Pacific'],3],
['Which number is prime?',['21','27','29','33'],2],
['What does CPU stand for?',['Central processing unit','Computer power utility','Control panel unit','Central pixel unit'],0],
['Which gas do plants absorb for photosynthesis?',['Oxygen','Carbon dioxide','Helium','Hydrogen'],1],
['How many minutes are in two hours?',['60','90','120','180'],2],
['Which continent is the Sahara on?',['Asia','Africa','Europe','Australia'],1],
['Which instrument has keys and strings?',['Flute','Drum','Trumpet','Piano'],3],
['What is the square root of 81?',['7','8','9','10'],2],
['Which metal has the symbol Fe?',['Iron','Gold','Copper','Tin'],0],
['What is the freezing point of water in Celsius?',['0','10','32','100'],0]
];
const range=n=>Array.from({length:n},(_,i)=>i),array=(n,v)=>Array(n).fill(v),copy=x=>JSON.parse(JSON.stringify(x)),valid=(i,n)=>Number.isInteger(i)&&i>=0&&i<n;
const shuffle=(a,r=Math.random)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const limit=id=>id==='groupPong'?4:6;
const min=id=>id==='groupPong'?4:2;
const has=id=>Object.hasOwn(names,id);
function finish(s,values,small=false){const best=small?Math.min(...values):Math.max(...values),w=values.map((v,i)=>v===best?i+1:0).filter(Boolean);s.winner=w.length===1?w[0]:-1;s.drawGame=w.length!==1;s.winners=w;s.phase='done'}
function fresh(id,players,now=Date.now(),rng=Math.random,starter=1){
 if(!has(id)||!Number.isInteger(players)||players<min(id)||players>limit(id))throw RangeError('Invalid group game or seat count');
 const s={id,players,turn:1,rev:0,winner:0,drawGame:false,winners:[],score:array(players,0),phase:'play',last:''};
 if(id==='groupReaction'){s.phase='wait';s.goAt=now+1800+Math.floor(rng()*2400);s.results=array(players,null)}
 if(id==='groupGolf'){s.balls=range(players).map(()=>[55,150]);s.hole=[545,150];s.done=array(players,false);s.holed=array(players,false)}
 if(id==='groupDraw'){s.drawer=1;s.word=words[Math.floor(rng()*words.length)];s.strokes=[];s.guesses=array(players,0);s.turn=2;s.deadline=now+120000}
 if(id==='groupSnake'){const start=[[3,3,1,0],[20,3,-1,0],[3,12,1,0],[20,12,-1,0],[10,3,0,1],[13,12,0,-1]];s.snakes=range(players).map(i=>{const [x,y,dx,dy]=start[i];return [[x,y],[x-dx,y-dy],[x-2*dx,y-2*dy]]});s.dirs=range(players).map(i=>start[i].slice(2));s.next=s.dirs.map(x=>x.slice());s.alive=array(players,true);s.food=[11,7]}
 if(id==='groupPong'){s.y=array(players,150);s.ball=[300,150,5,2];s.teams=[0,0]}
 if(id==='memory'){s.cards=shuffle(range(16).map(i=>Math.floor(i/2)),rng);s.matched=array(16,false);s.open=[];s.revealUntil=0}
 if(id==='quiz'){s.order=shuffle(range(questions.length),rng).slice(0,8);s.q=0;s.answers=array(players,null);s.deadline=now+20000;s.phase='question';s.correct=null}
 if(id==='rps'){s.stage=1;s.picks=array(players,null);s.phase='choose';s.deadline=now+20000;s.revealUntil=0}
 if(valid(starter-1,players)&&starter!==1){
  s.turn=starter;
  if(id==='groupDraw')s.drawer=starter;
  if(id==='groupPong')s.ball[2]=starter%2?5:-5;
 }
 return s
}
function quizResolve(s,now){const q=questions[s.order[s.q]];s.correct=q[2];s.answers.forEach((a,i)=>{if(a===q[2])s.score[i]++});s.phase='reveal';s.deadline=now+2500}
function rpsResolve(s,now){const used=new Set(s.picks.filter(x=>x!==null));if(used.size===2){const [a,b]=[...used],win=(a-b+3)%3===1?a:b;s.picks.forEach((p,i)=>{if(p===win)s.score[i]++})}s.phase='reveal';s.revealUntil=now+2000}
function apply(s,p,m,now=Date.now()){
 if(!s||s.winner||!valid(p-1,s.players)||!m||typeof m!=='object')return false;
 const k=p-1;
 if(s.id==='groupReaction'){if(m.type!=='hit'||s.results[k]!==null)return false;s.results[k]=now<s.goAt?-1:Math.max(0,now-s.goAt);if(s.results.every(v=>v!==null))finishReaction(s)}
 else if(s.id==='groupGolf'){if(p!==s.turn||s.done[k]||!Number.isFinite(m.angle)||!Number.isFinite(m.power)||m.power<5||m.power>250)return false;let [x,y]=s.balls[k],vx=Math.cos(m.angle)*m.power/12,vy=Math.sin(m.angle)*m.power/12;for(let t=0;t<100;t++){x+=vx;y+=vy;if(x<12||x>588){vx*=-.75;x=Math.max(12,Math.min(588,x))}if(y<12||y>288){vy*=-.75;y=Math.max(12,Math.min(288,y))}if(Math.hypot(x-545,y-150)<14&&Math.hypot(vx,vy)<11){x=545;y=150;s.done[k]=s.holed[k]=true;break}vx*=.96;vy*=.96;if(Math.hypot(vx,vy)<.15)break}s.balls[k]=[x,y];s.score[k]++;if(s.score[k]>=15)s.done[k]=true;if(s.done.every(Boolean))finish(s,s.score.map((v,i)=>s.holed[i]?v:100+v),true);else{do{s.turn=s.turn%s.players+1}while(s.done[s.turn-1])}}
 else if(s.id==='groupDraw'){if(p===s.drawer&&m.type==='stroke'&&Array.isArray(m.points)&&m.points.length===4&&m.points.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&s.strokes.length<3000)s.strokes.push(m.points.slice());else if(p===s.drawer&&m.type==='clear')s.strokes=[];else if(p!==s.drawer&&m.type==='guess'&&typeof m.text==='string'&&m.text.trim()&&m.text.length<=32&&s.guesses[k]<8){s.guesses[k]++;if(m.text.trim().toLowerCase()===s.word){s.winner=p;s.winners=[p];s.phase='done';s.score[k]++}else if(s.guesses.filter((_,i)=>i!==s.drawer-1).every(n=>n>=8)){s.winner=s.drawer;s.winners=[s.drawer];s.score[s.drawer-1]++;s.phase='done'}}else return false}
 else if(s.id==='groupSnake'){if(!s.alive[k]||m.type!=='dir'||!valid(m.i,4))return false;const d=[[0,-1],[1,0],[0,1],[-1,0]][m.i],old=s.dirs[k];if(d[0]===-old[0]&&d[1]===-old[1])return false;s.next[k]=d}
 else if(s.id==='groupPong'){if(m.type!=='paddle'||!Number.isFinite(m.y))return false;s.y[k]=Math.max(24,Math.min(276,m.y))}
 else if(s.id==='memory'){if(p!==s.turn||s.open.length===2||!valid(m.i,16)||s.matched[m.i]||s.open.includes(m.i))return false;s.open.push(m.i);if(s.open.length===2){const [a,b]=s.open;if(s.cards[a]===s.cards[b]){s.matched[a]=s.matched[b]=true;s.score[k]++;s.open=[];if(s.matched.every(Boolean))finish(s,s.score)}else s.revealUntil=now+900}}
 else if(s.id==='quiz'){if(s.phase!=='question'||s.answers[k]!==null||!valid(m.i,4)||now>=s.deadline)return false;s.answers[k]=m.i;if(s.answers.every(x=>x!==null))quizResolve(s,now)}
 else if(s.id==='rps'){if(s.phase!=='choose'||s.picks[k]!==null||!valid(m.i,3)||now>=s.deadline)return false;s.picks[k]=m.i;if(s.picks.every(x=>x!==null))rpsResolve(s,now)}
 else return false;
 s.rev++;return true
}
function finishReaction(s){const vals=s.results.map(v=>v===null||v<0?Infinity:v);if(vals.every(v=>v===Infinity)){s.winner=-1;s.drawGame=true;s.winners=[];s.phase='done'}else finish(s,vals,true)}
function tick(s,now=Date.now()){
 if(!s||s.winner)return false;
 if(s.id==='groupReaction'){if(s.phase==='wait'&&now>=s.goAt)s.phase='go';else if(now>=s.goAt+10000)finishReaction(s);else return false}
 else if(s.id==='groupDraw'){if(now<s.deadline)return false;s.winner=s.drawer;s.winners=[s.drawer];s.phase='done';s.score[s.drawer-1]++}
 else if(s.id==='memory'){if(s.open.length!==2||now<s.revealUntil)return false;s.open=[];s.turn=s.turn%s.players+1}
 else if(s.id==='quiz'){if(now<s.deadline)return false;if(s.phase==='question')quizResolve(s,now);else if(s.q===s.order.length-1)finish(s,s.score);else{s.q++;s.answers=array(s.players,null);s.correct=null;s.phase='question';s.deadline=now+20000}}
 else if(s.id==='rps'){if(s.phase==='choose'){if(now<s.deadline)return false;rpsResolve(s,now)}else{if(now<s.revealUntil)return false;if(s.stage===5)finish(s,s.score);else{s.stage++;s.picks=array(s.players,null);s.phase='choose';s.deadline=now+20000}}}
 else if(s.id==='groupSnake'){
  s.dirs=s.next.map(d=>d.slice());const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1],heads=s.snakes.map((a,i)=>s.alive[i]?[a[0][0]+s.dirs[i][0],a[0][1]+s.dirs[i][1]]:null),eats=heads.map(h=>!!h&&eq(h,s.food));
  const dead=heads.map((h,i)=>!!h&&(h[0]<0||h[0]>=24||h[1]<0||h[1]>=16||heads.some((j,k)=>k!==i&&j&&eq(h,j))||s.snakes.some((a,k)=>s.alive[k]&&a.slice(0,eats[k]?a.length:-1).some(b=>eq(h,b)))));
  for(let i=0;i<s.players;i++){if(dead[i]){s.alive[i]=false;s.snakes[i]=[]}else if(s.alive[i]){s.snakes[i].unshift(heads[i]);if(!eats[i])s.snakes[i].pop();else s.score[i]++}}
  if(s.alive.filter(Boolean).length<=1){const w=s.alive.indexOf(true)+1;s.winner=w||-1;s.drawGame=!w;s.winners=w?[w]:[];s.phase='done'}else if(eats.some((x,i)=>x&&s.alive[i])){const free=range(384).map(i=>[i%24,Math.floor(i/24)]).filter(h=>!s.snakes.some(a=>a.some(b=>eq(h,b))));if(!free.length)finish(s,s.score);else s.food=free[Math.floor(Math.random()*free.length)]}
 }
 else if(s.id==='groupPong'){let [x,y,vx,vy]=s.ball;const ox=x;x+=vx;y+=vy;if(y<8||y>292){vy*=-1;y=Math.max(8,Math.min(292,y))}for(const [i,edge] of [[0,24],[1,576],[2,64],[3,536]]){if((i%2===0?vx<0&&ox>=edge&&x<=edge:vx>0&&ox<=edge&&x>=edge)&&Math.abs(y-s.y[i])<=29){vx=-Math.sign(vx)*Math.min(12,Math.abs(vx)*1.025);vy=(y-s.y[i])/8;x=edge;break}}if(x<0||x>600){const team=x<0?1:0;s.teams[team]++;s.score=[s.teams[0],s.teams[1],s.teams[0],s.teams[1]];if(s.teams[team]>=5){s.winner=team+1;s.winners=[team+1,team+3];s.phase='done'}x=300;y=150;vx=team===0?5:-5;vy=2}s.ball=[x,y,vx,vy]}
 else return false;
 s.rev++;return true
}
function view(s,p){const t=copy(s);
 if(s.id==='groupReaction'&&s.phase==='wait')t.goAt=null;
 if(s.id==='groupDraw'&&p!==s.drawer&&!s.winner)t.word=null;
 if(s.id==='memory')t.cards=t.cards.map((v,i)=>s.matched[i]||s.open.includes(i)?v:null);
 if(s.id==='quiz'){const q=questions[s.order[s.q]];delete t.order;t.question=q[0];t.options=q[1];if(s.phase==='question'){t.answers=t.answers.map((v,i)=>i===p-1?v:v===null?null:'answered');t.correct=null}}
 if(s.id==='rps'&&s.phase==='choose')t.picks=t.picks.map((v,i)=>i===p-1?v:v===null?null:'chosen');
 return t
}
function validView(s,p){
 if(!s||!has(s.id)||!Number.isInteger(s.players)||s.players<min(s.id)||s.players>limit(s.id)||!valid(p-1,s.players)||typeof s.round!=='string'||s.round.length<1||s.round.length>100||!Number.isSafeInteger(s.rev)||s.rev<0||!Number.isInteger(s.winner)||s.winner< -1||s.winner>s.players||!valid(s.turn-1,s.players)||!Array.isArray(s.winners)||s.winners.some(v=>!valid(v-1,s.players))||typeof s.drawGame!=='boolean')return false;
 const list=(a,n,f)=>Array.isArray(a)&&a.length===n&&a.every(f),finite=Number.isFinite,integer=Number.isSafeInteger,bool=x=>typeof x==='boolean',pair=x=>list(x,2,finite),count=x=>integer(x)&&x>=0;
 if(!list(s.score,s.players,count))return false;
 switch(s.id){
  case 'groupReaction':return ['wait','go','done'].includes(s.phase)&& (s.phase==='wait'?s.goAt===null:finite(s.goAt))&&list(s.results,s.players,v=>v===null||finite(v));
  case 'groupGolf':return list(s.balls,s.players,pair)&&pair(s.hole)&&list(s.done,s.players,bool)&&list(s.holed,s.players,bool);
  case 'groupDraw':return valid(s.drawer-1,s.players)&&(p!==s.drawer&&!s.winner?s.word===null:typeof s.word==='string'&&s.word.length<=32)&&Array.isArray(s.strokes)&&s.strokes.length<=3000&&s.strokes.every(v=>list(v,4,x=>finite(x)&&x>=0&&x<=1))&&list(s.guesses,s.players,v=>count(v)&&v<=8)&&finite(s.deadline);
  case 'groupSnake':return list(s.snakes,s.players,a=>Array.isArray(a)&&a.length<=384&&a.every(pair))&&list(s.dirs,s.players,pair)&&list(s.next,s.players,pair)&&list(s.alive,s.players,bool)&&pair(s.food);
  case 'groupPong':return list(s.y,s.players,finite)&&list(s.ball,4,finite)&&list(s.teams,2,count);
  case 'memory':return list(s.matched,16,bool)&&Array.isArray(s.open)&&s.open.length<=2&&s.open.every(i=>valid(i,16))&&list(s.cards,16,v=>v===null||valid(v,8))&&s.cards.every((v,i)=>s.matched[i]||s.open.includes(i)?v!==null:v===null);
  case 'quiz':return ['question','reveal','done'].includes(s.phase)&&s.order===undefined&&valid(s.q,8)&&typeof s.question==='string'&&s.question.length<=200&&list(s.options,4,v=>typeof v==='string'&&v.length<=100)&&list(s.answers,s.players,(v)=>v===null||valid(v,4)||v==='answered')&&(s.phase==='question'?s.correct===null&&s.answers.every((v,i)=>i===p-1?v===null||valid(v,4):v===null||v==='answered'):valid(s.correct,4)&&s.answers.every(v=>v===null||valid(v,4)));
  case 'rps':return ['choose','reveal','done'].includes(s.phase)&&valid(s.stage-1,5)&&list(s.picks,s.players,v=>v===null||valid(v,3)||v==='chosen')&&s.picks.every((v,i)=>s.phase==='choose'&&i!==p-1?v===null||v==='chosen':v===null||valid(v,3));
 }
 return false
}
function bot(s,p,now=Date.now(),level='medium',seen=new Map()){
 if(level==='expert')level='hard';const k=p-1;
 if(s.id==='groupReaction'){
  const delay={easy:680,medium:450,hard:260}[level]||450;
  return s.phase==='go'&&s.results[k]===null&&now>s.goAt+delay+k*40?{type:'hit'}:null
 }
 if(s.id==='groupGolf'&&s.turn===p){
  const [x,y]=s.balls[k],aim=Math.atan2(s.hole[1]-y,s.hole[0]-x);
  const stride={easy:35,medium:10,hard:2}[level]||10;
  const offset=level==='easy'?(k%2===0?.035:-.035):0;
  let best=null,nearest=Infinity;
  for(let power=5;power<=250;power+=stride){
   const move={angle:aim+offset,power},trial=copy(s);
   apply(trial,p,move,now);
   const distance=trial.holed[k]?-1:Math.hypot(trial.balls[k][0]-s.hole[0],trial.balls[k][1]-s.hole[1]);
   if(distance<nearest){nearest=distance;best=move}
  }
  return best
 }
 if(s.id==='memory'&&s.turn===p&&s.open.length<2){
  const available=range(16).filter(i=>!s.matched[i]&&!s.open.includes(i));
  const recent=[...seen.entries()].slice(level==='hard'?0:-4);
  const remembers=new Map(level==='easy'?[]:recent);
  const open=s.open[0];
  const known=available.find(i=>remembers.has(i)&&(open!==undefined
   ? remembers.get(i)===s.cards[open]
   : available.some(j=>i!==j&&remembers.get(j)===remembers.get(i))));
  if(known!==undefined)return {i:known};
  const unseen=available.filter(i=>!remembers.has(i));
  const choices=unseen.length?unseen:available;
  return {i:choices[Math.floor(Math.random()*choices.length)]}
 }
 if(s.id==='quiz'&&s.phase==='question'&&s.answers[k]===null){
  // Knowledge is matched to the publicly displayed question, never to the
  // hidden round order, correct field, or another player's answer.
  const knowledge=questions.find(q=>q[0]===s.question&&q[1].every((v,i)=>v===s.options?.[i]));
  const chance=level==='hard'?.9:level==='medium'?.65:0;
  return {i:knowledge&&Math.random()<chance?knowledge[2]:Math.floor(Math.random()*4)}
 }
 if(s.id==='rps'&&s.phase==='choose'&&s.picks[k]===null)return {i:Math.floor(Math.random()*3)};
 if(s.id==='groupPong'){
  const speed={easy:3.5,medium:7,hard:9}[level]||7;
  const [x,y,vx,vy]=s.ball,edge=[24,576,64,536][k];
  let target=y;
  if(level==='hard'&&(edge-x)/vx>0){
   const period=568,projected=((y-8+vy*(edge-x)/vx)%period+period)%period;
   target=8+Math.min(projected,period-projected)
  }
  return {type:'paddle',y:s.y[k]+Math.max(-speed,Math.min(speed,target-s.y[k]))}
 }
 if(s.id==='groupSnake'&&s.alive[k]){
  const [x,y]=s.snakes[k][0],d=s.dirs[k],directions=[[0,-1],[1,0],[0,1],[-1,0]];
  const occupied=new Set(s.snakes.flat().map(([x,y])=>y*24+x));
  const safe=(x,y)=>x>=0&&x<24&&y>=0&&y<16&&!occupied.has(y*24+x);
  const choices=directions.map(([dx,dy],i)=>({i,x:x+dx,y:y+dy,ok:!(dx===-d[0]&&dy===-d[1])})).filter(q=>q.ok&&safe(q.x,q.y));
  if(!choices.length)return null;
  if(level==='easy')return {type:'dir',i:choices[(s.rev+k)%choices.length].i};
  const score=q=>{
   const distance=Math.abs(q.x-s.food[0])+Math.abs(q.y-s.food[1]);
   const exits=directions.filter(([dx,dy])=>safe(q.x+dx,q.y+dy)).length;
   return distance-(level==='hard'?exits*3:0)
  };
  choices.sort((a,b)=>score(a)-score(b));
  return {type:'dir',i:choices[0].i}
 }

 return null
}
return {names,has,limit,min,fresh,apply,tick,view,validView,bot};
})();if(typeof module!=='undefined')module.exports=PartyGames;
