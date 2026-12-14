import {readReadme} from './github.js';
import {extract} from './excerpt.js';
import {number} from './atlas.js';
import {constellation,distance} from './celestial.js';
import {icon} from './icons.js';
const $=id=>document.getElementById(id);
const make=(tag,name,str='')=>{const el=document.createElement(tag);el.className=name;el.textContent=str;return el};
const cache=new Map();
const date=ts=>ts?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ts)):'';
const notes={
  'xvshifu/xvsf':'一个用 Hugo 和 PaperMod 搭建的个人技术博客。可以读文章、浏览项目，也能在浏览器终端里探索站内内容。',
  'xvshifu/guichu':'归处在 Windows 电脑上找出安装的软件、开发工具和 AI 助手，把程序位置、配置目录与磁盘占用放在一起看。',
  'xvshifu/myenv':'给不同项目选择合适的开发工具版本。在桌面或终端里查看环境，也可以管理 Node.js 和 Python 的包。',
  'xvshifu/desktopfan':'一个能在桌面摇头、吹风的 Windows 小挂件。它用 Electron 和 SVG 呈现风扇，用 Web Audio 实时合成风声。'
};
export const intro=n=>notes[n.id.toLowerCase()]||n.desc;
function cached(id){
  let entry=cache.get(id);
  try{entry??=JSON.parse(sessionStorage.getItem('sidera:readme:'+id))}catch{}
  if(entry&&Date.now()-entry.stamp<3600000)return entry;
}
export function installReader({sky,select,pause,get,share,signal}){
  const dialog=$('reader'),page=$('paper'),area=$('passages'),status=$('readState');
  let ctl=null,returnFocus=null;
  function fill(sections){
    area.replaceChildren();
    sections.forEach(({title,lines},i)=>{
      const group=make('section','passage');
      if(title)group.append(make('h3','passageTitle',title));
      for(const s of lines)group.append(make('p','',s));
      area.append(group);
    });
  }
  async function load(n){
    ctl?.abort();
    const job=ctl=new AbortController();
    $('retryDoc').hidden=true;
    area.replaceChildren();status.textContent='正在读取项目文档…';
    let timer;
    try{
      let entry=cached(n.id);
      if(!entry){
        timer=setTimeout(()=>job.abort(),15000);
        const raw=await readReadme(n.id,job.signal);
        if(ctl!==job)return;
        entry={stamp:Date.now(),missing:raw===null,sections:raw?extract(raw):[]};
        if(cache.size>35)cache.delete(cache.keys().next().value);
        cache.set(n.id,entry);
        try{sessionStorage.setItem('sidera:readme:'+n.id,JSON.stringify(entry))}catch{}
      }
      fill(entry.sections);
      status.textContent=entry.missing?'该仓库暂无可读取的公开 README。':entry.sections.length?'':'文档以图片、代码或链接为主，适合在 GitHub 阅读。';
    }catch(e){
      if(ctl!==job)return;
      status.textContent=job.signal.aborted?'读取超时，请重试。':e.message;
      $('retryDoc').hidden=false;
    }finally{clearTimeout(timer)}
  }
  function close(){
    if(!dialog.open)return;
    ctl?.abort();ctl=null;
    dialog.close();sky.descend(false);
    $('observatory').classList.remove('inReader');
    if(returnFocus?.isConnected)returnFocus.focus({preventScroll:true});
  }
  function open(){
    const n=get();if(!n||dialog.open||sky.anim?.flight)return;
    pause();sky.keys.clear();sky.hover(null);returnFocus=document.activeElement;
    $('observatory').classList.add('inReader');
    $('heroTitle').textContent=n.name;
    $('byline').textContent=n.owner+' /';
    $('logTitle').textContent=n.id;
    $('bodyLocation').textContent=[n.astro.name,constellation(n.astro.con),distance(n.astro),n.body[0]].filter(Boolean).join('  ·  ');
    $('description').textContent=intro(n)||'';
    $('description').hidden=!intro(n);
    dialog.style.setProperty('--glow',n.body[1]);
    $('readOrigin').href=n.url+'#readme';$('openOrigin').href=n.url;
    $('retryDoc').onclick=()=>load(n);
    $('shareProject').hidden=!share;
    $('shareProject').onclick=()=>share(n);
    const meta=n.meta||{};
    const chips=$('keywords');chips.replaceChildren();
    for(const tag of n.topics.slice(0,6))chips.append(make('span','',tag));
    const table=$('projectFacts');table.replaceChildren();
    const stats=[['Stars',number(n.stars)],['Forks',number(n.forks)],['主要语言',n.lang||'未标注'],
     ['许可证',meta.license&&meta.license!=='NOASSERTION'?meta.license:''],['创建于',date(meta.created)],
     ['上次推送',date(meta.pushed)],['收藏于',date(n.date)],['状态',n.archived?'已归档':meta.fork?'派生仓库':'']];
    for(const [label,val] of stats)if(val){
      const box=make('div','');box.append(make('dt','',label),make('dd','',val));table.append(box)
    }
    const advice=$('relatedDoc'),near=sky.relate(n).slice(0,3);
    advice.hidden=!near.length;advice.replaceChildren(make('h3','','从这里出发'));
    for(const r of near){
      const b=make('button','bare');b.append(make('span','',r.n.id),make('small','',r.why));
      const arrow=make('i','');arrow.innerHTML=icon('go');b.append(arrow);b.onclick=()=>{close();select(r.n)};advice.append(b)
    }
    $('backOrbit').onclick=close;
    $('closeReader').onclick=close;
    dialog.showModal();page.scrollTop=0;page.focus({preventScroll:true});sky.descend(true);signal();load(n);
  }
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  dialog.addEventListener('pointerdown',e=>{if(e.target===dialog)close()});
  $('dive').onclick=open;sky.onDive=open;
  return {open,close};
}
