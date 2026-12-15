const {chromium}=require('playwright'),assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=__dirname,types={'.html':'text/html','.css':'text/css','.js':'application/javascript','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.png':'image/png'};
let build='pwa-test-initial';
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 // Use a subdirectory just like GitHub Pages; simulate a non-cacheable private endpoint.
 if(url.pathname==='/Games/api/private'){res.setHeader('Cache-Control','no-store');return res.end('private test response')}
 if(!url.pathname.startsWith('/Games/')){res.writeHead(404);return res.end()}
 const p=path.resolve(root,url.pathname.slice('/Games/'.length)||'index.html');
 if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.readFile(p,(err,data)=>{if(err){res.writeHead(404);return res.end()}
  res.setHeader('Content-Type',types[path.extname(p)]||'text/plain');
  if(path.basename(p)==='arcade-sw.js'){res.setHeader('Cache-Control','no-store');data=Buffer.from(data.toString().replace(/const VERSION='[^']+'/,"const VERSION='"+build+"'"))}
  res.end(data)
 })
});
(async()=>{let browser;try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port+'/Games/';
 browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||undefined,args:['--no-sandbox']});
 const c=await browser.newContext({viewport:{width:390,height:844}}),p=await c.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));await c.route('https://cdn.jsdelivr.net/**',r=>r.abort());
 await p.goto(url);await p.locator('#catalog .tile').first().waitFor();
 await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
 await p.waitForFunction(()=>!!navigator.serviceWorker.controller);
 const manifest=await p.evaluate(()=>fetch('manifest.webmanifest').then(r=>r.json()));
 assert.equal(manifest.display,'standalone');assert.equal(manifest.scope,'./');assert.ok(manifest.icons.some(i=>i.purpose.includes('maskable')));
 for(const size of [192,512]){const icon=manifest.icons.find(i=>i.sizes===size+'x'+size);assert.ok(icon);const png=await p.evaluate(async src=>Array.from(new Uint8Array(await (await fetch(src)).arrayBuffer()).slice(0,24)),icon.src);assert.deepEqual(png.slice(0,8),[137,80,78,71,13,10,26,10]);assert.equal((png[16]<<24)|(png[17]<<16)|(png[18]<<8)|png[19],size);assert.equal((png[20]<<24)|(png[21]<<16)|(png[22]<<8)|png[23],size)}

 assert.equal(await p.locator('link[rel=manifest]').getAttribute('href'),'manifest.webmanifest');
 await p.evaluate(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=async()=>{window.testInstallPrompt=true};e.userChoice=Promise.resolve({outcome:'accepted'});window.dispatchEvent(e)});
 await p.locator('#playSettings summary').first().click();await p.locator('#installArcade').click();assert.equal(await p.evaluate(()=>window.testInstallPrompt),true);
 await p.locator('#playSettings summary').first().click();
 await p.locator('#playSettings summary').first().click();await p.locator('#preferredQuality').selectOption('low');await p.locator('#preferredFinish').selectOption('onyx');
 assert.equal(await p.evaluate(()=>localStorage.getItem('boer.arcade.3d.quality')),'low');
 assert.equal(await p.evaluate(()=>localStorage.getItem('boer.arcade.3d.finish')),'onyx');
 const privateText=await p.evaluate(()=>fetch('api/private?test=1').then(r=>r.text()));assert.equal(privateText,'private test response');
 const cacheInfo=await p.evaluate(async()=>{const keys=await caches.keys();const urls=[];for(const k of keys.filter(k=>k.startsWith('boer-arcade-public-'))){const cache=await caches.open(k);for(const r of await cache.keys())urls.push(r.url)}return {keys,urls}});
 const cacheUrls=cacheInfo.urls;
 assert.ok(cacheUrls.some(s=>s.endsWith('/index.html')),'Cached home: '+JSON.stringify(cacheInfo));assert.ok(cacheUrls.some(s=>s.includes('/arcade-ui.js?v=')),'Cached scripts: '+JSON.stringify(cacheInfo));
 assert.ok(cacheUrls.every(s=>s.startsWith(locationPrefix())&&!s.includes('/api/')&&!s.includes('test=1')));
 assert.ok(cacheUrls.includes(url+'vendor/peerjs.min.js'),'Bundled multiplayer client is in the updated public shell');
 assert.ok(cacheUrls.includes(url+'arcade-connect-four.js'),'Worker can import the typed engine offline');
 function locationPrefix(){return url}
 await c.setOffline(true);await p.reload();await p.locator('#catalog .tile').first().waitFor();
 assert.equal(await p.locator('#catalog .tile').count(),15);assert.ok(await p.locator('#offlineNotice').isVisible());
 assert.ok(await p.locator('#partyHost').isDisabled());assert.ok(await p.locator('#join').isDisabled());
 await p.locator('#playSettings summary').first().click();assert.equal(await p.locator('#preferredQuality').inputValue(),'low');assert.equal(await p.locator('#preferredFinish').inputValue(),'onyx');
 await p.locator('#playMode').selectOption('local');await p.locator('.tile-frame[data-game=classic] .tile').click();
 await p.locator('#game .game-help summary').click();
 const fullscreen = p.locator('#arcadeFullscreen');
 await fullscreen.click();
 await p.waitForFunction(() => document.fullscreenElement === document.documentElement);
 assert.equal(await fullscreen.getAttribute('aria-pressed'), 'true');
 for(const i of [0,3,1,4,2])await p.locator('.classic .cell').nth(i).click();
 assert.equal(await p.evaluate(()=>state.winner),1);await p.locator('#back').click();
 await p.locator('[data-open-puzzle=tiles]').click();assert.equal(await p.locator('.puzzle-number').count(),16);
 await p.locator('#puzzleGame .puzzle-help summary').click();
 const puzzleFullscreen = p.locator('#puzzleGame [data-arcade-fullscreen]');
 assert.equal(await puzzleFullscreen.getAttribute('aria-pressed'), 'true');
 await puzzleFullscreen.click();
 await p.waitForFunction(() => document.fullscreenElement === null);
 assert.equal(await puzzleFullscreen.getAttribute('aria-pressed'), 'false');
 await p.locator('#puzzleBack').click();
 await p.locator('#playMode').selectOption('solo');await p.locator('#homeDifficulty').selectOption('medium');await p.locator('.tile-frame[data-game=classic] .tile').click();await p.locator('.classic .cell').nth(4).click();await p.waitForFunction(()=>state.rev>=2);assert.equal(await p.evaluate(()=>state.boards[0][4]),1);assert.equal(await p.locator('#game').getAttribute('data-bot-worker'),'applied');await p.locator('#back').click();
 assert.equal(await p.evaluate(()=>fetch('api/private?test=1').then(()=>true,()=>false)),false,'Private API is never cached');
 await p.locator('.tile-frame[data-game=chess] .tile').click();
 await p.locator('.game-notice').getByText('Chess unavailable',{exact:true}).waitFor();
 await p.locator('#back').click();await c.setOffline(false);await p.waitForFunction(()=>navigator.onLine&&!document.getElementById('partyHost').disabled);
 // Updates must never force an active second tab to reload.
 const other=await c.newPage();await other.goto(url);await other.waitForFunction(()=>!!navigator.serviceWorker.controller);
 build='pwa-test-updated';await p.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update()});
 await p.waitForFunction(async()=>!!(await navigator.serviceWorker.getRegistration()).waiting);
 if(!(await p.locator('#playSettings').getAttribute('open')!==null))await p.locator('#playSettings summary').first().click();
 const update=p.locator('#updateArcade');await update.waitFor();await update.click();
 await p.getByText('Close other arcade tabs before updating.',{exact:true}).waitFor();
 await other.close();await Promise.all([p.waitForNavigation(),update.click()]);
 await p.locator('#catalog .tile').first().waitFor();
 await p.waitForFunction(async()=>{const k=await caches.keys();return k.some(n=>n.startsWith('boer-arcade-public-')&&n.endsWith('pwa-test-updated'))&&!k.some(n=>n.startsWith('boer-arcade-public-')&&n.endsWith('pwa-test-initial'))});
 assert.deepEqual(errors,[]);console.log('PWA: scoped public shell, offline local game, private API exclusion, saved graphics settings and safe multi-tab update passed');await c.close()
 }finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
