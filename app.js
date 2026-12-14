import {installHub} from './hub.js';
import {standalone} from './mode.js';
import {installReader,intro} from './reader.js?v=8';
import {readFile,downloadMap,previewMap} from './portable.js';
import {languageGroups} from './language.js';
import {createShelf,makeQuery} from './discovery.js';
import {installQuota,quota,limitMessage} from './quota.js';
import {fetchStars,loginName,validRepo} from './github.js?v=8';
import {skyRegions,distance,constellation} from './celestial.js';
import {installBook} from './recap.js';
import {activate,getLists,mergeLists} from './collections.js';
import {storyline,homeView} from './orbits.js';
import {snapshot,captured} from './catalog.js';
import {groups,createAtlas,match,member,short,number} from './atlas.js';
import {Sky} from './sky.js?v=9';
import {setupIcons,icon} from './icons.js?v=9';
import {Music} from './audio.js';
const $=id=>document.getElementById(id);
const text=(tag,txt,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=txt;return el};
const symbol=(key,color)=>{const root=document.createElement('i');root.innerHTML=icon(key);if(color)root.style.color=color;return root};
const spark=color=>{const s=symbol('glint',color);s.className='shine';return s};
const button=(cls,fn)=>{const b=text('button','',cls+' bare');b.onclick=fn;return b};
const formatDate=new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit'});
const dateString=ts=>formatDate.format(new Date(ts));
const profiles=Object.keys(snapshot), local=standalone?'sidera-pub6-':'sidera-v1-';
const memory=new Map();
const read=(k,fallback=null)=>{try{return JSON.parse(localStorage.getItem(local+k))??fallback}catch{return fallback}};
const save=(k,value)=>{try{localStorage.setItem(local+k,JSON.stringify(value))}catch{}};
function dataFor(login){
  const stored=memory.get(login)||read('account-'+login.toLowerCase());
  if(stored&&(standalone||stored.stamp>=Date.parse(captured))&&Array.isArray(stored.rows))return stored;
  if(Object.hasOwn(snapshot,login)){
    const rows=snapshot[login].map(r=>r.slice());
    return {rows,stamp:captured,demo:true,...mergeLists(rows)};
  }
}
setupIcons();
const showQuota=installQuota();
let account=profiles[0],atlas,filtered,activePop='',tag=-1,detail=null,fromList=false,queue=[],tour=false,timer,toastTimer,job,searchSet=[],cursor=0;
const shelfFor=createShelf(read,save);
let section='all',receiptTimer,standbyTimer,importGeneration=0,clearTimer;
const shelf=()=>shelfFor((current?.file?'file:':'')+account);
$('rememberReading').checked=read('remember-reading',true);
$('rememberReading').onchange=()=>save('remember-reading',$('rememberReading').checked);
$('clearRecent').onclick=()=>{
  if($('clearRecent').textContent==='确认清空'){
    shelf().clear();const ok=hub.clear();showRows();toast(ok?'已清空这张星图的最近阅读':'本机空间不足，未能清空阅读对比记录。');return;
  }
  $('clearRecent').textContent='确认清空';
  clearTimeout(clearTimer);clearTimer=setTimeout(()=>$('clearRecent').textContent='清空最近阅读',4000);
};
function showBookmarks(n){
  const saved=shelf().saved(n);
  for(const id of ['orbitSave','saveStar']){
    const el=$(id);
    el.hidden=!!current?.single;
    el.setAttribute('aria-pressed',String(saved));
    el.setAttribute('aria-label',el.title=saved?'移出稍后读':'加入稍后读');
  }
}
function toggleBookmark(){
  if(!detail||current?.single)return;
  const saved=shelf().toggle(detail);
  showBookmarks(detail);
  const msg=saved?'已加入星表的「稍后读」':'已移出「稍后读」';
  if(!$('reader').open){toast(msg);return}
  clearTimeout(receiptTimer);
  $('readerFeedback').textContent=msg;
  $('readerFeedback').hidden=false;
  receiptTimer=setTimeout(()=>$('readerFeedback').hidden=true,2300);
}
$('orbitSave').onclick=$('saveStar').onclick=toggleBookmark;
for(const tab of $('shelves').querySelectorAll('button'))tab.onclick=()=>{
  section=tab.dataset.shelf;showRows();
};
function stopWaiting(){
  clearInterval(standbyTimer);
  $('standby').hidden=true;
}
$('stopWaiting').onclick=stopWaiting;
$('username').addEventListener('input',()=>{stopWaiting();pendingProject=null;requestReader=false;startStatus.textContent=''});
function waitForReset(login,when){
  stopWaiting();
  if(!Number.isFinite(when)||when>Date.now()+2*3600000)return;
  $('standby').hidden=false;
  const tick=()=>{
    if(!gate()||job||loginName($('username').value).toLowerCase()!==login.toLowerCase()){stopWaiting();return}
    const seconds=Math.ceil((when+1200-Date.now())/1000);
    $('waitForQuota').textContent=seconds>0?
      Math.floor(seconds/60)+' 分 '+String(seconds%60).padStart(2,'0')+' 秒后自动重试一次':'等待回到页面并恢复连接';
    if(seconds<=0&&!document.hidden&&navigator.onLine){
      stopWaiting();sync(login,false,false,false,true);
    }
  };
  standbyTimer=setInterval(tick,1000);
  $('waitForQuota').textContent='额度恢复后自动重试一次';
}
function useSingle(login){
  const state=previewMap(pendingProject);
  if(!standalone||!state)return false;
  useProfile(login,{...state,...languageGroups(state.rows)});
  return true;
}
function chooseFile(){
  stopWaiting();
  $('mapInput').value='';$('mapInput').click();
}
$('openMap').onclick=$('importMap').onclick=chooseFile;
$('mapInput').onchange=async event=>{
  const file=event.target.files?.[0];if(!file)return;
  abortJob();
  const sequence=++importGeneration;
  try{
    const next=await readFile(file);
    if(sequence!==importGeneration)return;
    const owner=next.login||'本地星图';
    // A file is a transient view. Never overwrite the authenticated or live data for a username.
    requestReader=false;pendingProject=null;
    useProfile(owner,{...next,...languageGroups(next.rows)});
    toast('已导入 '+number(next.rows.length)+' 颗星'+(next.skipped?' · 已跳过 '+next.skipped+' 条无效或重复记录':''));
  }catch(e){
    if(gate())startStatus.textContent=e.message;
    else if(activePop==='accounts')$('loadStatus').textContent=e.message;
    else toast(e.message);
  }
};
$('exportMap').onclick=()=>{
  try{downloadMap(current.file?current.login:account,current);toast('已生成星图文件，只包含公开仓库资料')}
  catch(e){$('loadStatus').textContent=e.message}
};
const music=new Music();
const sky=new Sky(r=>choose(r),type=>{
  if(type==='wake'){gaze(false);return true}
  if(activePop){closePop();return true}
  if(historyIndex>=0&&type==='start')resume(false);
  if(type==='tap'&&historyIndex<0){
    if(detail||!$('catalog').hidden)closePanel();
    else if(tag!==-1||sky.path)filterBy(-1);
  }else if(tour)play(false);
  return false;
});
const regions=[...$('regions').querySelectorAll('button')];
let lastRegion=0,returnToSky=false;
function earth(index=lastRegion){
  closePop();closePanel(false);filterBy(-1,0);
  lastRegion=index;sky.skyAt(index);$('regions').hidden=false;
  regions.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===index)));
  nav('earthBtn');
}
function leaveSky(){
  if(!sky.earth)return;
  sky.leaveEarth();$('regions').hidden=true;nav('mapBtn');
}
regions.forEach((btn,i)=>btn.onclick=()=>earth(i));
$('earthBtn').onclick=()=>earth();
sky.onLaunch=trip=>{music.transit(trip.ms,trip.far);$('planetName').hidden=true};
let readOnArrival=null;
sky.onArrive=n=>{
  if(!detail||detail!==n)return;
  music.hush();music.ring(n.index);
  const el=$('planetName');el.replaceChildren(text('b',n.name),document.createTextNode(n.body[0]+' · '+n.astro.name));el.hidden=false;
  if(guided&&tour)play(true);
  if(readOnArrival===n){readOnArrival=null;reader.open()}
};
$('skipTrip').onclick=()=>sky.land(true);
for(const key of ['motion','lines','labels','spectral']){
  const el=$(key);el.checked=read(key,key!=='spectral'&&(key!=='motion'||!matchMedia('(prefers-reduced-motion: reduce)').matches));
  sky.change(key,el.checked);el.onchange=()=>{sky.change(key,el.checked);save(key,el.checked)};
}
function toast(msg){
  clearTimeout(toastTimer);$('toast').textContent=msg;$('toast').hidden=false;
  toastTimer=setTimeout(()=>$('toast').hidden=true,3100);
}
const relations={filters:'groups',accounts:'account',settings:'help',searchPop:'search'};
function closePop(){
  if(!activePop)return;
  $(activePop).hidden=true;$(relations[activePop]).setAttribute('aria-expanded','false');
  if(activePop==='searchPop'){
    $('find').classList.remove('expanded');$('search').blur();$('search').value='';
    $('search').removeAttribute('aria-activedescendant');
  }
  activePop='';
}
function pop(id){
  if(id===activePop){if(id!=='searchPop')closePop();return}
  closePop();
  if(tour)play(false);
  sky.keys.clear();
  if(historyIndex>=0)resume(false);
  if(id==='filters')makeGroups();
  if(id==='settings')showQuota();
  if(id==='accounts')profileList();
  activePop=id;$(id).hidden=false;$(relations[id]).setAttribute('aria-expanded','true');
  if(id==='searchPop'){$('find').classList.add('expanded');results()}
  sky.hover(null);
}
document.addEventListener('pointerdown',e=>{
  if(!activePop||$(activePop).contains(e.target)||$(relations[activePop]).contains(e.target)||e.target.closest('#find,#sky,.repoLabel'))return;
  closePop()
},true);
for(const [id,trigger] of Object.entries(relations))if(id!=='searchPop')$(trigger).onclick=()=>pop(id);
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('.pop')?closePop():closePanel();
function nav(name){
  for(const id of ['mapBtn','earthBtn','listBtn','tourBtn']){
    $(id).classList.toggle('on',name===id);$(id).setAttribute('aria-pressed',name===id?'true':'false');
  }
}
function closePanel(reset=true){
  finishRoute();
  endHistory();
  readOnArrival=null;
  const was=!!detail,backToSky=was&&returnToSky&&reset;
  if(standalone&&was&&new URLSearchParams(location.search).has('repo'))history.replaceState(null,'',setURL(null));
  returnToSky=false;leaveSky();sky.land();sky.keys.clear();music.hush();$('planetName').hidden=true;
  if(sky.selected)sky.fading=sky.selected;
  play(false);detail=null;sky.selected=null;fromList=false;
  $('catalog').hidden=$('detail').hidden=true;sky.dirty=true;
  nav('mapBtn');
  if(backToSky){earth();return}
  if(reset&&was&&sky.stars.length)sky.reset();
}
function home(){
  closePop();closePanel(false);filterBy(-1);
}
function overview(){
  closePop();closePanel(false);filterBy(-1,820,true);
  toast('全景 · '+number(atlas.nodes.length)+' 颗星')
}
$('center').onclick=overview;
for(const id of ['home','zoom','mapBtn'])$(id).onclick=home;
$('minus').onclick=()=>sky.zoom(1/1.42);
$('plus').onclick=()=>sky.zoom(1.42);
$('sound').onclick=async()=>{
  try{
    const on=await music.toggle();
    const title=on?'关闭星空音效':'开启星空音效';
    $('sound').setAttribute('aria-pressed',on?'true':'false');
    $('sound').setAttribute('aria-label',title);$('sound').title=title;
    toast(on?'星空音效已开启':'星空音效已关闭')
  }catch{toast('当前浏览器无法播放音效。')}
};
if(!document.fullscreenEnabled)$('expand').hidden=true;
$('expand').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{toast('当前窗口不支持全屏。')}
};
document.addEventListener('fullscreenchange',()=>{
  const on=document.fullscreenElement;$('expand').innerHTML=icon(on?'shrink':'full');
  $('expand').title=on?'退出全屏':'全屏';$('expand').setAttribute('aria-label',$('expand').title);
});
const welcome=$('welcome'),startStatus=$('beginStatus');
const gate=()=>welcome.open;
let current,jobLogin='',pendingProject=null,requestReader=false;
const stamp=ts=>dateString(ts)+' '+new Date(ts).toLocaleTimeString('zh-CN',{timeZone:'Asia/Shanghai',hour:'2-digit',minute:'2-digit'});
function showStamp(state){
  $('shareMap').hidden=!standalone||!!state.file||!!state.single;
  $('refresh').hidden=!!state.file;
  $('exportMap').hidden=!!state.single;
  $('syncAuto').parentElement.hidden=!!(state.file||state.single);
  document.querySelector('#accounts .syncHelp').hidden=!!(state.file||state.single);
  $('yearbook').hidden=!!state.single||state.file&&!state.rows.some(r=>r[6]);
  if(state.file||state.single){
    $('stamp').textContent=state.single?'单项目预览 · 暂未核实收藏状态':
      ['本机文件',state.partial?'部分收藏':'',state.stamp?dateString(state.stamp):'','不会覆盖在线星图'].filter(Boolean).join(' · ');
    $('resumePage').hidden=$('unfinished').hidden=true;
    if(state.single)$('refresh').lastElementChild.textContent='重新读取 '+account+' 的收藏';
    return;
  }
  const mode=standalone||state.byLanguage?'按仓库主要语言分组':state.groupStamp?'分组 '+stamp(state.groupStamp):'沿用已知分组';
  const when=state.demo?'示例数据':typeof state.stamp==='number'?stamp(state.stamp):dateString(state.stamp);
  $('stamp').textContent=when+' · '+mode+(state.page?'。已载入部分收藏。'+(state.reason||''):'');
  $('unfinished').textContent='已载入 '+number(state.rows.length)+' 颗 · 继续加载';
  $('unfinished').hidden=$('resumePage').hidden=!state.page;
  $('refresh').firstElementChild.nextElementSibling.textContent=state.page?'从头刷新':'刷新公开收藏';
}
function setURL(n,reading=false){
  const u=new URL(location.href);
  u.search='';u.hash='';
  if(!gate()&&!current?.file)u.searchParams.set('user',account);
  if(n)u.searchParams.set('repo',n.id);
  if(n&&reading)u.searchParams.set('view','reader');
  return u.href;
}
async function share(n){
  const url=setURL(n,true),button=n?$('shareProject'):$('shareMap');
  try{
    await navigator.clipboard.writeText(url);
    if(n){button.innerHTML=icon('check');setTimeout(()=>button.innerHTML=icon('link'),1900)}
    else{closePop();toast('已复制 '+account+' 的公开星图链接')}
  }catch{
    const input=text('input','');input.readOnly=true;input.value=url;input.className='copyLink';input.setAttribute('aria-label','星图链接');
    button.insertAdjacentElement('afterend',input);input.focus();input.select();input.onblur=()=>input.remove()
  }
}
function followLink(){
  if(!pendingProject)return;
  const n=atlas.nodes.find(n=>n.id.toLowerCase()===pendingProject.toLowerCase());
  if(n){
    pendingProject=null;
    readOnArrival=requestReader?n:null;requestReader=false;
    history.replaceState(null,'',setURL(n));
    choose(n);
  }
  else if(!current.page){pendingProject=null;toast('这颗星已不在该账号的公开收藏中。')}
}
function useProfile(login,state){
  const starting=gate();
  closePop();closePanel(false);const switched=login!==account;account=login;current=state;
  stopWaiting();section='all';
  activate(state);if(switched){lastAttempt=0;staged=null}
  $('handle').textContent=state.single?'单项目预览':state.file?'文件 · '+account:state.demo?account+' · 示例':account;$('account').title=account+' · 切换 GitHub 账号';
  document.title=state.single?'星屿 · 单项目预览':state.file?'星屿 · 本机星图':'星屿 · '+account+' 的 GitHub Stars';
  atlas=createAtlas(state.single?'':login,state.rows);sky.setMap(atlas);hub.attach(login,state,atlas);
  showStamp(state);
  $('noStars').hidden=!!atlas.nodes.length;
  $('noStars').textContent=atlas.nodes.length?'':'没有可见的公开收藏。';
  $('loadStatus').textContent='';
  $('rewind').hidden=atlas.nodes.length<2;$('tourBtn').hidden=atlas.nodes.length<2;document.querySelector('.dock .rule').hidden=atlas.nodes.length<2;
  $('listSearch').value='';$('order').value='new';makeGroups();filterBy(-1,0);
  if(starting){
    welcome.close();$('observatory').classList.remove('intro');
    sky.gateway(false);$('sky').focus({preventScroll:true});
  }
  if(standalone){
    if(!state.demo&&!state.single&&!state.file)save('last',account);
    history.replaceState(null,'',setURL(null));
    followLink();
  }
  if(switched)setTimeout(trySync,150);
}
function abortJob(){
  if(job)job.abort();job=null;jobLogin='';staged=null;
  busy(false);
}
function profileList(){
  const box=$('profiles');box.replaceChildren();
  const available=[...new Set([...profiles,...memory.keys(),...(!current?.file?[account]:[])])];
  for(const login of available){
    const state=dataFor(login);
    const p=button('profile'+(login===account?' on':''),()=>{
      abortJob();pendingProject=null;
      if(login===account&&!current?.file&&!current?.single){closePop();return}
      if(state&&!state.demo)useProfile(login,state);else sync(login);
    });
    p.innerHTML=icon('github');
    p.append(text('bdi',login),text('span',state&&!state.demo?number(state.rows.length)+' 颗星':login==='XVSHIFU'?'示例':'','n'));
    if(login===account)p.append(symbol('check'));
    box.append(p);
  }
}
let lastAttempt=0,staged=null;
const wait=30*60000;
function canUpdate(){
  return !gate()&&!hub.active()&&!sky.path&&!$('reader').open&&!activePop&&!detail&&!sky.earth&&!sky.keys.size&&$('catalog').hidden&&!$('archive').open&&!sky.gaze&&historyIndex<0&&!sky.points.size&&!document.hidden
}
function fresh(login,state,auto){
  const sameAccount=login===account,before=atlas?.nodes||[],oldIDs=new Set(before.map(n=>n.id.toLowerCase()));
  const changes=state.rows.filter(row=>!oldIDs.has(row[0].toLowerCase()));
  const removed=before.length-state.rows.length+changes.length;
  if(auto){
    const view={...sky.view},oldTag=groups[tag]?.name;
    current=state;activate(state);atlas=createAtlas(login,state.rows);sky.setMap(atlas);hub.attach(login,state,atlas);
    if(oldTag)tag=groups.findIndex(g=>g.name===oldTag);
    if(tag!==-1&&!atlas.nodes.some(n=>member(n,tag)))tag=-1;
    makeGroups();filterBy(tag,0);sky.go(view,0);showStamp(state);
    $('noStars').hidden=!!atlas.nodes.length;
    if(!atlas.nodes.length)$('noStars').textContent='没有可见的公开收藏。';
    for(const id of ['rewind','tourBtn'])$(id).hidden=atlas.nodes.length<2;
    document.querySelector('.dock .rule').hidden=atlas.nodes.length<2
  }else useProfile(login,state);
  if(sameAccount){
    const added=atlas.nodes.filter(n=>!oldIDs.has(n.id.toLowerCase()));
    if(added.length)sky.illuminate(added);
    if(auto&&(added.length||removed))toast('收藏更新 · 新增 '+added.length+' 颗，移除 '+removed+' 颗');
  }
  if(!auto&&(!pendingProject||state.page))toast(state.page?'仅显示部分收藏。'+state.reason:login+' · 已载入 '+number(state.rows.length)+' 颗星');
}
function busy(on){
  $('refresh').classList.toggle('busy',on);
  $('refresh').disabled=$('createMap').disabled=$('resumePage').disabled=$('unfinished').disabled=on;
  $('showBatch').hidden=true;$('showBatch').onclick=null;
  $('importMap').hidden=on;
  $('sampleMap').hidden=on;$('abortMap').hidden=!on;
  if(on)$('resumeMap').hidden=true;
  $('begin').setAttribute('aria-busy',String(on));
}
function begin(){
  stopWaiting();abortJob();closePop();closePanel(false);pendingProject=null;
  $('observatory').classList.add('intro');sky.gateway(true);
  $('username').value='';startStatus.textContent='';
  document.title='星屿 Sidera · 生成你的 GitHub 星空';
  if(!welcome.open)welcome.showModal();
  history.replaceState(null,'',setURL(null));
  const last=read('last','');
  $('resumeMap').hidden=!loginName(last)||last.toLowerCase()==='xvshifu';
  $('resumeMap').textContent='重访 @'+last;
  $('resumeMap').onclick=()=>sync(last);
  $('welcomeTitle').focus({preventScroll:true});
}
async function sync(input,auto=false,resuming=false,force=false,retried=false){
  const status=gate()?startStatus:$('loadStatus');
  const name=loginName(input);
  if(!name){status.textContent='请填写有效的 GitHub 用户名，不能包含网址、空格或连续的短横线。';return}
  if(auto&&(job||staged?.manual))return;
  const known=[...profiles,...memory.keys()].find(v=>v.toLowerCase()===name.toLowerCase())||name;
  if(job&&jobLogin===known&&!resuming&&!auto&&!gate()&&!force&&activePop!=='accounts')return;
  stopWaiting();abortJob();staged=null;
  importGeneration++;
  const old=dataFor(known);
  const hasTarget=!pendingProject||old?.rows.some(row=>row[0].toLowerCase()===pendingProject.toLowerCase());
  if(!auto&&standalone&&!resuming&&!force&&old&&!old.demo&&hasTarget&&(!navigator.onLine||Date.now()-old.stamp<wait)){
    useProfile(known,old);toast(navigator.onLine?'已载入上次的星图 · 可在账号菜单刷新':'离线浏览 · 已载入上次的星图');return
  }
  const ctl=job=new AbortController();jobLogin=known;lastAttempt=Date.now();
  status.textContent='正在读取 '+known+' 的公开收藏…';busy(true);
  let timeout;
  const keepAlive=()=>{clearTimeout(timeout);timeout=setTimeout(()=>ctl.abort(),30000)};
  keepAlive();
  try{
    if(!navigator.onLine)throw Error('当前离线。可以打开本机星图文件。');
    const q=quota();
    if(q?.remaining===0&&!force&&!resuming&&!retried)
      throw Object.assign(Error(limitMessage()),{limited:true,retryAt:q.reset});
    const resume=resuming&&old?.page?old:null;
    const [{rows,page,reason},result]=await Promise.all([
      fetchStars(known,ctl.signal,(count,p,total,partial)=>{
        if(job!==ctl)return;
        keepAlive();status.textContent='正在点亮 '+number(count)+' 颗星'+(total?' · 第 '+p+' / '+total+' 页':'…');
        if(gate()&&partial&&count&&(!old||old.demo||old.page)){
          const first=$('showBatch');first.hidden=false;first.textContent='先看这 '+number(count)+' 颗星';
          first.onclick=()=>{
            if(job!==ctl)return;
            const batch=partial();
            abortJob();
            const saved={stamp:Date.now(),...batch,reason:'可随时继续加载。',...mergeLists(batch.rows,old,null)};
            memory.set(known,saved);save('account-'+known.toLowerCase(),saved);
            useProfile(known,saved);
          };
        }
      },resume),
      getLists(known,!auto,ctl.signal)
    ]);
    if(job!==ctl)return;
    if(ctl.signal.aborted)throw Error('请求超时，请稍后再试。');
    if(!rows.length){
      if(auto||old&&!old.demo&&old.rows.length)throw Error('暂时没有可见的公开收藏，已保留原星图。');
      throw Error('这个账号没有可见的公开 Star，可能还没有收藏或已隐藏个人资料。')
    }
    if(page&&old&&!old.demo&&!old.page&&old.rows.length>=rows.length)throw Error(reason+' 已保留完整缓存。');
    const state={stamp:Date.now(),rows,page,reason,...mergeLists(rows,old,result)};
    memory.set(known,state);save('account-'+known.toLowerCase(),state);
    status.textContent='';if(!auto)$('login').value='';
    if(auto&&(!canUpdate()||known!==account)){staged={login:known,state};return}
    if(!auto&&page&&pendingProject&&!rows.some(r=>r[0].toLowerCase()===pendingProject.toLowerCase())&&useSingle(known)){
      $('loadStatus').textContent=reason;return;
    }
    if(!auto&&!gate()&&(hub.active()||$('reader').open)){
      staged={login:known,state,manual:true,from:account};return
    }
    fresh(known,state,auto);
  }catch(e){
    if(job!==ctl)return;
    const message=ctl.signal.aborted?'请求超时，请检查网络后重试。':e.message;
    if(!auto&&!resuming&&!force&&!message.includes('找不到')&&!message.includes('没有可见')){
      if(pendingProject&&!hasTarget&&useSingle(known)){
        $('loadStatus').textContent=message;return;
      }
      if(old?.rows.length){
        useProfile(known,old);lastAttempt=Date.now();
        toast(old.demo?'GitHub 暂不可用，正在展示四个离线示例。':'已显示本地缓存。'+message);
        $('loadStatus').textContent=message;return
      }
      if(gate()&&e.limited&&!retried)waitForReset(known,e.retryAt);
    }
    status.textContent=message;
    if(!auto&&!gate()&&activePop!=='accounts')toast(message);
  }finally{
    clearTimeout(timeout);
    if(job===ctl){job=null;jobLogin='';busy(false)}
  }
}
function trySync(){
  if(staged?.manual&&canUpdate()){
    const result=staged;staged=null;
    if(result.from===account)fresh(result.login,result.state,false);
    return;
  }
  if(current?.file||current?.single||quota()?.remaining===0||!navigator.onLine||document.hidden||job||gate()||!$('syncAuto').checked)return;
  if(staged&&canUpdate()){
    if(account===staged.login)fresh(account,staged.state,true);
    staged=null;
  }
  if(!current?.page&&Date.now()-Math.max(lastAttempt,typeof current?.stamp==='number'?current.stamp:0)>=wait)sync(account,true);
}
$('syncAuto').checked=read('auto',!standalone);
$('syncAuto').onchange=()=>{save('auto',$('syncAuto').checked);if($('syncAuto').checked){lastAttempt=0;trySync()}};
setInterval(trySync,10000);
document.addEventListener('visibilitychange',trySync);
$('lookup').onsubmit=e=>{e.preventDefault();requestReader=false;pendingProject=null;sync($('login').value)};
$('refresh').onclick=()=>sync(account,false,false,true);
$('resumePage').onclick=$('unfinished').onclick=()=>sync(account,false,true);
$('startPage').onclick=begin;
$('shareMap').onclick=()=>share(null);
$('shareMap').hidden=$('startPage').hidden=!standalone;
$('begin').onsubmit=e=>{e.preventDefault();requestReader=false;pendingProject=null;sync($('username').value)};
$('sampleMap').onclick=()=>{requestReader=false;pendingProject=null;sync('XVSHIFU')};
$('abortMap').onclick=()=>{abortJob();startStatus.textContent='已取消加载。'};
welcome.addEventListener('cancel',e=>{e.preventDefault();if(job)$('abortMap').click()});
function makeGroups(){
  const box=$('filterRows');box.replaceChildren();$('groupSelect').replaceChildren();
  if(atlas.nodes.some(n=>n.self)){
    const mine=button('row'+(tag===-2?' on':''),()=>{closePop();closePanel(false);filterBy(-2)});
    mine.setAttribute('aria-pressed',String(tag===-2));
    mine.append(symbol('orbit','#ffe1a7'),text('span','自己的仓库'),text('span',atlas.nodes.filter(n=>n.self).length,'n'));
    box.append(mine);
    const opt=text('option','自己的仓库');opt.value=-2;$('groupSelect').append(opt);
  }
  const values=[{name:'全部分组',color:'#ffe6ad'},...groups];
  values.forEach(({name,color},k)=>{
    const index=k-1,count=atlas.nodes.filter(n=>member(n,index)).length;
    if(index>=0&&!count)return;
    const btn=button('row'+(tag===index?' on':''),()=>{closePop();closePanel(false);filterBy(index)});
    btn.append(index===-1?symbol('constellation',color):spark(color),text('span',name),text('span',number(count),'n'));
    btn.setAttribute('aria-pressed',tag===index?'true':'false');box.append(btn);
    const opt=text('option',name);opt.value=index;$('groupSelect').append(opt);
  });
  $('groupSelect').value=tag;
}
// Start with a short hop between Vega and Altair, then cross the disc.
const route=['xvshifu/xvsf','xvshifu/myenv','xvshifu/desktopfan','xvshifu/guichu'];
const waypoint=n=>{const i=route.indexOf(n.id.toLowerCase());return i<0?Infinity:i};
function filterBy(g,ms,all=false){
  sky.path=null;tag=g;sky.filter=g;
  filtered=atlas.nodes.filter(n=>member(n,tag));
  if(tag===-2)filtered.sort((a,b)=>waypoint(a)-waypoint(b));
  const count=new Set(filtered.flatMap(n=>n.sets)).size;
  $('count').textContent=number(filtered.length);$('groupCount').textContent=tag<0?count:tag===6?0:1;
  $('unit').textContent='个分组';
  $('scope').hidden=tag===-1;
  if(tag!==-1){
    const group=groups[tag]||{name:"自己的仓库",color:"#ffde9b"};
    $('scope').firstElementChild.innerHTML=icon('glint');$('scope').firstElementChild.style.color=group.color;
    $('scope').querySelector('span').textContent=group.name;
    $('scope').setAttribute('aria-label','清除筛选 '+group.name);
  }
  $('groupSelect').value=tag;
  sky.reset(ms,all);if(!$('catalog').hidden)showRows();
}
$('scope').onclick=home;
function row(n,action){
  const el=button('searchRow',action),name=text('span','','repoID');
  name.append(text('bdi',n.name),text('small',n.owner+(n.lang?' · '+n.lang:'')));
  const count=text('span','','stat');count.innerHTML=icon('star');count.append(short(n.stars));
  const meta=text('span','','meta');if(!n.meta.preview)meta.append(count);
  if(n.date)meta.append(text('time',dateString(n.date)));
  el.append(n.self?symbol('orbit','#ffe3b4'):spark(sky.opts.spectral?n.spectrum:n.color),name,meta);
  el.title=n.meta.preview?n.id:n.id+' · '+number(n.stars)+' Stars';return el;
}
function search(){
  pop('searchPop');$('search').focus();
}
$('mobileSearch').onclick=search;
$('search').addEventListener('focus',()=>pop('searchPop'));
$('search').oninput=results;
$('endSearch').onclick=closePop;
function results(){
  const q=$('search').value.trim().toLowerCase(),res=$('results');res.replaceChildren();
  const test=makeQuery(q);
  searchSet=q?atlas.nodes.filter(n=>test(n,match)).sort((a,b)=>searchRank(a,q)-searchRank(b,q)):atlas.nodes.slice(0,6);
  $('matches').textContent=q?(searchSet.length?'找到 '+searchSet.length+' 个仓库':'没有匹配的仓库，试试作者名或语言。'):'最近收藏 · 试试「终端 Rust」';
  searchSet=searchSet.slice(0,100);
  for(const [idx,n] of searchSet.entries()){
    const r=row(n,()=>choose(n));r.id='suggest-'+idx;r.setAttribute('role','option');r.tabIndex=-1;
    r.onpointerenter=e=>{if(e.pointerType==='mouse')highlight(idx,false)};
    res.append(r);
  }
  $('searchPop').scrollTop=0;highlight(0,false);
}
const searchRank=(n,q)=>n.name.toLowerCase()===q?0:n.name.toLowerCase().startsWith(q)?1:n.id.toLowerCase().includes(q)?2:3;
function highlight(idx,scroll){
  $('suggest-'+cursor)?.setAttribute('aria-selected','false');
  cursor=idx;const item=$('suggest-'+idx);
  if(item){item.setAttribute('aria-selected','true');$('search').setAttribute('aria-activedescendant',item.id);if(scroll)item.scrollIntoView({block:'nearest'})}
}
$('search').onkeydown=e=>{
  if(e.isComposing||!searchSet.length)return;
  if(e.key==='Enter'){e.preventDefault();choose(searchSet[cursor])}
  if(['ArrowUp','ArrowDown'].includes(e.key)){
    e.preventDefault();highlight((cursor+(e.key==='ArrowDown'?1:-1)+searchSet.length)%searchSet.length,true);
  }
};
function showRows(){
  const q=$('listSearch').value;
  const book=shelf(),test=makeQuery(q);
  for(const b of $('shelves').querySelectorAll('button')){
    const kind=b.dataset.shelf;
    b.setAttribute('aria-pressed',String(kind===section));
    if(kind!=='all')b.querySelector('span').textContent=book.rows(filtered,kind).length;
  }
  $('shelves').hidden=!!current?.single;
  $('clearRecent').textContent='清空最近阅读';
  $('clearRecent').hidden=section!=='recent'||!book.rows(atlas.nodes,'recent').length;
  $('order').parentElement.hidden=section!=='all';
  const rows=book.rows(filtered,section).filter(n=>test(n,match));
  const mode=section==='all'?$('order').value:'';
  if(mode==='abc')rows.sort((a,b)=>a.name.localeCompare(b.name));
  if(mode==='popular')rows.sort((a,b)=>b.stars-a.stars);
  if(mode==='old')rows.reverse();
  const panel=$('catalogRows');panel.replaceChildren();panel.scrollTop=0;
  $('total').textContent=number(rows.length);
  let offset=0;
  const append=()=>{
    const batch=document.createDocumentFragment();
    for(const n of rows.slice(offset,offset+100))batch.append(row(n,()=>choose(n,true,rows)));
    offset+=100;panel.append(batch)
  };
  append();panel.onscroll=()=>{if(offset<rows.length&&panel.scrollTop+panel.clientHeight>panel.scrollHeight-360)append()};
  if(!rows.length)panel.append(text('div',q?'没有匹配的仓库':section==='later'?'在项目页点书签，就能放进「稍后读」。':section==='recent'?'打开「深入项目」后，会在这里留下阅读记录。':'暂无公开收藏','empty'));
}
function listView(keep=false){
  const open=!$('catalog').hidden;
  closePop();closePanel();if(open&&!keep)return;
  leaveSky();$('catalog').hidden=false;nav('listBtn');sky.dirty=true;
  if(!keep||section!=='all')showRows();
  else for(const tab of $('shelves').querySelectorAll('button:not([data-shelf=all])')){
    tab.querySelector('span').textContent=shelf().rows(filtered,tab.dataset.shelf).length;
  }
}
$('listBtn').onclick=()=>listView();
$('listSearch').oninput=showRows;$('order').onchange=showRows;
$('groupSelect').onchange=()=>filterBy(Number($('groupSelect').value));
$('back').onclick=()=>listView(true);
function choose(n,viaList=false,items=null,autoplay=false){
  if(!n)return;
  if(readOnArrival!==n)readOnArrival=null;
  if(sky.earth){returnToSky=true;leaveSky()}
  endHistory();closePop();play(false);
  if(guided&&items!==guided.items)finishRoute();
  if(!sky.test(n))filterBy(-1,0);
  fromList=viaList;queue=items||filtered;detail=n;
  if(standalone&&new URLSearchParams(location.search).has('repo'))history.replaceState(null,'',setURL(n));
  $('catalog').hidden=true;$('detail').hidden=false;$('detail').scrollTop=0;
  $('back').hidden=!viaList;$('tag').hidden=viaList;
  $('detail').style.setProperty('--accent',n.color);$('tag').replaceChildren(spark(n.color),text('span',groups[n.g].name));
  const info=$('info');
  info.replaceChildren(text('div',n.owner+' /','owner'),text('h2',n.name));
  if(intro(n))info.append(text('p',intro(n)));
  const stats=text('div','','stats');
  for(const [value,key,title] of [[n.stars,'star','Stars'],[n.forks,'fork','Forks']]){
    const s=text('span','');s.innerHTML=icon(key);s.append(number(value));s.title=title;s.setAttribute('aria-label',number(value)+' '+title);stats.append(s);
  }
  if(n.lang){const l=text('span',n.lang,'lang');l.style.setProperty('--tone',n.spectrum);stats.append(l)}
  if(!n.meta.preview)info.append(stats);
  else info.append(text('div','单项目预览 · 暂未核实收藏状态','smallinfo'));
  const infoLine=[n.date&&'收藏于 '+dateString(n.date),n.self&&'自己的仓库',n.archived?'已归档 · 白矮星':n.recent&&'近 14 天收藏'].filter(Boolean);
  if(infoLine.length)info.append(text('div',infoLine.join(' · '),'smallinfo'));
  const a=n.astro,place=$('starPlace'),data=text('div','');
  const head=text('strong',[a.name,a.en&&a.en!==a.name?a.en:''].filter(Boolean).join('  '));
  if(a.hip)head.append(text('small',' HIP '+a.hip));
  data.append(head,document.createTextNode([constellation(a.con),distance(a),n.body[0]].filter(Boolean).join(' · ')));
  const sig=symbol('orbit',n.body[1]);sig.className='symbol';
  place.replaceChildren(sig,data);place.hidden=false;
  const links=$('links');
  const worlds=n.self?atlas.nodes.filter(m=>m.self).sort((a,b)=>waypoint(a)-waypoint(b)):[];
  const own=worlds.length>1,idx=worlds.indexOf(n);
  const related=own?[...worlds.slice(idx+1),...worlds.slice(0,idx)].slice(0,3).map(m=>({n:m,why:m.body[0]})):sky.relate(n).slice(0,2);
  links.classList.toggle('own',own);
  links.hidden=!related.length;links.replaceChildren(text('div',own?'我的其他行星':'相邻项目','smallinfo'));
  for(const r of related){
    const b=button('related',()=>choose(r.n));b.append(text('span',r.n.name),text('small',r.why));b.title=r.n.id;links.append(b)
  }
  if(n.sets.length>1||viaList&&n.sets.length)info.append(text('div',n.sets.map(x=>groups[x].name).join(' · '),'smallinfo'));
  showBookmarks(n);hub.refresh(n);
  $('visit').href=n.url;
  $('album').hidden=queue.length<2&&!guided;
  $('flightNext').hidden=$('flightPrev').hidden=queue.length<2;
  $('copy').innerHTML=icon('link');
  if(guided){
    guided.remaining=guided.seconds*1000;guided.done=false;
    $('links').hidden=true;
  }
  sky.focus(n,autoplay?1590:1180);play(autoplay);
}
$('copy').onclick=async()=>{
  if(!detail)return;
  try{
    await navigator.clipboard.writeText(detail.url);$('copy').innerHTML=icon('check');toast('已复制仓库链接');
  }catch{
    const manual=text('input','');manual.readOnly=true;manual.value=detail.url;manual.setAttribute('aria-label','仓库链接');
    $('info').append(manual);manual.select();toast('已选中链接，可手动复制');
  }
};
let guided=null;
function finishRoute(){
  if(!guided)return;
  clearTimeout(timer);guided=null;tour=false;
  $('travelStatus').hidden=true;$('next').title='下一颗星';$('next').disabled=$('prev').disabled=false;
  $('detail').classList.remove('guided9');
}
function routeStatus(){
  const box=$('travelStatus'),i=queue.indexOf(detail);
  box.hidden=false;$('detail').classList.add('guided9');
  const left=Math.ceil(guided.remaining/1000);
  const label=guided.done?'已抵达终点':Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
  box.firstElementChild.textContent=guided.name+' · '+(i+1)+' / '+queue.length+' · '+label;
  box.firstElementChild.title=guided.name;
  $('prev').disabled=i===0;$('next').disabled=guided.done;
  $('next').title=i===queue.length-1?'完成旅行':'下一颗星';
  $('auto').lastElementChild.textContent=guided.done?'再走一次':tour?'暂停旅行':'继续旅行';
}
$('travelStatus').lastElementChild.onclick=home;
function move(delta){
  if(!detail||!queue.length)return;
  const step=queue.indexOf(detail)+delta;
  if(guided){
    if(step<0)return;
    if(step>=queue.length){
      guided.done=true;play(false);toast('已抵达终点 · '+guided.name);return
    }
  }
  if(queue.length<2)return;
  choose(queue[(step+queue.length)%queue.length],fromList,queue,tour);
}
function play(on){
  clearTimeout(timer);
  if(guided?.deadline){
    guided.remaining=Math.max(0,guided.deadline-performance.now());
    guided.deadline=null;
  }
  tour=on&&(!!guided||queue.length>1);
  nav(tour?'tourBtn':'mapBtn');
  $('auto').firstElementChild.innerHTML=icon(tour?'pause':'play');
  $('auto').lastElementChild.textContent=tour?'暂停漫游':'自动漫游';
  const progress=document.querySelector('.progress');
  progress.getAnimations().forEach(a=>a.cancel());
  if(guided){
    routeStatus();
    if(!tour||sky.anim?.flight)return;
    const duration=guided.remaining;
    guided.deadline=performance.now()+duration;
    if(sky.opts.motion)progress.animate([{transform:'scaleX('+(1-duration/(guided.seconds*1000))+')'},{transform:'scaleX(1)'}],{duration,fill:'forwards'});
    const tick=()=>{
      guided.remaining=Math.max(0,guided.deadline-performance.now());
      routeStatus();
      if(!guided.remaining){move(1);return}
      timer=setTimeout(tick,Math.min(1000,guided.remaining));
    };
    timer=setTimeout(tick,Math.min(1000,duration));
  }else if(tour){
    const duration=10800;
    if(sky.opts.motion)progress.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration,fill:'forwards'});
    timer=setTimeout(()=>move(1),duration);
  }
}
$('next').onclick=$('flightNext').onclick=()=>move(1);$('prev').onclick=$('flightPrev').onclick=()=>move(-1);
$('auto').onclick=()=>guided?.done?choose(queue[0],false,queue,true):play(!tour);
$('tourBtn').onclick=()=>{if(tour)play(false);else hub.open('trips',sky.path?{type:'group',value:sky.path.name}:{})};
function freeTrip(){
  if(!filtered.length){toast('暂无可漫游的仓库。');return}
  const order=[...filtered];
  if(tag!==-2&&!sky.path)for(let j=order.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[order[j],order[k]]=[order[k],order[j]]}
  choose(order[0],false,order,true);
  if(order.length===1)toast('当前星空只有这一颗星。');
}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tour)play(false)});
window.addEventListener('keyup',e=>sky.keys.delete(e.key.toLowerCase()));
window.addEventListener('keydown',e=>{
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
  if(hub.active()||$('archive').open||$('reader').open||gate())return;
  if(e.key==='Enter'&&detail&&!e.target.closest('input,button,a,select,textarea')&&!activePop){e.preventDefault();reader.open();return}
  if(sky.gaze){e.preventDefault();gaze(false);return}
  if(e.key==='Escape'){
    if(activePop)closePop();else if(detail||!$('catalog').hidden)closePanel();else home();
    return;
  }
  if(e.target.matches('input,select,textarea'))return;
  if(e.key==='/'){e.preventDefault();search();return}
  if(activePop)return;
  if(e.key.toLowerCase()==='g'){gaze(true);return}
  if(e.key==='0'){overview();return}
  if(e.code==='Space'&&sky.anim?.flight){e.preventDefault();sky.land(true);return}
  if(!detail&&!sky.earth&&$('catalog').hidden&&historyIndex<0&&['w','s','a','d','q','e'].includes(e.key.toLowerCase())){
    e.preventDefault();sky.keys.add(e.key.toLowerCase());return
  }
  if(e.key==='+'||e.key==='=')sky.zoom(1.42);
  if(e.key==='-')sky.zoom(1/1.42);
  if(detail&&['ArrowLeft','ArrowRight'].includes(e.key)){move(e.key==='ArrowLeft'?-1:1);return}
  if(e.key.startsWith('Arrow')&&!detail&&$('catalog').hidden){
    e.preventDefault();sky.pan(({ArrowLeft:76,ArrowRight:-76}[e.key]||0),({ArrowDown:-76,ArrowUp:76}[e.key]||0),210)
  }
});


