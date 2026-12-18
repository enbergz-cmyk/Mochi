/* Mochi's village: small serializable agent simulation, independent of AI/text and frames.
 * A resident's scheduled locations and a recorded event are the only sources of historical facts.
 * Each resident has an independent simulated sleep cycle. Mochi remains the only language-model character. No asynchronous work or network here. */
(function(root){
  'use strict';
  const profiles=Object.freeze({
    otis:Object.freeze({id:'otis',name:'Otis',species:'hedgehog',speciesSv:'igelkott',job:'baker',jobSv:'bagare',arrival:0,home:[13,-5.7],work:[13,-5.35],hobby:[3.1,5.9],interest:'food',temper:'friendly and practical',color:'#9c7358',roof:'#a47750',wall:'#dfbea0',project:'Community tea table',projectSv:'Gemensamt fikabord',gift:'little bread roll'}),
    anya:Object.freeze({id:'anya',name:'Anya',species:'rabbit',speciesSv:'kanin',job:'gardener',jobSv:'trädgårdsmästare',arrival:1,home:[17.7,-5.7],work:[-7.5,6.65],hobby:[-5.3,5.2],interest:'nature',temper:'gentle and curious',color:'#f0e2d4',roof:'#7b9574',wall:'#c8d6b3',project:'Flower bench',projectSv:'Blomsterbänk',gift:'packet of flower seeds'}),
    pip:Object.freeze({id:'pip',name:'Pip',species:'bluebird',speciesSv:'blå fågel',job:'explorer',jobSv:'upptäckare',arrival:2,home:[-17.5,-5.7],work:[-11.4,6.8],hobby:[4.7,6.9],interest:'discovery',temper:'playful and adventurous',color:'#799ab4',roof:'#6f8998',wall:'#b7c8d6',project:'Explorer noticeboard',projectSv:'Upptäckartavla',gift:'polished river pebble'})
  });
  const ids=Object.keys(profiles),clamp=(n,a=0,b=100)=>Math.max(a,Math.min(b,n)),safeInt=(x,fallback=0)=>Number.isFinite(x)?Math.max(0,Math.floor(x)):fallback;
  function hash(t){let h=2166136261;for(const c of String(t))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
  const tickId=s=>s.day*24+s.hour;
  const stamp=s=>({day:s.day,hour:s.hour});
  function village(s){
    if(!s.village||s.village.version!==1||!s.village.residents||!Array.isArray(s.village.events)||!Array.isArray(s.village.completed)||!Array.isArray(s.village.gifts)){
      s.village={version:1,startDay:s.day,residents:{},events:[],completed:[],gifts:[],socialNeed:72,meetings:0,projectsDone:0,eventSeq:0,values:{kindness:60,curiosity:60,creativity:65,independence:65},activeProject:null,meeting:null};
    }
    const v=s.village;
    for(const k of ['meetings','projectsDone','eventSeq'])v[k]=safeInt(v[k]);
    v.socialNeed=Number.isFinite(v.socialNeed)?clamp(v.socialNeed):72;
    if(!v.values)v.values={kindness:60,curiosity:60,creativity:65,independence:65};
    for(const [k,val] of Object.entries({kindness:60,curiosity:60,creativity:65,independence:65}))v.values[k]=Number.isFinite(v.values[k])?clamp(v.values[k]):val;
    if(!Number.isFinite(v.startDay))v.startDay=s.day;
    return v
  }
  function record(s,type,id,text,sv,emit){
    const v=village(s),e={id:++v.eventSeq,type,partner:id||null,text,sv,...stamp(s)};
    v.events.push(e);if(v.events.length>160)v.events.shift();
    if(emit)emit(e);return e
  }
  function schedule(s,id,random=Math.random){
    const p=profiles[id],n=village(s).residents[id],h=s.hour,weather=s.life?.daily?.weather;
    if(n&&root.MochiRhythm?.isSleeping(s,id))return {activity:'sleeping at home',activitySv:'Sover hemma',loc:p.home};
    // Work and hobbies are preferences, not wake/sleep schedules.
    const energy=n?.energy??88,daylight=(1+Math.cos((h-13)*Math.PI/12))/2,roll=random();
    if(energy<32||roll<.12)return {activity:'resting at home',activitySv:'Vilar hemma',loc:p.home};
    if(roll<.25+daylight*.38){
      const labels={otis:['baking bread','Bakar bröd'],anya:['tending flowers','Sköter blommor'],pip:['exploring the outskirts','Utforskar omgivningen']};
      return {activity:labels[id][0],activitySv:labels[id][1],loc:weather==='rain'&&id==='pip'?p.home:p.work}
    }
    if(roll<.77)return {activity:'taking a break at the square',activitySv:'Tar paus på torget',loc:[3.25+ids.indexOf(id)*1.15,5.9]};
    return {activity:'enjoying free time',activitySv:'Har fritid',loc:p.hobby}
  }
  function arrivals(s,emit){
    const v=village(s);
    for(const id of ids){
      const p=profiles[id];if(s.day<v.startDay+p.arrival||v.residents[id])continue;
      v.residents[id]={id,arrived:s.day,affinity:20,visits:0,metDay:null,lastMeeting:null,interests:0,gifts:0,...schedule(s,id)};
      record(s,'arrival',id,p.name+' moved into the village.',p.name+' flyttade in i byn.',emit);
    }
    return v
  }
  function migrate(s,emit){
    const v=arrivals(s,emit);
    for(const id of ids){const n=v.residents[id];if(!n)continue;const p=profiles[id];
      n.affinity=Number.isFinite(n.affinity)?clamp(n.affinity):20;n.visits=safeInt(n.visits);
      n.gifts=safeInt(n.gifts);n.interests=safeInt(n.interests);
      if(!Number.isFinite(n.energy))n.energy=88;if(root.MochiRhythm)root.MochiRhythm.data(s,id);
      if(!Array.isArray(n.loc)||n.loc.length!==2||!n.loc.every(Number.isFinite))Object.assign(n,schedule(s,id));
    }
    return v
  }
  function residents(s){const v=village(s);return ids.filter(id=>v.residents[id]).map(id=>({...v.residents[id],...profiles[id]}))}
  function available(s,id){
    const n=village(s).residents[id];return !!n&&!root.MochiRhythm?.isSleeping(s,id)&&(n.energy??88)>=30&&n.lastMeeting!==tickId(s);
  }
  function options(s){const v=village(s);return ids.filter(id=>available(s,id)).map(id=>({id,score:10+(100-v.residents[id].affinity)*.05+Math.min(16,(tickId(s)-(v.residents[id].lastMeeting??tickId(s)-48))/4)+(profiles[id].interest==='nature'?(s.personality.curiosity||60)/15:profiles[id].interest==='discovery'?(s.personality.courage||50)/15:3)}))}
  function tick(s,emit,random=Math.random){
    const v=arrivals(s,emit);if(v.meeting&&v.meeting.at!==tickId(s))v.meeting=null;
    v.socialNeed=clamp(v.socialNeed+(!root.MochiRhythm?.isSleeping(s)?-2:.5));
    for(const id of ids){const n=v.residents[id];if(!n)continue;if(!Number.isFinite(n.energy))n.energy=88;const rest=root.MochiRhythm?.step(s,id,{random});Object.assign(n,schedule(s,id,random));if(!rest?.sleeping&&n.activity==='resting at home')n.energy=Math.min(100,n.energy+10);
      // Familiarity softens only very slowly; a day offline cannot erase a friendship.
      if(s.hour===0&&n.lastMeeting!=null&&tickId(s)-n.lastMeeting>168)n.affinity=Math.max(20,n.affinity-.15);
    }
    if(v.activeProject&&s.day-v.activeProject.start>16){
      const p=v.activeProject;
      record(s,'paused',p.partner,'Put '+p.title+' on hold.','Pausade projektet '+p.title+'.',emit);
      v.activeProject=null
    }
    return v
  }
  function choosePartner(s,random=Math.random){
    return options(s).map(o=>({...o,score:o.score+random()*15})).sort((a,b)=>b.score-a.score)[0]?.id||null
  }
  function gift(s,id,emit){
    const v=village(s),n=v.residents[id],p=profiles[id];
    if(n.gifts>0||v.gifts.some(g=>g.partner===id))return;
    n.gifts++;v.gifts.push({partner:id,name:p.gift,day:s.day});v.gifts=v.gifts.slice(-12);
    record(s,'gift',id,p.name+' gave me a '+p.gift+'.',p.name+' gav Mochi en liten gåva: '+p.gift+'.',emit)
  }
  function startProject(s,id,emit){
    const v=village(s),n=v.residents[id],p=profiles[id];
    if(v.activeProject||v.completed.some(x=>x.partner===id)||n.visits<2||n.affinity<32)return false;
    v.activeProject={partner:id,title:p.project,titleSv:p.projectSv,progress:0,total:3,start:s.day};
    record(s,'project-start',id,'Agreed with '+p.name+' to build a '+p.project.toLowerCase()+'.','Mochi och '+p.name+' planerade '+p.projectSv+'.',emit);return true
  }
  function meet(s,emit,{partner=null,random=Math.random}={}){
    const v=village(s),id=partner===null?choosePartner(s,random):available(s,partner)?partner:null;if(!id)return null;
    const n=v.residents[id],p=profiles[id],first=n.visits===0;
    const topics={otis:['recipes','the village café','a picnic'],anya:['flowers','the pond','garden colours'],pip:['the forest','unexplored paths','the stars']};
    const topic=topics[id][hash(s.day+':'+s.hour+':'+n.visits)%3];
    // Actual first meeting, neutral conversation or a small difference of opinion.
    const disagree=!first&&n.visits>2&&random()<.12;
    n.visits++;n.metDay??=s.day;n.lastMeeting=tickId(s);n.interests++;
    n.affinity=clamp(n.affinity+(first?7:disagree?-3:5));
    v.meetings++;v.socialNeed=clamp(v.socialNeed+23);
    v.meeting={partner:id,at:tickId(s),topic,kind:disagree?'different-opinions':first?'introduction':'conversation'};
    n.activity=first?'meeting Mochi':disagree?'discussing different ideas with Mochi':'chatting with Mochi';
    n.activitySv=first?'Träffar Mochi':disagree?'Diskuterar med Mochi':'Pratar med Mochi';n.loc=[5.55,6.15];
    record(s,'meeting',id,first?'Met '+p.name+' for the first time at the square.':disagree?'Talked with '+p.name+' about '+topic+' and disagreed a little.':'Talked with '+p.name+' about '+topic+' at the square.',first?'Mochi träffade '+p.name+' för första gången.':disagree?'Mochi och '+p.name+' tyckte lite olika om '+topic+'.':'Mochi och '+p.name+' pratade om '+topic+'.',emit);
    if(!disagree&&n.visits>=3&&n.affinity>=36)gift(s,id,emit);
    if(!disagree&&n.visits>=2)startProject(s,id,emit);
    return {id,name:p.name,disagree,first,topic}
  }
  function collaborate(s,emit){
    const v=village(s),p=v.activeProject;if(!p||!available(s,p.partner))return null;
    const n=v.residents[p.partner],profile=profiles[p.partner];
    n.lastMeeting=tickId(s);n.affinity=clamp(n.affinity+4);v.socialNeed=clamp(v.socialNeed+15);p.progress++;
    v.meeting={partner:p.partner,at:tickId(s),topic:p.title,kind:'project'};
    n.loc=[5.55,6.15];n.activity='working with Mochi';n.activitySv='Bygger med Mochi';
    if(p.progress>=p.total){
      const done={partner:p.partner,title:p.title,titleSv:p.titleSv,day:s.day};v.completed.push(done);v.projectsDone++;
      record(s,'project-done',p.partner,'Finished the '+p.title.toLowerCase()+' with '+profile.name+'.','Mochi och '+profile.name+' färdigställde '+p.titleSv+'.',emit);
      v.activeProject=null;return {...done,done:true,name:profile.name}
    }
    record(s,'project-work',p.partner,'Worked on '+p.title.toLowerCase()+' with '+profile.name+'.','Mochi och '+profile.name+' arbetade på '+p.titleSv+'.',emit);
    return {...p,done:false,name:profile.name}
  }
  function updateValues(s,action){
    const v=village(s),key={social:'kindness',collaborate:'kindness',pet:'kindness',art:'creativity',invent:'creativity',explore:'curiosity',garden:'curiosity',read:'curiosity',reflect:'independence',work:'independence'}[action];
    if(!key)return;
    const bases={kindness:60,curiosity:60,creativity:65,independence:65};
    for(const k of Object.keys(bases))v.values[k]=clamp(v.values[k]+(k===key? .38:(bases[k]-v.values[k])*.002),20,95)
  }
  function relation(n){return !n.visits?'not yet met':n.affinity>=75?'close friend':n.affinity>=48?'friend':'acquaintance'}
  function proof(s,id){const n=village(s).residents[id];return n?profiles[id].name+' ('+profiles[id].job+'), '+relation(n)+', '+n.visits+' meetings.':profiles[id].name+' has not moved in yet.'}
  function context(s,message='',compact=false){
    const v=village(s),named=ids.find(id=>new RegExp('\\b'+profiles[id].name+'\\b','i').test(message));
    const roster=named?proof(s,named):residents(s).map(n=>n.name+': '+relation(n)).join(', ')||'none';
    const socialQuestion=named||/\b(friend|friends|neighbor|neighbors|neighbours|granne|grannar|vänner|project|projekt|meet|träffa|gift|present)\b/i.test(message);
    const recent=v.events.filter(e=>e.type!=='arrival'&&(!named||e.partner===named)).at(-1);
    const project=v.activeProject?'Joint plan: '+v.activeProject.title+' '+v.activeProject.progress+'/'+v.activeProject.total+'.':'';
    return 'Real neighbors: '+roster+'. '+(recent&&(!compact||socialQuestion)?'Recorded: '+recent.text+' ':'')+(!compact?project:'')
  }
  function named(s,message){
    const id=ids.find(id=>new RegExp('\\b'+profiles[id].name+'\\b','i').test(message));if(!id)return null;
    return {profile:profiles[id],resident:village(s).residents[id]||null}
  }
  function scene(s){
    const v=village(s);return {residents:residents(s).map(n=>({id:n.id,name:n.name,species:n.species,x:n.loc[0],z:n.loc[1],activity:n.activity,home:n.home})),completed:v.completed.map(x=>x.partner),gifts:v.gifts.map(x=>x.partner)}
  }
  root.MochiVillage={profiles,ids,village,migrate,tick,residents,available,options,meet,collaborate,updateValues,relation,context,named,scene,proof};
})(typeof window==='undefined'?globalThis:window);
