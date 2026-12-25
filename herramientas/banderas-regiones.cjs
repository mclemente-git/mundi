// Junta las banderas de regiones en iconos/banderas-regiones.webp, en el orden de REGB (app.js).
// Uso: node banderas-regiones.cjs <carpeta con <código>.svg|png|jpg de amckenna41/iso3166-flags> <carpeta norway de KGeography 19.08>
const{chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{
  const raiz=path.join(__dirname,'..'),[,,A,K]=process.argv;
  const ids=fs.readFileSync(raiz+'/app.js','utf8').match(/REGB='([^']+)'/)[1].split(' ');
  const otro={'ES-S':'ES-CB','NO-TROMS':'NO-54'};
  /* escudos sin bandera en la colección */
  const esc={'NO-BUSKERUD':['buskerud',1],'NO-VESTFOLD':['vestfold',1],'NO-TELEMARK':['telemark',1],'NO-FINNMARK':['finnmark',1]};
  const svg={'NO-AKERSHUS':'<rect width="88" height="66" fill="#0a85cf"/><path fill="#fff" d="M0 66V50h12V40h11V30h10V20h22v10h10v10h11v10h12v16z"/>',
    'MD-SN':'<rect width="88" height="66" fill="#de0000"/><rect y="24.75" width="88" height="16.5" fill="#009a00"/>', // Transnistria: la colección trae la de Moldavia
    'NO-STFOLD':'<rect width="88" height="66" fill="#e30613"/><g fill="#ffdd00"><path d="M0 8 0 24 62 66 88 66z"/><path d="M12 0h14l62 46v14z" /><path d="M46 0h14l28 20v11z"/></g>'};
  const src=ids.map(i=>{
    if(svg[i])return{s:'data:image/svg+xml;base64,'+Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 66" width="88" height="66">${svg[i]}</svg>`).toString('base64')};
    if(esc[i])return{s:'data:image/png;base64,'+fs.readFileSync(`${K}/${esc[i][0]}.png`).toString('base64'),campo:esc[i][1]};
    const f=['svg','png','jpg'].map(e=>`${A}/${otro[i]||i}.${e}`).find(f=>fs.existsSync(f));if(!f)throw Error('falta '+i);
    return{s:`data:image/${{svg:'svg+xml',png:'png',jpg:'jpeg'}[f.slice(-3)]};base64,`+fs.readFileSync(f).toString('base64'),cuad:i==='NO-18'?'#ffdd00':i==='NO-50'?'#fff':''};
  });
  const b=await chromium.launch(),p=await b.newPage();
  const u=await p.evaluate(async src=>{
    const W=88,H=66,N=8,c=document.createElement('canvas');c.width=W*N;c.height=H*Math.ceil(src.length/N);const x=c.getContext('2d');
    for(const[i,{s,campo,cuad}]of src.entries()){
      const m=new Image();m.src=s;await m.decode();const X=i%N*W,Y=(i/N|0)*H,r=(m.naturalWidth||3)/(m.naturalHeight||2);
      x.fillStyle=cuad||'#fff';x.fillRect(X,Y,W,H);
      if(campo){ // se borra el borde del escudo y queda la figura sobre el campo
        const t=document.createElement('canvas'),h=H*.98,w=h*r;t.width=Math.ceil(w)*4;t.height=Math.ceil(h)*4;const y=t.getContext('2d');y.drawImage(m,0,0,t.width,t.height);
        const d=y.getImageData(0,0,t.width,t.height),a=d.data,o=new Uint8Array(t.width*t.height),e=Math.round(t.width*.045);
        for(let q=0;q<t.height;q++)for(let z=0;z<t.width;z++){let ok=1;for(const[g,k]of[[e,0],[-e,0],[0,e],[0,-e],[e*.7,e*.7],[-e*.7,e*.7]]){const zz=Math.round(z+g),qq=Math.round(q+k);if(zz<0||qq<0||zz>=t.width||qq>=t.height||a[(qq*t.width+zz)*4+3]<200){ok=0;break}}o[q*t.width+z]=ok}
        for(let k=0;k<o.length;k++)if(!o[k])a[k*4+3]=0;
        const n={};for(let k=0;k<o.length;k++)if(o[k]){const g=a.slice(k*4,k*4+3).join();n[g]=(n[g]||0)+1} // color del campo: el que más se repite
        x.fillStyle=`rgb(${Object.entries(n).sort((p,q)=>q[1]-p[1])[0][0]})`;x.fillRect(X,Y,W,H);y.putImageData(d,0,0);x.drawImage(t,X+(W-w)/2,Y+(H-h)/2,w,h);
      }else if(cuad){x.drawImage(m,X+(W-H*r)/2,Y,H*r,H)}
      else x.drawImage(m,X,Y,W,H);
    }
    return c.toDataURL('image/webp',.88);
  },src);
  fs.writeFileSync(raiz+'/iconos/banderas-regiones.webp',Buffer.from(u.split(',')[1],'base64'));await b.close();console.log(ids.length);
})();
