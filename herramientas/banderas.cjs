// Junta las banderas (paquete npm flag-icons, MIT) en una sola imagen, por orden alfabético de código.
// Uso: node banderas.cjs <carpeta flags/4x3>
const{chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
  const raiz=path.join(__dirname,'..'),d=process.argv[2];
  const ids=JSON.parse(fs.readFileSync(raiz+'/datos/lugares.json')).paises.map(p=>p[0]).sort();
  const falta=ids.filter(i=>!fs.existsSync(`${d}/${i.toLowerCase()}.svg`));if(falta.length)throw Error('faltan '+falta);
  const src=ids.map(i=>'data:image/svg+xml;base64,'+fs.readFileSync(`${d}/${i.toLowerCase()}.svg`).toString('base64'));
  const b=await chromium.launch(),p=await b.newPage();
  const u=await p.evaluate(async src=>{
    const W=88,H=66,c=document.createElement('canvas');c.width=W*16;c.height=H*Math.ceil(src.length/16);const x=c.getContext('2d');
    await Promise.all(src.map((s,i)=>new Promise((ok,no)=>{const m=new Image();m.onload=()=>{x.drawImage(m,i%16*W,(i>>4)*H,W,H);ok()};m.onerror=no;m.src=s})));
    return c.toDataURL('image/webp',.86);
  },src);
  fs.writeFileSync(raiz+'/iconos/banderas.webp',Buffer.from(u.split(',')[1],'base64'));await b.close();console.log(ids.length);
})();