// Replay uses the user's starring order, independent of sorting in the list.
let story,historyOrder=[],historyIndex=-1,historyTimer,historyPlaying=false;
function endHistory(){
  if(historyIndex<0)return;
  clearTimeout(historyTimer);historyPlaying=false;historyIndex=-1;
  $('observatory').classList.remove('story');$('storyTitle').hidden=true;
  sky.cutoff=null;sky.lastLit=null;sky.dirty=true;
  $('history').hidden=true;document.querySelector('.dock').hidden=false;
  $('count').textContent=number(filtered.length);
  $('groupCount').textContent=tag<0?new Set(filtered.flatMap(n=>n.sets)).size:tag===6?0:1;
}
function resume(running){
  clearTimeout(historyTimer);
  historyPlaying=running;
  const last=historyIndex===historyOrder.length-1;
  $('historyPlay').innerHTML=icon(running?'pause':last?'refresh':'play');
  $('historyPlay').setAttribute('aria-label',running?'暂停回放':last?'重新回放':'继续回放');
  if(running)historyTimer=setTimeout(()=>setMoment(historyIndex+1,true),1000*(story.points[historyIndex].end-story.points[historyIndex].start));
}
function setMoment(i,auto){
  if(i<0||i>=historyOrder.length)return;
  historyIndex=i;
  const n=historyOrder[i],size=historyOrder.length;
  const point=story.points[i];
  const past=i>0&&point.gap>20?' · 相隔 '+point.gap+' 天':point.busy>=3?' · 当天 '+point.busy+' 颗星':'';
  $('storyDate').textContent=(n.date?dateString(n.date):'收藏')+past;
  $('storyName').textContent=n.id;
  if(auto&&point.shower&&sky.opts.motion)sky.shower(Math.min(point.busy+2,10));
  if(i===size-1)sky.reset(1250,true);
  else if(tag<0&&sky.opts.motion){
    const a=historyOrder.slice(Math.max(0,i-2),i+3);
    const center=k=>a.reduce((s,m)=>s+m[k],0)/a.length;
    const v=homeView();v.x=center('x')*.15+n.x*.2;v.y=center('y')*.13+n.y*.23;v.z=.69;v.yaw=.20*Math.sin(i*.12);v.pitch=.069*Math.cos(i*.15);sky.go(v,auto?605:0)
  }
  sky.cutoff=n.index;sky.lastLit=n;sky.birth=sky.tick;sky.hover(null);sky.dirty=true;
  $('when').textContent=n.date?dateString(n.date):'已收藏';
  $('index').textContent=(i+1)+'/'+size;
  $('which').textContent=n.name;$('which').title=n.id;
  const range=$('seek');range.value=i+1;range.style.setProperty('--pos',(i/(size-1)*100)+'%');
  range.setAttribute('aria-valuetext',$('when').textContent+' · '+n.name+' · 第 '+(i+1)+' 颗星');
  $('count').textContent=number(i+1);
  const seen=new Set();
  for(let k=0;k<=i;k++)for(const g of historyOrder[k].sets)if(tag<0||tag===g)seen.add(g);
  $('groupCount').textContent=seen.size;
  if(auto&&i%3===0)music.ring(n.index);
  resume(auto&&i<size-1);
}
$('rewind').onclick=()=>{
  if(filtered.length<=1){toast('收藏两颗星后即可回放。');return}
  closePop();closePanel(false);sky.reset();
  $('observatory').classList.add('story');$('storyTitle').hidden=false;
  historyOrder=filtered.slice().sort((a,b)=>b.index-a.index);story=storyline(historyOrder);
  $('history').hidden=false;document.querySelector('.dock').hidden=true;
  $('seek').max=historyOrder.length;
  setMoment(0,sky.opts.motion);
};
$('historyPlay').onclick=()=>{
  if(historyIndex===historyOrder.length-1)setMoment(0,true);
  else resume(!historyPlaying);
};
$('historyExit').onclick=()=>{endHistory();sky.reset()};
$('which').onclick=()=>choose(historyOrder[historyIndex]);
$('seek').oninput=()=>setMoment(Number($('seek').value)-1,false);
$('seek').onpointerdown=()=>resume(false);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&historyPlaying)resume(false)});

