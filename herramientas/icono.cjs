// Dibuja el logo «El mapa plegado» (elegido por el usuario el 25-12-2026): iconos de la app, láminas de la pantalla de inicio
// y las animaciones con las que se despliega (se imprimen para pegarlas en estilo.css). Uso: node icono.cjs [animacion]; con «animacion» solo imprime las animaciones
const fs=require('fs'),path=require('path'),{chromium}=require('playwright'),raiz=path.join(__dirname,'..');
const FONDO=['#23157a','#1b0548'],CARA=[['#ffffff','#5b2bf5',1],['#e9dff5','#1b0548',.82]],H=470;
const t=JSON.parse(fs.readFileSync(raiz+'/datos/mundo.json')),{scale:[a,b],translate:[c,d]}=t.transform;
const arcs=t.arcs.map(q=>{let x=0,y=0;return q.map(([m,n])=>[(x+=m)*a+c,(y+=n)*b+d])});
const merc=f=>Math.log(Math.tan(Math.PI/4+f*Math.PI/360)),y0=merc(77),y1=merc(-50);
const P=([l,f])=>[(l+128)/280*800,(y0-merc(Math.max(-80,Math.min(83,f))))/(y0-y1)*H];
let tierra='';
for(const o of t.objects.p.geometries){if(!o.arcs)continue;for(const q of o.type==='Polygon'?[o.arcs]:o.arcs){
  const w=[];for(const i of q[0])w.push(...(i<0?arcs[~i].slice().reverse():arcs[i]).map(P));
  let ar=0;for(let i=1;i<w.length;i++)ar+=w[i-1][0]*w[i][1]-w[i][0]*w[i-1][1];if(Math.abs(ar)<160)continue;
  let p=null,n=0;for(const z of w){if(p&&Math.hypot(z[0]-p[0],z[1]-p[1])<4)continue;tierra+=(n++?'L':'M')+z[0].toFixed(0)+' '+z[1].toFixed(0);p=z}tierra+='Z';
}}
/* cada cara del mapa: ancho, desnivel y esquina, con t de 0 (plegado) a 1 (abierto) */
const mix=(a,b,k)=>a+(b-a)*k;
const cara=(i,t)=>{const W=mix(60,198,t),o=mix(190,118,t),sube=i%2===0;return{W,sh:sube?-o:o,x:512-2*W+i*W,y:512-H/2+(sube?o/2:-o/2)}};
const hoja=i=>{const[f,l,op]=CARA[i%2];return`<rect width="201" height="${H}" fill="${f}"/><path d="${tierra}" transform="translate(${-200*i})" fill="${l}" stroke="${l}" stroke-width="3" stroke-linejoin="round" opacity="${op}"/>`};
const mapa=[0,1,2,3].map(i=>{const{W,sh,x,y}=cara(i,1);return`<g transform="matrix(${W/200} ${sh/200} 0 1 ${x} ${y})"><clipPath id="c${i}"><rect width="200.6" height="${H}"/></clipPath><g clip-path="url(#c${i})">${hoja(i)}</g></g>`}).join('');
const icono=(s,k)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="${s}" height="${s}"><linearGradient id="g" x2="0" y2="1"><stop stop-color="${FONDO[0]}"/><stop offset="1" stop-color="${FONDO[1]}"/></linearGradient><rect width="1024" height="1024" fill="url(#g)"/><g transform="translate(512 512) scale(${k}) translate(-512 -512)">${mapa}</g></svg>`;
const laminas=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 804 ${H}" width="804" height="${H}">${[0,1,2,3].map(i=>`<svg x="${201*i}" width="201" height="${H}">${hoja(i)}</svg>`).join('')}</svg>`;
(async()=>{
  if(!process.argv.includes('animacion'))await imagenes();
  /* 100em = el cuadro de 1024 del dibujo */
  const n=v=>+(v/10.24).toFixed(3),pasos=30,suave=u=>{const s=u**.8;return s*s*s*(s*(6*s-15)+10)}; // arranca y frena despacio
  for(let i=0;i<4;i++)console.log(`@keyframes cara${i+1}{`+[...Array(pasos+1).keys()].map(k=>{const u=k/pasos,{W,sh,x,y}=cara(i,suave(u));return`${+(k*100/pasos).toFixed(2)}%{transform:translate(${n(x)}em,${n(y)}em) skewY(${(Math.atan(sh/W)*180/Math.PI).toFixed(2)}deg) scaleX(${(W/200).toFixed(4)})}`}).join('')+'}');
})();
async function imagenes(){
  const b=await chromium.launch(),p=await b.newPage();
  const pinta=async(svg,w,h,tipo,f)=>{const u=await p.evaluate(async([s,w,h,t])=>{const m=new Image();m.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);await m.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(m,0,0,w,h);return c.toDataURL(t,.92)},[svg,w,h,tipo]);fs.writeFileSync(`${raiz}/iconos/${f}`,Buffer.from(u.split(',')[1],'base64'))};
  for(const s of[180,192,512])await pinta(icono(s,1),s,s,'image/png',`mapa-azul-${s}.png`);
  await pinta(icono(512,.8),512,512,'image/png','mapa-azul-mascara-512.png');
  await pinta(laminas,804,H,'image/webp','inicio.webp');
  await b.close();
}
