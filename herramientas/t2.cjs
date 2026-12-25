const{chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:430,height:932},deviceScaleFactor:1,hasTouch:true,isMobile:true});const p=await c.newPage();p.setDefaultTimeout(6000);
p.on('console',m=>['error','warning'].includes(m.type())&&console.log(m.text().slice(0,300)));p.on('pageerror',e=>console.log('PE',e.message));
const t=Date.now();await p.goto('http://localhost:8123/');await p.waitForFunction(()=>document.querySelector('#cargando').hidden,null,{timeout:40000}).catch(()=>console.log('no carga'));console.log('carga',Date.now()-t);await p.waitForTimeout(2500);
await p.screenshot({path:'/tmp/1.png'});
const S=async n=>{await p.waitForTimeout(1600);await p.screenshot({path:'/tmp/'+n+'.png'})};
await p.evaluate(async()=>{const m=await import('./almacen.js');const c=[];for(const i of ['ES-MD','ES-AN','ES-CT','ES-AR','ES-CL','FR-IDF','FR-OCC','IT-52','IT-62','PT-11','DE-BY','NO-46','GB-ENG','US-NY','US-CA','IS','c1159151503','c1159151613','JP-13','MT'])c.push(['marca/'+i,{e:1,t:1}]);c.push(['marca/ES-VC',{e:2,t:1}],['marca/JP',{e:3,t:1}],['marca/PE',{e:3,t:1}],['viaje/a',{n:'Interrail <b>',d:'2025-07-01',h:'2025-07-14',l:['CZ','AT-9','HU-BU'],x:''}],['viaje/b',{n:'Futuro',d:'2027-07-01',h:'',l:['VN-HN'],x:''}]);await m.guardar(c)});
await p.reload();await p.waitForFunction(()=>document.querySelector('#cargando').hidden,null,{timeout:40000});
const ir=async(q,id)=>{await p.keyboard.press('Escape');await p.click('#mas');await p.fill('#busca',q);await p.click(`[data-ver="${id}"]`);await p.waitForTimeout(1300)};
if(process.argv[2]=='a'){
await S(3);await p.click('#zona');await p.click('[data-v=regiones]');await S(4);await ir('españa','ES');await S(5);await ir('noruega','NO');await p.click('.cerrar');await S(6);
}else if(process.argv[2]=='b'){
await p.click('#zona');await p.click('[data-v=ciudades]');await p.click('[data-plano="1"]');await p.click('#tema');await p.click('[data-t=burdeos]');await S(7);await p.click('.cerrar');await S(8);
await ir('madrid','c1159151503');await S(9);await p.keyboard.press('Escape');await p.click('#tab-pasaporte');await p.evaluate(()=>document.querySelector('#vista-pasaporte').scrollTop=1e5);await S(10);
}else{
await p.click('#zona');await p.click('[data-v=regiones]');await p.click('#filtro');await S(11);await ir('bélgica','BE');await p.click('.cerrar');await S(12);await ir('praga','CZ-10');await S(13);await p.click('.enlace[data-ver=CZ]');await S(14)}
await b.close()})()