const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach((s,i)=>new vm.Script(s,{filename:'inline-'+i}));
class Element{
 constructor(){this.textContent='';this.value='';this.children=[];this.style={};this.classList={toggle(){}};this.disabled=false;this.clientWidth=390;this.clientHeight=320;}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 before(){} after(){} addEventListener(){} setAttribute(){} scrollIntoView(){}
 getContext(){const calls=this.drawCalls||(this.drawCalls=[]);return new Proxy({}, {get(_,k){if(k==='createLinearGradient'||k==='createRadialGradient')return ()=>({addColorStop(){}});return (...args)=>calls.push([k,...args])},set(){return true}})}
 querySelector(){return null}
}
const els=new Map(),storage=new Map(),el=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)};
const document={hidden:false,getElementById:el,createElement:()=>new Element(),addEventListener(){}};
let mode='ok',timers=[],requests=[],payloads=[];
class Worker{
 constructor(){this.dead=false}
 postMessage(m){requests.push(m.task||m.type);payloads.push(m);if(mode==='recoverable'&&m.task==='voice'&&!m.compact){queueMicrotask(()=>this.onmessage?.({data:{id:m.id,error:'buffer allocation failed',recoverable:true}}));return}if(mode==='fatal'&&m.task==='voice'){queueMicrotask(()=>this.onmessage?.({data:{id:m.id,error:'GPU device lost',recoverable:false}}));return}if(mode==='hang'||mode==='hangDecision'&&['thought','decision'].includes(m.task))return; const result=m.type==='load'?true:m.task==='test'?'Hej!':(m.task==='decision'||m.task==='choice')?m.choices[0]:m.task==='voice'?'I love watching the ripples on the pond. It makes me feel peaceful.':m.task==='thought'?'ACTION: reflect\nTHOUGHT: I wonder what the stars look like from my pond.':'Brush holder';queueMicrotask(()=>!this.dead&&this.onmessage?.({data:{id:m.id,result}}));}
 terminate(){this.dead=true;}
}
let seed=140145;const math=Object.create(Math);math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const ctx=vm.createContext({document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},console,Worker,setTimeout:(fn,ms)=>{let item={fn,ms,active:true};timers.push(item);return item},clearTimeout:t=>t.active=false,setInterval:()=>{},requestAnimationFrame:()=>{},navigator:{},Math:math,Date});ctx.window=ctx;
const run=s=>vm.runInContext(s,ctx);
const awake=()=>run("for(const id of ['mochi','pet',...MochiVillage.ids]){const a=R.actor(s,id);if(!a)continue;const r=R.data(s,id);Object.assign(r,{sleeping:false,pressure:0,awake:0,debt:0,groggy:0,last:null,pending:null,asleep:0,energy:100});a.energy=100}T.state(s).active=null");
const flush=()=>new Promise(r=>setImmediate(r));
const fire=ms=>{const t=timers.find(t=>t.active&&t.ms===ms);assert.ok(t,'timer exists '+ms);t.active=false;t.fn()};
function send(msg){el('msg').value=msg;run('talk()')}
(async()=>{
 run(fs.readFileSync(__dirname+'/../rhythm.js','utf8'));run(fs.readFileSync(__dirname+'/../travel.js','utf8'));
 run(fs.readFileSync(__dirname+'/../village.js','utf8'));
 run(fs.readFileSync(__dirname+'/../music.js','utf8'));run(fs.readFileSync(__dirname+'/../market.js','utf8'));run(fs.readFileSync(__dirname+'/../districts.js','utf8'));
 run(fs.readFileSync(__dirname+'/../growth.js','utf8'));run(fs.readFileSync(__dirname+'/../experience.js','utf8'));
 const game=scripts.find(s=>s.includes("const key='ankvarld-v1'"));run(game);
 assert.equal(run('s.name'),'Mochi');
 send('Hej!');await flush();assert.equal(run('s.chat.at(-1)[0]'),'Mochi (reservsvar)');
 console.log('PASS local chat before load');
 await run('connectAI()');assert.equal(run('aiOn'),true);send('How do you feel today?');await flush();assert.match(run('s.chat.at(-1)[1]'),/It makes me feel peaceful/);assert.equal(run('s.chat.at(-1)[0]'),'Mochi');assert.equal(payloads.at(-1).task,'voice');assert.equal(payloads.at(-1).messages[0].role,'system');assert.equal(payloads.at(-1).messages.at(-1).content,'How do you feel today?');send('Tell me more about it.');await flush();assert.ok(payloads.at(-1).messages.some(m=>m.role==='assistant'&&m.content.includes('ripples')));assert.ok(run('s.dialogue.length')>=2);run("s.memory.push('My favorite color is green.')");send('Remember my favorite color?');await flush();assert.match(payloads.at(-1).messages[0].content,/favorite color is green/);assert.match(payloads.at(-1).messages[0].content,/calm and curious/);assert.equal(run("cleanConversation('I like the pond.\\nFriend: Tell me more','hello')"),'I like the pond.');
 await run('aiDecision()');assert.ok(['art','work','garden','rest','explore','invent','pet','casino','reflect','read','music','stargaze','hang'].includes(run('s.lastThoughtAction')));assert.equal(run('s.reflectionSource'),'AI');
 console.log('PASS mock worker model start, chat and independent decision');
 mode='hangDecision';const pending=run('aiDecision()');send('Vad gör du?');assert.equal(run('chatQueue.length'),1);fire(60000);await pending;await flush();
 assert.equal(run('brainWorker'),null);assert.equal(run('busy'),false);assert.equal(run('brainPending.size'),0);assert.equal(run('s.reflectionSource'),'simulation');assert.equal(run('s.chat.at(-1)[0]'),'Mochi (reservsvar)');
 console.log('PASS timeout terminates worker, queued chat delivered, fallback thought');
 mode='hang';const loading=run('connectAI()');send('Godnatt');await flush();assert.match(run('s.chat.at(-1)[1]'),/Goodnight/);fire(480000);await loading;assert.equal(run('brainLoading'),false);assert.equal(run('busy'),false);
 console.log('PASS loading timeout and chat available during download');
 const stopping=run('connectAI()');run('stopAI()');await stopping;assert.equal(run('brainLoading'),false);assert.equal(run('brainWorker'),null);assert.equal(run('brainPending.size'),0);
 console.log('PASS stop during load');
 mode='ok';await run('connectAI()');assert.equal(run('aiOn'),true);assert.equal(run('brainPending.size'),0);
 console.log('PASS restart after failure');
 const data=JSON.parse(storage.get('ankvarld-v1'));assert.ok(data.diary&&data.personality&&data.inspiration);assert.ok(data.memory.includes('Hej!'));
 console.log('PASS save compatibility: '+requests.join(', '));
 // Old saves receive the studio for free, keep their history, and migrate artwork exactly once.
 run(`s.built=s.built.filter(n=>n!=='Konststudio');delete s.artWalkOpened;delete s.exhibition;delete s.featuredArt;delete s.artSerial;s.wishes.push('Jag vill bygga Konststudio.');s.paintings=[{style:121,place:'Dammen',seed:42,day:1,title:'Old pond'}];s.money=123;s.wood=19;migrate();`);
 assert.equal(run("s.built.includes('Konststudio')"),true);assert.equal(run('s.money'),123);assert.equal(run('s.wood'),19);assert.equal(run('s.paintings[0].title'),'Old pond');assert.equal(run('s.exhibition.length'),1);
 const id=run('s.paintings[0].id'),journalSize=run('s.journal.length');run('migrate();migrate()');assert.equal(run('s.paintings[0].id'),id);assert.equal(run('s.journal.length'),journalSize);
 awake();
 // Autonomous painting leaves a pending canvas, and the next free hour hangs it.
 run("s.hour=9;s.energy=s.food=s.water=100;delete s.aiAction;paintPicture()");
 const newID=run('s.pendingArt');assert.ok(newID);assert.equal(run('s.exhibition.includes(s.pendingArt)'),false);
 run('tick(1,true)');assert.equal(run('s.pendingArt'),null);assert.ok(run('s.exhibition.includes(s.lastHungArt)'));assert.match(run('s.activity'),/Hänger upp/);
 assert.equal(JSON.parse(storage.get('ankvarld-v1')).exhibition[0],newID);
 // A highlighted painting survives rotation and the 60-painting storage cap.
 run("hangPainting(s.paintings[0].id,true);for(let n=0;n<65;n++){const p=paintPicture();hangPainting(p.id)}render()");
 assert.equal(run('s.paintings.length'),60);assert.equal(run('s.exhibition.length'),8);assert.equal(run('s.exhibition[0]'),id);assert.ok(run('s.paintings.some(p=>p.id===s.featuredArt)'));
 assert.equal(run('new Set(s.paintings.map(p=>p.id)).size'),60);assert.equal(run('new Set(s.exhibition).size'),8);
 // The actual shared painter produces a canvas, stable for the same saved painting.
 run(scripts.find(s=>s.includes('window.mochiPaintCanvas=')));
 const a=run('mochiPaintCanvas(s.paintings[0])'),b=run('mochiPaintCanvas(s.paintings[0])');
 assert.equal(a.width,160);assert.equal(a.height,100);assert.deepEqual(a.drawCalls,b.drawCalls);assert.ok(a.drawCalls.length>100);
 assert.equal(run('mochiArtFrames().length'),8);
 assert.equal(run('mochiArtFrames()[0].p.id'),id);
 console.log('PASS art migration, autonomous hanging, featured painting persistence, capped rotation, deterministic exhibition canvas');
 // Legacy saves receive a companion once, without affecting money, art or projects.
 run("delete s.pet;delete s.casino;s.money=53;s.wood=8;migrate();");
 assert.equal(run("s.pet.name"),'Miso');assert.equal(run('s.money'),53);assert.equal(run('s.wood'),8);assert.equal(run('s.casino.enabled'),true);
 const before=run('s.journal.length');run('migrate();migrate()');assert.equal(run('s.journal.length'),before);assert.equal(run('s.paintings.length'),60);
 run("s.pet.name='Poppy';s.pet.fullness=21;petTick(10);render()");assert.equal(run('s.pet.fullness'),100);assert.equal(JSON.parse(storage.get('ankvarld-v1')).pet.name,'Poppy');
 assert.match(run("facts('cat')"),/Poppy/);assert.match(run("localReply('How is your cat?')"),/Poppy/);
 awake();
 // Five optional virtual rounds daily; winnings never restore the spending budget.
 run("s.hour=10;s.money=80;s.food=s.water=s.energy=100;s.pet.fullness=100;s.casino.lastDay=null;s.casino.spentToday=0;s.casino.spentDay=s.day;s.casino.enabled=true");
 assert.equal(run('casinoEligible()'),true);assert.ok(run("rankedActions().includes('casino')"));
 assert.equal(run("rouletteResult(()=>0).net"),-2);
 const red=run("(()=>{let a=[0,.04];return rouletteResult(()=>a.shift())})()");assert.equal(red.number,1);assert.equal(red.win,true);assert.equal(red.net,2);
 const prevMoney=run('s.money');assert.equal(run('playRoulette()'),true);const delta=run('s.money')-prevMoney;assert.ok([-2,2].includes(delta));assert.equal(run('casinoSpent()'),2);for(let n=0;n<4;n++){run('s.energy=100');assert.equal(run('playRoulette()'),true)}assert.equal(run('casinoSpent()'),10);assert.equal(run('playRoulette()'),false);run('migrate()');assert.equal(run('casinoSpent()'),10);assert.equal(run('playRoulette()'),false);
 run("s.day++;s.money=31");assert.equal(run('casinoEligible()'),false);assert.equal(run('playRoulette()'),false);
 run("s.money=32;casinoToggle(false)");assert.equal(run('casinoEligible()'),false);assert.equal(run('playRoulette()'),false);
 run("casinoToggle(true);s.hour=10;s.food=s.water=s.energy=100;s.pet.fullness=100;s.aiAction='casino';tick(1,true)");
 assert.equal(run('s.casino.lastDay'),run('s.day'));assert.equal(run('casinoSpent()'),2);assert.ok(run('s.money')>=30);assert.match(run('s.activity'),/roulette/);
 assert.equal(JSON.parse(storage.get('ankvarld-v1')).casino.lastDay,run('s.day'));
 run("s.day++;s.money=40;s.hour=10;s.food=s.water=s.energy=100;s.pet.fullness=100;casinoToggle(false);s.aiAction='casino';tick(1,true)");
 assert.equal(run('s.casino.lastDay')===run('s.day'),false);
 console.log('PASS cat migration, food/rest, memory, roulette probability and daily/spending/disable limits');
 run(fs.readFileSync(__dirname+'/../town.js','utf8'));
 const town=run("mochiTownLayout(['Verkstad','Konststudio','Bibliotek','Stuga','Trädgård'])");
 assert.equal(town.signs.filter(x=>x.text==='WORKSHOP').length,1);assert.ok(town.signs.some(x=>x.text==='MOON CASINO'));assert.equal(town.wheels.length,1);assert.ok(town.colliders.some(x=>x.open));
 assert.ok(town.boxes.every(x=>Number.isFinite(x.x)&&x.w>0&&x.d>0&&x.h>0));
 console.log('PASS shared original town layout and single workshop');
 // Free-form creative concept and visual representations, including arbitrary inventions.
 run("s.nextArt=artConcept('A cat dreaming under purple stars','portrait','#654877 #deb793 #8cb4ad #edba58');paintPicture()");
 assert.equal(run('s.paintings.at(-1).title'),'A cat dreaming under purple stars');
 assert.equal(run('s.paintings.at(-1).kind'),'portrait');
 assert.equal(run('s.paintings.at(-1).source'),'AI');
 const portrait=run('mochiPaintCanvas(s.paintings.at(-1))');
 run("s.nextArt=artConcept('Moon islands','dream','#57717d #c28ab1 #c5cca2');paintPicture()");
 const dream=run('mochiPaintCanvas(s.paintings.at(-1))');
 assert.notDeepEqual(portrait.drawCalls,dream.drawCalls);
 run("s.workshop.finished.push({name:'A cat tower',day:s.day},{name:'Invisible poem receiver',day:s.day});s.makerFeatured=s.workshop.finished.length-1");
 const maker=run("mochiTownLayout(s.built,visibleInventions())");assert.ok(maker.signs.some(x=>x.text==='Invisible poem receiver'));assert.ok(maker.signs.some(x=>x.text==='A cat tower'));assert.ok(maker.boxes.length>run('mochiTownLayout(s.built).boxes.length'));
 console.log('PASS AI art subjects, distinct painter styles and visible named prototypes');
 // Returning after a week advances exactly 168 hours once, not again on refresh.
 run("s.casino.enabled=false;s.last=Date.now()-7*24*3600000;s.clockCarry=0;delete s.aiAction");
 run("s.workshop.current={name:'Offline wind chime',hours:2,total:3}");
 const startDay=run('s.day'),beforeArt=run('s.artSerial'),beforeInventions=run('s.inventionCount');
 const now=Date.now();assert.equal(run('advanceClock('+now+',true)'),168);
 assert.equal(run('s.day'),startDay+7);assert.equal(run('s.returnSummary.hours'),168);
 assert.equal(run('advanceClock('+now+',true)'),0);assert.equal(run('s.day'),startDay+7);
 assert.ok(run('s.artSerial')>beforeArt);assert.ok(run('s.inventionCount')>beforeInventions);
 assert.ok(run('s.pet.fullness')>=0&&run('s.pet.fullness')<=100);
 assert.ok(run('Object.keys(s.activityCounts).length')>=6);assert.ok(run('s.thoughts.length')<=80);
 assert.equal(run('advanceClock('+now+'+90000,false)'),0);assert.equal(run('advanceClock('+now+'+180000,false)'),1);assert.equal(run('advanceClock('+now+'+180000,false)'),0);
 console.log('PASS offline catch-up, varied creative activities, clock remainder and no duplicate elapsed time');
 run("s.pet.name='Poppy';s.clockCarry=0");
 // Guard against the exact meta-answer loop reported by the owner.
 const bad=[
  "Okay, I understand. This is a fun challenge! Let'me try this again, hoping it doesn't sound too obvious.",
  "Okay, I am ready for the challenge. The challenge is set!",
  "Okay, I am ready as the number 8th owner of the Pixelia Miniature Town. The initial request was a fun challenge.",
  "Okay, I'prettily capture the spirit of a cozy evening at home."
 ];
 for(const value of bad){const result=run('parseThought('+JSON.stringify(value)+',["reflect","art"])');assert.equal(result.thought,'');assert.equal(result.action,null)}
 const raw="Okay, I am experiencing a deep sense of wonder as rain taps the window and I smell warm spices.";
 const imagination=run('parseThought('+JSON.stringify(raw)+',["reflect","art"])');assert.equal(imagination.kind,'imagination');assert.equal(imagination.action,null);assert.ok(imagination.thought);
 const idea=run('parseThought('+JSON.stringify("ACTION: reflect\nTHOUGHT: I dream about a little city full of flowers.\nDREAM: The Evergreen City") +',["reflect","art"])');
 assert.equal(idea.action,'reflect');assert.equal(idea.kind,'dream');assert.equal(idea.named,'The Evergreen City');
 run("keepIdea('The Evergreen City','dream','A possible future town','AI');keepIdea('Anya','character','An imaginary friend','AI');render()");
 assert.match(run("facts('Anya')"),/IMAGINED, NOT REAL:.*Anya/);
 assert.match(run("knownIdeaReply('Who is Anya?')"),/real rabbit|not someone I have actually met/);send('Who is Anya?');await flush();assert.match(run('s.chat.at(-1)[1]'),/real rabbit|imagined character/);assert.match(run('s.chat.at(-1)[0]'),/världsfakta/);
 run("s.aiAction='garden';applyThought(null,'AI','I wonder what clouds taste like.','imagination')");
 assert.equal(run('s.aiAction'),'garden');
 assert.equal(run("rememberThought('reflect','I wonder what clouds taste like.','AI','imagination')"),false);
 run("delete s.cognition129;s.thoughts.push({source:'AI',text:'Okay, the challenge is set!',day:s.day,hour:s.hour},{source:'AI',text:'The Evergreen City could be wonderful.',day:s.day,hour:s.hour});s.reflectionSource='AI';s.reflection='Okay, the challenge is set!';migrate()");
 assert.equal(run('s.thoughts.at(-2).kind'),'legacy');assert.equal(run('s.reflection'),'');assert.ok(run("s.ideas.some(i=>i.name==='The Evergreen City'&&i.kind==='dream')"));
 console.log('PASS exact problematic thoughts, archive migration, imaginary city and characters, world-fact reply and duplicate prevention');
 // Model failures preserve a pending question; one compact retry succeeds on a recoverable failure.
 mode='recoverable';send('Please explain how your inventions could help your little village.');await flush();assert.equal(payloads.at(-1).compact,true);assert.equal(run('s.pendingChats.length'),0);assert.equal(run('aiOn'),true);assert.equal(run('s.chat.at(-1)[0]'),'Mochi');
 run("stopAI();brainWrite('mochiBrainLevel','gemma')");mode='ok';await run('connectAI()');assert.equal(run('brainLevel()'),'gemma');assert.equal(run('aiOn'),true);
 mode='fatal';send('A difficult question about my world');await flush();assert.equal(run('aiOn'),false);assert.equal(run('brainRead("mochiGemmaSafe","")'),'1');assert.equal(run('brainLevel()'),'gemma');assert.equal(run('s.retryQuestion'),'A difficult question about my world');assert.equal(run('s.pendingChats.length'),0);
 mode='ok';await run('connectAI()');run('retryLastQuestion()');await flush();assert.equal(run('s.retryQuestion'),undefined);assert.equal(run('s.pendingChats.length'),0);
 console.log('PASS single compact retry, fatal Gemma error, saved retry and same-model recovery');
 const duck=run('mochiDuckAnatomy()');assert.ok(duck.parts.length>18);assert.ok(duck.parts.some(p=>p.detail==='wing'&&p.rz>.25));assert.ok(duck.parts.some(p=>p.detail==='bill'&&p.rz>p.ry*2));assert.equal(duck.foot.length,7);
 console.log('PASS shared original anatomical duck and webbed feet');
 // Run the real fallback renderer with the shared layout and a mock Canvas.
 const raf=[];ctx.addEventListener=()=>{};ctx.devicePixelRatio=1;ctx.requestAnimationFrame=fn=>{raf.push(fn)};
 run(scripts.find(s=>s.includes("const scene=document.getElementById('scene'),c=document.createElement('canvas')")));
 assert.equal(raf.length,1);const frame=raf.shift();frame(1000);
 assert.equal(raf.length,1);run("mochiVisitPlace(7.8,-1.9)");raf.shift()(1040);
 const hud=el('scene').children.find(e=>e.id==='retroHUD');
 assert.match(hud.textContent,/Poppy/);assert.ok(el('scene').children.find(e=>e.id==='retro').drawCalls.some(c=>c[0]==='drawImage'));
 // The hidden movement engine updates the kitten independently of the visible renderer.
 awake();run("s.activity='Målar i konststudion';s.pet.activity='Följer Mochi';px=-5;pz=8;catX=-4;catZ=8;tx=px;tz=pz;chosen='';for(let i=0;i<180;i++)draw(2000+i*70)");
 assert.ok(run('Math.hypot(catX-px,catZ-pz)<1.8'));
 console.log('PASS software town frame, textured signs/wheel, companion HUD and kitten follow motion');
 // Long gaps after OS suspension use real offline time; catch-up remains bounded.
 const oldDay=run('s.day');run('s.last=Date.now()-365*86400000;s.clockCarry=0');
 const t0=Date.now();assert.equal(run('advanceClock(Date.now(),false)'),365*24);
 assert.equal(run('s.day'),oldDay+365);assert.ok(Date.now()-t0<5000);
 assert.ok(run('s.paintings.length')<=60);assert.ok(run('s.thoughts.length')<=80);
 assert.ok(run('visibleInventions().length')<=12);assert.ok(run('s.diary.length')<=200);
 console.log('PASS bounded year-long catch-up in '+(Date.now()-t0)+'ms');
 assert.ok(run('T.state(s).total')>2,'Mochi actually travels autonomously');
 assert.ok(run('R.data(s).dreamCount')>10);assert.ok(run("R.data(s,'pet').dreamCount")>10);
 assert.ok(run("MochiVillage.ids.every(id=>R.data(s,id).dreamCount>10)"));
 console.log('PASS offline autonomous travel: '+run('T.state(s).total')+' journeys; '+run('R.data(s).dreamCount')+' Mochi dream memories');

 // 13.0: long term memory retains genuine user statements, survives rolling chat, and never imports AI fantasies.
 run("s.memory=['My favorite flower is lavender.'];delete s.life;migrate();lifePickGoal()");
 assert.equal(run("s.life.memories.some(m=>m.text==='My favorite flower is lavender.')"),true);
 assert.equal(run("s.life.memories.some(m=>/Evergreen City/.test(m.text))"),false);
 run("lifeRemember('My promise is to return in spring.');let oldMemory=s.life.memories.at(-1);oldMemory.pinned=true;for(let i=0;i<530;i++)lifeRemember('Ordinary message '+i);s.memory=[]");
 assert.equal(run("s.life.memories.length"),500);
 assert.ok(run("s.life.memories.some(m=>m.pinned&&m.text.includes('promise'))"));
 assert.match(run("relevantMemory('What flower was my favorite?',1)[0]"),/lavender/);
 assert.match(run("facts('What flower was my favorite?',[],true)"),/lavender/);
 const remembered=run('s.life.memories.length');run('migrate();migrate()');assert.equal(run('s.life.memories.length'),remembered);
 // Goal progress must follow actual completed actions, not a model's statements.
 run("s.life.goal={kind:'art',action:'art',title:'Paint a small collection',target:2,base:s.artSerial,progress:0,start:s.day};lifeProgress()");
 assert.equal(run('s.life.goal.progress'),0);
 run("rememberThought('art','I dream of making five paintings.','AI','dream');lifeProgress()");
 assert.equal(run('s.life.goal.progress'),0);
 run("paintPicture();lifeProgress()");assert.equal(run('s.life.goal.progress'),1);
 run("paintPicture();lifeProgress()");assert.equal(run('s.life.goals.at(-1).status'),'completed');
 // Plant, growth stage, saved décor and seasonal rendering are derived from simulation state.
 run("s.life.plants=[];s.life.decor=[];s.life.goal={kind:'garden',action:'garden',title:'Grow flowers',target:3,base:0,progress:0,start:s.day};lifeGarden();lifeGarden()");
 assert.equal(run('s.life.plants.length'),1);assert.equal(run('lifeEnvironment().plants[0].stage'),1);
 run("s.day+=4;migrate()");assert.equal(run('lifeEnvironment().plants[0].stage'),3);
 run("s.money=40;s.life.goal={kind:'decorate',action:'work',title:'Make porch cozy',target:1,base:0,progress:0,start:s.day};lifeDecorate();lifeProgress()");
 assert.equal(run('s.money'),36);assert.equal(run('s.life.decor.length'),1);
 const env=run('lifeEnvironment()'),withGarden=run('mochiTownLayout(s.built,visibleInventions(),lifeEnvironment())');
 assert.ok(withGarden.signs.some(x=>x.text==='MOCHI FLOWERS'));
 assert.ok(withGarden.boxes.some(x=>x.color===env.plants[0].color));
 assert.notEqual(run('lifeClimate(1).season'),run('lifeClimate(57).season'));
 assert.equal(run('lifeClimate(85).season'),'winter');
 awake();
 const catPlay=run('s.life.catPlay'),catBond=run('s.pet.userBond');run("s.hour=10;s.energy=s.food=s.water=100;s.aiAction='pet';tick(1,true);greetPet()");
 assert.equal(run('s.life.catPlay'),catPlay+1);assert.ok(run('s.pet.userBond')>=catBond);
 // Offline life book adds actual chapters once, no fabricated AI or old chronological dates.
 run("s.last=Date.now()-3*86400000;s.clockCarry=0");
 const lifeStart=run('s.day'),clock=Date.now();assert.equal(run('advanceClock('+clock+',true)'),72);
 assert.ok(run('s.life.chapters.some(c=>c.day==='+lifeStart+')'));
 assert.ok(run('s.life.chapters.every(c=>c.text&&!c.source)'));
 const count=run('s.life.chapters.length');assert.equal(run('advanceClock('+clock+',true)'),0);assert.equal(run('s.life.chapters.length'),count);
 assert.ok(run('new Set(s.life.chapters.map(c=>c.day)).size===s.life.chapters.length'));
 assert.ok(JSON.parse(storage.get('ankvarld-v1')).life.memories.some(m=>m.pinned));
 console.log('PASS 13.0 grounded long-term memory, retention, goals, garden, seasonal geometry, Miso and offline autobiography');





 // 13.1: facts, social interactions, world state and models are isolated.
 assert.ok(run("s.village && MochiVillage.residents(s).length===3"));
 assert.match(run("knownIdeaReply('Who is Anya?')"),/real rabbit.*separate dream/);
 awake();
 run("s.hour=12;s.food=s.water=s.energy=100;s.village.meeting=null;MochiVillage.tick(s,villageEvent);s.aiAction='social'");
 const beforeMeetings=run('s.village.meetings'),beforeAsk=run('s.village.events.length');
 run("rememberThought('social','I dream of meeting a dragon.','AI','dream')");
 assert.equal(run('s.village.events.length'),beforeAsk);
 awake();run('tick(1,true)');
 assert.equal(run('s.village.meetings'),beforeMeetings+1);
 assert.match(run('s.activity'),/Umgås med/);
 assert.ok(run('s.village.meeting'));
 assert.ok(run("facts('neighbors',[],true)").includes('Real neighbors:'));
 assert.ok(run("lifeEnvironment().village.residents.length")===3);
 run("for(let i=0;i<80;i++)draw(20000+i*70)");
 assert.equal(run('mochiVillageActors().length'),3);
 assert.ok(run('mochiVillageActors().every(a=>Number.isFinite(a.x)&&Number.isFinite(a.z))'));
 console.log('PASS 13.1 simulation, grounded Gemma context and shared character motion');
 awake();
 // 13.2: model plan -> actual hour -> playable track; no fabricated transactions.
 run("s.day++;s.hour=10;s.food=s.water=s.energy=100;s.pendingArt=null;s.music.next=MochiMusic.plan('Little bells','cozy','AI','1 2 4 3 1');s.aiAction='music'");
 const oldSongs=run('musicState().serial');run('tick(1,true)');
 assert.equal(run('musicState().serial'),oldSongs+1);assert.equal(run('musicState().tracks.at(-1).title'),'Little bells');assert.match(run('s.activity'),/musikstudion/);
 assert.match(run("knownIdeaReply('Can I listen to your latest song?')"),/Little bells/);
 assert.match(run("facts('What music did you make?',[],true)"),/Little bells/);
 assert.ok(run("s.life.daily.events.some(e=>e.includes('Little bells'))"));
 awake();
 const oldSale=run('marketState().sold');run("s.hour=12;s.money=70;s.wood=8;s.food=s.water=s.energy=100;s.market=null;s.aiAction='shopopen';tick(1,true)");
 assert.equal(run('s.money'),62);assert.ok(run('marketState().opened'));run("s.aiAction='shopstock';tick(1,true)");assert.equal(run('marketState().stock.length'),1);
 run("s.aiAction='shopsell';tick(1,true)");assert.equal(run('marketState().sold'),1);assert.ok(run('s.money')>62);
 assert.ok(run("lifeEnvironment().market.open"));assert.ok(run("mochiTownLayout(s.built,visibleInventions(),lifeEnvironment()).signs.some(x=>x.text==='MOCHI MUSIC')"));
 assert.equal(JSON.parse(storage.get('ankvarld-v1')).market.sold,1);
 console.log('PASS 13.2 actual clock creates track, grounds chat, opens shop, stocks and sells, saves and renders');
 awake();
 // 13.3: new districts are factual destinations, camera navigation alone never marks one visited.
 run("s.districts=null;s.hour=11;s.energy=s.food=s.water=100;s.aiAction='outing';tick(1,true)");
 assert.equal(run('districtCount()'),1);assert.match(run('s.activity'),/Besöker/);assert.ok(run('districtState().events.at(-1).first'));
 assert.ok(run("s.life.daily.events.some(e=>e.startsWith('Upptäckte'))"));
 const n=run('districtCount()');run("visitDistrict('museum')");assert.equal(run('districtCount()'),n);
 assert.match(run("districtFacts('new places',false)"),/5|Willow Woods/);
 assert.equal(JSON.parse(storage.get('ankvarld-v1')).districts.total,1);
 const expanded=run('mochiTownLayout(s.built,visibleInventions(),lifeEnvironment())');assert.ok(expanded.signs.some(x=>x.text==='MOCHI SHOP'&&x.x===24));assert.ok(expanded.artworks.length);
 run("mochiVisitPlace(24,.2)");raf.shift()(41000);assert.ok(el('scene').children.find(e=>e.id==='retro').drawCalls.length>0);
 console.log('PASS 13.3 actual autonomous visit, camera isolation, grounded history, shared museum and market rendering');
 // 14.0: the actual integrated clock, AI-grounded questions and graphics.
 awake();run("s.day++;s.hour=9;s.money=90;s.food=s.water=100;s.pet.fullness=100;s.travel=null;s.pendingArt=null;s.aiAction='travel'");
 run('tick(1,true)');
 assert.equal(run('s.money'),86);assert.equal(run('T.state(s).active.stage'),'boarding');
 assert.match(run('target()'),/^rail:/);
 const tcount=run('T.state(s).total');run("visitDistrict('hill')");assert.equal(run('T.state(s).total'),tcount);
 run('tick(1,true)');assert.equal(run('T.state(s).active.stage'),'outbound');run('draw(50000)');
 assert.equal(run('px*1.45'),run('T.scene(s).trainX'));assert.ok(Math.abs(run('pz*1.45')-27)<1e-8);
 run("tick(1,true)");assert.equal(run('T.state(s).active.stage'),'visiting');assert.equal(run('T.state(s).souvenirs.length'),1);
 run("while(T.state(s).active)tick(1,true)");
 assert.equal(run('T.state(s).total'),1);assert.match(run("knownIdeaReply('Where did you travel?')"),/recorded trip/);
 assert.match(run("facts('train',[],true)"),/Completed trips 1/);
 run("s.nextArt=null;T.state(s).inspiration.artUsed=false;const oldRandom=Math.random;Math.random=()=>.1;paintPicture();Math.random=oldRandom");
 assert.equal(run('s.paintings.at(-1).source'),'travel memory');
 run("s.day++;s.hour=11;Object.assign(R.data(s),{sleeping:false,pressure:100,awake:16,last:null});s.food=s.water=100;tick(1,true)");
 assert.ok(run('R.isSleeping(s)'));assert.match(run('s.activity'),/^Sover/);
 run("for(let i=0;i<24&&R.isSleeping(s);i++)tick(1,true)");
 assert.ok(!run('R.isSleeping(s)'));assert.match(run("knownIdeaReply('What did you dream about?')"),/only a dream/i);
 assert.match(run("facts('dream',[],true)"),/REMEMBERED SLEEP DREAM, NOT REAL/);
 assert.ok(JSON.parse(storage.get('ankvarld-v1')).rhythms.actors.mochi.dreams.length);
 assert.ok(run("mochiTownLayout(s.built,visibleInventions(),lifeEnvironment()).signs.some(x=>x.text==='WILLOW STATION')"));
 console.log('PASS 14.0 integrated travel, visible train rider position, inspiration, flexible daytime sleep, saved dream and grounded chat');

 // 15.0: actual clock, charge exactly once, save/render/visit, and memory.
 awake();run("s.growth=null;s.day++;s.hour=11;s.money=100;s.wood=12;s.pendingArt=null;s.food=s.water=s.energy=100;GROW.plan(s,'studio | Little Peach House');s.aiAction='construct';tick(1,true)");
 assert.equal(run('s.money'),75);assert.equal(run('s.wood'),8);assert.match(run('target()'),/^growth:/);
 assert.equal(run('GROW.active(s).name'),'Little Peach House');
 const lot=run('GROW.active(s).lot'),growthBefore=run('GROW.active(s).progress');run('toggleGrowth(false)');assert.equal(run('GROW.canBuild(s)'),false);assert.equal(run('GROW.active(s).progress'),growthBefore);run('toggleGrowth(true)');
 for(let i=0;i<4;i++){awake();run("s.food=s.water=s.energy=100;s.aiAction='construct';tick(1,true)")}
 assert.equal(run('GROW.done(s).length'),1);assert.equal(run('s.money'),75);
 assert.match(run("facts('What buildings did you build?',[],true)"),/Little Peach House/);
 assert.equal(JSON.parse(storage.get('ankvarld-v1')).growth.sites[0].name,'Little Peach House');
 awake();run("s.food=s.water=s.energy=100;s.aiAction='newvisit';tick(1,true)");
 assert.match(run('target()'),/^growth:/);assert.equal(run('GROW.done(s)[0].visits'),1);
 assert.ok(run("EXP.state(s).recent.some(r=>r.k==='newvisit')"));
 run("visitGrowth('"+lot+"')");raf.shift()(55000);
 assert.ok(run("mochiTownLayout(s.built,visibleInventions(),lifeEnvironment()).signs.some(r=>r.text==='Little Peach House')"));
 console.log('PASS 15.0 actual autonomous construction, persistence, real memory, map, renderer and building visit');


})().catch(err=>{console.error(err);process.exit(1)});
