'use strict';
const CACHE='cet4-pocket-details-v4';
const HOME=new URL('./',self.registration.scope).href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const response=await fetch(new Request(HOME,{cache:'reload'}));
    if(!response.ok||!(await response.clone().text()).includes('name="cet4-pocket" content="details-v4"'))throw new Error('Offline copy incomplete');
    const cache=await caches.open(CACHE);
    await cache.put(HOME,response);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const oldKeys=await caches.keys();
    const upgrade=oldKeys.some(key=>key.startsWith('cet4-pocket-')&&key!==CACHE);
    for(const key of oldKeys)if(key.startsWith('cet4-pocket-')&&key!==CACHE)await caches.delete(key);
    await self.clients.claim();
    if(upgrade){
      const home=new URL(HOME),index=new URL('index.html',HOME);
      const clients=await self.clients.matchAll({type:'window'});
      await Promise.allSettled(clients.filter(c=>{
        const u=new URL(c.url);
        return u.origin===home.origin&&(u.pathname===home.pathname||u.pathname===index.pathname);
      }).map(c=>c.navigate(c.url)));
    }
  })());
});
self.addEventListener('fetch',event=>{
  const req=event.request,url=new URL(req.url);
  if(req.mode!=='navigate'||req.method!=='GET'||url.origin!==new URL(HOME).origin)return;
  if(url.pathname!==new URL(HOME).pathname&&url.pathname!==new URL('index.html',HOME).pathname)return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    return (await cache.match(HOME))||fetch(req);
  })());
});
