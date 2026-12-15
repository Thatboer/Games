const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');const p=path.join(root,url.pathname==='/'?'index.html':url.pathname.slice(1));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}res.setHeader('Content-Type',types[path.extname(p)]||'text/plain');res.end(data)})});
(async()=>{let browser;try{
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});fs.mkdirSync(path.join(root,'browser-screenshots'),{recursive:true});
const ids=['classic','ultimate','connect','gomoku','dots','reversi','checkers','chess','battleship','pong','snake','draw','golf','reaction','uno'];
for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:740},{width:430,height:932},{width:844,height:390},{width:912,height:420},{width:1366,height:768},{width:1920,height:1080}]){
const context=await browser.newContext({serviceWorkers:'block',viewport,hasTouch:viewport.width<700,isMobile:viewport.width<700,deviceScaleFactor:1});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js',r=>r.fulfill({path:path.join(path.dirname(require.resolve('chess.js')),'../esm/chess.js'),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
await page.route('**/vendor/peerjs.min.js',r=>r.abort());
await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm',r=>r.abort());
await page.goto(url,{waitUntil:'load'});await page.locator('#catalog .tile').first().waitFor();assert.equal(await page.locator('#catalog .tile').count(),15);
const connectCoreCheck=await page.evaluate(()=>{const s=Arcade.fresh('connect');s.round='browser-core-check';for(let n=0;n<3;n++){if(!Arcade.apply(s,1,{i:0})||!Arcade.apply(s,2,{i:1}))return false}return typeof ConnectFourCore.drop==='function'&&Arcade.apply(s,1,{i:0})&&s.winner===1&&Arcade.validView(Arcade.view(s,2))});assert.equal(connectCoreCheck,true,'strict Connect Four core is loaded and used by the browser adapter');const classicCoreCheck=await page.evaluate(()=>{const s=Arcade.fresh('classic');s.round='browser-classic-core-check';for(const [p,i] of [[1,0],[2,3],[1,1],[2,4],[1,2]])if(!Arcade.apply(s,p,{b:0,i}))return false;return typeof ClassicCore.rules.apply==='function'&&s.winner===1&&Arcade.validView(Arcade.view(s,2))});assert.equal(classicCoreCheck,true,'strict Classic Tic-Tac-Toe core is loaded and used by the browser adapter');const gomokuCoreCheck=await page.evaluate(()=>{const s=Arcade.fresh('gomoku');s.round='browser-gomoku-core-check';for(let n=0;n<4;n++){if(!Arcade.apply(s,1,{i:105+n})||!Arcade.apply(s,2,{i:120+n}))return false}return typeof GomokuCore.rules.apply==='function'&&Arcade.apply(s,1,{i:109})&&s.winner===1&&Arcade.validView(Arcade.view(s,2))});assert.equal(gomokuCoreCheck,true,'strict Gomoku core is loaded and used by the browser adapter');const reversiCoreCheck=await page.evaluate(()=>{const s=Arcade.fresh('reversi');s.round='browser-reversi-core-check';return JSON.stringify(ReversiCore.legalCells(s.a,1))===JSON.stringify([19,26,37,44])&&Arcade.apply(s,1,{i:19})&&s.a[27]===1&&Arcade.validView(Arcade.view(s,2))});assert.equal(reversiCoreCheck,true,'strict Reversi core is loaded and used by the browser adapter');const ultimateCoreCheck=await page.evaluate(()=>{const s=Arcade.fresh('ultimate');s.round='browser-ultimate-core-check';return Arcade.apply(s,1,{b:0,i:4})&&s.target===4&&Arcade.apply(s,2,{b:4,i:0})&&s.target===0&&typeof UltimateCore.rules.apply==='function'&&Arcade.validView(Arcade.view(s,1))});assert.equal(ultimateCoreCheck,true,'strict Ultimate Tic-Tac-Toe core is loaded and used by the browser adapter');const dotsCoreCheck=await page.evaluate(()=>{const s=Arcade.fresh('dots');s.round='browser-dots-core-check';return typeof DotsCore.rules.apply==='function'&&Arcade.apply(s,1,{axis:'h',i:0})&&s.turn===2&&Arcade.validView(Arcade.view(s,2))});assert.equal(dotsCoreCheck,true,'strict Dots & Boxes core is loaded and used by the browser adapter');const checkersCoreCheck=await page.evaluate(()=>{const s=Arcade.fresh('checkers');s.round='browser-checkers-core-check';const move=CheckersCore.legalMoves(s.a,1)[0];return typeof CheckersCore.rules.apply==='function'&&Arcade.apply(s,1,{i:move.from,j:move.to})&&s.turn===2&&Arcade.validView(Arcade.view(s,2))});assert.equal(checkersCoreCheck,true,'strict Checkers core is loaded and used by the browser adapter');
const noOverflow=async label=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' horizontal overflow '+viewport.width);
const fitsGame=async label=>{const violations=await page.evaluate(()=>{const errors=[];const game=document.getElementById('game'),surface=document.getElementById('surface');const r=surface.getBoundingClientRect();if(document.documentElement.scrollHeight>innerHeight+1)errors.push('document scroll');if(game.getBoundingClientRect().bottom>innerHeight+1)errors.push('game outside screen');if(surface.scrollHeight>surface.clientHeight+2)errors.push('surface overflow '+surface.scrollHeight+'/'+surface.clientHeight);for(const e of surface.querySelectorAll('button:not([hidden]),canvas,select,input,.fleet-grid,.promotion-control')){if(!e.getClientRects().length)continue;const b=e.getBoundingClientRect();if(b.height&&b.width&&(b.top<r.top-2||b.bottom>r.bottom+2||b.left<r.left-2||b.right>r.right+2))errors.push((e.id||e.className||e.tagName)+' outside stage');}return errors.slice(0,6)});assert.deepEqual(violations,[],label+' '+viewport.width+'x'+viewport.height)};
if(viewport.width===1440){
 await page.evaluate(()=>{
  const trace=window.testArcadeAudio={frequencies:[],stoppedEarly:0};
  const create=AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator=function(){
   const node=create.call(this),start=node.start.bind(node),stop=node.stop.bind(node);
   node.start=(...args)=>{trace.frequencies.push(node.frequency.value);return start(...args)};
   node.stop=(...args)=>{if(args.length===0)trace.stoppedEarly++;return stop(...args)};
   return node;
  };
 });
 await page.locator('#playSettings summary').first().click();
 await page.locator('#ambientMusic').selectOption('on');
 await page.waitForFunction(()=>window.testArcadeAudio.frequencies.length>=3);
 assert.deepEqual(await page.evaluate(()=>window.testArcadeAudio.frequencies.slice(0,3)),[Math.fround(130.81),196,Math.fround(261.63)]);
 await page.locator('#ambientMusic').selectOption('off');
 await page.waitForFunction(()=>window.testArcadeAudio.stoppedEarly>=3);
 assert.equal(await page.evaluate(()=>localStorage.getItem('boer.arcade.ambient')),'off');
 await page.locator('#playSettings summary').first().click();
 await page.locator('label.sound-toggle').click();
 await page.waitForFunction(()=>window.testArcadeAudio.frequencies.includes(523.25));
 await page.locator('label.sound-toggle').click();
}
if(viewport.width===390){
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.keyboard.press('Tab');
 assert.equal(await page.evaluate(()=>document.activeElement?.className),'arcade-skip');
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'arcadeMain');
 await page.locator('#mobileGames').click();
 assert.equal(await page.evaluate(()=>navScrollBehavior()),'instant');
 assert.equal(await page.locator('#filters [data-category=all]').getAttribute('aria-pressed'),'true');
 await page.locator('#mobileHome').click();
 assert.equal(await page.evaluate(()=>scrollY),0);
 await page.emulateMedia({reducedMotion:'no-preference'});
}
await noOverflow('home');assert.ok(await page.evaluate(()=>{const a=document.querySelector('.featured-copy').getBoundingClientRect(),b=document.querySelector('#featuredArt').getBoundingClientRect();return a.right<=b.left+2||a.bottom<=b.top+2||b.bottom<=a.top+2}),'featured art does not overlap its copy');assert.ok(await page.evaluate(()=>{const f=document.getElementById('filters').getBoundingClientRect();return [...document.querySelectorAll('#filters button')].every(e=>{const b=e.getBoundingClientRect();return b.left>=f.left-1&&b.right<=f.right+1&&b.bottom<=f.bottom+1})}),'all filter buttons fit');assert.equal(await page.locator('#catalog .tile-art svg').count(),15);assert.ok(await page.evaluate(()=>{const ids=[...document.querySelectorAll('svg [id]')].map(e=>e.id);return ids.length>=15&&new Set(ids).size===ids.length}),'unique SVG gradient/pattern IDs');assert.equal(await page.locator('#catalog .tile-modes').count(),15);assert.equal(await page.locator('#careerPlayed').textContent(),'0');assert.equal(await page.locator('#careerWinRate').textContent(),'N/A');assert.equal(await page.title(),'Boer Arcade');assert.equal(await page.locator('.boer-intro h1').textContent(),'Boer Arcade');await page.waitForFunction(()=>{const img=document.querySelector('.boer-hero-mark');return img.complete&&img.naturalWidth>0});assert.equal(await page.locator('.brand .boer-mark').count(),1);await page.waitForFunction(()=>{const img=document.querySelector('.brand .boer-mark');return img.complete&&img.naturalWidth>0});assert.equal(await page.locator('link[rel=icon]').getAttribute('href'),'boer-logo.svg?v=2');await page.locator('#code').fill('BAD');await page.locator('#join').click();assert.match(await page.locator('#homeMessage').textContent(),/6-character/);await page.locator('#code').fill('');await page.locator('#accountButton').click();await page.locator('#accountDialog[open]').waitFor();assert.ok(await page.locator('#emailLogin').isDisabled());await page.waitForFunction(()=>document.getElementById('accountNotice').textContent.includes('unavailable'));assert.equal(await page.locator('#accountForm').isVisible(),false);assert.ok(await page.locator('#googleLogin').isDisabled());await page.getByRole('button',{name:'Continue as guest',exact:true}).click();assert.equal(await page.locator('#accountDialog[open]').count(),0);
await page.unroute('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm');
await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm',r=>r.fulfill({contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:"export function createClient(){return {auth:{onAuthStateChange(){},getSession:async()=>({data:{session:null}}),signInWithOAuth:async options=>{window.testOAuth=options;return {error:null}}}}}"}));
await page.route('**/auth/v1/settings',r=>r.fulfill({contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'apikey'},body:JSON.stringify({external:{google:true,github:true}})}));
await page.reload({waitUntil:'load'});await page.locator('#accountButton').click();await page.waitForFunction(()=>!document.getElementById('googleLogin').disabled&&!document.getElementById('githubLogin').disabled);assert.equal(await page.locator('#accountForm').isVisible(),false);assert.equal(await page.locator('#socialNotice').isVisible(),false);assert.equal(await page.locator('#accountPassword').isVisible(),false);await noOverflow('account');assert.ok(await page.locator('#accountDialog').evaluate(e=>e.scrollHeight<=e.clientHeight+1),'compact dialog should fit viewport');await page.screenshot({path:path.join(root,'browser-screenshots','account-'+viewport.width+'.png'),animations:'disabled'});await page.getByRole('button',{name:'Continue with Google',exact:true}).click();assert.deepEqual(await page.evaluate(()=>window.testOAuth),{provider:'google',options:{redirectTo:'https://thatboer.github.io/Games/'}});await page.getByRole('button',{name:'Continue with GitHub',exact:true}).click();assert.equal(await page.evaluate(()=>window.testOAuth.provider),'github');await page.locator('#emailOptions summary').click();assert.ok(await page.locator('#accountPassword').isVisible());await page.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await page.locator('#accountDialog[open]').count(),0);await page.screenshot({path:path.join(root,'browser-screenshots','home-'+viewport.width+'.png'),fullPage:true,animations:'disabled'});
await page.evaluate(()=>startLocal('classic','local'));assert.equal(await page.locator('#playAgain').isVisible(),false);for(const i of [0,3,1,4,2])await page.locator('.classic .cell').nth(i).click();await page.getByRole('button',{name:'New Game',exact:true}).waitFor();await fitsGame('round result');assert.equal(await page.locator('#roundResult').textContent(),'Player 1 wins');const boardBox=await page.locator('#surface').boundingBox(),resultBox=await page.locator('.round-result').boundingBox();assert.ok(Math.abs(boardBox.x+boardBox.width/2-resultBox.x-resultBox.width/2)<3,'result centered horizontally');assert.ok(Math.abs(boardBox.y+boardBox.height/2-resultBox.y-resultBox.height/2)<3,'result centered vertically');assert.equal(await page.locator('#session1').textContent(),'1');const previousRound=await page.evaluate(()=>state.round);await page.getByRole('button',{name:'New Game',exact:true}).click();assert.equal(await page.locator('#playAgain').isVisible(),false);assert.equal(await page.locator('#session1').textContent(),'1');assert.ok(await page.evaluate(r=>state.round!==r&&!state.winner&&state.boards[0].every(x=>!x),previousRound));await page.locator('#back').click();
for(let n=0;n<ids.length;n++){const id=ids[n];await page.locator('#catalog .tile').nth(n).click();assert.equal(await page.locator('#surface').getAttribute('data-game'),id);await noOverflow(id);await fitsGame(id);
if(id==='uno'){await page.locator('#unoSeats').selectOption('6');assert.equal(await page.locator('.uno-seat').count(),6);assert.equal(await page.locator('.uno-hand .uno-card').count(),6);assert.ok(await page.evaluate(()=>state.players===6&&shown.hands.filter(Boolean).length===1&&shown.deck===null));await fitsGame('six-player card table');await page.screenshot({path:path.join(root,'browser-screenshots','uno-six-'+viewport.width+'.png'),animations:'disabled'});await page.getByRole('button',{name:'Next cards',exact:true}).click();assert.equal(await page.locator('.uno-hand .uno-card').count(),1);await page.getByRole('button',{name:'Draw card',exact:true}).click();await fitsGame('drawn card');await page.locator('#unoSeats').selectOption('2');await fitsGame('two-player card table');}
if(id==='chess'){await page.locator('.board-piece svg').first().waitFor();assert.equal(await page.locator('.board-piece svg').count(),32);await page.getByRole('button',{name:'e2 white pawn',exact:true}).click();assert.equal(await page.locator('.chess-board .legal').count(),2);await page.getByRole('button',{name:'e4 empty',exact:true}).click();await page.waitForFunction(()=>state.history.length>=2);assert.equal(await page.evaluate(()=>state.history[0]),'e4')}
if(id==='battleship'){assert.equal(await page.locator('.fleet-ship').count(),5);assert.deepEqual(await page.locator('.fleet-col').allTextContents(),Array.from({length:10},(_,i)=>String(i+1)));assert.deepEqual(await page.locator('.fleet-row').allTextContents(),'ABCDEFGHIJ'.split(''));assert.equal(await page.locator('.fleet-cell').count(),100);const target=await page.evaluate(()=>{for(const ship of state.placements[0])for(let row=0;row<A.FLEET_SIZE;row++)for(let col=0;col<A.FLEET_SIZE;col++){if(row===ship.row&&col===ship.col)continue;const next=state.placements[0].map(x=>x.id===ship.id?{...x,row,col}:x);if(A.fleetGrid(next)&&!state.fleets[0][row*A.FLEET_SIZE+col])return {id:ship.id,name:ship.name,row,col}}return null});assert.ok(target);await page.locator('.fleet-manifest-item').filter({hasText:target.name}).click();await page.locator('.fleet-cell').nth(target.row*10+target.col).click();assert.ok(await page.evaluate(t=>state.placements[0].some(s=>s.id===t.id&&s.row===t.row&&s.col===t.col),target));if(viewport.width===1440){
const move=await page.evaluate(()=>{for(const ship of state.placements[0])for(let row=0;row<A.FLEET_SIZE;row++)for(let col=0;col<A.FLEET_SIZE;col++){if(row===ship.row&&col===ship.col)continue;const next=state.placements[0].map(x=>x.id===ship.id?{...x,row,col}:x);if(A.fleetGrid(next)&&!state.fleets[0][row*A.FLEET_SIZE+col])return {id:ship.id,name:ship.name,len:ship.len,row,col,fromRow:ship.row,fromCol:ship.col}}return null});assert.ok(move);
const board=await page.locator('.fleet-grid').boundingBox();const x=board.x+(move.fromCol+.5)*board.width/10,y=board.y+(move.fromRow+.5)*board.height/10;
await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(board.x+(move.col+.5)*board.width/10,board.y+(move.row+.5)*board.height/10,{steps:8});await page.mouse.up();
assert.ok(await page.evaluate(t=>state.placements[0].some(s=>s.id===t.id&&s.row===t.row&&s.col===t.col),move),'pointer dragging updates fleet');
}
await page.screenshot({path:path.join(root,'browser-screenshots','fleet-setup-'+viewport.width+'.png'),fullPage:true,animations:'disabled'});await page.getByRole('button',{name:'Lock fleet',exact:true}).click();assert.equal(await page.locator('.fleet-battle .fleet-panel').count(),2);assert.equal(await page.locator('.fleet-panel[data-fleet=own] .fleet-ship').count(),5);assert.equal(await page.locator('.fleet-panel[data-fleet=target] .fleet-ship').count(),0);assert.equal(await page.locator('.fleet-legend').count(),1);await page.locator('.fleet-panel[data-fleet=target]').getByRole('button',{name:'A1',exact:true}).click();await page.waitForFunction(()=>state.shots[1].some(Boolean));await noOverflow('battle');await fitsGame('battle');}
if(['classic','ultimate','connect','reversi','checkers','chess','battleship','pong','snake','golf'].includes(id))await page.screenshot({path:path.join(root,'browser-screenshots',id+'-'+viewport.width+'.png'),fullPage:true,animations:'disabled'});
await page.locator('#back').click();await page.locator('#catalog .tile').first().waitFor();}
await page.evaluate(()=>startLocal('snake','local'));await page.locator('#specialControls').getByRole('button',{name:'Start',exact:true}).click();await fitsGame('snake local controls');await page.locator('#back').click();await page.evaluate(()=>{startLocal('battleship','solo');role='host';room='K7M2QX';ready=true;msg('Connected · You are Player 1');render()});await fitsGame('online fleet setup');await page.locator('#back').click();assert.deepEqual(errors,[]);console.log('Passed all 15 game launches at '+viewport.width+'px, including legal chess moves and fleet placement.');
if([320,390,844,1440].includes(viewport.width)){
 await page.locator('[data-open-social="shop"]').click();
 await page.locator('#socialDialog[open]').waitFor();
 assert.ok(await page.locator('#socialBody').getByRole('button',{name:'Sign in',exact:true}).isVisible());
 await page.locator('#closeSocial').click();
 const extraCosmetics=viewport.width===1440?[
  ['clothing','clothing-bomber','Violet bomber'],
  ['table','table-carbon','Carbon table'],
  ['board','board-marble','Marble board'],
  ['room','room-aurora','Aurora wall'],
  ['background','background-nebula','Nebula profile'],
  ['title','title-strategist','Strategist'],
  ['victory','victory-comet','Comet victory']
 ]:[];
 await page.evaluate(extraCosmetics=>{
  let coins=100,daily=true,theme='violet',owned=false,avatar='springbok',equipped={},presence=false,partyInvites=false,friendsData=[];
  window.testSocialCalls=[];window.testSetFriends=rows=>{friendsData=rows};
  const items=()=>[{id:'violet',kind:'theme',name:'Electric Violet',price:0,owned:true},{id:'ocean',kind:'theme',name:'Ocean Blue',price:100,owned},{id:'springbok',kind:'avatar',name:'Springbok',price:0,owned:true},{id:'card-default',kind:'card',name:'Standard cards',price:0,owned:true},{id:'card-prism',kind:'card',name:'Prism foil',price:0,owned:true},...extraCosmetics.map(([kind,id,name])=>({kind,id,name,price:0,owned:true}))];
  const shop=()=>({coins,dailyAvailable:daily,theme,avatar,equipped,items:items()});
  let current=null;
  window.arcadeSocialRequest=async(op,args={})=>{
   window.testSocialCalls.push({op,args});
   if(op==='shop')return shop();
   if(op==='daily'){if(daily){daily=false;coins+=50}return shop()}
   if(op==='buy'){if(!owned){coins-=100;owned=true}return shop()}
   if(op==='equip'){if(owned&&args.item==='ocean')theme='ocean';const cosmetic=items().find(item=>item.id===args.item&&item.owned);if(cosmetic&&cosmetic.kind!=='theme'&&cosmetic.kind!=='avatar')equipped[cosmetic.kind]=cosmetic.id;return shop()}
   if(op==='profile'){window.testProfileReads=(window.testProfileReads||0)+1;return {alias:'Player-Test',coins,theme,avatar,equipped,presence,partyInvites,leaderboard:false,ratings:[]}}
   if(op==='social_privacy'){
    if(window.testDeferPrivacy)await new Promise(resolve=>window.testReleasePrivacy=resolve);
    presence=args.presence;partyInvites=args.partyInvites;return {ok:true}
   }
   if(op==='friends')return friendsData;
   if(op==='history'||op==='leaderboard'||op==='blocked'||op==='party_inbox')return [];
   if(op==='status')return {match:current};
   if(op==='queue'){current={id:'mock-match',game:'classic',board:Array(9).fill(0),winner:0,turn:1,seat:1,rev:0,rated:true,delta:0,opponent:'Player-Example'};return {match:current}}
   if(op==='move'){current.board[args.index]=1;current.turn=2;current.rev++;return {match:current}}
   return {ok:true}
  };
  window.arcadeSocialAccount(true)
 },extraCosmetics);
 await page.locator('[data-open-social="shop"]').click();
 await page.getByRole('button',{name:'Claim 50 free coins',exact:true}).click();
 await page.getByRole('button',{name:'Daily reward collected',exact:true}).waitFor();
 assert.ok(await page.getByRole('button',{name:'Daily reward collected',exact:true}).isDisabled());
 const ocean=page.locator('.social-item').filter({hasText:'Ocean Blue'});
 await page.getByRole('combobox',{name:'Shop inventory filter'}).selectOption('locked');assert.ok(await ocean.isVisible());
 await page.getByRole('combobox',{name:'Shop inventory filter'}).selectOption('owned');assert.equal(await ocean.count(),0);
 await page.getByRole('combobox',{name:'Shop inventory filter'}).selectOption('all');assert.equal(await ocean.locator('.social-theme-preview .sample-board i').count(),9);
 await ocean.getByRole('button',{name:'Unlock',exact:true}).click();
 await ocean.getByRole('button',{name:'Equip',exact:true}).click();
 await page.waitForFunction(()=>document.documentElement.dataset.arcadeTheme==='ocean');
 assert.equal(await page.locator('#socialBalance').textContent(),'50 coins');
 await page.locator('.social-item').filter({hasText:'Prism foil'}).getByRole('button',{name:'Equip',exact:true}).click();await page.waitForFunction(()=>document.documentElement.dataset.cosmeticCard==='card-prism');
 for(const [kind,id] of extraCosmetics){
  const item=page.locator('.social-item').filter({has:page.locator('.cosmetic-shop-preview[data-item="'+id+'"]')});
  assert.equal(await item.count(),1);
  await item.getByRole('button',{name:'Equip',exact:true}).click();
  await page.waitForFunction(([kind,id])=>document.documentElement.getAttribute('data-cosmetic-'+kind)===id,[kind,id]);
 }
 assert.ok(await page.locator('#socialDialog').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'shop fits width');
 await page.screenshot({path:path.join(root,'browser-screenshots','shop-'+viewport.width+'.png'),animations:'disabled'});
 await page.locator('[data-social-tab="profile"]').click();await page.getByText('Player-Test',{exact:true}).waitFor();
 if(extraCosmetics.length){
  assert.equal(await page.locator('.cosmetic-profile-title').textContent(),'Strategist');
  assert.match(await page.locator('.cosmetic-profile').evaluate(el=>getComputedStyle(el).backgroundImage),/radial-gradient/);
 }
 await page.getByText('Privacy settings',{exact:true}).waitFor();assert.equal(await page.getByLabel('Allow party invitations from friends').isChecked(),false);
 if(viewport.width===1440){
  const activity=page.getByLabel('Show recent activity to friends');
  assert.equal(await activity.isChecked(),false);
  await activity.check();
  await page.getByRole('button',{name:'Save privacy settings',exact:true}).click();
  await page.getByText('Privacy saved.',{exact:true}).waitFor();
  assert.ok(await activity.isChecked());
  await page.evaluate(()=>{window.testDeferPrivacy=true});
  await activity.uncheck();
  await page.getByRole('button',{name:'Save privacy settings',exact:true}).click();
  await page.waitForFunction(()=>typeof window.testReleasePrivacy==='function');
  await page.locator('[data-social-tab="shop"]').click();
  const reads=await page.evaluate(async()=>{
   const before=window.testProfileReads;
   window.testReleasePrivacy();
   await new Promise(resolve=>setTimeout(resolve,0));
   return {before,after:window.testProfileReads};
  });
  assert.equal(reads.before,reads.after,'Leaving a tab cancels stale profile refresh');
  assert.equal(await page.getByText('Privacy saved.',{exact:true}).count(),0);
 }
 await page.locator('[data-social-tab="friends"]').click();await page.getByText('No friends added yet.',{exact:true}).waitFor();await page.getByText('No pending invitations.',{exact:true}).waitFor();await page.getByText('No blocked accounts.',{exact:true}).waitFor();
 if(viewport.width===1440){
  await page.evaluate(()=>window.testSetFriends([{id:'friend-a',alias:'Avery',recentlyActive:true,acceptsParty:true},{id:'friend-b',alias:'Berto',recentlyActive:false,acceptsParty:false}]));
  await page.evaluate(()=>window.arcadeInviteFriends('K7M2QX'));
  const entries=page.locator('.social-friend-entries > *');await page.getByRole('button',{name:'Invite to party',exact:true}).waitFor();assert.equal(await entries.count(),2);
  await page.getByLabel('Filter your friends').fill('bert');assert.equal(await entries.evaluateAll(items=>items.filter(item=>!item.hidden).length),1);assert.equal(await entries.nth(0).isVisible(),false);assert.equal(await entries.nth(1).isVisible(),true);
  await page.getByLabel('Filter your friends').fill('');await page.getByRole('button',{name:'Invite to party',exact:true}).click();await page.getByText('Private party invitation sent.',{exact:true}).waitFor();
  assert.ok(await page.evaluate(()=>window.testSocialCalls.some(call=>call.op==='party_send'&&call.args.code==='K7M2QX')),'saved-friend party invite carries the active room code');
 }
 await page.locator('[data-social-tab="ranked"]').click();await page.getByRole('combobox',{name:'Match mode'}).selectOption('casual');await page.getByRole('button',{name:'Find match',exact:true}).click();
 await page.getByRole('button',{name:'Square 1',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.rank-square')?.dataset.player==='1');
 assert.ok(await page.getByRole('button',{name:'Square 2',exact:true}).isDisabled());
 if(viewport.width===1440){
  await page.evaluate(()=>new Promise(resolve=>{
   document.getElementById('socialDialog').addEventListener('close',()=>resolve(),{once:true});
   document.getElementById('closeSocial').click();
  }));
  await page.evaluate(()=>{
   window.arcadeSocialAccount(false);
   window.arcadeSocialAccount(true);
   const original=window.arcadeSocialRequest;
   const race=window.testQueueRace={events:[],active:false,closed:false,release:null};
   document.getElementById('socialDialog').addEventListener('close',()=>{race.closed=true},{once:true});
   window.arcadeSocialRequest=async(op,args)=>{
    if(op==='status')return {match:null};
    if(op==='queue'){
     race.events.push('queue');
     await new Promise(resolve=>{race.release=resolve});
     race.active=true;race.events.push('inserted');
     return {waiting:true};
    }
    if(op==='cancel'){race.active=false;race.events.push('cancel');return {ok:true}}
    return original(op,args);
   };
  });
  await page.locator('[data-open-social="ranked"]').click();
  await page.getByRole('button',{name:'Find match',exact:true}).click();
  await page.waitForFunction(()=>window.testQueueRace.release!==null);
  await page.locator('#closeSocial').click();
  await page.waitForFunction(()=>window.testQueueRace.closed);
  await page.evaluate(()=>window.testQueueRace.release());
  await page.waitForFunction(()=>window.testQueueRace.events.length===3);
  assert.deepEqual(await page.evaluate(()=>({events:window.testQueueRace.events,active:window.testQueueRace.active})),{events:['queue','inserted','cancel'],active:false},'closing matchmaking removes the search after an outstanding queue request');
 }else await page.locator('#closeSocial').click();
 await page.evaluate(()=>window.arcadeSocialAccount(false));assert.equal(await page.locator('html').getAttribute('data-arcade-theme'),'violet');
 for(const [kind] of [['card'],...extraCosmetics])assert.equal(await page.locator('html').getAttribute('data-cosmetic-'+kind),kind+'-default');
 assert.deepEqual(errors,[]);console.log('Account shop, daily, theme, private profile and ranked UI passed at '+viewport.width+'px (mock RPC).');
}
await context.close();
}
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});

