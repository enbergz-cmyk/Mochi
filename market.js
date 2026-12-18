/* Village microeconomy: virtual coins only. Existing artwork/music stays with Mochi.
 * One hour = one business action. Explicit material/coin checks; bounded inventory and ledger. */
(function(root){
  'use strict';
  const costs={open:8,wood:3,reserve:30};
  const goods={print:{label:'Konsttryck',price:5,cost:1},record:{label:'Musikkopia',price:4,cost:1},craft:{label:'Träprydnad',price:6,cost:2}};
  const names={otis:'Otis',anya:'Anya',pip:'Pip'},pref={otis:['craft','record','print'],anya:['print','craft','record'],pip:['record','print','craft']};
  const slot=s=>s.day*24+s.hour,available=(s,id)=>!!s.village?.residents?.[id]&&!root.MochiRhythm?.isSleeping(s,id)&&(s.village.residents[id].energy??88)>=30&&s.hour>=12&&s.hour<19;
  function state(s){
    if(!s.market||s.market.version!==1||!Array.isArray(s.market.stock)||!Array.isArray(s.market.ledger))s.market={version:1,opened:null,stock:[],ledger:[],serial:0,spent:0,revenue:0,sold:0,made:0,last:null,day:null,budgets:{},listed:[],customer:null};
    return s.market
  }
  function day(s){const m=state(s);if(m.day!==s.day){m.day=s.day;m.budgets={otis:8,anya:8,pip:8}}if(m.customer?.at!==slot(s))m.customer=null;return m}
  function log(s,type,sv,text,emit,amount=0){const m=state(s),e={id:++m.serial,type,sv,text,day:s.day,hour:s.hour,amount};m.ledger.push(e);m.ledger=m.ledger.slice(-100);if(emit)emit(e);return e}
  function canOpen(s){const m=state(s);return !m.opened&&s.money>=costs.open+costs.reserve&&s.wood>=costs.wood&&s.hour>=8&&s.hour<20}
  function sources(s){
    const m=state(s),list=[];
    for(const p of (s.paintings||[]).slice(-12).reverse())if(!m.listed.includes('print:'+p.id))list.push({kind:'print',ref:'print:'+p.id,title:p.title});
    for(const t of (s.music?.tracks||[]).slice(-12).reverse())if(!m.listed.includes('record:'+t.id))list.push({kind:'record',ref:'record:'+t.id,title:t.title});
    return list
  }
  function canStock(s){const m=state(s);return !!m.opened&&m.stock.length<6&&s.hour>=8&&s.hour<20&&s.wood>=1&&(sources(s).length>0||s.wood>=2)}
  function clients(s){const m=day(s);return Object.keys(names).filter(id=>available(s,id)&&m.budgets[id]>=4&&m.stock.some(i=>i.price<=m.budgets[id]))}
  function canSell(s){const m=state(s);return !!m.opened&&m.stock.length>0&&clients(s).length>0}
  function choices(s){const m=state(s);if(m.last===slot(s))return [];return [...(canOpen(s)?['shopopen']:[]),...(canStock(s)?['shopstock']:[]),...(canSell(s)?['shopsell']:[])]}
  function act(s,action,emit,random=Math.random){
    const m=day(s);if(!choices(s).includes(action))return null;
    m.last=slot(s);
    if(action==='shopopen'){
      s.money-=costs.open;s.wood-=costs.wood;m.spent+=costs.open;m.opened={day:s.day};
      log(s,'open','Öppnade Mochis lilla butik (8 ankmynt, 3 trä)','Opened my little shop.',emit,-costs.open);return 'Öppnar sin lilla butik'
    }
    if(action==='shopstock'){
      const opts=sources(s).filter(x=>goods[x.kind].cost<=s.wood);if(s.wood>=2)opts.push({kind:'craft',ref:null,title:['Tiny wooden duck','Little flower charm','Pocket star','Miniature boat'][m.made%4]});
      if(!opts.length)return null;
      const item=opts[Math.floor(random()*opts.length)],g=goods[item.kind];s.wood-=g.cost;m.made++;m.stock.push({...item,id:'goods-'+m.made,price:g.price});
      if(item.ref){m.listed.push(item.ref);m.listed=m.listed.filter(ref=>m.stock.some(i=>i.ref===ref)||(s.paintings||[]).some(p=>'print:'+p.id===ref)||(s.music?.tracks||[]).some(t=>'record:'+t.id===ref))}
      log(s,'stock','Tillverkade '+g.label.toLowerCase()+': '+item.title,'Made a '+g.label+' for my shop: '+item.title+'.',emit);return 'Tillverkar varor i butiken'
    }
    const ids=clients(s);if(!ids.length)return null;
    const id=ids[Math.floor(random()*ids.length)],items=m.stock.filter(i=>i.price<=m.budgets[id]).sort((a,b)=>pref[id].indexOf(a.kind)-pref[id].indexOf(b.kind));const item=items[0];if(!item)return null;
    m.budgets[id]-=item.price;s.money+=item.price;m.revenue+=item.price;m.sold++;m.stock=m.stock.filter(i=>i.id!==item.id);
    m.customer={id,at:slot(s),title:item.title};const n=s.village.residents[id];n.loc=[24,-3.65];n.activity='visiting Mochi’s shop';n.activitySv='Handlar hos Mochi';
    log(s,'sale',names[id]+' köpte '+item.title+' för '+item.price+' ankmynt',names[id]+' bought '+item.title+' for '+item.price+' duck coins.',emit,item.price);
    return 'Säljer en vara till '+names[id]
  }
  function scene(s){const m=state(s);return {open:!!m.opened,stock:m.stock.map(i=>i.kind)}}
  root.MochiMarket={state,day,choices,act,scene,goods,costs};
})(typeof window==='undefined'?globalThis:window);
