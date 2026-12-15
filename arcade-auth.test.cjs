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
 assert.deepEqual(profile(storage,['classic','chess']).progression(),{xp:25,level:1,tier:'Rookie',nextTier:'Regular at level 5',achievements:['First round','First win']});
 assert.deepEqual(profile(storage,['classic','chess'],'uid-A').progression(),{xp:15,level:1,tier:'Rookie',nextTier:'Regular at level 5',achievements:['First round']});
 assert.deepEqual(profile(storage,['classic','chess'],'uid-B').progression(),{xp:20,level:1,tier:'Rookie',nextTier:'Regular at level 5',achievements:['First round']});
 assert.equal(profile(storage,['classic','chess'],'uid-A').data.settings.difficulty,'hard');
 assert.equal(profile(storage,['classic','chess']).data.settings.difficulty,'medium');
});
test('profile emits scoped changes and prevents duplicate results',()=>{const changes=[];const p=profile(null,['classic'],'account',e=>changes.push(e));p.favorite('classic');p.visit('classic');p.record('classic','wins','round1');p.record('classic','wins','round1');p.setting('difficulty','hard');assert.deepEqual(changes.map(e=>e.type),['favorite','visit','record','setting']);assert.equal(changes[0].value,true);});
function harness(config,error=null,providers={},getSession=async()=>({data:{session:null}}),href='https://thatboer.github.io/Games/'){
 const nodes=new Map(),changes=[],storage=new Map(),listeners=[],oauth=[];let current=null;
 for(const id of ['accountButton','accountDialog','accountForm','emailLogin','accountLogout','syncProfile','accountNotice','accountIdentity','accountEmail','accountPassword','closeAccount','googleLogin','githubLogin','socialNotice','accountTitle','accountSubtitle','accountNote','socialActions','signedInActions','emailOptions','guestContinue'])nodes.set(id,{textContent:'',value:'',hidden:false,disabled:false,open:false,showModal(){this.open=true},close(){this.open=false},reportValidity(){return true}});
 const client={auth:{onAuthStateChange(fn){listeners.push(fn)},getSession,signInWithOAuth:async options=>{oauth.push(options);return {error:null}},signInWithPassword:async()=>error?{error:{code:error}}:{data:{session:{user:{id:'verified-user'}}}},signOut:async()=>({error:null})}};
 const win={location:{href},ARCADE_SUPABASE_CONFIG:config,arcadeAccountChanged:id=>changes.push(id),addEventListener(){},fetch:async()=>({ok:true,json:async()=>({external:providers})})};
 const code=read('arcade-auth.js').replace("import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm')","Promise.resolve({createClient:()=>mockClient})");
 new Function('window','document','mockClient','localStorage','setTimeout','clearTimeout',code)(win,{getElementById:id=>nodes.get(id)},client,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},()=>0,()=>{});
 return {nodes,changes,oauth,storage,listeners,win};
}
const config={url:'https://example.supabase.co',key:'public'};
test('unconfigured authentication preserves guest mode',()=>{const {nodes}=harness(null);assert.equal(nodes.get('emailLogin').disabled,true);nodes.get('accountButton').onclick();assert.equal(nodes.get('accountDialog').open,true);nodes.get('closeAccount').onclick();assert.equal(nodes.get('accountDialog').open,false);nodes.get('accountButton').onclick();nodes.get('guestContinue').onclick();assert.equal(nodes.get('accountDialog').open,false)});
test('sign-in and logout change only authenticated account identity',async()=>{const {nodes,changes}=harness(config);await new Promise(r=>setImmediate(r));nodes.get('accountForm').onsubmit({preventDefault(){}});await new Promise(r=>setImmediate(r));assert.deepEqual(changes,['verified-user']);await nodes.get('accountLogout').onclick();assert.deepEqual(changes,['verified-user',null])});
test('failed sign-in remains guest and clears password',async()=>{const {nodes,changes}=harness(config,'invalid_credentials');await new Promise(r=>setImmediate(r));nodes.get('accountPassword').value='test-password';nodes.get('accountForm').onsubmit({preventDefault(){}});await new Promise(r=>setImmediate(r));assert.deepEqual(changes,[]);assert.equal(nodes.get('accountPassword').value,'');assert.match(nodes.get('accountNotice').textContent,/incorrect/)});

