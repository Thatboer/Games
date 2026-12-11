const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.join(root,u.pathname==='/'?'index.html':u.pathname.slice(1));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}res.setHeader('Content-Type',types[path.extname(p)]||'text/plain');res.end(data)})});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 fs.mkdirSync(path.join(root,'browser-screenshots'),{recursive:true});
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:740},{width:844,height:390}]){
 const c=await browser.newContext({viewport,deviceScaleFactor:1});const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',r=>{const file=path.basename(new URL(r.request().url()).pathname);return r.fulfill({path:path.join(path.dirname(require.resolve('three')),file),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}})});
 await p.route('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',r=>r.abort());
 await p.route('https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js',r=>r.fulfill({path:path.join(path.dirname(require.resolve('chess.js')),'../esm/chess.js'),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
 await p.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm',r=>r.abort());
 await p.goto(url);await p.locator('#catalog .tile').first().waitFor();
 const fit=async label=>{const result=await p.evaluate(()=>{const root=document.getElementById('surface'),r=root.getBoundingClientRect(),canvas=root.querySelector('canvas');return {width:document.documentElement.scrollWidth,viewportWidth:innerWidth,height:document.documentElement.scrollHeight,viewportHeight:innerHeight,rootHeight:root.clientHeight,scroll:root.scrollHeight,canvas:canvas&&[canvas.clientWidth,canvas.clientHeight],outside:[...root.querySelectorAll('button,select,canvas')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&(b.left<r.left-2||b.right>r.right+2||b.top<r.top-2||b.bottom>r.bottom+2)}).map(e=>e.textContent||e.className)}});assert.ok(result.width<=result.viewportWidth+1&&result.height<=result.viewportHeight+1&&result.scroll<=result.rootHeight+2&&result.canvas?.[0]>50&&result.canvas?.[1]>50&&result.outside.length===0,label+': '+JSON.stringify(result))};
 await p.evaluate(()=>startLocal('connect','local'));
 await p.locator('#view3D').click();await p.locator('.arcade-three-canvas').waitFor({timeout:20000});
 await fit('connect '+viewport.width);
 for(const i of [0,1,0,1,0,1,0])await p.getByRole('button',{name:'Drop in column '+(i+1),exact:true}).click();
 await p.locator('#roundActions:not([hidden])').waitFor();assert.equal(await p.evaluate(()=>state.winner),1);
 await p.locator('#playAgain').click();await p.locator('.arcade-three-canvas').waitFor();assert.equal(await p.evaluate(()=>state.a.every(x=>x===0)),true);
 await p.getByRole('button',{name:'Drop in column 4',exact:true}).click();await p.getByRole('button',{name:'Drop in column 5',exact:true}).click();
 await p.getByRole('button',{name:'Change 3D camera angle'}).click();await p.getByRole('combobox',{name:'3D graphics quality'}).selectOption('low');await p.waitForTimeout(500);
 await fit('connect camera '+viewport.width);await p.screenshot({path:path.join(root,'browser-screenshots','3d-connect-'+viewport.width+'.png')});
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
 await choose(52);await choose(36);assert.equal(await p.evaluate(()=>state.history[0]),'e4');await p.screenshot({path:path.join(root,'browser-screenshots','3d-chess-'+viewport.width+'.png')});
 await p.evaluate(()=>startLocal('uno','solo'));await p.locator('.arcade-three-canvas').waitFor();await fit('UNO '+viewport.width);
 assert.equal(await p.evaluate(()=>shown.hands.filter(Boolean).length),1);await p.getByRole('button',{name:'Draw card',exact:true}).click();assert.equal(await p.evaluate(()=>state.hands[0].length),8);
 await p.screenshot({path:path.join(root,'browser-screenshots','3d-uno-'+viewport.width+'.png')});
 await p.locator('#view3D').click();assert.equal(await p.locator('.arcade-three-canvas').count(),0);
 assert.deepEqual(errors,[]);console.log('Real WebGL all seven games, Connect Four and Battleship, game actions, privacy and 2D fallback passed at '+viewport.width+'x'+viewport.height);await c.close();
 }
 const c=await browser.newContext({viewport:{width:390,height:844}});const p=await c.newPage();
 await p.route('https://cdn.jsdelivr.net/npm/three@0.180.0/build/**',r=>r.abort());await p.route('https://cdn.jsdelivr.net/npm/**',r=>r.abort());
 await p.goto(url);await p.evaluate(()=>startLocal('connect','local'));await p.locator('#view3D').click();await p.getByRole('button',{name:'2D only',exact:true}).waitFor();assert.equal(await p.locator('.connect').count(),1);console.log('Failed 3D dependency leaves 2D playable');await c.close()
 }finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
