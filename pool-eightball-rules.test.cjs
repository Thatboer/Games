const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('./pool-eightball-rules.js');
const shot=(p=[],first=1,extra={})=>({pocketed:p,firstHit:first,railAfterContact:true,scratch:p.includes(0),railsOnBreak:4,...extra});
test('break and open-table group assignment',()=>{
 let s=R.newGame();s=R.adjudicate(s,shot([],1));
 assert.equal(s.phase,'open');assert.equal(s.turn,1);
 s=R.adjudicate(s,shot([10],10));
 assert.deepEqual(s.groups,['solids','stripes']);assert.equal(s.turn,1);
});
test('scratch changes turn and grants ball in hand',()=>{
 let s=R.adjudicate(R.newGame(),shot([0],1));
 assert.equal(s.turn,1);assert.equal(s.ballInHand,true);
 assert.equal(R.placeCue(s,100,100,[{n:1,x:100,y:100,r:8}]),false);
 assert.equal(R.placeCue(s,100,100,[{n:1,x:200,y:200,r:8}]),true);
});
test('early eight loses',()=>{
 let s=R.adjudicate(R.newGame(),shot([],1));
 s=R.adjudicate(s,shot([1],1));
 s=R.adjudicate(s,shot([8],8));
 assert.equal(s.winner,0);assert.equal(s.phase,'finished');
});
test('legal eight wins after group cleared',()=>{
 let s=R.newGame();s.phase='assigned';s.turn=0;s.groups=['solids','stripes'];
 s.remaining=[8,9,10,11,12,13,14,15];
 s=R.adjudicate(s,shot([8],8));
 assert.equal(s.winner,0);assert.equal(s.reason,'legal-eight');
});
test('duplicate pocket events rejected',()=>assert.throws(()=>R.adjudicate(R.newGame(),shot([1,1],1))));
test('illegal break is a foul',()=>{
 const s=R.adjudicate(R.newGame(),shot([],1,{railsOnBreak:2}));
 assert.equal(s.ballInHand,true);assert.equal(s.reason,'illegal-break');
});
