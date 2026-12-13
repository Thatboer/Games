/* Boer Arcade 3D: presentation only. Existing engines own every game action.
   Three.js r180 (MIT), loaded only when requested. No external artwork. */
(function(){
'use strict';
const partyArenas={groupGolf:'golf',groupPong:'pong',groupSnake:'snake',groupDraw:'draw',groupReaction:'reaction'};
const supported=new Set([...threeGames,...Object.keys(partyArenas),'memory','quiz','rps','party-lobby']);
const toggle=document.getElementById('view3D');
const homeView=document.getElementById('preferredView'),homeQuality=document.getElementById('preferredQuality'),homeFinish=document.getElementById('preferredFinish');
const outfits={seat:'Seat color',violet:'Electric Violet',slate:'Slate',teal:'Teal'};
const outfitColors={violet:0x8f00ff,slate:0x8694ab,teal:0x29bcae};
let outfit='seat';
let T=null,load=null,failed=false,active=null,quality='medium',angle=0,preferred=false,finish='theme';
try{preferred=localStorage.getItem('boer.arcade.3d')==='on';quality=localStorage.getItem('boer.arcade.3d.quality')||'medium';finish=localStorage.getItem('boer.arcade.3d.finish')||'theme';const saved=localStorage.getItem('boer.arcade.3d.outfit');if(Object.hasOwn(outfits,saved))outfit=saved}catch{}
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!['auto','low','medium','high','ultra'].includes(quality))quality='medium';
if(!['theme','walnut','slate','onyx','brass'].includes(finish))finish='theme';
function syncSettings(){if(homeView)homeView.value=preferred?'3d':'2d';if(homeQuality)homeQuality.value=quality;if(homeFinish)homeFinish.value=finish}
function setPreference(next){if(failed&&next)return;preferred=next;save();label();if(preferred&&screen==='game')ensure();else if(!preferred)dispose();if(screen==='game')render()}

function save(){syncSettings();try{localStorage.setItem('boer.arcade.3d',preferred?'on':'off');localStorage.setItem('boer.arcade.3d.quality',quality);localStorage.setItem('boer.arcade.3d.finish',finish)}catch{}}
function label(){
 const loading=preferred&&!!load;
 toggle.textContent=failed?'2D only':loading?'Loading 3D…':preferred?'2D view':'3D view';
 toggle.setAttribute('aria-busy',String(loading));
 toggle.setAttribute('aria-pressed',String(preferred&&!failed));
 toggle.disabled=failed;
 toggle.title=failed?'3D unavailable on this device. Original boards remain available.':loading?'Switch back to 2D while the board loads':'Switch between 2D and 3D boards';
}
function begin(s){if(active?.id==='battleship'&&active.coordInputs?.every(e=>e.isConnected)){const [r,c]=active.coordInputs;active.coordIndex=Number(r.value)*10+Number(c.value)}toggle.hidden=!s||!supported.has(s.id);label();if(!s||!supported.has(s.id)||!preferred||failed||active&&active.id!==s.id)dispose()}
function dispose(){
 const a=active;active=null;if(!a)return;
 cancelAnimationFrame(a.frame);cancelAnimationFrame(a.autoFrame||0);cancelCamera(a);stopMovement(a);a.observer?.disconnect();clearWorld(a);trimCardTextures(a,0);
 if(a.arena){a.arena.layout.remove();if(a.arena.source)a.arena.source.hidden=false}
 a.key.shadow.dispose();a.renderer.dispose();a.renderer.forceContextLoss();a.canvas.remove();
}
function clearWorld(a){
 if (!a.world) return;
 const geometries = new Set(), materials = new Set(), textures = new Set();
 a.world.traverse(object => {
  if (object.isInstancedMesh) object.dispose();
  if (object.geometry) geometries.add(object.geometry);
  if (!object.material) return;
  for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
   materials.add(material);
   if (material.map && !material.map.userData?.boerCardFace) textures.add(material.map);
  }
 });
 for (const geometry of geometries) geometry.dispose();
 for (const material of materials) material.dispose();
 for (const texture of textures) texture.dispose();
 a.scene.remove(a.world);
 a.world = null;
}
function fallback(){failed=true;preferred=false;dispose();syncSettings();label();if(typeof render==='function'&&screen==='game')render()}
function ensure(){
 if(T||failed||load)return;
 load=import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js').then(m=>{T=m;load=null;label();if(preferred&&screen==='game')render()}).catch(()=>{load=null;fallback()});
 label();
}
toggle.onclick=()=>setPreference(!preferred);
if(homeView)homeView.onchange=()=>setPreference(homeView.value==='3d');
if(homeQuality)homeQuality.onchange=()=>{quality=homeQuality.value;save()};
if(homeFinish)homeFinish.onchange=()=>{finish=homeFinish.value;save()};
syncSettings();
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function button(text,fn,disabled=false){const b=element('button','btn',text);b.type='button';b.onclick=fn;b.disabled=disabled;return b}
function makeActive(id){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setClearColor(0x10101b);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,150);
 scene.add(new T.HemisphereLight(0xeee5ff,0x353047,2.05));
 const key=new T.DirectionalLight(0xfff4e6,2.85);key.position.set(-6,13,9);scene.add(key);
 const fill=new T.DirectionalLight(0xa493ff,1.35);fill.position.set(9,6,-10);scene.add(fill);
 const canvas=renderer.domElement;canvas.className='arcade-three-canvas';canvas.setAttribute('aria-label','3D '+({'connect':'Connect Four','battleship':'Battleship','classic':'Tic-Tac-Toe','ultimate':'Ultimate Tic-Tac-Toe','chess':'Chess','checkers':'Checkers','uno':'UNO table','party-lobby':'party arcade lobby','gomoku':'Gomoku','reversi':'Reversi','dots':'Dots & Boxes'}[id]||id));
 const a={id,renderer,scene,key,camera,canvas,world:null,targets:[],frame:0,observer:null,previous:null,round:null,animations:[],stacked:false,resize:null,click:null};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(active===a)fallback()});
 const ray=new T.Raycaster(),pos=new T.Vector2();
 let drag=null;
 canvas.addEventListener('pointerdown',e=>{
  if(active!==a||!e.isPrimary||e.button!==0)return;
  if(a.cameraTheta!==undefined){a.yaw=a.cameraTheta-presetTheta(a);a.pitch=a.cameraPitch||0;cancelCamera(a)}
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
  if(!e.isPrimary||e.button!==0||moved||active!==a||!a.click||!a.targets.length)return;
  const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
  pos.set((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height*2-1));
  ray.setFromCamera(pos,a.viewCamera||a.camera);const hit=ray.intersectObjects(a.targets,false)[0];if(hit)a.click(hit.object.userData.pick)
 });
 return a
}
function material(color,roughness=.48,metalness=.12){return new T.MeshStandardMaterial({color,roughness,metalness})}
function mesh(a,geometry,mat,x=0,y=0,z=0){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);m.castShadow=m.receiveShadow=mat.isMeshStandardMaterial&&!mat.transparent;a.world.add(m);return m}
function box(a,w,h,d,x,y,z,mat){const k=[w,h,d].join(',');let g=a.boxes.get(k);if(!g){g=new T.BoxGeometry(w,h,d);a.boxes.set(k,g)}return mesh(a,g,mat,x,y,z)}
function pick(a,m,value){m.userData.pick=value;a.targets.push(m);return m}
function setup(id,round){
 if(!T){ensure();return null}
 if(!active||active.id!==id){dispose();active=makeActive(id)}
 const a=active;cancelAnimationFrame(a.frame);cancelAnimationFrame(a.autoFrame||0);cancelCamera(a);stopMovement(a);a.observer?.disconnect();clearWorld(a);trimCardTextures(a,32);
 if(a.round!==round){a.previous=null;a.round=round;a.unoPresentation=null}
 a.world=new T.Group();a.scene.add(a.world);a.targets=[];a.animations=[];a.boxes=new Map();a.click=null;a.onResize=null;a.avatars=null;return a
}
function effectiveQuality(a){
 if(quality!=='auto')return quality;
 if(!a.autoLevel){
  const cores=navigator.hardwareConcurrency||4,memory=navigator.deviceMemory||4;
  a.autoLevel=cores<=2||memory<=2?'low':'medium';
 }
 return a.autoLevel
}
function paint(a,camera){
 if(document.hidden)return;
 const started=performance.now();
 a.renderer.render(a.scene,camera);
 if(quality!=='auto')return;
 const elapsed=performance.now()-started,samples=a.autoSamples||(a.autoSamples=[]);
 samples.push(elapsed);if(samples.length<16)return;
 const median=samples.slice().sort((x,y)=>x-y)[8];samples.length=0;
 const levels=['low','medium','high'],current=levels.indexOf(effectiveQuality(a));
 // Render submission duration is a conservative CPU-side signal, not a GPU benchmark.
 const next=median>24?Math.max(0,current-1):median<6&&navigator.hardwareConcurrency>=6?Math.min(2,current+1):current;
 if(next!==current&&performance.now()-(a.autoChanged||0)>2500){a.autoLevel=levels[next];a.autoChanged=performance.now();cancelAnimationFrame(a.autoFrame||0);a.autoFrame=requestAnimationFrame(()=>{if(active===a&&quality==='auto')fit(a)})}
}
function tuneShadows(a){
 const preset=effectiveQuality(a),size=preset==='ultra'?1024:preset==='high'?512:0;
 a.canvas.dataset.effectiveQuality=preset;
 if(size===a.shadowSize)return;
 a.shadowSize=size;
 const {shadow}=a.key;
 a.renderer.shadowMap.enabled=a.key.castShadow=!!size;
 a.renderer.shadowMap.type=T.PCFShadowMap;
 a.canvas.dataset.shadows=size?String(size):'off';
 if(shadow.map){shadow.map.dispose();shadow.map=null}
 if(size){
  shadow.mapSize.set(size,size);
  Object.assign(shadow.camera,{left:-11,right:11,top:11,bottom:-11,near:.25,far:40});
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias=.035;
 }
 // Existing meshes must pick up the new lighting program when the preset changes.
 a.world.traverse(o=>{if(o.material)o.material.needsUpdate=true})
}
function stopMovement(a){clearTimeout(a.moveDelay);clearInterval(a.moveRepeat);a.moveDelay=a.moveRepeat=0}
function holdMovement(a,b,move) {
 b.onclick = event => {
  if (event.detail === 0) move();
 };
 b.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0 || document.hidden) return;
  stopMovement(a);
  b.setPointerCapture?.(event.pointerId);
  move();
  const repeat = () => {
   if (active !== a || !b.isConnected || document.hidden) {
    stopMovement(a);
    return false;
   }
   move();
   return true;
  };
  a.moveDelay = setTimeout(() => {
   if (repeat()) a.moveRepeat = setInterval(repeat, 145);
  }, 260);
 });
 for (const name of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) {
  b.addEventListener(name, () => stopMovement(a));
 }
}
function presetTheta(a){return (a.id==='connect'?[.16,-.28,.45]:[0,-.32,.32])[angle%3]}
function cancelCamera(a){
 cancelAnimationFrame(a.cameraFrame||0);a.cameraFrame=0;a.cameraTheta=undefined;a.cameraPitch=undefined;
 a.canvas.dataset.cameraMoving='false'
}
function changeCamera(a){
 const from=a.cameraTheta??(presetTheta(a)+(a.yaw||0)),fromPitch=a.cameraPitch??(a.pitch||0);
 cancelCamera(a);angle=(angle+1)%3;a.yaw=0;a.pitch=0;
 if(reduced()||a.walkMode){fit(a);return}
 const to=presetTheta(a),start=performance.now();a.cameraTheta=from;a.cameraPitch=fromPitch;a.canvas.dataset.cameraMoving='true';
 const step=now=>{
  if(active!==a)return;
  const t=reduced()?1:Math.min(1,(now-start)/280),ease=t*t*(3-2*t);
  a.cameraTheta=from+(to-from)*ease;a.cameraPitch=fromPitch*(1-ease);
  if(t>=1){cancelCamera(a);fit(a);return}
  fit(a);a.cameraFrame=requestAnimationFrame(step)
 };
 a.cameraFrame=requestAnimationFrame(step)
}
function fit(a){
 if(document.hidden||!a.world||!a.canvas.parentElement)return;
 const rect=a.canvas.parentElement.getBoundingClientRect();if(rect.width<10||rect.height<10)return;
 tuneShadows(a);
 const aspect=rect.width/rect.height,ratio={low:1,medium:1.25,high:1.7,ultra:2}[effectiveQuality(a)]||1.25;
 const pixels=Math.min(window.devicePixelRatio||1,ratio,Math.sqrt(4200000/(rect.width*rect.height)));
 const w=Math.round(rect.width),h=Math.round(rect.height);
 if(a.pixelRatio!==pixels){a.pixelRatio=pixels;a.renderer.setPixelRatio(pixels)}
 if(a.width!==w||a.height!==h){a.width=w;a.height=h;a.renderer.setSize(w,h,false)}
 if(a.walkMode){
  const {seat,poses,initial}=window.arcadeParty.lobbyMotion();
  const local=a.avatars?.get(seat),target=local?.userData.chair||poses.get(seat)||initial;
  const {heading}=target,{x,z}=local?.userData.positioned?local.position:target;
  const dir=[0,Math.PI/2,Math.PI,-Math.PI/2][heading],dx=Math.sin(dir),dz=-Math.cos(dir);
  const cam=a.walkCamera;cam.aspect=aspect;cam.updateProjectionMatrix();
  if(a.walkMode===1){
   const cameraPosition=PartyLobby.walkCameraPosition({x,z,heading},a.roomStyle);
   cam.position.set(cameraPosition.x,2.1,cameraPosition.z);cam.lookAt(x+dx*1.7,.33,z+dz*1.7)
  }
  else{cam.position.set(x,1.15,z);cam.lookAt(x+dx,1.06,z+dz)}
  cam.updateMatrixWorld(true);a.viewCamera=cam;paint(a,cam);return
 }
 a.viewCamera=null;
 const bounds=a.arena?.bounds||new T.Box3().setFromObject(a.world),center=bounds.getCenter(new T.Vector3());
 const theta=a.cameraTheta??(presetTheta(a)+(a.yaw||0)),dist=32;
 const tilt=Math.max(.08,Math.min(1.43,(a.id==='connect'?.18:a.id==='ultimate'?1.23:1.04)+(a.cameraPitch??a.pitch??0)));
 a.camera.position.copy(center).add(new T.Vector3(Math.sin(theta)*dist,Math.tan(tilt)*dist,Math.cos(theta)*dist));a.camera.lookAt(center);a.camera.updateMatrixWorld(true);
 let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
  const v=new T.Vector3(x,y,z).applyMatrix4(a.camera.matrixWorldInverse);minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y)
 }
 const hh=Math.max((maxY-minY)/2,(maxX-minX)/(2*aspect))*1.07,hw=hh*aspect;
 const mx=(minX+maxX)/2,my=(minY+maxY)/2;
 a.camera.left=mx-hw;a.camera.right=mx+hw;a.camera.top=my+hh;a.camera.bottom=my-hh;a.camera.updateProjectionMatrix();paint(a,a.camera)
}
function attach(a,root,layout,stage){
 stage.append(a.canvas);root.replaceChildren(layout);a.observer=new ResizeObserver(()=>{if(active===a){if(a.onResize?.())return;fit(a)}});a.observer.observe(stage);fit(a);
 animatePieces(a)
}
function animationStatus(a){
 a.canvas.dataset.animationCount=String(a.animations.length);
 a.canvas.dataset.animationOffset=String(a.animations.reduce((n,m)=>Math.max(n,m.end?m.mesh.position.distanceTo(m.end):Math.abs(m.mesh.position.y-m.to)),0));
 a.canvas.dataset.animationKinds=[...new Set(a.animations.map(m=>m.kind||'piece'))].join(',');
}
function animateParts(a,parts,dx=0,dz=0,height=.46,kind='piece'){
 if(!parts.length||reduced())return;
 const pivot=new T.Group();a.world.add(pivot);for(const part of parts)pivot.add(part);
 const end=new T.Vector3(),start=new T.Vector3(dx,height,dz);pivot.position.copy(start);
 a.animations.push({mesh:pivot,start,end,arc:(dx||dz)?.12:0,kind})
}
function settleMove(m){if(m.end)m.mesh.position.copy(m.end);else m.mesh.position.y=m.to}
function animatePieces(a){
 if(reduced()){for(const m of a.animations)settleMove(m);a.animations=[]}
 animationStatus(a);
 if(!a.animations.length)return;
 const start=performance.now();
 const step=now=>{
  if(active!==a)return;
  let pending=false;
  for(const move of a.animations){
   const t=reduced()?1:Math.max(0,Math.min(1,(now-start-(move.delay||0))/380)),ease=t*t*(3-2*t);
   if(move.end){move.mesh.position.lerpVectors(move.start,move.end,ease);move.mesh.position.y+=Math.sin(Math.PI*t)*(move.arc||0)}else move.mesh.position.y=move.from+(move.to-move.from)*ease;
   if(t<1)pending=true;
  }
  paint(a,a.camera);
  if(!pending){a.animations=[];a.frame=0}animationStatus(a);
  if(pending)a.frame=requestAnimationFrame(step)
 };
 a.frame=requestAnimationFrame(step)
}
const tableFinishes={walnut:0x634331,slate:0x465368,onyx:0x242334,brass:0x865839};
const boardStyles={
 'board-marble':{light:0xe3d9ce,dark:0x526573,accent:0x60747f,grid:0x292b36},
 'board-graphite':{light:0x7b8798,dark:0x262d39,accent:0x3b4a61,grid:0x141822}
};
const equippedBoardStyle=()=>boardStyles[window.arcadeCosmetic?.('board')];
function tableColor(){if(Object.hasOwn(tableFinishes,finish))return tableFinishes[finish];const equipped=window.arcadeCosmetic?.('table');if(equipped==='table-carbon')return 0x20252f;if(equipped==='table-copper')return 0x9a593e;const c=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim();return /^#[0-9a-f]{6}$/i.test(c)?new T.Color(c).multiplyScalar(.35):0x403174}
function shell(a,help){
 const layout=element('div','arcade-three-layout'),stage=element('div','arcade-three-stage'),controls=element('div','arcade-three-tools');
 const camera=button('Camera',()=>changeCamera(a));camera.setAttribute('aria-label','Change 3D camera angle');camera.title='Drag the board to orbit; use Camera to reset and change the preset';
 const q=element('select');q.setAttribute('aria-label','3D graphics quality');
 for(const name of ['auto','low','medium','high','ultra']){const o=element('option','',name[0].toUpperCase()+name.slice(1));o.value=name;if(name==='high'||name==='ultra')o.textContent+=' + shadows';q.append(o)}q.value=quality;q.onchange=()=>{quality=q.value;a.autoSamples=[];a.autoLevel=null;save();fit(a)};
 const f=element('select');f.setAttribute('aria-label','3D table finish');for(const [v,n] of [['theme','Theme'],['walnut','Walnut'],['slate','Slate'],['onyx','Onyx'],['brass','Brass']]){const o=element('option','',n);o.value=v;f.append(o)}f.value=finish;f.onchange=()=>{finish=f.value;save();render()};
 controls.append(element('span','three-hint',help),camera,q,f);layout.append(stage,controls);return {layout,stage,controls}
}
function connect(root,s,options){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup('connect',s.round);if(!a)return;
  const style=equippedBoardStyle();
  const frame=material(style?.accent??tableColor(),.4,.3),rail=material(style?.dark??0x211b37),purple=material(0x9b46f3,.33,.15),cyan=material(0x42c8d1,.33,.15);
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
 const hull=material(selected?0xa27afa:0x9cacc0,.32,.55),deck=material(0x3b4d66,.55,.3),trim=material(0xd0d8e5,.38,.32),windowMat=material(0x233349,.28,.22);
 const shape=new T.Shape(),l=model.len*.94;shape.moveTo(-l/2,0);shape.lineTo(-l/2+.32,-.37);shape.lineTo(l/2-.36,-.37);shape.lineTo(l/2,0);shape.lineTo(l/2-.36,.37);shape.lineTo(-l/2+.32,.37);shape.closePath();
 const m=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:.22,bevelEnabled:false}),hull);m.rotation.x=-Math.PI/2;group.add(m);
 const add=(w,h,d,px,py,pz,mat)=>{const b=new T.Mesh(new T.BoxGeometry(w,h,d),mat);b.position.set(px,py,pz);group.add(b)};
 add(l*.76,.10,.55,0,.24,0,deck);add(l*.25,.23,.37,-l*.14,.40,0,trim);add(l*.22,.08,.39,-l*.14,.54,0,windowMat);add(.16,.14,.16,l*.13,.35,0,trim);for(const side of [-1,1])add(l*.60,.045,.035,0,.30,side*.29,trim);if(model.len>=4){add(l*.16,.15,.31,l*.26,.33,0,trim);add(l*.10,.06,.22,l*.26,.435,0,windowMat)}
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
  const style=equippedBoardStyle();
  const base=material(tableColor(),.4,.3),dark=material(style?.dark??0x211b31),light=material(style?.light??0x373049),allowed=material(style?.accent??0x49346d),closed=material(0x22212c);
  box(a,size+.5,.35,size+.5,0,-.3,0,base);
  for(let b=0;b<s.boards.length;b++){
   const bx=ultimate?(b%3-1)*3.4:0,bz=ultimate?(Math.floor(b/3)-1)*3.4:0;
   const open=!s.claims[b]&&(s.target===-1||s.target===b);
   box(a,3.19,.16,3.19,bx,-.04,bz,open?base:closed);
   for(let i=0;i<9;i++){
    const x=bx+i%3-1,z=bz+Math.floor(i/3)-1,v=s.boards[b][i],index=b*9+i;
    box(a,.91,.13,.91,x,.105,z,open?(source[index].disabled?dark:allowed):light);
    if(v){const start=a.world.children.length;marker(a,v,x,z,.28,.9,palette);if(a.previous&&a.previous[index]===0)animateParts(a,a.world.children.slice(start))}
    if(!source[index].disabled)pick(a,box(a,.93,.03,.93,x,.49,z,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),index)
   }
   if(ultimate&&s.claims[b]&&s.claims[b]!==3)marker(a,s.claims[b],bx,bz,.54,3.0,palette);
  }
  a.previous=s.boards.flat();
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
 const g=new T.LatheGeometry(profiles[type].map(([r,y])=>new T.Vector2(r,y)),32);
 mesh(a,g,mat,x,.16,z);
 const ring=mesh(a,new T.TorusGeometry(.235,.026,8,32),mat,x,.30,z);ring.rotation.x=Math.PI/2;
 if(type==='b'){const cap=mesh(a,new T.SphereGeometry(.095,14,10),mat,x,1.18,z);const band=box(a,.08,.24,.08,x+.08,1.07,z,mat);band.rotation.z=.45}
 if(type==='p')mesh(a,new T.SphereGeometry(.16,16,12),mat,x,.81,z);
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
  const style=equippedBoardStyle();
  const light=material(style?.light??0xc1b4d2,.6,0),dark=material(style?.dark??0x36304d,.5,.1),legal=material(0x27786f),chosen=material(0x8f00ff),rim=material(tableColor());
  const codes=flat?flat.map(p=>p?p.color+p.type:''):s.a.map(v=>v?String(v):''),previous=a.previous,used=new Set();
  const sideOf=v=>s.id==='chess'?v[0]:Math.sign(Number(v));
  const sides=s.id==='chess'?[material(0xf1e9d8,.4,.12),material(0x303445,.35,.3)]:[material(0x9b46f3),material(0x42c8d1)];
  box(a,8.6,.4,8.6,0,-.2,0,rim);
  for(let i=0;i<64;i++){
   const x=i%8-3.5,z=Math.floor(i/8)-3.5,b=source[i],v=s.a?.[i];
   box(a,.985,.16,.985,x,.08,z,b.classList.contains('chosen')?chosen:b.classList.contains('legal')?legal:(Math.floor(i/8)+i%8)%2?dark:light);
   const start=a.world.children.length;
   if(flat?.[i])chessToken(a,flat[i],x,z,sides[flat[i].color==='w'?0:1]);
   else if(v){const mat=sides[Math.abs(v)-1];mesh(a,new T.CylinderGeometry(.36,.38,.22,24),mat,x,.28,z);if(v<0)mesh(a,new T.CylinderGeometry(.28,.3,.13,24),mat,x,.45,z)}
   const parts=a.world.children.slice(start);
   if(!b.disabled){for(const m of parts)if(m.isMesh)pick(a,m,i);pick(a,box(a,.97,.03,.97,x,.18,z,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),i)}
   if(previous&&codes[i]&&previous[i]!==codes[i]&&parts.length){
    let from=previous.findIndex((p,j)=>j!==i&&!used.has(j)&&p===codes[i]&&!codes[j]);
    if(from<0)from=previous.findIndex((p,j)=>j!==i&&!used.has(j)&&p&&sideOf(p)===sideOf(codes[i])&&!codes[j]);
    if(from>=0){used.add(from);animateParts(a,parts,from%8-i%8,Math.floor(from/8)-Math.floor(i/8),.12,'slide')}
    else animateParts(a,parts)
   }
  }
  a.click=i=>{const b=source[i];if(b&&!b.disabled)b.click()};
  a.previous=codes.slice();
  const {layout,stage}=shell(a,'Choose a piece, then a legal square.');
  controlsForCells(a,layout,source,source.map(b=>b.getAttribute('aria-label')));
  const promotion=root.querySelector('.promotion-control');if(promotion)layout.append(promotion);
  attach(a,root,layout,stage)
 }catch(e){console.warn('3D strategy board unavailable',e);fallback()}
}
function trimCardTextures(a, keep) {
 const cache=a.cardTextures;
 while(cache&&cache.size>keep){
  const [key,texture]=cache.entries().next().value;
  cache.delete(key);
  texture.dispose();
 }
}
function cardTexture(a,color,label,back) {
 const cardStyle=window.arcadeCosmetic?.('card');
 const cache=a.cardTextures||(a.cardTextures=new Map());
 const key=JSON.stringify([cardStyle,color,label,back]),cached=cache.get(key);
 if(cached){
  cache.delete(key);
  cache.set(key,cached);
  return cached;
 }
 const c=document.createElement('canvas');c.width=192;c.height=280;const ctx=c.getContext('2d');
 ctx.fillStyle=back?'#171225':'#fff';ctx.fillRect(0,0,192,280);
 ctx.fillStyle='#'+new T.Color(color).getHexString();ctx.fillRect(8,8,176,264);
 const sheen=ctx.createLinearGradient(8,8,184,272);sheen.addColorStop(0,'rgba(255,255,255,.18)');sheen.addColorStop(.45,'rgba(255,255,255,0)');sheen.addColorStop(1,'rgba(0,0,0,.28)');ctx.fillStyle=sheen;ctx.fillRect(8,8,176,264);ctx.strokeStyle='rgba(255,255,255,.55)';ctx.lineWidth=2;ctx.strokeRect(13,13,166,254);
 if(cardStyle==='card-prism'){const foil=ctx.createLinearGradient(0,0,192,280);foil.addColorStop(0,'#aaffff44');foil.addColorStop(.45,'#ffffff00');foil.addColorStop(.8,'#ffbaff55');ctx.fillStyle=foil;ctx.fillRect(8,8,176,264)}else if(cardStyle==='card-classic'){ctx.strokeStyle='#ffffffdd';ctx.lineWidth=5;ctx.strokeRect(18,18,156,244)}
 for(let i=0;i<5;i++){ctx.strokeStyle='rgba(255,255,255,.13)';ctx.beginPath();ctx.moveTo(15,46+i*12);ctx.lineTo(46+i*12,15);ctx.stroke();ctx.beginPath();ctx.moveTo(177,234-i*12);ctx.lineTo(146-i*12,265);ctx.stroke()}
 ctx.save();ctx.translate(96,140);ctx.rotate(-.28);ctx.fillStyle=back?'#25173e':'rgba(20,15,30,.28)';ctx.beginPath();ctx.ellipse(0,0,64,102,0,0,Math.PI*2);ctx.fill();ctx.restore();
 ctx.fillStyle=back?'#cbb1ff':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 60px sans-serif';ctx.fillText(String(label).slice(0,5),96,140,150);
 if(!back){ctx.font='bold 24px sans-serif';ctx.textAlign='left';ctx.fillText(String(label).slice(0,4),15,28,95);ctx.save();ctx.translate(177,252);ctx.rotate(Math.PI);ctx.fillText(String(label).slice(0,4),0,0,95);ctx.restore()}
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 texture.userData.boerCardFace=true;
 cache.set(key,texture);
 return texture;
}
function card(a,x,z,y,color,label,angle=0,back=false){
 const m=material(color,.55,.05),base=box(a,1.15,.085,1.7,x,y,z,m);base.rotation.y=angle;
 const texture=cardTexture(a,color,label,back);
 const face=mesh(a,new T.PlaneGeometry(1.12,1.66),new T.MeshBasicMaterial({map:texture}),x,y+.046,z);face.rotation.x=-Math.PI/2;face.rotateZ(angle);
 const pivot=new T.Group();a.world.add(pivot);pivot.add(base,face);
 return base
}
function liftCard(a,card,delay=0,kind='deal'){
 if(reduced())return;
 const pivot=card.parent;
 pivot.position.y=.66;
 a.animations.push({mesh:pivot,from:.66,to:0,delay,kind})
}
function inlineStage(a,stage){stage.append(a.canvas);a.observer=new ResizeObserver(()=>{if(active===a)fit(a)});a.observer.observe(stage);fit(a);animatePieces(a)}
function uno(root,s){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup('uno',s.round),table=root.querySelector('.uno-table'),center=table?.querySelector('.uno-center');if(!center)return;
  const discard=A.unoCard(s.discard[0]);
  const palette={red:0xd83e43,green:0x209f60,blue:0x3074d4,yellow:0xe2b427},symbols={skip:'SKIP',reverse:'REV',draw2:'+2',wild:'WILD',draw4:'+4'};
  const rim=material(tableColor()),felt=material(0x242039,.8,0);
  mesh(a,new T.CylinderGeometry(4.3,4.3,.32,48),rim,0,-.2,0);mesh(a,new T.CylinderGeometry(4.05,4.05,.07,48),felt,0,.01,0);
  card(a,-.85,.1,.14,0x382554,'BOER',.12,true);
  const token=card(a,.85,.1,.14,palette[discard.color]||palette[s.color]||0x352845,symbols[discard.value]??discard.value,-.12);
  const previous=a.unoPresentation;
  if(previous?.round===s.round&&previous.discard!==s.discard[0])liftCard(a,token,0,'discard');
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
   if(previous?.round!==s.round||previous?.visibleSeat!==p)liftCard(a,token,i*45);
   if(buttons[i]&&!buttons[i].disabled)pick(a,token,i+1)
  });
  a.unoPresentation={round:s.round,discard:s.discard[0],visibleSeat:hand.length?p:null};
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
const avatarColors={violet:0x8f00ff,teal:0x28afa5,navy:0x2a3b68,ivory:0xe6e2d8};
function avatarModel(a,person,shade,chair){
 const appearance=PartyLobby.cleanAppearance(person.appearance)||PartyLobby.defaultAppearance();
 const player=new T.Group(),coat=material(avatarColors[appearance.shirtColor]??shade),visor=material(0x171123,.25,.65);
 const skin=material(0xaeb7cf,.44,.15),hair=material(0x40364f),hat=material(0x57506e),pants=material({charcoal:0x34313e,denim:0x345676,sand:0x9e8664}[appearance.trousers]),shoes=material({black:0x171921,white:0xe5e5ec,violet:0x8f00ff}[appearance.shoes]),trim=material(0xc7bbdf,.35,.1);
 const part=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;player.add(o);return o};
 const cub=(w,h,d,m,x,y,z)=>part(new T.BoxGeometry(w,h,d),m,x,y,z);
 const y=chair?.15:0,bodyY=.65+y,headY=1.05+y,limbs=[];
 part(new T.CapsuleGeometry(.19,.31,4,12),coat,0,bodyY,0);
 part(new T.SphereGeometry(.22,20,14),skin,0,headY,0);
 cub(.32,.11,.13,visor,0,headY,-.17);
 for(const side of [-1,1]){
  const arm=part(new T.CapsuleGeometry(.075,.25,4,8),coat,side*.24,bodyY-.02,0);arm.rotation.z=side*.13;
  if(chair){cub(.15,.13,.31,pants,side*.095,.55,-.13);cub(.14,.28,.14,pants,side*.095,.38,-.24);cub(.16,.09,.23,shoes,side*.095,.20,-.29)}
  else{const leg=cub(.15,.34,.16,pants,side*.095,.29,0),shoe=cub(.16,.10,.25,shoes,side*.095,.075,-.04);limbs.push({arm,leg,shoe,side})}
 }
 if(appearance.shirt==='jacket'){cub(.035,.31,.025,trim,0,bodyY,-.19);cub(.08,.07,.03,trim,.09,bodyY+.07,-.19)}
 if(['bomber','varsity'].includes(appearance.shirt)){cub(.04,.36,.035,trim,0,bodyY,-.19);cub(.35,.06,.04,trim,0,bodyY-.17,-.17);for(const side of [-1,1])cub(.11,.08,.03,trim,side*.22,bodyY+.04,-.13)}
 if(appearance.shirt==='hoodie'){const hood=part(new T.TorusGeometry(.18,.052,8,22),coat,0,headY-.19,.06);hood.rotation.x=Math.PI/2;cub(.16,.11,.03,trim,0,bodyY-.10,-.18)}
 if(appearance.hair==='crest'){for(let i=0;i<3;i++)part(new T.BoxGeometry(.075,.12,.27),hair,(i-1)*.065,headY+.19,.02)}
 if(appearance.hair==='swept'){const sweep=part(new T.SphereGeometry(.20,16,10),hair,0,headY+.12,.03);sweep.scale.set(1,.55,.92);sweep.rotation.z=-.25}
 if(appearance.hat==='cap'){part(new T.CylinderGeometry(.225,.23,.09,24),hat,0,headY+.205,0);cub(.25,.035,.21,hat,0,headY+.17,-.20)}
 if(appearance.hat==='beanie'){const top=part(new T.SphereGeometry(.225,16,12),hat,0,headY+.12,0);top.scale.y=.7;part(new T.CylinderGeometry(.228,.228,.045,24),trim,0,headY+.11,0)}
 if(appearance.accessory==='headphones'){const band=part(new T.TorusGeometry(.235,.035,8,24,Math.PI),trim,0,headY,0);for(const side of [-1,1])cub(.065,.16,.15,visor,side*.225,headY,0)}
 if(appearance.accessory==='backpack'){cub(.28,.35,.13,visor,0,bodyY,.19);cub(.20,.19,.035,trim,0,bodyY,.27)}
 player.userData={chair:chair||null,color:shade,coat,limbs,shirtColor:appearance.shirtColor,spawn:{x:(person.seat-3.5)*.68,z:2.55,heading:0},appearance};
 a.world.add(player);return player
}
function gait(avatar,amount){
 for(const {arm,leg,shoe,side} of avatar.userData.limbs){
  arm.rotation.x=amount*side*.52;leg.rotation.x=-amount*side*.28;
  leg.position.z=amount*side*.075;shoe.position.z=-.04+amount*side*.115
 }
}
function lobbyMotion(){
 const a=active;if(!a?.avatars)return;
 const {seat,poses,initial}=window.arcadeParty.lobbyMotion();
 const targets=[],previous=a.avatarPrevious||new Map(),next=new Map();
 const currentRoom=PartyLobby.roomAt(poses.get(seat)||initial);
 a.canvas.dataset.lobbyRoom=currentRoom;
 if(a.roomButton)a.roomButton.textContent=currentRoom==='main'?'Enter lounge':'Return to arcade';
 for(const [n,avatar] of a.avatars){
  const p=poses.get(n)||(n===seat?{...initial,outfit}:avatar.userData.spawn);
  const {x,z,heading}=avatar.userData.chair||p,chair=!!avatar.userData.chair,old=previous.get(n);
  next.set(n,{x,z,chair});
  avatar.userData.coat.color.set(avatarColors[avatar.userData.shirtColor]??outfitColors[p.outfit]??avatar.userData.color);
  avatar.rotation.y=-heading*Math.PI/2;
  avatar.visible=!(n===seat&&a.walkMode===2);
  const seatedChange=!!old&&old.chair!==chair;
  if(!avatar.userData.positioned){avatar.position.set(x,seatedChange?(chair?.16:-.10):0,z);avatar.userData.positioned=true}
  const distance=Math.hypot(x-avatar.position.x,z-avatar.position.z);
  if(document.hidden||reduced()||distance>.85){avatar.position.set(x,0,z);gait(avatar,0);continue}
  if(seatedChange||distance>.01||Math.abs(avatar.position.y)>.001){
   targets.push({n,avatar,x,z,fromX:avatar.position.x,fromZ:avatar.position.z,fromY:avatar.position.y,kind:seatedChange?'seat':'walk'})
  }else{avatar.position.set(x,0,z);gait(avatar,0)}
 }
 a.avatarPrevious=next;cancelAnimationFrame(a.frame);
 a.canvas.dataset.avatarMotion=targets.map(t=>t.n+':'+t.kind).join(',');
 if(!targets.length){fit(a);return}
 const start=performance.now();
 const step=now=>{
  if(active!==a)return;
  const t=reduced()?1:Math.min(1,(now-start)/220),ease=t*t*(3-2*t);
  for(const {avatar,x,z,fromX,fromZ,fromY,kind} of targets){
   const wave=kind==='walk'&&t<1?Math.sin(t*Math.PI*2):0;
   gait(avatar,wave);
   avatar.position.set(fromX+(x-fromX)*ease,fromY*(1-ease)+Math.abs(wave)*.045,fromZ+(z-fromZ)*ease)
  }
  fit(a);if(t<1)a.frame=requestAnimationFrame(step);else{a.frame=0;a.canvas.dataset.avatarMotion=''}
 };
 a.frame=requestAnimationFrame(step)
}

