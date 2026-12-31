// Dibuja el logo de Mundi España: el mapa plegado de Mundi con España en los colores de su bandera. Iconos de la app y láminas de la pantalla de inicio.
// Las animaciones con las que se despliega son las de Mundi (../../herramientas/icono.cjs). Uso: node icono.cjs
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),raiz=path.join(__dirname,'..');
const H=470,ROJO='#c8102e',GUALDA='#ffc400',OSC=['#a00c24','#e0a500'];
const t=JSON.parse(fs.readFileSync(raiz+'/datos/espana.json')),{scale:[a,b],translate:[c,d]}=t.transform;
const arcs=t.arcs.map(q=>{let x=0,y=0;return q.map(([m,n])=>[(x+=m)*a+c,(y+=n)*b+d])});
const merc=f=>Math.log(Math.tan(Math.PI/4+f*Math.PI/360))*180/Math.PI,yT=merc(43.8),K=(H-76)/(yT-merc(35.95)),X0=400-(-9.3+4.35)/2*K-14;
const P=([l,f])=>[X0+l*K,38+(yT-merc(f))*K],C=([l,f])=>[70+(l+18.2)*K*.8,H-48-(merc(f)-merc(27.6))*K*.8]; // Canarias, más pequeñas, en la esquina
let forma='';
for(const o of t.objects.p.geometries){if(!o.arcs)continue;const id=o.properties.k;if(id==='CE'||id==='ML')continue;for(const q of o.type==='Polygon'?[o.arcs]:o.arcs){
  const w=[];for(const i of q[0])w.push(...(i<0?arcs[~i].slice().reverse():arcs[i]).map(id==='CN'?C:P));
  let ar=0;for(let i=1;i<w.length;i++)ar+=w[i-1][0]*w[i][1]-w[i][0]*w[i-1][1];if(Math.abs(ar)<110)continue;
  let p=null,n=0;for(const z of w){if(p&&Math.hypot(z[0]-p[0],z[1]-p[1])<2.500)continue;forma+=(n++?'L':'M')+z[0].toFixed(1)+' '+z[1].toFixed(1);p=z}forma+='Z';
}}
const FONDO=['#8d1022','#4a0710'];
/* cada cara es la bandera con España en claro; las caras pares van en sombra */
const hoja=s=>`<rect width="804" height="${H}" fill="${s?OSC[0]:ROJO}"/><rect y="118" width="804" height="234" fill="${s?OSC[1]:GUALDA}"/><path d="${forma}" fill="none" stroke="${s?'#7d0a1c':'#8d1022'}" stroke-width="7" stroke-linejoin="round"/><path d="${forma}" fill="${s?'#eadfd6':'#fffdf8'}" stroke="${s?'#eadfd6':'#fffdf8'}" stroke-width="1.6"/>`;
const cara=i=>{const sube=i%2===0;return{W:198,sh:sube?-118:118,x:116+i*198,y:277+(sube?59:-59)}};
const lam=i=>`<g transform="translate(${-200*i})">${hoja(i%2)}</g>`;
const mapa=[0,1,2,3].map(i=>{const{W,sh,x,y}=cara(i);return`<g transform="matrix(${W/200} ${sh/200} 0 1 ${x} ${y})"><clipPath id="c${i}"><rect width="200.6" height="${H}"/></clipPath><g clip-path="url(#c${i})">${lam(i)}</g></g>`}).join('');
const icono=(s,k)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${s}" height="${s}"><linearGradient id="g" x2="0" y2="1"><stop stop-color="${FONDO[0]}"/><stop offset="1" stop-color="${FONDO[1]}"/></linearGradient><rect width="1024" height="1024" fill="url(#g)"/><g transform="translate(512 512) scale(${k}) translate(-512 -512)">${mapa}</g></svg>`;
const laminas=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 804 ${H}" width="804" height="${H}">${[0,1,2,3].map(i=>`<svg x="${201*i}" width="201" height="${H}">${lam(i)}</svg>`).join('')}</svg>`;
(async()=>{
  const b=await chromium.launch(),p=await b.newPage();
  const pinta=async(svg,w,h,tipo,f)=>{const u=await p.evaluate(async([s,w,h,t])=>{const m=new Image();m.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);await m.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,w,h);return c.toDataURL(t,.92)},[svg,w,h,tipo]);fs.writeFileSync(f,Buffer.from(u.split(',')[1],'base64'))};
  for(const s of[180,192,512])await pinta(icono(s,1),s,s,'image/png',`${raiz}/iconos/espana-${s}.png`);
  await pinta(icono(512,.8),512,512,'image/png',raiz+'/iconos/espana-mascara-512.png');
  await pinta(laminas,804,H,'image/webp',raiz+'/iconos/inicio.webp');
  await b.close();
})();
