/* Boer Arcade 3D: presentation only. Existing engines own every game action.
   Three.js r180 (MIT), loaded only when requested. No external artwork. */
(function(){
'use strict';
const supported=new Set(['connect','battleship']);
const toggle=document.getElementById('view3D');
let T=null,load=null,failed=false,active=null,quality='medium',angle=0,preferred=false;
try{preferred=localStorage.getItem('boer.arcade.3d')==='on';quality=localStorage.getItem('boer.arcade.3d.quality')||'medium'}catch{}
const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function save(){try{localStorage.setItem('boer.arcade.3d',preferred?'on':'off');localStorage.setItem('boer.arcade.3d.quality',quality)}catch{}}
function label(){toggle.textContent=failed?'2D only':preferred?'2D view':'3D view';toggle.setAttribute('aria-pressed',String(preferred&&!failed));toggle.disabled=failed;toggle.title=failed?'3D unavailable on this device. Original boards remain available.':'Switch between 2D and 3D boards'}
function begin(s){toggle.hidden=!s||!supported.has(s.id);label();if(!s||!supported.has(s.id)||!preferred||failed||active&&active.id!==s.id)dispose()}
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
function fallback(){failed=true;preferred=false;dispose();label();if(typeof render==='function'&&shown)render()}
function ensure(){
 if(T||failed||load)return;
 load=import('https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js').then(m=>{T=m;load=null;if(preferred&&shown&&supported.has(shown.id))render()}).catch(()=>{load=null;fallback()});
}
toggle.onclick=()=>{if(failed)return;preferred=!preferred;save();label();if(preferred)ensure();else dispose();if(shown)render()};
function element(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e}
function button(text,fn,disabled=false){const b=element('button','btn',text);b.type='button';b.onclick=fn;b.disabled=disabled;return b}
function makeActive(id){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.setClearColor(0x10101b);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.1,150);
 scene.add(new T.HemisphereLight(0xe5e8ff,0x383142,2.5));
 const key=new T.DirectionalLight(0xffffff,2.7);key.position.set(-6,13,9);scene.add(key);
 const fill=new T.DirectionalLight(0x99b5ff,1.2);fill.position.set(9,6,-10);scene.add(fill);
 const canvas=renderer.domElement;canvas.className='arcade-three-canvas';canvas.setAttribute('aria-label',id==='connect'?'3D Connect Four board':'3D Battleship boards');
 const a={id,renderer,scene,camera,canvas,world:null,targets:[],frame:0,observer:null,previous:null,round:null,animations:[],stacked:false,resize:null,click:null};
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(active===a)fallback()});
 const ray=new T.Raycaster(),pos=new T.Vector2();
 canvas.addEventListener('pointerup',e=>{
  if(active!==a||!a.click||!a.targets.length)return;
  const b=canvas.getBoundingClientRect();if(!b.width||!b.height)return;
  pos.set((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height*2-1));
  ray.setFromCamera(pos,a.camera);const hit=ray.intersectObjects(a.targets,false)[0];if(hit)a.click(hit.object.userData.pick)
 });
 return a
}
function material(color,roughness=.48,metalness=.12){return new T.MeshStandardMaterial({color,roughness,metalness})}
function mesh(a,geometry,mat,x=0,y=0,z=0){const m=new T.Mesh(geometry,mat);m.position.set(x,y,z);a.world.add(m);return m}
function box(a,w,h,d,x,y,z,mat){return mesh(a,new T.BoxGeometry(w,h,d),mat,x,y,z)}
function pick(a,m,value){m.userData.pick=value;a.targets.push(m);return m}
function setup(id,round){
 if(!T){ensure();return null}
 if(!active||active.id!==id){dispose();active=makeActive(id)}
 const a=active;cancelAnimationFrame(a.frame);a.observer?.disconnect();clearWorld(a);
 if(a.round!==round){a.previous=null;a.round=round}
 a.world=new T.Group();a.scene.add(a.world);a.targets=[];a.animations=[];return a
}
function fit(a){
 if(!a.world||!a.canvas.parentElement)return;
 const rect=a.canvas.parentElement.getBoundingClientRect();if(rect.width<10||rect.height<10)return;
 const aspect=rect.width/rect.height,ratio={low:1,medium:1.25,high:1.7,ultra:2}[quality]||1.25;
 a.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,ratio));a.renderer.setSize(rect.width,rect.height,false);
 const bounds=new T.Box3().setFromObject(a.world),center=bounds.getCenter(new T.Vector3());
 const theta=[.16,-.28,.45][angle%3],dist=32;
 const tilt=a.id==='connect'?.18:.85;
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
 stage.append(a.canvas);root.replaceChildren(layout);a.observer=new ResizeObserver(()=>{if(active===a)fit(a)});a.observer.observe(stage);fit(a);
 if(a.animations.length&&!reduced()){
  const start=performance.now();const step=now=>{
   if(active!==a)return;const t=Math.min(1,(now-start)/380),ease=t*t*(3-2*t);
   for(const m of a.animations)m.mesh.position.y=m.from+(m.to-m.from)*ease;
   a.renderer.render(a.scene,a.camera);if(t<1)a.frame=requestAnimationFrame(step)
  };a.frame=requestAnimationFrame(step)
 }
}
function shell(a,help){
 const layout=element('div','arcade-three-layout'),stage=element('div','arcade-three-stage'),controls=element('div','arcade-three-tools');
 const camera=button('Camera',()=>{angle=(angle+1)%3;fit(a)});camera.setAttribute('aria-label','Change 3D camera angle');
 const q=element('select');q.setAttribute('aria-label','3D graphics quality');
 for(const name of ['low','medium','high','ultra']){const o=element('option','',name[0].toUpperCase()+name.slice(1));o.value=name;q.append(o)}q.value=quality;q.onchange=()=>{quality=q.value;save();fit(a)};
 controls.append(element('span','three-hint',help),camera,q);layout.append(stage,controls);return {layout,stage,controls}
}
function connect(root,s,options){
 if(!preferred||failed)return;if(!T){ensure();return}
 try{
  const a=setup('connect',s.round);if(!a)return;
  const frame=material(0x403174,.4,.3),rail=material(0x211b37),purple=material(0x9b46f3,.33,.15),cyan=material(0x42c8d1,.33,.15);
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
 const sea=material(kind==='target'?0x123451:0x143e52,.46,.16),edge=material(kind==='target'?0x695381:0x3a647e,.48,.2),line=material(0x496a81,.8,0);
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
  row.onchange=col.onchange=update;
  row.disabled=col.disabled=!interactive;update();coord.append(row,col,go);layout.append(coord);
  if(sidebar){sidebar.classList.add('three-fleet-sidebar');layout.append(sidebar)}
  const error=root.querySelector('.fleet-error');if(error)layout.append(error);
  attach(a,root,layout,stage)
 }catch(e){console.warn('Battleship 3D unavailable',e);fallback()}
}
window.arcade3D={begin,connect,battle,dispose};
label();
})();
