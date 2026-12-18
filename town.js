/* Original Mochi town kit: same building footprints and palette in both renderers.
   Coordinates are world units; box y is the bottom elevation. */
(function(){
  function layout(built=[]){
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
    for(const p of [[-11.9,-12.1],[-5.3,-13.6],[2.5,-13.9],[10.7,-12.7],[-13.3,-1],[-10,3.8],[-14,9],[12.4,9],[15.2,-2.7],[15,11],[-15,15],[11.3,17.1],[4.4,2.5]])trees.push(p);
    return {boxes,roofs,signs,trees,colliders,wheels};
  }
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
