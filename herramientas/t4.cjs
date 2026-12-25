// uso sin conexión: http://localhost cuenta como seguro, pero la app solo registra en https; se registra a mano
const{chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:375,height:667}});const p=await c.newPage();
await p.goto('http://localhost:8123/README.md');await p.evaluate(async()=>{await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready});
await p.waitForTimeout(1500);await c.setOffline(true);await p.goto('http://localhost:8123/');await p.waitForFunction(()=>document.querySelector('#cargando').hidden,null,{timeout:40000});console.log('sin conexión: carga bien');await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,300));process.exit(1)})
