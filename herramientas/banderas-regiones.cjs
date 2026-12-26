// Junta las banderas de regiones en iconos/regiones/<país>.webp, en el orden de REGB (app.js).
// Uso: node banderas-regiones.cjs <carpeta iso3166-2-flags de amckenna41/iso3166-flags> <carpeta norway de KGeography 19.08> [regiones | grandes/r]
const{chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
  const raiz=path.join(__dirname,'..'),[,,A,K,solo]=process.argv;
  const REGB=new Function(fs.readFileSync(raiz+'/app.js','utf8').match(/const REGB=\{[^}]+\};/)[0]+'return REGB')();
  /* códigos propios de la app (regiones que no traían el ISO) y su código en la colección */
  const otro={'ES-S':'ES-CB','NO-TROMS':'NO-54','MX-FEDERAL':'MX-CMX','BE-BRUSSELSHOOFDS':'BE-BRU','BE-WALLONNEGEWEST':'BE-WAL','GR-MONTEATHOS':'GR-69'};
  for(const[c,s]of Object.entries({EE:'PARNUMAAKOND 68 LAANEMAAKOND 56 IDAVIRUMAAKOND 45 LAANEVIRUMAAKO 60 TARTUMAAKOND 79 VALGAMAAKOND 81 POLVAMAAKOND 64 JARVAMAAKOND 52 RAPLAMAAKOND 71 VORUMAAKOND 87 JOGEVAMAAKOND 50',
    PL:'SUBCARPATHIANV 18 PODLASKIEVOIVO 20 ODZVOIVODESHIP 10 LOWERSILESIANV 02 OPOLEVOIVODESH 16 SWIETOKRZYSKIE 26 MASOVIANVOIVOD 14 GREATERPOLANDV 30 LESSERPOLANDVO 12 LUBUSZVOIVODES 08 KUYAVIANPOMERA 04 POMERANIANVOIV 22 WESTPOMERANIAN 32 LUBLINVOIVODES 06 WARMIANMASURIA 28 SILESIANVOIVOD 24'}))
    s.split(' ').forEach((k,i,a)=>{if(i%2)otro[`${c}-${a[i-1]}`]=`${c}-${k}`});
  /* escudos sin bandera en la colección */
  const esc={'NO-BUSKERUD':['buskerud',1],'NO-VESTFOLD':['vestfold',1],'NO-TELEMARK':['telemark',1],'NO-FINNMARK':['finnmark',1],'CH-AR':['',1]};
  const svg={'NO-AKERSHUS':'<rect width="88" height="66" fill="#0a85cf"/><path fill="#fff" d="M0 66V50h12V40h11V30h10V20h22v10h10v10h11v10h12v16z"/>',
    'MD-SN':'<rect width="88" height="66" fill="#de0000"/><rect y="24.75" width="88" height="16.5" fill="#009a00"/>', // Transnistria: la colección trae la de Moldavia
    'NO-STFOLD':'<rect width="88" height="66" fill="#e30613"/><g fill="#ffdd00"><path d="M0 8 0 24 62 66 88 66z"/><path d="M12 0h14l62 46v14z" /><path d="M46 0h14l28 20v11z"/></g>'};
  const T={svg:'svg+xml',png:'png',jpg:'jpeg',jpeg:'jpeg'},b=await chromium.launch(),p=await b.newPage();let total=0;
  fs.mkdirSync(raiz+'/iconos/regiones',{recursive:true});
  for(const[pais,lista]of Object.entries(REGB)){
  const src=lista.split(' ').map(k=>{const cu=k.endsWith('*'),i=pais+'-'+k.replace('*','');
    if(svg[i])return{s:'data:image/svg+xml;base64,'+Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 66" width="88" height="66">${svg[i]}</svg>`).toString('base64')};
    if(esc[i]?.[0])return{s:'data:image/png;base64,'+fs.readFileSync(`${K}/${esc[i][0]}.png`).toString('base64'),campo:esc[i][1]};
    const f=Object.keys(T).map(e=>`${A}/${pais}/${otro[i]||i}.${e}`).find(f=>fs.existsSync(f));if(!f)throw Error('falta '+i);
    return{s:`data:image/${T[f.split('.').pop()]};base64,`+fs.readFileSync(f).toString('base64'),campo:!!esc[i],cu,alta:pais==='LI',cuad:i==='NO-18'?'#ffdd00':i==='NO-50'?'#fff':''};
  });
  for(const[ancho,carpeta]of[[88,'regiones'],[264,'grandes/r']]){ // grandes: las del tema Banderas
  const u=await p.evaluate(async([src,W])=>{
    const H=W*.75,N=8,c=document.createElement('canvas');c.width=W*N;c.height=H*Math.ceil(src.length/N);const x=c.getContext('2d');
    for(const[i,{s,campo,cuad,cu,alta}]of src.entries()){
      const m=new Image();m.src=s;await m.decode();const X=i%N*W,Y=(i/N|0)*H,r=(m.naturalWidth||3)/(m.naturalHeight||2);
      x.fillStyle=cuad||'#fff';x.fillRect(X,Y,W,H);
      if(campo){ // se borra el borde del escudo y queda la figura sobre el campo
        const t=document.createElement('canvas'),h=H*.98,w=h*r*(cu?W/H:1);t.width=Math.ceil(w)*4;t.height=Math.ceil(h)*4;const y=t.getContext('2d');y.drawImage(m,0,0,t.width,t.height);
        const d=y.getImageData(0,0,t.width,t.height),a=d.data,o=new Uint8Array(t.width*t.height),e=Math.round(t.width*.045);
        for(let q=0;q<t.height;q++)for(let z=0;z<t.width;z++){let ok=1;for(const[g,k]of[[e,0],[-e,0],[0,e],[0,-e],[e*.7,e*.7],[-e*.7,e*.7]]){const zz=Math.round(z+g),qq=Math.round(q+k);if(zz<0||qq<0||zz>=t.width||qq>=t.height||a[(qq*t.width+zz)*4+3]<200){ok=0;break}}o[q*t.width+z]=ok}
        for(let k=0;k<o.length;k++)if(!o[k])a[k*4+3]=0;
        const n={};for(let k=0;k<o.length;k++)if(o[k]){const g=a.slice(k*4,k*4+3).join();n[g]=(n[g]||0)+1} // color del campo: el que más se repite
        x.fillStyle=`rgb(${Object.entries(n).sort((p,q)=>q[1]-p[1])[0][0]})`;x.fillRect(X,Y,W,H);y.putImageData(d,0,0);x.drawImage(t,X+(W-w)/2,Y+(H-h)/2,w,h);
      }else if(cuad){x.drawImage(m,X+(W-H*r)/2,Y,H*r,H)}
      else if(alta)x.drawImage(m,0,0,m.naturalWidth,m.naturalWidth*.75,X,Y,W,H); // Liechtenstein: banderas verticales, se ve la parte de arriba
      else{ // sin el margen transparente que traen algunas
        const t=document.createElement('canvas');t.width=W*4;t.height=H*4;const y=t.getContext('2d');y.drawImage(m,0,0,t.width,t.height);
        const d=y.getImageData(0,0,t.width,t.height).data;let a=t.width,b=t.height,e=0,g=0;
        for(let q=0;q<t.height;q++)for(let z=0;z<t.width;z++)if(d[(q*t.width+z)*4+3]>127){a=Math.min(a,z);e=Math.max(e,z+1);b=Math.min(b,q);g=Math.max(g,q+1)}
        x.save();x.beginPath();x.rect(X,Y,W,H);x.clip();x.imageSmoothingQuality='high';
        const kx=W/(e-a)*t.width,ky=H/(g-b)*t.height;x.drawImage(m,X-a/t.width*kx,Y-b/t.height*ky,kx,ky);x.restore();
      }
    }
    return c.toDataURL('image/webp',.88);
  },[src,ancho]);
  if(!solo||solo===carpeta){fs.mkdirSync(`${raiz}/iconos/${carpeta}`,{recursive:true});fs.writeFileSync(`${raiz}/iconos/${carpeta}/${pais}.webp`,Buffer.from(u.split(',')[1],'base64'))}
  }
  total+=src.length;
  }
  await b.close();console.log(total);
})();
