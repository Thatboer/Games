const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const root=__dirname;
const types={'.html':'text/html','.css':'text/css','.js':'application/javascript'};
const server=http.createServer((req,res)=>{const url=new URL(req.url,'http://localhost');const p=path.join(root,url.pathname==='/'?'index.html':url.pathname.slice(1));if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}res.setHeader('Content-Type',types[path.extname(p)]||'text/plain');res.end(data)})});
(async()=>{let browser;try{
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
browser=await chromium.launch({headless:true,args:['--no-sandbox']});fs.mkdirSync(path.join(root,'browser-screenshots'),{recursive:true});
const ids=['classic','ultimate','connect','gomoku','dots','reversi','checkers','chess','battleship','pong','snake','draw','golf','reaction'];
for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:740}]){
const context=await browser.newContext({viewport,hasTouch:viewport.width<700,isMobile:viewport.width<700,deviceScaleFactor:1});const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js',r=>r.fulfill({path:path.join(path.dirname(require.resolve('chess.js')),'../esm/chess.js'),contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':'*'}}));
await page.route('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',r=>r.abort());
await page.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm',r=>r.abort());
await page.goto(url,{waitUntil:'load'});await page.locator('#catalog .tile').first().waitFor();assert.equal(await page.locator('#catalog .tile').count(),14);
const noOverflow=async label=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),label+' horizontal overflow '+viewport.width);
await noOverflow('home');await page.locator('#accountButton').click();await page.locator('#accountDialog[open]').waitFor();assert.ok(await page.locator('#emailLogin').isDisabled());await page.waitForFunction(()=>document.getElementById('accountNotice').textContent.includes('unavailable'));await page.getByRole('button',{name:'Close',exact:true}).click();assert.equal(await page.locator('#accountDialog[open]').count(),0);await page.screenshot({path:path.join(root,'browser-screenshots','home-'+viewport.width+'.png'),fullPage:true,animations:'disabled'});
for(let n=0;n<ids.length;n++){const id=ids[n];await page.locator('#catalog .tile').nth(n).click();assert.equal(await page.locator('#surface').getAttribute('data-game'),id);await noOverflow(id);
if(id==='chess'){await page.locator('.board-piece svg').first().waitFor();assert.equal(await page.locator('.board-piece svg').count(),32);await page.getByRole('button',{name:'e2 white pawn',exact:true}).click();assert.equal(await page.locator('.chess-board .legal').count(),2);await page.getByRole('button',{name:'e4 empty',exact:true}).click();await page.waitForFunction(()=>state.history.length>=2);assert.equal(await page.evaluate(()=>state.history[0]),'e4')}
if(id==='battleship'){assert.equal(await page.locator('.fleet-ship').count(),5);assert.deepEqual(await page.locator('.fleet-col').allTextContents(),Array.from({length:10},(_,i)=>String(i+1)));assert.deepEqual(await page.locator('.fleet-row').allTextContents(),'ABCDEFGHIJ'.split(''));assert.equal(await page.locator('.fleet-cell').count(),100);const target=await page.evaluate(()=>{for(const ship of state.placements[0])for(let row=0;row<A.FLEET_SIZE;row++)for(let col=0;col<A.FLEET_SIZE;col++){if(row===ship.row&&col===ship.col)continue;const next=state.placements[0].map(x=>x.id===ship.id?{...x,row,col}:x);if(A.fleetGrid(next)&&!state.fleets[0][row*A.FLEET_SIZE+col])return {id:ship.id,name:ship.name,row,col}}return null});assert.ok(target);await page.locator('.fleet-manifest-item').filter({hasText:target.name}).click();await page.locator('.fleet-cell').nth(target.row*10+target.col).click();assert.ok(await page.evaluate(t=>state.placements[0].some(s=>s.id===t.id&&s.row===t.row&&s.col===t.col),target));if(viewport.width===1440){
const move=await page.evaluate(()=>{for(const ship of state.placements[0])for(let row=0;row<A.FLEET_SIZE;row++)for(let col=0;col<A.FLEET_SIZE;col++){if(row===ship.row&&col===ship.col)continue;const next=state.placements[0].map(x=>x.id===ship.id?{...x,row,col}:x);if(A.fleetGrid(next)&&!state.fleets[0][row*A.FLEET_SIZE+col])return {id:ship.id,name:ship.name,len:ship.len,row,col,fromRow:ship.row,fromCol:ship.col}}return null});assert.ok(move);
const board=await page.locator('.fleet-grid').boundingBox();const x=board.x+(move.fromCol+.5)*board.width/10,y=board.y+(move.fromRow+.5)*board.height/10;
await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(board.x+(move.col+.5)*board.width/10,board.y+(move.row+.5)*board.height/10,{steps:8});await page.mouse.up();
assert.ok(await page.evaluate(t=>state.placements[0].some(s=>s.id===t.id&&s.row===t.row&&s.col===t.col),move),'pointer dragging updates fleet');
}
await page.screenshot({path:path.join(root,'browser-screenshots','fleet-setup-'+viewport.width+'.png'),fullPage:true,animations:'disabled'});await page.getByRole('button',{name:'Lock fleet',exact:true}).click();assert.equal(await page.locator('.fleet-battle .fleet-panel').count(),2);assert.equal(await page.locator('.fleet-panel[data-fleet=own] .fleet-ship').count(),5);assert.equal(await page.locator('.fleet-panel[data-fleet=target] .fleet-ship').count(),0);assert.equal(await page.locator('.fleet-legend').count(),1);await page.locator('.fleet-panel[data-fleet=target]').getByRole('button',{name:'A1',exact:true}).click();await page.waitForFunction(()=>state.shots[1].some(Boolean));await noOverflow('battle');}
if(['classic','ultimate','connect','reversi','checkers','chess','battleship','pong','snake','golf'].includes(id))await page.screenshot({path:path.join(root,'browser-screenshots',id+'-'+viewport.width+'.png'),fullPage:true,animations:'disabled'});
await page.locator('#back').click();await page.locator('#catalog .tile').first().waitFor();}
assert.deepEqual(errors,[]);console.log('Passed all 14 game launches at '+viewport.width+'px, including legal chess moves and fleet placement.');await context.close();
}
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
