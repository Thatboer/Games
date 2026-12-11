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

return {mahjongOpen,mahjongNew,mahjongPairs,mahjongMatch,dominoSet,dominoNew,dominoMoves,dominoPlay,dominoDraw,dominoBot,mergeLine,canMove,tileNew,tileMove,countSolutions,sudokuNew,sudokuSet,sudokuConflicts,scoreWord,wordNew,wordGuess}
})();
if(typeof module!=='undefined')module.exports=ArcadePuzzles;
if(typeof document!=='undefined')(()=>{
'use strict';
const panel=document.getElementById('puzzleGame');if(!panel)return;
const $p=id=>document.getElementById(id),E=ArcadePuzzles,root=$p('puzzleSurface'),status=$p('puzzleStatus');
const names={tiles:'2048',sudoku:'Sudoku',word:'Word Guess',mahjong:'Mahjong Solitaire',domino:'Draw Dominoes'},rules={mahjong:'Match identical open tiles. A tile must have nothing above it and at least one free horizontal side. Clear all 68 tiles.',domino:'Match a tile to either open end of the chain. Draw if no tile fits; pass if the stock is empty. Empty your hand to win. If both pass, the lower pip total wins.',tiles:'Slide all tiles. Equal numbers merge once per move. Reach 2048, then keep playing if you like.',sudoku:'Fill the grid with 1–9. Every row, column and outlined 3×3 box must contain each number once.',word:'Find the five-letter word in six guesses. Green means correct position; amber means a different position. Any five letters are accepted.'};
let kind=null,state=null,selected=0,matchTile=null,level='medium',draft='',best=0;
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const btn=(label,fn,cls='btn')=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;return b};
const getBest=()=>{try{const n=Number(localStorage.getItem('boer.arcade.puzzle.2048.best'));return Number.isSafeInteger(n)&&n>=0?n:0}catch{return 0}};
function newPuzzle(){selected=0;matchTile=null;draft='';state=kind==='tiles'?E.tileNew():kind==='sudoku'?E.sudokuNew(level):kind==='mahjong'?E.mahjongNew():kind==='domino'?E.dominoNew():E.wordNew();best=getBest();render()}
function open(id){
 if(!Object.hasOwn(names,id))return;
 home();screen='puzzle';$p('home').hidden=true;$p('game').hidden=true;panel.hidden=false;kind=id;
 $p('puzzleName').textContent=names[id];$p('puzzleSelect').value=id;$p('puzzleRules').textContent=rules[id];newPuzzle();window.scrollTo({top:0,behavior:'instant'});$p('puzzleName').focus()
}
function close(){panel.hidden=true;kind=null;state=null;root.replaceChildren()}
function applyTiles(direction){if(kind!=='tiles')return;const next=E.tileMove(state,direction);if(next===state)return;state=next;if(state.score>best){best=state.score;try{localStorage.setItem('boer.arcade.puzzle.2048.best',String(best))}catch{}}render()}
function selectCell(index,focus=false){selected=index;render();if(focus)root.querySelector('[data-index="'+index+'"]')?.focus()}
function sudokuNumber(n){if(kind!=='sudoku')return;state=E.sudokuSet(state,selected,n);render();root.querySelector('[data-index="'+selected+'"]')?.focus()}
function wordSubmit(){
 const next=E.wordGuess(state,draft);
 if(next===state){status.textContent='Enter exactly five letters.';return}
 state=next;draft='';render();root.querySelector('input')?.focus()
}
function render(){
 root.replaceChildren();root.dataset.puzzle=kind;status.textContent='';
 $p('puzzleDifficultyWrap').hidden=kind!=='sudoku';$p('puzzleDifficulty').value=level;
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
