import {validRepo,loginName} from './github.js?v=8';

const format='sidera.public-stars/1';
const maxSize=24*1024*1024;
const clean=(value,n)=>typeof value==='string'?value.slice(0,n).replace(/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,'').trim():'';
const count=x=>Number.isSafeInteger(x)&&x>0?x:0;
const date=x=>typeof x==='string'&&/^(19|20)\d\d-\d\d-\d\d(?:T[\d:.+-]+Z?)?$/.test(x)&&Number.isFinite(Date.parse(x))?x:'';
const accountName=x=>typeof x==='string'?loginName(x):'';

// Export an allowlist. No reading queue, settings, tokens, private groups or README text.
export function encodeMap(login,state){
  const repos=state.rows.map(([full_name,stargazers_count,forks_count,language,,description,starred_at,archived,topics,meta={}])=>({
    full_name,stargazers_count,forks_count,language,description,starred_at,archived:!!archived,
    topics,default_branch:meta.branch,created_at:meta.created,pushed_at:meta.pushed,
    license:meta.license?{spdx_id:meta.license}:undefined,fork:!!meta.fork
  }));
  return JSON.stringify({format,login:accountName(login),saved:new Date().toISOString(),partial:!!(state.page||state.partial),repos});
}
export function decodeMap(text){
  if(typeof text!=='string'||text.length>maxSize)throw Error('文件太大，请选择 24 MB 以内的 JSON 文件。');
  let payload;
  try{payload=JSON.parse(text.replace(/^\uFEFF/,''))}catch{throw Error('无法解析文件，请选择星屿导出的 JSON 或 GitHub 的公开 Star 数据。')}
  const own=payload?.format===format;
  let list=own?payload.repos:payload;
  if(!Array.isArray(list))throw Error('找不到公开收藏列表，请检查文件格式。');
  if(list.length>20000)throw Error('一次最多导入 20,000 颗星。');
  if(!own&&list.length&&list.every(Array.isArray))list=list.flat();
  if(list.length>20000)throw Error('一次最多导入 20,000 颗星。');
  const seen=new Set(),rows=[];
  for(const item of list){
    const r=item?.repo??item;
    if(!r||typeof r.full_name!=='string'||r.full_name.length>140||!validRepo(r.full_name)||
       !loginName(r.full_name.split('/')[0])||r.private||item?.private||r.visibility&&r.visibility!=='public')continue;
    const key=r.full_name.toLowerCase();
    if(seen.has(key))continue;
    seen.add(key);
    const lang=clean(r.language,40);
    const topics=Array.isArray(r.topics)?r.topics.slice(0,24).map(t=>clean(t,60)).filter(Boolean):[];
    const meta={branch:clean(r.default_branch,120),created:date(r.created_at),pushed:date(r.pushed_at),license:clean(r.license?.spdx_id,48),fork:r.fork===true};
    rows.push([r.full_name,count(r.stargazers_count),count(r.forks_count),lang,[],clean(r.description,750),
      date(item.starred_at),r.archived===true,topics,meta]);
  }
  if(!rows.length)throw Error('文件里没有有效的公开仓库。');
  return {login:own?accountName(payload.login):'',rows,stamp:own?date(payload.saved):'',partial:own&&payload.partial===true,
    skipped:list.length-rows.length,file:true};
}
export async function readFile(file){
  if(file.size>maxSize)throw Error('文件太大，请选择 24 MB 以内的 JSON 文件。');
  return decodeMap(await file.text());
}
export function downloadMap(login,state){
  const blob=new Blob([encodeMap(login,state)],{type:'application/json'});
  if(blob.size>maxSize)throw Error('星图超过 24 MB，暂无法导出。');
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='sidera-'+(accountName(login)||'stars')+'-'+new Date().toISOString().slice(0,10)+'.json';
  a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}

// A public repository address is enough for reading. It is not proof of a Star.
export function previewMap(id){
  if(typeof id!=='string'||!validRepo(id))return null;
  return {single:true,rows:[[id,0,0,'',[],'','',false,[],{preview:true}]]};
}
