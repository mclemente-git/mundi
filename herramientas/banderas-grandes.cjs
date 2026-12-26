// Banderas de 264 × 198 para el tema Banderas, una por archivo: iconos/grandes/<código>.webp (países, de flag-icons)
// Las de regiones las saca banderas-regiones.cjs en iconos/grandes/r/<país>.webp. Uso: node banderas-grandes.cjs <carpeta flags/4x3 de flag-icons>
const{chromium}=require('playwright'),fs=require('fs'),path=require('path'),raiz=path.join(__dirname,'..'),A=process.argv[2];
const ids=JSON.parse(fs.readFileSync(raiz+'/datos/lugares.json')).paises.map(p=>p[0]);
(async()=>{
  fs.mkdirSync(raiz+'/iconos/grandes',{recursive:true});const b=await chromium.launch();let n=0;
  await Promise.all([0,1,2,3].map(async k=>{const p=await b.newPage();for(let i=k;i<ids.length;i+=4){
    const f=`${A}/${ids[i].toLowerCase()}.svg`;if(!fs.existsSync(f)){console.log('falta',ids[i]);continue}
    const u=await p.evaluate(async s=>{const m=new Image();m.src=s;await m.decode();const c=document.createElement('canvas');c.width=264;c.height=198;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,264,198);return c.toDataURL('image/webp',.88)},'data:image/svg+xml;base64,'+fs.readFileSync(f).toString('base64'));
    fs.writeFileSync(`${raiz}/iconos/grandes/${ids[i]}.webp`,Buffer.from(u.split(',')[1],'base64'));n++}}));
  await b.close();console.log(n);
})();
