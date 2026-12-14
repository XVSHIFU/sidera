// Public GitHub data only. No sign-in, client secret, proxy or token.
import {observeQuota,quota,limitMessage} from './quota.js';
export {limitMessage};
const base='https://api.github.com/';
const slug=/^[a-z0-9][a-z0-9-]*\/[\w.-]+$/i;
export const validRepo=id=>typeof id==='string'&&id.length<=140&&slug.test(id)&&!['.','..'].includes(id.split('/')[1]);
export function loginName(value){
  const n=value.trim().replace(/^@/,'');
  return /^[a-z0-9]([a-z0-9-]{0,37}[a-z0-9])?$/i.test(n)&&!n.includes('--')?n:'';
}
export function retryTime(response,now=Date.now()){
  const wait=Number(response.headers.get('retry-after'));
  const primary=response.headers.get('x-ratelimit-remaining')==='0';
  const reset=primary?Number(response.headers.get('x-ratelimit-reset'))*1000:0;
  return Math.max(reset>now?reset:0,wait>0?now+wait*1000:0)||now+60000;
}
function limited(message,retryAt){
  return Object.assign(Error(message),{limited:true,retryAt});
}
async function request(path,media,signal){
  let response;
  try{
    response=await fetch(base+path,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal,headers:{Accept:'application/vnd.github.'+media+'+json'}});
  }catch(err){
    if(signal.aborted)throw err;
    throw Object.assign(Error('连接不上 GitHub。请检查网络后重试。'),{transient:true});
  }
  observeQuota(response);
  if(response.status===403||response.status===429){
    if(response.status===403&&response.headers.get('x-ratelimit-remaining')!=='0'&&!response.headers.has('retry-after')){
      const info=await response.json().catch(()=>({}));
      if(!/rate limit|abuse detection/i.test(info?.message))throw Error('GitHub 拒绝了这次访问，请检查项目的公开状态。');
    }
    throw limited(limitMessage(response),retryTime(response));
  }
  if(response.status!==404&&!response.ok)throw Object.assign(Error('GitHub 暂时无法提供数据，请稍后再试。'),{transient:[502,503,504].includes(response.status)&&!response.headers.has('retry-after')});
  return response;
}
export function unpack(item,sets=[]){
  const r=item?.repo||item;
  if(!r||r.private||!validRepo(r.full_name))return null;
  const date=d=>d&&!isNaN(Date.parse(d))?d:'';
  const meta={branch:r.default_branch||'',created:date(r.created_at),pushed:date(r.pushed_at),license:r.license?.spdx_id||'',fork:!!r.fork};
  return [r.full_name,Number(r.stargazers_count)||0,Number(r.forks_count)||0,r.language||'',sets,(r.description||'').slice(0,750),date(item.starred_at),!!r.archived,Array.isArray(r.topics)?r.topics.slice(0,24):[],meta];
}
async function starPage(url,signal){
  try{return await request(url,'star',signal)}
  catch(e){
    if(!e.transient||signal.aborted||globalThis.navigator?.onLine===false)throw e;
    await new Promise((resolve,reject)=>{
      const abort=()=>{clearTimeout(timer);reject(signal.reason)};
      const timer=setTimeout(()=>{signal.removeEventListener('abort',abort);resolve()},850);
      signal.addEventListener('abort',abort,{once:true});
    });
    return request(url,'star',signal);
  }
}
export async function fetchStars(login,signal,progress=()=>{},resume=null){
  if(!loginName(login))throw Error('请填写有效的 GitHub 用户名。');
  const items=new Map((resume?.rows||[]).map(r=>[r[0].toLowerCase(),r]));
  let page=resume?.page||1,last=0;
  const partial=reason=>({rows:[...items.values()],page,reason});
  for(;;){
    let response,data;
    try{
      response=await starPage('users/'+encodeURIComponent(login)+'/starred?per_page=100&page='+page+'&sort=created&direction=desc',signal);
      if(response.status===404)throw Error('找不到这个 GitHub 用户，请检查用户名。');
      data=await response.json();
      if(!Array.isArray(data))throw Error('无法解析 GitHub 返回的收藏。');
    }catch(err){
      if(items.size&&!signal.aborted)return partial(err.message);
      throw err
    }
    for(const item of data){
      const row=unpack(item);
      if(row)items.set(row[0].toLowerCase(),row);
    }
    const link=response.headers.get('link')||'';
    last=Number(link.match(/[?&]page=(\d+)[^>]*>;\s*rel="last"/)?.[1])||last;
    const more=data.length>=100&&link.includes('rel="next"');
    const next=page+1;
    progress(items.size,page,last,more?()=>({rows:[...items.values()],page:next}):null);
    if(!more)break;
    page++;
    if(response.headers.get('x-ratelimit-remaining')==='0')return partial(limitMessage(response));
  }
  return {rows:[...items.values()],page:null};
}
// GitHub itself resolves nonstandard filenames and directories via the README API.
const direct='https://raw.githubusercontent.com/';
const mirror='https://cdn.jsdelivr.net/gh/';
export function mirrorURL(id,branch=''){
  if(!validRepo(id))throw Error('仓库名无效。');
  const ref=/^[a-z0-9_][a-z0-9._-]{0,120}$/i.test(branch)&&!branch.includes('..')?'@'+branch:'';
  return mirror+id+ref+'/README.md';
}
async function readLead(response){
  if(/text\/html/i.test(response.headers.get('content-type')||''))throw Error('返回的不是项目文档。');
  // Never execute Markdown or fetch assets referenced by it. Bound streamed responses, too.
  let raw='';
  if(!response.body)raw=(await response.text()).slice(0,80000);
  else{
    const reader=response.body.getReader(),decoder=new TextDecoder();
    try{
      while(raw.length<80000){
        const {done,value}=await reader.read();
        if(done){raw+=decoder.decode();break}
        raw+=decoder.decode(value,{stream:true});
      }
      raw=raw.slice(0,80000);
    }finally{reader.cancel().catch(()=>{})}
  }
  if(!raw.trim()||/^\s*(?:<!doctype html|<html\b|404: Not Found\s*$|Couldn't find the requested file|Access denied\s*$)/i.test(raw)||raw.includes('\0'))
    throw Error('没有可读取的项目文档。');
  return raw;
}
async function attempt(source,id,branch,signal,force){
  if(signal.aborted)throw signal.reason;
  const controller=new AbortController();
  const abort=()=>controller.abort();
  signal.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,5400);
  try{
    let response;
    if(source==='api'){
      if(quota()?.remaining===0)throw Error(limitMessage());
      response=await request('repos/'+id+'/readme','raw',controller.signal);
    }else{
      const url=source==='raw'?direct+id+'/HEAD/README.md':mirrorURL(id,branch);
      response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal,
        cache:force?'reload':'default'});
    }
    if(response.status===404)return null;
    if(!response.ok)throw Error('暂时无法读取文档。');
    return {raw:await readLead(response),source};
  }finally{
    clearTimeout(timer);
    signal.removeEventListener('abort',abort);
  }
}
export async function documentFor(id,signal,{branch='',force=false}={}){
  if(!validRepo(id))throw Error('仓库名无效。');
  let issue;
  async function trySource(source){
    try{
      const result=await attempt(source,id,branch,signal,force);
      if(signal.aborted)throw signal.reason;
      return result;
    }catch(error){
      if(signal.aborted)throw signal.reason;
      if(source==='api')issue=error;
      return undefined;
    }
  }
  const first=await trySource('raw');
  if(first)return first;
  // A 404 probably means a different name. A network error, timeout, 403 or
  // 429 on raw is local to that host. Try an independent static source first.
  if(first===null){
    const preferred=await trySource('api');
    if(preferred!==undefined)return preferred;
    const copy=await trySource('cdn');
    if(copy)return copy;
  }else{
    const copy=await trySource('cdn');
    if(copy)return copy;
    const preferred=await trySource('api');
    if(preferred!==undefined)return preferred;
  }
  if(issue?.name==='AbortError')throw Error('读取超时，请稍后重试。');
  throw issue||Error('暂时无法读取 README，请稍后重试。');
}
export async function readReadme(id,signal){
  return (await documentFor(id,signal))?.raw??null;
}
