/* Boer Arcade 3D: presentation only. Existing engines own every game action.
   Three.js r180 (MIT), loaded only when requested. No external artwork. */
(function(){
'use strict';
const supported=new Set(['connect','battleship','classic','ultimate','chess','checkers','uno','party-lobby','gomoku','reversi','dots']);
const toggle=document.getElementById('view3D');
let T=null,load=null,failed=false,active=null,quality='medium',angle=0,preferred=false,finish='theme';
try{preferred=localStorage.getItem('boer.arcade.3d')==='on';quality=localStorage.getItem('boer.arcade.3d.quality')||'medium';finish=localStorage.getItem('boer.arcade.3d.finish')||'theme'}catch{}
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function save(){try{localStorage.setItem('boer.arcade.3d',preferred?'on':'off');localStorage.setItem('boer.arcade.3d.quality',quality);localStorage.setItem('boer.arcade.3d.finish',finish)}catch{}}
function label(){toggle.textContent=failed?'2D only':preferred?'2D view':'3D view';toggle.setAttribute('aria-pressed',String(preferred&&!failed));toggle.disabled=failed;toggle.title=failed?'3D unavailable on this device. Original boards remain available.':'Switch between 2D and 3D boards'}
function begin(s){if(active?.id==='battleship'&&active.coordInputs?.every(e=>e.isConnected)){const [r,c]=active.coordInputs;active.coordIndex=Number(r.value)*10+Number(c.value)}toggle.hidden=!s||!supported.has(s.id);label();if(!s||!supported.has(s.id)||!preferred||failed||active&&active.id!==s.id)dispose()}
function dispose(){
 const a=active;active=null;if(!a)return;
 cancelAnimationFrame(a.frame);a.observer?.disconnect();clearWorld(a);
 a.renderer.dispose();a.renderer.forceContextLoss();a.canvas.remove();
}
function clearWorld(a){
 if(!a.world)return;const geos=new Set(),mats=new Set(),textures=new Set();
 a.world.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);if(m.map)textures.add(m.map)}});
 for(const g of geos)g.dispose();for(const m of mats)m.dispose();for(const t of textures)t.dispose();a.scene.remove(a.world);a.world=null;
}
function fallback(){failed=true;preferred=false;dispose();label();if(typeof render==='function'&&screen==='game')render()}
function ensure(){
 if(T||failed||load)return;
 load=import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js').then(m=>{T=m;load=null;if(preferred&&screen==='game')render()}).catch(()=>{load=null;fallback()});
}
toggle.onclick=()=>{if(failed)return;preferred=!preferred;save();label();if(preferred)ensure();else dispose();if(screen==='game')render()};
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function button(text,fn,disabled=false){const b=element('button','btn',text);b.type='button';b.onclick=fn;b.disabled=disabled;return b}
function makeActive(id){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setClearColor(0x10101b);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,150);
 scene.add(new T.HemisphereLight(0xe5e8ff,0x383142,2.5));
 const key=new T.DirectionalLight(0xffffff,2.7);key.position.set(-6,13,9);scene.add(key);
 const fill=new T.DirectionalLight(0x99b5ff,1.2);fill.position.set(9,6,-10);scene.add(fill);
 const canvas=renderer.domElement;canvas.className='arcade-three-canvas';canvas.setAttribute('aria-label','3D '+({'connect':'Connect Four','battleship':'Battleship','classic':'Tic-Tac-Toe','ultimate':'Ultimate Tic-Tac-Toe','chess':'Chess','checkers':'Checkers','uno':'UNO table','party-lobby':'party arcade lobby','gomoku':'Gomoku','reversi':'Reversi','dots':'Dots & Boxes'}[id]||id));
 const a={id,renderer,scene,camera,canvas,world:null,targets:[],frame:0,observer:null,previous:null,round:null,animations:[],stacked:false,resize:null,click:null};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(active===a)fallback()});
 const ray=new T.Raycaster(),pos=new T.Vector2();
 let drag=null;
 canvas.addEventListener('pointerdown',e=>{
  if(active!==a||!e.isPrimary||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:a.yaw||0,pitch:a.pitch||0,moved:false};
  canvas.setPointerCapture?.(e.pointerId)
 });
 canvas.addEventListener('pointermove',e=>{
  if(active!==a||!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.hypot(dx,dy)>8)drag.moved=true;
  if(drag.moved){a.yaw=Math.max(-.65,Math.min(.65,drag.yaw-dx*.005));a.pitch=Math.max(-.25,Math.min(.25,drag.pitch+dy*.003));fit(a)}
 });
 canvas.addEventListener('pointercancel',()=>{drag=null});
 canvas.addEventListener('lostpointercapture',()=>{drag=null});
 canvas.addEventListener('pointerup',e=>{
  const moved=drag?.moved;drag=null;
  if(moved||active!==a||!a.click||!a.targets.length)return;
  const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
  pos.set((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height*2-1));
  ray.setFromCamera(pos,a.camera);const hit=ray.intersectObjects(a.targets,false)[0];if(hit)a.click(hit.object.userData.pick)
 });
 return a
}
function material(color,roughness=.48,metalness=.12){return new T.MeshStandardMaterial({color,roughness,metalness})}
function mesh(a,geometry,mat,x=0,y=0,z=0){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);a.world.add(m);return m}
function box(a,w,h,d,x,y,z,mat){const k=[w,h,d].join(',');let g=a.boxes.get(k);if(!g){g=new T.BoxGeometry(w,h,d);a.boxes.set(k,g)}return mesh(a,g,mat,x,y,z)}
function pick(a,m,value){m.userData.pick=value;a.targets.push(m);return m}
function setup(id,round){
 if(!T){ensure();return null}
 if(!active||active.id!==id){dispose();active=makeActive(id)}
 const a=active;cancelAnimationFrame(a.frame);a.observer?.disconnect();clearWorld(a);
 if(a.round!==round){a.previous=null;a.round=round}
 a.world=new T.Group();a.scene.add(a.world);a.targets=[];a.animations=[];a.boxes=new Map();a.click=null;a.onResize=null;return a
}
function fit(a){
 if(!a.world||!a.canvas.parentElement)return;
 const rect=a.canvas.parentElement.getBoundingClientRect();if(rect.width<10||rect.height<10)return;
 const aspect=rect.width/rect.height,ratio={low:1,medium:1.25,high:1.7,ultra:2}[quality]||1.25;
 const pixels=Math.min(window.devicePixelRatio||1,ratio,Math.sqrt(4200000/(rect.width*rect.height)));
 const w=Math.round(rect.width),h=Math.round(rect.height);
 if(a.pixelRatio!==pixels){a.pixelRatio=pixels;a.renderer.setPixelRatio(pixels)}
 if(a.width!==w||a.height!==h){a.width=w;a.height=h;a.renderer.setSize(w,h,false)}
 const bounds=new T.Box3().setFromObject(a.world),center=bounds.getCenter(new T.Vector3());
 const theta=(a.id==='connect'?[.16,-.28,.45]:[0,-.32,.32])[angle%3]+(a.yaw||0),dist=32;
 const tilt=Math.max(.08,Math.min(1.43,(a.id==='connect'?.18:a.id==='ultimate'?1.23:1.04)+(a.pitch||0)));
 a.camera.position.copy(center).add(new T.Vector3(Math.sin(theta)*dist,Math.tan(tilt)*dist,Math.cos(theta)*dist));a.camera.lookAt(center);a.camera.updateMatrixWorld(true);
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
  const v=new T.Vector3(x,y,z).applyMatrix4(a.camera.matrixWorldInverse);minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y)
 }
 const hh=Math.max((maxY-minY)/2,(maxX-minX)/(2*aspect))*1.10,hw=hh*aspect;
 const mx=(minX+maxX)/2,my=(minY+maxY)/2;
 a.camera.left=mx-hw;a.camera.right=mx+hw;a.camera.top=my+hh;a.camera.bottom=my-hh;a.camera.updateProjectionMatrix();a.renderer.render(a.scene,a.camera)
}
function attach(a,root,layout,stage){
 stage.append(a.canvas);root.replaceChildren(layout);a.observer=new ResizeObserver(()=>{if(active===a){if(a.onResize?.())return;fit(a)}});a.observer.observe(stage);fit(a);
 if(a.animations.length&&!reduced()){
  const start=performance.now();const step=now=>{
   if(active!==a)return;const t=Math.min(1,(now-start)/380),ease=t*t*(3-2*t);
   for(const m of a.animations)m.mesh.position.y=m.from+(m.to-m.from)*ease;
   a.renderer.render(a.scene,a.camera);if(t<1)a.frame=requestAnimationFrame(step)
  };a.frame=requestAnimationFrame(step)
 }
}
function tableColor(){if(finish==='walnut')return 0x634331;if(finish==='slate')return 0x465368;const c=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();return /^#[0-9a-f]{6}$/i.test(c)?new T.Color(c).multiplyScalar(.35):0x403174}
function shell(a,help){
 const layout=element('div','arcade-three-layout'),stage=element('div','arcade-three-stage'),controls=element('div','arcade-three-tools');
 const camera=button('Camera',()=>{angle=(angle+1)%3;a.yaw=0;a.pitch=0;fit(a)});camera.setAttribute('aria-label','Change 3D camera angle');camera.title='Drag the board to orbit; use Camera to reset and change the preset';
 const q=element('select');q.setAttribute('aria-label','3D graphics quality');
 for(const name of ['low','medium','high','ultra']){const o=element('option','',name[0].toUpperCase()+name.slice(1));o.value=name;q.append(o)}q.value=quality;q.onchange=()=>{quality=q.value;save();fit(a)};
 const f=element('select');f.setAttribute('aria-label','3D table finish');for(const [v,n] of [['theme','Theme'],['walnut','Walnut'],['slate','Slate']]){const o=element('option','',n);o.value=v;f.append(o)}f.value=finish;f.onchange=()=>{finish=f.value;save();render()};
 controls.append(element('span','three-hint',help),camera,q,f);layout.append(stage,controls);return {layout,stage,controls}
}
function connect(root,s,options){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup('connect',s.round);if(!a)return;
  const frame=material(tableColor(),.4,.3),rail=material(0x211b37),purple=material(0x9b46f3,.33,.15),cyan=material(0x42c8d1,.33,.15);
  const shape=new T.Shape();shape.moveTo(-3.65,.25);shape.lineTo(3.65,.25);shape.lineTo(3.65,6.4);shape.lineTo(-3.65,6.4);shape.closePath();
  for(let r=0;r<6;r++)for(let c=0;c<7;c++){const hole=new T.Path();hole.absarc(c-3,5.8-r,.435,0,Math.PI*2,true);shape.holes.push(hole)}
  const slab=new T.ExtrudeGeometry(shape,{depth:.12,bevelEnabled:false,curveSegments:20});
  mesh(a,slab,frame,0,0,.21);mesh(a,slab,frame,0,0,-.36);
  box(a,8,.35,2.15,0,.075,0,rail);box(a,.24,6.3,1,-3.67,3.25,0,rail);box(a,.24,6.3,1,3.67,3.25,0,rail);
  const disc=new T.CylinderGeometry(.405,.405,.22,32);
  for(let i=0;i<42;i++){const v=s.a[i];if(!v)continue;const y=5.8-Math.floor(i/7),m=mesh(a,disc,v===1?purple:cyan,i%7-3,y,0);m.rotation.x=Math.PI/2;if(a.previous&&a.previous[i]===0&&!reduced()){a.animations.push({mesh:m,from:6.6,to:y});m.position.y=6.6}}
  a.previous=s.a.slice();
  // Transparent column targets, independent from the displayed geometry.
  for(let i=0;i<7;i++)if(options.enabled&&!s.a[i])pick(a,box(a,.96,6.15,.06,i-3,3.3,.52,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),i);
  a.click=i=>{if(options.enabled&&!s.a[i])options.move(i)};
  const {layout,stage}=shell(a,'Tap a column to drop a disc.');
  const cols=element('div','three-columns');for(let i=0;i<7;i++){const b=button(String(i+1),()=>a.click(i),!options.enabled||!!s.a[i]);b.setAttribute('aria-label','Drop in column '+(i+1));cols.append(b)}layout.append(cols);attach(a,root,layout,stage)
 }catch(e){console.warn('Connect Four 3D unavailable',e);fallback()}
}
function ship(a,model,ox,oz,selected){
 const x=ox+model.col-4.5+(model.dir==='h'?(model.len-1)/2:0),z=oz+model.row-4.5+(model.dir==='v'?(model.len-1)/2:0);
 const group=new T.Group();group.position.set(x,.3,z);if(model.dir==='v')group.rotation.y=Math.PI/2;a.world.add(group);
 const hull=material(selected?0xa27afa:0x9cacc0,.42,.48),deck=material(0x3b4d66,.6,.3),trim=material(0xd0d8e5,.5,.25);
 const shape=new T.Shape(),l=model.len*.94;shape.moveTo(-l/2,0);shape.lineTo(-l/2+.32,-.37);shape.lineTo(l/2-.36,-.37);shape.lineTo(l/2,0);shape.lineTo(l/2-.36,.37);shape.lineTo(-l/2+.32,.37);shape.closePath();
 const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.22,bevelEnabled:false}),hull);m.rotation.x=-Math.PI/2;group.add(m);
 const add=(w,h,d,px,py,pz,mat)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),mat);b.position.set(px,py,pz);group.add(b)};
 add(l*.58,.13,.5,-.1,.25,0,deck);add(.48,.24,.38,-l*.13,.39,0,trim);add(.18,.2,.18,l*.12,.36,0,trim)
}
function fleetBoard(a,ox,oz,ships,shots,kind,interactive,selected){
 const sea=material(kind==='target'?0x123451:0x143e52,.46,.16),edge=material(tableColor(),.48,.2),line=material(0x496a81,.8,0);
 box(a,10.35,.45,10.35,ox,-.23,oz,edge);
 box(a,10,.08,10,ox,.02,oz,sea);
 for(let i=0;i<=10;i++){box(a,.025,.025,10,ox-5+i,.085,oz,line);box(a,10,.025,.025,ox,.085,oz-5+i,line)}
 for(const m of ships)ship(a,m,ox,oz,m.id===selected);
 const hit=material(0xf25568,.45,0),miss=material(0xd9e8f6,.6,0);
 for(let i=0;i<100;i++){
  const x=ox+i%10-4.5,z=oz+Math.floor(i/10)-4.5;
  if(shots?.[i]){const marker=mesh(a,new T.CylinderGeometry(shots[i]===2?.23:.12,shots[i]===2?.23:.12,.14,16),shots[i]===2?hit:miss,x,shots[i]===2?.7:.2,z);if(shots[i]===2){const ring=mesh(a,new T.TorusGeometry(.31,.035,8,24),hit,x,.62,z);ring.rotation.x=Math.PI/2}}
  if(interactive&&!shots?.[i])pick(a,box(a,.98,.025,.98,x,.82,z,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),i)
 }
}
function battle(root,s,options){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup('battleship',s.round);if(!a)return;
  const placing=s.phase==='placement',p=options.player,k=p-1,own=s.placements[k]||[];
  const sidebar=placing?root.querySelector('.fleet-sidebar'):null;
  if(placing&&!sidebar)return;
  const {layout,stage,controls}=shell(a,placing?'Select a ship, then tap its destination.':'Your fleet: near / left. Target: far / right.');
  layout.classList.add('three-fleet');a.stacked=!placing&&root.clientWidth<root.clientHeight*1.2;
  if(!placing)a.onResize=()=>{if(a.stacked!==(root.clientWidth<root.clientHeight*1.2)){render();return true}return false};
  const interactive=placing?options.editable:options.enabled;
  if(placing)fleetBoard(a,0,0,own,null,'own',interactive,options.selected);
  else{
   const enemy=s.winner?(s.placements[2-p]||[]):(s.sunk[k]||[]);
   fleetBoard(a,a.stacked?0:-5.7,a.stacked?5.7:0,own,s.shots[2-p],'own',false,null);
   fleetBoard(a,a.stacked?0:5.7,a.stacked?-5.7:0,enemy,s.shots[k],'target',interactive,null)
  }
  a.click=i=>{if(interactive&&(placing||!s.shots[k][i]))options.move(i)};
  // Accessible coordinate selector uses the same action as a raycast.
  const coord=element('div','three-coords'),row=element('select'),col=element('select');
  row.setAttribute('aria-label','Fleet row');col.setAttribute('aria-label','Fleet column');
  for(let i=0;i<10;i++){const r=element('option','','ABCDEFGHIJ'[i]);r.value=i;row.append(r);const c=element('option','',String(i+1));c.value=i;col.append(c)}
  // Keep coordinate choices stable across resize, camera changes and state refreshes.
  // Scope them to the active round, player, phase and selected ship.
  const selectedShip=placing?own.find(m=>m.id===options.selected):null;
  const coordKey=JSON.stringify([s.round,p,s.phase,selectedShip?.id||null]);
  if(a.coordKey!==coordKey){
   a.coordKey=coordKey;
   const first=placing?((selectedShip?.row||0)*10+(selectedShip?.col||0)):s.shots[k].findIndex(v=>!v);
   a.coordIndex=Math.max(0,first);
  }
  row.value=String(Math.floor(a.coordIndex/10));col.value=String(a.coordIndex%10);
  const read=()=>Number(row.value)*10+Number(col.value);
  const update=()=>{a.coordIndex=read();go.disabled=!interactive||(!placing&&!!s.shots[k][a.coordIndex])};
  const go=button(placing?'Place':'Select target',()=>{
   if(active!==a||!layout.isConnected)return;
   update();if(!go.disabled)options.move(a.coordIndex)
  },!interactive);
  a.coordInputs=[row,col];row.oninput=row.onchange=col.oninput=col.onchange=update;
  row.disabled=col.disabled=!interactive;update();coord.append(row,col,go);layout.append(coord);
  if(sidebar){sidebar.classList.add('three-fleet-sidebar');layout.append(sidebar)}
  const error=root.querySelector('.fleet-error');if(error)layout.append(error);
  attach(a,root,layout,stage)
 }catch(e){console.warn('Battleship 3D unavailable',e);fallback()}
}

