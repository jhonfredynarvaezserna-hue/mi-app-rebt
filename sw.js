// J.F 3.0 · red primero, caché de recursos públicos.
const CACHE_NAME='jf-clima-v5-20261230';
const SHELL=['./','./index.html','./main.js','./jf-elena-core.js','./manifest.json','./logo.png','./propuesta-knx.js','./correcciones.js','./modulos-extra.js','./laboratorio.js','./avisos-legales.js','./jf-fotos.js'];
const ALLOWED=new Set(SHELL.map(x=>new URL(x,self.registration.scope).pathname));
const INDEX=new URL('./index.html',self.registration.scope).href;
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE_NAME);
    // El documento principal debe estar disponible; los demás recursos son opcionales.
    await cache.add(new Request(INDEX,{cache:'reload'}));
    await Promise.all(SHELL.filter(x=>x!=='./index.html').map(x=>cache.add(new Request(new URL(x,self.registration.scope).href,{cache:'reload'})).catch(()=>null)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('jf-clima-')&&k!==CACHE_NAME).map(k=>caches.delete(k)));await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
  const req=event.request,u=new URL(req.url);
  if(req.method!=='GET'||u.origin!==self.location.origin||u.pathname.startsWith('/api/')||req.headers.has('authorization'))return;
  const isNav=req.mode==='navigate';
  const shell=ALLOWED.has(u.pathname);
  if(!isNav&&!shell)return; // No cachear consultas, datos empresariales u otros recursos arbitrarios.
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    try{
      const response=await fetch(req,{cache:'no-store'});
      const isShellNav=isNav&&(u.pathname===new URL('./',self.registration.scope).pathname||u.pathname===new URL(INDEX).pathname);
      if(response.ok&&response.type==='basic'&&(shell||isShellNav)){
        // Mantener una sola entrada por recurso incluso con parámetros de actualización.
        const target=isShellNav?INDEX:new URL(u.pathname,u.origin).href;
        try{await cache.put(target,response.clone());}catch{}
      }
      return response;
    } catch {
      const match=await cache.match(new URL(u.pathname,u.origin).href);
      if(match)return match;
      if(isNav){const home=await cache.match(INDEX);if(home)return home;}
      return new Response('Recurso no disponible sin conexión',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
    }
  })());
});
