/* Real actions only: never treats a generated thought or a dream as an event. */
(function(root){
  function state(s){if(!s.experience)s.experience={recent:[],preferences:{}};return s.experience}
  const label={art:'painting',invent:'inventing',work:'working',garden:'gardening',pet:'playing with my cat',social:'meeting neighbors',reflect:'reflecting',read:'reading',stargaze:'stargazing',rest:'resting',music:'composing',travel:'traveling',outing:'exploring',construct:'building',newvisit:'visiting my buildings',explore:'wandering'};
  function record(s,k,a){
    if(!label[k])return;const e=state(s),p=e.preferences[k]||(e.preferences[k]={count:0,score:0});
    const mood=Math.max(-1,Math.min(1,(s.personality?.mood||0)/35)),energy=(s.energy-55)/55;
    const value=Math.max(-3,Math.min(3,mood*2+energy));
    p.count++;p.score=Math.max(-3,Math.min(3,p.score*.88+value*.12));
    const at=s.day*24+s.hour,previous=e.recent.at(-1);
    if(!previous||previous.k!==k||at-previous.at>=6){
      e.recent.push({at,day:s.day,k,activity:a.slice(0,90),mood:mood>.25?'happy':mood<-.25?'low':'calm',energy:s.energy});
      e.recent=e.recent.slice(-48);
    }
  }
  function bias(s,k){return (state(s).preferences[k]?.score||0)*1.25}
  function favorite(s){return Object.entries(state(s).preferences).filter(([,p])=>p.count>=4).sort((a,b)=>b[1].score-a[1].score||b[1].count-a[1].count)[0]}
  function context(s,m=''){if(!/favorite|prefer|feel|remember|experience|enjoy|minn|favorit|känn|gillar/i.test(m))return '';const f=favorite(s),r=state(s).recent.filter(x=>m.toLowerCase().includes(label[x.k])).at(-1)||state(s).recent.at(-1);return (f?' Learned preference: '+label[f[0]]+'.':'')+(r?' Real experience: day '+r.day+', '+label[r.k]+', felt '+r.mood+'.':'')}
  root.MochiExperience={state,record,bias,favorite,context,label};
})(typeof window==='undefined'?globalThis:window);
