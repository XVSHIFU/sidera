// Public GitHub data only. No sign-in, client secret, proxy or token.
const base='https://api.github.com/';
const slug=/^[a-z0-9][a-z0-9-]*\/[\w.-]+$/i;
export const validRepo=id=>slug.test(id)&&!['.','..'].includes(id.split('/')[1]);
export function loginName(value){
  const n=value.trim().replace(/^@/,'');
  return /^[a-z0-9]([a-z0-9-]{0,37}[a-z0-9])?$/i.test(n)&&!n.includes('--')?n:'';
}
export function limitMessage(response){
  const stamp=Number(response.headers.get('x-ratelimit-reset'))*1000;
  const delay=Number(response.headers.get('retry-after'));
  const when=delay?Date.now()+delay*1000:stamp;
  const time=when>Date.now()?new Date(when).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}):'';
  return 'GitHub 暂时限制了请求。'+(time?'请在本地时间 '+time+' 后重试。':'请稍后重试。');
}
async function request(path,media,signal){
  let response;
  try{
    response=await fetch(base+path,{credentials:'omit',referrerPolicy:'no-referrer',signal,headers:{Accept:'application/vnd.github.'+media+'+json'}});
  }catch(err){
    if(signal.aborted)throw err;
    throw Error('连接不上 GitHub。请检查网络后重试。');
  }
  if([403,429].includes(response.status))throw Error(limitMessage(response));
  if(response.status!==404&&!response.ok)throw Error('GitHub 暂时无法提供数据，请稍后再试。');
  return response;
}
export function unpack(item,sets=[]){
  const r=item?.repo||item;
  if(!r||r.private||!validRepo(r.full_name))return null;
  const date=d=>d&&!isNaN(Date.parse(d))?d:'';
  const meta={created:date(r.created_at),pushed:date(r.pushed_at),license:r.license?.spdx_id||'',fork:!!r.fork};
  return [r.full_name,Number(r.stargazers_count)||0,Number(r.forks_count)||0,r.language||'',sets,(r.description||'').slice(0,750),date(item.starred_at),!!r.archived,Array.isArray(r.topics)?r.topics.slice(0,24):[],meta];
}
export async function fetchStars(login,signal,progress=()=>{},resume=null){
  if(!loginName(login))throw Error('请填写有效的 GitHub 用户名。');
  const items=new Map((resume?.rows||[]).map(r=>[r[0].toLowerCase(),r]));
  let page=resume?.page||1,last=0;
  const partial=reason=>({rows:[...items.values()],page,reason});
  for(;;){
    let response,data;
    try{
      response=await request('users/'+encodeURIComponent(login)+'/starred?per_page=100&page='+page+'&sort=created&direction=desc','star',signal);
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
    progress(items.size,page,last);
    if(data.length<100||!link.includes('rel="next"'))break;
    page++;
    if(response.headers.get('x-ratelimit-remaining')==='0')return partial(limitMessage(response));
  }
  return {rows:[...items.values()],page:null};
}
export async function readReadme(id,signal){
  if(!validRepo(id))throw Error('仓库名无效。');
  // Most repositories publish README.md in the root of the default branch.
  // Serve this static document directly. Resolve other names and paths via REST.
  let response;
  try{
    response=await fetch('https://raw.githubusercontent.com/'+id+'/HEAD/README.md',{
      credentials:'omit',referrerPolicy:'no-referrer',signal
    });
  }catch(error){if(signal.aborted)throw error}
  if(response&&[403,429].includes(response.status))throw Error(limitMessage(response));
  if(!response?.ok)response=await request('repos/'+id+'/readme','raw',signal);
  if(response.status===404)return null;
  // Read only the lead of long documents. Never load a remote script, image or embedded document.
  if(!response.body)return (await response.text()).slice(0,80000);
  const reader=response.body.getReader(),decoder=new TextDecoder();
  let raw='';
  try{
    while(raw.length<80000){
      const {done,value}=await reader.read();
      if(done)break;
      raw+=decoder.decode(value,{stream:true});
    }
    return raw.slice(0,80000);
  }finally{reader.cancel().catch(()=>{})}
}
