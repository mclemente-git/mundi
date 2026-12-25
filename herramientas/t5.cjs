const{chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:430,height:932},hasTouch:true,isMobile:true});const p=await c.newPage();p.setDefaultTimeout(9000);
p.on('console',m=>['error','warning'].includes(m.type())&&!/ReadPix/.test(m.text())&&console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('PE',e.message));
const li=()=>p.waitForFunction(()=>document.querySelector('#cargando').hidden,null,{timeout:40000});
const S=async(n,t=1700)=>{await p.waitForTimeout(t);await p.screenshot({path:'/tmp/w'+n+'.png'})};
await p.goto('http://localhost:8123/');await li();
await p.evaluate(async()=>{const m=await import('./almacen.js');const c=[];for(const i of ['ES-MD','ES-AN','ES-CT','ES-AR','ES-CL','FR-IDF','FR-OCC','IT-52','PT-11','DE-BY','NO-46','GB-ENG','US-NY','US-CA','IS','c1159151503','c1159151613','JP-13','MT','TH-10','ID-BA','PL','AD','AL','AT','HR','SC'])c.push(['marca/'+i,{e:1,t:1}]);c.push(['marca/ES-VC',{e:2,t:1}],['marca/ES',{e:2,t:1}],['marca/PE',{e:3,t:1}],['viaje/a',{n:'Interrail',d:'2025-07-01',h:'2025-07-14',l:['CZ','AT-9','HU-BU'],x:''}]);
const l=(await(await fetch('datos/lugares.json')).json());l.ciudades.filter(c=>l.regiones[c[2]][0].startsWith('ES-')).slice(0,25).forEach(x=>c.push(['marca/c'+x[0],{e:1,t:1}]));await m.guardar(c)});
await p.reload();await li();
const ir=async(q,id)=>{await p.click('#mas');await p.fill('#busca',q);await p.click(`[data-ver="${id}"]`)};
if(process.argv[2]=='a'){
await ir('polonia','PL');await S(1);await p.click('.hoja [data-opciones]');await S(2,700);await p.click('.volver');await p.waitForTimeout(400);await p.click('.cerrar');await S(3,800);
await p.touchscreen.tap(215,300);await S(4);await p.click('.cerrar');
}else if(process.argv[2]=='b'){
await ir('españa','ES');await p.click('.flota [data-dentro]');await S(5);await p.click('[data-p=regiones]');await S(6);
await p.click('.pagina [data-marca="ES-GA"]');await p.click('.pagina [data-quiero="ES-MD"]');await S(7,900);
await p.evaluate(()=>{const h=document.querySelector('.asa').getBoundingClientRect(),o=(t,y)=>document.querySelector('.asa').dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:1,clientX:200,clientY:y}));HTMLElement.prototype.setPointerCapture=()=>{};o('pointerdown',h.y+5);o('pointermove',h.y-200);o('pointerup',h.y-200)});await S(8,900);
await p.click('#a-mundo');await S(9);
}else{
await p.click('#zona');await S(10,800);await p.click('[data-v=regiones]');await p.waitForTimeout(700);await p.click('#tab-pasaporte');await S(11,1200);
await p.evaluate(()=>document.querySelector('#vista-pasaporte').scrollTop=620);await S(12,400);await p.click('#p-modo',{force:true}).catch(()=>console.log('modo'));await S(13,400);await p.click('[data-pp=quiero]');await S(14,500);await p.click('[data-pp=viajes]');await S(15,500);
const[d]=await Promise.all([p.waitForEvent('download'),p.click('#comparte')]);await d.saveAs('/tmp/share.png');
}
await b.close()})().catch(e=>{console.log('FALLO',e.message.slice(0,500));process.exit(1)})
