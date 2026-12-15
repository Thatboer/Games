const test=require('node:test');
const assert=require('node:assert/strict');
const Room=require('./pool-room.js');
const Rules=require('./pool-eightball-rules.js');
const physics={rack:()=>[{n:0,x:140,y:160},{n:1,x:385,y:160}],simulate:()=>({settled:true,balls:[{n:0,x:160,y:160},{n:1,x:400,y:160}],event:{pocketed:[],firstHit:1,railAfterContact:true,scratch:false,railsOnBreak:4}})};
test('host applies shot once and advances revision',()=>{
 const s=Room.create(Rules,physics),next=Room.apply(s,0,{type:'shoot',seq:1,angle:0,power:.5},Rules,physics,{});
 assert.equal(next.revision,1);assert.equal(next.match.turn,1);
 assert.equal(s.revision,0);
 assert.throws(()=>Room.apply(next,0,{type:'shoot',seq:1,angle:0,power:.5},Rules,physics,{}));
});
test('wrong seat and malformed shot rejected',()=>{
 const s=Room.create(Rules,physics);
 assert.throws(()=>Room.apply(s,1,{type:'shoot',seq:1,angle:0,power:.5},Rules,physics,{}));
 assert.throws(()=>Room.apply(s,0,{type:'shoot',seq:1,angle:Infinity,power:.5},Rules,physics,{}));
});
test('ball in hand requires legal placement',()=>{
 const s=Room.create(Rules,physics);s.match.ballInHand=true;
 assert.throws(()=>Room.apply(s,0,{type:'shoot',seq:1,angle:0,power:.5},Rules,physics,{}));
 assert.throws(()=>Room.apply(s,0,{type:'place',seq:1,x:385,y:160},Rules,physics,{}));
 const next=Room.apply(s,0,{type:'place',seq:1,x:100,y:100},Rules,physics,{});
 assert.equal(next.match.ballInHand,false);assert.equal(next.balls.find(b=>b.n===0).x,100);
});
