const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.join(root,u.pathname==='/'?'index.html':u.pathname.slice(1));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}res.setHeader('Content-Type',types[path.extname(p)]||'text/plain');res.end(data)})});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 fs.mkdirSync(path.join(root,'browser-screenshots'),{recursive:true});
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:740},{width:844,height:390}]){
 const c=await browser.newContext({serviceWorkers:'block',viewport,deviceScaleFactor:1});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',r=>{const file=path.basename(new URL(r.request().url()).pathname);return r.fulfill({path:path.join(path.dirname(require.resolve('three')),file),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
 await p.route('**/vendor/peerjs.min.js',r=>r.abort());
 await p.route('https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js',r=>r.fulfill({path:path.join(path.dirname(require.resolve('chess.js')),'../esm/chess.js'),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
 await p.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/+esm',r=>r.abort());
 await p.goto(url);await p.locator('#catalog .tile').first().waitFor();
 await p.getByRole('button',{name:'3D games',exact:true}).click();assert.equal(await p.locator('#catalog .tile').count(),15);assert.equal(await p.locator('#catalog .three-chip').count(),15);await p.getByRole('button',{name:'All games',exact:true}).click();assert.equal(await p.locator('#catalog .tile').count(),15);
 const fit=async label=>{const result=await p.evaluate(()=>{const root=document.getElementById('surface'),r=root.getBoundingClientRect(),canvas=root.querySelector('canvas');return {width:document.documentElement.scrollWidth,viewportWidth:innerWidth,height:document.documentElement.scrollHeight,viewportHeight:innerHeight,rootHeight:root.clientHeight,scroll:root.scrollHeight,canvas:canvas&&[canvas.clientWidth,canvas.clientHeight],outside:[...root.querySelectorAll('button,select,canvas')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&(b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2)}).map(e=>e.textContent||e.className)}});assert.ok(result.width<=result.viewportWidth+1&&result.height<=result.viewportHeight+1&&result.scroll<=result.rootHeight+2&&result.canvas?.[0]>50&&result.canvas?.[1]>50&&result.outside.length===0,label+': '+JSON.stringify(result))};
 await p.evaluate(()=>startLocal('connect','local'));
 await p.locator('#view3D').click();await p.locator('.arcade-three-canvas').waitFor({timeout:20000});
 await fit('connect '+viewport.width);
 const dimensions=await p.evaluate(()=>{const c=document.querySelector('.arcade-three-canvas').getBoundingClientRect(),s=document.getElementById('surface').getBoundingClientRect();return {canvasWidth:c.width,canvasHeight:c.height,surfaceWidth:s.width,viewHeight:innerHeight,viewWidth:innerWidth}});
 assert.ok(dimensions.canvasWidth>=dimensions.surfaceWidth*.88,'expanded canvas width '+JSON.stringify(dimensions));
 assert.ok(dimensions.canvasHeight>=dimensions.viewHeight*(viewport.width===1440?.72:viewport.width>viewport.height?.55:.42),'expanded canvas height '+JSON.stringify(dimensions));
 console.log('Expanded 3D viewport '+viewport.width+'x'+viewport.height+': '+Math.round(dimensions.canvasWidth)+'x'+Math.round(dimensions.canvasHeight));
 for(const i of [0,1,0,1,0,1,0])await p.getByRole('button',{name:'Drop in column '+(i+1),exact:true}).click();
 await p.locator('#roundActions:not([hidden])').waitFor();assert.equal(await p.evaluate(()=>state.winner),1);
 if(viewport.width===1440){
  assert.equal(await p.locator('#resultParticles span').count(),12);
  assert.ok(await p.locator('#resultParticles').isVisible());
  await p.emulateMedia({reducedMotion:'reduce'});assert.equal(await p.locator('#resultParticles').isVisible(),false);
  await p.emulateMedia({reducedMotion:'no-preference'});
 }
 await p.locator('#playAgain').click();await p.locator('.arcade-three-canvas').waitFor();assert.equal(await p.evaluate(()=>state.a.every(x=>x===0)),true);
 await p.getByRole('button',{name:'Drop in column 4',exact:true}).click();await p.getByRole('button',{name:'Drop in column 5',exact:true}).click();
 if(viewport.width===1440){
  const started=await p.evaluate(()=>{document.querySelector('[aria-label="Change 3D camera angle"]').click();return document.querySelector('.arcade-three-canvas').dataset.cameraMoving});
  assert.equal(started,'true');await p.waitForFunction(()=>document.querySelector('.arcade-three-canvas')?.dataset.cameraMoving==='false');
  await p.emulateMedia({reducedMotion:'reduce'});
  const quiet=await p.evaluate(()=>{document.querySelector('[aria-label="Change 3D camera angle"]').click();return document.querySelector('.arcade-three-canvas').dataset.cameraMoving});
  assert.equal(quiet,'false');await p.emulateMedia({reducedMotion:'no-preference'});
 }else await p.getByRole('button',{name:'Change 3D camera angle'}).click();
 const quality=p.getByRole('combobox',{name:'3D graphics quality'});
 if(viewport.width===1440){
  for(const [preset,shadows] of [['high','512'],['ultra','1024']]){
   await quality.selectOption(preset);
   assert.equal(await p.locator('.arcade-three-canvas').getAttribute('data-shadows'),shadows);
  }
 }
 if(viewport.width===1440){await quality.selectOption('auto');assert.ok(['low','medium','high'].includes(await p.locator('.arcade-three-canvas').getAttribute('data-effective-quality')))}
 await quality.selectOption('low');
 assert.equal(await p.locator('.arcade-three-canvas').getAttribute('data-shadows'),'off');await p.waitForTimeout(500);
 await fit('connect camera '+viewport.width);await p.screenshot({path:path.join(root,'browser-screenshots','3d-connect-'+viewport.width+'.png')});
 if(viewport.width===1440){
  const canvas=p.locator('.arcade-three-canvas');
  const original=await canvas.screenshot();
  await p.evaluate(()=>{
   const previous=window.arcadeCosmetic;
   window.testPreviousCosmetic=previous;
   window.arcadeCosmetic=kind=>kind==='board'?'board-marble':previous?.(kind);
   render();
  });
  const marble=await canvas.screenshot({path:path.join(root,'browser-screenshots','3d-connect-marble-1440.png')});
  assert.ok(!original.equals(marble),'Equipped marble colors reach the visible 3D board');
  await p.evaluate(()=>{window.arcadeCosmetic=window.testPreviousCosmetic;delete window.testPreviousCosmetic;render()});
 }
 await p.locator('#view3D').click();await p.locator('.connect').waitFor();assert.equal(await p.locator('.arcade-three-canvas').count(),0);
 await p.locator('#back').click();
 await p.evaluate(()=>startLocal('battleship','solo'));await p.locator('#view3D').click();await p.locator('.arcade-three-canvas').waitFor();await fit('fleet setup '+viewport.width);
 const target=await p.evaluate(()=>{for(const ship of state.placements[0])for(let row=0;row<A.FLEET_SIZE;row++)for(let col=0;col<A.FLEET_SIZE;col++){if(row===ship.row&&col===ship.col)continue;const next=state.placements[0].map(x=>x.id===ship.id?{...x,row,col}:x);if(A.fleetGrid(next)&&!state.fleets[0][row*A.FLEET_SIZE+col])return {id:ship.id,name:ship.name,row,col}}return null});assert.ok(target);
 const manifest=p.locator('.fleet-manifest-item').filter({hasText:target.name});
 await manifest.click();assert.equal(await manifest.getAttribute('aria-pressed'),'true','Fleet selection at '+viewport.width);
 const row=p.getByRole('combobox',{name:'Fleet row'}),col=p.getByRole('combobox',{name:'Fleet column'});
 // Playwright string matching can select a label rather than a value (e.g. label 4 has value 3).
 await row.selectOption({value:String(target.row)});await col.selectOption({value:String(target.col)});
 assert.equal(await row.inputValue(),String(target.row),'Fleet row selection');assert.equal(await col.inputValue(),String(target.col),'Fleet column selection');
 await p.evaluate(()=>render());
 assert.equal(await row.inputValue(),String(target.row),'Fleet row survives rerender');
 assert.equal(await col.inputValue(),String(target.col),'Fleet column survives rerender');
 await p.getByRole('button',{name:'Place',exact:true}).click();
 const placement=await p.evaluate(t=>({ship:state.placements[0].find(s=>s.id===t.id),selected:battleSelected,direction:battleDir,error:battleError}),target);
 assert.ok(placement.ship.row===target.row&&placement.ship.col===target.col,'Fleet placement at '+viewport.width+': '+JSON.stringify({target,placement}));
 await p.screenshot({path:path.join(root,'browser-screenshots','3d-fleet-setup-'+viewport.width+'.png')});
 await p.getByRole('button',{name:'Lock fleet',exact:true}).click();await p.getByRole('button',{name:'Select target',exact:true}).waitFor();await fit('fleet battle '+viewport.width);
 assert.equal(await p.evaluate(()=>shown.placements[1]),null);await p.getByRole('button',{name:'Select target',exact:true}).click();
 await p.waitForFunction(()=>state.shots[0][0]!==0);await p.screenshot({path:path.join(root,'browser-screenshots','3d-fleet-battle-'+viewport.width+'.png')});
 await p.locator('#view3D').click();await p.locator('.fleet-battle').waitFor();assert.equal(await p.locator('.arcade-three-canvas').count(),0);
 await p.locator('#back').click();
 const square=p.getByRole('combobox',{name:'3D board square'});
 const choose=async i=>{await square.selectOption({value:String(i)});await p.getByRole('button',{name:'Select square',exact:true}).click()};
 await p.evaluate(()=>startLocal('classic','local'));await p.locator('#view3D').click();await p.locator('.arcade-three-canvas').waitFor();await fit('classic '+viewport.width);
 // Verify a real raycast, not just the keyboard-accessible coordinate controls.
 const boardCanvas=p.locator('.arcade-three-canvas');const bounds=await boardCanvas.boundingBox();
 await boardCanvas.click({position:{x:bounds.width/2,y:bounds.height/2}});assert.equal(await p.evaluate(()=>state.boards[0][4]),1,'3D center tile pointer picking');
 await p.locator('#newRound').click();assert.equal(await p.evaluate(()=>state.rev),0);
 if(viewport.width===1440){
  const begin=await p.evaluate(()=>{action({b:0,i:0});const d=document.querySelector('.arcade-three-canvas').dataset;return {count:Number(d.animationCount),offset:Number(d.animationOffset),kinds:d.animationKinds}});
  assert.equal(begin.count,1);assert.ok(begin.offset>.4);assert.equal(begin.kinds,'piece');
  await p.waitForFunction(()=>document.querySelector('.arcade-three-canvas')?.dataset.animationCount==='0');
  await p.emulateMedia({reducedMotion:'reduce'});
  const quiet=await p.evaluate(()=>{action({b:0,i:1});return document.querySelector('.arcade-three-canvas').dataset.animationCount});
  assert.equal(quiet,'0');await p.emulateMedia({reducedMotion:'no-preference'});
  await p.locator('#newRound').click();
 }
 for(const i of [0,3,1,4,2])await choose(i);
 assert.equal(await p.evaluate(()=>state.winner),1);await p.locator('#playAgain').click();assert.equal(await p.evaluate(()=>state.boards[0].every(x=>!x)),true);
 await p.getByRole('combobox',{name:'3D table finish'}).selectOption('walnut');assert.equal(await p.evaluate(()=>localStorage.getItem('boer.arcade.3d.finish')),'walnut');
 await p.screenshot({path:path.join(root,'browser-screenshots','3d-classic-'+viewport.width+'.png')});
 await p.evaluate(()=>startLocal('ultimate','local'));await p.locator('.arcade-three-canvas').waitFor();await fit('ultimate '+viewport.width);
 await choose(4);assert.equal(await p.evaluate(()=>state.target),4);assert.equal(await square.locator('option').count(),9);await choose(36);assert.equal(await p.evaluate(()=>state.boards[4][0]),2);
 await p.screenshot({path:path.join(root,'browser-screenshots','3d-ultimate-'+viewport.width+'.png')});
 await p.evaluate(()=>startLocal('checkers','local'));await p.locator('.arcade-three-canvas').waitFor();await fit('checkers '+viewport.width);
 const move=await p.evaluate(()=>A.checkMoves(state.a,1,state.chain)[0]);await choose(move[0]);await choose(move[1]);assert.equal(await p.evaluate(()=>state.rev),1);
 await p.screenshot({path:path.join(root,'browser-screenshots','3d-checkers-'+viewport.width+'.png')});
 await p.evaluate(()=>startLocal('chess','local'));await p.locator('.arcade-three-canvas').waitFor();await fit('chess '+viewport.width);
 await choose(52);
 if(viewport.width===1440){const moving=await p.evaluate(()=>{const select=document.querySelector('[aria-label="3D board square"]');select.value='36';const go=[...document.querySelectorAll('.three-coords button')].find(b=>b.textContent==='Select square');go.click();const d=document.querySelector('.arcade-three-canvas').dataset;return {count:Number(d.animationCount),kinds:d.animationKinds,offset:Number(d.animationOffset)}});assert.equal(moving.kinds,'slide');assert.equal(moving.count,1);assert.ok(moving.offset>1);await p.waitForFunction(()=>document.querySelector('.arcade-three-canvas')?.dataset.animationCount==='0')}
 else await choose(36);assert.equal(await p.evaluate(()=>state.history[0]),'e4');await p.screenshot({path:path.join(root,'browser-screenshots','3d-chess-'+viewport.width+'.png')});
 await p.evaluate(()=>startLocal('gomoku','local'));await p.locator('.arcade-three-canvas').waitFor();await fit('gomoku '+viewport.width);
 for(const i of [0,15,1,16,2,17,3,18,4])await choose(i);
 assert.equal(await p.evaluate(()=>state.winner),1);await p.screenshot({path:path.join(root,'browser-screenshots','3d-gomoku-'+viewport.width+'.png')});
 await p.evaluate(()=>startLocal('reversi','local'));await p.locator('.arcade-three-canvas').waitFor();await fit('reversi '+viewport.width);
 const legal=await p.evaluate(()=>state.a.findIndex((_,i)=>A.flips(state.a,i,1).length));await choose(legal);assert.equal(await p.evaluate(()=>state.a.filter(v=>v===1).length),4);
 await p.screenshot({path:path.join(root,'browser-screenshots','3d-reversi-'+viewport.width+'.png')});
 await p.evaluate(()=>startLocal('dots','local'));await p.locator('.arcade-three-canvas').waitFor();await fit('dots '+viewport.width);
 for(const i of [0,4,5,9])await choose(i);
 assert.equal(await p.evaluate(()=>state.box[0]),2);assert.equal(await p.evaluate(()=>state.score[1]),1);
 const canvas=p.locator('.arcade-three-canvas'),b=await canvas.boundingBox(),rev=await p.evaluate(()=>state.rev);
 await p.mouse.move(b.x+b.width*.5,b.y+b.height*.5);await p.mouse.down();await p.mouse.move(b.x+b.width*.7,b.y+b.height*.6,{steps:6});await p.mouse.up();
 assert.equal(await p.evaluate(()=>state.rev),rev,'Orbit must not make a move');await fit('dots orbit '+viewport.width);
 await p.screenshot({path:path.join(root,'browser-screenshots','3d-dots-'+viewport.width+'.png')});
 if(viewport.width===1440){
  // Synchronous samples capture the start before requestAnimationFrame can advance it.
  const read=()=>{const d=document.querySelector('.arcade-three-canvas').dataset;return {count:Number(d.animationCount),offset:Number(d.animationOffset),kinds:d.animationKinds}};
  const entry=await p.evaluate(()=>{startLocal('uno','solo');const d=document.querySelector('.arcade-three-canvas').dataset;return {count:Number(d.animationCount),offset:Number(d.animationOffset),kinds:d.animationKinds}});
  assert.equal(entry.count,6);assert.equal(entry.offset,.66);assert.equal(entry.kinds,'deal');
  await p.waitForFunction(()=>document.querySelector('.arcade-three-canvas')?.dataset.animationCount==='0');
  assert.equal(await p.evaluate(read).then(x=>x.offset),0);
  const refreshed=await p.evaluate(()=>{render();const d=document.querySelector('.arcade-three-canvas').dataset;return {count:Number(d.animationCount),offset:Number(d.animationOffset)}});
  assert.deepEqual(refreshed,{count:0,offset:0});
  const cardTextureRasters=await p.evaluate(()=>{
   const original=HTMLCanvasElement.prototype.getContext,cosmetic=window.arcadeCosmetic;
   let count=0;
   HTMLCanvasElement.prototype.getContext=function(kind,...args){
    if(kind==='2d'&&this.width===192&&this.height===280)count++;
    return original.call(this,kind,...args);
   };
   try{
    render();
    const same=count;
    window.arcadeCosmetic=kind=>kind==='card'?'card-prism':cosmetic?.(kind);
    render();
    const changed=count-same;
    render();
    return {same,changed,repeat:count-same-changed};
   }finally{
    window.arcadeCosmetic=cosmetic;
    HTMLCanvasElement.prototype.getContext=original;
   }
  });
  assert.equal(cardTextureRasters.same,0);
  assert.ok(cardTextureRasters.changed>0);
  assert.equal(cardTextureRasters.repeat,0);
  // A deterministic, legal hand; the card engine remains responsible for applying the move.
  const placement=await p.evaluate(()=>{
   startLocal('uno','local');
   state.hands=[[1,3,5,7,9,11,13],[25,27,29,31,33,35,37]];state.discard=[0];state.color=A.unoCard(0).color;
   const used=new Set([...state.hands.flat(),0]);state.deck=Array.from({length:108},(_,i)=>i).filter(i=>!used.has(i));unoPass=false;sync();
   action({type:'play',card:1});const d=document.querySelector('.arcade-three-canvas').dataset;return {count:Number(d.animationCount),offset:Number(d.animationOffset),kinds:d.animationKinds,top:state.discard.at(-1)}
  });
  assert.equal(placement.top,1);assert.equal(placement.kinds,'discard');assert.equal(placement.offset,.66);assert.equal(placement.count,1);
  await p.waitForFunction(()=>document.querySelector('.arcade-three-canvas')?.dataset.animationCount==='0');
  assert.equal(await p.evaluate(read).then(x=>x.offset),0);
  await p.emulateMedia({reducedMotion:'reduce'});
  const quiet=await p.evaluate(()=>{startLocal('uno','solo');const d=document.querySelector('.arcade-three-canvas').dataset;return {count:Number(d.animationCount),offset:Number(d.animationOffset),kinds:d.animationKinds}});
  assert.deepEqual(quiet,{count:0,offset:0,kinds:''});
  const quietDiscard=await p.evaluate(()=>{startLocal('uno','local');state.hands=[[1,3],[25,27]];state.discard=[0];state.color=A.unoCard(0).color;unoPass=false;sync();action({type:'play',card:1});const d=document.querySelector('.arcade-three-canvas').dataset;return {count:Number(d.animationCount),offset:Number(d.animationOffset),top:state.discard.at(-1)}});
  assert.deepEqual(quietDiscard,{count:0,offset:0,top:1});await p.emulateMedia({reducedMotion:'no-preference'});
  console.log('UNO deal and discard start, settle, same-hand refresh and reduced motion passed');
 }
 await p.evaluate(()=>startLocal('uno','solo'));await p.locator('.arcade-three-canvas').waitFor();await fit('UNO '+viewport.width);
 assert.equal(await p.evaluate(()=>shown.hands.filter(Boolean).length),1);await p.getByRole('button',{name:'Draw card',exact:true}).click();assert.equal(await p.evaluate(()=>state.hands[0].length),8);
 await p.screenshot({path:path.join(root,'browser-screenshots','3d-uno-'+viewport.width+'.png')});
 for(const id of ['pong','snake','draw','golf','reaction']){
  await p.evaluate(id=>startLocal(id,'local'),id);
  const table=p.locator('.three-arena .arcade-three-canvas');
  await table.waitFor();await fit(id+' '+viewport.width);
  if(id==='pong'||id==='snake'){
   await p.getByRole('button',{name:'Start',exact:true}).click();
   await p.waitForFunction(()=>state.running&&state.rev>=2);
   assert.equal(await table.count(),1);
  }
  if(id==='draw'){
   const r=await table.boundingBox();
   await p.mouse.move(r.x+r.width*.45,r.y+r.height*.50);await p.mouse.down();
   await p.mouse.move(r.x+r.width*.55,r.y+r.height*.51,{steps:4});await p.mouse.up();
   assert.ok(await p.evaluate(()=>state.strokes.length>0),'Drawing on the projected board');
  }
  if(id==='golf'){
   await table.click();
   assert.equal(await p.evaluate(()=>state.strokes[0]),1,'Putt on the projected course');
  }
  if(id==='reaction'){
   await p.getByRole('button',{name:'Start duel'}).click();
   await p.getByRole('button',{name:'Player 1 tap'}).click();
   assert.ok(await p.evaluate(()=>state.winner),'Reaction input completes the round');
  }
  await p.screenshot({path:path.join(root,'browser-screenshots','3d-'+id+'-'+viewport.width+'.png')});
  await p.locator('#view3D').click();
  assert.equal(await table.count(),0);
  if(id!=='reaction')assert.ok(await p.locator('#arena').isVisible());
  await p.locator('#view3D').click();
 }
 await p.locator('#view3D').click();assert.equal(await p.locator('.arcade-three-canvas').count(),0);
 assert.deepEqual(errors,[]);console.log('Real WebGL fifteen games, game actions, camera orbit, privacy and 2D fallback passed at '+viewport.width+'x'+viewport.height);await c.close();
 }
 const c=await browser.newContext({serviceWorkers:'block',viewport:{width:390,height:844}});const p=await c.newPage();
 let release;
 const loadingGate=new Promise(resolve=>{release=resolve});
 await p.route('https://cdn.jsdelivr.net/npm/**',r=>r.abort());
 await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',async r=>{await loadingGate;await r.abort()});
 await p.goto(url);await p.evaluate(()=>startLocal('connect','local'));
 const toggle=p.locator('#view3D');
 await toggle.click();
 try{
  await p.getByRole('button',{name:'Loading 3D…',exact:true}).waitFor();
  assert.equal(await toggle.getAttribute('aria-busy'),'true');
  assert.equal(await p.locator('.connect').count(),1);
  await toggle.click();
  assert.equal(await toggle.textContent(),'3D view');
  assert.equal(await toggle.getAttribute('aria-busy'),'false');
  await toggle.click();
 }finally{release()}
 await p.getByRole('button',{name:'2D only',exact:true}).waitFor();
 assert.equal(await p.locator('.connect').count(),1);console.log('Pending and failed 3D dependency leave 2D playable');await c.close()
 }finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
