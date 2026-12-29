/* A bounded, saveable town-building simulation. No generated code or paid services. */
(function(root){
  const plots=[];
  for(const x of [-35,35])for(const z of [-23,-12,-1,10,21])plots.push({id:(x<0?'west':'east')+(plots.length+1),x,z});
  for(const x of [-22,-11,0,11,22])plots.push({id:'north'+(plots.length+1),x,z:-35});
  const types={
    cottage:{label:'Cottage',icon:'🏡',cost:20,wood:3,hours:4,wall:'#efd5b5',roof:'#c68078',skill:'rest',names:['Honey Cottage','Fern Cottage','Little Nest']},
    library:{label:'Reading house',icon:'📚',cost:25,wood:4,hours:5,wall:'#c9c4e6',roof:'#8e87b4',skill:'read',names:['Moonlight Library','The Story Nook','Willow Reading Room']},
    greenhouse:{label:'Greenhouse',icon:'🌱',cost:22,wood:3,hours:4,wall:'#b4d6c6',roof:'#82b9ad',skill:'garden',names:['Fern House','Sunshine Greenhouse','Miso’s Garden']},
    studio:{label:'Studio',icon:'🎨',cost:25,wood:4,hours:5,wall:'#efc9cd',roof:'#aa86ad',skill:'art',names:['Peach Studio','Cloud Atelier','Little Brush House']},
    observatory:{label:'Observatory',icon:'🔭',cost:30,wood:5,hours:6,wall:'#c7d7e9',roof:'#7b94b5',skill:'stargaze',names:['Starling Observatory','Moon Dome','Blue Hour Tower']},
    pavilion:{label:'Pavilion',icon:'🌸',cost:14,wood:2,hours:3,wall:'#e4caa2',roof:'#9bbd99',skill:'rest',names:['Quiet Petal Pavilion','The Rain Shelter','Dandelion Gazebo']},
    bakery:{label:'Bakery',icon:'🥐',cost:24,wood:3,hours:4,wall:'#f0cb9c',roof:'#cf9672',skill:'social',names:['Honeybun Bakery','Little Loaf','The Warm Oven']}
  };
  const lookup=Object.fromEntries(plots.map(p=>[p.id,p]));
  const valid=p=>p&&lookup[p.lot]&&types[p.type];
  function state(s){
    if(!s.growth||typeof s.growth!=='object')s.growth={enabled:true,sites:[],lastStart:-99,lastLot:null};
    const g=s.growth;
    if(!Array.isArray(g.sites))g.sites=[];
    if(typeof g.enabled!=='boolean')g.enabled=true;
    if(!Number.isFinite(g.lastStart))g.lastStart=-99;
    return g;
  }
  const done=s=>state(s).sites.filter(p=>valid(p)&&p.progress>=types[p.type].hours);
  const active=s=>state(s).sites.find(p=>valid(p)&&p.progress<types[p.type].hours);
  const free=s=>plots.filter(p=>!state(s).sites.some(b=>b.lot===p.id));
  const affordable=s=>Object.entries(types).filter(([,t])=>s.money-t.cost>=30&&s.wood>=t.wood);
  function plan(s,idea){
    if(!canBuild(s)||active(s))return false;
    const match=String(idea||'').trim().match(/^(cottage|library|greenhouse|studio|observatory|pavilion|bakery)\s*\|\s*([\p{L}\p{N}][\p{L}\p{N} ’'&-]{2,36})$/iu);
    if(!match)return false;const type=match[1].toLowerCase(),name=match[2].trim();
    if(!affordable(s).some(([id])=>id===type)||state(s).sites.some(b=>b.name.toLowerCase()===name.toLowerCase()))return false;
    state(s).plan={type,name,day:s.day};return true;
  }
  function canBuild(s){const g=state(s);return g.enabled&&(!!active(s)||(s.day>=g.lastStart+2&&free(s).length>0&&affordable(s).length>0))}
  const visitable=s=>done(s).length>0;
  function choose(items,weight,rng){let r=rng()*items.reduce((a,p)=>a+weight(p),0);for(const p of items){r-=weight(p);if(r<=0)return p}return items.at(-1)}
  function build(s,event=()=>{},rng=Math.random){
    if(!canBuild(s))return null;
    const g=state(s);let p=active(s);
    if(!p){
      const traits=s.personality||{},prefs=s.experience?.preferences||{};
      const proposed=g.plan&&g.plan.day>=s.day-3&&affordable(s).find(([id])=>id===g.plan.type);
      const selected=proposed||choose(affordable(s),([id,t])=>Math.max(1,10+(prefs[t.skill]?.score||0)*2+(id==='studio'?(traits.imagination||60)/15:id==='library'?(traits.curiosity||60)/15:0)-g.sites.filter(b=>b.type===id).length*6),rng);
      const [type,t]=selected;const lots=free(s),lot=choose(lots,l=>1+g.sites.filter(b=>Math.hypot(lookup[b.lot].x-l.x,lookup[b.lot].z-l.z)<14).length*.65,rng);
      const name=proposed?g.plan.name:(t.names.find(n=>!g.sites.some(b=>b.name===n))||t.label+' '+(g.sites.length+1));delete g.plan;
      p={lot:lot.id,type,name,progress:0,started:s.day,finished:null,cost:t.cost,wood:t.wood,visits:0};g.sites.push(p);g.lastStart=s.day;s.money-=t.cost;s.wood-=t.wood;
      event('Påbörjade '+name+' ('+t.cost+' ankmynt, '+t.wood+' trä)','I started building '+name+'.','construction');
    }
    const t=types[p.type];p.progress=Math.min(t.hours,p.progress+1);g.lastLot=p.lot;s.energy=Math.max(0,s.energy-7);s.xp=(s.xp||0)+1;
    if(p.progress===t.hours){p.finished=s.day;event('Byggde färdigt '+p.name,'I finished building '+p.name+'.','construction')}
    return 'Bygger på '+p.name;
  }
  function visit(s,event=()=>{},rng=Math.random){
    const choices=done(s);if(!choices.length)return null;
    const g=state(s),p=choose(choices,b=>1+Math.max(0,5-(b.visits||0))+(s.experience?.preferences?.[types[b.type].skill]?.score||0)/5,rng);
    g.lastLot=p.lot;p.visits=(p.visits||0)+1;
    const skill=types[p.type].skill;
    if(skill==='rest')s.energy=Math.min(100,s.energy+8);else{s.energy=Math.max(0,s.energy-2);if(s.skills){const k=['art','read','stargaze'].includes(skill)?'kreativitet':'arbete';s.skills[k]=(s.skills[k]||0)+1}}
    if(p.visits===1)event('Besökte sin egen byggnad '+p.name,'I spent time at my own '+p.name+'.','construction');
    return 'Besöker egen plats: '+p.name;
  }
  const position=id=>lookup[id]?[lookup[id].x,lookup[id].z+3.1]:null;
  const scene=s=>({sites:state(s).sites.filter(valid).map(p=>({...p,...lookup[p.lot]}))});
  const key=s=>state(s).sites.map(p=>p.lot+':'+p.type+':'+p.progress+':'+p.name).join(',');
  function context(s,message=''){
    if(!/build|building|construct|expand|house|own place|bygga|byggnad|utöka|hus/i.test(message))return '';
    const p=active(s),d=done(s);return ' My own buildings: '+d.slice(-4).map(b=>b.name).join(', ')+'. '+(p?'Building '+p.name+' ('+p.progress+'/'+types[p.type].hours+' hours).':'No current construction.')+' '+free(s).length+' free plots.';
  }
  function reply(s,message){
    if(!/\b(what|which|how many|list|vilka|hur många|vad)\b/i.test(message)||!/buildings|built yourself|building now|construction|egna byggnader|byggt själv|bygger nu/i.test(message))return '';
    const p=active(s),d=done(s);return (d.length?'I have built '+d.map(b=>b.name).join(', ')+'.':'I have not finished my own building yet.')+(p?' I am working on '+p.name+'.':' I have no construction in progress.');
  }
  function geometry({b,sign,roofs,trees,colliders,ovals,environment}){
    const path='#e0cdb0',edge='#acc49b',trim='#fff0d6';
    // Connect new districts by clear paths outside the original town.
    b(-30.8,-1,1.8,53,0,.055,path);b(30.8,-1,1.8,53,0,.055,path);b(0,-29.7,63.4,1.9,0,.055,path);
    b(-29,-3.3,4.2,1.8,0,.055,path);b(29.5,-3.3,3.8,1.8,0,.055,path);
    for(const l of plots){
      b(l.x,l.z,7.3,6.7,0,.025,edge);
      if(Math.abs(l.x)===35)b((l.x+Math.sign(l.x)*30.8)/2,l.z+3.1,4.7,1.05,.026,.03,path);
      else b(l.x,l.z+4.05,1.35,2.4,.026,.03,path);
      const p=environment.growth?.sites?.find(q=>q.lot===l.id),x=l.x,z=l.z;
      // Small flowers and rounded grassy mounds delineate the edge, never the walkway.
      for(const q of [-1,1]){ovals.push({x:x+q*3.1,z:z-2.6,y:.23,rx:.43,ry:.26,rz:.42,color:'#91b68c'});ovals.push({x:x+q*3.0,z:z-2.55,y:.48,rx:.14,ry:.10,rz:.14,color:q>0?'#f0bbc0':'#f9d99d'})}
      if(!p)continue;
      const t=types[p.type];if(!t)continue;
      const w=p.type==='observatory'?3.25:4.7,d=3.8,h=p.type==='observatory'?3.3:2.55,front=z+d/2,finished=p.progress>=t.hours;
      b(x,z,w+.45,d+.45,.025,.19,'#cfbca3');colliders.push({x,z,w,depth:d,open:p.type==='pavilion'&&finished});
      if(!finished){
        const h2=Math.max(.4,h*(p.progress/t.hours));
        for(const q of [-1,1])for(const k of [-1,1])b(x+q*w*.43,z+k*d*.43,.24,.24,.18,h2,'#ba9776');
        if(p.progress>=2){b(x,z-d/2,w,.15,.18,h2*.8,t.wall);b(x-w/2,z,.17,d,.18,h2*.8,t.wall)}
        if(p.progress>=t.hours-1)b(x,z,w+.32,d+.32,h2+.18,.13,trim);
        sign('BUILDING • '+p.name,x,front+.16,.57,w,.33);continue;
      }
      if(p.type==='pavilion'){
        for(const q of [-1,1])for(const k of [-1,1])b(x+q*w*.43,z+k*d*.43,.26,.26,.20,h,trim);
        b(x,z,w+.4,d+.4,h+.1,.15,t.roof);roofs.push({x,z,w:w+.6,d:d+.6,y:h+.25,h:.83,color:t.roof});
        b(x,z-.6,2.6,.6,.35,.13,'#c89e7e');b(x,z-.87,2.6,.12,.48,.48,'#d7c3a7');
      }else{
        b(x,z,w,d,.19,h,t.wall);b(x,z,w+.31,d+.34,h+.18,.16,trim);
        if(p.type==='observatory'){ovals.push({x,z,y:h+.36,rx:w*.56,ry:1.55,rz:d*.55,color:t.roof});b(x+.65,z-.38,.46,.58,h+.6,1.8,'#a4bdd2')}
        else roofs.push({x,z,w:w+.55,d:d+.55,y:h+.34,h:1.05,color:t.roof});
        // Rounded door crown and windows.
        b(x,front+.03,1.18,.13,.19,1.51,trim);ovals.push({x,z:front+.09,y:1.67,rx:.59,ry:.43,rz:.10,color:trim});
        b(x,front+.13,.93,.055,.23,1.33,'#b18c79');ovals.push({x,z:front+.16,y:1.56,rx:.466,ry:.35,rz:.06,color:'#b18c79'});
        for(const q of [-1,1]){
          const xx=x+q*w*.30,ww=p.type==='greenhouse'?1.26:.73;
          b(xx,front+.04,ww+.2,.14,.71,1.14,trim);b(xx,front+.12,ww,.04,.81,.94,'#83bdc5');
          b(xx,front+.15,.06,.025,.81,.94,trim);b(xx,front+.15,ww,.025,1.25,.06,trim);
          b(xx,front+.21,ww+.35,.36,.63,.17,'#bca18a');ovals.push({x:xx,z:front+.25,y:.94,rx:ww*.5,ry:.22,rz:.20,color:'#8bad8b'});
        }
        if(p.type==='bakery'||p.type==='studio')for(let j=0;j<7;j++)b(x-w*.4+j*w*.133,front+.39,w*.134,.73,1.97,.13,j%2?trim:t.roof);
        if(p.type==='greenhouse')for(let j=-1;j<=1;j++)b(x+j*1.35,z+d/2+.055,1.14,.04,2.05,.39,'#9ccdd0');
        if(p.type==='cottage'){b(x+w*.27,z-.6,.39,.39,h+.63,.8,'#b88d7f');b(x+w*.27,z-.6,.52,.52,h+1.4,.13,trim)}
      }
      sign(p.name,x,front+.24,p.type==='pavilion'?h-.13:2.25,w*.92,.34);
    }
    for(const p of [[-39,-30],[39,-30],[-39,4],[39,4],[-39,28],[39,28],[-28,-39],[28,-39]])trees.push(p);
  }
  root.MochiGrowth={plots,types,state,done,active,free,plan,canBuild,visitable,build,visit,position,scene,key,context,reply,geometry};
})(typeof window==='undefined'?globalThis:window);