let lastActivity=Date.now();
function gaze(on){
 if(on===sky.gaze)return;
 lastActivity=Date.now();
 if(on){
   closePop();closePanel(false);filterBy(-1,0);sky.hover(null);
   sky.go({...homeView(),pitch:.12,z:.91},1100);
   document.activeElement?.blur();
 }
 sky.gaze=on;sky.dirty=true;
 $('observatory').classList.toggle('gazing',on);
 for(const el of document.querySelectorAll('header,footer'))el.inert=on;
 $('gazeNotice').hidden=!on;
 if(!on)sky.reset();
}
$('quiet').onclick=$('goQuiet').onclick=()=>gaze(true);
$('idle').checked=read('idle',!matchMedia('(prefers-reduced-motion: reduce)').matches);
$('idle').onchange=()=>save('idle',$('idle').checked);
for(const type of ['pointerdown','keydown','pointermove','wheel','visibilitychange','focus'])
 document.addEventListener(type,()=>lastActivity=Date.now(),{passive:true,capture:true});
setInterval(()=>{
 if($('idle').checked&&sky.opts.motion&&Date.now()-lastActivity>120000&&canUpdate()&&tag===-1&&atlas.nodes.length)gaze(true)
},2000);
$('renderer').textContent=sky.engine.active?'WebGL · 三维星空':'兼容渲染 · 三维星空';

