// The same bilingual vocabulary is used for text matching and for explaining
// why two stars are close. Use metadata only. No per-project network calls.
const subjects=[
  ['编程助手','coding agent','coding assistant','ai coding','ai 编程','代码助手','智能编程'],
  ['终端','terminal','命令行','command line','command-line','tui','cli','shell'],
  ['笔记','笔记本','note taking','note-taking','notebook','notes','memo','备忘录'],
  ['编辑器','editor','ide','代码编辑'],
  ['文档','documentation','docs','手册'],
  ['知识库','knowledge base','knowledge-base','knowledge management','知识管理'],
  ['数据库','database','dbms','sql','数据存储'],
  ['静态站点','static site','静态网站','static-site-generator','hugo'],
  ['博客','blog','blogging'],
  ['智能体','agent','agents','agentic','AI 助手','人工智能代理'],
  ['大模型','大语言模型','语言模型','llm','large language model','llms'],
  ['机器学习','machine learning','machine-learning','deep learning','深度学习'],
  ['图像','图像处理','图片','image','images','photo','照片'],
  ['视频','video','videos','影片'],
  ['音频','audio','music','音乐'],
  ['可视化','data visualization','visualization','visualisation','数据图表','charts'],
  ['搜索','search','全文检索','全文搜索','检索'],
  ['翻译','translation','translator','translate','汉化'],
  ['浏览器扩展','浏览器插件','browser extension','chrome-extension','chrome extension','webextension'],
  ['桌面','桌面应用','desktop','electron','tauri'],
  ['虚拟机','virtual machine','virtualization','vm','虚拟化'],
  ['工作流','workflow','workflows','automation','自动化'],
  ['开发环境','development environment','环境管理','version manager','版本管理'],
  ['设计','design','设计系统','design system'],
  ['算法','algorithm','algorithms','数据结构','data structures'],
  ['学习','教程','课程','tutorial','tutorials','course','curriculum','learn'],
  ['资源清单','curated list','awesome','资源合集','资源列表'],
  ['待办','待办事项','任务管理','todo','to-do','task management'],
  ['自托管','self-hosted','self hosted','self-hosting','私有部署'],
  ['跨平台','cross-platform','cross platform'],
  ['离线','offline','本地优先','local-first']
].map(([label,...values])=>{
  const words=[label,...values].map(w=>w.toLowerCase());
  const pattern=words.map(w=>/^[\x00-\x7F]+$/.test(w)?'(?:^|[^a-z0-9])'+w+'(?=$|[^a-z0-9])':w).join('|');
  return {label,words,re:new RegExp(pattern)};
});
const glossary=new Map(subjects.flatMap(t=>t.words.map(word=>[word,t.label])));
const index=new WeakMap();
export function concepts(n){
  if(!index.has(n)){
    const text=[n.name,n.desc,...n.topics].join(' ').toLowerCase().replace(/[-_]+/g,' ');
    const terms=subjects.filter(t=>t.re.test(text)).map(t=>t.label);
    index.set(n,terms);
  }
  return index.get(n);
}
export function makeQuery(query){
  const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const filters=words.map(word=>{
    const hit=word.match(/^(lang|语言|topic|主题|owner|作者):(.+)$/);
    if(hit){
      const [,field,value]=hit;
      if(['lang','语言'].includes(field))return n=>n.lang.toLowerCase()===value;
      if(['owner','作者'].includes(field))return n=>n.owner.toLowerCase()===value;
      return n=>n.topics.some(t=>t.toLowerCase()===value);
    }
    const label=glossary.get(word);
    return (n,match)=>match(n,word)||!!label&&concepts(n).includes(label);
  });
  return (n,match)=>filters.every(test=>test(n,match));
}
const generic=new Set(['cli','python','javascript','typescript','rust','go','java','web','open-source','macos','linux','windows','app','android','ios']);
export function relations(n,nodes){
  const options=[],focus=concepts(n),tags=new Set(n.topics.filter(t=>!generic.has(t.toLowerCase())));
  for(const m of nodes){
    if(n===m)continue;
    const topics=m.topics.filter(t=>tags.has(t));
    const common=focus.filter(t=>concepts(m).includes(t));
    const author=m.owner.toLowerCase()===n.owner.toLowerCase();
    const group=m.sets.some(g=>n.sets.includes(g)),language=n.lang&&n.lang===m.lang;
    if(!topics.length&&!common.length&&!author&&!(group&&language))continue;
    const score=Math.min(topics.length,3)*6+Math.min(common.length,3)*5+Number(author)*4+Number(group)+Number(!!language);
    const why=common.length?'相关 · '+common[0]:topics.length?'共同主题 · '+topics[0]:author?'同一作者':'同语言 · '+n.lang;
    options.push({n:m,why,score});
  }
  return options.sort((a,b)=>b.score-a.score||b.n.stars-a.n.stars).slice(0,4);
}

// Keep reading and later lists scoped to the viewer's device and the current atlas.
// A move to the front also handles repositories renamed only by case.
export function createShelf(read,write){
  const lists=new Map();
  function load(key){
    if(!lists.has(key)){
      const list=read(key,[]);
      lists.set(key,Array.isArray(list)?list.filter(x=>typeof x==='string'):[]);
    }
    return lists.get(key);
  }
  function update(key,id,toggle){
    const previous=load(key),items=previous.filter(x=>x!==id);
    const add=!toggle||items.length===previous.length;
    if(add)items.unshift(id);
    if(!toggle)items.splice(250);
    lists.set(key,items);write(key,items);
    return add;
  }
  return account=>{
    const prefix='reading-'+account.toLowerCase()+'-';
    const key=n=>n.id.toLowerCase();
    return {
      clear(){lists.set(prefix+'recent',[]);write(prefix+'recent',[])},
      saved:n=>load(prefix+'later').includes(key(n)),
      toggle:n=>update(prefix+'later',key(n),true),
      visit:n=>update(prefix+'recent',key(n),false),
      rows(nodes,kind){
        if(kind==='all')return nodes.slice();
        const ids=new Map(nodes.map(n=>[key(n),n]));
        return load(prefix+kind).map(id=>ids.get(id)).filter(Boolean);
      }
    };
  };
}
