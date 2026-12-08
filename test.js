const assert=require('node:assert/strict');
const G=require('./engine.js');
let s=G.fresh('ultimate');
assert(G.move(s,0,8));assert.equal(s.target,8);assert(!G.move(s,0,1));assert(G.move(s,8,0));assert.equal(s.target,0);assert(!G.move(s,0,8));assert.deepEqual(G.replay('ultimate',s.moves),s);
s=G.fresh('classic');for(const c of [0,3,1,4,2])assert(G.move(s,0,c));assert.equal(s.winner,'X');assert(!G.move(s,0,8));
s=G.fresh('classic');for(const c of [0,1,2,4,3,5,7,6,8])assert(G.move(s,0,c));assert.equal(s.winner,'D');
assert.equal(G.result(['D','D','D','X','O','X','O','X','O']),'D');
s=G.fresh('ultimate');s.claims[4]='X';assert(G.move(s,0,4));assert.equal(s.target,-1);
s=G.fresh('ultimate');s.claims[0]='X';s.claims[1]='X';s.boards[2][0]='X';s.boards[2][1]='X';assert(G.move(s,2,2));assert.equal(s.winner,'X');
s=G.fresh('classic');for(const c of [0,4,1,7])G.move(s,0,c);assert.equal(G.ai(s,'hard')[1],2);
assert.equal(G.replay('ultimate',[[0,8],[0,2]]),null);
for(let i=0;i<100;i++){s=G.fresh('ultimate');while(!s.winner){const a=G.options(s);assert(a.length);assert(G.move(s,...a[Math.floor(Math.random()*a.length)]));assert(s.moves.length<=81)}assert.deepEqual(G.replay('ultimate',s.moves),s)}
console.log('All rules and 100 randomized games passed.');
