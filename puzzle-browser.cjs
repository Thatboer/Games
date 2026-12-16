const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),p=path.join(__dirname,u.pathname==='/'?'index.html':u.pathname.slice(1));if(!p.startsWith(__dirname+path.sep)){res.writeHead(403);return res.end()}fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}res.setHeader('Content-Type',types[path.extname(p)]||'text/plain');res.end(data)})});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 for(const viewport of [{width:1440,height:900},{width:390,height:844},{width:320,height:740},{width:844,height:390}]){
  const c=await browser.newContext({serviceWorkers:'block',viewport}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route('https://cdn.jsdelivr.net/**',r=>r.abort());await p.goto(url);
  const check=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'puzzle must not overflow horizontally');
  await p.locator('[data-open-puzzle=tiles]').click();await p.locator('#puzzleGame:not([hidden])').waitFor();
  assert.equal(await p.locator('.puzzle-number').count(),16);assert.equal(await p.locator('.puzzle-number:not([data-value="0"])').count(),2);
  const before=await p.locator('.puzzle-number').evaluateAll(els=>els.map(el=>el.dataset.value));
  // At least one direction changes a new board; use real keyboard and controls.
  await p.keyboard.press('ArrowLeft');await p.getByRole('button',{name:'Down',exact:true}).click();
  let after=await p.locator('.puzzle-number').evaluateAll(els=>els.map(el=>el.dataset.value));
  if(JSON.stringify(after)===JSON.stringify(before)){await p.getByRole('button',{name:'Right',exact:true}).click();after=await p.locator('.puzzle-number').evaluateAll(els=>els.map(el=>el.dataset.value))}
  assert.notDeepEqual(after,before);await check();
  await p.screenshot({path:path.join(__dirname,'browser-screenshots','puzzle-2048-'+viewport.width+'.png')});
  await p.locator('#puzzleSelect').selectOption('sudoku');assert.equal(await p.locator('.puzzle-sudoku-cell').count(),81);
  const editable=p.locator('.puzzle-sudoku-cell[data-given=false]').first();await editable.click();const idx=await editable.getAttribute('data-index');
  await p.getByRole('button',{name:'1',exact:true}).click();assert.equal(await p.locator('[data-index="'+idx+'"]').textContent(),'1');
  await p.getByRole('button',{name:'Erase',exact:true}).click();assert.equal(await p.locator('[data-index="'+idx+'"]').textContent(),'');
  await p.locator('#puzzleDifficulty').selectOption('hard');assert.equal(await p.locator('.puzzle-sudoku-cell').count(),81);await check();
  await p.screenshot({path:path.join(__dirname,'browser-screenshots','puzzle-sudoku-'+viewport.width+'.png')});
  await p.locator('#puzzleSelect').selectOption('word');await p.getByRole('textbox',{name:'Five-letter guess'}).fill('ABC');
  await p.getByRole('button',{name:'Guess',exact:true}).click();assert.equal(await p.locator('#puzzleStatus').textContent(),'Enter exactly five letters.');
  await p.getByRole('textbox',{name:'Five-letter guess'}).fill('CRANE');await p.getByRole('button',{name:'Guess',exact:true}).click();assert.equal(await p.locator('.puzzle-letter:not([data-mark="empty"])').count(),5);await check();
  await p.screenshot({path:path.join(__dirname,'browser-screenshots','puzzle-word-'+viewport.width+'.png')});
  await p.locator('#puzzleSelect').selectOption('mahjong');
  assert.equal(await p.locator('.mahjong-tile').count(),68);await p.getByRole('button',{name:'Show available pair'}).click();
  const hints=await p.locator('.hint-pair').count();assert.equal(hints,2);
  await p.locator('.hint-pair[data-selected=false]').click();assert.equal(await p.locator('.mahjong-tile').count(),66);await check();
  await p.screenshot({path:path.join(__dirname,'browser-screenshots','puzzle-mahjong-'+viewport.width+'.png')});
  await p.locator('#puzzleSelect').selectOption('domino');
  assert.equal(await p.locator('.domino-hand-item').count(),7);await p.locator('.domino-hand-item button:enabled').first().click();assert.ok(await p.locator('.domino-chain .domino-piece').count()>=1);await check();
  await p.screenshot({path:path.join(__dirname,'browser-screenshots','puzzle-domino-'+viewport.width+'.png')});
  await p.locator('#puzzleSelect').selectOption('ludo');assert.equal(await p.locator('.ludo-token').count(),8);await p.getByRole('button',{name:'Roll die',exact:true}).click();await check();
  await p.screenshot({path:path.join(__dirname,'browser-screenshots','puzzle-ludo-'+viewport.width+'.png')});
  await p.locator('#puzzleSelect').selectOption('backgammon');assert.equal(await p.locator('.back-point').count(),24);await p.getByRole('button',{name:'Roll dice',exact:true}).click();assert.ok(await p.locator('.back-moves button').count());await p.locator('.back-moves button').first().click();await check();
  await p.screenshot({path:path.join(__dirname,'browser-screenshots','puzzle-backgammon-'+viewport.width+'.png')});
  await p.locator('#puzzleSelect').selectOption('bowling');assert.equal(await p.locator('.bowling-pin[data-standing=true]').count(),10);await p.getByRole('slider',{name:'Delivery power'}).fill('1');await p.getByRole('button',{name:'Bowl',exact:true}).click();assert.match(await p.locator('#puzzleStatus').textContent(),/Frame 2/);await check();
  await p.screenshot({path:path.join(__dirname,'browser-screenshots','puzzle-bowling-'+viewport.width+'.png')});
  for(const id of ['airhockey','tabletennis','foosball']){
   await p.locator('#puzzleSelect').selectOption(id);await p.locator('.sport-canvas').waitFor();
   assert.equal(await p.locator('.sport-canvas').getAttribute('width'),'600');await p.getByRole('button',{name:'Serve / restart point',exact:true}).click();await check();
   assert.match(await p.locator('#puzzleStatus').textContent(),/0 : 0|scored/);
   await p.screenshot({path:path.join(__dirname,'browser-screenshots','sport-'+id+'-'+viewport.width+'.png')})
  }
  for(const entry of ['selector','card']){
   if(entry==='selector')await p.locator('#puzzleSelect').selectOption('pool');
   else await p.locator('[data-open-puzzle=pool]').click();
   await p.waitForURL('**/pool-preview/index.html');
   const canvas=p.locator('#game canvas');await canvas.waitFor();await check();
   await p.waitForTimeout(700);
   const box=await canvas.boundingBox();
   const frame=()=>canvas.screenshot({animations:'allow'});
   await p.locator('#game[data-state=aiming]').waitFor();
   await p.locator('#settings').click();
   await p.locator('#opponent').selectOption(entry==='card'?'local':'hard');
   await p.locator('#start').click();
   await p.locator('#game[data-state=aiming]').waitFor();
   await p.getByText(entry==='card'?'Two players':'AI · Hard',{exact:true}).waitFor();
   const table=await frame();
   await p.keyboard.down('ArrowUp');await p.waitForTimeout(450);await p.keyboard.up('ArrowUp');await p.keyboard.press('Space');
   await p.locator('#game[data-shots="1"]').waitFor();await p.waitForTimeout(400);assert.notDeepEqual(await frame(),table,'Pool responds to shot');
   await p.getByText('Back to Arcade').click();await p.waitForURL('**/index.html');
  }
  await p.locator('[data-open-puzzle=tiles]').click();
  await p.locator('#puzzleBack').click();assert.equal(await p.locator('#puzzleGame').isVisible(),false);assert.equal(await p.locator('#catalog .tile').count(),15);
  await p.locator('.tile-frame[data-game=classic] .tile').click();assert.equal(await p.locator('#gameName').textContent(),'Classic Tic-Tac-Toe');if(viewport.width===1440){
   await p.evaluate(()=>{startLocal('connect','solo');document.getElementById('difficulty').value='hard';action({i:3})});
   await p.waitForFunction(()=>state?.id==='connect'&&state.rev>=2&&document.getElementById('game').dataset.botWorker==='applied',{},{timeout:15000});
   await p.evaluate(()=>{startLocal('connect','solo');document.getElementById('difficulty').value='hard';action({i:3});chooseSoloBot(state,'hard');startLocal('classic','local')});
   await p.waitForTimeout(250);assert.equal(await p.evaluate(()=>state.rev),0);
   console.log('Solo AI worker and cancellation passed')
  }assert.deepEqual(errors,[]);
  console.log('Twelve solo games and return to main games passed at '+viewport.width+'x'+viewport.height);await c.close()
 }
}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