function lobby(root,info){
 begin({id:'party-lobby'});if(!preferred||failed||!info)return;if(!T){ensure();return}
 try{
  const a=setup('party-lobby','lobby'),panel=root.querySelector('.party-lobby');if(!panel)return;
  const selector=panel.querySelector('select[aria-label="Party game"]'),opts=selector?[...selector.options]:[];
  const style=PartyLobby.cleanRoomStyle(info.roomStyle)||PartyLobby.defaultRoomStyle();a.roomStyle=style;
  const wallColor={violet:0x332148,onyx:0x20232b,midnight:0x1a2947}[style.walls];
  const floorColor={slate:0x28283b,walnut:0x5a4036,grid:0x202332}[style.floor];
  const rim=material(style.table==='theme'?tableColor():tableFinishes[style.table]),floor=material(floorColor,.78,0),seat=material(0x4c3c6a),ready=material(0x38a78d),wall=material(wallColor,.8,0);
  a.key.color.set(style.lighting==='warm'?0xffc798:style.lighting==='cool'?0xc3deff:0xe3c8ff);
  a.canvas.dataset.roomStyle=JSON.stringify(style);a.canvas.dataset.avatarStyles=JSON.stringify(info.seats.filter(p=>!p.bot&&p.online).map(p=>({seat:p.seat,appearance:PartyLobby.cleanAppearance(p.appearance)||PartyLobby.defaultAppearance()})));
  box(a,10,.3,6.9,0,-.22,-.35,rim);box(a,9.65,.06,6.55,0,-.02,-.35,floor);
  // A second connected room, with a real doorway and additional game cabinets.
  box(a,10,.3,5.65,0,-.22,-6.38,rim);box(a,9.65,.06,5.45,0,-.02,-6.38,floor);
  for(const side of [-1,1]){
   box(a,3.55,1.6,.12,side*3.05,.8,-3.5,wall);
   box(a,.12,.65,5.5,side*4.84,.32,-6.36,wall);
   box(a,.12,2,.18,side*1.18,1,-3.5,rim)
  }
  box(a,2.48,.20,.20,0,1.93,-3.5,rim);box(a,2.20,.04,.06,0,1.82,-3.38,new T.MeshBasicMaterial({color:0x8f00ff}));
  box(a,9.65,1.6,.12,0,.8,-9.1,wall);
  const door=box(a,2.18,.04,.95,0,.035,-3.5,material(0x8f00ff,.42,.2));pick(a,door,'lounge-door');
  const doorLabel=stationLabel(a,0,1.6,-3.34,'LOUNGE');pick(a,doorLabel,'lounge-door');
  const backLabel=stationLabel(a,0,1.6,-3.66,'ARCADE');backLabel.rotation.y=Math.PI;pick(a,backLabel,'lounge-door');
  for(const side of [-1,1]){box(a,.12,.55,6.55,side*4.84,.26,-.35,wall);box(a,2.3,.035,.025,side*2.5,1.47,-3.5,new T.MeshBasicMaterial({color:0x8f00ff}))}
  if(style.floor==='grid'||style.floor==='walnut'){
   const grout=material(style.floor==='grid'?0x433b59:0x392c26,.85,0);
   for(let x=-4;x<=4;x++)box(a,.016,.012,6.4,x,.02,-.35,grout);
   if(style.floor==='grid')for(let z=-3;z<=2;z++)box(a,9.4,.012,.016,0,.02,z,grout)
  }
  const fx=PartyLobby.furnitureX(style);
  if(style.decor!=='none'){
   const glow=new T.MeshBasicMaterial({color:style.lighting==='warm'?0xffc798:style.lighting==='cool'?0xc3deff:0x8f00ff});
   if(style.decor==='aurora'){for(let i=0;i<6;i++){const line=new T.MeshBasicMaterial({color:[0x8f00ff,0x3c9fe8,0x58ddbd][i%3]});box(a,7.6-i*.8,.055,.035,0,.55+i*.20,-9.02,line)}}
   else if(style.decor==='gallery'){for(let i=0;i<4;i++){box(a,1.15,.85,.04,-2.7+i*1.8,1.0,-9.02,material([0x7b489b,0x245f71,0x57547a,0x9a674a][i]));box(a,1.0,.05,.04,-2.7+i*1.8,1.39,-8.98,glow)}}
   else if(style.decor==='neon'){box(a,7.6,.055,.035,0,1.35,-9.02,glow);box(a,3.2,.055,.035,0,.95,-9.02,glow)}
   else for(const side of [-1,1]){box(a,1.25,.88,.045,side*2.7,.94,-9.02,material(0x443a60,.5,.2));box(a,1.05,.05,.04,side*2.7,1.19,-8.99,glow)}
  }
  if(style.lounge==='sofa'){
   const fabric=material(0x625079,.9,0);box(a,2.4,.22,.52,fx,.24,-8.05,fabric);box(a,2.4,.57,.15,fx,.49,-8.30,fabric);
   for(const side of [-1,1])box(a,.18,.34,.52,fx+side*1.14,.43,-8.05,fabric)
  }
  if(style.lounge==='plants'){
   const pot=material(0xa28772),leaf=material(0x477e64,.85,0);
   for(const side of [-1,1]){mesh(a,new T.CylinderGeometry(.18,.13,.3,16),pot,fx+side*.8,.15,-8.05);for(let i=0;i<5;i++){const m=mesh(a,new T.SphereGeometry(.17,10,8),leaf,fx+side*.8+Math.cos(i*1.26)*.15,.46+Math.sin(i*2)*.08,-8.05+Math.sin(i*1.26)*.1);m.scale.y=1.7}}
  }
  box(a,3.5,.5,2.5,0,.3,0,rim);
  box(a,3.58,.025,2.58,0,.56,0,material(0x7650a9,.24,.61));
  const trim=new T.MeshBasicMaterial({color:0x8f00ff});
  for(const side of [-1,1])box(a,9.55,.016,.032,0,.021,side*2.72,trim);

  const chairAt=n=>{const t=(n-1)*Math.PI/3;return {x:Math.sin(t)*2.5,z:Math.cos(t)*2,heading:0}};
  const localSeat=window.arcadeParty.lobbyMotion().seat;
  for(let n=1;n<=6;n++){
   const {x,z}=chairAt(n),person=info.seats.find(s=>s.seat===n);
   const chair=box(a,.85,.5,.85,x,.25,z,person?.ready?ready:seat);
   if(n===localSeat&&n!==1&&info.phase==='lobby')pick(a,chair,'table-seat');
  }

  const stations=['classic','ultimate','connect','battleship','uno','chess'];for(let i=0;i<stations.length;i++){
   const x=i<3?-4:4,z=(i%3-1)*1.65,k=stations[i],o=opts.find(o=>o.value===k);
   const cabinet=box(a,1.0,.75,1.25,x,.38,z,seat);const screen=box(a,.92,.8,.20,x,.95,z-.36,rim);box(a,.7,.5,.025,x,.99,z-.23,material(info.game===k?0x9b46f3:0x46a5a9));
   const title=stationLabel(a,x,.99,z-.20,({classic:'TIC TAC TOE',ultimate:'ULTIMATE',connect:'CONNECT 4',battleship:'FLEET',uno:'UNO',chess:'CHESS'})[k]);
   if(o){pick(a,cabinet,k);pick(a,screen,k);pick(a,title,k)}
  }
  const extra=['pong','golf','snake','reaction'];
  for(let i=0;i<extra.length;i++){
   const k=extra[i],x=i<2?-4:4,z=i%2?-7:-5,o=opts.find(v=>v.value===k);
   const cabinet=box(a,1,.85,1.20,x,.43,z,seat),screen=box(a,.9,.68,.20,x,.98,z-.36,rim);
   box(a,.69,.43,.025,x,1.02,z-.23,material(info.game===k?0x9b46f3:0x46a5a9));
   const title=stationLabel(a,x,1.02,z-.20,({pong:'PONG',golf:'MINI GOLF',snake:'SNAKE',reaction:'REACTION'})[k]);
   if(o){pick(a,cabinet,k);pick(a,screen,k);pick(a,title,k)}
  }
  a.click=k=>{if(k==='lounge-door'){window.arcadeParty.travelLobby();return}if(k==='table-seat'){window.arcadeParty.toggleTableSeat();return}if(selector&&opts.some(o=>o.value===k)){selector.value=k;selector.dispatchEvent(new Event('change',{bubbles:true}))}};
  const {layout,stage,controls}=shell(a,selector?'Tap a station or choose a game below.':'Private room · live seat status');layout.classList.add('three-lobby-stage');
  if(info.phase==='lobby'){
   a.walkCamera ||= new T.PerspectiveCamera(67,1,.06,30);
   a.avatars=new Map();a.walkMode ||= 0;
   const shades=[0xb463ff,0x5ad2c9,0xcf7b9b,0xe9ad62,0x7797ed,0xa6ca6e];
   for(const person of info.seats.filter(s=>s.online&&!s.bot)){
    const player=avatarModel(a,person,shades[person.seat-1],person.ready&&person.seat!==1?chairAt(person.seat):null);
    a.avatars.set(person.seat,player)
   }
   const move=key=>{
    if(!a.walkMode||info.seats.some(s=>s.seat===localSeat&&s.seat!==1&&s.ready))return;
    const {seat,poses,initial}=window.arcadeParty.lobbyMotion();
    const p={...(poses.get(seat)||initial),outfit};
    if(key==='left'||key==='right')p.heading=(p.heading+(key==='left'?3:1))%4;
    else{
     const [dx,dz]=[[0,-1],[1,0],[0,1],[-1,0]][p.heading],step=key==='forward'?.42:-.42;
     p.x+=dx*step;p.z+=dz*step
    }
    window.arcadeParty.moveLobby(p)
   };
   const movement=element('div','three-lobby-movement');
   for(const [key,label] of [['left','Turn left'],['forward','Forward'],['back','Back up'],['right','Turn right']]){
    const control=element('button','btn three-walk-control',label);
    control.type='button';
    holdMovement(a,control,()=>move(key));
    movement.append(control)
   }
   if(localSeat>1){
    const member=info.seats.find(s=>s.seat===localSeat);
    controls.append(button(member?.ready?'Stand up':'Sit at table',window.arcadeParty.toggleTableSeat))
   }
   const wardrobe=element('select');wardrobe.setAttribute('aria-label','Lobby avatar outfit');
   for(const [id,name] of Object.entries(outfits)){
    const opt=element('option','',name);opt.value=id;wardrobe.append(opt)
   }
   wardrobe.value=outfit;wardrobe.onchange=()=>{
    outfit=wardrobe.value;
    try{localStorage.setItem('boer.arcade.3d.outfit',outfit)}catch{}
    const {seat,poses,initial}=window.arcadeParty.lobbyMotion();
    window.arcadeParty.moveLobby({...poses.get(seat)||initial,outfit})
   };
   movement.append(wardrobe);
   const doorButton=button('Change room',()=>window.arcadeParty.travelLobby());
   doorButton.setAttribute('aria-label','Use lounge doorway');movement.append(doorButton);
   a.roomButton=doorButton;
   const viewButton=button('',()=>{
    a.walkMode=(a.walkMode+1)%3;showMode();lobbyMotion();
    if(a.walkMode)a.canvas.focus();else stopMovement(a)
   });
   function showMode(){
    viewButton.textContent=['Walk','First person','Overview'][a.walkMode];
    movement.hidden=!a.walkMode;layout.classList.toggle('walking',!!a.walkMode)
   }
   showMode();controls.append(viewButton);layout.append(movement);
   a.canvas.tabIndex=0;
   a.canvas.onkeydown=e=>{
    const key={ArrowUp:'forward',ArrowDown:'back',ArrowLeft:'left',ArrowRight:'right',w:'forward',s:'back',a:'left',d:'right'}[e.key];
    if(key&&a.walkMode){e.preventDefault();move(key)}
   }
  }else{a.walkMode=0;a.canvas.onkeydown=null;a.canvas.removeAttribute('tabindex')}
  panel.prepend(layout);inlineStage(a,stage);lobbyMotion()
 }catch(e){console.warn('3D lobby unavailable',e);fallback()}
}

