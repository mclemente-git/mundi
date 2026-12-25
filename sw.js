/* Permite abrir la app sin conexión. Sube VERSION en cada cambio para que llegue a los móviles. */
const VERSION='6',CACHE='mundi-app-'+VERSION;
/* los mapas y la biblioteca van aparte para no descargarlos otra vez en cada versión: sube este número solo si cambian */
const PESADOS='mundi-mapas-2';
const APP=['./','app.js','almacen.js','estilo.css','manifest.webmanifest','iconos/mundi-180.png','iconos/mundi-192.png','iconos/mundi-512.png','iconos/banderas.webp','iconos/banderas-regiones.webp'];
const MAPAS=['datos/mundo.json','datos/lagos.json','datos/lugares.json','lib/maplibre-gl.mjs','lib/maplibre-gl-worker.mjs','lib/maplibre-gl.css',
  ...[500,600,700,800].flatMap(n=>[`fuentes/figtree-latin-${n}-normal.woff2`,`fuentes/figtree-latin-ext-${n}-normal.woff2`])];
const pesado=u=>/\/(datos|lib|fuentes)\//.test(u.pathname);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const m=await caches.open(PESADOS);
  await Promise.all(MAPAS.map(async u=>{if(!await m.match(u))await m.add(new Request(u,{cache:'reload'}))}));
  await(await caches.open(CACHE)).addAll(APP.map(u=>new Request(u,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('mundi-')&&k!==CACHE&&k!==PESADOS)await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const c=await caches.open(pesado(u)?PESADOS:CACHE);
    return await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true})||fetch(e.request);
  })());
});
