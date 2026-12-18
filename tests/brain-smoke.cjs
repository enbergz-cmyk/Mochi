const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');
const html=fs.readFileSync(__dirname+'/../index.html','utf8');
const scripts=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach((s,i)=>new vm.Script(s,{filename:'inline-'+i}));
class Element{
 constructor(){this.textContent='';this.value='';this.children=[];this.style={};this.classList={toggle(){}};this.disabled=false;this.clientWidth=390;this.clientHeight=320;}
 append(...nodes){this.children.push(...nodes)}
 replaceChildren(...nodes){this.children=nodes}
 before(){} after(){} addEventListener(){} getContext(){return {}} querySelector(){return null}
}
const els=new Map(),storage=new Map(),el=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)};
const document={hidden:false,getElementById:el,createElement:()=>new Element(),addEventListener(){}};
let mode='ok',timers=[],requests=[],payloads=[];
class Worker{
 constructor(){this.dead=false}
 postMessage(m){requests.push(m.task||m.type);payloads.push(m);if(mode==='hang'||mode==='hangDecision'&&m.task==='decision')return; const result=m.type==='load'?true:m.task==='test'?'Hej!':(m.task==='decision'||m.task==='choice')?m.choices[0]:m.task==='voice'?'I love watching the ripples on the pond. It makes me feel peaceful.':'Brush holder';queueMicrotask(()=>!this.dead&&this.onmessage?.({data:{id:m.id,result}}));}
 terminate(){this.dead=true;}
}
const ctx=vm.createContext({document,localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)},console,Worker,setTimeout:(fn,ms)=>{let item={fn,ms,active:true};timers.push(item);return item},clearTimeout:t=>t.active=false,setInterval:()=>{},requestAnimationFrame:()=>{},navigator:{},Math,Date});ctx.window=ctx;
const run=s=>vm.runInContext(s,ctx);
const flush=()=>new Promise(r=>setImmediate(r));
const fire=ms=>{const t=timers.find(t=>t.active&&t.ms===ms);assert.ok(t,'timer exists '+ms);t.active=false;t.fn()};
function send(msg){el('msg').value=msg;run('talk()')}
(async()=>{
 const game=scripts.find(s=>s.includes("const key='ankvarld-v1'"));run(game);
 assert.equal(run('s.name'),'Mochi');
 send('Hej!');await flush();assert.equal(run('s.chat.at(-1)[0]'),'Mochi (reservsvar)');
 console.log('PASS local chat before load');
 await run('connectAI()');assert.equal(run('aiOn'),true);send('How do you feel today?');await flush();assert.match(run('s.chat.at(-1)[1]'),/It makes me feel peaceful/);assert.equal(run('s.chat.at(-1)[0]'),'Mochi');assert.equal(payloads.at(-1).task,'voice');assert.equal(payloads.at(-1).messages[0].role,'system');assert.equal(payloads.at(-1).messages.at(-1).content,'How do you feel today?');send('Tell me more about it.');await flush();assert.ok(payloads.at(-1).messages.some(m=>m.role==='assistant'&&m.content.includes('ripples')));assert.ok(run('s.dialogue.length')>=2);run("s.memory.push('My favorite color is green.')");send('Remember my favorite color?');await flush();assert.match(payloads.at(-1).messages[0].content,/favorite color is green/);assert.match(payloads.at(-1).messages[0].content,/Mood: calm and curious/);assert.equal(run("cleanConversation('I like the pond.\\nFriend: Tell me more','hello')"),'I like the pond.');
 await run('aiDecision()');assert.ok(['art','work','garden','rest','explore','invent'].includes(run('s.lastThoughtAction')));assert.equal(run('s.reflectionSource'),'AI');
 console.log('PASS mock worker model start, chat and independent decision');
 mode='hangDecision';const pending=run('aiDecision()');send('Vad gör du?');assert.equal(run('chatQueue.length'),1);fire(40000);await pending;await flush();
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
})().catch(err=>{console.error(err);process.exit(1)});
