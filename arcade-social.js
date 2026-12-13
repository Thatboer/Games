/* Account-backed cosmetics, profile, friends and ranked matchmaking. */
(function(){
'use strict';
const $=id=>document.getElementById(id),dialog=$('socialDialog'),body=$('socialBody'),notice=$('arcadeHubNotice');
let account=false,generation=0,tab='profile',wallet=null,match=null,queued=false,game='classic',busy=false,poll=null,shopFilter='all',queueMode='ranked',rematchWaiting=false,inviteCode='';
let queueOperations={pending:Promise.resolve()};
const labels={classic:'Tic-Tac-Toe',connect:'Connect Four'};
const themes={violet:['#8f00ff','#110e18','#08070b'],ocean:['#2775de','#101c2a','#080d16'],forest:['#13864e','#10231b','#080f0c'],ember:['#bc4055','#27151b','#12090e'],gold:['#a67920','#262014','#121008'],midnight:['#586bc7','#161b30','#090c19']};
const avatars={springbok:'S',crown:'♛',star:'★',bolt:'ϟ'};
const categories={theme:'Themes',avatar:'Profile avatars',clothing:'Avatar clothing',table:'Table finishes',board:'Board themes',card:'Card styles',room:'Room decorations',background:'Profile backgrounds',title:'Player titles',victory:'Victory animations'};
const cosmeticItems={
 clothing:['clothing-default','clothing-bomber','clothing-varsity'],
 table:['table-default','table-carbon','table-copper'],board:['board-default','board-marble','board-graphite'],
 card:['card-default','card-prism','card-classic'],room:['room-default','room-aurora','room-gallery'],
 background:['background-default','background-nebula','background-sunrise'],title:['title-default','title-strategist','title-arcade'],
 victory:['victory-default','victory-comet','victory-confetti']
};
const cosmeticLabels={'title-strategist':'Strategist','title-arcade':'Arcade regular'};
let equipped=Object.create(null);
window.arcadeCosmetic=kind=>Object.hasOwn(cosmeticItems,kind)?equipped[kind]||kind+'-default':'';
window.arcadeCosmeticOwned=id=>!!wallet?.items?.some(item=>item.id===id&&item.owned);
function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
function message(t=''){notice.textContent=t;notice.hidden=!t}
function row(...children){const n=el('div',undefined,'social-row');n.append(...children);return n}
function panel(title,text){const n=el('section',undefined,'social-panel');n.append(el('h3',title));if(text)n.append(el('p',text));return n}
function btn(text,fn,primary=false,disabled=false){
 const b=el('button',text,primary?'btn primary':'btn');b.type='button';b.disabled=disabled;
 b.onclick=fn;return b;
}
function setWallet(data){
 wallet=data;document.documentElement.dataset.arcadeTheme=Object.hasOwn(themes,data?.theme)?data.theme:'violet';
 equipped=Object.create(null);for(const [kind,ids] of Object.entries(cosmeticItems)){
  const id=data?.equipped?.[kind];equipped[kind]=ids.includes(id)&&data?.items?.some(v=>v.id===id&&v.owned)?id:ids[0];document.documentElement.setAttribute('data-cosmetic-'+kind,equipped[kind])
 }
 $('socialBalance').textContent=data?data.coins+' coins':'Profile';
}
function previewCosmetic(item){
 const box=el('div',undefined,'cosmetic-shop-preview');box.dataset.item=item.id;
 if(item.kind==='title')box.append(el('span',cosmeticLabels[item.id]||'Player'));
 else if(item.kind==='clothing'){const shape=el('span',undefined,'cosmetic-shirt');box.append(shape)}
 else if(item.kind==='card'){const sample=el('span','7','cosmetic-card-sample');box.append(sample)}
 else if(item.kind==='board'){const board=el('div',undefined,'cosmetic-board-sample');for(let i=0;i<9;i++)board.append(el('i',i===2||i===4?'×':''));box.append(board)}
 else if(item.kind==='victory'){for(let i=0;i<7;i++){const ray=el('i',undefined,'cosmetic-ray');ray.style.setProperty('--r',String(i));box.append(ray)}box.append(el('span','Victory','cosmetic-victory-label'))}
 else box.append(el('span',item.kind==='room'?'Room':item.kind==='table'?'Table':'Profile'));
 return box
}
async function req(op,args={}){if(!account||!window.arcadeSocialRequest)throw Error('Sign in to use your Arcade account.');return window.arcadeSocialRequest(op,args)}
function queueRequest(op,args){
 const session=queueOperations;
 // A cancel must reach the server after any earlier queue write.
 const result=session.pending.then(()=>{if(session===queueOperations&&account)return req(op,args)});
 session.pending=result.catch(()=>{});
 return result
}
function leaveQueue(){
 if(!queued)return;
 queued=false;
 queueRequest('cancel')
}
async function run(fn){
 if(busy)return;const g=generation;busy=true;dialog.setAttribute('aria-busy','true');message();
 try{await fn(g)}catch(e){if(g===generation)message(e?.message||'Account service unavailable.')}
 finally{if(g===generation){busy=false;dialog.removeAttribute('aria-busy')}}
}
const live=g=>g===generation&&account;
function guest(){body.replaceChildren();const p=panel('Your Arcade account','Sign in to save your profile, collect free coins, unlock themes and access ranked play. All casual games remain free.');p.append(btn('Sign in',()=>{dialog.close();$('accountButton').click()},true));body.append(p)}
function previewAvatar(id){const n=el('div',undefined,'social-avatar');if(id==='springbok'){const img=document.createElement('img');img.src='boer-logo.svg?v=2';img.alt='Springbok';n.append(img)}else n.textContent=avatars[id]||'S';return n}
function reportControl(op,id){
 const select=el('select');select.setAttribute('aria-label','Report reason');
 for(const [value,label] of [['harassment','Harassment'],['cheating','Cheating'],['inappropriate_name','Inappropriate name'],['other','Other concern']]){const o=el('option',label);o.value=value;select.append(o)}
 const details=el('details',undefined,'social-report');details.append(el('summary','Report'),row(select,btn('Submit report',()=>run(async gen=>{await req(op,{id,reason:select.value});if(live(gen)){details.open=false;message('Report submitted for private review.')}}))));return details
}
function progressPanel(){
 const p=panel('Solo progression','Casual results and achievements, separate from ranked ratings and Arcade Coins.');
 const progress=window.arcadeLocalProgress?.();if(!progress)return p;
 const meter=el('progress');meter.max=100;meter.value=progress.xp%100;meter.setAttribute('aria-label','Experience toward next level');
 p.append(el('strong','Level '+progress.level+' · '+progress.xp+' XP'),el('small',progress.tier+' · '+progress.nextTier),meter,el('p',(100-progress.xp%100)+' XP to the next level'));
 const list=el('div',undefined,'social-milestones');for(const m of progress.milestones){const item=el('div',undefined,'social-milestone');item.dataset.earned=String(m.earned);item.append(el('strong',m.name),el('small',m.earned?'Earned':m.current+' / '+m.target));list.append(item)}p.append(list);return p
}
function themePreview(id){
 const preview=el('div',undefined,'social-theme-preview'),palette=themes[id]||themes.violet;
 preview.style.setProperty('--sample-accent',palette[0]);preview.style.setProperty('--sample-surface',palette[1]);preview.style.setProperty('--sample-bg',palette[2]);
 const header=el('span',undefined,'sample-header'),grid=el('div',undefined,'sample-board');for(let i=0;i<9;i++)grid.append(el('i',i===0||i===4?'×':i===2||i===6?'○':''));
 preview.append(header,grid);preview.setAttribute('aria-label','Example game board in '+id+' theme');return preview
}
function shop(){
 body.replaceChildren();if(!wallet){body.append(el('p','Loading shop…'));return}
 const p=panel('Arcade Coins',wallet.coins+' available · cosmetic currency only');
 const claim=btn(wallet.dailyAvailable?'Claim 50 free coins':'Daily reward collected',()=>run(async g=>{const d=await req('daily');if(live(g)){setWallet(d);shop();message('Reward collected.')}}),true,!wallet.dailyAvailable);
 p.append(claim,el('p','One free claim per UTC day. No streak penalties. Coins have no cash value.'));body.append(p);
 const filter=el('select');filter.setAttribute('aria-label','Shop inventory filter');for(const [id,name] of [['all','All cosmetics'],['owned','Owned inventory'],['locked','Not yet owned']]){const o=el('option',name);o.value=id;filter.append(o)}filter.value=shopFilter;filter.onchange=()=>{shopFilter=filter.value;shop()};
 body.append(row(el('strong',wallet.items.filter(i=>i.owned).length+' / '+wallet.items.length+' owned'),filter));
 for(const kind of Object.keys(categories)){
  if(!wallet.items.some(i=>i.kind===kind))continue;
  body.append(el('h3',categories[kind]));const list=el('div',undefined,'social-items');
  for(const item of wallet.items.filter(i=>i.kind===kind&&(shopFilter==='all'||(shopFilter==='owned'?i.owned:!i.owned)))){
   const card=el('article',undefined,'social-item'),preview=el('div',undefined,'social-preview');
   if(kind==='theme')preview.append(themePreview(item.id));else if(kind==='avatar')preview.append(previewAvatar(item.id));else preview.append(previewCosmetic(item));
   const equipped=(kind==='theme'||kind==='avatar'?wallet[kind]:window.arcadeCosmetic(kind))===item.id,op=item.owned?'equip':'buy';
   card.append(preview,el('strong',item.name),el('small',equipped?'Equipped':item.owned?'Owned':item.price+' coins'));
   card.append(btn(equipped?'Equipped':item.owned?'Equip':'Unlock',()=>run(async g=>{const d=await req(op,{item:item.id});if(live(g)){setWallet(d);shop();message(op==='buy'?'Added to inventory.':'Cosmetic equipped.')}}),!equipped,equipped||(!item.owned&&wallet.coins<item.price)));
   list.append(card)
  }
  if(!list.children.length)list.append(el('p','No cosmetics in this filter.'));body.append(list)
 }
}
async function profile(g){
 if(!live(g))return;
 const [p,h]=await Promise.all([req('profile'),req('history')]);if(!live(g))return;body.replaceChildren();
 const info=panel(p.alias,'Your private player profile');info.classList.add('cosmetic-profile');info.prepend(previewAvatar(p.avatar));const title=cosmeticLabels[p.equipped?.title];if(title)info.append(el('span',title,'cosmetic-profile-title'));info.append(row(el('strong',p.coins+' Arcade Coins'),btn('Customize',()=>open('shop'))));body.append(info,progressPanel());
 const scores=panel('Ranked ratings','Server-validated results, separate from casual room scores.');
 for(const k of Object.keys(labels)){const r=p.ratings.find(v=>v.game===k);scores.append(el('p',labels[k]+': '+(r?.rating??1000)+' · '+(r?.played??0)+' matches'))}
 scores.append(btn(p.leaderboard?'Hide from leaderboards':'Show my alias on leaderboards',()=>run(async gen=>{await req('privacy',{enabled:!p.leaderboard});await profile(gen)})),el('p','Private by default. Only your generated alias and ranked statistics appear when you opt in.'));body.append(scores);
 const privacy=panel('Privacy settings','Your recent activity and friend-only party invitations are off by default. No public messaging or real names.');
 const presence=el('input'),invites=el('input');presence.type=invites.type='checkbox';presence.checked=p.presence===true;invites.checked=p.partyInvites===true;
 const presenceLabel=el('label','Show recent activity to friends'),inviteLabel=el('label','Allow party invitations from friends');presenceLabel.prepend(presence);inviteLabel.prepend(invites);
 privacy.append(presenceLabel,inviteLabel,btn('Save privacy settings',()=>run(async gen=>{await req('social_privacy',{presence:presence.checked,partyInvites:invites.checked});await profile(gen);if(live(gen))message('Privacy saved.')})));body.append(privacy);
 const history=panel('Recent online matches');if(!h.length)history.append(el('p','No completed ranked matches.'));
 for(const m of h){
  const details=el('details',undefined,'social-history-entry');details.append(el('summary',labels[m.game]+' · '+(m.winner===3?'Draw':m.winner===m.seat?'Win':'Loss')+' · '+(m.rated?(m.delta>=0?'+':'')+m.delta+' rating':'Unrated')));
  if(Array.isArray(m.board)&&m.board.length===(m.game==='classic'?9:42)){
   const board=el('div',undefined,'social-rank-board history-board');board.style.setProperty('--cols',m.game==='classic'?3:7);board.dataset.game=m.game;board.setAttribute('aria-label','Final match board');
   for(let i=0;i<m.board.length;i++){const value=m.board[i],square=el('span',m.game==='classic'?(value===1?'×':value===2?'○':''):'','rank-square');square.dataset.player=String(value);square.setAttribute('aria-label','Square '+(i+1)+', '+(value?'player '+value:'empty'));board.append(square)}details.append(board,el('small','Final board · '+m.rev+' moves'));
   if(Array.isArray(m.moves)&&m.moves.length===m.rev&&m.moves.length>0&&m.moves.every(i=>Number.isInteger(i)&&i>=0&&i<m.board.length)){
    const slider=el('input');slider.type='range';slider.min=0;slider.max=m.moves.length;slider.value=m.moves.length;slider.setAttribute('aria-label','Replay move');const caption=el('small','Move '+m.moves.length+' of '+m.moves.length);
    slider.oninput=()=>{const n=Number(slider.value),cells=Array(m.board.length).fill(0);m.moves.slice(0,n).forEach((i,k)=>cells[i]=k%2+1);Array.from(board.children).forEach((sq,i)=>{sq.dataset.player=String(cells[i]);sq.textContent=m.game==='classic'?(cells[i]===1?'×':cells[i]===2?'○':''):'';sq.setAttribute('aria-label','Square '+(i+1)+', '+(cells[i]?'player '+cells[i]:'empty'))});caption.textContent='Move '+n+' of '+m.moves.length};details.append(slider,caption)
   }
  }history.append(details)
 }
 body.append(history)
}
async function friends(g){
 if(!live(g))return;
 const [list,blocked,inbox]=await Promise.all([req('friends'),req('blocked'),req('party_inbox')]);if(!live(g))return;body.replaceChildren();
 const p=panel('Friends','Share a one-time invite only with people you know. No public player search or messaging.');
 const code=el('input');code.readOnly=true;code.placeholder='Generate invite';code.setAttribute('aria-label','Your friend invite');
 const make=btn('Generate',()=>run(async gen=>{const r=await req('friend_code');if(live(gen)){code.value=r.code;message('Invite valid for one hour.')}}));
 const copy=btn('Copy',async()=>{if(code.value)try{await navigator.clipboard.writeText(code.value);message('Invite copied.')}catch{code.select()}});
 p.append(row(code,make,copy));const input=el('input');input.placeholder='Friend invite code';input.maxLength=36;input.setAttribute('aria-label','Friend invite code');
 const add=btn('Add friend',()=>run(async gen=>{const value=input.value.trim();if(!/^[0-9a-f-]{36}$/i.test(value))throw Error('Enter a valid friend invite.');await req('friend_accept',{code:value});await friends(gen)}),true);
 p.append(row(input,add));body.append(p);
 const f=panel('Your friends');if(!list.length)f.append(el('p','No friends added yet.'));
 const search=el('input');search.placeholder='Filter your friends';search.setAttribute('aria-label','Filter your friends');if(list.length)f.append(search);const entries=el('div',undefined,'social-friend-entries');
 for(const v of list){
  const remove=btn('Remove',()=>run(async gen=>{await req('friend_remove',{id:v.id});await friends(gen)}));
  const block=btn('Block',()=>run(async gen=>{await req('friend_block',{id:v.id});await friends(gen)}));const item=row(el('strong',v.alias),el('small',v.recentlyActive?'Recently active':'Activity private or offline'),remove,block);
  if(inviteCode&&v.acceptsParty)item.append(btn('Invite to party',()=>run(async gen=>{await req('party_send',{id:v.id,code:inviteCode});if(live(gen))message('Private party invitation sent.')})));
  item.append(reportControl('report_friend',v.id));item.dataset.alias=v.alias;entries.append(item)
 }search.oninput=()=>{const q=search.value.trim().toLowerCase();for(const item of entries.children)item.hidden=!item.dataset.alias.toLowerCase().includes(q)};f.append(entries);body.append(f);
 const incoming=panel('Party invitations','Only accepted friends can send invitations when enabled in Privacy settings.');if(!Array.isArray(inbox)||!inbox.length)incoming.append(el('p','No pending invitations.'));
 for(const v of Array.isArray(inbox)?inbox:[]){incoming.append(row(el('strong',v.alias),btn('Join party',()=>run(async gen=>{const result=await req('party_accept',{id:v.id});if(!live(gen)||!normalizeRoomCode(result.code))return;dialog.close();home();$('code').value=result.code;$('partyJoin').click()}),true),btn('Decline',()=>run(async gen=>{await req('party_decline',{id:v.id});await friends(gen)}))))}body.append(incoming);
 const blocks=panel('Blocked accounts');if(!Array.isArray(blocked)||!blocked.length)blocks.append(el('p','No blocked accounts.'));
 for(const v of Array.isArray(blocked)?blocked:[])blocks.append(row(el('strong',v.alias),btn('Unblock',()=>run(async gen=>{await req('unblock',{id:v.id});await friends(gen)}))));body.append(blocks)
}
function applyMatch(r){if(r?.match){match=r.match;game=match.game;queued=false;rematchWaiting=false}else if(r?.waiting)queued=true;else if(r?.rematchWaiting)rematchWaiting=true}
function ranked(){
 body.replaceChildren();const top=panel('Online matchmaking','Choose ranked play or unrated casual games. No chat or personal information. The server validates moves and ratings.');
 if(!match||match.winner){
  const select=el('select');select.setAttribute('aria-label','Ranked game');for(const [id,name] of Object.entries(labels)){const o=el('option',name);o.value=id;select.append(o)}select.value=game;select.disabled=queued;select.onchange=()=>game=select.value;
  const mode=el('select');mode.setAttribute('aria-label','Match mode');for(const [value,label] of [['ranked','Ranked'],['casual','Casual (unrated)']]){const o=el('option',label);o.value=value;mode.append(o)}mode.value=queueMode;mode.disabled=queued||rematchWaiting;mode.onchange=()=>queueMode=mode.value;
  const search=btn(queued?'Cancel search':'Find match',()=>run(async g=>{
   if(queued){await queueRequest('cancel');if(live(g)){queued=false;ranked();message('Search cancelled.')}return}
   queued=true;match=null;try{const r=await queueRequest('queue',{game,mode:queueMode});if(live(g)){applyMatch(r);ranked()}}catch(e){if(live(g))queued=false;throw e}
  }),true,rematchWaiting);top.append(row(select,mode,search));if(queued)top.append(el('p','Searching. Cancel whenever you like.'))
 }body.append(top);
 if(match){
  const m=match,p=panel(labels[m.game],m.winner?(m.winner===3?'Draw':m.winner===m.seat?'You win':'You lost')+(m.rated?' · Rating '+(m.delta>=0?'+':'')+m.delta:' · Unrated'):m.turn===m.seat?'Your turn':'Opponent’s turn');
  p.append(el('p','Opponent: '+m.opponent));const board=el('div',undefined,'social-rank-board');board.style.setProperty('--cols',m.game==='classic'?3:7);board.dataset.game=m.game;
  for(let i=0;i<m.board.length;i++){
   const value=m.board[i],blocked=!!m.winner||m.turn!==m.seat||(m.game==='classic'?!!value:!!m.board[i%7]);
   const b=btn(m.game==='classic'?(value===1?'×':value===2?'○':''):'',()=>run(async g=>{const r=await req('move',{id:m.id,rev:m.rev,index:m.game==='classic'?i:i%7});if(live(g)){applyMatch(r);ranked()}}),false,blocked);
   b.className='rank-square';b.dataset.player=String(value);b.setAttribute('aria-label',m.game==='classic'?'Square '+(i+1):'Column '+(i%7+1));board.append(b)
  }p.append(board);
  if(!m.winner)p.append(btn('Resign match',()=>run(async g=>{const r=await req('resign',{id:m.id});if(live(g)){applyMatch(r);ranked()}})));
  if(m.winner&&rematchWaiting)p.append(btn('Cancel rematch request',()=>run(async gen=>{await req('cancel_rematch',{id:m.id});if(live(gen)){rematchWaiting=false;ranked()}})));
  if(m.winner)p.append(btn(rematchWaiting?'Rematch requested':'Request casual rematch',()=>run(async gen=>{const result=await req('rematch',{id:m.id});if(live(gen)){applyMatch(result);ranked()}}),false,rematchWaiting));
  p.append(reportControl('report_match',m.id));p.append(btn('Block opponent',()=>run(async gen=>{await req('block_match',{id:m.id});if(live(gen))message('Opponent blocked from future matches.')})));body.append(p)
 }
 const lb=panel('Leaderboards','Only opted-in accounts with at least three rated games appear.');
 lb.append(btn('Load leaderboard',()=>run(async g=>{
  const rows=await req('leaderboard',{game});if(!live(g))return;const list=el('div',undefined,'social-leader-list');
  rows.forEach((v,i)=>list.append(row(el('span',String(i+1)),el('strong',v.alias),el('span',String(v.rating)))));
  if(!rows.length)list.append(el('p','No eligible entries yet.'));lb.querySelector('.social-leader-list')?.remove();lb.append(list)
 })));body.append(lb)
}
function stopPoll(){clearInterval(poll);poll=null}
function startPoll(){stopPoll();poll=setInterval(()=>{
 if(!dialog.open||tab!=='ranked'||!account||busy||(!queued&&!rematchWaiting&&(!match||match.winner)))return;
 run(async g=>{const r=queued?await queueRequest('queue',{game,mode:queueMode}):await req('status',rematchWaiting?{}:{id:match.id});if(live(g)){applyMatch(r);ranked()}})
},3000)}
async function content(g){
 if(!account){guest();return}
 body.replaceChildren(el('p','Loading account…'));
 if(tab==='shop'){const d=await req('shop');if(live(g)){setWallet(d);shop()}}
 else if(tab==='profile')await profile(g);
 else if(tab==='friends')await friends(g);
 else{const r=await req('status');if(live(g)){applyMatch(r);ranked();startPoll()}}
}
function open(next='profile'){
 if(!['profile','shop','friends','ranked'].includes(next))return;
 if(next!=='ranked')leaveQueue();
 tab=next;generation++;busy=false;stopPoll();message();for(const b of dialog.querySelectorAll('[data-social-tab]'))b.setAttribute('aria-pressed',String(b.dataset.socialTab===tab));
 if(!dialog.open)dialog.showModal();run(content)
}
window.arcadeClearPartyInvite=()=>{inviteCode=''};
window.arcadeInviteFriends=code=>{if(!account){message('Sign in to invite saved friends.');return false}inviteCode=normalizeRoomCode(code);if(inviteCode)open('friends');return !!inviteCode};
window.arcadeSocialAccount=signed=>{
 queueOperations={pending:Promise.resolve()};
 generation++;account=!!signed;wallet=match=null;shopFilter='all';queueMode='ranked';rematchWaiting=false;inviteCode='';queued=busy=false;stopPoll();setWallet(null);
 if(dialog.open)dialog.close();if(account){const g=generation;req('shop').then(d=>{if(live(g))setWallet(d)}).catch(()=>{})}
};
for(const b of document.querySelectorAll('[data-open-social]'))b.onclick=()=>open(b.dataset.openSocial);
for(const b of dialog.querySelectorAll('[data-social-tab]'))b.onclick=()=>open(b.dataset.socialTab);
$('closeSocial').onclick=()=>dialog.close();
dialog.addEventListener('close',()=>{generation++;busy=false;stopPoll();leaveQueue()});
})();

