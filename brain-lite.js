// Mochi 12.5 – bounded English dialogue, one local model, one request at a time.
const level = new URL(self.location.href).searchParams.get('level') || 'light';
const models = {light:'HuggingFaceTB/SmolLM2-135M-Instruct', balanced:'HuggingFaceTB/SmolLM2-360M-Instruct', gemma:'onnx-community/gemma-3-270m-it-ONNX'};
const limits = {decision:8, thought:level==='light'?72:100, project:28, diary:60, test:8, chat:48, voice:level==='light'?56:80};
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
function inputsFor(prompt,messages) {
  let chat=Array.isArray(messages)&&messages.length>=2&&messages.length<=8?messages.filter(m=>m&&['system','user','assistant'].includes(m.role)&&typeof m.content==='string').map(m=>({role:m.role,content:m.content.slice(0,m.role==='system'?2300:500)})):[{role:'user',content:prompt}];
  if(!chat.length||chat.at(-1).role!=='user')chat=[{role:'user',content:prompt}];
  // Gemma templates do not necessarily accept a separate system role.
  if(level==='gemma'&&chat[0].role==='system'){
    let system=chat.shift().content;
    if(chat[0]?.role==='user')chat[0].content=system+'\n\nFriend: '+chat[0].content;
  }
  const formatted=pipe.tokenizer.apply_chat_template(chat,{tokenize:false,add_generation_prompt:true});
  return pipe.tokenizer(formatted,{add_special_tokens:false});
}
async function generateText(prompt,task,messages) {
  const inputs=inputsFor(prompt,messages);
  const creative=['voice','chat','diary','project','thought'].includes(task);
  const options=creative?{do_sample:true,temperature:.68,top_p:.92,top_k:32,repetition_penalty:1.12}:{do_sample:false,repetition_penalty:1.08};
  const out=await pipe.model.generate({...inputs,...options,max_new_tokens:limits[task]||28,return_dict_in_generate:false});

  const generated=Array.from(out.data.slice(inputs.input_ids.dims.at(-1)));
  if(!generated.length) throw Error('Tomt svar');
  return pipe.tokenizer.decode(generated,{skip_special_tokens:true}).trim();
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
  const inputs=inputsFor(prompt);
  const out=await pipe.model.generate({...inputs,max_new_tokens:1,min_new_tokens:1,do_sample:false,forced_eos_token_id:null,forced_bos_token_id:null,logits_processor:processors,return_dict_in_generate:false});
  const action=ids.get(Number(out.data.at(-1)));
  if(!action)throw Error('Beslutet gav inget giltigt alternativ');
  return action;
}
self.onmessage=async e=>{
  const {id,type,prompt,task,choices,messages}=e.data||{};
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
      catch(err){result=await generateText(prompt.slice(0,1200),'decision')}
    }else result=await generateText(prompt.slice(0,1600),task,messages);
    if(typeof result!=='string'||!result.trim()) throw Error('Tomt svar');
    self.postMessage({id,result:result.trim()});
  } catch(e) { self.postMessage({id,error:stage+' ('+backend+'): '+String(e?.message||e),recoverable:/Tomt svar|Ogiltig förfrågan/.test(String(e?.message||e))}); }
  finally { running=false; }
};