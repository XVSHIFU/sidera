import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const root='https://example.org/sky/';
test('Offline navigation keeps the share link and all application modules available in a subdirectory',async()=>{
  const handlers={},content=new Map();
  let cacheName;
  const self={
    registration:{scope:root},
    addEventListener(type,listener){handlers[type]=listener},
    skipWaiting:async()=>{},clients:{claim:async()=>{}}
  };
  const caches={
    async open(name){
      cacheName=name;
      return {async addAll(requests){
        for(const request of requests){
          assert.ok(request.url.startsWith(root));
          const path=new URL(request.url).pathname.slice('/sky/'.length);
          const data=readFileSync(new URL('../'+path,import.meta.url));
          content.set(request.url,data);
        }
      }};
    },
    keys:async()=>['some-other-app',cacheName],
    delete(){assert.fail('must leave other apps alone')},
    async match(url,options){assert.equal(options.cacheName,cacheName);return content.get(url)}
  };
  const worker=readFileSync(new URL('../offline-sw.js',import.meta.url),'utf8');
  vm.runInNewContext(worker,{self,caches,URL,Request,fetch:async()=>{throw Error('offline')}});
  for(const name of ['install','activate']){
    let done;
    handlers[name]({waitUntil:promise=>{done=promise}});
    await done;
  }
  const fetchPage=(url,mode='navigate')=>{
    let response;
    handlers.fetch({request:{url,mode,method:'GET'},respondWith:promise=>{response=promise}});
    return response;
  };
  const html=await fetchPage(root+'?user=reader&repo=a%2Fb&view=reader');
  assert.match(html.toString(),/id="quickView"/);
  assert.equal(await fetchPage(root+'index.html?user=reader'),html);
  assert.equal(fetchPage('https://api.github.com/repos/a/b/readme'),undefined);
  assert.equal(fetchPage('https://example.org/another-project/'),undefined);
  assert.equal(fetchPage(root+'private.json'),undefined);
  for(const [uri,bytes] of content){
    if(!/\.(?:js|css|html)(?:\?|$)/.test(uri))continue;
    const source=bytes.toString();
    const imports=source.matchAll(/(?:from |src=|href=|url\()(['"]?)(\.\/[\w./-]+\.(?:js|css|svg|webp|woff)(?:\?v=\d+)?)\1/g);
    for(const [, ,path] of imports){
      const url=new URL(path,uri).href;
      assert.ok(await fetchPage(url,'cors'),'Missing offline resource '+url);
    }
  }
});