const hub=installHub({
  pause(){
    closePop();sky.keys.clear();sky.hover(null);
    if(tour)play(false);
    if(historyIndex>=0)resume(false);
    if(sky.anim?.flight){readOnArrival=null;sky.land(true)}
  },
  leave(){if($('reader').open)reader.close()},
  get:()=>detail,shelf,
  go(n,read){if(n===detail&&read){reader.open();return}readOnArrival=read?n:null;choose(n)},
  trip(plan,i){
    closePanel(false);filterBy(-1,0);
    guided={...plan,items:plan.stations.map(s=>s.n)};
    choose(guided.items[i],false,guided.items,true);
  },
  free:freeTrip,
  map(group,list){
    closePanel(false);filterBy(-1,0);
    filtered=list;sky.path={...group,list,set:new Set(list)};
    $('count').textContent=number(list.length);
    $('groupCount').textContent='1';$('unit').textContent='个星座';
    const badge=$('scope');badge.hidden=false;
    badge.firstElementChild.innerHTML=icon('constellation');badge.firstElementChild.style.color=group.color;
    badge.querySelector('span').textContent=group.name;
    badge.setAttribute('aria-label','离开星座 '+group.name);
    sky.reset(920,true);
  },
  cancelPath(g){
    if(sky.path?.name!==g.name)return;
    if(!detail){filterBy(-1,0);return}
    sky.path=null;filtered=atlas.nodes.slice();queue=filtered;
    $('scope').hidden=true;$('count').textContent=number(filtered.length);
    $('groupCount').textContent=new Set(filtered.flatMap(n=>n.sets)).size;$('unit').textContent='个分组';
    $('album').hidden=queue.length<2;sky.dirty=true;
  }
});
const reader=installReader({sky,select:n=>choose(n),pause:()=>{closePop();play(false)},get:()=>detail,share:standalone?share:null,
  signal:()=>{
    music.ring(3);
    hub.onRead(detail,$('rememberReading').checked);
    $('readerFeedback').hidden=true;
    $('shareProject').hidden=!standalone||!!current?.file;
    $('readingNotice').hidden=!current?.single&&!current?.file&&!current?.demo;
    $('readingNotice').textContent=current?.single?'单项目预览 · 未能读取账号的收藏列表':current?.file?'本机星图文件 · 仓库资料来自导入时的快照':current?.demo?'离线示例 · 只展示四个项目':'';
    if(detail&&!current?.single&&$('rememberReading').checked)shelf().visit(detail);
    if(standalone&&detail&&!current?.file)history.replaceState(null,'',setURL(detail,true));
  },
  onClose:()=>{if(detail)delete detail.onCompare;if(standalone&&!current?.file)history.replaceState(null,'',setURL(detail))}
});
if(standalone){
  // The public version can reopen offline. The owner-only site must always check access.
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./offline-sw.js')
    .then(()=>navigator.serviceWorker.ready)
    .then(registration=>{
      if(registration.scope===new URL('./',location.href).href)$('offlineReady').hidden=false;
    }).catch(()=>{});
  const params=new URLSearchParams(location.search),who=params.get('user'),repo=params.get('repo');
  begin();
  if(who){
    if(repo&&validRepo(repo)){pendingProject=repo;requestReader=params.get('view')==='reader'}
    $('username').value=who.slice(0,40);
    sync(who);
  }
}else{
  $('welcome').removeAttribute('open');
  useProfile(account,dataFor(account));setTimeout(trySync,650)
}
installBook(()=>({account,atlas,filtered,toast,pause(){
  closePop();sky.keys.clear();if(tour)play(false);if(historyIndex>=0)resume(false);
}}));
