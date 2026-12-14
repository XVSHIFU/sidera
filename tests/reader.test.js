import test from 'node:test';
import assert from 'node:assert/strict';
import {documentFor,unpack,mirrorURL,fetchStars} from '../github.js?v=7';
import {readProject,lifetime,savedDoc,storeDoc,fresh} from '../doc-cache.js';
import {quota,observeQuota,checkQuota} from '../quota.js';
import {overview,translatorStatus,translateLead} from '../brief.js';
import {extract} from '../excerpt.js?v=7';

const ok=text=>new Response(text);
const failure=status=>new Response(null,{status});
const signal=new AbortController().signal;
const project=id=>({id:'visitor/'+id,name:id,meta:{branch:'trunk',pushed:'2026-01-01T00:00:00Z'}});
const entry=(n,stamp=Date.now())=>({stamp,pushed:n.meta.pushed,source:'raw',sections:extract('上一次成功保存的项目介绍。')});
const result=async(n,options={})=>{
  const history=[];
  await readProject(n,{signal,onChange:record=>history.push(record),...options});
  return history;
};
function serve(t,handler){
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,options});
    return handler(url,options);
  });
  return calls;
}
test('A raw-host limit goes to a public branch mirror before the REST API',async t=>{
  const calls=serve(t,url=>url.includes('raw.githubusercontent.com')?failure(429):ok('This README is from the public mirror.'));
  const n=project('limit');
  assert.equal((await documentFor(n.id,signal,n.meta)).source,'cdn');
  assert.deepEqual(calls.map(c=>c.url),[
    'https://raw.githubusercontent.com/visitor/limit/HEAD/README.md',
    'https://cdn.jsdelivr.net/gh/visitor/limit@trunk/README.md'
  ]);
  for(const {options} of calls){
    assert.equal(options.credentials,'omit');
    assert.equal(options.referrerPolicy,'no-referrer');
    assert.ok(!options.headers?.Authorization);
  }
  assert.throws(()=>mirrorURL('a/..','main'));
  assert.equal(mirrorURL('a/b','../../x'),'https://cdn.jsdelivr.net/gh/a/b/README.md');
  assert.equal(unpack({full_name:n.id,default_branch:'trunk'})[9].branch,'trunk');
});
test('Ignore HTML returned as a successful download. Decline missing or private documents',async t=>{
  const calls=serve(t,url=>url.includes('githubusercontent')?ok('<!doctype html><html>temporary page</html>'):url.includes('jsdelivr')?failure(503):failure(404));
  assert.equal(await documentFor('a/b',signal),null);
  assert.equal(calls.length,3);
  assert.equal(unpack({full_name:'a/b',private:true}),null);
});
test('A 404 from raw and a secondary API limit still allow a mirror',async t=>{
  const calls=serve(t,url=>url.includes('githubusercontent')?failure(404):url.includes('api.github')?failure(429):ok('Publicly available introduction.'));
  assert.equal((await documentFor('a/b',signal)).source,'cdn');
  assert.match(calls[1].url,/api\.github\.com\/repos\/a\/b\/readme$/);
});
test('Cancelled reads neither switch sources nor write stale UI or documents',async t=>{
  const ctl=new AbortController();
  const calls=serve(t,()=>{ctl.abort();return failure(403)});
  const n=project('cancel');
  const events=await result(n,{signal:ctl.signal});
  assert.deepEqual(events.map(e=>e.state),['loading']);
  assert.equal(calls.length,1);assert.equal(await savedDoc(n.id),undefined);
});
test('Successful entries survive for seven days, support manual refresh and invalidate on a new push',async t=>{
  const calls=serve(t,()=>ok('这是按最新版本读取到的介绍。'));
  const n=project('fresh');
  const original=entry(n);
  await storeDoc(n.id,original);
  assert.equal(fresh(original,n.meta.pushed,original.stamp+lifetime),false);
  assert.equal((await result(n,{now:()=>original.stamp+lifetime-1}))[0].state,'cached');
  assert.equal(calls.length,0);
  n.meta.pushed='2026-02-01T00:00:00Z';
  const updated=await result(n);
  assert.deepEqual(updated.map(e=>e.state),['changed','ready']);
  assert.equal(updated[0].entry,original);
  assert.equal(updated[1].entry.pushed,n.meta.pushed);
  assert.equal((await savedDoc(n.id.toUpperCase())).sections[0].lines[0],'这是按最新版本读取到的介绍。');
  assert.equal(calls.length,1);
  await result(n,{force:true});assert.equal(calls.length,2);
});
test('Offline, a removed README, an empty file and a network outage keep the last readable copy',async t=>{
  const n=project('offline'),old=entry(n,Date.now()-2*lifetime);
  await storeDoc(n.id,old);
  let mode='fail';
  const calls=serve(t,()=>{
    if(mode==='fail')throw new TypeError('offline');
    return mode==='missing'?failure(404):ok('![badge](https://example.test/any.svg)');
  });
  assert.equal((await result(n,{online:false}))[0].entry,old);
  assert.equal((await result(project('new'),{online:false}))[0].entry,undefined);
  assert.equal(calls.length,0);
  for(const [type,state] of [['fail','error'],['missing','missing'],['blank','empty']]){
    mode=type;
    const events=await result(n);
    assert.equal(events.at(-1).state,state);
    assert.equal(events.at(-1).entry,old);
    assert.equal(await savedDoc(n.id),old);
  }
});
test('Soft wrapping preserves facts. A guide never invents capabilities from code blocks',()=>{
  const sections=extract(['# Trip','Trip is a terminal coding agent. It understands your codebase,','edits files, and executes shell','commands for scripting/CI.','','~~~txt','searches the web','~~~'].join('\n'));
  const guide=overview(project('trip'),sections);
  assert.match(guide.what,/Trip.*终端.*编程助手/);assert.match(guide.use,/修改文件.*执行命令/);
  assert.match(guide.who,/持续集成/);assert.doesNotMatch(guide.use,/搜索网页/);
  const unknown=overview({...project('other'),desc:'A place with no specific description.'});
  assert.equal(unknown.fallback,true);assert.ok(!unknown.use&&!unknown.who);
  const chinese=overview(project('zh'),extract('一套用来记录想法的笔记工具。支持在本地进行全文检索。适合经常写笔记的人。'));
  assert.equal(chinese.use,'支持在本地进行全文检索。');
  assert.equal(chinese.who,'适合经常写笔记的人。');
});
test('A language pack is not installed during capability checks, and translation is local',async t=>{
  let loads=0,disposed=false;
  t.after(()=>{delete globalThis.Translator});
  globalThis.Translator={availability:async()=>'downloadable',create:async({sourceLanguage,targetLanguage})=>{
    assert.equal(sourceLanguage,'en');assert.equal(targetLanguage,'zh');loads++;
    return {translate:async input=>input==='Test'?'测试':'',destroy(){disposed=true}};
  }};
  assert.equal(await translatorStatus(),'downloadable');assert.equal(loads,0);
  assert.equal(await translateLead('Test',signal,()=>{}),'测试');assert.equal(disposed,true);
});
test('Only current core headers count. A zero balance blocks the REST fallback but not raw or CDN',async t=>{
  const reset=Math.ceil(Date.now()/1000)+3600;
  const headers={'x-ratelimit-limit':'60','x-ratelimit-remaining':'0','x-ratelimit-reset':String(reset)};
  const calls=serve(t,url=>{
    if(url.includes('/starred?'))return Response.json([{full_name:'a/b'}],{headers});
    if(url.endsWith('/rate_limit'))return Response.json({resources:{core:{limit:60,remaining:27,reset}}});
    return failure(403);
  });
  await fetchStars('test',signal);
  assert.equal(quota().remaining,0);assert.equal(quota(reset*1000),null);
  observeQuota(new Response(null,{headers:{...headers,'x-ratelimit-resource':'search','x-ratelimit-remaining':'5'}}));
  assert.equal(quota().remaining,0);
  await assert.rejects(documentFor('a/b',signal),/本地时间/);
  assert.equal(calls.length,3);
  assert.ok(!calls.some(c=>c.url.endsWith('/readme')));
  assert.equal((await checkQuota(signal)).remaining,27);
});
