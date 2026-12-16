/* Deterministic billiards shot simulation using an injected Planck.js runtime.
 * Coordinates match the existing 600x320 pool practice canvas.
 * Caller must load a pinned MIT Planck.js bundle before creating a table.
 */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 else root.BoerPoolPhysics=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const W=600,H=320,R=8,DT=1/120;
 const pockets=[[16,16],[300,11],[584,16],[16,304],[300,309],[584,304]];
 function rack(){
  const balls=[{n:0,x:140,y:160}];
  const rows=[[1],[9,2],[10,8,3],[11,4,12,5],[6,13,7,14,15]];
  for(let row=0;row<5;row++)for(let col=0;col<=row;col++)
   balls.push({n:rows[row][col],x:385+row*14.2,y:160+(col-row/2)*16.5});
  return balls;
 }
 function simulate(planck,balls,angle,power){
  if(!planck||typeof planck.World!=='function'||typeof planck.Vec2!=='function')throw Error('Planck.js runtime required');
  if(!Array.isArray(balls)||balls.length<1||balls.length>16||!Number.isFinite(angle)||!Number.isFinite(power)||power<.1||power>1)throw RangeError('Invalid shot');
  const ids=new Set();
  for(const b of balls){if(!Number.isInteger(b.n)||b.n<0||b.n>15||ids.has(b.n)||![b.x,b.y].every(Number.isFinite))throw RangeError('Invalid ball');ids.add(b.n)}
  if(!ids.has(0))throw Error('Cue ball missing');
  const world=new planck.World({gravity:planck.Vec2(0,0)});
  const objects=new Map(),potted=[],contacted=new Set();
  let firstHit=0,railAfterContact=false,railsOnBreak=0;
  const boundaries=[[12,12,588,12],[12,308,588,308],[12,12,12,308],[588,12,588,308]];
  for(const [x1,y1,x2,y2] of boundaries){
   const wall=world.createBody();
   wall.createFixture(planck.Edge(planck.Vec2(x1,y1),planck.Vec2(x2,y2)),{restitution:.84,friction:.1,userData:{rail:true}});
  }
  for(const b of balls){
   const body=world.createDynamicBody({position:planck.Vec2(b.x,b.y),bullet:true,linearDamping:1.45});
   body.createFixture(planck.Circle(R),{density:1,friction:.12,restitution:.94,userData:{ball:b.n}});
   objects.set(b.n,body);
  }
  world.on('begin-contact',c=>{
   const a=c.getFixtureA().getUserData(),b=c.getFixtureB().getUserData();
   if(a?.ball!==undefined&&b?.ball!==undefined&&firstHit===0){
    if(a.ball===0)firstHit=b.ball;
    else if(b.ball===0)firstHit=a.ball;
   }
   if((a?.rail&&b?.ball!==undefined)||(b?.rail&&a?.ball!==undefined)){
    const n=a?.ball??b?.ball;
    if(firstHit!==0)railAfterContact=true;
    if(n!==0)contacted.add(n);
   }
  });
  const cue=objects.get(0);
  cue.setLinearVelocity(planck.Vec2(Math.cos(angle)*power*650,Math.sin(angle)*power*650));
  let steps=0;
  for(;steps<2400;steps++){
   world.step(DT,8,3);
   for(const [n,body] of objects){
    const p=body.getPosition();
    if(pockets.some(([x,y])=>Math.hypot(p.x-x,p.y-y)<15)){
     potted.push(n);world.destroyBody(body);objects.delete(n);
    }else{
     const v=body.getLinearVelocity(),speed=Math.hypot(v.x,v.y);
     if(speed<2)body.setLinearVelocity(planck.Vec2(0,0));
    }
   }
   if([...objects.values()].every(b=>b.getLinearVelocity().length()<2))break;
  }
  railsOnBreak=contacted.size;
  return {balls:[...objects].map(([n,b])=>({n,x:b.getPosition().x,y:b.getPosition().y})),
   event:{pocketed:potted,firstHit,railAfterContact,scratch:potted.includes(0),railsOnBreak},
   steps:steps+1,settled:steps<2400};
 }
 return Object.freeze({rack,simulate,pockets});
});
