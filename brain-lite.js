// Mochi 12.4 – one local model, one request at a time.
const level = new URL(self.location.href).searchParams.get('level') || 'light';
const models = {light:'HuggingFaceTB/SmolLM2-135M-Instruct', balanced:'HuggingFaceTB/SmolLM2-360M-Instruct', gemma:'onnx-community/gemma-3-270m-it-ONNX'};
const limits = {decision:8, project:28, diary:48, test:12, chat:48, voice:36};
let pipe, loading, stage='AI-bibliotek', backend='wasm', running=false, lastProgress=0;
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
    const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@'+(level==='gemma'?'4.3.2':'3.7.2'));
    env.allowLocalModels=false;
    env.useBrowserCache=level!=='gemma';
    if(env.backends?.onnx?.wasm) env.backends.onnx.wasm.numThreads=1;
    stage='modellstart';
    if(level==='gemma' && self.navigator?.gpu) {
      try { if(await navigator.gpu.requestAdapter()) backend='webgpu'; } catch {}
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
self.onmessage=async e=>{
  const {id,type,prompt,task}=e.data||{};
  if(running){self.postMessage({id,error:'AI-motorn är redan upptagen'});return;}
  running=true;
  try {
    await load();
    if(type==='load'){self.postMessage({id,result:true});return;}
    if(type!=='generate'||typeof prompt!=='string'||!prompt.trim())throw Error('Ogiltig förfrågan');
    stage='textgenerering';
    const out=await pipe([{role:'user',content:prompt.slice(0,2000)}],{
      max_new_tokens:limits[task]||36, do_sample:false, return_full_text:false,
      repetition_penalty:1.08
    });
    let result=out?.[0]?.generated_text;
    if(Array.isArray(result)) result=result.at(-1)?.content;
    if(typeof result!=='string'||!result.trim()) throw Error('Tomt svar');
    self.postMessage({id,result:result.trim()});
  } catch(e) { self.postMessage({id,error:stage+' ('+backend+'): '+String(e?.message||e)}); }
  finally { running=false; }
};