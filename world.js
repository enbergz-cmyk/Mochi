
const sceneEl=document.getElementById('scene');const status=document.getElementById('worldBoot');let webglCanvas=null,webglHud=null,webglControls=null;
try{
if(window.mochiPreferSoftware?.())throw Error('CPU-grafik för Gemma');
const T=await import('https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js');
if(window.mochiPreferSoftware?.())throw Error('CPU-grafik för Gemma');
const renderer=new T.WebGLRenderer({antialias:false});renderer.setPixelRatio(.95);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:10;touch-action:none';webglCanvas=renderer.domElement;sceneEl.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color(0xb9b5df);scene.fog=new T.Fog(0xb9b5df,38,110);const camera=new T.PerspectiveCamera(65,1,.1,150);const ambient=new T.HemisphereLight(0xfff0d7,0x889da7,1.6);scene.add(ambient);const sun=new T.DirectionalLight(0xffedcd,1.8);sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44});scene.add(sun);
const mat=c=>new T.MeshStandardMaterial({color:c,roughness:.85});function mesh(geo,c,x,y,z,parent=scene){let m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}function box(x,y,z,w,h,d,c,p){return mesh(new T.BoxGeometry(w,h,d),c,x,y,z,p)}function oval(x,y,z,a,b,c,col,p){let m=mesh(new T.SphereGeometry(1,12,8),col,x,y,z,p);m.scale.set(a,b,c);return m}function height(x,z){return Math.abs(x)<42&&Math.abs(z)<42?0:.18*Math.sin(x*.19)*Math.sin(z*.22)}let geo=new T.PlaneGeometry(88,88,48,48);geo.rotateX(-Math.PI/2);let pos=geo.attributes.position,colors=[];for(let i=0;i<pos.count;i++){let x=pos.getX(i),z=pos.getZ(i);pos.setY(i,height(x,z));let c=new T.Color().setHSL(.27+.012*Math.sin(x),.25,.57+.02*Math.sin(x*2+z));colors.push(c.r,c.g,c.b)}geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();let land=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true}));land.receiveShadow=true;scene.add(land);
// One shared original town layout, grouped by material to save GPU draw calls.
let townGroup=null,townKey='',townColliders=[],roulettePlane=null,rouletteKey='';
function syncTown(state){
  const key=JSON.stringify((state.built||[]).slice().sort())+"|"+state.inventionsKey+"|"+state.environmentKey;const spinKey=JSON.stringify(state.casinoLast||null);if(key===townKey){if(spinKey!==rouletteKey&&roulettePlane){roulettePlane.material.map?.dispose();const tex=new T.CanvasTexture(window.mochiRouletteCanvas(state.casinoLast));tex.colorSpace=T.SRGBColorSpace;roulettePlane.material.map=tex;roulettePlane.material.needsUpdate=true;rouletteKey=spinKey}return}
  townKey=key;rouletteKey=spinKey;roulettePlane=null;const layout=window.mochiTownLayout(state.built,state.inventions||[],state.environment||{});townColliders=layout.colliders;window.mochiCollisionBoxes=townColliders;
  if(townGroup){scene.remove(townGroup);townGroup.traverse(o=>{o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()})}
  townGroup=new T.Group();scene.add(townGroup);
  const byColor=new Map();for(const b of layout.boxes){if(!byColor.has(b.color))byColor.set(b.color,[]);byColor.get(b.color).push(b)}
  for(const [color,parts] of byColor){
    const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat(color),parts.length);const matrix=new T.Matrix4(),o=new T.Object3D();
    for(let i=0;i<parts.length;i++){const b=parts[i];o.position.set(b.x,b.y+b.h/2,b.z);o.scale.set(b.w,b.h,b.d);o.updateMatrix();matrix.copy(o.matrix);m.setMatrixAt(i,matrix)}
    m.instanceMatrix.needsUpdate=true;m.castShadow=true;m.receiveShadow=true;townGroup.add(m)
  }
  for(const r of layout.ovals||[])oval(r.x,r.y,r.z,r.rx,r.ry,r.rz,r.color,townGroup);
  for(const r of layout.roofs){
    const a=[r.x-r.w/2,r.y,r.z-r.d/2],b=[r.x+r.w/2,r.y,r.z-r.d/2],c=[r.x,r.y+r.h,r.z-r.d/2],d=[r.x-r.w/2,r.y,r.z+r.d/2],e=[r.x+r.w/2,r.y,r.z+r.d/2],f=[r.x,r.y+r.h,r.z+r.d/2];
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([a,b,c,d,f,e,a,c,f,a,f,d,b,e,f,b,f,c].flat(),3));geo.computeVertexNormals();
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:r.color,side:T.DoubleSide,roughness:.9}));m.castShadow=true;m.receiveShadow=true;townGroup.add(m)
  }
  for(const sign of layout.signs)texturedPlane(window.mochiTownSign(sign),sign.x,sign.y,sign.z,sign.w,sign.h,townGroup);for(const r of layout.artworks||[])texturedPlane(window.mochiPaintCanvas(r.p),r.x,r.y,r.z,r.w,r.h,townGroup);
  for(const r of layout.wheels){const plane=texturedPlane(window.mochiRouletteCanvas(state.casinoLast),r.x,r.y,r.z,r.w,r.d,townGroup);plane.rotation.x=-Math.PI/2;roulettePlane=plane}
  for(const [x,z] of layout.trees)tree(x,z,townGroup,state.environment?.season);
  renderer.shadowMap.needsUpdate=true;
}
// The same low-poly characters used by the software renderer. Meshes are allocated only once per resident.
const villageMeshes=new Map();
function syncVillagers(actors,t){
  const active=new Set(actors.map(a=>a.id));
  for(const [id,g] of villageMeshes)g.visible=active.has(id);
  for(const a of actors){
    let group=villageMeshes.get(a.id);
    if(!group){
      group=new T.Group();scene.add(group);villageMeshes.set(a.id,group);
      const body=new T.Group();group.add(body);group.userData.body=body;
      for(const p of window.mochiNeighborAnatomy(a.species)){
        const m=mesh(new T.SphereGeometry(1,8,5),p.color,p.x,p.y,p.z,body);m.scale.set(p.rx,p.ry,p.rz)
      }
      const c=document.createElement('canvas');c.width=128;c.height=32;const g=c.getContext('2d');g.fillStyle='#24342bd9';g.fillRect(0,0,128,32);g.font='bold 23px system-ui';g.fillStyle='#fff9e9';g.textAlign='center';g.fillText(a.name,64,24);
      const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
      const label=new T.Sprite(new T.SpriteMaterial({map:texture,transparent:true,depthTest:true}));label.position.set(0,1.54,0);label.scale.set(.72,.18,1);group.add(label);
    }
    group.visible=true;group.position.set(a.x,height(a.x,a.z),a.z);group.rotation.y=a.yaw;
    const body=group.userData.body;body.position.y=a.walking?Math.abs(Math.sin(t*.012))*.045:Math.sin(t*.003)*.008;body.scale.y=/resting|sleeping/.test(a.activity)?.82:1
  }
}
function tree(x,z,parent,season){
  const y=height(x,z);mesh(new T.CylinderGeometry(.13,.22,1.8,7),0x87674e,x,y+.9,z,parent);
  const c=({spring:[0x82b18c,0xa7c89b,0xb5d0ac],summer:[0x77aa7d,0x9ec590,0xa8c99a],autumn:[0xae7a45,0xd19450,0xe0b363],winter:[0x8cafa5,0xd6e5dd,0xc2d7cf]})[season]||[0x82b18c,0xa7c89b,0xb5d0ac];oval(x,y+2.03,z,.93,1.0,.95,c[0],parent);oval(x+.53,y+1.85,z,.65,.68,.67,c[1],parent);oval(x-.50,y+1.9,z+.23,.62,.75,.66,c[2],parent)
}
let pond=oval(-5,.08,3,3,.12,2.1,0x65b3c5);pond.material.roughness=.25;const ripples=[];for(let i=0;i<3;i++){const ring=new T.Mesh(new T.RingGeometry(.9,1,28),new T.MeshBasicMaterial({color:0xbce7ed,transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(-5,.215,3);scene.add(ring);ripples.push(ring)}for(let i=0;i<20;i++){let a=i*2.4;oval(-5+Math.cos(a)*2.8,.12,3+Math.sin(a)*1.95,.22,.13,.18,0x9d9b83)}
for(let i=0;i<28;i++){let x=Math.sin(i*12.7)*24,z=Math.cos(i*8.3)*24;if(Math.abs(x)<16&&Math.abs(z)<17)continue;let y=height(x,z);mesh(new T.CylinderGeometry(.025,.025,.22,4),0x527b36,x,y+.11,z);oval(x,y+.25,z,.1,.07,.1,[0xe8c75c,0xe9a4ac,0xf5ebcf][i%3])}
const duck=new T.Group(),duckBody=new T.Group();scene.add(duck);duck.add(duckBody);
const anatomy=window.mochiDuckAnatomy(),duckEyes=[];
for(const p of anatomy.parts){
  const piece=oval(p.x,p.y,p.z,p.rx,p.ry,p.rz,p.color,duckBody);
  if(p.detail==='eye')duckEyes.push({piece,base:p.ry});
}
const feet=[-1,1].map(q=>{
  const foot=new T.Group();duck.add(foot);foot.position.set(q*.145,.03,.015);
  oval(0,.12,-.025,.045,.12,.045,'#c78645',foot);
  const shape=new T.Shape();anatomy.foot.forEach(([x,y,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth:.027,bevelEnabled:false});g.rotateX(-Math.PI/2);
  mesh(g,'#d4924e',0,.015,0,foot);
  for(const x of [-.068,0,.068]){const toe=oval(x,.046,.16,.026,.014,.081,'#be7d41',foot);toe.rotation.y=x*3}
  return foot
});
const brush=box(.38,.49,.3,.04,.57,.04,0x8d5b35,duck),paper=box(.53,.27,.39,.35,.035,.42,0xfff5dc,duck);
const cat=new T.Group();cat.scale.setScalar(.88);scene.add(cat);
const catBody=new T.Group();cat.add(catBody);const ginger=0xd99b66,cream=0xf5dfb9,dark=0x9b6b4d;
oval(0,.27,-.11,.25,.25,.43,ginger,catBody);oval(0,.32,.13,.20,.21,.23,cream,catBody);
oval(0,.57,.29,.26,.25,.24,ginger,catBody);oval(0,.49,.48,.18,.11,.08,cream,catBody);
for(const q of [-1,1]){
  const ear=mesh(new T.ConeGeometry(.115,.27,4),ginger,q*.17,.83,.25,catBody);ear.rotation.y=Math.PI/4;ear.rotation.z=-q*.13;
  const inner=mesh(new T.ConeGeometry(.063,.15,4),0xe3aa9e,q*.17,.80,.314,catBody);inner.rotation.y=Math.PI/4;
  oval(q*.10,.61,.49,.039,.043,.023,0x40534a,catBody);
  for(const z of [-.36,.19])oval(q*.15,.09,z,.092,.09,.13,cream,catBody);
}
oval(0,.53,.55,.045,.032,.024,0xb37e76,catBody);oval(0,.36,.25,.215,.055,.22,0x6f9e96,catBody);oval(0,.30,.46,.046,.048,.045,0xe6c789,catBody);
const tail=new T.Group();tail.position.set(0,.27,-.45);catBody.add(tail);
for(let i=0;i<5;i++){oval(.015*i,.09*i,-.075*i,.077-i*.005,.10,.079,i===4?cream:i%2?dark:ginger,tail)}
for(const z of [-.28,-.04])box(0,.46,z,.28,.028,.064,dark,catBody);
let hud=document.createElement('div');hud.style.cssText='position:absolute;top:8px;left:8px;z-index:11;color:white;background:#24332bbb;padding:8px;border-radius:8px;pointer-events:none';webglHud=hud;sceneEl.append(hud);let controls=document.createElement('div');controls.id='webglControls';webglControls=controls;sceneEl.after(controls);let mode=0,X=0,Z=4.2,yaw=Math.PI,keys=new Set();const retroVisit=window.mochiVisitPlace,retroFollow=window.mochiFollowCompanions;window.mochiVisitPlace=(x,z,heading=Math.PI)=>{X=x;Z=z;mode=0;yaw=heading;keys.clear()};window.mochiFollowCompanions=()=>{mode=2;yaw=0;keys.clear()};addEventListener('keydown',e=>{if(window.mochiGraphicsLayer==='webgl'&&!/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&['w','a','s','d','q','e'].includes(e.key.toLowerCase())){keys.add(e.key.toLowerCase());e.preventDefault()}});addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));addEventListener('blur',()=>keys.clear());for(let [n,v] of [['Förstaperson',0],['Tredjeperson',1],['Följ Mochi',2],['Överblick',3]]){let b=document.createElement('button');b.textContent=n;b.onclick=()=>mode=v;controls.append(b)}for(let [n,k] of [['↶','q'],['↑','w'],['↷','e'],['←','a'],['↓','s'],['→','d']]){let b=document.createElement('button');b.textContent=n;b.style.touchAction='none';b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(k)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(k);controls.append(b)}let drag=null;renderer.domElement.onpointerdown=e=>{drag=e.clientX;renderer.domElement.setPointerCapture(e.pointerId)};renderer.domElement.onpointermove=e=>{if(drag!==null){yaw+=(e.clientX-drag)*.009;drag=e.clientX}};renderer.domElement.onpointerup=renderer.domElement.onpointercancel=()=>drag=null;
let old=document.getElementById('retro');if(old)old.style.display='none';let oldhud=document.getElementById('retroHUD');if(oldhud)oldhud.style.display='none';let oldcontrols=document.getElementById('retroControls');if(oldcontrols)oldcontrols.style.display='none';
// A little open-front painter's atelier and a single gallery promenade.
const artDistrict=new T.Group();scene.add(artDistrict);
const artGround=.045;
function ab(x,y,z,w,h,d,c){return box(x,artGround+y,z,w,h,d,c,artDistrict)}
ab(1.7,-.05,13,16.3,.12,2.4,0xc7ab8b);for(let x=-5.8;x<9.5;x+=1.2)ab(x,.012,13,1.14,.02,2.23,0xd9bd99);
ab(-8,-.05,12.3,5.2,.12,3.8,0xd7bd99);
ab(-8,1.45,9.8,4.7,2.9,.18,0xb88ea7);
for(const x of [-10.3,-5.7])ab(x,1.45,11.1,.18,2.9,2.7,0xb88ea7);
ab(-8,2.93,11.1,5,.18,3.1,0x674d73);ab(-8,2.63,12.64,4.85,.43,.12,0xc498a7);
function signCanvas(text,w=256,h=64){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#f3dfb2';g.fillRect(0,0,w,h);g.fillStyle='#533849';g.font='bold 30px monospace';g.textAlign='center';g.fillText(text,w/2,h*.67,w-8);return c}
function texturedPlane(canvas,x,y,z,w,h,parent){const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.FrontSide}));m.position.set(x,y,z);parent.add(m);return m}
texturedPlane(signCanvas('ART STUDIO'),-8,artGround+2.63,12.72,3.2,.35,artDistrict);
ab(-9.1,.4,10.5,1.5,.8,.7,0x9b7955);ab(-9.1,.865,10.5,1.6,.13,.8,0xd8bf97);
for(let j=0;j<4;j++)ab(-9.7+j*.32,.99,10.52,.23,.12,.22,[0xd89768,0xa66a9b,0x79a6a2,0xf0cd76][j]);
for(let x of [-7.6,-6.8])ab(x,.825,10.55,.09,1.65,.19,0x8a644c);
ab(-7.2,1.175,10.55,1.05,.75,.12,0x8a644c);ab(-7.2,1.175,10.64,.9,.61,.03,0xfff0d6);
const mounts=[];
for(let i=0;i<8;i++){const x=-4.6+i*1.9,z=11.35;
  ab(x,.775,z,.13,1.55,.14,0x78553e);
  mounts.push(ab(x,1.335,z,1.38,.97,.13,0x805b48));
  ab(x,1.335,z+.075,1.2,.79,.025,0xe5d7bd);
}
for(const x of [-5.55,1.1,9.65]){ab(x,1.05,11.0,.09,2.1,.09,0x61534f);const light=ab(x,2.235,11.0,.27,.27,.25,0xf1d89b);light.material.emissive.set(0xd8a656);light.material.emissiveIntensity=.45}
for(const x of [-1.4,5.2]){ab(x,.435,14.3,1.3,.15,.4,0x8c6451);for(const k of [-.47,.47])ab(x+k,.18,14.3,.1,.36,.3,0x6a544b)}
const art=new T.Group();scene.add(art);let artKey='';
function syncArt(frames,studioArt){
  const key=JSON.stringify([frames,studioArt]);if(artKey===key)return;artKey=key;
  for(const o of [...art.children]){art.remove(o);o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}
  for(let i=0;i<mounts.length;i++)mounts[i].material.color.set(frames[i]?.featured?0xd9b477:0x805b48);
  for(const f of frames){if(!f.p)continue;texturedPlane(window.mochiPaintCanvas(f.p),f.x,artGround+1.335,f.z+.098,1.18,.74,art)}
  if(studioArt)texturedPlane(window.mochiPaintCanvas(studioArt),-7.2,artGround+1.175,10.671,.86,.54,art);
}
const retroTarget=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});const postScene=new T.Scene(),postCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);const postMat=new T.ShaderMaterial({uniforms:{image:{value:retroTarget.texture}},vertexShader:'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D image; varying vec2 uv0; void main(){vec3 c=texture2D(image,uv0).rgb;vec2 p=mod(floor(gl_FragCoord.xy),2.);float d=(p.x+2.*p.y)/4.-.375;c=floor(clamp(c+d*.12,0.,1.)*7.+.5)/7.;c=mix(c,c*vec3(.85,.87,1.15),.25);gl_FragColor=vec4(c,1.);}'});postScene.add(new T.Mesh(new T.PlaneGeometry(2,2),postMat));let last=0,stopped=false,lastShadow=0,lastHour=-1;const restoreFallback=(release=false)=>{if(stopped)return;stopped=true;window.mochiVisitPlace=retroVisit;window.mochiFollowCompanions=retroFollow;window.mochiGraphicsLayer='retro';renderer.domElement.style.display='none';hud.style.display='none';controls.style.display='none';for(const el of [old,oldhud,oldcontrols])if(el)el.style.display='';if(status)status.textContent='15.0 • Reservgrafik aktiv';document.getElementById('renderStatus').textContent=release?'Skonsam grafik aktiv för Gemma':'Reservgrafik aktiv';
  if(release){try{scene.traverse(o=>{o.geometry?.dispose();if(Array.isArray(o.material)){for(const m of o.material){m.map?.dispose();m.dispose()}}else{o.material?.map?.dispose();o.material?.dispose()}});retroTarget.dispose();postMat.dispose();renderer.dispose();renderer.forceContextLoss();renderer.domElement.remove()}catch{}}
};window.mochiReleaseGraphics=()=>restoreFallback(true);renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();restoreFallback()});window.mochiGraphicsLayer='webgl';document.getElementById('renderStatus').textContent='Levande spelvärld aktiv';if(window.mochiPreferSoftware?.())restoreFallback(true);function frame(t){if(stopped)return;if(document.hidden||window.mochiSceneInView===false){last=t;requestAnimationFrame(frame);return}const thinking=window.mochiPerformance?.().thinking;const gap=thinking?100:33;if(t-last<gap){requestAnimationFrame(frame);return}let dt=Math.min(.12,(t-last)/1000||.016);last=t;if(!thinking&&t-lastShadow>500){renderer.shadowMap.needsUpdate=true;lastShadow=t}let w=sceneEl.clientWidth,h=sceneEl.clientHeight;if(w&&h){if(renderer.domElement.width!==Math.floor(w*.8)||renderer.domElement.height!==Math.floor(h*.8)){renderer.setSize(w,h,false);retroTarget.setSize(renderer.domElement.width,renderer.domElement.height)}camera.aspect=w/h;camera.updateProjectionMatrix()}let state=window.mochiWorldState();const env=state.environment||{};const landTint=({spring:0xffffff,summer:0xe9f7d8,autumn:0xffe6ad,winter:0xd9ecf4})[env.season]||0xffffff;if(land.material.color.getHex()!==landTint)land.material.color.setHex(landTint);if(state.hour!==lastHour){lastHour=state.hour;const night=state.hour<7||state.hour>=22,twilight=state.hour===7||state.hour>=19&&!night;scene.background.set(night?0x38445e:twilight?0xdfb2a1:0xbddbe9);scene.fog.color.copy(scene.background);ambient.intensity=night?.65:twilight?1.15:1.7;sun.intensity=night?.18:twilight?1.2:2;renderer.shadowMap.needsUpdate=true;}if(!thinking){ripples.forEach((r,i)=>{const a=((t/2700+i/3)%1);r.scale.setScalar(.3+a*1.7);r.material.opacity=.35*(1-a)})}try{syncTown(state);syncVillagers(state.villagers||[],t)}catch(e){console.error(e);restoreFallback();return}let mx=state.x*1.45,mz=state.z*1.45;duck.position.set(mx,height(mx,mz),mz);const dx=mx-(duck.userData.x??mx),dz=mz-(duck.userData.z??mz),moving=Math.hypot(dx,dz)>.001,sleeping=/sover/i.test(state.activity);if(moving)duck.rotation.y=Math.atan2(dx,dz);duck.userData.x=mx;duck.userData.z=mz;duckBody.scale.y=sleeping?.76:1;duckBody.position.y=moving?Math.abs(Math.sin(t*.009))*.022:Math.sin(t*.002)*.008;duckBody.rotation.z=moving?Math.sin(t*.009)*.035:0;const blink=sleeping||t%6100<120;duckEyes.forEach(e=>e.piece.scale.y=e.base*(blink?.2:1));feet.forEach((f,i)=>{const stride=moving?Math.sin(t*.012+i*Math.PI):0;f.position.z=.015+stride*.105;f.position.y=.03+Math.max(0,stride)*.045;f.rotation.x=-stride*.14});brush.visible=paper.visible=/målar/i.test(state.activity);brush.rotation.z=Math.sin(t*.008)*.5;
const pet=state.cat;if(pet){cat.visible=true;cat.position.set(pet.x*1.45,height(pet.x*1.45,pet.z*1.45),pet.z*1.45);cat.rotation.y=pet.yaw;catBody.scale.y=pet.sleeping?.66:1;catBody.position.y=pet.walking?Math.abs(Math.sin(t*.014))*.043:0;tail.rotation.z=Math.sin(t*.004)*.20}else cat.visible=false;
try{syncArt(state.artFrames||[],state.studioArt)}catch(e){console.error(e);restoreFallback();return}if(keys.has('q'))yaw-=dt*1.8;if(keys.has('e'))yaw+=dt*1.8;let f=+keys.has('w')-+keys.has('s'),a=+keys.has('d')-+keys.has('a');let nx=T.MathUtils.clamp(X+(Math.sin(yaw)*f+Math.cos(yaw)*a)*dt*3,-41,41),nz=T.MathUtils.clamp(Z+(Math.cos(yaw)*f-Math.sin(yaw)*a)*dt*3,-41,41);if(!townColliders.some(b=>!b.open&&Math.abs(nx-b.x)<b.w/2+.12&&Math.abs(nz-b.z)<b.depth/2+.12)){X=nx;Z=nz}if(mode===2){const cx=pet?(mx+pet.x*1.45)/2:mx,cz=pet?(mz+pet.z*1.45)/2:mz;camera.position.set(cx+Math.sin(yaw)*4.7,2.8,cz+Math.cos(yaw)*4.7);camera.lookAt(cx,.55,cz)}else if(mode===3){camera.position.set(0,64,57);camera.lookAt(0,0,0)}else{camera.position.set(X-(mode?Math.sin(yaw)*3:0),height(X,Z)+(mode?2.5:1.6),Z-(mode?Math.cos(yaw)*3:0));camera.lookAt(X+Math.sin(yaw)*5,1.2,Z+Math.cos(yaw)*5)}hud.textContent='🦆 '+state.activity+(pet?' · 🐈 '+pet.name:'');try{renderer.setRenderTarget(retroTarget);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(postScene,postCamera)}catch(e){console.error(e);restoreFallback();return}if(status){const value='15.0 • Living World aktiv'+(thinking?' · energisparläge':'');if(status.textContent!==value)status.textContent=value}requestAnimationFrame(frame)}requestAnimationFrame(frame);
}catch(e){console.error(e);window.mochiVisitPlace=window.mochiRetroVisit;window.mochiFollowCompanions=window.mochiRetroFollow;window.mochiGraphicsLayer='retro';for(const el of [webglCanvas,webglHud,webglControls])if(el)el.style.display='none';for(const el of [document.getElementById('retro'),document.getElementById('retroHUD'),document.getElementById('retroControls')])if(el)el.style.display='';if(status)status.textContent='15.0 • '+(window.mochiPreferSoftware?.()?'Skonsam grafik för Gemma':'Reservgrafik aktiv');document.getElementById('renderStatus').textContent=window.mochiPreferSoftware?.()?'Skonsam grafik aktiv för Gemma':'Reservgrafik aktiv';}
