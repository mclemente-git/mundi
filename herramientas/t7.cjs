/* Pantalla de iPhone con la app instalada: al abrir (62 px corta) y con la altura completa. El menú debe acabar en el borde de lo que iOS deja dibujar, y la raíz medir toda la pantalla. */
const{chromium}=require('playwright');
(async()=>{const b=await chromium.launch();let mal=0;
const mide=async(nombre,alto,sup,instalada,espera)=>{
  const c=await b.newContext({viewport:{width:440,height:alto},screen:{width:440,height:956},hasTouch:true,isMobile:true});const p=await c.newPage();
  p.on('pageerror',e=>{mal++;console.log('PE',e.message)});
  if(instalada)await p.addInitScript(()=>Object.defineProperty(navigator,'standalone',{value:true}));
  const s=await c.newCDPSession(p);await s.send('Emulation.setSafeAreaInsetsOverride',{insets:{top:sup,bottom:34}});
  await p.goto('http://localhost:8123/');await p.waitForFunction(()=>document.querySelector('#cargando').hidden,null,{timeout:40000});
  const f=()=>p.evaluate(()=>['nav','#vista-mapa','#techo'].map(q=>document.querySelector(q).getBoundingClientRect().bottom));
  const r=await f();if(r[0]!==espera)mal++;console.log(nombre,r,r[0]===espera?'bien':'MAL');
  return{p,f};
};
const a=await mide('al abrir, corta',894,62,true,894);
await a.p.setViewportSize({width:440,height:956});await a.p.waitForTimeout(400);const r=await a.f();if(r[0]!==956)mal++;console.log('iOS corrige la altura',r);
const S=n=>a.p.waitForTimeout(1500).then(()=>a.p.screenshot({path:'/tmp/i'+n+'.png'}));
await S(1);await a.p.click('#mas');await a.p.fill('#busca','noruega');await a.p.click('[data-ver="NO"]');await S(2);await a.p.click('.cerrar');await a.p.waitForTimeout(500);
await a.p.click('#tab-pasaporte');await S(3);await a.p.evaluate(()=>document.querySelector('#vista-pasaporte').scrollTop=620);await S(4);
const co=await a.p.evaluate(()=>document.documentElement.className);console.log('clases con altura completa:',co);if(/corta/.test(co))mal++;
const z=await mide('sigue corta',894,62,true,894);await z.p.waitForTimeout(1800);console.log('sigue corta',await z.f(),await z.p.evaluate(()=>document.documentElement.className));await z.p.screenshot({path:'/tmp/i5.png'});
await mide('barra de estado aparte',894,0,true,894);
await mide('en el navegador',894,0,false,894);
await b.close();process.exit(mal?1:0)})().catch(e=>{console.log('FALLO',e.message.slice(0,500));process.exit(1)});
