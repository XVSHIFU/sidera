import {number,match} from './atlas.js';
import {spectrum} from './orbits.js';
import {makeQuery} from './discovery.js';
import {icon} from './icons.js?v=9';
import {dateText,libraryFor,textDiff,portrait,itinerary} from './personal.js';
import {systemArt,diagram} from './charts.js';

const $=id=>document.getElementById(id),idOf=n=>n.id.toLowerCase();
const el=(tag,cls='',txt='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=txt;return x};
const box=(cls,...kids)=>{const x=el('div',cls);x.append(...kids);return x};
const small=str=>el('small','',str),title=str=>el('h3','',str);
const glyph=name=>{const i=el('i');i.innerHTML=icon(name);return i};
function btn(label,action,cls='soft9',symbol=''){
  const b=el('button','bare '+cls,label);b.onclick=action;
  if(symbol)b.prepend(glyph(symbol));return b;
}
const labeled=(label,control)=>{const l=el('label','field9');l.append(small(label),control);return l};
function input(placeholder){
  const q=el('input','input9');q.placeholder=placeholder;q.autocomplete='off';q.spellcheck=false;
  q.setAttribute('aria-label',placeholder);return q;
}
function select(list,chosen){
  const control=el('select','input9');
  for(const [value,name] of list)control.add(new Option(name,value));
  if([...control.options].some(o=>o.value===chosen))control.value=chosen;
  return control;
}
const menu=[
  ['portrait','宇宙画像','orbit'],['updates','最近变化','signal'],
  ['groups','私人星座','constellation'],['notes','我的笔记','pencil'],['trips','星际旅行','go']
];
const inks=['#ffdc94','#87e5dc','#8ac4ff','#cca8ff','#ff9baf'];
const warn='浏览器无法保存。请检查存储空间或网站权限。';
function items(out,rows,make,empty){
  out.replaceChildren();let count=0;
  if(!rows.length){out.append(el('p','empty9',empty));return}
  const add=()=>{
    const stop=Math.min(count+40,rows.length);
    while(count<stop){out.append(make(rows[count],count));count++}
    if(count<rows.length){
      const b=btn('再看 '+Math.min(40,rows.length-count)+' 项',()=>{b.remove();add()},'more9','down');
      out.append(b);
    }
  };
  add();
}
export function installHub({pause,leave,go,map,trip,free,shelf,get,cancelPath}){
  const hub=$('hub9'),note=$('note9'),body=$('hubPage'),nav=hub.querySelector('.nav9'),thought=$('thought');
  let account,state,nodes,lookup,store,stats,selected,section,docDiff,change,editing=false,noteDirty=false;
  const actions=new Map(),data=()=>stats||=portrait(nodes);
  const members=g=>g.ids.map(id=>lookup.get(id)).filter(Boolean);
  const descend=n=>{exit();go(n,true)};
  const updated=()=>nodes.filter(n=>n.change);
  const annotated=()=>[...store.notes.keys()].map(id=>lookup.get(id)).filter(Boolean);
  const anytime=()=>shelf().rows(nodes,'later');
  function badge(){
    const k=updated().length;
    $('personal').querySelector('b').hidden=!k;
    $('personal').title=k?k+' 个项目有变化':'个人宇宙 · 画像、变化、星座、笔记与旅行';
    actions.get('updates').querySelector('b').hidden=!k;
  }
  function refresh(n){
    for(const id of ['editOrbit','editReader']){
      const b=$(id);
      b.hidden=!!state.single;b.classList.toggle('written9',!!store.note(n));
    }
    const signal=$('orbitChange');signal.hidden=!n.change;
    if(n.change)signal.textContent=n.change.list[0]+' · 查看变化 ›';
    signal.onclick=()=>go(n,true);
  }
  function attach(login,next,atlas){
    account=login;state=next;nodes=atlas.nodes;stats=null;
    lookup=new Map(nodes.map(n=>[idOf(n),n]));
    const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
    store=libraryFor(storage,account,state);
    store.attach(nodes,state);
    $('personal').hidden=!!state.single;
    $('identity9').textContent=[state.file?'本机文件':'@'+account,state.demo?'四项示例':state.page?'部分收藏':'',number(nodes.length)+' 颗星'].filter(Boolean).join(' · ');
    badge();
  }
  function exit(){
    if(hub.open)hub.close();
    leave();
  }
  function open(tab='portrait',opts={}){
    pause();if(!hub.open)hub.showModal();
    section=tab;editing=false;
    actions.forEach((b,key)=>b.setAttribute('aria-pressed',String(key===tab)));
    body.replaceChildren();body.scrollTop=0;
    ({portrait:profile,updates:news,groups:constellations,notes:notebook,trips:routes})[tab](opts);
    if(store.unsaved)body.prepend(el('p','error9',warn));
  }
  for(const [key,label,ic] of menu){
    const b=btn(label,()=>open(key),'navBtn9',ic);
    if(key==='updates')b.append(el('b'));
    nav.append(b);actions.set(key,b);
  }
  $('personal').onclick=()=>open();
  $('hubClose').onclick=()=>hub.close();
  hub.addEventListener('click',e=>{if(e.target===hub)hub.close()});
  hub.addEventListener('cancel',e=>{if(editing){e.preventDefault();open('groups')}});
  function profile(){
    const p=data(),langs=p.langs.slice(0,5),topics=p.topics.slice(0,6);
    const start=btn('规划一次旅行',()=>open('trips'),'gold9','orbit');
    const hero=box('hero9',systemArt(p,nodes,account));
    const range=p.first?(p.first===p.last?p.first:p.first+'  —  '+p.last).replaceAll('-','.'):'暂无收藏日期';
    hero.append(el('div','range9',range),el('h3','',number(nodes.length)+' 颗星 · '+p.langs.length+' 种语言'),start);
    const side=box('profile9');
    const trend=p.trend;
    const heading=trend?'最近更常收藏的'+trend.label:topics.length?'收藏最多的主题':'收藏最多的语言';
    const lead=trend?.topic||topics[0]?.[0]||langs[0]?.[0]||'暂无数据';
    const copy=trend?'最早和最近各 '+trend.size+' 个有日期的收藏中，'+lead+' 从 '+trend.before+' 个增加到 '+trend.count+' 个。':
      (topics.length||langs.length)?'当前星图有 '+(topics[0]||langs[0])[1]+' 个项目与「'+lead+'」相关。':'导入带有语言和简介的收藏后，可以在这里查看分布。';
    side.append(small(heading),el('h3','lead9',lead),el('p','',copy));
    if(langs.length){
      side.append(box('rankHead9',title('语言分布'),small('点选即可规划旅行')));
      for(const [name,count] of langs){
        const button=btn('',()=>open('trips',{type:'lang',value:name}),'rank9');
        const bar=el('span');bar.style.width=(count/nodes.length*100)+'%';
        button.style.setProperty('--ink',spectrum(name));
        button.append(el('span','',name),box('bar9',bar),el('b','',number(count)),small(+(100*count/nodes.length).toFixed(1)+'%'));side.append(button);
      }
    }
    if(topics.length){
      const tags=box('tags9');
      for(const [name,count] of topics)tags.append(btn(name+'  '+count,()=>open('trips',{type:'topic',value:name}),'chip9'));
      side.append(title('兴趣主题'),tags);
    }
    body.append(box('pair9',hero,side));
    if(p.dated.length){
      const [peak,hits]=p.months[0],totals=new Map(p.months);
      const peakText=peak.replace('-',' 年 ')+' 月收藏了 '+hits+' 个项目';
      const area=box('timeline9',box('rankHead9',title('收藏轨迹'),small('高峰 · '+peakText)));
      const bars=box('timeBars9'),time=el('div','range9');
      const first=+p.first.slice(0,4)*12+(+p.first.slice(5,7)-1),last=+p.last.slice(0,4)*12+(+p.last.slice(5,7)-1);
      const step=Math.max(1,Math.ceil((last-first+1)/48)),buckets=[];
      for(let i=first;i<=last;i+=step){
        let count=0;
        const month=t=>Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0');
        for(let j=i;j<=Math.min(last,i+step-1);j++)count+=totals.get(month(j))||0;
        buckets.push([month(i)+(step===1?'':' 至 '+month(Math.min(last,i+step-1))),count]);
      }
      const max=Math.max(...buckets.map(([,n])=>n));
      for(const [label,n] of buckets){
        const name=label+' · '+n+' 个收藏',b=btn('',()=>{time.textContent=name},'time9');
        b.title=name;b.setAttribute('aria-label',name);
        b.onfocus=b.onmouseenter=b.onclick;
        const bar=el('span');bar.style.height=(n/max*96)+'%';b.classList.toggle('peak9',n===max);
        b.append(bar);bars.append(b);
      }
      time.textContent=p.first.slice(0,7)+'  —  '+p.last.slice(0,7)+'   ·   '+p.dated.length+' 个有日期的收藏';
      area.append(bars,time);body.append(area);
    }
    body.append(el('p','privacy9','画像只统计已载入的项目。轨道颜色对应语言，角度按收藏时间排列。兴趣根据名称、主题和简介推测，一个项目可以属于多个主题。'));
  }
  function news(){
    const changes=updated().sort((a,b)=>Date.parse(b.meta.pushed||0)-Date.parse(a.meta.pushed||0));
    body.append(title(changes.length?changes.length+' 个项目有变化':'暂时没有未读变化'));
    const fixed=state.file||state.demo;
    const hint=fixed?'这是一份固定快照。载入在线收藏后，才会在两次同步之间比较变化。':
      '薄荷色光圈表示有新推送、归档状态或主要语言变化。打开项目阅读页后光圈消失。推送日期无法说明具体功能，文字差异以实际读取的 README 摘录为准。';
    body.append(el('p','hint9',hint));
    function row(n,why){
      const b=btn('',()=>descend(n),'record9');
      b.append(box('',el('strong','',n.id),small(why)),glyph('go'));return b;
    }
    if(changes.length){
      const list=box('rows9');
      items(list,changes,n=>row(n,n.change.list.join(' · ')));
      body.append(list);
    }
    const recent=nodes.filter(n=>!n.change&&Date.parse(n.meta.pushed)>0).sort((a,b)=>Date.parse(b.meta.pushed)-Date.parse(a.meta.pushed)).slice(0,10);
    if(recent.length){
      body.append(title('按上次推送排序'),small('按星图快照中的日期排列，仅供回顾。'),box('rows9',...recent.map(n=>row(n,dateText(n.meta.pushed)+' · '+(n.lang||n.owner)))));
    }else if(!changes.length&&!fixed)body.append(small('先保存本次星图作为起点。下次同步时会自动比较。'));
  }
  function renderChanges(){
    const out=$('changes9');out.replaceChildren();
    if(change){
      out.append(el('strong','',(change.read?'上次阅读后':'自上次对比以来')+' · '+dateText(change.since)),el('p','',change.list.join(' · ')));
      if(change.update)out.append(small('此前记录的推送日期为 '+dateText(change.pushed)+'。推送可能只涉及文档或其他分支。'));
    }
    if(docDiff){
      const {added,removed,from}=docDiff;
      const d=el('details'),label=added.length+removed.length?'新增 '+added.length+' 段，移出 '+removed.length+' 段':'段落内容未变';
      d.append(el('summary','','对比 '+dateText(from)+' 的 README 摘录 · '+label));
      d.append(small('仅对比本机前后两次提取的段落，不包含代码、图片和文档其余部分。'));
      for(const [kind,lines] of [['新增',added],['移出',removed]])for(const text of lines){
        const p=el('p',kind==='新增'?'new9':'old9',kind+' · '+text);p.dir='auto';d.append(p);
      }
      out.append(d);
    }
    out.hidden=!out.childElementCount;
  }
  function onRead(n,remember){
    docDiff=null;
    if(!state.single)n.onCompare=(previous,next)=>{
      if(get()!==n)return;
      docDiff=textDiff(previous,next);
      renderChanges();
    };
    change=state.single?null:store.read(n,remember&&!state.demo&&!state.file);
    renderChanges();refresh(n);badge();
  }
  function showNote(n){
    pause();selected=n;noteDirty=false;
    $('noteRepo').textContent=n.id;thought.value=store.note(n);saved(true);
    join();note.showModal();thought.focus({preventScroll:true});
  }
  function saved(ok){
    const feedback=$('saved9');feedback.classList.toggle('error9',!ok);
    feedback.textContent=ok?(thought.value.trim()?'已保存到本机':'自动保存到本机')+' · '+thought.value.length+' / 5000':warn+' 请先复制笔记。';
  }
  function join(){
    const n=selected,area=$('join9');area.replaceChildren(title('私人星座'));
    const choices=box('tags9');
    for(const group of store.groups){
      const has=group.ids.includes(idOf(n));
      const b=btn(group.name,()=>{
        const ids=has?group.ids.filter(k=>k!==idOf(n)):[...group.ids,idOf(n)];
        if(!ids.length){$('saved9').textContent='仅剩这一颗星，可以在「私人星座」里删除星座。';return}
        if(!store.setGroups(store.groups.map(g=>g===group?{...g,ids}:g))){$('saved9').textContent=warn;return}
        cancelPath(group);join();
      },'chip9',has?'check':'plus');
      b.style.setProperty('--ink',group.color);
      b.setAttribute('aria-pressed',String(has));choices.append(b);
    }
    choices.append(btn('新建星座',()=>{
      if(!closeNote())return;
      open('groups',{seed:n});
    },'chip9','constellation'));
    area.append(choices);area.hidden=!lookup.has(idOf(n));
  }
  thought.oninput=()=>{
    const ok=store.setNote(selected,thought.value);
    noteDirty=!ok;saved(ok);if(get())refresh(get());
  };
  function closeNote(){
    if(noteDirty&&!window.confirm('笔记没有保存。仍要关闭并放弃本次修改吗？'))return false;
    note.close();if(hub.open&&section==='notes')open('notes');return true;
  }
  note.addEventListener('cancel',e=>{e.preventDefault();closeNote()});
  $('noteClose').onclick=closeNote;
  $('editOrbit').onclick=$('editReader').onclick=()=>showNote(get());
  function notebook(){
    body.append(title('收藏笔记'),el('p','hint9','点项目里的铅笔就能记录想法。这里的文字只在本机保存，分享和导出星图时不会带上。'));
    const q=input('搜索项目或笔记'),list=box('rows9');
    const render=()=>{
      const rows=[...store.notes.values()].sort((a,b)=>b.at-a.at).filter(n=>(n.id+' '+n.text).toLowerCase().includes(q.value.trim().toLowerCase()));
      items(list,rows,n=>{
        const repo=lookup.get(idOf(n));
        const b=btn('',()=>showNote(repo||n),'noteLine9');
        b.append(el('strong','',n.id),el('span','',n.text),small(dateText(n.at)+(repo?'':' · 不在当前星图中')));
        return box('noteRow9',b,repo?btn('阅读',()=>descend(repo),'soft9','book'):btn('编辑',()=>showNote(n),'soft9','pencil'));
      },store.notes.size?'没有匹配的笔记。':'还没有笔记。打开一颗星，用铅笔写下收藏它的理由。');
    };
    q.oninput=render;render();body.append(q,list);
  }
  function constellations({seed,edit}){
    if(seed||edit)return editor(edit===true?null:edit,seed);
    const make=btn('新建星座',()=>editor(null),'gold9','plus');
    body.append(box('rankHead9',title('私人星座'),make),el('p','hint9','选星、命名，按选中顺序连接。星座只在本机保存，分享链接和星图文件里都不包含它。'));
    if(!store.groups.length){
      const blank=box('blank9',diagram(nodes.slice(0,5),inks[0],true),title('想把哪些项目连起来？'),small('例如「我的 AI 工具箱」或「下个周末想读」'));
      body.append(blank);return;
    }
    for(const g of store.groups){
      const subset=members(g);
      const view=btn('查看连线',()=>{exit();map(g,subset)},'gold9','constellation');
      view.disabled=!subset.length;
      const tour=btn('沿线旅行',()=>open('trips',{type:'group',value:g.name}),'soft9','orbit');
      tour.disabled=!subset.length;
      const card=box('group9',diagram(subset,g.color),
        box('groupInfo9',title(g.name),small(subset.length+' 颗可见'+(g.ids.length>subset.length?' · '+(g.ids.length-subset.length)+' 颗未载入':'')),
          box('tags9',view,tour,btn('编辑',()=>editor(g),'soft9','pencil'))));
      card.style.setProperty('--ink',g.color);body.append(card);
    }
  }
  function editor(original,seed){
    editing=true;body.replaceChildren();body.scrollTop=0;
    const name=input('给星座起个名字'),q=input('搜索项目、语言或主题');
    name.maxLength=36;name.value=original?.name||'';
    let ids=original?.ids.slice()||(seed?[idOf(seed)]:[]),color=original?.color||inks[0];
    const picked=box('picked9'),stars=box('stars9'),preview=box('preview9'),colors=box('tags9'),error=el('div','error9'),count=small('');
    const save=btn('保存星座',()=>{
      const label=name.value.trim();
      if(!label||!ids.length){error.textContent='请输入名称并至少选中一颗星。';return}
      if(store.groups.some(g=>g!==original&&g.name===label)){error.textContent='这个名字已经用过了。';return}
      const next={name:label,color,ids};
      const all=original?store.groups.map(g=>g===original?next:g):[next,...store.groups];
      if(!store.setGroups(all)){error.textContent=warn;return}
      if(original)cancelPath(original);open('groups');
    },'gold9','check');
    const project=()=>{preview.replaceChildren(diagram(ids.map(id=>lookup.get(id)).filter(Boolean),color,true))};
    inks.forEach((h,i)=>{
      const b=btn('',()=>{
        color=h;project();
        for(const k of colors.children)k.setAttribute('aria-pressed',String(k===b));
      },'ink9');
      b.style.setProperty('--ink',h);b.setAttribute('aria-pressed',String(h===color));
      b.setAttribute('aria-label',['金色','薄荷色','蓝色','紫色','玫瑰色'][i]);colors.append(b);
    });
    const toggle=id=>{
      if(ids.includes(id))ids=ids.filter(k=>k!==id);
      else ids.push(id);
      update();
      for(const b of stars.querySelectorAll('[data-repo]')){
        const has=ids.includes(b.dataset.repo);b.setAttribute('aria-pressed',String(has));
        b.firstElementChild.replaceWith(glyph(has?'check':'plus'));
      }
    };
    function update(){
      count.textContent=ids.length+' 颗 · 按以下顺序连接';
      save.disabled=!ids.length;
      picked.replaceChildren();project();
      for(const [i,id] of ids.entries()){
        const n=lookup.get(id),label=n?.id||id;
        const up=btn('',()=>{[ids[i-1],ids[i]]=[id,ids[i-1]];update()},'icon','up');
        up.disabled=!i;up.setAttribute('aria-label','上移 '+label);
        const remove=btn('',()=>toggle(id),'icon','close');remove.setAttribute('aria-label','移除 '+label);
        picked.append(box('pickedRow9',small(String(i+1).padStart(2,'0')),el('span','',label),up,remove));
      }
    }
    function render(){
      const query=makeQuery(q.value);
      items(stars,nodes.filter(n=>query(n,match)),n=>{
        const id=idOf(n),has=ids.includes(id);
        const b=btn(n.id,()=>toggle(id),'pick9',has?'check':'plus');b.dataset.repo=id;b.setAttribute('aria-pressed',String(has));
        b.append(small(n.lang));return b;
      },'没有匹配的项目。');
    }
    q.oninput=render;update();render();
    const buttons=box('tags9',save,btn('取消',()=>open('groups'),'soft9'));
    if(original){
      const del=btn('删除',()=>{
        if(del.textContent!=='确认删除'){del.textContent='确认删除';return}
        if(!store.setGroups(store.groups.filter(g=>g!==original))){error.textContent=warn;return}
        cancelPath(original);open('groups');
      },'warn9');
      buttons.append(del);
    }
    body.append(box('rankHead9',title(original?'编辑星座':'新建星座'),buttons),error,
      box('pair9 editor9',box('side9',name,colors,preview,count,picked),box('side9',q,stars)));
    name.focus({preventScroll:true});
  }
  function routes(opts){
    const p=data(),options=[['mix','为我推荐']],labels=new Map();
    function add(type,value,label){
      const key=type+'|'+value;
      options.push([key,label]);labels.set(key,{type,value});
    }
    if(anytime().length)add('later','','稍后读');
    if(updated().length)add('changed','','最近变化');
    for(const g of store.groups)if(members(g).length)add('group',g.name,'星座 · '+g.name);
    for(const [topic] of p.topics)add('topic',topic,'主题 · '+topic);
    for(const [lang] of p.langs)add('lang',lang,'语言 · '+lang);
    add('search','','自选关键词');
    const choice=select(options,opts.type+'|'+opts.value);
    const count=select([['3','3 站'],['5','5 站'],['8','8 站'],['all','走完整个星座']],opts.type==='group'?'all':'5');
    const pace=select([['15','每站 15 秒'],['60','每站 1 分钟'],['120','每站 2 分钟'],['300','每站 5 分钟']],'120');
    const q=input('关键词，例如 terminal 或 lang:Rust'),summary=title(''),list=box('waypoints9'),guide=small(''),art=box('preview9');
    const start=btn('出发',()=>{},'gold9','go');
    function render(){
      const {type,value}=labels.get(choice.value)||{type:'mix',value:''};
      q.hidden=type!=='search';
      count.options[3].hidden=type!=='group';
      if(type!=='group'&&count.value==='all')count.value='5';
      const g=store.groups.find(g=>g.name===value);
      const stations=itinerary(nodes,{type,value:type==='search'?q.value:value,limit:count.value==='all'?g.ids.length:+count.value,
        read:shelf().rows(nodes,'recent'),later:anytime(),notes:annotated(),members:g?members(g):[]});
      const name=type==='search'?q.value.trim():value||choice.selectedOptions[0].label;
      const total=stations.length*Number(pace.value),duration=total<60?total+' 秒':total%60?Math.floor(total/60)+' 分 '+total%60+' 秒':total/60+' 分钟';
      summary.textContent=stations.length?stations.length+' 站 · 停留共 '+duration:'没有符合条件的项目';
      guide.textContent=type==='mix'?'结合稍后读、笔记、阅读兴趣和项目变化选站，尽量涵盖不同作者与主题。':'仅列出当前星图中匹配的项目。进入阅读页或切换到后台时会暂停。';
      start.disabled=!stations.length;
      const launch=i=>{exit();trip({name,stations,seconds:+pace.value},i)};
      start.onclick=()=>launch(0);
      art.replaceChildren(diagram(stations.map(x=>x.n),type==='group'?g.color:inks[0],true));
      items(list,stations,({n,reason},i)=>{
        const b=btn('',()=>launch(i),'way9');
        b.append(el('span','seq9',String(i+1).padStart(2,'0')),box('',el('strong','',n.name),small([n.owner,reason].join(' · '))),glyph('go'));
        b.title='从这里出发 · '+n.id;return b;
      },'试试其他主题或关键词。');
    }
    choice.onchange=()=>{if(choice.value.startsWith('group|'))count.value='all';render();if(!q.hidden)q.focus()};
    q.oninput=count.onchange=pace.onchange=render;
    body.append(box('rankHead9',title('星际旅行'),btn('自由漫游',()=>{exit();free()},'soft9','orbit')),
      box('pair9 route9',box('side9',labeled('旅行主题',choice),q,box('settings9',labeled('站数',count),labeled('停留时间',pace)),art,guide),
      box('side9',box('rankHead9',summary,start),list)));
    render();
  }
  return {attach,refresh,onRead,open,clear:()=>store?.clearRead(),active:()=>hub.open||note.open};
}
