// Only the core REST bucket counts here. Raw files and the CDN have different limits.
const key='sidera:core-quota:1';
const clock=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
let sample=null,notify=()=>{};
try{sample=JSON.parse(localStorage.getItem(key))}catch{}

export function quota(now=Date.now()){
  return sample?.reset>now ? sample : null;
}
function record(limit,remaining,reset){
  if(!Number.isInteger(limit)||limit<1||!Number.isInteger(remaining)||remaining<0||
     remaining>limit||!Number.isFinite(reset)||reset<=Date.now())return;
  sample={limit,remaining,reset,stamp:Date.now()};
  try{localStorage.setItem(key,JSON.stringify(sample))}catch{}
  notify();
}
export function observeQuota(response){
  const h=response.headers;
  if((h.get('x-ratelimit-resource')||'core')!=='core')return;
  const names=['limit','remaining','reset'].map(n=>h.get('x-ratelimit-'+n));
  if(names.some(v=>v==null||v===''))return;
  record(+names[0],+names[1],Number(names[2])*1000);
}
export function limitMessage(response){
  const reset=Number(response?.headers.get('x-ratelimit-reset'))*1000;
  const delay=Number(response?.headers.get('retry-after'));
  const when=delay>0?Date.now()+delay*1000:reset||quota()?.reset;
  return 'GitHub 暂时限制了请求。'+(when>Date.now()?'请在本地时间 '+clock.format(when)+' 后重试。':'请稍后重试。');
}
export async function checkQuota(signal){
  const response=await fetch('https://api.github.com/rate_limit',{
    credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal
  });
  if(!response.ok){observeQuota(response);throw Error('未能更新额度')}
  const core=(await response.json()).resources?.core;
  if(!core||Number(core.reset)*1000<=Date.now())throw Error('没有新的额度数据');
  record(core.limit,core.remaining,core.reset*1000);
  return quota();
}
export function installQuota(){
  const $=id=>document.getElementById(id);
  const bar=$('quotaMeter'),button=$('quotaRefresh'),label=$('quotaCaption');
  let pending=false,timer,failed=false;
  function paint(){
    const q=quota();
    $('quotaTotal').textContent=q?q.remaining+' / '+q.limit:'—';
    bar.hidden=!q;
    if(q){
      bar.max=q.limit;bar.value=q.remaining;
      bar.classList.toggle('low',q.remaining<q.limit*.15);
    }
    const time=q?'本地时间 '+clock.format(q.reset)+' 重置':'';
    label.textContent=pending?'正在查询额度…':failed?(q?'上次记录 · '+time:'暂时无法查询，可稍后刷新'):
      q?time+' · 同一出口 IP 共享':navigator.onLine?'等待查询':'离线 · 连接网络后可刷新';
    button.disabled=pending;
  }
  async function refresh(){
    if(pending)return;
    pending=true;failed=false;paint();
    const ctl=new AbortController(),stop=setTimeout(()=>ctl.abort(),7000);
    try{await checkQuota(ctl.signal)}catch{failed=true}
    finally{clearTimeout(stop);pending=false;paint()}
  }
  notify=()=>{
    failed=false;
    if(!$('settings').hidden)show(false);
  };
  function show(query=true){
    clearTimeout(timer);
    paint();
    const q=quota();
    if(q)timer=setTimeout(()=>{if(!$('settings').hidden)show(false)},Math.max(100,q.reset-Date.now()+50));
    if(query&&navigator.onLine&&(!q||Date.now()-q.stamp>60000))refresh();
  }
  button.onclick=refresh;
  return show;
}
