/* Boer Arcade 8-ball rules core. No dependency on the existing solo practice mode.
 * Pure transitions: host alone applies events, clients receive snapshots.
 * Physics adapter supplies pocketed numbers, first contact, rail contact and scratch.
 */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.BoerEightBall=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const objectBall=n=>Number.isInteger(n)&&n>=1&&n<=15;
 const group=n=>n>=1&&n<=7?'solids':n>=9&&n<=15?'stripes':null;
 const other=g=>g==='solids'?'stripes':'solids';
 function newGame(){
  return {version:1,turn:0,groups:[null,null],remaining:Array.from({length:15},(_,i)=>i+1),
   phase:'break',ballInHand:false,winner:null,reason:null,shot:0,history:[]};
 }
 function adjudicate(state,event){
  if(!state||state.winner!==null||!['break','open','assigned'].includes(state.phase))throw Error('Match not active');
  if(!event||!Array.isArray(event.pocketed)||event.pocketed.some(n=>!Number.isInteger(n)||n<0||n>15))throw Error('Invalid pocket data');
  if(new Set(event.pocketed).size!==event.pocketed.length)throw Error('Duplicate pocket data');
  if(!Number.isInteger(event.firstHit)||event.firstHit<0||event.firstHit>15)throw Error('Invalid first contact');
  if(typeof event.railAfterContact!=='boolean'||typeof event.scratch!=='boolean')throw Error('Missing shot observations');
  const pocketed=event.pocketed.slice(),eight=pocketed.includes(8),cue=pocketed.includes(0);
  if(cue!==event.scratch)throw Error('Scratch observation mismatch');
  if(pocketed.some(n=>n!==0&&!state.remaining.includes(n)))throw Error('Ball already pocketed');
  const s={...state,groups:state.groups.slice(),remaining:state.remaining.filter(n=>!pocketed.includes(n)),history:state.history.slice(),shot:state.shot+1};
  const turn=state.turn,own=state.groups[turn],first=event.firstHit;
  const legalTarget=state.phase==='break'?first!==0&&first!==8:
   own===null?first!==0&&first!==8:
   state.remaining.some(n=>group(n)===own)?group(first)===own:first===8;
  const madeObject=pocketed.some(n=>n>0&&n!==8);
  const noRailOrPocket=!event.railAfterContact&&!madeObject&&!eight;
  const breakIllegal=state.phase==='break'&&!madeObject&&(!Number.isInteger(event.railsOnBreak)||event.railsOnBreak<4);
  const foul=cue||!legalTarget||noRailOrPocket||breakIllegal;
  let reason=cue?'scratch':!legalTarget?'wrong-first-ball':breakIllegal?'illegal-break':noRailOrPocket?'no-rail-or-pocket':null;
  if(eight){
   const cleared=own!==null&&!state.remaining.some(n=>group(n)===own);
   const legalEight=cleared&&first===8&&!foul&&state.phase!=='break';
   s.winner=legalEight?turn:1-turn;
   s.reason=legalEight?'legal-eight':state.phase==='break'?'eight-on-break':'early-or-fouled-eight';
   s.phase='finished';s.ballInHand=false;
  }else{
   if(state.phase==='break')s.phase='open';
   if(state.phase==='open'&&!foul){
    const firstPocket=pocketed.find(n=>group(n));
    if(firstPocket){s.groups[turn]=group(firstPocket);s.groups[1-turn]=other(s.groups[turn]);s.phase='assigned'}
   }
   const ownPocket=own===null?madeObject:pocketed.some(n=>group(n)===own);
   const keepTurn=!foul&&ownPocket;
   s.turn=keepTurn?turn:1-turn;
   s.ballInHand=foul;
   s.reason=reason;
  }
  s.history.push({shot:s.shot,player:turn,pocketed,firstHit:first,foul,reason:s.reason,nextTurn:s.turn,winner:s.winner});
  return s;
 }
 function placeCue(state,x,y,balls,radius=8){
  if(!state||!state.ballInHand||state.winner!==null)return false;
  if(!Number.isFinite(x)||!Number.isFinite(y)||x<12+radius||x>588-radius||y<12+radius||y>308-radius)return false;
  if(!Array.isArray(balls))return false;
  return balls.every(b=>b.n===0||!Number.isFinite(b.x)||!Number.isFinite(b.y)||
    Math.hypot(x-b.x,y-b.y)>=radius+(Number.isFinite(b.r)?b.r:radius)+0.01);
 }
 return Object.freeze({newGame,adjudicate,placeCue,group});
});