function discs(root,s){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup(s.id,s.round),go=s.id==='gomoku',n=go?15:8;
  const source=[...root.querySelectorAll(go?'.gomoku .cell':'.reversi-board .cell')];if(source.length!==n*n)return;
  const style=equippedBoardStyle();
  const rim=material(tableColor()),board=material(style?.accent??(go?0x504067:0x234d4b),.75,0),line=material(style?.grid??0x1a1827,.85,0),hint=material(0x50c8aa,.6,0);
  const pieces=[material(0xa05aff,.35,.2),material(0x55d8d7,.35,.2)];
  const stone=new T.SphereGeometry(.39,16,12),disc=new T.CylinderGeometry(.37,.37,.20,24);
  box(a,n+.7,.32,n+.7,0,-.25,0,rim);box(a,n+.1,.16,n+.1,0,.02,0,board);
  for(let i=0;i<(go?n:n+1);i++){const q=i-(go?(n-1)/2:n/2);box(a,.023,.018,go?n-1:n,q,.12,0,line);box(a,go?n-1:n,.018,.023,0,.12,q,line)}
  for(let i=0;i<n*n;i++){
   const x=i%n-(n-1)/2,z=Math.floor(i/n)-(n-1)/2,v=s.a[i],b=source[i];
   if(v){const m=mesh(a,go?stone:disc,pieces[v-1],x,.24,z);if(go)m.scale.y=.45;if(a.previous&&a.previous[i]!==v)animateParts(a,[m],0,0,a.previous[i]? .17:.42)}
   if(!b.disabled){
    if(!go)mesh(a,new T.CylinderGeometry(.10,.10,.025,12),hint,x,.14,z);
    pick(a,box(a,.96,.025,.96,x,.30,z,new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false})),i)
   }
  }
  a.click=i=>{const b=source[i];if(b&&!b.disabled)b.click()};
  a.previous=s.a.slice();
  const {layout,stage}=shell(a,go?'Place five stones in a row.':'Purple '+s.a.filter(v=>v===1).length+' · Cyan '+s.a.filter(v=>v===2).length);
  controlsForCells(a,layout,source,source.map((_,i)=>String.fromCharCode(65+i%n)+(Math.floor(i/n)+1)));attach(a,root,layout,stage)
 }catch(e){console.warn('3D disc board unavailable',e);fallback()}
}
function dots(root,s){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup(s.id,s.round),source=[...root.querySelectorAll('.dots .edge')];if(source.length!==40)return;
  const style=equippedBoardStyle();
  const rim=material(tableColor()),surface=material(style?.dark??0x211c34),neutral=material(style?.accent??0x55516c),pin=material(style?.light??0xc1b7dc);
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
// Cabinet games keep a persistent scene so live updates only move existing meshes.
function arena(root,s,source){
 const variant=partyArenas[s.id],kind=variant||s.id;
 if(!preferred||failed)return;
 if(!T){ensure();return}
 try{
  if(active?.arena&&active.arena.source!==source)dispose();
  const a=active?.id===s.id&&active.arena?active:setup(s.id,s.round);
  if(!a.arena){
   const depth=kind==='snake'?8:5;
   const {layout,stage}=shell(a,kind==='reaction'?'Watch the signal':'Arcade table');
   layout.classList.add('three-arena');
   const deck=box(a,10.5,.46,depth+.5,0,-.25,0,material(tableColor()));
   const field=mesh(a,new T.PlaneGeometry(10,depth),material(kind==='golf'?0x316646:0x30254b),0,.01,0);
   field.rotation.x=-Math.PI/2;
   const rail=material(kind==='golf'?0x5d9367:0x824cbb,.34,.45);
   for(const side of [-1,1]){
    box(a,10.4,.14,.09,0,.08,side*(depth/2+.08),rail);
    box(a,.09,.14,depth,side*5.08,.08,0,rail)
   }
   const game=a.arena={layout,stage,source,field,deck,depth,bounds:new T.Box3().setFromObject(deck),tokens:[]};
   game.bounds.max.y=.85;
   const at=(x,y,m)=>m.position.set(x/60-5,m.position.y,(y/source.height-.5)*depth);
   game.at=at;
   const palette=[0xad59ff,0x50ccc7,0xffbf58,0xf26c88,0x72df9b,0x8aa7ff].slice(0,s.players||2).map(color=>material(color));
   const ball=(r,mat)=>mesh(a,new T.SphereGeometry(r,16,12),mat,0,r,0);
   if(kind==='pong'){
    for(let i=0;i<9;i++)box(a,.035,.015,.28,0,.018,(i-4)*.51,rail);
    game.tokens=palette.map((mat,i)=>box(a,.22,.28,variant?.77:.97,0,.15,0,mat));
    game.ball=ball(.135,material(0xf5efff))
   }
   if(kind==='golf'){
    game.tokens=palette.map(mat=>ball(.15,mat));
    game.hole=mesh(a,new T.CircleGeometry(.23,32),material(0x080913),0,.02,0);
    game.hole.rotation.x=-Math.PI/2
   }
   if(kind==='snake'){
    game.palette=palette;
    game.segment=new T.BoxGeometry(variant?.37:.44,.25,.44);
    game.tokens=palette.map(mat=>{
     const chain=new T.InstancedMesh(game.segment,mat,variant?384:320);
     chain.count=0;chain.frustumCulled=false;a.world.add(chain);return chain
    });
    game.matrix=new T.Matrix4();
    game.ball=ball(.19,material(0xffcb60))
   }
   if(kind==='draw'){
    game.texture=new T.CanvasTexture(source);game.texture.colorSpace=T.SRGBColorSpace;
    field.material.map=game.texture;field.material.color.set(0xffffff)
   }
   if(kind==='reaction'){
    const rim=mesh(a,new T.CylinderGeometry(1.28,1.4,.32,48),rail,0,.17,0);
    game.signal=mesh(a,new T.CylinderGeometry(1.1,1.1,.22,48),material(0x5a4776),rim.position.x,.4,rim.position.z);
   }
   if(source&&kind!=='snake'){
    const ray=new T.Raycaster(),pointer=new T.Vector2();
    const project=e=>{
     const rect=a.canvas.getBoundingClientRect();
     pointer.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);
     ray.setFromCamera(pointer,a.camera);
     const hit=ray.intersectObject(field)[0];
     return hit?[hit.uv.x,1-hit.uv.y]:null
    };
    for(const type of ['pointerdown','pointermove']){
     a.canvas.addEventListener(type,e=>{
      if(!e.isPrimary)return;
      const point=project(e);
      if(point)source['on'+type]?.(e,point)
     },true)
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture']){
     a.canvas.addEventListener(type,e=>source.onpointercancel?.(e))
    }
    // Pointer movement belongs to the game. The camera button still changes presets.
    a.canvas.addEventListener('pointerdown',e=>e.stopImmediatePropagation(),true)
   }
   if(source)source.hidden=true;
   root.prepend(layout);
   inlineStage(a,stage)
  }
  const game=a.arena;
  game.deck.material.color.set(tableColor());
  if(!game.layout.isConnected)root.prepend(game.layout);
  if(kind==='pong'){
   s.y.forEach((y,i)=>game.at((variant?[22,578,62,538]:[17,583])[i],y,game.tokens[i]));
   game.at(s.ball[0],s.ball[1],game.ball)
  }
  if(kind==='golf'){
   s.balls.forEach((position,i)=>{
    game.at(...position,game.tokens[i]);
    game.tokens[i].visible=i===s.turn-1||!s.balls.some(([x,y],j)=>j!==i&&x===position[0]&&y===position[1]&&(j===s.turn-1||j<i))
   });
   game.at(...s.hole,game.hole)
  }
  if(kind==='snake'){
   s.snakes.forEach((chain,i)=>{
    const token=game.tokens[i];token.count=chain.length;
    chain.forEach(([x,y],j)=>token.setMatrixAt(j,game.matrix.makeTranslation((x+.5)*10/(variant?24:20)-5,.14,(y-7.5)*.5)));
    token.instanceMatrix.needsUpdate=true
   });
   const cell=variant?25:30;
   game.at((s.food[0]+.5)*cell,(s.food[1]+.5)*cell,game.ball)
  }
  if(kind==='draw')game.texture.needsUpdate=true;
  if(kind==='reaction'){
   const color={idle:0x9250d0,wait:0xf53964,go:0x35e992,done:0x615471}[s.phase];
   game.signal.material.color.set(color);
   game.signal.material.emissive.set(color).multiplyScalar(.38);
   game.stage.setAttribute('aria-label','Signal: '+s.phase)
  }
  if(a.width&&a.height)paint(a,a.camera)
 }catch(error){console.warn('Could not render the 3D arcade table',error);fallback()}
}
function partyTiles(root,s){
 if(!preferred||failed)return;
 if(!T){ensure();return}
 try{
  const choices=[...root.querySelectorAll('.party-memory button,.party-answers button')];
  if(!choices.length)return;
  const a=setup(s.id,s.round),cols=s.id==='rps'?3:s.id==='quiz'?2:4;
  const width=s.id==='quiz'?3:1.16,depth=.64,rows=Math.ceil(choices.length/cols);
  const {layout,stage}=shell(a,'Select a tile or use the buttons below');
  layout.classList.add('three-arena','three-party-tiles');
  box(a,cols*(width+.16)+.16,.32,rows*(depth+.13)+.16,0,-.19,0,material(tableColor()));
  const closed=material(0x54427d),open=material(0x7452a4),solved=material(0x2b826a);
  choices.forEach((choice,i)=>{
   const x=(i%cols-(cols-1)/2)*(width+.16),z=(Math.floor(i/cols)-(rows-1)/2)*(depth+.13);
   const mat=choice.dataset.correct==='true'||s.matched?.[i]?solved:choice.dataset.revealed==='true'?open:closed;
   const tile=box(a,width,.16,depth,x,.09,z,mat);
   const label=stationLabel(a,x,.177,z,choice.textContent);
   label.rotation.x=-Math.PI/2;label.scale.set(width/.93,1.39,1);
   if(!choice.disabled){pick(a,tile,i);pick(a,label,i)}
  });
  a.click=i=>choices[i].click();
  root.prepend(layout);inlineStage(a,stage)
 }catch(error){console.warn('3D party tiles unavailable',error);fallback()}
}
window.addEventListener('blur',()=>{if(active)stopMovement(active)});
document.addEventListener('visibilitychange',()=>{
 if(!active)return;
 if(document.hidden)stopMovement(active);
 else fit(active);
});
window.arcade3D={arena,partyTiles,lobbyMotion,begin,connect,battle,tic,strategy,uno,lobby,discs,dots,dispose};
label();
})();
