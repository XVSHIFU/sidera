// Install only the public app's fixed assets. GitHub requests, user URLs and
// documents never enter this cache. Bump this revision for each shell release.
const root=self.registration.scope;
const prefix='sidera-shell:'+root+':';
const revision=prefix+'7.1';
const assets=[
  'index.html','style.css','night.css','voyage.css','explore.css?v=7','app.js?v=7',
  'sky.webp','spiral.webp','body1.webp','body2.webp','body3.webp','body4.webp','mark.svg',
  'fonts/dm-400Regular.woff','fonts/dm-700Bold.woff','fonts/mono.woff','fonts/title.woff',
  'reader.js?v=7','github.js?v=7','excerpt.js?v=7','brief.js','doc-cache.js','quota.js',
  'addresses.js','art.js','astrodata.js','atlas.js','audio.js','catalog.js','celestial.js',
  'collections.js','deep.js','icons.js','journey.js','language.js','mode.js','orbits.js',
  'recap.js','sky.js','worlds.js'
].map(path=>new URL(path,root).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(revision);
  await cache.addAll(assets.map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==revision)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET'||!req.url.startsWith(root))return;
  const url=new URL(req.url);
  url.search='';
  const page=req.mode==='navigate'&&(url.href===root||url.href===assets[0]);
  if(!page&&!assets.includes(req.url))return;
  event.respondWith((async()=>{
    try{
      const response=await fetch(req);
      if(response.status<500)return response;
      const fallback=await caches.match(page?assets[0]:req.url,{cacheName:revision});
      return fallback||response;
    }catch(error){
      const fallback=await caches.match(page?assets[0]:req.url,{cacheName:revision});
      if(fallback)return fallback;
      throw error;
    }
  })());
});
