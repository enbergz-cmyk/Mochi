// Mochi 12.9 – bounded local inference, compact Gemma context, one request at a time.
const params=new URL(self.location.href).searchParams;const level=params.get('level')||'light';const safeProfile=params.get('profile')==='safe';
const models = {light:'HuggingFaceTB/SmolLM2-135M-Instruct', balanced:'HuggingFaceTB/SmolLM2-360M-Instruct', gemma:'onnx-community/gemma-3-270m-it-ONNX'};
const limits = {decision:8, thought:level==='light'?64:level==='gemma'?64:84, project:24, diary:48, test:8, chat:48, voice:level==='light'?56:level==='gemma'?60:72};
let pipe, LogitsProcessorList, loading, stage='AI-bibliotek', backend='wasm', running=false, lastProgress=0;
function progress(message, force=false) {
  const now=Date.now();
  if (force || now-lastProgress>800) { lastProgress=now; self.postMessage({progress:message}); }
}
async function load() {
  if(pipe) return;
  if(loading) return loading;
  loading=(async()=>{
    progress('Startar AI-motorn…',true);
    stage='AI-bibliotek';
    const tf=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@'+(level==='gemma'?'4.3.2':'3.7.2'));
    const {pipeline,env}=tf;LogitsProcessorList=tf.LogitsProcessorList;
    env.allowLocalModels=false;
    env.useBrowserCache=level!=='gemma';
    if(env.backends?.onnx?.wasm) env.backends.onnx.wasm.numThreads=1;
    stage='modellstart';
    if(level==='gemma') {
      // The quantized embedding operator in this ONNX export lacks a WASM implementation.
      // Refuse the large download unless the required GPU backend is available.
      let adapter=null;
      try{adapter=await self.navigator?.gpu?.requestAdapter()}catch{}
      if(!adapter)throw Error('Gemma kräver WebGPU på den här enheten. Välj en lättare modell.');
      backend='webgpu';
    }
    progress('Startar '+level+' med '+backend,true);
    pipe=await pipeline('text-generation',models[level]||models.light,{
      device:backend,dtype:backend==='webgpu'?'q4f16':'q4',
      progress_callback:p=>{
        if(['progress_total','progress','initiate','done'].includes(p.status)){
          const percent=Number.isFinite(p.progress)?' '+Math.round(p.progress)+'%':'';
          progress('Laddar '+level+': '+(p.file||'modell')+percent,p.status==='done');
        }
      }
    });
  })();
  try { await loading; } finally { loading=null; }
}
// Decode only new tokens rather than trimming the decoded chat prompt by character count.
function tokenIds(text){return Array.from(pipe.tokenizer.encode(text,{add_special_tokens:false}))}
function trimTokens(text,limit,keepTail=false){
  const ids=tokenIds(String(text||''));if(ids.length<=limit)return String(text||'');
  if(limit<5)return '';
  if(keepTail){const head=Math.ceil(limit*.6),tail=Math.max(1,limit-head-3);return pipe.tokenizer.decode(ids.slice(0,head),{skip_special_tokens:true})+' … '+pipe.tokenizer.decode(ids.slice(-tail),{skip_special_tokens:true})}
  return pipe.tokenizer.decode(ids.slice(0,limit),{skip_special_tokens:true})
}
function inputsFor(prompt,messages,compact=false) {
  let chat=Array.isArray(messages)&&messages.length>=2&&messages.length<=8?messages.filter(m=>m&&['system','user','assistant'].includes(m.role)&&typeof m.content==='string').map(m=>({role:m.role,content:m.content.slice(0,m.role==='system'?1800:500)})):[{role:'user',content:prompt}];
  if(!chat.length||chat.at(-1).role!=='user')chat=[{role:'user',content:prompt}];
  const format=m=>pipe.tokenizer.apply_chat_template(m,{tokenize:false,add_generation_prompt:true});
  if(level==='gemma'){
    // Keep the entire current question whenever possible. Do not accumulate a multi-turn KV cache.
    const max=safeProfile||compact?256:416,hasSystem=chat[0].role==='system',system=hasSystem?chat[0].content:'',question=chat.at(-1).content;
    let qBudget=Math.min(tokenIds(question).length,hasSystem?(max>=400?190:130):max-16),sysBudget=Math.max(0,max-qBudget-20),history='';
    if(hasSystem&&!compact&&!safeProfile&&chat.length>=4&&sysBudget>200){const pair=chat.slice(-3,-1);history='\nEarlier chat (not world facts): '+trimTokens(pair.map(x=>x.role+': '+x.content).join(' '),36);sysBudget-=40}
    let formatted='';
    for(let n=0;n<8;n++){
      const q=trimTokens(question,qBudget,true),st=trimTokens(system,sysBudget);
      const content=hasSystem?st+history+'\nFriend: '+q:q;
      formatted=format([{role:'user',content}]);
      const over=tokenIds(formatted).length-max;if(over<=0)break;
      if(history){history='';continue}
      if(sysBudget>80)sysBudget=Math.max(80,sysBudget-over-4);
      else qBudget=Math.max(12,qBudget-over-4);
    }
    const inputs=pipe.tokenizer(formatted,{add_special_tokens:false});
    if(inputs.input_ids.dims.at(-1)>max){disposeInputs(inputs);throw Error('Kontexten är för lång även i kompakt läge')}
    return inputs;
  }
  // Old messages are optional; the system and current user request matter more.
  let formatted=format(chat);
  while(tokenIds(formatted).length>768&&chat.length>2){chat.splice(chat[0].role==='system'?1:0,2);formatted=format(chat)}
  if(tokenIds(formatted).length>768){chat=chat.map(m=>({...m,content:trimTokens(m.content,m.role==='system'?480:220,true)}));formatted=format(chat)}
  return pipe.tokenizer(formatted,{add_special_tokens:false});
}
function disposeInputs(inputs){for(const v of Object.values(inputs||{})){try{v?.dispose?.()}catch{}}}
async function generateText(prompt,task,messages,compact=false) {
  const inputs=inputsFor(prompt,messages,compact);let out=null;
  const creative=['voice','chat','diary','project','thought'].includes(task);
  const options=creative?{do_sample:true,temperature:task==='thought'?.72:.62,top_p:.90,top_k:32,repetition_penalty:1.15}:{do_sample:false,repetition_penalty:1.08};
  const cap=level==='gemma'&&(compact||safeProfile)?Math.min(40,limits[task]||28):limits[task]||28;
  try{
    out=await pipe.model.generate({...inputs,...options,max_new_tokens:cap,return_dict_in_generate:false});
    const generated=Array.from(out.data.slice(inputs.input_ids.dims.at(-1)));
    if(!generated.length) throw Error('Tomt svar');
    return pipe.tokenizer.decode(generated,{skip_special_tokens:true}).trim();
  }finally{try{out?.dispose?.()}catch{}disposeInputs(inputs)}
}
// Constrain a single generated token to the available choices. The model still ranks them,
// but a free-form sentence, invented action or repeated list cannot break the world.
async function generateDecision(prompt,choices) {
  if(!Array.isArray(choices)||choices.length<2||choices.length>6||!LogitsProcessorList)throw Error('Ogiltiga beslutsalternativ');
  const ids=new Map();
  for(let i=0;i<choices.length;i++){
    const letter=String.fromCharCode(65+i);
    for(const text of [letter,' '+letter]){
      const tokens=pipe.tokenizer.encode(text,{add_special_tokens:false});
      if(tokens.length===1)ids.set(Number(tokens[0]),choices[i]);
    }
  }
  if(new Set(ids.values()).size!==choices.length)throw Error('Beslutets bokstäver kan inte kodas');
  const processors=new LogitsProcessorList();
  processors.push((inputIds,logits)=>{
    for(let i=0;i<inputIds.length;i++){
      const data=logits[i].data;
      const allowed=[...ids.keys()].filter(id=>id>=0&&id<data.length);
      const scores=allowed.map(id=>data[id]);
      data.fill(-Infinity);
      allowed.forEach((id,j)=>{data[id]=scores[j]});
    }
    return logits;
  });
  const inputs=inputsFor(prompt);let out;try{
  out=await pipe.model.generate({...inputs,max_new_tokens:1,min_new_tokens:1,do_sample:false,forced_eos_token_id:null,forced_bos_token_id:null,logits_processor:processors,return_dict_in_generate:false});
  const action=ids.get(Number(out.data.at(-1)));
  if(!action)throw Error('Beslutet gav inget giltigt alternativ');
  return action;
  }finally{try{out?.dispose?.()}catch{}disposeInputs(inputs)}
}
self.onmessage=async e=>{
  const {id,type,prompt,task,choices,messages,compact}=e.data||{};
  if(running){self.postMessage({id,error:'AI-motorn är redan upptagen'});return;}
  running=true;
  try {
    await load();
    if(type==='load'){self.postMessage({id,result:true});return;}
    if(type!=='generate'||typeof prompt!=='string'||!prompt.trim())throw Error('Ogiltig förfrågan');
    stage='textgenerering';
    let result;
    if(task==='decision'||task==='choice'){
      // If constrained selection isn't supported by an experimental backend,
      // return free text for the controller to validate rather than disabling the model.
      try{result=await generateDecision(prompt.slice(0,1200),choices)}
      catch(err){if(/device lost|context lost|out of memory|GPUDevice/i.test(String(err?.message||err)))throw err;result=await generateText(prompt.slice(0,1200),'decision',null,true)}
    }else result=await generateText(prompt.slice(0,1800),task,messages,!!compact);
    if(typeof result!=='string'||!result.trim()) throw Error('Tomt svar');
    self.postMessage({id,result:result.trim()});
  } catch(e) { self.postMessage({id,error:stage+' ('+backend+'): '+String(e?.message||e),recoverable:!/(device lost|context lost|destroyed|fatal|out of memory|GPUDevice)/i.test(String(e?.message||e))&&/Tomt svar|Ogiltig förfrågan|Kontexten är för lång|buffer|allocation|failed to allocate|memory|tensor|shape|sequence/i.test(String(e?.message||e))}); }
  finally { running=false; }
};