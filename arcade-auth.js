(function(){
'use strict';
const el=id=>document.getElementById(id), config=window.ARCADE_SUPABASE_CONFIG;
const button=el('accountButton'),dialog=el('accountDialog'),form=el('accountForm'),login=el('emailLogin'),signup=el('emailSignup'),logout=el('accountLogout'),sync=el('syncProfile'),notice=el('accountNotice'),identity=el('accountIdentity'),email=el('accountEmail'),password=el('accountPassword');
const google=el('googleLogin'),github=el('githubLogin'),socialNotice=el('socialNotice');
let available={google:false,github:false};
let client=null,user=null,busy=false,working=false,again=false,generation=0,timer=null;
const base=uid=>'thatboer.arcade.pending.'+encodeURIComponent(uid);
const volatile=new Map();
function pending(uid){try{return JSON.parse(localStorage.getItem(base(uid))||'[]')}catch{return volatile.get(uid)||[]}}
function save(uid,rows){volatile.set(uid,rows);try{localStorage.setItem(base(uid),JSON.stringify(rows))}catch{}}
function message(t){notice.textContent=t}
function render(){button.textContent=user?'Account':'Sign in';identity.textContent=user?'Signed in':'Guest';form.hidden=!!user;logout.hidden=!user;sync.hidden=!user;login.disabled=signup.disabled=logout.disabled=busy||!client;sync.disabled=working||!client;google.hidden=github.hidden=socialNotice.hidden=!!user;google.disabled=busy||!client||!available.google;github.disabled=busy||!client||!available.github}
function failure(e){const code=e?.code;message(code==='email_address_not_authorized'?'Email delivery is restricted by the account service. Contact the arcade owner.':code==='unexpected_failure'?'The account service could not complete this request. Email delivery may be unavailable.':code==='email_not_confirmed'?'Confirm your email before signing in.':code==='invalid_credentials'?'Email or password is incorrect.':code==='over_email_send_rate_limit'?'Email limit reached. Try again later.':'Account request failed. Check your connection and try again.')}
async function discoverProviders(){
 try{const response=await window.fetch(new URL('/auth/v1/settings',config.url).href,{headers:{apikey:config.key}});if(!response.ok)throw new Error('settings unavailable');const settings=await response.json();available={google:settings.external?.google===true,github:settings.external?.github===true};socialNotice.textContent=available.google||available.github?'Use a connected account without arcade email verification.':'Social sign-in is not activated yet.'}catch{socialNotice.textContent='Could not check social sign-in availability.'}render();
}
async function social(provider){if(!client||busy||!available[provider])return;busy=true;render();message('Opening secure sign-in…');try{const {error}=await client.auth.signInWithOAuth({provider,options:{redirectTo:'https://thatboer.github.io/Games/'}});if(error)throw error}catch(e){message('Could not open social sign-in. Please try again.')}finally{busy=false;render()}}
google.onclick=()=>social('google');github.onclick=()=>social('github');
function schedule(){clearTimeout(timer);timer=setTimeout(flush,400)}
window.arcadeCloudEvent=(uid,event)=>{if(user?.id!==uid)return;const rows=pending(uid);rows.push({user_id:uid,event_id:event.type==='record'?'round:'+event.round:crypto.randomUUID(),payload:event});save(uid,rows);schedule()};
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
function setUser(next){const old=user?.id;user=next||null;if(old!==user?.id){generation++;window.arcadeAccountChanged?.(user?.id||null);if(user)schedule()}render()}
button.onclick=()=>{if(!dialog.open)dialog.showModal()};el('closeAccount').onclick=()=>dialog.close();
async function submit(create){
 if(!client||busy||!form.reportValidity())return;
 busy=true;render();message(create?'Creating account…':'Signing in…');
 try{const credentials={email:email.value.trim(),password:password.value};
 const result=create?await client.auth.signUp({...credentials,options:{emailRedirectTo:'https://thatboer.github.io/Games/'}}):await client.auth.signInWithPassword(credentials);
 if(result.error)throw result.error;
 if(result.data.session){setUser(result.data.session.user);message('Signed in. Synchronizing records…')}else if(create)message('Check your email for a confirmation link. If no email arrives, the arcade owner may need to configure email delivery.');
 }catch(e){failure(e)}finally{password.value='';busy=false;render()}
}
form.onsubmit=e=>{e.preventDefault();submit(false)};signup.onclick=()=>submit(true);
logout.onclick=async()=>{if(busy||!client)return;busy=true;render();try{const {error}=await client.auth.signOut();if(error)throw error;setUser(null);message('Signed out. Guest play remains available.')}catch(e){failure(e)}finally{busy=false;render()}};
sync.onclick=flush;window.addEventListener('online',()=>{if(user)schedule()});window.addEventListener('focus',()=>{if(user)schedule()});
render();
if(!config?.url||!config?.key){socialNotice.textContent='Social sign-in is not configured.';message('Accounts are not configured. Guest play remains available.');return}
(async()=>{try{
 const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm');
 client=createClient(config.url,config.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 void discoverProviders();
 client.auth.onAuthStateChange((event,session)=>{setUser(session?.user||null)});
 const {data,error}=await client.auth.getSession();if(error)throw error;setUser(data.session?.user||null);if(!user)message('Choose an available sign-in method. Guest play is always available.');
 }catch(e){client=null;socialNotice.textContent='Social sign-in unavailable.';message('Account service unavailable. Guest play remains available.')}finally{render()}})();
})();
