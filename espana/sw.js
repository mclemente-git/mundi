/* Permite abrir Mundi España sin conexión. Sube VERSION en cada cambio para que llegue a los móviles.
   Las cachés empiezan por «espana-»: el service worker de Mundi borra las que empiezan por «mundi-». */
const VERSION='8',CACHE='espana-app-'+VERSION;
/* mapa, banderas, biblioteca y letras van aparte para no descargarlos otra vez en cada versión: sube este número solo si cambian */
const PESADOS='espana-mapas-6';
const APP=['./','app.js','temas.js','banderas.js','encajes.js','sellos.js','almacen.js','estilo.css','manifest.webmanifest','iconos/espana-180.png','iconos/espana-192.png','iconos/espana-512.png','iconos/inicio.webp',...'espana noche carbon satelite rascar banderas puntos'.split(' ').map(t=>`iconos/temas/${t}.webp`)];
const MAPAS=['datos/espana.json','datos/lugares.json','datos/municipios-1.bin','datos/municipios-2.bin','iconos/banderas.webp','iconos/grandes.webp','../lib/maplibre-gl.mjs','../lib/maplibre-gl-worker.mjs','../lib/maplibre-gl.css',
  ...[500,600,700,800].flatMap(n=>[`../fuentes/figtree-latin-${n}-normal.woff2`,`../fuentes/figtree-latin-ext-${n}-normal.woff2`])];
/* foto del tema Satélite: se guarda la primera vez que se usa. Sube este número si se rehace */
const FONDOS='espana-fondos-1',fondo=u=>/\/fondos\//.test(u.pathname);
const cajon=u=>fondo(u)?FONDOS:/\/(datos|lib|fuentes)\/|\/iconos\/(banderas|grandes)\.webp/.test(u.pathname)?PESADOS:CACHE,RAIZ=new URL('../',self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil((async()=>{
  for(const[n,l]of[[PESADOS,MAPAS]]){
    const m=await caches.open(n);
    await Promise.all(l.map(async u=>{if(!await m.match(u))await m.add(new Request(u,{cache:'reload'}))}));
  }
  await(await caches.open(CACHE)).addAll(APP.map(u=>new Request(u,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const claves=await caches.keys();
  for(const k of claves)if(k.startsWith('espana-')&&![CACHE,PESADOS,FONDOS].includes(k))await caches.delete(k);
  await self.clients.claim();
  /* hasta la versión 5 la página no sabía recargarse sola al llegar una nueva. Sin await: la recarga espera a que esto termine */
  if(claves.some(k=>/^espana-app-[1-5]$/.test(k)))for(const c of await self.clients.matchAll({type:'window'}))c.navigate(c.url).catch(()=>{});
})()));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(RAIZ))return;
  e.respondWith((async()=>{
    const c=await caches.open(cajon(u));
    const hay=await c.match(e.request.mode==='navigate'?'./':e.request,{ignoreSearch:true});if(hay)return hay;
    const r=await fetch(e.request);if(r.ok&&fondo(u))e.waitUntil(c.put(e.request,r.clone()));
    return r;
  })());
});
