(function(){
'use strict';
const el=id=>document.getElementById(id), config=window.ARCADE_SUPABASE_CONFIG;
const button=el('accountButton'),dialog=el('accountDialog'),form=el('accountForm'),login=el('emailLogin'),logout=el('accountLogout'),sync=el('syncProfile'),notice=el('accountNotice'),identity=el('accountIdentity'),email=el('accountEmail'),password=el('accountPassword');
const google=el('googleLogin'),github=el('githubLogin'),socialNotice=el('socialNotice'),title=el('accountTitle'),subtitle=el('accountSubtitle'),note=el('accountNote'),socialActions=el('socialActions'),signedInActions=el('signedInActions'),emailOptions=el('emailOptions');
let available={google:false,github:false};
let client=null,user=null,busy=false,working=false,again=false,generation=0,timer=null;
const base=uid=>'thatboer.arcade.pending.'+encodeURIComponent(uid);
const volatile=new Map();
function pending(uid){
 try{
  const raw=localStorage.getItem(base(uid));
  if(raw===null)return volatile.get(uid)||[];
  const rows=JSON.parse(raw);
  if(Array.isArray(rows))return rows.filter(row=>row?.user_id===uid&&typeof row.event_id==='string'&&row.payload&&typeof row.payload==='object');
 }catch{}
 return volatile.get(uid)||[]
}
function save(uid,rows){volatile.set(uid,rows);try{localStorage.setItem(base(uid),JSON.stringify(rows))}catch{}}
function message(t){notice.textContent=t;notice.hidden=!t}
function render(){
 const signed=!!user;
 button.textContent=signed?'Account':'Sign in';
 title.textContent=signed?'Your account':'Welcome to Boer Arcade';
 const name=user?.user_metadata?.full_name||user?.user_metadata?.name||user?.user_metadata?.user_name;
 identity.textContent=signed?(typeof name==='string'&&name.trim()?name.trim().slice(0,100):'Signed in'):'';
 identity.hidden=!signed;
 subtitle.textContent=signed?'Your progress is linked to your account.':'Sign in to keep your progress across devices.';
 note.textContent=signed?'Your game records are private.':'Free to play. An account is optional.';
 socialActions.hidden=signed;signedInActions.hidden=!signed;
 login.disabled=logout.disabled=busy||!client;
 sync.disabled=working||!client;
 sync.textContent=working?'Syncing progress…':'Sync progress';
 google.disabled=busy||!client||!available.google;github.disabled=busy||!client||!available.github;
}
function failure(e){const code=e?.code;message(code==='email_address_not_authorized'?'Email delivery is restricted by the account service. Contact the arcade owner.':code==='unexpected_failure'?'The account service could not complete this request. Email delivery may be unavailable.':code==='email_not_confirmed'?'Confirm your email before signing in.':code==='invalid_credentials'?'Email or password is incorrect.':code==='over_email_send_rate_limit'?'Email limit reached. Try again later.':'Account request failed. Check your connection and try again.')}
async function discoverProviders(){
 try{const response=await window.fetch(new URL('/auth/v1/settings',config.url).href,{headers:{apikey:config.key}});if(!response.ok)throw new Error('settings unavailable');const settings=await response.json();available={google:settings.external?.google===true,github:settings.external?.github===true};socialNotice.textContent=available.google||available.github?'':'Social sign-in is temporarily unavailable.';socialNotice.hidden=!!(available.google||available.github)}catch{socialNotice.textContent='Could not check sign-in availability.';socialNotice.hidden=false}render();
}
function oauthRedirect(){
 const url=new URL(window.location.href);
 url.pathname=url.pathname.replace(/\/index\.html$/,'/');
 if(!url.pathname.endsWith('/'))url.pathname+='/';
 url.search='';url.hash='';
 return url.href
}
async function social(provider){
 if(!client||busy||!available[provider])return;
 busy=true;render();message('Opening secure sign-in…');
 try{
  const {error}=await client.auth.signInWithOAuth({provider,options:{redirectTo:oauthRedirect()}});
  if(error)throw error
 }catch{message('Could not open social sign-in. Please try again.')}
 finally{busy=false;render()}
}
google.onclick=()=>social('google');github.onclick=()=>social('github');
function schedule(){clearTimeout(timer);timer=setTimeout(flush,400)}
window.arcadeCloudEvent=(uid,event)=>{
 if(user?.id!==uid)return;
 const rows=pending(uid),eventId=event.type==='record'?'round:'+event.round:crypto.randomUUID();
 if(rows.some(row=>row.event_id===eventId))return;
 rows.push({user_id:uid,event_id:eventId,payload:event});save(uid,rows);schedule()
};
async function flush(){
 if(!client||!user)return;if(working){again=true;return}working=true;render();
 const uid=user.id,g=generation,valid=()=>generation===g&&user?.id===uid;
 try{
 const rows=pending(uid);
 for(let i=0;i<rows.length;i+=100){
 if(!valid())return;const batch=rows.slice(i,i+100);
 const {error}=await client.from('arcade_events').upsert(batch,{onConflict:'user_id,event_id',ignoreDuplicates:true});if(error)throw error;
 const sent=new Set(batch.map(x=>x.event_id));save(uid,pending(uid).filter(x=>!sent.has(x.event_id)));
 }
 let cursor=0,events=[];
 while(valid()){
 const {data,error}=await client.from('arcade_events').select('seq,payload').eq('user_id',uid).gt('seq',cursor).order('seq',{ascending:true}).limit(500);
 if(error)throw error;if(!data?.length)break;events.push(...data.map(x=>x.payload));cursor=data[data.length-1].seq;if(data.length<500)break;
 }
 if(valid()&&!pending(uid).length){window.arcadeCloudRestore?.(uid,events);message('Signed in. Private game records synced.')}
 else if(valid())again=true;
 }catch(e){if(valid())message('Cloud sync unavailable. Unsynced changes remain on this device.')}
 finally{working=false;render();if(again){again=false;schedule()}}
}
window.arcadeSocialRequest=async(op,args={})=>{if(!client||!user)throw Error('Sign in required.');const uid=user.id,g=generation;const {data,error}=await client.rpc('boer_arcade_social',{op,args});if(g!==generation||user?.id!==uid)throw Error('Account changed.');if(error)throw Error(error.message||'Account service unavailable.');return data};
function setUser(next){const old=user?.id;user=next&&typeof next.id==='string'&&next.id.length>0&&next.is_anonymous!==true?next:null;if(old!==user?.id){generation++;window.arcadeAccountChanged?.(user?.id||null);window.arcadeSocialAccount?.(!!user);if(user)schedule()}render()}
button.onclick=()=>{if(!dialog.open)dialog.showModal()};el('closeAccount').onclick=()=>dialog.close();el('guestContinue').onclick=()=>dialog.close();
async function submit(){
 if(!client||busy||!form.reportValidity())return;
 busy=true;render();message('Signing in…');
 try{const result=await client.auth.signInWithPassword({email:email.value.trim(),password:password.value});
 if(result.error)throw result.error;
 if(result.data.session){setUser(result.data.session.user);emailOptions.open=false;message('Syncing your progress…')}
 }catch(e){failure(e)}finally{password.value='';busy=false;render()}
}
form.onsubmit=e=>{e.preventDefault();submit()};
logout.onclick=async()=>{if(busy||!client)return;busy=true;render();try{const {error}=await client.auth.signOut();if(error)throw error;setUser(null);message('Signed out. Guest play remains available.')}catch(e){failure(e)}finally{busy=false;render()}};
sync.onclick=flush;window.addEventListener('online',()=>{if(user)schedule()});window.addEventListener('focus',()=>{if(user)schedule()});
render();
if(!config?.url||!config?.key){socialNotice.hidden=true;message('Accounts are not configured. Guest play remains available.');return}
(async()=>{try{
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm');
 client=createClient(config.url,config.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 void discoverProviders();
 let observedSession=false;
 client.auth.onAuthStateChange((event,session)=>{observedSession=true;setUser(session?.user||null)});
 const {data,error}=await client.auth.getSession();
 if(!observedSession){if(error)throw error;setUser(data.session?.user||null)}
 if(!user&&!busy)message('');
 }catch(e){client=null;socialNotice.hidden=true;message('Account service unavailable. Guest play remains available.')}finally{render()}})();
})();
