const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const ctx=vm.createContext({console,Math});ctx.window=ctx;
for(const f of ['music','market','village','districts','town'])vm.runInContext(fs.readFileSync(__dirname+'/../'+f+'.js','utf8'),ctx);
const M=ctx.MochiMusic,B=ctx.MochiMarket,V=ctx.MochiVillage;
const s={day:8,hour:10,money:52,wood:8,life:{seed:99,daily:{weather:'rain'}},personality:{mood:5},paintings:[{id:'p1',title:'Pond colors'}]};
const events=[];let emit=e=>events.push(e);V.migrate(s);M.state(s);B.state(s);assert.equal(s.money,52);assert.equal(s.wood,8);
assert.equal(M.plan('bad < title','dreamy'),null);
M.state(s).next=M.plan('The little pond','dreamy','AI','1 4 2 3 5');const first=M.compose(s,emit,()=>.5);
assert.equal(first.source,'AI');assert.equal(first.title,'The little pond');assert.equal(first.style,'dreamy');assert.deepEqual(Array.from(first.motif),[1,4,2,3,5]);
assert.equal(M.compose(s,emit),null);s.hour++;const second=M.compose(s,emit,()=>.7);assert.ok(second);s.hour++;assert.equal(M.compose(s,emit),null);
const original=Buffer.from(M.wav(first));assert.equal(original.subarray(0,4).toString(),'RIFF');assert.equal(original.subarray(8,12).toString(),'WAVE');assert.equal(original.readUInt32LE(40),original.length-44);
assert.ok(original.length<500000);assert.ok(original.subarray(44).some(b=>b!==0));assert.deepEqual(original,Buffer.from(M.wav(JSON.parse(JSON.stringify(first)))));assert.notDeepEqual(original,Buffer.from(M.wav(second)));
for(let i=0;i<150;i++){for(const style of Object.keys(M.styles)){const t={seed:i,style};const sc=M.score(t);assert.ok(sc.duration>=8&&sc.duration<=14);assert.ok(sc.notes.every(n=>n.at+n.duration<=sc.duration&&n.midi>=40&&n.midi<=100))}}
assert.notDeepEqual(M.score({...first,motif:[5,5,5,5,5]}).notes,M.score(first).notes);
const initial=ctx.mochiTownLayout([],[],{market:B.scene(s)});assert.ok(initial.signs.some(x=>x.text==='MOCHI MUSIC'));assert.ok(!initial.signs.some(x=>x.text==='MOCHI SHOP'));
s.hour=12;assert.ok(B.act(s,'shopopen',emit));assert.equal(s.money,44);assert.equal(s.wood,5);assert.equal(B.act(s,'shopstock',emit),null);
s.hour++;assert.ok(B.act(s,'shopstock',emit,()=>0));assert.equal(s.wood,4);assert.equal(B.state(s).stock[0].kind,'print');assert.equal(s.paintings.length,1);
s.hour++;assert.ok(B.act(s,'shopsell',emit,()=>0));assert.equal(s.money,49);assert.equal(B.state(s).sold,1);assert.equal(B.state(s).stock.length,0);assert.equal(B.state(s).budgets.otis,3);assert.equal(B.act(s,'shopsell',emit),null);
s.hour++;assert.ok(B.act(s,'shopstock',emit,()=>0));assert.equal(B.state(s).stock[0].kind,'record');assert.equal(s.music.tracks.length,2);
s.hour++;assert.equal(B.act(s,'shopsell',emit),null); // Otis cannot exceed his daily allowance; other characters not arrived.
const before=ctx.mochiTownLayout([],[],{market:B.scene(s)});assert.ok(before.signs.some(x=>x.text==='MOCHI SHOP'));assert.ok(before.boxes.length>initial.boxes.length);
const serial=s.music.serial;first.favorite=true;
for(let d=9;d<374;d++){s.day=d;s.hour=10;s.wood+=2;V.tick(s);B.day(s);M.compose(s,emit);s.hour=11;M.compose(s,emit);s.hour=12;B.act(s,'shopstock',emit);s.hour=13;B.act(s,'shopsell',emit)}
assert.equal(s.music.serial,serial+730);assert.ok(s.music.tracks.length<=120&&s.music.tracks.some(t=>t.id===first.id));assert.ok(s.market.stock.length<=6&&s.market.ledger.length<=100);assert.ok(s.market.sold>0);assert.ok(s.money>=30);assert.ok(Object.values(s.market.budgets).every(v=>v>=0&&v<=8));
assert.equal(s.money,52-8+s.market.revenue);const saved=JSON.parse(JSON.stringify(s));assert.equal(M.state(saved).serial,s.music.serial);assert.equal(B.state(saved).sold,s.market.sold);
console.log('PASS music: deterministic playable WAV, exact length bounds, valid model motifs, daily/hourly limits, retention and save');
console.log('PASS market: gated opening, paid materials, real stock, art and songs preserved, daily customer budgets, ledger, geometry and 365-day simulation');
