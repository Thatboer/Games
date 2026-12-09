const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const profile=new Function(read('arcade-profile.js')+'\nreturn createArcadeProfile;')();
test('guest and authenticated users have isolated favorites, results and settings',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)};
 const guest=profile(storage,['classic','chess']),a=profile(storage,['classic','chess'],'uid-A'),b=profile(storage,['classic','chess'],'uid-B');
 guest.favorite('classic');guest.record('classic','wins','g');
 a.favorite('chess');a.record('chess','losses','a');a.setting('difficulty','hard');
 b.record('classic','draws','b');
 assert.deepEqual(profile(storage,['classic','chess']).data.favorites,['classic']);
 assert.deepEqual(profile(storage,['classic','chess'],'uid-A').totals(),{wins:0,losses:1,draws:0});
 assert.deepEqual(profile(storage,['classic','chess'],'uid-B').totals(),{wins:0,losses:0,draws:1});
 assert.equal(profile(storage,['classic','chess'],'uid-A').data.settings.difficulty,'hard');
 assert.equal(profile(storage,['classic','chess']).data.settings.difficulty,'medium');
});
function harness(config,options={}){
 const nodes=new Map(),changes=[],auth={},handlers={};let current=null;
 for(const id of ['accountButton','accountDialog','googleLogin','accountLogout','accountNotice','accountIdentity','closeAccount'])nodes.set(id,{textContent:'',hidden:false,disabled:false,open:false,showModal(){this.open=true},close(){this.open=false},setAttribute(k){if(k==='open')this.open=true}});
 const app={initializeApp:c=>{assert.equal(c,config);return {}}};
 const api={getAuth:()=>auth,browserLocalPersistence:{},inMemoryPersistence:{},setPersistence:async()=>{},GoogleAuthProvider:class{},onAuthStateChanged:(a,callback)=>{handlers.state=callback;callback(current);return()=>{}},signInWithPopup:async()=>{if(options.error)throw {code:options.error};current={uid:'verified-user',displayName:'Test player'};handlers.state(current)},signOut:async()=>{current=null;handlers.state(null)}};
 const win={ARCADE_FIREBASE_CONFIG:config,arcadeAccountChanged:id=>changes.push(id)};
 const code=read('arcade-auth.js').replaceAll("import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js')","Promise.resolve(mockApp)").replaceAll("import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js')","Promise.resolve(mockApi)");
 new Function('window','document','mockApp','mockApi',code)(win,{getElementById:id=>nodes.get(id)},app,api);
 return {nodes,changes,handlers};
}
const config={apiKey:'test',authDomain:'example.firebaseapp.com',projectId:'example',appId:'test'};
test('unconfigured sign-in is disabled but guest controls and dialog remain available',()=>{
 const {nodes}=harness(null);assert.equal(nodes.get('googleLogin').disabled,true);assert.equal(nodes.get('accountButton').textContent,'Sign in');nodes.get('accountButton').onclick();assert.equal(nodes.get('accountDialog').open,true);nodes.get('closeAccount').onclick();assert.equal(nodes.get('accountDialog').open,false);
});
test('simulated Firebase sign-in and logout switch only verified account identifiers',async()=>{
 const {nodes,changes}=harness(config);await new Promise(r=>setImmediate(r));assert.equal(nodes.get('googleLogin').disabled,false);await nodes.get('googleLogin').onclick();assert.deepEqual(changes,['verified-user']);assert.equal(nodes.get('accountIdentity').textContent,'Test player');assert.equal(nodes.get('accountButton').textContent,'Account');await nodes.get('accountLogout').onclick();assert.deepEqual(changes,['verified-user',null]);assert.equal(nodes.get('accountIdentity').textContent,'Guest');
});
test('failed provider sign-in leaves user in guest mode',async()=>{
 const {nodes,changes}=harness(config,{error:'auth/popup-blocked'});await new Promise(r=>setImmediate(r));await nodes.get('googleLogin').onclick();assert.deepEqual(changes,[]);assert.equal(nodes.get('accountIdentity').textContent,'Guest');assert.match(nodes.get('accountNotice').textContent,/blocked/);assert.equal(nodes.get('googleLogin').disabled,false);
});
