// comprueba que lo elegido cabe en el hueco visible
const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:440,height:956},hasTouch:true,isMobile:true});
await c.route('**/app.js',async r=>{const x=await r.fetch();r.fulfill({response:x,body:await x.text()+';window.T={mapa:()=>mapa,marco,latDe,verLugar,lugares,ponerVista,formas,cerrarHoja}'})});
const p=await c.newPage();p.setDefaultTimeout(9000);p.on('pageerror',e=>console.log('PE',e.message));
await p.goto('http://localhost:8123/',{waitUntil:'domcontentloaded'});await p.waitForTimeout(350);await p.screenshot({path:'/tmp/c0.png'});
await p.waitForFunction(()=>document.querySelector('#cargando').hidden,null,{timeout:40000});await p.waitForTimeout(700);await p.screenshot({path:'/tmp/c1.png'});
const mide=id=>p.evaluate(async id=>{const m=T.mapa(),l=T.lugares.get(id);await new Promise(r=>setTimeout(r,60));m.isMoving()&&await new Promise(r=>m.once('moveend',r));await new Promise(r=>setTimeout(r,60));
 const k=T.marco(l);let a=1e9,b=1e9,c=-1e9,d=-1e9;for(let i=0;i<=12;i++)for(const[x,y]of[[k[0]+(k[2]-k[0])*i/12,k[1]],[k[0]+(k[2]-k[0])*i/12,k[3]],[k[0],k[1]+(k[3]-k[1])*i/12],[k[2],k[1]+(k[3]-k[1])*i/12]]){const q=m.project([x,T.latDe(y)]);a=Math.min(a,q.x);c=Math.max(c,q.x);b=Math.min(b,q.y);d=Math.max(d,q.y)}
 const h=document.querySelector('#hoja').getBoundingClientRect().top;return{id,z:+m.getZoom().toFixed(2),x:[a|0,c|0],y:[b|0,d|0],hoja:h|0,mal:a<0||c>440||b<55||d>h-48}},id);
let i=2;for(const id of['ES-RI','ES-AN','ES-CN','ES-IB','NO-FINNMARK','NO-18','FR-NAQ','US-TX','US-AK','US-MT','IT-82','RU-SA','MD-CU','AD-07','PT-20','CL-MA','ES','PT','NO','US','RU','FJ','MC']){
 const ok=await p.evaluate(id=>{if(!T.lugares.has(id))return 0;T.verLugar(id,true);return 1},id);if(!ok){console.log('no existe',id);continue}
 const r=await mide(id);console.log(r.mal?'MAL':'ok ',JSON.stringify(r));if(['ES-RI','FR-NAQ','NO-18','US-AK'].includes(id)){await p.waitForTimeout(400);await p.screenshot({path:`/tmp/c${i++}.png`})}
 await p.evaluate(()=>T.cerrarHoja())}
await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,500));process.exit(1)});
