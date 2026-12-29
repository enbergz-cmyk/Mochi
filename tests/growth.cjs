const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx=vm.createContext({console,Math});ctx.window=ctx;
for(const f of ['rhythm','travel','village','music','market','districts','growth','experience','town'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),ctx);
const G=ctx.MochiGrowth,E=ctx.MochiExperience,D=ctx.MochiDistricts;
let s={day:12,hour:11,money:70,wood:12,xp:0,energy:100,personality:{mood:25,imagination:76,curiosity:72},built:['Verkstad','Bibliotek']},events=[];
const emit=(...e)=>events.push(e);assert.equal(G.state(s).sites.length,0);assert.equal(s.money,70);
assert.ok(!G.plan(s,'<script>evil</script>'));assert.ok(G.plan(s,'greenhouse | Little Lavender House'));assert.ok(G.build(s,emit,()=>.5));
let p=G.active(s);assert.equal(p.name,'Little Lavender House');assert.equal(p.progress,1);assert.equal(s.money,48);assert.equal(s.wood,9);assert.equal(events.length,1);
const base=ctx.mochiTownLayout(s.built,[],{}),planned=ctx.mochiTownLayout(s.built,[],{growth:G.scene(s)});
assert.ok(planned.signs.some(x=>x.text.includes(p.name)));assert.ok(planned.boxes.length>base.boxes.length);
const cash=s.money,wood=s.wood;G.state(s).enabled=false;assert.equal(G.build(s,emit),null);assert.equal(G.active(s).progress,1);
s=JSON.parse(JSON.stringify(s));G.state(s).enabled=true;
while(G.active(s))G.build(s,emit);assert.equal(G.done(s).length,1);assert.equal(G.active(s),undefined);assert.equal(s.money,cash);assert.equal(s.wood,wood);
assert.ok(G.reply(s,'What buildings have you built yourself?').includes('Little Lavender House'));assert.ok(G.visit(s,emit));assert.equal(G.done(s)[0].visits,1);
assert.ok(!G.canBuild(s),'cooldown');s.day+=2;s.money=30;assert.ok(!G.canBuild(s),'reserve');
let rnd=123;const rand=()=>((rnd=Math.imul(rnd,1664525)+1013904223>>>0)/4294967296);
for(let day=15;day<380;day++){s.day=day;s.money+=12;s.wood+=3;for(let h=0;h<5;h++){s.hour=h+10;if(G.canBuild(s))G.build(s,emit,rand);else if(G.visitable(s))G.visit(s,emit,rand);E.record(s,'construct','Bygger på en plats')}}
assert.equal(G.done(s).length,15);assert.equal(new Set(G.done(s).map(x=>x.lot)).size,15);assert.ok(new Set(G.done(s).map(x=>x.type)).size>=4);assert.ok(!G.canBuild(s));assert.ok(s.money>=30);assert.ok(E.state(s).recent.length<=48);assert.ok(E.favorite(s));assert.ok(E.context(s,'What do you enjoy?').includes('Real experience'));
const full=ctx.mochiTownLayout(s.built,[],{growth:G.scene(s)});assert.ok(G.done(s).every(b=>full.signs.some(x=>x.text===b.name)));assert.ok(full.ovals.length>100);
for(const b of G.done(s)){const to=G.position(b.lot),route=D.path([2.6,-5.55],to,full.colliders);assert.ok(route.length,b.lot);assert.ok(Math.hypot(route.at(-1)[0]-to[0],route.at(-1)[1]-to[1])<.001,b.lot)}
assert.ok(base.colliders.every(b=>full.colliders.some(o=>o.x===b.x&&o.z===b.z&&o.w===b.w&&o.depth===b.depth)));
assert.equal(G.done(JSON.parse(JSON.stringify(s))).length,15);
console.log('PASS 15.0 all 15 plots, validated AI plan, single charge, pause/resume/save, all signed real buildings, old town retained, collision-aware routes, bounded experience');
