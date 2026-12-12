/* Install/update UI. Network-backed account and party features remain online-only. */
(function(){
'use strict';
const $=id=>document.getElementById(id),install=$('installArcade'),update=$('updateArcade'),offline=$('offlineNotice'),fullscreen=$('arcadeFullscreen');
let prompt=null,registration=null,requestedUpdate=false;
const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const installStatus=$('arcadeInstallStatus');
if(ios&&install&&!standalone()){install.hidden=false;install.textContent='Install on iPhone / iPad'}
const onlineControls=['partyHost','partyJoin','host','join'];
const disabled=new Map();
function networkStatus(){
 if(offline)offline.hidden=navigator.onLine;
 for(const id of onlineControls){const el=$(id);if(!el)continue;
  if(!navigator.onLine){if(!disabled.has(id))disabled.set(id,el.disabled);el.disabled=true}
  else if(disabled.has(id)){el.disabled=disabled.get(id);disabled.delete(id)}
 }
}
window.addEventListener('online',networkStatus);window.addEventListener('offline',networkStatus);networkStatus();
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();prompt=event;if(install)install.hidden=false});
if(install)install.onclick=async()=>{if(!prompt){if(ios&&installStatus){installStatus.hidden=false;installStatus.textContent='In Safari, open Share, choose Add to Home Screen, then Add.'}return;}const next=prompt;prompt=null;install.hidden=true;try{await next.prompt();await next.userChoice}catch{}};
window.addEventListener('appinstalled',()=>{prompt=null;if(install)install.hidden=true});
if(fullscreen){
 fullscreen.hidden=!(document.fullscreenEnabled&&document.documentElement.requestFullscreen);
 fullscreen.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}};
 document.addEventListener('fullscreenchange',()=>{fullscreen.textContent=document.fullscreenElement?'Exit fullscreen':'Fullscreen';fullscreen.setAttribute('aria-pressed',String(!!document.fullscreenElement))})
}
if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
function offer(){if(update)update.hidden=!registration?.waiting}
navigator.serviceWorker.addEventListener('message',event=>{
 if(event.data?.type==='BOER_UPDATE_BLOCKED'&&requestedUpdate){requestedUpdate=false;if(update)update.disabled=false;const status=$('arcadeUpdateStatus');if(status)status.textContent='Close other arcade tabs before updating.'}
});
navigator.serviceWorker.addEventListener('controllerchange',()=>{
 if(requestedUpdate&&!$('home').hidden)location.reload()
});
if(update)update.onclick=()=>{if($('home').hidden||!registration?.waiting)return;requestedUpdate=true;update.disabled=true;registration.waiting.postMessage({type:'BOER_ACTIVATE_UPDATE'})};
navigator.serviceWorker.register('./arcade-sw.js',{scope:'./'}).then(reg=>{
 registration=reg;offer();
 reg.addEventListener('updatefound',()=>{const worker=reg.installing;worker?.addEventListener('statechange',offer)});
 reg.update().catch(()=>{})
}).catch(()=>{/* The normal website remains available if installation fails. */});
})();
