import {readProject} from './doc-cache.js';
import {overview,translatorStatus,translateLead} from './brief.js';
import {number} from './atlas.js';
import {constellation,distance} from './celestial.js';
import {icon} from './icons.js';
const $=id=>document.getElementById(id);
const make=(tag,name,str='')=>{const el=document.createElement(tag);el.className=name;el.textContent=str;return el};
const date=ts=>ts?new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(ts)):'';
const notes={
  'xvshifu/xvsf':'一个用 Hugo 和 PaperMod 搭建的个人技术博客。可以读文章、浏览项目，也能在浏览器终端里探索站内内容。',
  'xvshifu/guichu':'归处在 Windows 电脑上找出安装的软件、开发工具和 AI 助手，把程序位置、配置目录与磁盘占用放在一起看。',
  'xvshifu/myenv':'给不同项目选择合适的开发工具版本。在桌面或终端里查看环境，也可以管理 Node.js 和 Python 的包。',
  'xvshifu/desktopfan':'一个能在桌面摇头、吹风的 Windows 小挂件。它用 Electron 和 SVG 呈现风扇，用 Web Audio 实时合成风声。'
};
export const intro=n=>notes[n.id.toLowerCase()]||n.desc;
export function installReader({sky,select,pause,get,share,signal,onClose}){
  const dialog=$('reader'),page=$('paper'),area=$('passages'),status=$('readState');
  let ctl=null,returnFocus=null;
  function fill(sections){
    area.replaceChildren();
    sections.forEach(({title,lines},i)=>{
      const group=make('section','passage');
      if(title)group.append(make('h3','passageTitle',title));
      for(const s of lines){const p=make('p','',s);p.dir='auto';group.append(p)}
      area.append(group);
    });
  }
  const retry=$('retryDoc'),translate=$('translateDoc'),translated=$('translation');
  let translationJob=null;
  function view(showBrief){
    $('quickView').hidden=!showBrief;
    $('sourceView').hidden=showBrief;
    $('briefTab').setAttribute('aria-pressed',String(showBrief));
    $('docTab').setAttribute('aria-pressed',String(!showBrief));
    page.scrollTop=0;
  }
  $('briefTab').onclick=()=>view(true);
  $('docTab').onclick=()=>view(false);

  function explain(n,sections){
    const brief=overview(n,sections,notes[n.id.toLowerCase()]);
    const fields=$('findings');
    fields.replaceChildren();
    $('description').textContent=brief.what;
    for(const [label,body] of [['能做什么',brief.use],['适合谁',brief.who]])if(body){
      const box=make('div',''),term=make('dt','',label);
      box.append(term,make('dd','',body));fields.append(box);
    }
    $('method').textContent=brief.fallback&&!brief.use&&!brief.who?
      (brief.what===n.desc?'作者简介':brief.what===brief.english?'README 原文节选':''):
      (sections.length?'根据项目资料和 README 在本机整理':'根据项目资料在本机整理');
    translationJob?.abort();
    translated.hidden=true;translate.hidden=true;
    // Put the optional translation next to the original if the guide is already Chinese.
    if(brief.fallback)$('quickView').append($('languageTools'));
    else $('sourceView').prepend($('languageTools'));
    if(!brief.english)return;
    const task=translationJob=new AbortController();
    const translateNow=async()=>{
      if(task.signal.aborted)return;
      translate.hidden=true;translated.hidden=false;
      translated.textContent='正在本机翻译…';
      try{
        const text=await translateLead(brief.english,task.signal,percent=>{
          if(!task.signal.aborted&&percent<100)translated.textContent='下载语言包 · '+percent+'%';
        });
        if(task.signal.aborted)return;
        if(brief.fallback){
          $('description').textContent=text;
          $('method').textContent='英文简介 · 浏览器在本机翻译';
          translated.hidden=true;
        }else translated.textContent=text;
      }catch{
        if(task.signal.aborted)return;
        translated.textContent='本机暂时无法翻译，仍可切换到 README 摘录。';
        translate.hidden=false;
      }
    };
    translatorStatus().then(availability=>{
      if(task.signal.aborted||!['available','downloadable','downloading'].includes(availability))return;
      translate.textContent=availability==='available'?'在本机翻译英文简介':'下载语言包并翻译英文简介';
      translate.onclick=translateNow;
      if(brief.fallback&&availability==='available')translateNow();
      else translate.hidden=false;
    });
  }
  function load(n,force=false){
    ctl?.abort();
    const job=ctl=new AbortController();
    retry.hidden=true;
    if(!force){
      view(true);
      area.replaceChildren();
      $('authorWords').textContent=n.desc||'';
      $('authorWords').hidden=!n.desc;
      explain(n,[]);
    }
    let shown=null;
    const onChange=({state,entry,message})=>{
      if(ctl!==job)return;
      if(entry&&shown!==entry){
        shown=entry;
        fill(entry.sections);
        $('authorWords').hidden=true;
        explain(n,entry.sections);
      }
      const pending=['loading','changed'].includes(state);
      const time=entry?new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(entry.stamp):'';
      const source=({raw:'GitHub 原文件',api:'GitHub API',cdn:'jsDelivr 镜像'})[entry?.source]||'README';
      const labels={
        loading:entry?'正在检查更新':'正在读取 README…',
        changed:'项目有新推送，正在更新',
        offline:entry?'离线阅读':'当前离线，尚未保存这份 README。',
        cached:'本地缓存',ready:source,
        missing:'暂未找到公开 README。',
        empty:'文档以图片、链接或代码为主，建议阅读原文。',
        error:message||'暂时读不到 README。'
      };
      const stale=entry&&!['cached','ready'].includes(state);
      status.textContent=entry?(stale&&state!=='offline'?labels[state]+' '+(pending?'当前显示 ':'已保留 ')+time+' 的版本':
        labels[state]+' · '+time+(state==='cached'&&entry.source==='cdn'?' · 镜像':'')):labels[state];
      status.dataset.state=pending?'pending':entry?'available':'unavailable';
      retry.hidden=pending;
      retry.lastElementChild.textContent=entry?'更新':'重试';
      retry.title=entry?'重新读取 README，保留上次成功的版本':'重新读取 README';
    };
    if(force)status.textContent='正在检查更新…';else onChange({state:'loading'});
    readProject(n,{signal:job.signal,force,onChange}).catch(()=>onChange({state:'error'}));
  }
  function close(){
    if(!dialog.open)return;
    ctl?.abort();ctl=null;translationJob?.abort();
    dialog.close();sky.descend(false);onClose?.();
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
    dialog.style.setProperty('--glow',n.body[1]);
    $('readOrigin').href=n.url+'#readme';$('openOrigin').href=n.url;
    $('retryDoc').onclick=()=>load(n,true);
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
