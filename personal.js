import {concepts,makeQuery} from './discovery.js';
import {match} from './atlas.js';
import {day} from './orbits.js';

const key=n=>n.id.toLowerCase();
const compact=n=>[n.meta?.pushed||'',n.stars,n.forks,!!n.archived,n.lang||''];
export const dateText=value=>value&&Number.isFinite(new Date(value).valueOf())?day(value).replaceAll('-','/'):'';
export function compare(n,previous){
  if(!previous)return null;
  const [pushed,stars,forks,archived,lang]=previous;
  const update=!!pushed&&Date.parse(n.meta?.pushed)>Date.parse(pushed);
  const list=[];
  if(update)list.push('新推送 '+dateText(n.meta.pushed));
  if(archived!==!!n.archived)list.push(n.archived?'已归档':'已解除归档');
  if(lang&&n.lang&&lang!==n.lang)list.push(lang+' → '+n.lang);
  const substantive=list.length>0;
  for(const [label,delta] of [['Star',n.stars-stars],['Fork',n.forks-forks]]){
    if(delta)list.push(label+' '+(delta>0?'+':'')+delta.toLocaleString('zh-CN'));
  }
  return list.length?{list,substantive,update,pushed}:null;
}
// Keep the baseline from BEFORE the first unread change, including across reloads.
export function reconcile(nodes,stamp,old={},partial=false){
  const known=new Map(old.known),pending=new Map(old.pending);
  const next=partial?new Map(known):new Map(),alerts=partial?new Map(pending):new Map();
  for(const n of nodes){
    const id=key(n),before=known.get(id);
    next.set(id,compact(n));
    const origin=pending.get(id)||before&&[old.stamp,before];
    const diff=origin&&compare(n,origin[1]);
    if(diff?.substantive)alerts.set(id,origin);
    else alerts.delete(id);
  }
  return {stamp,known:[...next],pending:[...alerts]};
}
export function textDiff(first,last){
  if(!first?.sections?.length||!last?.sections?.length)return null;
  const paragraphs=doc=>doc.sections.flatMap(s=>s.lines.map(line=>line.replace(/\s+/g,' ').trim()).filter(Boolean));
  const a=new Set(paragraphs(first)),b=new Set(paragraphs(last));
  const added=[...b].filter(s=>!a.has(s)),removed=[...a].filter(s=>!b.has(s));
  return {added,removed,from:first.stamp,to:last.stamp};
}
export function libraryFor(storage,login,{file=false}={}){
  const prefix='sidera-personal-v9/'+(file?'file/':'git/')+login.toLowerCase()+'/';
  const load=(name,fallback)=>{
    try{return JSON.parse(storage.getItem(prefix+name))??fallback}catch{return fallback}
  };
  const write=(name,value)=>{
    try{storage.setItem(prefix+name,JSON.stringify(value));return true}catch{return false}
  };
  const asPairs=v=>Array.isArray(v)?v.filter(item=>Array.isArray(item)&&item.length===2):[];
  let index=load('changes',{});
  if(!Array.isArray(index.known)||!Array.isArray(index.pending))index={};
  let pending=new Map(asPairs(index.pending));
  let notes=new Map(asPairs(load('notes',[]))),groups=load('groups',[]),reading=new Map(asPairs(load('reading',[])));
  if(!Array.isArray(groups))groups=[];
  let changed=false;
  const persist=()=>{index.pending=[...pending];changed=!write('changes',index)};
  return {
    get notes(){return notes}, get groups(){return groups}, get unsaved(){return changed},
    attach(nodes,state){
      const stamp=+new Date(state.stamp);
      if(file||state.file||state.single||state.demo||!stamp||stamp<index.stamp)return;
      if(!index.stamp||stamp>index.stamp){
        index=reconcile(nodes,stamp,index,!!state.page);
        pending=new Map(index.pending);
        persist();
      }
      for(const n of nodes){
        const old=pending.get(key(n));
        const diff=old&&compare(n,old[1]);
        if(diff?.substantive)n.change={...diff,since:old[0]};
      }
    },
    read(n,remember){
      const id=key(n),old=remember&&reading.get(id);
      const diff=old&&compare(n,old[1]);
      const result=diff?{...diff,since:old[0],read:true}:n.change;
      if(remember){
        reading.delete(id);reading.set(id,[Date.now(),compact(n)]);
        if(reading.size>250)reading.delete(reading.keys().next().value);
        if(!write('reading',[...reading]))changed=true;
      }
      if(pending.delete(id)){delete n.change;persist()}
      return result;
    },
    clearRead(){
      reading.clear();return write('reading',[]);
    },
    note(n){return notes.get(key(n))?.text||''},
    setNote(n,text){
      const next=new Map(notes);
      if(text.trim())next.set(key(n),{id:n.id,text,at:Date.now()});
      else next.delete(key(n));
      if(!write('notes',[...next]))return false;
      notes=next;return true;
    },
    setGroups(next){
      if(!write('groups',next))return false;
      groups=next;return true;
    }
  };
}

