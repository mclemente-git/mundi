/* Sellos de tinta del Pasaporte: uno por país, con su silueta y la fecha. La forma, el color y el giro dependen del código, así que no cambian. */
const MES=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'],TINTA=['#1f6f4f','#2b4fae','#a3263a','#2b6f9e','#6b3a92','#1d4f6e','#a8472a','#7a4a22'];
export const fechaSello=f=>!f?'· · ·':f.length>4?`${MES[+f.slice(5,7)-1]} ${f.slice(0,4)}`:f;
const siluetas=new Map();
/* contorno centrado en 0,0 y metido en un cuadro de 100 × 100: el trozo mayor del país y lo que tiene cerca, sin las islas lejanas */
function silueta(id,geo,mercY){
  if(siluetas.has(id))return siluetas.get(id);
  const caja=w=>w.reduce((a,[x,y])=>[Math.min(a[0],x),Math.min(a[1],y),Math.max(a[2],x),Math.max(a[3],y)],[1e9,1e9,-1e9,-1e9]);
  const P=(geo.type==='Polygon'?[geo.coordinates]:geo.coordinates).map(p=>{const w=p[0].map(([x,y])=>[x,mercY(y)]);return{w,c:caja(w),a:Math.abs(w.reduce((s,[x,y],i)=>{const[u,v]=w[(i+1)%w.length];return s+x*v-u*y},0))}}).sort((a,b)=>b.a-a.a);
  const g=P[0].c,m=Math.max(g[2]-g[0],g[3]-g[1])*.4;
  /* al otro lado del meridiano 180 se junta con el resto */
  for(const p of P){const d=(p.c[0]+p.c[2]-g[0]-g[2])/2,s=d>180?-360:d<-180?360:0;if(s){p.w.forEach(q=>q[0]+=s);p.c[0]+=s;p.c[2]+=s}}
  const Q=P.filter(({c,a})=>a>P[0].a*.0004&&c[0]>g[0]-m&&c[2]<g[2]+m&&c[1]>g[1]-m&&c[3]<g[3]+m);
  const t=caja(Q.flatMap(({c})=>[[c[0],c[1]],[c[2],c[3]]])),an=t[2]-t[0],al=t[3]-t[1],k=100/Math.max(an,al),cx=(t[0]+t[2])/2,cy=(t[1]+t[3])/2;let d='';
  for(const{w}of Q){let ax=1e9,ay=1e9,n=0;for(const[a,b]of w){const x=(a-cx)*k,y=(cy-b)*k;if(Math.abs(x-ax)+Math.abs(y-ay)<.5)continue;d+=(n++?'L':'M')+x.toFixed(1)+' '+y.toFixed(1);ax=x;ay=y}d+='Z'}
  const r={d,w:an*k,h:al*k};siluetas.set(id,r);return r;
}
let uso=0;
export function sello(l,f,{geo,mercY,esc}){
  const h=[...l.id].reduce((a,c)=>a*31+c.charCodeAt(0)>>>0,7),n=l.n.toLocaleUpperCase('es'),largo=n.length,u='s'+uso++;
  const s=geo?silueta(l.id,geo,mercY):null,sil=(y,W,H)=>{if(!s)return'';const k=Math.min(W/s.w,H/s.h);return`<path transform="translate(100 ${y}) scale(${k.toFixed(3)})" d="${s.d}"/>`};
  /* tamaño de letra para que el nombre quepa en ese ancho */
  const t=(ancho,max)=>Math.min(max,ancho/(largo*.8)).toFixed(1),tx=(y,ancho,max,v,p=800)=>`<text x="100" y="${y}" font-size="${v?max:t(ancho,max)}" font-weight="${p}" letter-spacing="1">${v||esc(n)}</text>`;
  const forma=largo>15?0:h%4,F=[
    ()=>`<circle cx="100" cy="100" r="88" class="b"/><circle cx="100" cy="100" r="62" class="f"/><defs><path id="${u}a" d="M31 100a69 69 0 0 1 138 0"/><path id="${u}b" d="M20.500 100a79.500 79.500 0 0 0 159 0"/></defs><text font-size="${t(205,17)}" font-weight="800" letter-spacing="1.500"><textPath href="#${u}a" startOffset="50%">${esc(n)}</textPath></text><text font-size="13" font-weight="700" letter-spacing="1.500"><textPath href="#${u}b" startOffset="50%">${fechaSello(f)}</textPath></text>${sil(100,84,84)}`,
    ()=>`<rect x="12" y="38" width="176" height="124" rx="10" class="b"/><rect x="20" y="46" width="160" height="108" rx="5" class="f"/>${tx(70,150,20)}${sil(102,120,50)}${tx(147,0,14,fechaSello(f),700)}`,
    ()=>`<path d="M54 22h92l44 78-44 78H54L10 100z" class="b"/>${tx(58,108,18)}${sil(103,100,68)}${tx(163,0,14,fechaSello(f),700)}`,
    ()=>`<ellipse cx="100" cy="100" rx="92" ry="66" class="b"/>${tx(66,118,18)}${sil(102,100,52)}${tx(149,0,13,fechaSello(f),700)}`];
  return`<svg class="tinta" viewBox="0 0 200 200" aria-hidden="true" style="color:${TINTA[(h>>>4)%TINTA.length]};--g:${(h>>>8)%25-12}deg">${F[forma]()}</svg>`;
}
