const createArcadeProfile = function profile(storage,ids,uid=null,onEvent=null){
const key='thatboer.arcade.profile.v1'+(typeof uid==='string'&&uid.length?'.account.'+encodeURIComponent(uid):''),allowed=new Set(ids);
const defaults=()=>({favorites:[],recent:[],records:{},settings:{sound:false,difficulty:'medium',mode:'solo'},seen:[]});
let data=defaults();
try{const raw=JSON.parse(storage?.getItem(key)||'null');if(raw&&typeof raw==='object'){data.favorites=Array.isArray(raw.favorites)?[...new Set(raw.favorites.filter(x=>allowed.has(x)))]:[];data.recent=Array.isArray(raw.recent)?[...new Set(raw.recent.filter(x=>allowed.has(x)))].slice(0,5):[];for(const id of ids){const r=raw.records?.[id];if(r&&['wins','losses','draws'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0))data.records[id]={wins:r.wins,losses:r.losses,draws:r.draws}}data.settings={sound:raw.settings?.sound===true,difficulty:['easy','medium','hard'].includes(raw.settings?.difficulty)?raw.settings.difficulty:'medium',mode:raw.settings?.mode==='local'?'local':'solo'};data.seen=Array.isArray(raw.seen)?raw.seen.filter(x=>typeof x==='string').slice(-100):[]}}catch{}
const save=()=>{try{storage?.setItem(key,JSON.stringify(data))}catch{}};
function favorite(id){if(!allowed.has(id))return false;const i=data.favorites.indexOf(id);if(i>=0)data.favorites.splice(i,1);else data.favorites.push(id);save();const value=data.favorites.includes(id);onEvent?.({type:'favorite',id,value});return value}
function visit(id){if(!allowed.has(id))return;data.recent=[id,...data.recent.filter(x=>x!==id)].slice(0,5);save();onEvent?.({type:'visit',id})}
function record(id,outcome,round){if(!allowed.has(id)||!['wins','losses','draws'].includes(outcome)||typeof round!=='string'||data.seen.includes(round))return false;const r=data.records[id]||(data.records[id]={wins:0,losses:0,draws:0});r[outcome]++;data.seen.push(round);data.seen=data.seen.slice(-100);save();onEvent?.({type:'record',id,outcome,round});return true}
function totals(){return Object.values(data.records).reduce((a,r)=>({wins:a.wins+r.wins,losses:a.losses+r.losses,draws:a.draws+r.draws}),{wins:0,losses:0,draws:0})}
// Derive casual progress from existing records so old saves and cloud restores agree.
function progression(){
 const {wins,losses,draws}=totals();
 const xp=wins*25+draws*15+losses*10;
 const achievements=[];
 if(wins+losses+draws>0)achievements.push('First round');
 if(wins>0)achievements.push('First win');
 if(Object.keys(data.records).length>=5)achievements.push('Five games played');
 if(wins>=10)achievements.push('Ten wins');
 return {xp,level:Math.floor(xp/100)+1,achievements}
}
function setting(k,v){if(k==='sound'&&typeof v==='boolean'||k==='difficulty'&&['easy','medium','hard'].includes(v)||k==='mode'&&['solo','local'].includes(v)){data.settings[k]=v;save();onEvent?.({type:'setting',key:k,value:v})}}
return {data,favorite,visit,record,totals,progression,setting}
};
