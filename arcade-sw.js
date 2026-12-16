/* Public application shell only. Never cache account, RPC, invitation or multiplayer responses. */
'use strict';
const VERSION='4.0.3';
const BASE=new URL('./',self.location.href);
const PREFIX='boer-arcade-public-'+encodeURIComponent(BASE.pathname)+'-';
const CACHE=PREFIX+VERSION;
const HOME=new URL('index.html',BASE).href;
const ROOT=BASE.href;
const POOL=['pool/index.html','pool/assets/pool-4.0.1.js'];
const PUBLIC=new Set([...POOL,'index.html','arcade.css','arcade-redesign.css','arcade-engine.js','arcade-bots.js','arcade-art-v2.js','arcade-visuals.js','arcade-profile.js','arcade-ui.js','party-lobby.js','party-games.js','arcade-party.js','arcade-3d.js','auth-config.js','arcade-social.js','arcade-auth.js','boer-logo.svg','arcade-app-icon.svg','arcade-icon-192.png','arcade-icon-512.png','manifest.webmanifest','arcade-pwa.js','arcade-puzzles.js','arcade-bot-worker.js']);
function pathOf(url){return url.origin===BASE.origin&&url.pathname.startsWith(BASE.pathname)?url.pathname.slice(BASE.pathname.length):null}
function publicURL(url){return !url.hash&&PUBLIC.has(pathOf(url))&&(!url.search||/^\?v=[a-zA-Z0-9._-]{1,48}$/.test(url.search))}
async function cleanFetch(url){
 const response=await fetch(url,{cache:'reload',credentials:'omit',redirect:'error'});
 if(!response.ok)throw Error('Public asset unavailable: '+new URL(url).pathname);
 return response
}
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const index=await cleanFetch(HOME),html=await index.clone().text();
 const urls=new Set([HOME,...POOL.map(p=>new URL(p,BASE).href)]);
 for(const match of html.matchAll(/\b(?:src|href)="([^"]+)"/g)){
  const url=new URL(match[1],HOME);if(publicURL(url)&&url.pathname!==new URL(HOME).pathname)urls.add(url.href)
 }
 // The icon is referenced by the manifest, not necessarily by the page.
 for(const icon of ['arcade-app-icon.svg','arcade-icon-192.png','arcade-icon-512.png','arcade-bot-worker.js','arcade-engine.js','arcade-bots.js'])urls.add(new URL(icon,BASE).href);
 const cache=await caches.open(CACHE);
 try{
  await cache.put(new Request(HOME,{credentials:'omit'}),index);
  await Promise.all([...urls].filter(url=>url!==HOME).map(async url=>cache.put(url,await cleanFetch(url))))
 }catch(error){await caches.delete(CACHE);throw error}
 // Do not force activation during an active match.
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);
 await self.clients.claim()
})()));
self.addEventListener('message',event=>{
 if(event.data?.type==='BOER_ACTIVATE_UPDATE'&&event.source?.type==='window'){
  const source=new URL(event.source.url);
  if(source.origin!==BASE.origin||!source.pathname.startsWith(BASE.pathname))return;
  event.waitUntil((async()=>{
   const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
   const open=clients.filter(c=>{const u=new URL(c.url);return u.origin===BASE.origin&&u.pathname.startsWith(BASE.pathname)});
   if(open.some(c=>c.id!==event.source.id)){event.source.postMessage({type:'BOER_UPDATE_BLOCKED'});return}
   await self.skipWaiting()
  })())
 }
});
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==BASE.origin)return;
 if(request.mode==='navigate'){
  // Query strings may contain OAuth state, codes or invitations. Never cache them.
  if(url.search||url.hash||!(url.href===ROOT||url.href===HOME||url.href===new URL(POOL[0],BASE).href))return;
  if(url.href===new URL(POOL[0],BASE).href){
   // Keep direct pool visits current without disrupting other arcade games.
   event.respondWith(caches.open(CACHE).then(async cache=>{
    try{
     const response=await fetch(request,{cache:'reload'});
     if(!response.ok)throw Error('Pool page unavailable');
     try{await cache.put(url.href,response.clone())}catch{}
     return response;
    }catch(error){const cached=await cache.match(url.href);if(cached)return cached;throw error}
   }));return
  }
  event.respondWith(caches.open(CACHE).then(async cache=>await cache.match(url.href===ROOT?HOME:url.href)||fetch(request)));return
 }
 if(!publicURL(url))return;
 event.respondWith(caches.open(CACHE).then(async cache=>await cache.match(url.href)||fetch(request)))
});
