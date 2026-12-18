const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
let n=145;const rng=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296),math=Object.create(Math);math.random=rng;
const ctx=vm.createContext({Math:math,console});ctx.window=ctx;
for(const f of ['rhythm','travel','village','districts','town','market','music'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),ctx);
const R=ctx.MochiRhythm,T=ctx.MochiTravel,V=ctx.MochiVillage,D=ctx.MochiDistricts;
const fresh=()=>({name:'Mochi',day:20,hour:11,energy:100,food:100,water:100,money:70,wood:8,pet:{name:'Miso',energy:100,fullness:100},personality:{curiosity:75,courage:62},paintings:[{title:'Blue Pond'}]});
let s=fresh();V.migrate(s);R.data(s);R.data(s,'pet');
assert.equal(s.money,70);assert.equal(s.paintings[0].title,'Blue Pond');
const r=R.data(s);Object.assign(r,{sleeping:false,pressure:100,awake:15,debt:10});
assert.ok(R.step(s).sleeping,'exhausted duck can sleep at 11am');
const slept=R.data(s).asleep;R.step(s);assert.equal(R.data(s).asleep,slept,'a tick must happen only once');
let copied=JSON.parse(JSON.stringify(s));assert.ok(R.isSleeping(copied));
for(let i=0;i<30&&R.isSleeping(copied);i++){copied.hour=(copied.hour+1)%24;if(!copied.hour)copied.day++;R.step(copied)}
assert.ok(!R.isSleeping(copied));assert.ok(R.latest(copied));assert.match(R.context(copied,'dream',true),/NOT REAL/);assert.match(R.reply(copied,'What did you dream about?'),/only a dream/i);
assert.equal(R.data(copied).dreamCount,1);const original=JSON.stringify(R.latest(copied));assert.equal(JSON.stringify(R.latest(JSON.parse(JSON.stringify(copied)))),original);
assert.equal(R.data(copied).lastSleep.hours,R.data(copied).history.at(-1).hours);
const poor=fresh(),good=fresh();for(const [w,q] of [[poor,.4],[good,1]]){w.energy=40;Object.assign(R.data(w),{sleeping:true,asleep:2,pressure:70,quality:q,qualitySum:2*q,debt:0,started:w.day*24+w.hour-2});R.step(w,'mochi',{random:()=>.9})}
assert.ok(good.energy>poor.energy,'sleep quality changes actual energy gain');
let travel=fresh(),events=[];const emit=e=>events.push(e);assert.ok(T.eligible(travel));assert.ok(T.start(travel,emit,()=>0));assert.equal(travel.money,66);assert.equal(T.state(travel).active.stage,'boarding');assert.equal(T.start(travel,emit),null);
const routeState=JSON.parse(JSON.stringify(travel));
for(let i=0;i<12&&T.state(routeState).active;i++){routeState.hour=(routeState.hour+1)%24;if(!routeState.hour)routeState.day++;T.advance(routeState,emit);T.experience(routeState,emit)}
assert.equal(T.state(routeState).total,1);assert.equal(routeState.money,66);assert.equal(T.state(routeState).souvenirs.length,1);assert.equal(T.state(routeState).trips[0].id,'cove');assert.ok(T.state(routeState).trips[0].explored);assert.match(T.reply(routeState,'Where did you travel?'),/Shell Cove/);assert.match(T.context(routeState,'travel',true),/pearly shell/);assert.equal(T.eligible(routeState),false);
travel.money=33;T.state(travel).active=null;assert.equal(T.start(travel),null);
assert.equal(events.filter(x=>x.kind==='return').length,1);assert.equal(events.filter(x=>x.sv.includes('hittade')).length,1);
const geom=ctx.mochiTownLayout([],[],{travel:T.scene(routeState),districts:D.scene(routeState)});
for(const id of ['station','cove','hill']){const p=D.places[id];assert.ok(p);assert.ok(geom.signs.some(x=>x.text===p.name.toUpperCase()));const path=D.path([2.6,-5.55],p.pos,geom.colliders);assert.ok(path.length,id);assert.deepEqual(Array.from(path.at(-1)),Array.from(p.pos));assert.ok(!geom.colliders.some(b=>!b.open&&Math.abs(p.view[0]-b.x)<b.w/2+.24&&Math.abs(p.view[1]-b.z)<b.depth/2+.24),id+' unobstructed view')}
s=fresh();s.day=1;s.hour=8;V.migrate(s);let results={};
for(let i=0;i<365*24;i++){
 s.hour=(s.hour+1)%24;if(!s.hour)s.day++;V.tick(s,null,rng);
 for(const id of ['mochi','pet']){const a=R.actor(s,id),o=R.step(s,id,{random:rng});if(!o.sleeping)a.energy=Math.max(0,a.energy-(id==='mochi'?4:2))}
 for(const id of Object.keys(s.rhythms.actors)){
  const r=R.data(s,id),o=results[id]??={starts:new Set(),ends:new Set(),dur:new Set(),daySleep:0,nightAwake:0};
  if(r.lastSleep?.end===s.day*24+s.hour){o.starts.add(r.lastSleep.start%24);o.ends.add(r.lastSleep.end%24);o.dur.add(r.lastSleep.hours)}
  if(r.sleeping&&s.hour>=10&&s.hour<17)o.daySleep++;
  if(!r.sleeping&&(s.hour<6||s.hour>=23))o.nightAwake++;
  assert.ok(Number.isFinite(r.pressure)&&r.pressure>=0&&r.pressure<=100);
  if(id!=='mochi'&&id!=='pet'&&r.sleeping)assert.equal(V.available(s,id),false);
 }
}
for(const [id,o] of Object.entries(results)){const r=R.data(s,id);assert.ok(o.starts.size>8&&o.ends.size>8&&o.dur.size>2&&o.daySleep&&o.nightAwake,id);assert.ok(r.dreamCount>30&&r.dreams.length<=100&&r.history.length<=28,id);console.log(id+': '+o.starts.size+' bedtimes / '+o.ends.size+' wake times / '+o.dur.size+' sleep lengths / '+r.dreamCount+' remembered dreams')}
console.log('PASS flexible sleep, quality, dream recall not fact, all residents, persistent staged trip, fictional ticket, genuine souvenirs, 3D destinations and year of bounded state');
