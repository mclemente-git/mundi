// Junta las banderas de comunidades y provincias en iconos/banderas.webp (88 × 66) y iconos/grandes.webp (264 × 198), de 8 columnas y en el orden de BAND (app.js).
// Uso: node banderas.cjs <carpeta iso3166-2-flags/ES de amckenna41/iso3166-flags>
const{chromium}=require('playwright'),fs=require('fs'),raiz=__dirname+'/..';
(async()=>{
  const L=fs.readFileSync(raiz+'/app.js','utf8').match(/const BAND='([^']+)'/)[1].split(' '),b=await chromium.launch(),p=await b.newPage();
  const src=L.map(i=>'data:image/svg+xml;base64,'+fs.readFileSync(`${process.argv[2]}/ES-${i.split('-').pop()}.svg`).toString('base64'));
  for(const[W,f]of[[88,'banderas'],[264,'grandes']]){
    const u=await p.evaluate(async([src,W])=>{
      const H=W*.75,c=document.createElement('canvas');c.width=W*8;c.height=H*Math.ceil(src.length/8);const x=c.getContext('2d');x.imageSmoothingQuality='high';
      for(const[i,s]of src.entries()){const m=new Image();m.src=s;await m.decode();const X=i%8*W,Y=(i>>3)*H;x.fillStyle='#fff';x.fillRect(X,Y,W,H);x.drawImage(m,X,Y,W,H)}
      return c.toDataURL('image/webp',.88)},[src,W]);
    fs.writeFileSync(`${raiz}/iconos/${f}.webp`,Buffer.from(u.split(',')[1],'base64'));
  }
  await b.close();console.log(L.length);
})();
