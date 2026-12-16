const {chromium}=require('playwright');
const assert=require('node:assert/strict'), http=require('node:http'), fs=require('node:fs'), path=require('node:path');
const root=__dirname, types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webmanifest':'application/manifest+json'};
let poolMarker='initial';
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 if(!url.pathname.startsWith('/Games/')){res.writeHead(404);return res.end()}
 const file=path.resolve(root,url.pathname.slice(7)||'index.html');
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.readFile(file,(err,bytes)=>{
  if(err){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',types[path.extname(file)]||'text/plain');
  if(file===path.join(root,'pool/index.html'))bytes=Buffer.from(bytes.toString().replace('</head>','<meta name="cache-test-marker" content="'+poolMarker+'"></head>'));
  res.end(bytes);
 });
});
(async()=>{let browser;try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const base='http://127.0.0.1:'+server.address().port+'/Games/', url=base+'pool/index.html';
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 fs.mkdirSync(path.join(root,'browser-screenshots'),{recursive:true});
 for(const [width,height] of [[1440,900],[390,844],[320,740],[844,390]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<1000,serviceWorkers:'block'});
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  const game=page.locator('#game'), canvas=game.locator('canvas');
  const ready=()=>page.locator('#game[data-state=aiming]').waitFor();
  await ready();await canvas.waitFor();
  assert.equal(await game.getAttribute('data-ui-revision'),'4.0.3');
  assert.equal(await game.getAttribute('data-mode'),'medium');
  const layout=await page.evaluate(()=>{
   const rect=s=>document.querySelector(s).getBoundingClientRect(),header=rect('header'),canvas=rect('#game canvas'),tools=rect('#touchTools');
   return {canvasTop:canvas.top,canvasBottom:canvas.bottom,canvasLeft:canvas.left,canvasRight:canvas.right,headerBottom:header.bottom,toolsTop:tools.top,toolsBottom:tools.bottom,toolsVisible:tools.height>0,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight};
  });
  assert(layout.canvasTop>=layout.headerBottom-1,'header overlaps canvas: '+JSON.stringify(layout));
  assert(layout.canvasLeft>=-1&&layout.canvasRight<=width+1&&layout.canvasBottom<=height+1,'canvas exceeds viewport');
  assert(layout.scrollWidth<=width+1&&layout.scrollHeight<=height+1,'document overflows');
  if(width<700){assert(layout.toolsVisible&&layout.toolsTop>=layout.canvasBottom-1&&layout.toolsBottom<=height+1,'touch controls overlap or overflow')}
  else assert(!layout.toolsVisible,'portrait controls displayed on desktop/landscape');
  await page.screenshot({path:path.join(root,'browser-screenshots','pool-polish-'+width+'.png')});
  if(width===1440){
   for(const mode of ['easy','hard','local','medium']){
    await page.locator('#settings').click();
    await page.locator('#opponent').selectOption(mode);
    await Promise.all([page.waitForNavigation(),page.locator('#start').click()]);
    await ready();assert.equal(await game.getAttribute('data-mode'),mode);
   }
   await page.locator('#settings').click();await page.locator('#opponent').selectOption('hard');
   await page.getByRole('button',{name:'Resume'}).click();
   assert.equal(await game.getAttribute('data-mode'),'medium');
   await page.keyboard.press('ArrowUp');await page.keyboard.press('Space');
  }else if(width<700){
   await page.locator('#touchPower').evaluate(el=>{el.value='60';el.dispatchEvent(new Event('input',{bubbles:true}))});
   await page.waitForFunction(()=>document.getElementById('touchPowerValue').value==='60%');
   await page.locator('#aimLeft').tap();await page.locator('#aimRight').tap();await page.locator('#resetSpin').tap();await page.locator('#touchShoot').tap();
  }else{
   const box=await canvas.boundingBox();
   await page.touchscreen.tap(box.x+box.width*53/1280,box.y+box.height*470/720);
  }
  await page.locator('#game[data-shots="1"]').waitFor();
  if(width<700)await page.waitForFunction(()=>document.getElementById('touchShoot').disabled);
  assert.equal(await page.getByRole('link',{name:'Back to Arcade'}).getAttribute('href'),'../index.html');
  assert.deepEqual(errors,[]);await context.close();
  console.log('Pool layout, mode and shot verified at '+width+'x'+height);
 }
 const context=await browser.newContext(),page=await context.newPage();
 await page.goto(url);
 await page.evaluate(async()=>{await navigator.serviceWorker.register('../arcade-sw.js',{scope:'../'});await navigator.serviceWorker.ready});
 await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
 poolMarker='fresh';
 await page.reload();
 assert.equal(await page.locator('meta[name="cache-test-marker"]').getAttribute('content'),'fresh','online pool must fetch fresh HTML');
 await context.setOffline(true);await page.reload();
 assert.equal(await page.locator('meta[name="cache-test-marker"]').getAttribute('content'),'fresh','offline pool should retain last fetched HTML');
 await context.close();console.log('Pool online freshness and offline fallback passed');
 }finally{if(browser)await browser.close();server.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
