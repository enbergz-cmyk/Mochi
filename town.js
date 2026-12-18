/* Original Mochi town kit: same building footprints and palette in both renderers.
   Coordinates are world units; box y is the bottom elevation. */
(function(){
  function layout(built=[],inventions=[],environment={}){
    const boxes=[],roofs=[],signs=[],trees=[],colliders=[],wheels=[];
    const b=(x,z,w,d,y,h,color)=>boxes.push({x,z,w,d,y,h,color});
    const sign=(text,x,z,y,w,h,tone='cream')=>signs.push({text,x,z,y,w,h,tone});
    const trim='#f0dfc2',base='#a68d76',glass='#648b91',iron='#4d5757',wood='#775744';
    // Clay-paved high street, pedestrian lane, and a quiet green square.
    b(0,-3.3,30,3.3,-.03,.06,'#b49777');b(0,-5.27,30,1.05,0,.07,'#e1c9a7');
    b(0,-1.34,30,.8,0,.06,'#e1c9a7');b(0,5.55,2.4,13.3,-.025,.055,'#b89f80');
    for(let i=-14;i<=14;i++){b(i,-3.3,.96,2.95,.033,.014,i%3===0?'#c8af90':'#c3a887')}
    for(let j=0;j<12;j++){b(0,-.8+j*1.1,2.16,1.05,.033,.012,j%2?'#c5ad8b':'#cdb797')}
    b(4.5,2.7,5.5,5.5,-.025,.055,'#c9b391');
    b(4.5,2.7,4.7,4.7,.035,.07,'#809a68');
    // Paths and planters deliberately stay out of walk corridors and viewpoints.
    function flowerPot(x,z,color='#d6a27f'){
      b(x,z,.51,.5,0,.34,color);b(x,z,.57,.56,.27,.11,trim);b(x,z,.37,.35,.37,.29,'#76985c');
      b(x-.12,z+.03,.17,.17,.63,.1,'#e6bb6d');b(x+.12,z-.04,.16,.17,.65,.1,'#df9290')
    }
    function bench(x,z){b(x,z,1.65,.53,.42,.13,wood);b(x,z-.24,1.65,.1,.5,.5,wood);for(const q of [-.61,.61])b(x+q,z,.14,.42,0,.45,iron)}
    function lantern(x,z){b(x,z,.13,.13,0,2.3,iron);b(x,z,.36,.33,2.28,.32,'#f5d894');b(x,z,.44,.41,2.59,.08,iron)}
    function windowFrame(x,z,y,w,h,body){
      b(x,z,w+.14,.12,y-.07,h+.14,trim);b(x,z+.075,w,.04,y,h,glass);
      b(x,z+.106,.055,.025,y,h,trim);b(x,z+.11,w,.025,y+h*.52,.05,trim);
      b(x,z+.13,w+.22,.19,y-.11,.09,body);
    }
    function townHouse(d){
      const {x,z,w=4.45,depth=3.45,wall,roof,label,kind='shop'}=d;
      const front=z+depth/2, tall=kind==='home'?3.55:3.85;
      colliders.push({x,z,w,depth,open:kind==='casino'});
      b(x,z,w+.18,depth+.2,0,.18,base);
      if(kind==='casino'){
        b(x,z-depth/2+.1,w,.2,.17,2.45,wall);
        for(const a of [-1,1]){b(x+a*(w/2-.13),z,.26,depth,.17,2.45,wall);b(x+a*(w/2-.24),front,.39,.39,.17,2.45,trim)}
        b(x,z,w,depth,2.55,1.3,wall);b(x,front,w,.24,2.0,.55,wall);
        b(x,z, w-.28,depth-.25,.18,.07,'#b2a08a');
        b(x,z+.06,1.85,1.2,.25,.68,'#70513e');b(x,z+.06,2.0,1.34,.9,.13,'#416c57');
        wheels.push({x,z:z+.06,y:1.04,w:1.16,d:1.16});
        b(x-.55,z+.15,.18,.18,1.04,.06,'#e0c49a');
        b(x+1.23,z+.02,.38,.38,.25,.55,'#865d48');b(x+1.23,z+.02,.46,.46,.78,.1,'#e1bc8f');
        b(x,front,.95,.6,.16,.06,'#6a8f74');
      }else{
        b(x,z,w,depth,.17,tall-.17,wall);
        const doorW=kind==='home'?.82:1.0,doorH=1.5;
        b(x,front+.02,doorW+.17,.12,.17,doorH+.11,trim);b(x,front+.095,doorW,.05,.22,doorH,wood);
        b(x+.31,front+.133,.07,.07,.92,.07,'#e8c788');
        b(x,front+.18,1.18,.37,.02,.17,base);b(x,front+.32,1.48,.46,.02,.09,'#cfbca4');
        for(const side of [-1,1])windowFrame(x+side*1.35,front+.01,.69,kind==='home'?.83:1.04,1.02,base);
        if(kind==='shop'){
          // Short fabric canopy, alternating muted stripes, distinct on each shop.
          for(let i=0;i<9;i++) b(x-w*.43+i*w*.1075,front+.29,w*.106,.64,1.88,.12,i%2?trim:roof);
          b(x,front+.60,w*.97,.07,1.83,.13,roof);
        }else{b(x,front+.36,.88,.4,1.95,.1,roof);b(x+.96,front+.45,.52,.65,.05,.12,'#b3c9b4')}
      }
      b(x,front+.015,w+.07,.11,2.35,.13,trim);
      for(const side of [-1,1])windowFrame(x+side*1.1,front+.015,2.72,.87,.82,base);
      // Roof silhouette and eaves; keep each house slightly different.
      b(x,z,w+.25,depth+.27,tall-.03,.15,trim);
      roofs.push({x,z,w:w+.42,d:depth+.42,y:tall+.12,h:kind==='home'?.88:.63,color:roof});
      b(x+w*.29,z-.62,.39,.39,tall+.4,.64,'#ac7869');b(x+w*.29,z-.62,.51,.5,tall+1.01,.12,base);
      sign(label,x,front+.15,2.17,w*.79,.39,kind==='casino'?'green':'cream');
      for(const side of [-1,1])flowerPot(x+side*(w/2-.48),front+.6,wall);
    }
    townHouse({x:-7.8,z:-8,wall:'#e4c39d',roof:'#9f6759',label:'LITTLE CAFE',kind:'shop'});
    townHouse({x:-2.6,z:-8,wall:'#a7bcc0',roof:'#526e75',label:'WORKSHOP',kind:'shop'});
    townHouse({x:2.6,z:-8,wall:'#e7d4b8',roof:'#a87856',label:'MOCHI HOME',kind:'home'});
    townHouse({x:7.8,z:-8,wall:'#a4b8a0',roof:'#536e64',label:'MOON CASINO',kind:'casino'});
    if(built.includes('Bibliotek'))townHouse({x:-13,z:-8,wall:'#c0b9cb',roof:'#776786',label:'LIBRARY',kind:'shop',w:4.1});
    if(built.includes('Stuga'))townHouse({x:-13,z:4.5,wall:'#e4c6a9',roof:'#92715a',label:'COTTAGE',kind:'home',w:3.6,depth:3});
    if(built.includes('Trädgård')){
      b(13,4.2,4.7,4.3,0,.11,'#bfa184');b(13,4.2,4.15,3.8,.12,.08,'#8e7258');
      for(let j=0;j<3;j++)for(let i=0;i<4;i++){const x=11.6+i*.92,z=2.95+j*1.2;b(x,z,.63,.65,.2,.13,'#648653');b(x,z,.28,.25,.33,.2,['#dcab68','#d79aa2','#ede1bd'][(i+j)%3])}
      sign('GARDEN',13,6.45,.95,2.1,.36)
    }
    for(const x of [-10.2,-4.9,1.7,5.1,10.4])lantern(x,-1.6);
    for(const x of [3.1,6.0])bench(x,5.25);
    for(const x of [2.4,6.6])flowerPot(x,5.76);
    // Miso's little porch: a cushion and feeding bowl outside the home.
    b(3.83,-5.65,.82,.59,.08,.14,'#889e9a');b(3.83,-5.65,.64,.43,.22,.07,'#d7c6a9');
    b(3.16,-5.65,.34,.34,.08,.1,'#a96e57');b(3.16,-5.65,.23,.23,.18,.035,'#cda36c');
    // Maker's garden: visible, walkable prototypes with their actual saved names.
    b(13,12.8,8.1,10.7,-.02,.08,'#c6ad90');
    b(13,12.8,7.85,10.45,.06,.015,'#d7c6a9');
    b(13,17.4,6.6,.38,.075,.09,'#b49a7e');
    sign('MAKER GARDEN',13,8.0,2.25,4.1,.42,'green');
    for(const x of [10.7,15.3])b(x,7.88,.16,.16,.08,2.45,'#80634d');
    for(let i=0;i<Math.min(12,inventions.length);i++){
      const f=inventions[i],x=10.3+i%4*1.8,z=9.5+Math.floor(i/4)*2.65,kind=String(f.name).toLowerCase();
      const colors=['#7b9f95','#b47e62','#8b8da9','#c9aa72'],col=colors[i%4],metal='#687b79',wood='#81614b',gold='#d9b670';
      b(x,z,1.35,1.2,.08,.42,'#a48b72');b(x,z,1.48,1.32,.5,.1,'#eee0c2');colliders.push({x,z,w:1.48,depth:1.32});
      const part=(ox,oz,w,d,y,h,color)=>b(x+ox,z+oz,w,d,.60+y,h,color);
      if(/water|vatten|fountain|rainwater|regn/.test(kind)){
        part(0,0,.68,.6,0,.46,col);part(.48,0,.45,.17,.23,.16,metal);part(.7,0,.12,.17,.12,.29,metal);part(-.43,0,.08,.24,.1,.48,metal);part(-.29,0,.34,.15,.46,.09,metal);part(0,0,.48,.44,.46,.08,'#a3ced0')
      }else if(/lamp|solar|lantern|ljus|solcell/.test(kind)){
        part(0,0,.55,.55,0,.12,wood);part(0,0,.11,.11,.12,.83,metal);part(0,0,.48,.4,.92,.35,'#f7d894');part(0,0,.68,.59,1.27,.09,metal);for(let k=-1;k<=1;k++)part(k*.17,0,.14,.42,1.36,.06,'#526f8d')
      }else if(/weather|väder|frost|telescope|clock|klock|vind|wind/.test(kind)){
        part(0,0,.6,.47,0,.15,wood);part(0,0,.12,.12,.15,.83,metal);part(0,0,.65,.14,.84,.13,metal);part(-.33,0,.22,.21,.76,.25,col);part(.33,0,.22,.21,.76,.25,gold);part(0,0,.24,.22,1.02,.29,col);part(.06,.13,.35,.08,.40,.34,'#eee1bc')
      }else if(/bird|fågel|seed|frö|feeder|shelf|hyll|book|brush|pensel/.test(kind)){
        for(const q of [-1,1])part(q*.38,0,.11,.52,0,.94,wood);
        for(let j=0;j<3;j++){part(0,0,.85,.58,j*.37,.10,col);for(let k=-1;k<=1;k++)part(k*.21,0,.16,.23,j*.37+.1,.18,['#a6bd83','#dbb675','#9e8593'][(j+k+4)%3])}
        part(0,0,.96,.66,1.04,.1,wood)
      }else if(/cat|miso|tower|katt|garden|flower|plant|blom/.test(kind)){
        part(0,0,.76,.68,0,.14,wood);part(-.25,0,.16,.16,.14,.67,metal);part(.26,.08,.16,.16,.14,.94,metal);part(-.25,0,.49,.5,.78,.12,gold);part(.26,.08,.49,.5,1.06,.12,col);part(.26,.08,.32,.33,1.18,.18,'#8cad79')
      }else{
        // Arbitrary inventions get their own stable miniature prototype, not executable generated code.
        let hash=0;for(const ch of kind)hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;
        part(0,0,.73,.60,0,.28,col);part(0,0,.51,.44,.28,.26,wood);
        for(let k=0;k<3;k++){const ox=(k-1)*.23,h=.18+((hash>>>(k*3))&7)*.07;part(ox,0,.15,.17,.54,h,[metal,gold,col][k]);part(ox,.23,.14,.1,.11,.10,[gold,'#a4bea3',metal][k])}
        part(0,-.24,.48,.13,.54,.42,'#83a9b0')
      }
      sign(f.name,x,z+.69,.85,1.52,.24,'cream')
    }
    for(const p of [[-11.9,-12.1],[-5.3,-13.6],[2.5,-13.9],[10.7,-12.7],[-13.3,-1],[-10,3.8],[-14,9],[15.2,-2.7],[-15,15],[4.4,2.5]])trees.push(p);

    // Personal objects and flowers are saved simulation results, not random graphics.
    const plants=Array.isArray(environment.plants)?environment.plants.slice(0,8):[];
    b(-7.4,5.25,2.7,1.9,0,.1,'#b99b80');b(-7.4,5.25,2.42,1.62,.1,.10,'#8e7358');
    for(let i=0;i<plants.length;i++){
      const p=plants[i],x=-8.28+(i%4)*.59,z=4.83+Math.floor(i/4)*.81,stage=Math.max(1,Math.min(3,Number(p.stage)||1));
      const color=/^#[0-9a-f]{6}$/i.test(p.color)?p.color:'#dda1b6';
      b(x,z,.08,.08,.20,.14*stage,'#5d8654');b(x-.10,z,.25,.13,.24+.06*stage,.08,'#7fa168');
      if(stage>=2)b(x+.1,z,.23,.13,.28+.06*stage,.08,'#81a56c');
      if(stage===3){b(x,z,.26,.26,.59,.13,color);b(x,z,.10,.10,.72,.045,'#f4db83')}
    }
    sign('MOCHI FLOWERS',-7.4,6.32,.68,2.2,.30);
    for(const d of (environment.decor||[]).slice(0,4)){
      const color=/^#[0-9a-f]{6}$/i.test(d.color)?d.color:'#a2ac94';
      if(d.kind==='cushion'){b(1.48,-5.65,.83,.62,.06,.12,'#8b6c55');b(1.48,-5.65,.75,.55,.18,.13,color)}
      if(d.kind==='planter')flowerPot(4.62,-5.38,color);
      if(d.kind==='lantern'){b(.75,-5.65,.34,.34,.04,.62,'#796650');b(.75,-5.65,.26,.27,.68,.32,'#f5d894');b(.75,-5.65,.36,.36,.98,.08,color)}
      if(d.kind==='books'){b(3.9,-5.1,.60,.36,.08,.10,color);b(3.94,-5.12,.54,.32,.18,.10,'#c2a983');b(3.86,-5.07,.42,.29,.28,.09,'#879c93')}
    }
    // Neighborhood extension. Homes appear only after the resident has moved in.
    const village=environment.village||{},residentIds=new Set((village.residents||[]).map(n=>n.id));
    if(residentIds.size){
      b(0,-3.3,40,3.3,-.03,.045,'#b49777');
      for(const x of [-18,-17,-16,16,17,18])b(x,-3.3,.96,2.95,.033,.014,'#c8af90');
      b(18,-5.27,5,1.05,0,.065,'#e1c9a7');b(-18,-5.27,5,1.05,0,.065,'#e1c9a7');
      b(4.5,7.8,6.5,3.4,.001,.085,'#c5b094');b(4.5,7.8,6.2,3.15,.087,.025,'#d7c5a5');
      sign('VILLAGE COMMONS',4.5,9.3,.91,3.4,.34,'green');
      b(2.95,9.28,.10,.10,.08,.91,'#795b43');b(6.05,9.28,.10,.10,.08,.91,'#795b43');
      for(const x of [1.6,7.4])flowerPot(x,9.1);
      lantern(1.7,6.65);lantern(7.4,6.65)
    }
    if(residentIds.has('otis')){
      townHouse({x:13,z:-8,w:4.1,wall:'#dfbea0',roof:'#a47750',label:"OTIS BAKERY",kind:'shop'});
      b(12.05,-5.59,.70,.47,.09,.55,'#8e684d');b(12.05,-5.59,.78,.53,.64,.08,'#ebc898');
      for(let i=0;i<3;i++)b(11.84+i*.21,-5.56,.16,.29,.72,.16,'#ce965c')
    }
    if(residentIds.has('anya')){
      townHouse({x:17.65,z:-8,w:3.85,wall:'#c8d6b3',roof:'#7b9574',label:"ANYA FLOWERS",kind:'home'});
      for(const x of [16.4,18.75])flowerPot(x,-5.18,'#c69a88')
    }
    if(residentIds.has('pip')){
      townHouse({x:-17.5,z:-8,w:3.85,wall:'#b7c8d6',roof:'#6f8998',label:"PIP HOME",kind:'home'});
      b(-16.4,-5.5,.4,.34,.15,.65,'#836c50');b(-16.4,-5.5,.5,.4,.8,.1,'#c4b397');
      b(-16.4,-5.5,.18,.2,.9,.16,'#7896aa')
    }
    // Completed community objects materialize once. No object exists from prose alone.
    if(village.completed?.includes('otis')){
      const x=2.7,z=8.05;for(const dx of [-.42,.42])for(const dz of [-.27,.27])b(x+dx,z+dz,.10,.10,.12,.58,'#86654e');
      b(x,z,1.14,.85,.67,.12,'#b08b65');b(x-.17,z,.26,.23,.79,.16,'#cdb68e');b(x+.23,z,.18,.18,.79,.12,'#e3cfb2');
      b(x-.75,z,.34,.41,.13,.34,'#97775b');b(x+.75,z,.34,.41,.13,.34,'#97775b');sign('TEA TABLE',x,8.63,.43,1.12,.23)
    }
    if(village.completed?.includes('anya')){
      bench(4.65,8.5);flowerPot(3.75,8.5,'#cda98f');flowerPot(5.55,8.5,'#cda98f');sign('FLOWER BENCH',4.65,8.93,.89,1.50,.24)
    }
    if(village.completed?.includes('pip')){
      const x=6.57,z=8.25;for(const q of [-.43,.43])b(x+q,z,.14,.15,.12,1.4,'#886748');
      b(x,z,1.23,.14,.75,.80,'#8c8d68');b(x,z+.075,1.07,.04,.84,.63,'#e6d3ad');
      for(let i=0;i<3;i++){b(x-.34+i*.31,z+.103,.25,.025,.97+(i%2)*.14,.25,['#b7d0bc','#d4b8aa','#9dbbc9'][i])}
      sign('EXPLORE!',x,z+.14,1.68,1.32,.26,'green')
    }
    // The porch keeps a miniature display of actual received gifts.
    if(village.gifts?.length){
      b(4.72,-5.63,.88,.36,.15,.59,'#a18162');b(4.72,-5.63,.98,.44,.74,.1,'#d8c5a4');
      const gifts=village.gifts.slice(0,3);for(let i=0;i<gifts.length;i++){
        const id=gifts[i],x=4.43+i*.28;if(id==='otis')b(x,-5.63,.21,.23,.84,.13,'#c48f52');
        if(id==='anya'){b(x,-5.62,.16,.06,.84,.23,'#d0bc83');b(x,-5.58,.13,.025,.91,.08,'#7c9d69')}
        if(id==='pip')b(x,-5.63,.18,.17,.84,.10,'#8cabae')
      }
    }
    // Original open-air music pavilion, with a small keyboard and stool.
    b(-13.1,12.7,3.8,3.2,0,.15,'#baa18b');b(-13.1,12.7,3.6,3,.15,.095,'#d7c6ae');
    for(const dx of [-1.65,1.65])for(const dz of [-1.27,1.27])b(-13.1+dx,12.7+dz,.15,.15,.23,2.25,'#776f82');
    roofs.push({x:-13.1,z:12.7,w:4.05,d:3.47,y:2.48,h:.58,color:'#798297'});
    b(-13.1,12.1,1.65,.53,.26,.72,'#78594a');b(-13.1,12.1,1.72,.59,.98,.12,'#b7a089');
    for(let i=0;i<10;i++)b(-13.82+i*.16,12.29,.145,.29,1.10,.055,'#f4e3c9');
    for(let i=0;i<7;i++)b(-13.72+i*.21,12.19,.075,.16,1.155,.05,'#49444b');
    b(-13.1,12.98,.65,.38,.24,.43,'#a27e61');b(-13.1,12.98,.76,.45,.67,.10,'#c69c90');
    sign('MOCHI MUSIC',-13.1,14.01,2.28,2.52,.35,'cream');flowerPot(-14.65,14.1,'#c7a19e');
    // Real shop stock becomes little visible goods on the counter; no shop until opened.
    if(environment.market?.open){
      b(-3.2,8.35,3.0,2.5,0,.11,'#c3ac91');b(-3.2,8.35,2.8,2.2,.11,.08,'#e1ceb2');
      for(const dx of [-1.24,1.24])for(const dz of [-.95,.95])b(-3.2+dx,8.35+dz,.14,.14,.18,2.08,'#815e49');
      b(-3.2,8.35,3.0,2.45,2.16,.14,'#819e90');for(let i=0;i<6;i++)b(-4.45+i*.5,9.43,.48,.42,2.08,.12,i%2?'#f3d9ac':'#8ca799');
      sign('MOCHI SHOP',-3.2,9.68,1.93,2.44,.36,'green');
      b(-3.2,8.95,2.6,.6,.18,.77,'#aa7958');b(-3.2,8.95,2.7,.67,.95,.1,'#ddbf9c');
      for(let i=0;i<Math.min(6,environment.market.stock.length);i++){const kind=environment.market.stock[i],x=-4.23+i*.41;
        if(kind==='print'){b(x,8.95,.30,.11,1.05,.34,'#805b48');b(x,9.014,.23,.02,1.11,.22,'#92a7a5')}
        else if(kind==='record'){b(x,8.95,.29,.12,1.05,.29,'#49494f');b(x,9.017,.1,.02,1.14,.1,'#d6bd8b')}
        else {b(x,8.95,.23,.23,1.05,.25,'#dcb37c');b(x,8.95,.15,.15,1.30,.09,'#b78658')}
      }
    }
    if(environment.season==='winter'){
      for(const r of roofs){b(r.x,r.z,r.w*.94,r.d*.95,r.y-.015,.06,'#d7e5df')}
    }
    return {boxes,roofs,signs,trees,colliders,wheels};
  }
  window.mochiDuckAnatomy=()=>{
    const parts=[],add=(x,y,z,rx,ry,rz,color,detail='body')=>parts.push({x,y,z,rx,ry,rz,color,detail});
    // A small buff domestic duck: long body, soft breast, neck, layered feathers and a flattened bill.
    add(0,.39,-.06,.34,.29,.51,'#e5d2af');add(0,.51,.22,.295,.30,.275,'#f1e4c9');
    add(0,.46,-.43,.235,.13,.30,'#ceb798','tail');add(0,.54,-.48,.14,.085,.23,'#f3e7d2','tail');
    add(0,.69,.22,.17,.285,.18,'#f2e7d0');add(0,.87,.29,.205,.211,.22,'#f7e9ca','head');add(0,.80,.36,.15,.14,.16,'#eee0c2','head');
    add(0,.822,.51,.113,.057,.207,'#d68d48','bill');add(0,.784,.53,.105,.032,.18,'#b9753e','bill');
    add(0,.832,.65,.106,.041,.08,'#dda35e','bill');
    for(const q of [-1,1]){
      add(q*.175,.915,.36,.035,.041,.03,'#292b2a','eye');
      add(q*.195,.929,.372,.012,.013,.011,'#f8f3df','eye');
      add(q*.047,.865,.565,.014,.008,.018,'#805b43','bill');
      add(q*.285,.405,-.075,.095,.135,.36,'#c7af8c','wing');
      add(q*.305,.465,-.11,.084,.093,.30,'#e1cba5','wing');
      for(let j=0;j<3;j++)add(q*(.306-j*.012),.435-j*.040,-.20-j*.065,.075,.047,.175-j*.013,['#ead8ba','#d1bc98','#c5ad89'][j],'wing');
      add(q*.23,.525,.02,.104,.075,.18,'#edddc0','wing');
    }
    const foot=[[-.055,0,-.045],[.055,0,-.045],[.137,0,.19],[.04,0,.255],[0,0,.205],[-.045,0,.255],[-.137,0,.19]];
    return {parts,foot}
  };
  // Shared original low-poly anatomy. Local axes: +z forward, y up.
  window.mochiNeighborAnatomy=(species)=>{
    const parts=[],add=(x,y,z,rx,ry,rz,color)=>parts.push({x,y,z,rx,ry,rz,color});
    const eye='#303735',cream='#f2e5d1';
    if(species==='rabbit'){
      add(0,.37,-.13,.27,.36,.32,'#dfd0bc');add(0,.48,.12,.23,.25,.23,cream);add(0,.75,.17,.255,.24,.25,'#eee1ce');
      add(0,.66,.37,.15,.105,.08,cream);add(0,.75,.414,.038,.029,.026,'#ba8d8a');add(0,.30,-.42,.11,.11,.11,cream);
      for(const q of [-1,1]){add(q*.12,1.08,.12,.085,.31,.09,'#e5d7c5');add(q*.12,1.10,.19,.05,.22,.025,'#d4aaa8');add(q*.145,.80,.36,.030,.037,.026,eye);add(q*.16,.10,.13,.12,.09,.19,'#cfbda8')}
      add(0,.50,.31,.22,.045,.045,'#84a285');
    }else if(species==='hedgehog'){
      add(0,.38,-.13,.36,.35,.42,'#906d51');add(0,.40,.25,.26,.26,.30,'#d5b79b');add(0,.38,.48,.15,.13,.24,'#dfc4a9');add(0,.42,.68,.069,.055,.064,eye);
      for(const q of [-1,1]){add(q*.175,.53,.44,.039,.037,.036,eye);add(q*.19,.65,.26,.075,.09,.045,'#b78f71');add(q*.19,.09,.20,.10,.08,.12,'#a48064');add(q*.18,.09,-.28,.10,.08,.12,'#a48064')}
      for(let i=0;i<5;i++){const a=i*1.2566;add(Math.sin(a)*.23,.66+((i%2)*.045),-.15+Math.cos(a)*.24,.11,.16,.13,i%2?'#73573e':'#ac8967')}
      add(0,.41,.51,.19,.13,.055,'#b77f70');
    }else{
      add(0,.36,-.10,.24,.26,.32,'#789db7');add(0,.41,.10,.20,.23,.25,'#b6d2d7');add(0,.65,.20,.205,.21,.21,'#789db7');
      add(0,.63,.40,.084,.055,.14,'#dcac66');add(0,.36,-.42,.15,.085,.22,'#617f9d');
      for(const q of [-1,1]){add(q*.17,.70,.35,.032,.037,.024,eye);add(q*.22,.38,-.08,.075,.12,.25,'#597b9b');add(q*.12,.07,.07,.07,.05,.14,'#cf9b63')}
      add(0,.52,.33,.15,.04,.035,'#c48d71')
    }
    return parts
  };
  window.mochiTownLayout=layout;
  window.mochiTownSign=(s)=>{
    const c=document.createElement('canvas');c.width=320;c.height=64;const g=c.getContext('2d');
    g.fillStyle=s.tone==='green'?'#34584b':'#efe1c5';g.fillRect(0,0,c.width,c.height);g.strokeStyle=s.tone==='green'?'#aabf95':'#b89b78';g.lineWidth=4;g.strokeRect(4,4,c.width-8,c.height-8);
    g.font='bold 30px Georgia, serif';g.fillStyle=s.tone==='green'?'#f7e9c7':'#4a4941';g.textAlign='center';g.fillText(s.text,c.width/2,42,c.width-20);return c;
  };
  window.mochiRouletteCanvas=(result=null)=>{
    const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d'),seq=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26],red=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
    g.fillStyle='#416c57';g.fillRect(0,0,160,160);
    for(let i=0;i<seq.length;i++){let a=i*2*Math.PI/37,b=(i+1)*2*Math.PI/37;g.beginPath();g.moveTo(80,80);g.arc(80,80,74,a,b);g.closePath();g.fillStyle=seq[i]===0?'#4b916d':red.has(seq[i])?'#ab5757':'#353b40';g.fill();g.strokeStyle='#e2d3ab';g.lineWidth=.85;g.stroke()}
    g.beginPath();g.arc(80,80,37,0,Math.PI*2);g.fillStyle='#9e7756';g.fill();g.strokeStyle='#ead4a6';g.lineWidth=3;g.stroke();g.beginPath();g.arc(80,80,12,0,Math.PI*2);g.fillStyle='#e4cc97';g.fill();const landed=seq.indexOf(result?.number);if(landed>=0){const a=(landed+.5)*Math.PI*2/37;g.beginPath();g.arc(80+Math.cos(a)*61,80+Math.sin(a)*61,4,0,Math.PI*2);g.fillStyle='#fff7e2';g.fill();g.strokeStyle='#6b6259';g.lineWidth=1;g.stroke()}return c;
  };
})();
