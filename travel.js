/* Local railway: one saved trip state machine, with ticket, real stops, souvenirs and
   creative inspiration. All times are simulated hours, no network/AI calls. */
(function(root){
  'use strict';
  const station={name:'Willow Station',sv:'Pilarnas station',icon:'🚂',pos:[0,24.3],view:[5.6,29],yaw:Math.PI+.68,map:[0,22.2],desc:'Tågplattform och avgångar till två utflyktsmål.'};
  const destinations={
    cove:{name:'Shell Cove',sv:'Snäckviken',icon:'🐚',pos:[-24,22.7],view:[-24,25.8],map:[-24,22.8],desc:'En liten strandvik med brygga, snäckor och strandgräs.',souvenir:'pearly shell',souvenirSv:'Pärlemorsnäcka',memory:'watched the water from the wooden pier',art:'Shell Cove in the afternoon light',song:'A tune from Shell Cove',palette:['#bddce1','#e9d1a2','#739f9d','#ecc2af']},
    hill:{name:'Fern Hill',sv:'Ormbunkskullen',icon:'🌿',pos:[24,22.7],view:[24,25.8],map:[24,22.8],desc:'En grön höjd med utsiktspaviljong, blommor och stenar.',souvenir:'smooth green stone',souvenirSv:'Grön sten',memory:'sat among the ferns and looked out across the village',art:'The view from Fern Hill',song:'Fern Hill waltz',palette:['#aac7ac','#d9c8a4','#698a72','#e8d294']}
  };
  const slot=s=>s.day*24+s.hour, ticket=4;
  function state(s){
    if(!s.travel||s.travel.version!==1||!Array.isArray(s.travel.trips)||!Array.isArray(s.travel.souvenirs))s.travel={version:1,active:null,trips:[],souvenirs:[],total:0,lastReturn:null,inspiration:null};
    const t=s.travel;
    if(t.active&&(!destinations[t.active.id]||!['boarding','outbound','visiting','returning'].includes(t.active.stage)||!Number.isFinite(t.active.nextAt)))t.active=null;
    return t
  }
  function eligible(s){
    const t=state(s);return !t.active&&s.money>=30+ticket&&s.energy>=65&&s.food>=60&&s.water>=60&&s.pet?.fullness>=55&&s.hour>=7&&s.hour<=19&&(t.lastReturn==null||slot(s)-t.lastReturn>=36)&&!root.MochiRhythm?.isSleeping(s)
  }
  function makeEvent(s,id,sv,text,kind='travel'){return {id,sv,text,kind,day:s.day,hour:s.hour}}
  function start(s,emit,random=Math.random){
    if(!eligible(s))return null;
    const t=state(s),keys=Object.keys(destinations),unvisited=keys.filter(id=>!t.trips.some(x=>x.id===id)),opts=unvisited.length?unvisited:keys;
    const id=opts[Math.floor(random()*opts.length)],d=destinations[id];
    s.money-=ticket;t.active={id,stage:'boarding',start:slot(s),nextAt:slot(s)+1,stay:2+Math.floor(random()*3),ticket};
    emit?.(makeEvent(s,id,'Köpte en tur- och returbiljett till '+d.sv+' för '+ticket+' ankmynt.','Bought a pretend return ticket to '+d.name+' for '+ticket+' duck coins.'));
    return activity(s)
  }
  function activity(s){
    const a=state(s).active;if(!a)return null;const p=destinations[a.id].sv;
    return a.stage==='boarding'?'Väntar på tåget till '+p:a.stage==='outbound'?'Åker tåg till '+p:a.stage==='visiting'?'Upptäcker '+p:'Åker tåg hem från '+p
  }
  function advance(s,emit){
    const t=state(s),a=t.active;if(!a)return null;
    const d=destinations[a.id];if(slot(s)<a.nextAt)return activity(s);
    if(a.stage==='boarding'){a.stage='outbound';a.nextAt=slot(s)+1;return activity(s)}
    if(a.stage==='outbound'){a.stage='visiting';a.nextAt=slot(s)+a.stay;a.arrived=slot(s);emit?.(makeEvent(s,a.id,'Kom fram till '+d.sv+'.','Arrived at '+d.name+'.'));return activity(s)}
    if(a.stage==='visiting'){
      // An actual awake hour is required for a discovery, not a fictional memory.
      if(!root.MochiRhythm?.isSleeping(s)&&!a.explored){a.explored=true;emit?.(makeEvent(s,a.id,'Utforskade '+d.sv+' och hittade en '+d.souvenirSv.toLowerCase()+'.','At '+d.name+' I '+d.memory+' and found a '+d.souvenir+'.'));t.souvenirs.push({id:a.id,name:d.souvenir,sv:d.souvenirSv,day:s.day});t.souvenirs=t.souvenirs.slice(-40)}
      a.stage='returning';a.nextAt=slot(s)+1;return activity(s)
    }
    const trip={id:a.id,name:d.name,sv:d.sv,started:a.start,arrived:a.arrived,returned:slot(s),day:s.day,hour:s.hour,ticket:a.ticket,explored:!!a.explored,souvenir:a.explored?d.souvenir:null,memory:a.explored?d.memory:'rested during the trip'};
    t.active=null;t.total++;t.lastReturn=slot(s);t.trips.push(trip);t.trips=t.trips.slice(-60);
    if(a.explored)t.inspiration={id:a.id,trip:t.total,artUsed:false,musicUsed:false};
    emit?.(makeEvent(s,a.id,'Kom hem från '+d.sv+(a.explored?' med en souvenir.':'.'),'Returned from '+d.name+(a.explored?' with a '+d.souvenir+'.':'.'),'return'));
    return 'Kommer hem med tåget'
  }
  function experience(s,emit){
    // Explore on the first awake hour at the destination, even if the remaining stay is short.
    const t=state(s),a=t.active;if(!a||a.stage!=='visiting'||a.explored||root.MochiRhythm?.isSleeping(s))return;
    const d=destinations[a.id];a.explored=true;emit?.(makeEvent(s,a.id,'Utforskade '+d.sv+' och hittade en '+d.souvenirSv.toLowerCase()+'.','At '+d.name+' I '+d.memory+' and found a '+d.souvenir+'.'));t.souvenirs.push({id:a.id,name:d.souvenir,sv:d.souvenirSv,day:s.day});t.souvenirs=t.souvenirs.slice(-40)
  }
  function position(s){
    const a=state(s).active;if(!a)return null;
    const x=destinations[a.id].pos[0];
    return a.stage==='boarding'?station.pos:a.stage==='outbound'?[x/2,25.3]:a.stage==='visiting'?destinations[a.id].pos:[x/2,25.3]
  }
  function scene(s){
    const t=state(s),a=t.active,x=a?destinations[a.id].pos[0]:0;
    return {trainX:!a||a.stage==='boarding'?0:a.stage==='visiting'?x:x/2,phase:a?.stage||'idle',souvenirs:t.souvenirs.slice(-5).map(x=>x.id)}
  }
  function context(s,message='',compact=false){
    if(compact&&!/train|trip|travel|journey|cove|hill|souvenir|tåg|res[aeoä]|snäck|ormbun/i.test(message))return '';
    const t=state(s),v=t.trips.at(-1),a=t.active;
    return 'REAL Railway: Willow Station, Shell Cove, Fern Hill. '+(a?'Current trip to '+destinations[a.id].name+' ('+a.stage+'). ':'')+'Completed trips '+t.total+'. '+(v?'Latest: '+v.name+'; '+v.memory+(v.souvenir?'; souvenir '+v.souvenir:'')+'.':'No completed trips yet.');
  }
  function reply(s,message){
    if(!/\b(train|trains|trip|trips|travel|journey|souvenir|souvenirs|cove|hill|railway|tåg\w*|resor|resa|rest|snäck\w*|ormbunk\w*)\b/i.test(message)||/\brest\b/i.test(message)&&!/train|travel|resa|resor/i.test(message))return '';
    const t=state(s),a=t.active,d=Object.values(destinations).find(d=>message.toLowerCase().includes(d.name.toLowerCase())||message.toLowerCase().includes(d.sv.toLowerCase())),v=d?t.trips.filter(x=>x.name===d.name).at(-1):t.trips.at(-1);
    if(/souvenir/i.test(message))return t.souvenirs.length?'I’ve brought home '+t.souvenirs.slice(-3).map(x=>x.name).join(', ')+'.':'I haven’t found any travel souvenirs yet.';
    if(a)return 'I am on a little railway trip to '+destinations[a.id].name+'. I’ll remember what I discover when I get home.';
    if(v)return 'My recorded trip to '+v.name+' was on day '+v.day+'. I '+v.memory+'. '+(v.souvenir?'I brought home a '+v.souvenir+'.':'I did not collect a souvenir that time.');
    return (d?d.name+' is a real stop. ':'Willow Station connects to Shell Cove and Fern Hill. ')+'I have not completed '+(d?'a trip there':'a railway trip')+' yet.';
  }
  function geometry({b,sign,bench,flowerPot,lantern,trees,colliders,environment}){
    const wood='#826852',stone='#bbb7a3',roof='#788d83',metal='#5c6262';
    // Rail lies behind all three stops, leaving the view from the promenade unobstructed.
    b(0,27,56,1.9,-.01,.07,'#b1aa94');
    for(let i=-27;i<=27;i++)b(i,27,.19,1.69,.06,.065,wood);
    for(const z of [26.44,27.56])b(0,z,56,.1,.12,.08,metal);
    for(const x of [-24,0,24]){b(x,24.9,8,2.1,0,.12,stone);b(x,25.65,7.8,.12,.12,.02,'#e1cc91');bench(x+2,24.1);lantern(x-3.5,24.4);b(x,21.9,1.5,4.0,0,.035,'#c7ae8f')}
    // Open station canopy and station clock.
    b(0,21.6,7.1,3.8,0,.13,'#c8af94');b(0,21.6,6.8,3.5,.13,.06,'#e0cba9');
    for(const x of [-3.1,3.1])for(const z of [20.1,23.1]){b(x,z,.20,.20,.19,2.7,wood);colliders.push({x,z,w:.20,depth:.20})}
    b(0,21.6,7.35,4,2.88,.18,roof);b(0,23.4,7.1,.2,2.45,.4,'#aebba5');sign('WILLOW STATION',0,23.55,2.65,5.1,.52,'green');
    b(-2.2,21.0,1.4,.7,.19,.92,'#977451');sign('TICKETS',-2.2,21.4,1.5,1.25,.32);bench(1.7,20.7);flowerPot(3.0,22.5);flowerPot(-3.0,22.5);
    // Cove, with a physical pond-like inlet and a boardwalk.
    b(-24,20.5,9.3,5.2,.005,.055,'#d7c39b');b(-24,19.5,7.5,3.4,.057,.032,'#7ab3bc');
    for(let i=0;i<5;i++)b(-24,18.3+i*.55,7,.055,.091,.012,'#b7dce0');
    b(-24,21,2.1,4.7,.1,.11,wood);for(let i=0;i<10;i++)b(-24,18.8+i*.46,2.15,.42,.21,.045,i%2?'#b7976d':'#c3a47a');
    for(const x of [-26.8,-21.2]){flowerPot(x,22.5,'#c7a69a');b(x,20.85,.30,.31,.095,.15,'#f1e2c6')}
    colliders.push({x:-26.5,z:19.5,w:2.9,depth:3.4},{x:-21.5,z:19.5,w:2.9,depth:3.4});
    sign('SHELL COVE',-24,22.15,1.7,3.6,.42,'green');for(const x of [-25.5,-22.5])b(x,22.1,.13,.13,.05,1.75,wood);
    // Hill garden: raised planted terraces, sheltered seat and overlook.
    b(24,21.35,8.5,4.9,0,.11,'#a3b18a');b(24,21,6.5,3.2,.11,.08,'#b4be91');b(24,22,3.7,2.3,.19,.04,'#d4c398');
    for(const x of [20.8,27.2]){trees.push([x,19.7]);flowerPot(x,22.3,'#999d79');b(x,21.1,.65,.6,.11,.24,'#809180')}
    for(const x of [22.45,25.55])for(const z of [20,21.1]){b(x,z,.13,.13,.2,2.03,wood);colliders.push({x,z,w:.13,depth:.13})}
    b(24,20.55,3.7,1.65,2.23,.14,'#82946a');bench(24,20.5);sign('FERN HILL',24,21.43,2.09,2.8,.39,'green');
    // Small original two-car railway vehicle. It changes position with travel phase.
    const x=environment.travel?.trainX||0;
    for(const [dx,w,col] of [[-1.6,2.8,'#718f85'],[1.65,3.05,'#b58a67']]){
      const xx=x+dx;b(xx,27,w,1.42,.34,1.13,col);b(xx,27,w+.16,1.52,1.47,.15,'#4e6864');
      for(const q of [-1,1])for(const side of [-.78,.78])b(xx+q*(w*.30),27+side,.43,.14,.12,.43,metal);
      for(let j=0;j<3;j++)for(const dz of [-.72,.72])b(xx-w*.31+j*w*.31,27+dz,.47,.04,.90,.38,'#cae3e1');
      b(xx,27,w+.06,1.48,.61,.09,'#e6cc98');colliders.push({x:xx,z:27,w,depth:1.42})
    }
    b(x,27,.52,.33,.32,.20,metal);b(x-2.6,27,.33,.33,1.61,.38,metal);
    for(const [i,id] of (environment.travel?.souvenirs||[]).entries())b(-2.7+i*.23,21.15,.15,.15,1.13,.14,id==='cove'?'#f0e2c5':'#748d73');
  }
  root.MochiTravel={station,destinations,state,eligible,start,advance,experience,activity,position,scene,context,reply,geometry,ticket};
})(typeof window==='undefined'?globalThis:window);
