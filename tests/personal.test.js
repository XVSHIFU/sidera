import {test} from 'node:test';
import assert from 'node:assert/strict';
import {snapshot} from '../catalog.js';
import {createAtlas} from '../atlas.js';
import {encodeMap} from '../portable.js';
import {libraryFor,portrait,textDiff,itinerary} from '../personal.js';
import {homeView} from '../orbits.js';
import {optics,passage,planFlight} from '../journey.js';

const storage=()=>{
  const data=new Map();
  return {getItem:key=>data.get(key),setItem:(key,value)=>data.set(key,value)};
};
const node=(i,month=1)=>({
  id:'example/tool-'+i,name:'tool-'+i,owner:'example',stars:i*50,forks:i,
  lang:i%2?'Rust':'Python',topics:[],sets:[],body:[],desc:i>=3?'Coding agent for AI developers':'Desktop music player',
  meta:{pushed:'2026-0'+month+'-03T12:20:00Z'},day:'2026-0'+i+'-04'
});
test('Unseen pushes survive a reload and a second push, but opening the project clears the pulse',()=>{
  const db=storage(),load=()=>libraryFor(db,'Tester');
  const first=node(1),next=node(1,2),later=node(1,3);
  load().attach([first],{stamp:1});
  assert.equal(first.change,undefined);
  load().attach([next],{stamp:2});
  assert.ok(next.change.update);
  later.stars+=10;
  load().attach([later],{stamp:3});
  assert.equal(later.change.since,1);
  assert.equal(later.change.pushed,first.meta.pushed);
  assert.match(later.change.list.join(' '),/Star \+10/);
  const book=libraryFor(db,'tester');
  const copy={...later,change:undefined};
  book.attach([copy],{stamp:3});
  assert.ok(book.read(copy,true).update);
  assert.equal(copy.change,undefined);
  const revisit=node(1,3);revisit.stars+=10;
  load().attach([revisit],{stamp:4});
  assert.equal(revisit.change,undefined);
  const readAgain=node(1,4);
  const f=load();f.attach([readAgain],{stamp:5});
  assert.equal(f.read(readAgain,true).read,true);
  f.clearRead();
  assert.equal(load().read(node(1,5),true),undefined);
});
test('Popularity alone, unknown push dates, examples and files do not simulate code updates',()=>{
  const db=storage(),book=libraryFor(db,'dev');
  const initial=node(1);initial.meta={};
  book.attach([initial,node(2)],{stamp:1});
  const a=node(1,4),b=node(2);b.stars+=1;
  book.attach([a,b],{stamp:2});
  assert.ok(!a.change&&!b.change);
  for(const flag of ['demo','file','single']){
    const n=node(2,5);
    libraryFor(db,'dev',{[flag]:true}).attach([n],{stamp:3,[flag]:true});
    assert.ok(!n.change);
  }
  const update=node(2);update.archived=true;book.attach([update],{stamp:4});
  assert.deepEqual(update.change.list,['已归档','Star -1']);
});
test('Partial sync never forgets unread projects beyond page one',()=>{
  const db=storage(),load=()=>libraryFor(db,'dev');
  load().attach([node(1),node(2)],{stamp:100});
  load().attach([node(1),node(2,2)],{stamp:200});
  load().attach([node(1)],{stamp:300,page:2});
  const later=node(2,3);load().attach([node(1),later],{stamp:400});
  assert.equal(later.change.since,100);
});
test('Only compare two actual sets of excerpts. Do not claim a change for whitespace or order',()=>{
  const doc=(...lines)=>({stamp:1,sections:[{title:'Use',lines}]});
  assert.equal(textDiff(null,doc('hello')),null);
  const x=textDiff(doc('one  two','A','Z'),doc('Z','one two','B','B'));
  assert.deepEqual(x.added,['B']);assert.deepEqual(x.removed,['A']);
});
test('Private content survives reload but cannot cross atlas, file, or public export boundaries',()=>{
  const db=storage(),load=(name,opts)=>libraryFor(db,name,opts);
  const active=load('One'),repo=node(2);
  assert.ok(active.setNote(repo,'Local remark <a>'));
  assert.ok(active.setGroups([{name:'Local route',ids:[repo.id]}]));
  assert.equal(load('one').note(repo),'Local remark <a>');
  for(const other of [load('Two'),load('One',{file:true})]){
    assert.equal(other.note(repo),'');assert.deepEqual(other.groups,[]);
  }
  const rows=Object.values(snapshot).flat();
  assert.equal(rows.length,4);
  const exported=encodeMap('One',{rows,notes:active.notes,groups:active.groups});
  assert.doesNotMatch(exported,/Local remark|Local route|notes|groups/);
  assert.ok(active.setNote(repo,''));assert.equal(load('one').notes.size,0);
  db.setItem=()=>{throw Error('QuotaExceededError')};
  assert.equal(active.setNote(repo,'unsaved'),false);
  assert.equal(active.note(repo),'');
});
test('Time and interests require a minimum of two disjoint dated cohorts',()=>{
  const nodes=[1,2,3,4].map(i=>node(i));
  const p=portrait(nodes);
  assert.equal(p.trend.before,0);assert.equal(p.trend.count,2);
  assert.equal(p.months.length,4);assert.equal(p.langs.length,2);
  assert.equal(portrait(nodes.map(n=>({...n,day:''}))).trend,null);
  assert.equal(portrait(nodes.map(n=>({...n,day:'2026-01-01'}))).trend,null);
  assert.equal(portrait([]).first,undefined);
});
test('Travel respects hand-picked order, language, themes and saved reading, without duplicates',()=>{
  const nodes=[1,2,3,4,5,6].map(i=>node(i));
  const route=opts=>itinerary(nodes,opts).map(s=>s.n);
  assert.deepEqual(route({type:'group',members:[nodes[4],nodes[0],nodes[1]],limit:2}),[nodes[4],nodes[0]]);
  assert.equal(route({type:'topic',value:'AI'}).length,4);
  assert.equal(route({type:'search',value:'lang:rust'}).length,3);
  assert.deepEqual(route({type:'later'}),[]);
  assert.equal(route({later:[nodes[0]]})[0],nodes[0]);
  assert.equal(new Set(route({})).size,5);
  assert.equal(itinerary(createAtlas('XVSHIFU',snapshot.XVSHIFU).nodes).length,4);
});
test('A powered flyby returns to the exact endpoints and reduces to a clear lens without motion',()=>{
  const scene={view:homeView(),focal:880,w:1280,h:840,cx:640,cy:420,opts:{motion:false}};
  assert.deepEqual(optics(scene),{phase:0,amount:0,light:0,focus:1});
  const t={x:290,y:-130,d:14};
  for(const start of [null,{},t]){
    const flight=planFlight(scene,t,start,false,false),v={};
    for(const f of [0,.1,.5,.86,1]){
      flight.sample(f,v);
      assert.ok(Object.values(v).every(Number.isFinite));assert.ok(v.z>0);
      const end=f===1?flight.goal:flight.from;
      if(f===0||f===1)for(const k of Object.keys(end))assert.ok(Math.abs(v[k]-end[k])<1e-7);
    }
  }
  for(let i=0;i<100;i++)assert.ok(passage(i/100,.31)<passage((i+1)/100,.31));
});
