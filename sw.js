/* Permite abrir la app sin conexión. Sube VERSION en cada cambio para que llegue a los móviles. */
const VERSION='21',CACHE='mundi-app-'+VERSION;
/* los mapas y la biblioteca van aparte para no descargarlos otra vez en cada versión: sube este número solo si cambian */
const PESADOS='mundi-mapas-3';
const APP=['./','app.js','temas.js','banderas.js','sellos.js','almacen.js','estilo.css','manifest.webmanifest','iconos/mapa-azul-180.png','iconos/mapa-azul-192.png','iconos/mapa-azul-512.png','iconos/banderas.webp','iconos/inicio.webp',...'noche carbon satelite rascar banderas puntos'.split(' ').map(t=>`iconos/temas/${t}.webp`)];
const MAPAS=['datos/mundo.json','datos/lagos.json','datos/lugares.json','lib/maplibre-gl.mjs','lib/maplibre-gl-worker.mjs','lib/maplibre-gl.css',
  ...[500,600,700,800].flatMap(n=>[`fuentes/figtree-latin-${n}-normal.woff2`,`fuentes/figtree-latin-ext-${n}-normal.woff2`])];
/* banderas de regiones, también aparte: sube este número si se rehacen las láminas */
const BANDERAS='mundi-banderas-1',LAMINAS='ES FR NO US IT MD MX AD AL AT BA BE BY CH CZ DE DK EE FI GB GR HR HU LI LT LV ME NL PL PT RO RS RU SE SK SM UA'.split(' ').map(c=>`iconos/regiones/${c}.webp`);
/* fotos y banderas grandes de los temas: se guardan la primera vez que se usan. Sube este número si se rehacen */
const FONDOS='mundi-fondos-2',fondo=u=>/\/(fondos|iconos\/grandes)\//.test(u.pathname);
const cajon=u=>fondo(u)?FONDOS:/\/(datos|lib|fuentes)\//.test(u.pathname)?PESADOS:/\/iconos\/regiones\//.test(u.pathname)?BANDERAS:CACHE;
/* Mundi España vive en una subcarpeta con su propio service worker: aquí no se toca */
const ESPANA=new URL('espana/',self.registration.scope).pathname;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  for(const[n,l]of[[PESADOS,MAPAS],[BANDERAS,LAMINAS]]){
    const m=await caches.open(n);
    await Promise.all(l.map(async u=>{if(!await m.match(u))await m.add(new Request(u,{cache:'reload'}))}));
  }
  await(await caches.open(CACHE)).addAll(APP.map(u=>new Request(u,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k.startsWith('mundi-')&&![CACHE,PESADOS,BANDERAS,FONDOS].includes(k))await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope)||u.pathname.startsWith(ESPANA))return;
  e.respondWith((async()=>{
    const c=await caches.open(cajon(u));
    const hay=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});if(hay)return hay;
    const r=await fetch(e.request);if(r.ok&&fondo(u))e.waitUntil(c.put(e.request,r.clone()));
    return r;
  })());
});
