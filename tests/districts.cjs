const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx=vm.createContext({console,Math});ctx.window=ctx;
for(const f of ['village','music','market','districts','town'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),ctx);
const D=ctx.MochiDistricts,B=ctx.MochiMarket,V=ctx.MochiVillage;
const old={day:12,hour:11,money:72,wood:12,personality:{curiosity:72,imagination:76},paintings:[{id:'p1',title:'Quiet Pond',kind:'landscape',seed:42}],life:{daily:{weather:'clear'}}};
V.migrate(old);const clone=JSON.parse(JSON.stringify(old));assert.equal(D.count(old),0);assert.equal(old.money,clone.money);assert.equal(old.wood,clone.wood);assert.equal(old.paintings[0].title,clone.paintings[0].title);
let events=[];for(let i=0;i<5;i++){old.hour=11+i;assert.ok(D.visit(old,e=>events.push(e),()=>.5));assert.equal(D.visit(old),null)}
assert.equal(D.count(old),5);assert.equal(events.filter(x=>x.first).length,5);
old.hour=2;assert.equal(D.visit(old),null);old.hour=14;old.day++;V.tick(old);
assert.ok(B.act(old,'shopopen'));assert.equal(old.money,64);assert.ok(B.state(old).opened);old.hour=15;assert.ok(B.act(old,'shopstock',null,()=>0));old.hour=16;assert.ok(B.act(old,'shopsell',null,()=>0));
const customer=V.residents(old).find(n=>n.id===B.state(old).customer.id);assert.deepEqual(Array.from(customer.loc),[24,-3.65]);
const env={market:B.scene(old),districts:D.scene(old),village:V.scene(old)};
const layout=ctx.mochiTownLayout(['Stuga','Trädgård','Bibliotek','Verkstad','Konststudio'],[],env);
for(const label of ['EAST MARKET','MOCHI SHOP','WILLOW WOODS','LITTLE MUSEUM','WILLOW CAFE','STAR TERRACE'])assert.equal(layout.signs.filter(x=>x.text===label).length,1,label);
assert.equal(layout.signs.find(x=>x.text==='MOCHI SHOP').x,24);
assert.equal(layout.artworks.length,1);assert.equal(layout.artworks[0].p.title,'Quiet Pond');
assert.ok(layout.boxes.every(b=>Number.isFinite(b.x)&&b.w>0&&b.d>0&&b.h>0));
assert.ok(Object.values(D.places).every(p=>[...p.view,...p.pos].every(n=>Math.abs(n)<=D.limit)));
const shop=D.places.shop;
const rayClear=(a,b)=>{for(let i=0;i<=100;i++){const t=i/100,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;if(layout.colliders.some(o=>!o.open&&Math.abs(x-o.x)<o.w/2+.24&&Math.abs(z-o.z)<o.depth/2+.24))return false}return true};
assert.ok(rayClear(shop.view,shop.pos),'shop camera and customer position must have a clear approach');
for(const id of D.discoverable){
 const from=[2.6,-5.55],to=D.places[id].pos,route=D.path(from,to,layout.colliders);
 assert.ok(route.length>0,id+' route');assert.ok(Math.hypot(route.at(-1)[0]-to[0],route.at(-1)[1]-to[1])<.001,id+' reaches destination');
 let a=from;for(const b of route){assert.ok(rayClear(a,b),id+' unobstructed route segment '+JSON.stringify([a,b]));a=b}
}
for(let day=14;day<379;day++){old.day=day;old.hour=11;D.visit(old)}
assert.ok(D.state(old).events.length<=80);assert.equal(D.count(old),5);assert.equal(D.count(JSON.parse(JSON.stringify(old))),5);
console.log('PASS 13.3 expansion: all locations, saved discoveries, no duplicate hour/night visits, real museum art, moved shop/customer, clear view, collision-aware routes, bounded year');