// All board actions delegate to the original accessible controls, preserving the engine,
// turn restrictions, promotion choices and online validation.
function marker(a,v,x,z,y,scale,palette){
 const m=palette[v===1?0:1];
 if(v===1){for(const angle of [-Math.PI/4,Math.PI/4]){const bar=box(a,.71*scale,.16*scale,.16*scale,x,y,z,m);bar.rotation.y=angle}}
 else{const ring=mesh(a,new T.TorusGeometry(.29*scale,.085*scale,12,32),m,x,y,z);ring.rotation.x=-Math.PI/2}
}
function controlsForCells(a,layout,buttons,labels){
 const row=element('div','three-coords'),sel=element('select');sel.setAttribute('aria-label','3D board square');
 buttons.forEach((b,i)=>{if(b.disabled)return;const o=element('option','',labels[i]);o.value=String(i);sel.append(o)});
 const go=button('Select square',()=>{if(sel.value!=='')a.click(Number(sel.value))},!sel.options.length);
 sel.disabled=!sel.options.length;row.append(sel,go);layout.append(row)
}
function tic(root,s){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup(s.id,s.round),ultimate=s.id==='ultimate',size=ultimate?10.1:3.3;
  const source=[...root.querySelectorAll('.mini .cell')],labels=source.map((_,i)=>(ultimate?'Board '+(Math.floor(i/9)+1)+' · ':'')+'Square '+(i%9+1));
  if(source.length!==s.boards.length*9)return;
  const palette=[material(0xa05aff,.35,.2),material(0x52d5d1,.35,.2)];
  const base=material(tableColor(),.4,.3),dark=material(0x211b31),light=material(0x373049),allowed=material(0x49346d),closed=material(0x22212c);
  box(a,size+.5,.35,size+.5,0,-.3,0,base);
  for(let b=0;b<s.boards.length;b++){
   const bx=ultimate?(b%3-1)*3.4:0,bz=ultimate?(Math.floor(b/3)-1)*3.4:0;
   const open=!s.claims[b]&&(s.target===-1||s.target===b);
   box(a,3.19,.16,3.19,bx,-.04,bz,open?base:closed);
   for(let i=0;i<9;i++){
    const x=bx+i%3-1,z=bz+Math.floor(i/3)-1,v=s.boards[b][i],index=b*9+i;
    box(a,.91,.13,.91,x,.105,z,open?(source[index].disabled?dark:allowed):light);
    if(v)marker(a,v,x,z,.28,.9,palette);
    if(!source[index].disabled)pick(a,box(a,.93,.03,.93,x,.49,z,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),index)
   }
   if(ultimate&&s.claims[b]&&s.claims[b]!==3)marker(a,s.claims[b],bx,bz,.54,3.0,palette);
  }
  a.click=i=>{const b=source[i];if(b&&!b.disabled)b.click()};
  const {layout,stage}=shell(a,ultimate?(s.target<0?'Choose an open board.':'Play in board '+(s.target+1)):'Choose an empty square.');
  controlsForCells(a,layout,source,labels);attach(a,root,layout,stage)
 }catch(e){console.warn('3D tic-tac-toe unavailable',e);fallback()}
}
function chessToken(a,p,x,z,mat){
 const type=p.type, profiles={
 p:[[.28,0],[.30,.09],[.19,.15],[.13,.42],[.23,.48],[.22,.6],[0,.73]],
 r:[[.31,0],[.32,.11],[.22,.18],[.21,.64],[.31,.67],[.31,.78],[0,.78]],
 b:[[.29,0],[.31,.1],[.19,.18],[.12,.57],[.25,.65],[.19,.82],[0,1.02]],
 n:[[.31,0],[.32,.1],[.21,.19],[.22,.48],[.17,.62],[0,.68]],
 q:[[.32,0],[.34,.1],[.22,.18],[.15,.72],[.28,.82],[.24,1.03],[0,1.13]],
 k:[[.34,0],[.35,.1],[.22,.2],[.16,.75],[.3,.86],[.22,1.02],[0,1.07]]
 };
 const g=new T.LatheGeometry(profiles[type].map(([r,y])=>new T.Vector2(r,y)),24);
 mesh(a,g,mat,x,.16,z);
 if(type==='n'){const head=box(a,.28,.48,.43,x,.83,z-.06,mat);head.rotation.x=-.4;box(a,.23,.13,.33,x,1.05,z-.18,mat)}
 if(type==='r')for(let i=0;i<4;i++)box(a,.13,.13,.13,x+Math.cos(i*Math.PI/2)*.22,.99,z+Math.sin(i*Math.PI/2)*.22,mat);
 if(type==='k'){box(a,.11,.31,.11,x,1.36,z,mat);box(a,.31,.1,.11,x,1.39,z,mat)}
 if(type==='q')for(let i=0;i<6;i++)mesh(a,new T.SphereGeometry(.065,10,8),mat,x+Math.cos(i*Math.PI/3)*.20,1.25,z+Math.sin(i*Math.PI/3)*.20)
}
function strategy(root,s,flat){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup(s.id,s.round),source=[...root.querySelectorAll('.checker .cell')];
  if(source.length!==64)return;
  const light=material(0xc1b4d2,.6,0),dark=material(0x36304d,.5,.1),legal=material(0x27786f),chosen=material(0x8f00ff),rim=material(tableColor());
  const sides=s.id==='chess'?[material(0xf1e9d8,.4,.12),material(0x303445,.35,.3)]:[material(0x9b46f3),material(0x42c8d1)];
  box(a,8.6,.4,8.6,0,-.2,0,rim);
  for(let i=0;i<64;i++){
   const x=i%8-3.5,z=Math.floor(i/8)-3.5,b=source[i],v=s.a?.[i];
   box(a,.985,.16,.985,x,.08,z,b.classList.contains('chosen')?chosen:b.classList.contains('legal')?legal:(Math.floor(i/8)+i%8)%2?dark:light);
   const start=a.world.children.length;
   if(flat?.[i])chessToken(a,flat[i],x,z,sides[flat[i].color==='w'?0:1]);
   else if(v){const mat=sides[Math.abs(v)-1];mesh(a,new T.CylinderGeometry(.36,.38,.22,24),mat,x,.28,z);if(v<0)mesh(a,new T.CylinderGeometry(.28,.3,.13,24),mat,x,.45,z)}
   if(!b.disabled){for(const m of a.world.children.slice(start))if(m.isMesh)pick(a,m,i);pick(a,box(a,.97,.03,.97,x,.18,z,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),i)}
  }
  a.click=i=>{const b=source[i];if(b&&!b.disabled)b.click()};
  const {layout,stage}=shell(a,'Choose a piece, then a legal square.');
  controlsForCells(a,layout,source,source.map(b=>b.getAttribute('aria-label')));
  const promotion=root.querySelector('.promotion-control');if(promotion)layout.append(promotion);
  attach(a,root,layout,stage)
 }catch(e){console.warn('3D strategy board unavailable',e);fallback()}
}
function card(a,x,z,y,color,label,angle=0,back=false){
 const m=material(color,.55,.05),base=box(a,1.15,.085,1.7,x,y,z,m);base.rotation.y=angle;
 const c=document.createElement('canvas');c.width=192;c.height=280;const ctx=c.getContext('2d');
 ctx.fillStyle=back?'#171225':'#fff';ctx.fillRect(0,0,192,280);
 ctx.fillStyle='#'+new T.Color(color).getHexString();ctx.fillRect(8,8,176,264);
 ctx.save();ctx.translate(96,140);ctx.rotate(-.28);ctx.fillStyle=back?'#25173e':'rgba(20,15,30,.28)';ctx.beginPath();ctx.ellipse(0,0,64,102,0,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.fillStyle=back?'#cbb1ff':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 60px sans-serif';ctx.fillText(String(label).slice(0,5),96,140,150);
 if(!back){ctx.font='bold 24px sans-serif';ctx.textAlign='left';ctx.fillText(String(label).slice(0,4),15,28,95);ctx.save();ctx.translate(177,252);ctx.rotate(Math.PI);ctx.fillText(String(label).slice(0,4),0,0,95);ctx.restore()}
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 const face=mesh(a,new T.PlaneGeometry(1.12,1.66),new T.MeshBasicMaterial({map:texture}),x,y+.046,z);face.rotation.x=-Math.PI/2;face.rotateZ(angle);
 return base
}
function inlineStage(a,stage){stage.append(a.canvas);a.observer=new ResizeObserver(()=>{if(active===a)fit(a)});a.observer.observe(stage);fit(a)}
function uno(root,s){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup('uno',s.round),table=root.querySelector('.uno-table'),center=table?.querySelector('.uno-center');if(!center)return;
  const discard=A.unoCard(s.discard[0]);
  const palette={red:0xd83e43,green:0x209f60,blue:0x3074d4,yellow:0xe2b427},symbols={skip:'SKIP',reverse:'REV',draw2:'+2',wild:'WILD',draw4:'+4'};
  const rim=material(tableColor()),felt=material(0x242039,.8,0);
  mesh(a,new T.CylinderGeometry(4.3,4.3,.32,48),rim,0,-.2,0);mesh(a,new T.CylinderGeometry(4.05,4.05,.07,48),felt,0,.01,0);
  card(a,-.85,.1,.14,0x382554,'BOER',.12,true);
  card(a,.85,.1,.14,palette[discard.color]||palette[s.color]||0x352845,symbols[discard.value]??discard.value,-.12);
  const counts=s.counts||[];for(let i=0;i<counts.length;i++){
   const t=i/counts.length*Math.PI*2,x=Math.sin(t)*3.1,z=Math.cos(t)*3.1;
   mesh(a,new T.CylinderGeometry(.55,.55,.16,24),material(s.turn===i+1?0x9b46f3:0x49516b),x,.12,z);
   for(let k=0;k<Math.min(counts[i],5);k++)box(a,.52,.045,.75,x+(k-2)*.045,.25+k*.045,z,material(0x654d91))
  }
  const buttons=[...table.querySelectorAll('.uno-hand button')],p=role==='local'?s.turn:me();
  // Only render the displayed hand. Local pass-and-play must not reveal it until the player chooses to.
  const hand=buttons.length?(s.hands[p-1]||[]).slice(unoPage*6,unoPage*6+6):[];
  if(hand.length)box(a,Math.max(1.8,hand.length*1.25+.2),.16,1.95,0,.005,4.36,rim);
  hand.forEach((id,i)=>{const c=A.unoCard(id),x=(i-(hand.length-1)/2)*1.25,z=4.3+Math.abs(x)*.055;
   const token=card(a,x,z,.18,palette[c.color]||0x343044,symbols[c.value]??c.value,0);
   if(buttons[i]&&!buttons[i].disabled)pick(a,token,i+1)
  });
  const draw=[...table.querySelectorAll('.uno-controls button')].find(b=>b.textContent==='Draw card');
  if(draw&&!draw.disabled)pick(a,box(a,1.3,.04,1.8,-.85,.3,.1,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),0);
  a.click=i=>{const b=i===0?draw:buttons[i-1];if(b&&!b.disabled)b.click()};
  const {layout,stage,controls}=shell(a,String(s.color).toUpperCase()+' · '+s.deckCount+' in deck · '+(s.direction===1?'Clockwise':'Counterclockwise'));layout.classList.add('three-uno-stage');
  table.classList.add('has-three-uno');center.before(layout);inlineStage(a,stage)
 }catch(e){console.warn('3D UNO unavailable',e);fallback()}
}
function stationLabel(a,x,y,z,label){
 const c=document.createElement('canvas');c.width=256;c.height=100;const ctx=c.getContext('2d');ctx.fillStyle='#11101e';ctx.fillRect(0,0,256,100);
 ctx.fillStyle='#cfc7f8';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 30px sans-serif';ctx.fillText(label,128,50,235);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 return mesh(a,new T.PlaneGeometry(.86,.41),new T.MeshBasicMaterial({map:texture}),x,y,z)
}
function lobby(root,info){
 begin({id:'party-lobby'});if(!preferred||failed||!info)return;if(!T){ensure();return}
 try{
  const a=setup('party-lobby','lobby'),panel=root.querySelector('.party-lobby');if(!panel)return;
  const selector=panel.querySelector('select[aria-label="Party game"]'),opts=selector?[...selector.options]:[];
  const rim=material(tableColor()),floor=material(0x201c30),seat=material(0x4c3c6a),ready=material(0x38a78d);
  box(a,10,.3,6,0,-.22,0,rim);box(a,9.65,.06,5.65,0,-.02,0,floor);
  box(a,3.5,.5,2.5,0,.3,0,rim);
  for(let i=0;i<6;i++){const t=i*Math.PI/3,x=Math.sin(t)*2.5,z=Math.cos(t)*2.0,person=info.seats[i];box(a,.85,.5,.85,x,.25,z,seat);if(person){mesh(a,new T.SphereGeometry(.28,16,12),person.ready&&person.online?ready:material(0xb998ff),x,.95,z);mesh(a,new T.CylinderGeometry(.22,.31,.48,16),seat,x,.57,z)}}
  const stations=['classic','ultimate','connect','battleship','uno','chess'];for(let i=0;i<stations.length;i++){
   const x=i<3?-4:4,z=(i%3-1)*1.65,k=stations[i],o=opts.find(o=>o.value===k);
   const cabinet=box(a,1.0,.75,1.25,x,.38,z,seat);const screen=box(a,.92,.8,.20,x,.95,z-.36,rim);box(a,.7,.5,.025,x,.99,z-.23,material(info.game===k?0x9b46f3:0x46a5a9));
   const title=stationLabel(a,x,.99,z-.20,({classic:'TIC TAC TOE',ultimate:'ULTIMATE',connect:'CONNECT 4',battleship:'FLEET',uno:'UNO',chess:'CHESS'})[k]);
   if(o){pick(a,cabinet,k);pick(a,screen,k);pick(a,title,k)}
  }
  a.click=k=>{if(selector&&opts.some(o=>o.value===k)){selector.value=k;selector.dispatchEvent(new Event('change',{bubbles:true}))}};
  const {layout,stage}=shell(a,selector?'Tap a station or choose a game below.':'Private room · live seat status');layout.classList.add('three-lobby-stage');
  panel.prepend(layout);inlineStage(a,stage)
 }catch(e){console.warn('3D lobby unavailable',e);fallback()}
}

