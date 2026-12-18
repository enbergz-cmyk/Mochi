/* Independent, persistent sleep cycles. Circadian preference is a soft bias, never a schedule.
   Dream recollections are explicitly fictional, and do not enter the real-world event ledger. */
(function(root){
  'use strict';
  const profiles={
    mochi:{phase:2,rate:4.7,recovery:15,need:7,style:'curious'},
    pet:{phase:4,rate:8.5,recovery:22,need:3,style:'cat'},
    otis:{phase:0,rate:5.1,recovery:15,need:7,style:'baker'},
    anya:{phase:23,rate:4.8,recovery:15,need:7,style:'garden'},
    pip:{phase:4,rate:5.0,recovery:16,need:7,style:'wanderer'}
  };
  const clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n)),safe=(n,d=0)=>Number.isFinite(n)?n:d,slot=s=>s.day*24+s.hour;
  function actor(s,id){return id==='mochi'?s:id==='pet'?s.pet:s.village?.residents?.[id]}
  function data(s,id='mochi'){
    if(!s.rhythms||typeof s.rhythms!=='object'||Array.isArray(s.rhythms))s.rhythms={version:1,actors:{}};
    if(!s.rhythms.actors||typeof s.rhythms.actors!=='object')s.rhythms.actors={};
    const a=actor(s,id),p=profiles[id]||profiles.mochi;
    let r=s.rhythms.actors[id];
    if(!r||!Array.isArray(r.dreams)||!Array.isArray(r.history)||!Number.isFinite(r.pressure)||!Number.isFinite(r.qualitySum)){
      const asleep=/^Sover|^Tupplurar/.test(a?.activity||'');
      r=s.rhythms.actors[id]={sleeping:asleep,pressure:clamp((100-safe(a?.energy,88))*.8+12),awake:asleep?0:4,asleep:asleep?1:0,quality:.85,qualitySum:asleep?.85:0,debt:0,energy:safe(a?.energy,88),phase:p.phase,last:null,started:asleep?slot(s)-1:null,lastWake:null,lastSleep:null,pending:null,dreams:[],history:[],dreamCount:0,episodes:0,groggy:0,creativeDream:null}
    }
    return r
  }
  function isSleeping(s,id='mochi'){return !!data(s,id).sleeping}
  function name(s,id){return id==='mochi'?s.name||'Mochi':id==='pet'?s.pet?.name||'Miso':root.MochiVillage?.profiles[id]?.name||id}
  function latest(s,id='mochi'){return data(s,id).dreams.at(-1)||null}
  const dreamPieces={
    mochi:[['A tiny world afloat','My pond rose into the sky and the little houses floated among the clouds.'],['The moonlit gallery','The stars became little paintings that I could hang on an invisible wall.'],['A tune made of rain','Every raindrop played a different note, and the pond hummed along.'],['An impossible garden','Flowers grew from the pages of a book and unfolded like wings.'],['A lantern with wings','A glowing lantern flew beside me down a never-ending path.']],
    pet:[['Chasing a sunbeam','I chased a golden patch of light that turned into a butterfly.'],['The warm cloud','I curled up on a cushion that floated above the rooftops.'],['A ribbon of fish','Silver fish swam through the air just out of reach.']],
    otis:[['The little moon bakery','The moon was a loaf of bread and its crumbs became stars.'],['A picnic in the clouds','I set a table on a cloud, with steaming cups and tiny cakes.'],['The endless oven','Warm little rolls floated out of an oven and turned into balloons.']],
    anya:[['The singing flowers','A meadow of flowers sang each time the wind touched them.'],['A pocket of spring','I opened a seed packet and a whole little forest unfolded.'],['The upside-down garden','Roots grew into the sky and stars bloomed on the ground.']],
    pip:[['The sky railway','A little train ran along the clouds toward an unfamiliar island.'],['A map of stars','The stars rearranged themselves into paths I could fly along.'],['The feather compass','A compass made of feathers pointed toward a floating mountain.']]
  };
  function makeDream(s,id,r,random){
    const choices=(dreamPieces[id]||dreamPieces.mochi).filter(d=>d[0]!==latest(s,id)?.title);
    const d=choices[Math.floor(random()*choices.length)]||dreamPieces.mochi[0];
    const travel=id==='mochi'?s.travel?.trips?.at(-1):null;
    const outing=id==='mochi'?s.districts?.events?.at(-1):null;
    const painting=id==='mochi'?s.paintings?.at(-1):null;
    const memory=id==='mochi'?(travel&&slot(s)-travel.returned<72?travel.name:outing&&s.day-outing.day<3?root.MochiDistricts?.places[outing.id]?.name:painting&&s.day-painting.day<3?painting.title:null):id==='pet'?s.name||'Mochi':s.village?.residents?.[id]?.visits?s.name||'Mochi':null;
    const tone=r.quality<.53?'restless':random()<.25?'strange':'peaceful';
    let title=d[0],text=d[1];
    if(memory&&random()<.72)text+=' Somehow, the dream reminded me of '+String(memory).slice(0,85)+'.';
    const details=['Everything was lit by soft blue light.','The air smelled like the first rain of spring.','I heard a funny little bell in the distance.','The ground sparkled like tiny pieces of glass.','The world changed colour each time I blinked.','A warm breeze carried a melody I almost recognised.'];text+=' '+details[Math.floor(random()*details.length)];
    if(tone==='restless')text+=' It kept slipping away whenever I tried to look closer.';
    return {title,text,tone,day:s.day,hour:s.hour,memory:memory||null}
  }
  function step(s,id='mochi',opts={}){
    const p=profiles[id]||profiles.mochi,a=actor(s,id),r=data(s,id),now=slot(s),random=opts.random||Math.random;
    if(r.last===now)return {sleeping:r.sleeping,energy:r.energy,changed:false};
    r.last=now;r.groggy=Math.max(0,r.groggy-1);
    let energy=clamp(safe(a?.energy,r.energy)),changed=false,dream=null;
    const hunger=safe(a?.food??a?.fullness,80),thirst=safe(a?.water,80);
    const darkness=(1+Math.cos((s.hour-r.phase)*Math.PI/12))/2;
    const poor=hunger<35||thirst<32;
    if(r.sleeping){
      // A poor night's sleep or a short nap need not restore all energy.
      const interrupt=random()<(poor?.30:r.quality<.58?.10:.025);
      const q=interrupt?.20:clamp(r.quality+(random()-.5)*.18,.25,1);
      r.asleep++;r.qualitySum+=q;
      energy=clamp(energy+p.recovery*q-(r.debt*.022));
      r.pressure=clamp(r.pressure-(id==='pet'?25:11)*q);
      r.debt=clamp(r.debt-4*q);
      if(!r.pending&&r.asleep>=(id==='pet'?1:2)&&random()<.62)r.pending=makeDream(s,id,r,random);
      const rested=clamp((100-r.pressure)*.007+(energy-70)*.009+(1-darkness)*.18+(id==='pet'?.10:0),.02,.92);
      const chance=r.asleep<(id==='pet'?1:2)?0:clamp(rested*clamp(r.asleep/p.need,.18,1)-(r.debt*.003)+(interrupt?.27:0),0,.95);
      // Sleep can happen and end at any hour. No target wake time or hard duration.
      if((r.asleep>=2&&poor&&random()<.55)||(r.pressure<40&&energy>50&&random()<chance)||(r.asleep>=3&&interrupt&&random()<.55)){
        const avg=r.qualitySum/Math.max(1,r.asleep);
        r.lastSleep={start:r.started,end:now,hours:r.asleep,quality:Math.round(avg*100),energy:Math.round(energy)};
        r.history.push(r.lastSleep);r.history=r.history.slice(-28);r.episodes++;
        if(avg<.62||r.asleep<p.need*.55&&r.pressure>25){r.debt=clamp(r.debt+7);energy=clamp(energy-8);r.groggy=2}
        if(!r.pending&&r.asleep>=(id==='pet'?1:2))r.pending=makeDream(s,id,r,random);
        if(r.pending){dream={...r.pending,wokeDay:s.day,wokeHour:s.hour,id:id+'-dream-'+(++r.dreamCount)};r.dreams.push(dream);r.dreams=r.dreams.slice(-100);r.creativeDream=dream.id}
        r.pending=null;r.sleeping=false;r.lastWake=now;r.awake=0;r.asleep=0;r.started=null;changed=true;
      }
    }else{
      r.awake++;r.pressure=clamp(r.pressure+p.rate+(energy<40?2:0)+(r.awake>p.need*2?1.4:0));
      energy=clamp(energy-(id==='mochi'?1.5:id==='pet'?3.5:4)-(r.debt*.035)-darkness*clamp((r.awake-5)/8,0,1.5)*1.3);
      if(r.pressure>75)r.debt=clamp(r.debt+1.6+(1-darkness)*.6);
      // Sleep pressure and fatigue can outweigh sunlight or an exciting evening.
      const chance=clamp((r.pressure-68)/65+(50-energy)/105+darkness*.27-.08+(id==='pet'?.07:0),0,.96);
      if(r.pressure>=99||energy<=13||(!poor&&r.awake>1&&random()<chance)){
        r.sleeping=true;r.asleep=1;r.awake=0;r.started=now;r.quality=clamp(.55+random()*.45-(poor?.23:0)-(opts.travel?.12:0),.32,1);
        r.qualitySum=r.quality;r.pending=null;
        energy=clamp(energy+p.recovery*r.quality);
        r.pressure=clamp(r.pressure-(id==='pet'?25:11)*r.quality);changed=true
      }
    }
    r.energy=Math.round(energy*10)/10;if(a)a.energy=Math.round(energy);
    return {sleeping:r.sleeping,energy:r.energy,changed,dream,lastSleep:r.lastSleep}
  }
  function status(s,id='mochi'){
    const a=actor(s,id),r=data(s,id);return r.sleeping?'sover sedan '+r.asleep+' h':r.groggy?'nyvaken och lite groggy':safe(a?.energy,r.energy)<35||r.debt>45?'väldigt trött':safe(a?.energy,r.energy)<60||r.pressure>65?'börjar bli trött':'vaken';
  }
  function context(s,message='',compact=false){
    if(compact&&!/dream|sleep|tired|wake|rest|dröm|sov|trött|vakn/i.test(message))return '';
    const match=['pet','otis','anya','pip'].find(id=>name(s,id)&&message.toLowerCase().includes(name(s,id).toLowerCase()));
    const id=match&&actor(s,match)?match:'mochi',r=data(s,id),d=latest(s,id);
    return 'Sleep: '+name(s,id)+' is '+(r.sleeping?'asleep':'awake')+'. '+(r.lastSleep?'Last sleep '+r.lastSleep.hours+'h, quality '+r.lastSleep.quality+'%. ':'')+(d?'REMEMBERED SLEEP DREAM, NOT REAL: '+d.title+'. '+d.text+' ':'No remembered sleep dream yet. ');
  }
  function reply(s,message){
    if(!/\b(dreamed|dreamt|dreams?|sleep|slept|sleeping|tired|wake|woke|nightmare|drömm\w*|dröm\w*|sov\w*|trött\w*|vakn\w*)\b/i.test(message)||/dream (?:house|world|project|goal)|drömhus/i.test(message))return '';
    const id=['pet','otis','anya','pip'].find(id=>actor(s,id)&&name(s,id)&&message.toLowerCase().includes(name(s,id).toLowerCase()))||'mochi',r=data(s,id),d=latest(s,id);
    const subject=id==='mochi'?'I':name(s,id),poss=id==='mochi'?'my':'their';
    if(/dream|dröm|nightmare/i.test(message))return d?(id==='mochi'?'My last remembered dream was “'+d.title+'”. '+d.text+' It was only a dream.':name(s,id)+' has a dream recorded in the village dream journal, “'+d.title+'”. It was a dream, not a real event.'):(id==='mochi'?'I haven’t remembered a sleep dream yet.':name(s,id)+' has no remembered sleep dream yet.');
    return subject+(id==='mochi'?' am ':' is ')+(r.sleeping?'asleep right now.':'awake right now. ')+(r.lastSleep?(id==='mochi'?' My':' Their')+' last sleep lasted '+r.lastSleep.hours+' simulated hours and felt '+(r.lastSleep.quality>=75?'restful':r.lastSleep.quality>=55?'fairly restful':'rather unsettled')+'.':' There is no completed sleep recorded yet.');
  }
  root.MochiRhythm={data,isSleeping,step,status,latest,context,reply,name,profiles,actor};
})(typeof window==='undefined'?globalThis:window);