export function themes(n){
  const terms=concepts(n);
  return terms.some(t=>['编程助手','智能体','大模型','机器学习'].includes(t))||
    /(?:^|[^a-z0-9])(?:ai|gpt|chatgpt|rag|llms?)(?=[^a-z0-9]|$)|人工智能/i.test([n.name,n.desc,...n.topics].join(' '))?
    ['AI',...terms]:terms;
}
function tally(rows,fields){
  const totals=new Map();
  for(const n of rows)for(const k of fields(n))if(k)totals.set(k,1+(totals.get(k)||0));
  return [...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
export function portrait(nodes){
  const dated=nodes.filter(n=>n.day).sort((a,b)=>a.day.localeCompare(b.day));
  const months=tally(dated,n=>[n.day.slice(0,7)]);
  const topics=tally(nodes,themes),langs=tally(nodes,n=>[n.lang]);
  const size=Math.min(30,Math.floor(dated.length/2));
  const first=dated[0]?.day,last=dated.at(-1)?.day;
  let trend=null;
  if(size>=2&&dated[size-1].day<dated[dated.length-size].day){
    const earlier=dated.slice(0,size),later=dated.slice(-size);
    for(const [label,field] of [['主题',themes],['语言',n=>[n.lang]]]){
      const old=new Map(tally(earlier,field));
      const gains=tally(later,field).map(([topic,count])=>({topic,count,before:old.get(topic)||0}))
        .sort((a,b)=>(b.count-b.before)-(a.count-a.before));
      const winner=gains[0];
      if(winner&&winner.count>winner.before){trend={...winner,label,size};break}
    }
  }
  return {dated,first,last,months,topics,langs,trend};
}
export function itinerary(nodes,options={}){
  const {type='mix',value='',limit=5,read=[],later=[],members=[],notes=[]}=options;
  const recent=new Set(read),saved=new Set(later),marked=new Set(notes);
  const weight=new Map();
  for(const n of new Set([...read,...later,...notes]))for(const t of themes(n))weight.set(t,1+(weight.get(t)||0));
  const query=makeQuery(value),pool=type==='group'?members.slice():nodes.filter(n=>{
    switch(type){
      case 'changed':return !!n.change;
      case 'later':return saved.has(n);
      case 'topic':return themes(n).includes(value);
      case 'lang':return n.lang===value;
      case 'search':return value.trim()&&query(n,match);
      default:return true;
    }
  });
  const tags=new Map(pool.map(n=>[n,themes(n)]));
  // Blend interests with variety. A hand-drawn path always keeps its original order.
  const seen=new Set(),owners=new Set(),route=[];
  const score=n=>Math.max(0,...tags.get(n).map(t=>Math.min(5,weight.get(t)||0)))+
    (saved.has(n)?9:0)+(n.change?5:0)+(marked.has(n)?2:0)-(recent.has(n)?4:0)-
    (owners.has(n.owner)?3:0)-(n.archived?2:0)+(tags.get(n).some(t=>!seen.has(t))?2:0)+
    Math.min(1.5,Math.log10(n.stars+1)*.15);
  while(pool.length&&route.length<limit){
    let i=0;
    if(type!=='group')for(let j=1;j<pool.length;j++)if(score(pool[j])>score(pool[i]))i=j;
    const n=pool.splice(i,1)[0],terms=tags.get(n);
    const reason=type==='group'?value:type==='topic'||type==='lang'?value:
      saved.has(n)?'稍后读':n.change?'有变化':terms.find(t=>weight.has(t))||terms[0]||n.lang||n.owner;
    route.push({n,reason});
    owners.add(n.owner);for(const t of terms)seen.add(t);
  }
  return route;
}
