import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchStars,loginName,unpack,readReadme,validRepo} from '../github.js';
import {languageGroups} from '../language.js';
import {activate} from '../collections.js';
import {createAtlas,match,groups} from '../atlas.js';
import {extract} from '../excerpt.js';
import {snapshot} from '../catalog.js';
import {stars} from '../celestial.js';

const input=i=>({starred_at:'2026-04-16T16:02:00Z',repo:{
  full_name:'dev/pkg-'+i,language:i%2?'Go':'Rust',stargazers_count:i,topics:['test']
}});
const batch=Array.from({length:100},(_,i)=>input(i));
const signal=new AbortController().signal;
const ok=(rows,headers={})=>Response.json(rows,{headers});
const next={Link:'<https://api.github.com/users/dev/starred?per_page=100&page=2>; rel="next"'};
function server(t,handler){
  return t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.equal(opts.credentials,'omit');
    assert.equal('Authorization' in (opts.headers||{}),false);
    assert.ok(['api.github.com','raw.githubusercontent.com'].includes(new URL(url).hostname));
    return handler(url,opts);
  });
}

test('Validate GitHub usernames and reject paths or private resources',()=>{
  assert.equal(loginName(' @abc-123 '),'abc-123');
  for(const n of ['dev--test','-abc','abc-','u/a','github_pat_XXX','https://github.com/a','x'.repeat(40)])assert.equal(loginName(n),'');
  assert.equal(validRepo('abc/..'),false);
  assert.equal(unpack({repo:{full_name:'a/b',private:true}}),null);
});
test('Follow pagination only when GitHub provides a next link, including exactly 100 stars',async t=>{
  const mock=server(t,()=>ok(batch));const result=await fetchStars('dev',signal);
  assert.equal(mock.mock.callCount(),1);assert.equal(result.rows.length,100);assert.equal(result.page,null)
});
test('Resume a partial collection after rate limiting and deduplicate items',async t=>{
  let limited=true;
  const request=server(t,(url,opts)=>{
    assert.equal(opts.headers.Accept,'application/vnd.github.star+json');
    if(url.includes('&page=1&'))return ok(batch,next);
    if(limited)return new Response(null,{status:429,headers:{'Retry-After':'60'}});
    return ok([input(99),input(100)])
  });
  const partial=await fetchStars('dev',signal);
  assert.equal(partial.rows.length,100);assert.equal(partial.page,2);assert.match(partial.reason,/重试/);
  limited=false;
  const resumed=await fetchStars('dev',signal,undefined,partial);
  assert.equal(request.mock.callCount(),3);assert.equal(resumed.rows.length,101);assert.equal(resumed.page,null);
});
test('Do not fetch README content on star import. Treat missing README separately',async t=>{
  const mock=server(t,url=>url.includes('/starred?')?ok([input(1)]):new Response(null,{status:404}));
  await fetchStars('dev',signal);assert.equal(mock.mock.callCount(),1);
  assert.equal(await readReadme('dev/pkg-1',signal),null)
});
test('Excerpt selection skips HTML, code fences, remote images and sponsor links',()=>{
  const raw=['# Sample','<!-- PRIVATE_MARKER -->','![badge](https://example.org/img.jpg)','<script>SKIP_ME</script>','一个可以在浏览器里看星空的项目。','## Features','- Flight between open source projects','~~~js','SKIP_ME','~~~','## Sponsors','SKIP_ME should not appear here'].join('\n');
  const text=JSON.stringify(extract(raw));assert.match(text,/Flight between/);
  assert.doesNotMatch(text,/example.org|PRIVATE_MARKER|SKIP_ME|<script>/);
});
test('Project names, translated star names and language filters agree',()=>{
  const rows=structuredClone(snapshot.XVSHIFU);activate(languageGroups(rows));
  const map=createAtlas('XVSHIFU',rows);
  assert.equal(map.nodes.find(x=>match(x,'织女')).name,'xvsf');
  for(const n of map.nodes)assert.equal(groups[n.g].name,n.lang);
});
test('More projects than catalogue entries still have finite, distinct positions',()=>{
  const rows=Array.from({length:stars.length+50},(_,i)=>unpack(input(i)));
  activate(languageGroups(rows));
  const {nodes}=createAtlas('dev',rows);
  assert.equal(nodes.length,rows.length);
  assert.ok(nodes.every(n=>n.astro.xyz.every(Number.isFinite)));
  assert.equal(new Set(nodes.map(n=>n.astro.hip).filter(Boolean)).size,stars.length);
  assert.equal(nodes.filter(n=>!n.astro.hip).length,50);
  assert.equal(nodes[0].day,'2026-04-17')
});

test('Ordinary project documents need no REST requests',async t=>{
  const mock=server(t,url=>{
    assert.equal(url,'https://raw.githubusercontent.com/dev/pkg-1/HEAD/README.md');
    return new Response('# Hello');
  });
  assert.equal(await readReadme('dev/pkg-1',signal),'# Hello');
  assert.equal(mock.mock.callCount(),1)
});
test('Nonstandard README paths use GitHub’s preferred document',async t=>{
  const mock=server(t,url=>url.endsWith('README.md')?new Response(null,{status:404}):new Response('# Source'));
  assert.equal(await readReadme('dev/pkg-1',signal),'# Source');
  assert.equal(mock.mock.callCount(),2);
});
