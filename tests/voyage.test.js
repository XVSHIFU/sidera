import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {decodeMap,encodeMap,previewMap,readFile} from '../portable.js';
import {concepts,createShelf,makeQuery,relations} from '../discovery.js';
import {match} from '../atlas.js';
import {fetchStars,retryTime} from '../github.js?v=8';
import {snapshot} from '../catalog.js';
import {overview} from '../brief.js?v=8';
import {extract} from '../excerpt.js?v=8';
import {canDistill,distill,translateParagraphs} from '../study.js';

const entry={full_name:'demos/desk',language:'Rust',description:'A terminal for desktop computers.',topics:['terminal','macos'],stargazers_count:11,forks_count:1,private:false,default_branch:'dev',license:{spdx_id:'MIT'},pushed_at:'2026-01-01T11:45:22Z'};
const wrapped={repo:entry,starred_at:'2026-02-01T01:02:03Z'};
const item=(name,desc,lang='Rust',topics=[])=>({id:'user/'+name,name,desc,owner:'user',lang,topics,sets:[],space:'',body:['恒星'],stars:0});
const signal=new AbortController().signal;

test('The public package contains only the four examples. No reading lists, group labels or arbitrary fields are exported',()=>{
  assert.deepEqual(Object.keys(snapshot),['XVSHIFU']);
  assert.deepEqual(snapshot.XVSHIFU.map(r=>r[0].split('/')[1]).sort(),['DesktopFan','guichu','myEnv','xvsf']);
  const state=decodeMap(JSON.stringify([wrapped]));
  state.rows[0][4]=['local-only'];
  state.rows[0][9].custom='local-only';state.later=['local-only'];state.page=3;
  const saved=encodeMap('test',state);
  assert.ok(!saved.includes('local-only'));
  const restored=decodeMap(saved);
  assert.equal(restored.rows.length,1);assert.equal(restored.partial,true);
  assert.equal(restored.rows[0][6],wrapped.starred_at);assert.equal(restored.rows[0][9].branch,'dev');
  assert.equal(restored.rows[0][9].license,'MIT');assert.equal(restored.login,'test');
  assert.deepEqual(restored.rows[0][4],[]);
  const code=readFileSync(new URL('../collections.js',import.meta.url),'utf8');
  assert.ok(!code.includes('/api/constellations'));
});
test('A portable import is validated and bounded, with no network access',async t=>{
  const calls=t.mock.method(globalThis,'fetch',()=>{throw Error('unexpected request')});
  const input=[[entry,{...entry,full_name:'DEMOS/Desk'}],[
    {full_name:'user/x',private:true},{full_name:'user/y',visibility:'internal'},
    {full_name:'demos/..'},{full_name:'demos/page?q=test'},{full_name:'demos/a',topics:[12,'demo'],stargazers_count:-1}
  ]];
  const data=await readFile(new Blob([JSON.stringify(input)]));
  assert.equal(data.rows.length,2);assert.equal(data.skipped,5);
  assert.deepEqual(data.rows[1][8],['demo']);assert.equal(data.rows[1][1],0);
  assert.throws(()=>decodeMap('{not json'));assert.throws(()=>decodeMap('[]'));
  assert.throws(()=>decodeMap('{"__proto__":{"login":"false"}}'));
  await assert.rejects(readFile({size:25*1024*1024}),/24 MB/);
  assert.equal(calls.mock.callCount(),0);
});
test('A shared project preview cannot imply an account starred it',()=>{
  assert.equal(previewMap('abc/..'),null);
  assert.equal(previewMap('https://example.com/demo'),null);
  const view=previewMap('demos/foo');
  assert.ok(view.single&&view.rows[0][9].preview);
  assert.equal(view.rows[0][6],'');assert.equal(view.login,undefined);
});
test('Bilingual search matches descriptions, subjects and structured filters together',()=>{
  const a=item('desk','Cross-platform terminal for developers.','Rust',['prompt']);
  assert.ok(concepts(a).includes('终端'));
  for(const q of ['终端 Rust','terminal 语言:Rust','owner:user topic:prompt','跨平台 lang:rust'])assert.ok(makeQuery(q)(a,match));
  assert.equal(makeQuery('终端 lang:Go')(a,match),false);
  assert.equal(makeQuery('终端')(item('click','Clock app'),match),false);
});
test('Specific uses outrank an unrelated project implemented in the same language',()=>{
  const a=item('x','Self-hosted note-taking app');
  const b={...item('b','A system monitor'),owner:'system',sets:[7],stars:100};
  const c={...item('c','个人笔记和知识管理','Go'),owner:'docs'};
  a.sets=[7];
  const results=relations(a,[a,b,c]);
  assert.equal(results[0].n.id,c.id);assert.match(results[0].why,/笔记/);
});
test('Later and recent reading are separate per atlas, persist, and ignore missing or duplicate projects',()=>{
  const state=new Map(),make=()=>createShelf((k)=>state.get(k),(k,v)=>state.set(k,v));
  const one=make()('dev'),two=make()('another'),a=item('a',''),b=item('b','');
  one.visit(a);one.visit(b);one.visit(a);one.toggle(b);
  assert.deepEqual(make()('DEV').rows([b,a],'recent'),[a,b]);assert.deepEqual(one.rows([a],'later'),[]);
  assert.equal(two.saved(b),false);assert.equal(one.saved(b),true);
  one.clear();assert.deepEqual(one.rows([a,b],'recent'),[]);assert.equal(one.saved(b),true);
  one.toggle(b);assert.equal(one.saved(b),false);
});
test('A later product section is stronger than repository notices and title fragments',()=>{
  const input=extract(['# Repository','Project X ( tool )','','The community uses this repository to track changes.','## Product','Project X combines a code editor with lightweight debugging.','## Limitations','Offline support is planned.','## Installation','A package manager is required to install the tool.'].join('\n'));
  const b=overview(item('x',''),input);
  assert.match(b.what,/代码编辑器/);assert.match(b.use,/调试/);assert.doesNotMatch(b.use,/离线/);
  assert.ok(b.inferred);assert.ok(b.proof.some(p=>p.caveat));
  assert.ok(!b.proof.some(p=>/tool \)|package manager/.test(p.text)));
  for(const p of b.proof)assert.equal(input[p.section].lines[p.line],p.text);
});
test('Distinguish explicit audiences from suggested readers',()=>{
  const b=overview(item('doc','A command line tool that converts Markdown to PDF. Built for teachers and writers.'));
  assert.match(b.use,/Markdown.*PDF/);assert.match(b.who,/教师/);assert.equal(b.inferred,false);
  assert.equal(overview(item('other','Insufficient detail.')).who,'');
  const report=overview(item('sample-build',''),extract('Sample Build ( sample )\n\nSample Build is a terminal coding agent.'));
  assert.equal(report.proof.length,1);assert.match(report.proof[0].text,/coding agent/);
});
test('Local translation preserves order and cleans up sessions after success or failure',async t=>{
  let ended=0;
  t.after(()=>{delete globalThis.Translator;delete globalThis.Summarizer});
  const context='Useful descriptions of the library and its limitations. '.repeat(7);
  assert.equal(await canDistill(context),false);
  globalThis.Translator={availability:async()=>'available',create:async()=>({translate:async text=>'译'+text,destroy(){ended++}})};
  globalThis.Summarizer={availability:async()=>'available',create:async()=>({summarize:async()=>'offline reading',destroy(){ended++}})};
  assert.equal(await canDistill(context),true);
  assert.equal(await distill(context,signal),'译offline reading');
  assert.deepEqual(await translateParagraphs(['sample','body'],signal,()=>{}),['译sample','译body']);
  globalThis.Summarizer.create=async()=>{throw Error('not installed')};
  await assert.rejects(distill(context,signal));
  assert.equal(ended,4);
});
test('Reset time respects both primary and secondary retry instructions',()=>{
  const now=262000;
  assert.equal(retryTime(new Response(null,{headers:{'retry-after':'37'}}),now),now+37000);
  assert.equal(retryTime(new Response(null,{headers:{'retry-after':'1','x-ratelimit-remaining':'0','x-ratelimit-reset':'900'}}),now),900000);
});
test('Large imports can pause after page one. A transient server error gets only one retry',async t=>{
  let step=0,preview;
  const batch=Array.from({length:100},(_,i)=>({...entry,full_name:'org/x-'+i}));
  t.mock.method(globalThis,'fetch',async()=>{
    step++;
    if(step===1)return new Response(null,{status:503});
    if(step===2)return Response.json(batch,{headers:{link:'<https://api.github.com/users/demo/starred?page=2>; rel="next"'}});
    return Response.json([entry]);
  });
  const result=await fetchStars('demo',signal,(_count,p,_total,peek)=>{if(p===1)preview=peek()});
  assert.equal(preview.page,2);assert.equal(preview.rows.length,100);
  assert.equal(result.rows.length,101);assert.equal(step,3);
});
