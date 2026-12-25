// actualización desde la versión publicada, con datos y sin perderlos
const{chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');let raiz='/tmp/vieja';
const M={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.webmanifest':'application/json'};
http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u.endsWith('/'))u+='index.html';fs.readFile(raiz+u,(e,d)=>{r.writeHead(e?404:200,{'content-type':M[path.extname(u)]||'text/plain'});r.end(d)})}).listen(8140);
(async()=>{const b=await chromium.launch(),c=await b.newContext({viewport:{width:390,height:844}}),p=await c.newPage();p.on('pageerror',e=>console.log('PE',e.message));
const li=()=>p.waitForFunction(()=>document.querySelector('#cargando').hidden,null,{timeout:45000}),U='http://localhost:8140/';
await p.goto(U+'README.md');await p.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready});await p.goto(U);await li();
await p.click('#mas');await p.fill('#busca','portugal');await p.click('[data-marca=PT]');await p.fill('#busca','peru');await p.click('[data-ver=PE]');await p.click('[data-estado="3"]');await p.waitForTimeout(400);
console.log('vieja',await p.evaluate(()=>caches.keys()));
raiz='/home/user/mundi';await p.evaluate(async()=>{const r=await navigator.serviceWorker.getRegistration();const l=new Promise(k=>navigator.serviceWorker.addEventListener('controllerchange',k,{once:true}));await r.update();await l});
await c.setOffline(true);await p.reload();await li();await p.click('#tab-pasaporte');
console.log('nueva sin conexión',await p.evaluate(()=>caches.keys()),await p.textContent('.cifras b'),await p.textContent('.panel section .ir'));await p.click('[data-pp=quiero]');console.log('quiero:',await p.textContent('.panel section .ir b'));
console.log('banderas',await p.evaluate(async()=>(await fetch('iconos/banderas.webp')).status));await b.close();process.exit()})().catch(e=>{console.log('FALLO',e.message.slice(0,400));process.exit(1)});