function discs(root,s){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup(s.id,s.round),go=s.id==='gomoku',n=go?15:8;
  const source=[...root.querySelectorAll(go?'.gomoku .cell':'.reversi-board .cell')];if(source.length!==n*n)return;
  const rim=material(tableColor()),board=material(go?0x504067:0x234d4b,.75,0),line=material(0x1a1827,.85,0),hint=material(0x50c8aa,.6,0);
  const pieces=[material(0xa05aff,.35,.2),material(0x55d8d7,.35,.2)];
  const stone=new T.SphereGeometry(.39,16,12),disc=new T.CylinderGeometry(.37,.37,.20,24);
  box(a,n+.7,.32,n+.7,0,-.25,0,rim);box(a,n+.1,.16,n+.1,0,.02,0,board);
  for(let i=0;i<(go?n:n+1);i++){const q=i-(go?(n-1)/2:n/2);box(a,.023,.018,go?n-1:n,q,.12,0,line);box(a,go?n-1:n,.018,.023,0,.12,q,line)}
  for(let i=0;i<n*n;i++){
   const x=i%n-(n-1)/2,z=Math.floor(i/n)-(n-1)/2,v=s.a[i],b=source[i];
   if(v){const m=mesh(a,go?stone:disc,pieces[v-1],x,.24,z);if(go)m.scale.y=.45}
   if(!b.disabled){
    if(!go)mesh(a,new T.CylinderGeometry(.10,.10,.025,12),hint,x,.14,z);
    pick(a,box(a,.96,.025,.96,x,.30,z,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),i)
   }
  }
  a.click=i=>{const b=source[i];if(b&&!b.disabled)b.click()};
  const {layout,stage}=shell(a,go?'Place five stones in a row.':'Purple '+s.a.filter(v=>v===1).length+' · Cyan '+s.a.filter(v=>v===2).length);
  controlsForCells(a,layout,source,source.map((_,i)=>String.fromCharCode(65+i%n)+(Math.floor(i/n)+1)));attach(a,root,layout,stage)
 }catch(e){console.warn('3D disc board unavailable',e);fallback()}
}
function dots(root,s){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup(s.id,s.round),source=[...root.querySelectorAll('.dots .edge')];if(source.length!==40)return;
  const rim=material(tableColor()),surface=material(0x211c34),neutral=material(0x55516c),pin=material(0xc1b7dc);
  const sides=[material(0xa05aff),material(0x55d8d7)],fill=[material(0x543278),material(0x285b63)],labels=[];
  box(a,8.8,.36,8.8,0,-.23,0,rim);box(a,8.35,.10,8.35,0,.02,0,surface);
  for(let r=0;r<4;r++)for(let c=0;c<4;c++){const v=s.box[r*4+c];if(v)box(a,1.79,.06,1.79,c*2-3,.12,r*2-3,fill[v-1])}
  let k=0;
  for(let r=0;r<9;r++)for(let c=0;c<9;c++){
   const x=c-4,z=r-4;
   if(r%2===0&&c%2===0){mesh(a,new T.SphereGeometry(.17,16,12),pin,x,.22,z);continue}
   if(r%2===1&&c%2===1)continue;
   const horizontal=r%2===0,i=horizontal?(r/2)*4+Math.floor(c/2):Math.floor(r/2)*5+c/2,v=(horizontal?s.h:s.v)[i],b=source[k];
   box(a,horizontal?1.72:.13,.12,horizontal?.13:1.72,x,.17,z,v?sides[v-1]:neutral);
   if(!b.disabled)pick(a,box(a,horizontal?1.65:.65,.025,horizontal?.65:1.65,x,.32,z,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),k);
   labels.push((horizontal?'Horizontal':'Vertical')+' · row '+(Math.floor(r/2)+1)+', col '+(Math.floor(c/2)+1));k++
  }
  a.click=i=>{const b=source[i];if(b&&!b.disabled)b.click()};
  const {layout,stage}=shell(a,'Boxes: '+s.score[0]+' / '+s.score[1]);controlsForCells(a,layout,source,labels);attach(a,root,layout,stage)
 }catch(e){console.warn('3D Dots & Boxes unavailable',e);fallback()}
}
window.arcade3D={begin,connect,battle,tic,strategy,uno,lobby,discs,dots,dispose};
label();
})();
