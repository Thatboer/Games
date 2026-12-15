/* Pool room reducer. Run exclusively on the room host.
 * Clients submit intents; only host-produced revisions and simulation results broadcast.
 */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;
 else root.BoerPoolRoom=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 function create(rules,physics){
  if(!rules||!physics)throw Error('Rules and physics required');
  return {revision:0,match:rules.newGame(),balls:physics.rack(),lastIntent:[0,0],busy:false};
 }
 function apply(room,actor,intent,rules,physics,planck){
  if(!room||!rules||!physics||!intent||!Number.isInteger(actor)||actor<0||actor>1)throw Error('Invalid action');
  if(!Number.isSafeInteger(intent.seq)||intent.seq<=room.lastIntent[actor])throw Error('Stale or duplicate intent');
  if(actor!==room.match.turn||room.match.winner!==null||room.busy)throw Error('Not your turn');
  if(intent.type==='place'){
   if(!rules.placeCue(room.match,intent.x,intent.y,room.balls))throw Error('Illegal cue placement');
   const balls=room.balls.filter(b=>b.n!==0).concat([{n:0,x:intent.x,y:intent.y}]);
   return {...room,balls,revision:room.revision+1,lastIntent:room.lastIntent.map((n,i)=>i===actor?intent.seq:n),
    match:{...room.match,ballInHand:false}};
  }
  if(intent.type!=='shoot')throw Error('Unknown pool action');
  if(room.match.ballInHand)throw Error('Place cue ball first');
  if(!Number.isFinite(intent.angle)||!Number.isFinite(intent.power)||intent.power<.1||intent.power>1)throw Error('Invalid shot parameters');
  const result=physics.simulate(planck,room.balls,intent.angle,intent.power);
  if(!result.settled)throw Error('Shot did not settle');
  const match=rules.adjudicate(room.match,result.event);
  const balls=result.balls.slice();
  if(result.event.scratch)balls.push({n:0,x:140,y:160,down:true});
  return {revision:room.revision+1,match,balls,lastIntent:room.lastIntent.map((n,i)=>i===actor?intent.seq:n),busy:false};
 }
 function snapshot(room){
  return JSON.parse(JSON.stringify({revision:room.revision,match:room.match,balls:room.balls}));
 }
 return Object.freeze({create,apply,snapshot});
});
