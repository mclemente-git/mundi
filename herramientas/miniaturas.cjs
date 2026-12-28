/* Miniaturas de los temas: node herramientas/miniaturas.cjs [tema…], con la app servida en localhost:8123 */
const{chromium}=require('playwright'),fs=require('fs'),R=__dirname+'/../';
(async()=>{
  const b=await chromium.launch(),c=await b.newContext({viewport:{width:440,height:894},deviceScaleFactor:2,serviceWorkers:'block'}),p=await c.newPage();
  await p.route('**/app.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(R+'app.js','utf8')+';window.__m=()=>mapa;window.__c=cambiar;window.__T=TEMAS'}));
  const espera=async()=>{await p.waitForFunction(()=>document.querySelector('#cargando').hidden,null,{timeout:60000});await p.waitForTimeout(3000)}; // y a que el globo acabe de entrar
  await p.goto('http://localhost:8123/');await espera();
  await p.evaluate(async()=>{const m=await import('./almacen.js'),L='ES FR IT DE GB PT MA EG NO TR ZA CI GR NG PL'.split(' ');await m.guardar([...L.map(x=>['marca/'+x,{e:1,t:1}]),['marca/KE',{e:3,t:1}],['marca/CD',{e:3,t:1}],['marca/DZ',{e:2,t:1}]])});
  await p.reload();await espera();fs.mkdirSync(R+'iconos/temas',{recursive:true});
  const temas=process.argv.slice(2).length?process.argv.slice(2):await p.evaluate(()=>Object.keys(__T));
  for(const t of temas){
    await p.evaluate(t=>{__c({tema:t});const m=__m();for(const l of['mares','np','nr','c','cd','cm','pq'])m.setLayoutProperty(l,'visibility','none');m.jumpTo({center:[14,24]})},t);
    await p.waitForTimeout(5000);
    /* el globo ocupa algo más de 440 puntos: se reduce para que quepa el círculo */
    const u=await p.evaluate(async()=>{const m=__m(),z=m.getZoom();m.jumpTo({zoom:z-.35});await new Promise(r=>setTimeout(r,2500));return m.getZoom()});
    const png=await p.screenshot(),r=await p.evaluate(async s=>{
      const m=__m(),q=m.project(m.getCenter()),i=await createImageBitmap(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]));
      const v=200*new DOMMatrix(document.querySelector('#halo').style.transform).a; // radio visible del globo, el mismo del halo
      const c=document.createElement('canvas');c.width=c.height=240;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,(q.x-v)*2,(q.y-v)*2,v*4,v*4,0,0,240,240);
      return[c.toDataURL('image/webp',.86).split(',')[1],v,q.x,q.y,m.getZoom()]},png.toString('base64'));
    fs.writeFileSync(`${R}iconos/temas/${t}.webp`,Buffer.from(r[0],'base64'));console.log(t,...r.slice(1));
    await p.evaluate(()=>{const m=__m();m.jumpTo({zoom:m.getZoom()+.35})});
  }
  await b.close();
})();
