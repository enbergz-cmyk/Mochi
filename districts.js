/* One coordinate system for the expanded village, world map and autonomous excursions.
 * Visiting with the viewer's camera does not modify Mochi's saved visits. */
(function(root){
  'use strict';
  const limit=29, places={
    square:{name:'Village Square',sv:'Torget',icon:'🏘️',pos:[4.5,6.3],view:[4.5,9.3],map:[4.5,6.3],desc:'Vänner och gemensamma projekt.'},
    shop:{name:'East Market',sv:'Östra marknaden',icon:'🛍️',pos:[24,-3.65],view:[24,0.2],map:[24,-5.5],desc:'Mochis butik har egen torgplats och fri sikt.',discover:'The little market square and its striped awnings.',discoverSv:'Marknadstorgets randiga markiser.'},
    forest:{name:'Willow Woods',sv:'Pilskogen',icon:'🌳',pos:[-24,10.2],view:[-24,13.7],map:[-24,8],desc:'Skogsstig, bäck, träbro och rastplats.',discover:'A wooden bridge over a quiet brook.',discoverSv:'En träbro över en stilla bäck.'},
    museum:{name:'Little Museum',sv:'Lilla museet',icon:'🖼️',pos:[-8,-23],view:[-9,-19.15],map:[-9,-23],desc:'Öppet galleri med riktiga tavlor ur samlingen.',discover:'The quiet gallery of my own works.',discoverSv:'Ett stillsamt galleri för egna verk.'},
    cafe:{name:'Willow Cafe',sv:'Pilcaféet',icon:'☕',pos:[4,-22.1],view:[4,-19.15],map:[4,-23],desc:'Ett öppet café med bokhylla och mysiga sittplatser.',discover:'A reading nook with books and a sunny table.',discoverSv:'En läshörna med böcker och ett soligt bord.'},
    lookout:{name:'Star Terrace',sv:'Stjärnterrassen',icon:'🔭',pos:[16,-23],view:[16,-19.3],map:[16,-23],desc:'Utsiktsplats med teleskop och bänkar.',discover:'A terrace with a telescope for watching the sky.',discoverSv:'En terrass med teleskop för att spana mot himlen.'},
    art:{name:'Art Walk',sv:'Konstvägen',icon:'🎨',pos:[2,13.3],view:[-3.65,17.8],map:[2,13],desc:'Mochis utomhusutställning.'},
    music:{name:'Music Pavilion',sv:'Musikstudion',icon:'🎵',pos:[-13.1,12.9],view:[-13.1,16],map:[-13.1,12.7],desc:'Paviljongen där Mochi komponerar.'},
    makers:{name:'Maker Garden',sv:'Uppfinnarparken',icon:'🛠️',pos:[13,11.8],view:[13,19],map:[13,12.8],desc:'Mochis färdiga uppfinningar.'}
  };
  if(root.MochiTravel)Object.assign(places,{station:root.MochiTravel.station,...root.MochiTravel.destinations});
  const discoverable=['shop','forest','museum','cafe','lookout'];
  const slot=s=>s.day*24+s.hour;
  function state(s){
    if(!s.districts||s.districts.version!==1||!s.districts.visits||!Array.isArray(s.districts.events))s.districts={version:1,visits:{},events:[],last:null,location:null,total:0};
    return s.districts
  }
  function count(s){return discoverable.filter(id=>state(s).visits[id]?.count>0).length}
  function eligible(s){return s.hour>=8&&s.hour<22&&state(s).last!==slot(s)}
  function visit(s,emit,random=Math.random){
    if(!eligible(s))return null;
    const d=state(s),p=s.personality||{};
    const options=discoverable.map(id=>({id,score:(d.visits[id]?3:18)+(id==='forest'?(p.curiosity||60)/10:id==='museum'?(p.imagination||65)/12:id==='lookout'&&s.hour>=18?12:id==='cafe'&&s.life?.daily?.weather==='rain'?9:3)-(d.location===id?8:0)+random()*9})).sort((a,b)=>b.score-a.score);
    const id=options[0].id,place=places[id],old=d.visits[id],first=!old;
    d.visits[id]={count:(old?.count||0)+1,firstDay:old?.firstDay??s.day,lastDay:s.day};d.last=slot(s);d.location=id;d.total++;
    let discovery=place.discover,sv=place.discoverSv;
    if(id==='museum'&&s.paintings?.length){discovery='Saw my painting “'+s.paintings.at(-1).title+'” in the gallery.';sv='Såg min tavla ”'+s.paintings.at(-1).title+'” i galleriet.'}
    const e={id,day:s.day,hour:s.hour,first,text:(first?'Discovered ':'Visited ')+place.name+'. '+discovery,sv:(first?'Upptäckte ':'Besökte ')+place.sv+'. '+sv};
    d.events.push(e);d.events=d.events.slice(-80);if(emit)emit(e);return e
  }
  function current(s){const d=state(s);return places[d.location]||null}
  function scene(s){return {artworks:(s.paintings||[]).slice(-3),discoveries:count(s)}}
  // Geometry is shared by the low-poly Canvas and WebGL renderers.
  function geometry({b,sign,bench,flowerPot,lantern,roofs,trees,colliders,artworks,environment}){
    const road='#c6ad90',tile='#d9c4a4',wood='#946f50',trim='#e8d8bc',green='#859c70';
    const block=(x,z,w,d,y,h,c,solid=false)=>{b(x,z,w,d,y,h,c);if(solid)colliders.push({x,z,w,depth:d})};
    // Connect the high street to the west woodland and north district; no path through the old houses.
    b(0,-3.3,54,3.3,-.03,.054,road);b(-23,-10.65,2.1,15.2,.015,.04,tile);b(23,-10.65,2.1,15.2,.015,.04,tile);
    b(0,-17.5,48,2.3,.012,.05,road);b(0,-17.5,46,.10,.063,.012,'#ead3b1');
    for(const x of [-19,-13,-5,1,9,20])lantern(x,-18.95);
    // EAST MARKET: direct sightline from the south. The previous art-walk footprint is removed.
    b(24,-4.0,9.4,8.5,0,.085,road);b(24,-4.0,9.05,8.15,.085,.025,tile);
    for(let i=0;i<5;i++)b(24,-.25-i*1.35,8.6,.09,.11,.015,'#bca284');
    sign('EAST MARKET',24,-7.95,2.94,4.2,.46,'green');
    for(const x of [21.3,26.7]){b(x,-7.8,.14,.14,.12,3,wood);flowerPot(x,-1.25,'#c7a19e')}
    lantern(20.3,-.6);lantern(27.5,-.6);bench(27.4,-3.0);
    if(environment.market?.open){
      const x=24,z=-6.1;
      b(x,z,4.5,3.1,.10,.13,'#c9b295');b(x,z,4.26,2.85,.23,.06,'#e1cdb1');
      for(const dx of [-2,2])for(const dz of [-1.25,1.25])block(x+dx,z+dz,.17,.17,.27,2.36,wood,true);
      b(x,z,4.55,3.22,2.62,.16,'#748f84');for(let i=0;i<9;i++)b(x-2+i*.5,z+1.65,.49,.65,2.46,.13,i%2?'#f3d9ac':'#8ca799');
      sign('MOCHI SHOP',x,z+2.01,2.43,3.2,.43,'cream');
      block(x,z+1.05,3.7,.64,.27,.87,'#aa7958',true);b(x,z+1.05,3.82,.73,1.14,.11,'#ddbf9c');
      for(let i=0;i<Math.min(6,environment.market.stock.length);i++){
        const kind=environment.market.stock[i],xx=x-1.47+i*.57,zz=z+1.08;
        if(kind==='print'){b(xx,zz,.42,.12,1.25,.45,'#805b48');b(xx,zz+.07,.33,.025,1.32,.30,'#92a7a5')}
        else if(kind==='record'){b(xx,zz,.39,.12,1.25,.39,'#49494f');b(xx,zz+.07,.13,.025,1.37,.13,'#d6bd8b')}
        else{b(xx,zz,.31,.29,1.25,.33,'#dcb37c');b(xx,zz,.21,.21,1.58,.12,'#b78658')}
      }
    }else{
      b(24,-6.1,4.4,3.1,.11,.045,'#c2af90');sign('MOCHI SHOP SITE',24,-6.25,1.0,2.9,.37);
      for(const x of [22.8,25.2])b(x,-6.25,.12,.12,.15,1.0,wood)
    }
    // WEST WOODS: walkable trail, blue brook and planked bridge.
    b(-24,4.5,2.1,15.8,.01,.05,road);b(-24,10.7,5.4,5.0,.01,.06,'#acb68b');
    b(-24,6.4,11.9,1.4,.015,.035,'#76b2bd');b(-24,6.72,11.7,.07,.052,.025,'#b4dadd');
    b(-24,6.4,2.25,2.15,.07,.16,'#986d49');
    for(let i=0;i<8;i++)b(-24,5.46+i*.27,2.25,.25,.23,.045,i%2?'#b68b60':'#c4a175');
    for(const dx of [-1.08,1.08]){block(-24+dx,6.4,.11,2.2,.25,.38,wood,true)}
    // Keep the banks unwalkable, except the bridge.
    colliders.push({x:-27.54,z:6.4,w:4.82,depth:1.28},{x:-20.46,z:6.4,w:4.82,depth:1.28});
    for(const [x,z] of [[-27,0],[-21,1.5],[-27,3.8],[-21.5,4.2],[-27,8.7],[-21,8.9],[-27,12.5],[-21,13.4],[-25.9,16.3],[-22,16.5]])trees.push([x,z]);
    for(const dx of [-1.95,1.95])flowerPot(-24+dx,10.85,'#d3a38f');bench(-25.65,11.8);bench(-22.35,11.8);
    sign('WILLOW WOODS',-24,11.65,2.15,3.25,.42,'green');for(const dx of [-1.4,1.4])b(-24+dx,11.6,.13,.13,.08,2.28,wood);
    // NORTH CULTURE QUARTER: open fronts, walkable interiors with solid side and back walls.
    function room(x,z,w,depth,title,wall,roof){
      const front=z+depth/2,back=z-depth/2;
      b(x,z,w+.4,depth+.3,0,.1,'#c0ab91');b(x,z,w,depth,.1,.07,'#e1cbb0');
      block(x,back,w,.19,.16,3.05,wall,true);for(const q of [-1,1])block(x+q*(w/2-.095),z,.19,depth,.16,3.05,wall,true);
      for(const q of [-1,1])block(x+q*(w/2-.23),front,.40,.37,.16,3.13,trim,true);
      b(x,z,w+.42,depth+.33,3.2,.19,roof);b(x,front,w+.3,.3,2.77,.55,wall);sign(title,x,front+.18,3.03,w*.78,.47);
      b(x,front+.65,w+.4,1.1,0,.08,tile);
      for(const q of [-1,1])flowerPot(x+q*(w/2-.4),front+.6,wall)
      return {front,back}
    }
    const museum=room(-9,-23.8,7.4,5.6,'LITTLE MUSEUM','#b8a7b8','#746b8a');
    for(let i=0;i<3;i++){const x=-11.2+i*2.2,z=museum.back+.14;
      b(x,z,1.82,.16,1.02,1.29,'#896248');b(x,z+.09,1.62,.025,1.13,1.07,'#f3e5cc');
      const p=environment.districts?.artworks?.[i];if(p){artworks.push({p,x,z:z+.115,y:1.67,w:1.58,h:1.02});sign(p.title,x,z+.13,.91,1.82,.25)}
    }
    bench(-9,-21.95);b(-9,-22.6,2.7,.85,.173,.035,'#c79880');sign('ART FROM MOCHI',-9,-25.9,2.57,3.1,.29);
    const cafe=room(4,-23.8,7.5,5.6,'WILLOW CAFE','#d5ba95','#799583');
    // Back counter, cups, bookcase, chairs and tables (not just painted facades).
    block(2.4,-25.45,3.1,.65,.16,.9,'#a98060',true);b(2.4,-25.45,3.24,.75,1.06,.12,'#e6c594');
    for(let i=0;i<4;i++){b(1.45+i*.58,-25.43,.22,.21,1.18,.19,['#8ba69f','#e9c9b4','#d9b670','#a3acbe'][i]);b(1.57+i*.58,-25.43,.08,.11,1.25,.08,'#f5e1c7')}
    block(6.4,-25.75,1.46,.53,.17,2.12,'#8e6e55',true);for(let i=0;i<4;i++){b(6.4,-25.4,1.48,.18,.28+i*.50,.09,trim);for(let j=0;j<5;j++)b(5.85+j*.24,-25.38,.19,.18,.37+i*.5,.27,['#93aaa1','#c28e83','#c6ab73','#a9a0bb','#d2ba92'][(i+j)%5])}
    for(const x of [1.65,6.3]){
      block(x,-22.65,.16,.16,.17,.76,wood,true);b(x,-22.65,1.2,1.0,.93,.12,'#cdac83');
      for(const z of [-23.47,-21.83]){block(x,z,.58,.55,.18,.38,'#8fa28d',true);b(x,z+(z<-22.65?-.22:.22),.58,.11,.56,.45,'#8fa28d')}
      b(x,-22.65,.25,.24,1.05,.15,'#f1deb9')
    }
    b(4,-21.9,1.4,1.15,.17,.025,'#be9c8b');sign('READ & REST',6.4,-25.32,2.45,1.5,.30);
    // Stargazing terrace, telescope on a tripod, seats and open horizon.
    b(16,-23.6,6.8,5.8,0,.12,'#b7bca4');b(16,-23.6,6.6,5.6,.12,.07,'#d4cbb3');
    for(const x of [13,19]){b(x,-25,.14,.14,.17,1.1,wood);b(x,-25,.14,2.4,1.15,.15,wood)}
    for(const x of [13.5,18.5])bench(x,-23.6);
    block(16,-24.4,.20,.20,.19,1.27,'#677e88',true);for(const dx of [-.38,.38])block(16+dx,-24.4,.12,.16,.19,.81,'#7f8583',true);
    b(16,-24.4,.39,.39,1.40,.26,'#d4b77a');b(16,-24.8,.34,1.06,1.6,.34,'#7899a6');b(16,-25.35,.44,.17,1.54,.46,'#506c78');b(16,-24.21,.23,.18,1.68,.22,'#506c78');
    sign('STAR TERRACE',16,-21.95,2.03,3.7,.39,'green');for(const x of [14.4,17.6])b(x,-22,.12,.12,.19,1.96,wood);
  }
  // Cheap bounded path search, only when an actor receives a new destination.
  function path(from,to,colliders=[]){
    const clamp=n=>Math.max(-limit,Math.min(limit,n)), blocked=(x,z)=>colliders.some(b=>!b.open&&Math.abs(x-b.x)<b.w/2+.24&&Math.abs(z-b.z)<b.depth/2+.24);
    const clear=(a,b)=>{const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2.5));for(let i=1;i<=n;i++){const t=i/n;if(blocked(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t))return false}return true};
    to=to.map(clamp);if(clear(from,to))return [to];
    const W=2*limit+1,idx=(x,z)=>(z+limit)*W+x+limit,point=i=>[i%W-limit,Math.floor(i/W)-limit];
    function nearest(p){const x=Math.round(clamp(p[0])),z=Math.round(clamp(p[1]));for(let r=0;r<=3;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;const a=x+dx,b=z+dz;if(Math.abs(a)<=limit&&Math.abs(b)<=limit&&!blocked(a,b))return idx(a,b)}return -1}
    const start=nearest(from),end=nearest(to);if(start<0||end<0)return [];
    const prev=new Int32Array(W*W).fill(-1),q=new Int32Array(W*W);let head=0,tail=0;prev[start]=start;q[tail++]=start;
    while(head<tail&&prev[end]===-1){const i=q[head++],[x,z]=point(i);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=z+dz;if(Math.abs(a)>limit||Math.abs(b)>limit)continue;const j=idx(a,b);if(prev[j]!==-1||!clear([x,z],[a,b]))continue;prev[j]=i;q[tail++]=j}}
    if(prev[end]===-1)return [];
    const nodes=[];for(let i=end;i!==start;i=prev[i])nodes.push(point(i));nodes.push(point(start));nodes.reverse();if(!blocked(...to))nodes.push(to);
    const out=[];let a=from;for(let i=0;i<nodes.length;){let j=nodes.length-1;while(j>i&&!clear(a,nodes[j]))j--;out.push(nodes[j]);a=nodes[j];i=j+1}return out
  }
  root.MochiDistricts={limit,places,discoverable,state,count,eligible,visit,current,scene,geometry,path};
})(typeof window==='undefined'?globalThis:window);
