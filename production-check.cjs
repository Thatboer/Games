const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url='https://thatboer.github.io/Games/';
(async()=>{
 const browser=await chromium.launch();
 try{
 for(const width of [1440,390,844]){
  const page=await browser.newPage({viewport:{width,height:width===1440?900:width===390?844:390},hasTouch:width!==1440,serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
  for(let i=0;i<40;i++){
   await page.goto(url,{waitUntil:'domcontentloaded'});
   if(await page.locator('script[src="arcade-puzzles.js?v=4.0.2"]').count()){
    const pool=await page.request.get(url+'pool/index.html',{headers:{'Cache-Control':'no-cache'}});
    if(pool.ok()&&(await pool.text()).includes('data-ui-revision="4.0.3"'))break;
   }
   await page.waitForTimeout(12000);
  }
  await page.getByText('Boer Arcade 4.0',{exact:true}).waitFor();
  await page.locator('[data-open-puzzle=pool]').click();
  await page.waitForURL(url+'pool/index.html');
  assert.equal(await page.locator('#game').getAttribute('data-ui-revision'),'4.0.3');
  const canvas=page.locator('#game canvas');
  await canvas.waitFor();await page.waitForTimeout(1200);
  const box=await canvas.boundingBox();
  assert(box.width<=width+1);
  const header=await page.locator('header').boundingBox();
  assert(box.y>=header.y+header.height-1,'Header must not overlap the canvas');
  await page.locator('#game[data-state=aiming]').waitFor();
  const table=await canvas.screenshot();
  if(width===1440){await page.keyboard.press('ArrowUp');await page.keyboard.press('Space')}
  else await page.touchscreen.tap(box.x+box.width*53/1280,box.y+box.height*470/720);
  await page.locator('#game[data-shots="1"]').waitFor();await page.waitForTimeout(450);
  assert.notDeepEqual(await canvas.screenshot(),table);
  await page.getByText('Back to Arcade').click();
  await page.locator('.tile-frame[data-game=classic] .tile').click();
  assert.equal(await page.locator('#gameName').textContent(),'Classic Tic-Tac-Toe');
  console.log('Live 4.0 pool shot and Classic passed',width,errors);
  assert.deepEqual(errors,[]);
  await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
