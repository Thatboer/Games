(function(){
'use strict';
const config=window.ARCADE_FIREBASE_CONFIG;
const el=id=>document.getElementById(id);
const button=el('accountButton'),dialog=el('accountDialog'),google=el('googleLogin'),out=el('accountLogout'),notice=el('accountNotice'),identity=el('accountIdentity');
let auth=null,sdk=null,user=null,busy=false,unsubscribe=null;
const configured=!!(config&&typeof config.apiKey==='string'&&config.apiKey&&typeof config.authDomain==='string'&&config.authDomain&&typeof config.projectId==='string'&&config.projectId&&typeof config.appId==='string'&&config.appId);
const messages={
 'auth/popup-closed-by-user':'Sign-in was cancelled.',
 'auth/cancelled-popup-request':'Sign-in was cancelled.',
 'auth/popup-blocked':'Your browser blocked the sign-in window. Open this site in Safari or Chrome and try again.',
 'auth/unauthorized-domain':'This website has not been authorized in Firebase yet.',
 'auth/operation-not-allowed':'Google sign-in has not been enabled in Firebase yet.',
 'auth/network-request-failed':'Could not reach the sign-in service. Check your connection and retry.'
};
function report(error){notice.textContent=messages[error?.code]||'Could not complete the account request. Please try again.'}
function render(){
 button.textContent=user?'Account':'Sign in';
 identity.textContent=user?(user.displayName||'Signed in'):'Guest';
 google.hidden=!!user;out.hidden=!user;
 google.disabled=busy||!sdk;out.disabled=busy||!sdk;
}
function setUser(next){
 const previous=user?.uid||null;user=next||null;
 if(previous!==(user?.uid||null)){
  if(typeof window.arcadeAccountChanged==='function')window.arcadeAccountChanged(user?.uid||null);
 }
 render();
}
button.onclick=()=>{
 if(typeof dialog.showModal==='function'&&!dialog.open)dialog.showModal();else dialog.setAttribute('open','');
};
el('closeAccount').onclick=()=>dialog.close();
google.onclick=async()=>{
 if(busy||!auth||!sdk)return;
 busy=true;render();notice.textContent='Opening Google sign-in…';
 try{await sdk.signInWithPopup(auth,new sdk.GoogleAuthProvider());notice.textContent='Signed in. Game records are saved on this device.'}
 catch(e){report(e)}finally{busy=false;render()}
};
out.onclick=async()=>{
 if(busy||!auth||!sdk)return;
 busy=true;render();
 try{await sdk.signOut(auth);notice.textContent='Signed out. Guest play is still available.'}
 catch(e){report(e)}finally{busy=false;render()}
};
render();
if(!configured){notice.textContent='Online accounts have not been activated yet. You can still play all games as a guest.';return}
notice.textContent='Connecting to the account service…';
(async()=>{
 try{
 const [app,api]=await Promise.all([
 import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
 import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js')
 ]);
 auth=api.getAuth(app.initializeApp(config));
 // Firebase manages credential verification and session persistence.
 try{await api.setPersistence(auth,api.browserLocalPersistence)}catch{await api.setPersistence(auth,api.inMemoryPersistence)}
 sdk=api;
 unsubscribe=api.onAuthStateChanged(auth,u=>{setUser(u);if(!busy)notice.textContent=u?'Signed in. Game records are saved on this device.':'Use your Google account to sign in.'},e=>{report(e);render()});
 render();
 }catch(e){sdk=null;report(e);render()}
})();
})();
