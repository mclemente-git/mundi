/* Miniaturas de los temas: node herramientas/miniaturas.cjs, con el repositorio servido en localhost:8123 */
const{chromium}=require('playwright'),fs=require('fs'),R=__dirname+'/../';
(async()=>{
  const b=await chromium.launch(),c=await b.newContext({viewport:{width:300,height:620},deviceScaleFactor:2,serviceWorkers:'block'}),p=await c.newPage();
  await p.route('**/espana/app.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(R+'app.js','utf8')+';window.__m=()=>mapa;window.__c=cambiar;window.__T=TEMAS;window.__k=marcar'}));
  await p.goto('http://localhost:8123/espana/');await p.waitForFunction(()=>window.__m&&document.querySelector('#cargando').hidden,null,{timeout:60000});await p.waitForTimeout(3000);
  await p.evaluate(async()=>{for(const x of'AN-SE AN-GR CT-B CT-T GA-C VC-V CL-LE CL-BU AR-Z EX-CC MD-M'.split(' '))await __k(x,1);await __k('PV-SS',2);await __k('CM-AB',3);await __k('IB-MAL',3)});
  await p.evaluate(()=>{window.__z=__m().getZoom()});
  for(const t of await p.evaluate(()=>Object.keys(__T))){
    await p.evaluate(t=>{__c({tema:t});const m=__m();for(const l of['mares','np','nr','c','cd','cm','pq'])m.setLayoutProperty(l,'visibility','none');m.jumpTo({center:[-3.2,40],zoom:__z-.38})},t);
    await p.waitForTimeout(2500);
    const png=await p.screenshot(),u=await p.evaluate(async s=>{
      const m=__m(),q=m.project(m.getCenter()),i=await createImageBitmap(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))])),v=136;
      const c=document.createElement('canvas');c.width=c.height=240;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,(q.x-v)*2,(q.y-v)*2,v*4,v*4,0,0,240,240);
      return c.toDataURL('image/webp',.86).split(',')[1]},png.toString('base64'));
    fs.writeFileSync(`${R}iconos/temas/${t}.webp`,Buffer.from(u,'base64'));
  }
  await b.close();
})();