test('only enabled social providers are selectable and use the exact arcade redirect',async()=>{const {nodes,oauth}=harness(config,null,{google:true,github:false});await new Promise(r=>setImmediate(r));assert.equal(nodes.get('googleLogin').disabled,false);assert.equal(nodes.get('githubLogin').disabled,true);await nodes.get('githubLogin').onclick();assert.equal(oauth.length,0);await nodes.get('googleLogin').onclick();assert.deepEqual(oauth,[{provider:'google',options:{redirectTo:'https://thatboer.github.io/Games/'}}]);});

test('OAuth returns to the current deployment without sending an invite or fragment',async()=>{
 const {nodes,oauth}=harness(config,null,{github:true},undefined,'https://preview.example.test/arcade/index.html?party=ABCDEF#account');
 await new Promise(resolve=>setImmediate(resolve));
 await nodes.get('githubLogin').onclick();
 assert.deepEqual(oauth,[{provider:'github',options:{redirectTo:'https://preview.example.test/arcade/'}}]);
});
test('successful sign-in separates the account panel from sign-in controls',async()=>{const {nodes}=harness(config,null,{google:true,github:true});await new Promise(r=>setImmediate(r));assert.equal(nodes.get('socialActions').hidden,false);assert.equal(nodes.get('signedInActions').hidden,true);assert.equal(nodes.get('socialNotice').hidden,true);nodes.get('accountForm').onsubmit({preventDefault(){}});await new Promise(r=>setImmediate(r));assert.equal(nodes.get('socialActions').hidden,true);assert.equal(nodes.get('signedInActions').hidden,false);assert.equal(nodes.get('accountTitle').textContent,'Your account');await nodes.get('accountLogout').onclick();assert.equal(nodes.get('socialActions').hidden,false);assert.equal(nodes.get('signedInActions').hidden,true)});

test('a newer auth event wins over a stale startup session lookup',async()=>{
 let finish;
 const pendingSession=new Promise(resolve=>{finish=resolve});
 const {nodes,changes,listeners}=harness(config,null,{},()=>pendingSession);
 await new Promise(r=>setImmediate(r));
 listeners[0]('SIGNED_IN',{user:{id:'current-user'}});
 finish({data:{session:{user:{id:'old-user'}}}});
 await new Promise(r=>setImmediate(r));
 assert.deepEqual(changes,['current-user']);
 assert.equal(nodes.get('accountTitle').textContent,'Your account');
});
test('malformed or cross-account pending data cannot prevent recording a new round',async()=>{
 const key='thatboer.arcade.pending.current-user';
 const invalid=['null','{}','[{"user_id":"old-user","event_id":"old","payload":{}}]'];
 for(const [index,stored] of invalid.entries()){
  const {storage,listeners,win}=harness(config);
  await new Promise(r=>setImmediate(r));
  listeners[0]('SIGNED_IN',{user:{id:'current-user'}});
  storage.set(key,stored);
  win.arcadeCloudEvent('current-user',{type:'record',round:String(index)});
  win.arcadeCloudEvent('current-user',{type:'record',round:String(index)});
  assert.deepEqual(JSON.parse(storage.get(key)).map(x=>x.user_id),['current-user']);
 }
});

test('expanded casual milestones are derived from recorded rounds without changing XP or duplicating rewards',()=>{
 const p=profile(null,['classic','chess','connect','uno','reversi']);
 for(let i=0;i<25;i++)assert.ok(p.record(['classic','chess','connect','uno','reversi'][i%5],'wins','test-'+i));
 assert.equal(p.record('classic','wins','test-0'),false);assert.equal(p.progression().xp,625);assert.equal(p.progression().level,7);
 assert.equal(p.progression().tier,'Regular');assert.equal(p.progression().nextTier,'Veteran at level 15');
 const m=p.milestones();assert.equal(m.length,12);assert.ok(m.find(x=>x.name==='Versatile player').earned);assert.ok(m.find(x=>x.name==='Twenty-five wins').earned);assert.equal(m.find(x=>x.name==='Fifty wins').current,25);assert.equal(m.find(x=>x.name==='Fifty wins').earned,false)
});

test('anonymous auth sessions cannot activate the signed-in profile',async()=>{
 const {nodes,changes}=harness(config,null,{},async()=>({data:{session:{user:{id:'guest-session',is_anonymous:true}}}}));
 await new Promise(r=>setImmediate(r));assert.deepEqual(changes,[]);assert.equal(nodes.get('accountButton').textContent,'Sign in');
});
