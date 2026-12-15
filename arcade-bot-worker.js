'use strict';
// Public-board solo AI only. No accounts, hidden cards or multiplayer data.
importScripts('arcade-connect-four.js','arcade-engine.js','arcade-bots.js');
const eligible=new Set(['classic','ultimate','connect','gomoku','reversi','checkers','dots','golf']);
self.onmessage=({data})=>{
 if(!data||!Number.isSafeInteger(data.job)||!eligible.has(data.state?.id)||!['medium','hard','expert'].includes(data.level))return;
 try{self.postMessage({job:data.job,move:Bots.turn(data.state,data.level)})}
 catch{self.postMessage({job:data.job,error:true})}
};
