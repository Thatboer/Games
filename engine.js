/* Pure game rules and AI. */
const Game = (function engine(){
 const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 const result=a=>{for(const l of lines)if(['X','O'].includes(a[l[0]])&&l.every(i=>a[i]===a[l[0]]))return a[l[0]];return a.every(Boolean)?'D':''};
 const fresh=mode=>({mode:mode==='ultimate'?'ultimate':'classic',boards:Array.from({length:mode==='ultimate'?9:1},()=>Array(9).fill('')),claims:Array(mode==='ultimate'?9:1).fill(''),turn:'X',target:-1,winner:'',moves:[]});
 function legal(s,b,c){return !s.winner&&Number.isInteger(b)&&Number.isInteger(c)&&b>=0&&b<s.boards.length&&c>=0&&c<9&&!s.claims[b]&&!s.boards[b][c]&&(s.target===-1||s.target===b)}
 function move(s,b,c){if(!legal(s,b,c))return false;s.boards[b][c]=s.turn;s.moves.push([b,c]);s.claims[b]=result(s.boards[b]);s.winner=s.mode==='classic'?s.claims[0]:result(s.claims);s.target=s.mode==='ultimate'&&!s.claims[c]?c:-1;s.turn=s.turn==='X'?'O':'X';return true}
 function replay(mode,moves){if(!['classic','ultimate'].includes(mode)||!Array.isArray(moves)||moves.length>81)return null;const s=fresh(mode);for(const m of moves){if(!Array.isArray(m)||m.length!==2||!move(s,m[0],m[1]))return null}return s}
 function options(s){const a=[];for(let b=0;b<s.boards.length;b++)for(let c=0;c<9;c++)if(legal(s,b,c))a.push([b,c]);return a}
 const copy=s=>replay(s.mode,s.moves);
 function minimax(s,me,depth){if(s.winner)return s.winner==='D'?0:s.winner===me?10-depth:depth-10;const vals=options(s).map(([b,c])=>{const t=copy(s);move(t,b,c);return minimax(t,me,depth+1)});return s.turn===me?Math.max(...vals):Math.min(...vals)}
 function heuristic(s,me){if(s.winner)return s.winner===me?10000:s.winner==='D'?0:-10000;const other=me==='X'?'O':'X';let v=0;const score=a=>{let n=0;for(const l of lines){const x=l.filter(i=>a[i]===me).length,o=l.filter(i=>a[i]===other).length;if(!o)n+=x*x;if(!x)n-=o*o}return n};for(let b=0;b<s.boards.length;b++){if(s.claims[b]===me)v+=120;else if(s.claims[b]===other)v-=120;else v+=score(s.boards[b])+(s.boards[b][4]===me?2:s.boards[b][4]===other?-2:0)}return v+12*score(s.claims)}
 function ai(s,level){const a=options(s),me=s.turn;if(!a.length)return null;if(level==='easy')return a[Math.floor(Math.random()*a.length)];let best=-Infinity,choice=a[0];for(const [b,c] of a){const t=copy(s);move(t,b,c);let v;if(s.mode==='classic'&&level==='hard')v=minimax(t,me,1);else {v=heuristic(t,me);if(level==='hard'&&!t.winner){let worst=Infinity;for(const [d,e] of options(t)){const u=copy(t);move(u,d,e);worst=Math.min(worst,heuristic(u,me))}if(Number.isFinite(worst))v=.2*v+.8*worst}}if(v>best){best=v;choice=[b,c]}}return choice}
 return {fresh,result,legal,move,replay,options,ai};
})();
if(typeof module!=='undefined')module.exports=Game;
