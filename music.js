/* Original short melodies: deterministic scores, local PCM synthesis only on playback/export. */
(function(root){
  'use strict';
  const styles={
    cozy:{label:'Mysig',bpm:92,scale:[0,2,4,7,9],instrument:'music box',sv:'speldosa',base:60},
    playful:{label:'Lekfull',bpm:118,scale:[0,2,4,7,9],instrument:'marimba',sv:'marimba',base:62},
    dreamy:{label:'Drömsk',bpm:80,scale:[0,2,3,7,10],instrument:'soft flute',sv:'mjuk flöjt',base:60},
    adventurous:{label:'Äventyrlig',bpm:108,scale:[0,2,4,5,7,9,11],instrument:'pluck',sv:'plockade strängar',base:60}
  };
  const names={cozy:['Tea at the Window','Little Lantern','Miso at Home','A Quiet Morning'],playful:['Puddle Steps','Tiny Duck Dance','A Happy Waddle','Sunshine on the Square'],dreamy:['Moon on the Pond','Rain on the Roof','Clouds Like Feathers','A Pocket Full of Stars'],adventurous:['Beyond the Garden','The Winding Path','A New Horizon','Little Broken Compass']};
  function hash(t){let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
  function rng(seed){let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
  const int=(v,d=0)=>Number.isSafeInteger(v)&&v>=0?v:d;
  function state(s){
    if(!s.music||s.music.version!==1||!Array.isArray(s.music.tracks))s.music={version:1,serial:0,tracks:[],lastDay:null,lastHour:null,today:0,next:null};
    const m=s.music;m.serial=int(m.serial);m.today=int(m.today);return m
  }
  function validTitle(v){return typeof v==='string'&&v.trim().length>=2&&v.trim().length<=65&&/[a-z]{2}/i.test(v)&&!/[<>\n\r]/.test(v)&&!/(challenge|instruction|answer the question|as an ai)/i.test(v)}
  function plan(title,style,source='AI',notes=''){
    if(!validTitle(title))return null;
    const k=String(style||'').toLowerCase().trim();
    const motif=Array.isArray(notes)?notes.map(Number):String(notes||'').trim().split(/[ ,]+/).map(Number);
    return {title:title.trim(),style:Object.hasOwn(styles,k)?k:null,source:source==='AI'?'AI':'simulation',motif:motif.length===5&&motif.every(v=>Number.isInteger(v)&&v>=1&&v<=5)?motif:null}
  }
  function eligible(s){const m=state(s);return (m.lastDay!==s.day||m.today<2)&&(m.lastDay!==s.day||m.lastHour!==s.hour)}
  function chooseStyle(s,random){
    const weather=s.life?.daily?.weather,p=s.personality||{};
    const list=weather==='rain'||weather==='snow'?['dreamy','cozy','dreamy']:s.hour>=18?['dreamy','cozy','cozy']:p.mood>12?['playful','playful','adventurous']:p.courage>70?['adventurous','cozy','playful']:['cozy','playful','adventurous','dreamy'];
    return list[Math.floor(random()*list.length)]
  }
  function compose(s,emit,random=Math.random){
    if(!eligible(s))return null;
    const m=state(s),p=m.next&&plan(m.next.title,m.next.style,m.next.source,m.next.motif);m.next=null;
    const style=p?.style||chooseStyle(s,random),seed=hash((s.life?.seed||1)+':'+s.day+':'+s.hour+':'+(m.serial+1)+':'+Math.floor(random()*1e8));
    let title=p?.title||names[style][seed%names[style].length];
    if(m.tracks.some(t=>t.title===title))title=title+' '+(m.serial+1);
    const t={id:'song-'+(++m.serial),title,style,seed,day:s.day,hour:s.hour,source:p?.source||'simulation',motif:p?.motif||null,favorite:false};
    m.tracks.push(t);while(m.tracks.length>120){let i=m.tracks.findIndex(x=>!x.favorite);m.tracks.splice(i<0?0:i,1)}
    m.today=m.lastDay===s.day?m.today+1:1;m.lastDay=s.day;m.lastHour=s.hour;
    if(emit)emit(t);return t
  }
  // 4 bars, two related two-bar phrases; cadences and small rhythmic variations.
  function score(t){
    const style=Object.hasOwn(styles,t.style)?styles[t.style]:styles.cozy,r=rng(t.seed),beat=60/style.bpm,notes=[],scale=style.scale;
    const root=style.base+(t.seed%3===0?2:0),degree=d=>root+scale[((d%scale.length)+scale.length)%scale.length]+12*Math.floor(d/scale.length);
    const patterns=[[1,.5,.5,1,1],[.5,.5,1,1,1],[1,1,.5,.5,1],[1.5,.5,1,1]];
    let d=0,time=0;
    const motif=[];for(let i=0;i<5;i++){if(i)d=Math.max(0,Math.min(scale.length-1,d+[-2,-1,1,2][Math.floor(r()*4)]));motif.push(d)}
    if(Array.isArray(t.motif)&&t.motif.length===5&&t.motif.every(v=>Number.isInteger(v)&&v>=1&&v<=5))for(let i=0;i<5;i++)motif[i]=t.motif[i]-1;
    d=motif.at(-1);
    const rhythm=patterns[Math.floor(r()*patterns.length)];
    for(let bar=0;bar<4;bar++){
      const durations=bar===3?[1,.5,.5,2]:bar===0||bar===2?rhythm:patterns[Math.floor(r()*patterns.length)];
      const bass=bar===0||bar===3?0:bar===1?scale.length>5?3:2:1;
      notes.push({at:time,duration:3.75*beat,midi:degree(bass)-12,gain:.21,voice:'bass'});
      for(let j=0;j<durations.length;j++){
        const length=durations[j];let n=bar===0?motif[j]:bar===2?Math.max(0,Math.min(scale.length,motif[j]+(j%2?1:0))):Math.max(0,Math.min(scale.length,d+[-2,-1,1,2][Math.floor(r()*4)]));
        if(bar===3&&j===durations.length-1)n=0;
        d=n;notes.push({at:time,duration:length*beat*(bar===3&&j===durations.length-1?.97:.88),midi:degree(n)+12,gain:.68,voice:'lead'});time+=length*beat;
      }
    }
    return {notes,duration:time+.28,instrument:style.instrument,bpm:style.bpm}
  }
  function wav(t,rate=16000){
    const sc=score(t),count=Math.ceil(sc.duration*rate),samples=new Float32Array(count),tau=2*Math.PI;
    for(const n of sc.notes){const f=440*2**((n.midi-69)/12),start=Math.round(n.at*rate),len=Math.min(count-start,Math.ceil(n.duration*rate));
      for(let i=0;i<len;i++){const sec=i/rate,x=tau*f*sec,v=n.voice==='bass'?Math.sin(x):sc.instrument==='music box'?Math.sin(x)+.21*Math.sin(2*x)+.07*Math.sin(4*x):sc.instrument==='marimba'?Math.sin(x)+.25*Math.sin(3*x)*Math.exp(-sec*10):sc.instrument==='soft flute'?Math.sin(x+.035*Math.sin(tau*5*sec))+.085*Math.sin(2*x):Math.sin(x)+.20*Math.sin(2*x)+.12*Math.sin(3*x);
        const attack=Math.min(1,sec/.025),release=Math.min(1,(len-i)/(rate*.085)),decay=n.voice==='bass'?.65:sc.instrument==='soft flute'?1:Math.exp(-sec*(sc.instrument==='marimba'?3.4:1.55));
        samples[start+i]+=v*attack*release*decay*n.gain*.48;
      }
    }
    const buf=new ArrayBuffer(44+count*2),view=new DataView(buf),str=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i))};
    str(0,'RIFF');view.setUint32(4,36+count*2,true);str(8,'WAVE');str(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,count*2,true);
    for(let i=0;i<count;i++)view.setInt16(44+i*2,Math.round(Math.max(-.95,Math.min(.95,samples[i]))*32767),true);
    return buf
  }
  root.MochiMusic={styles,state,eligible,plan,compose,score,wav};
})(typeof window==='undefined'?globalThis:window);
