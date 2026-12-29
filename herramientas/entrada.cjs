// Saca de datos/mundo.json y datos/lagos.json el mapa ligero de la animación de entrada (entrada.json): solo países y lagos grandes,
// en una cuadrícula de 8192 × 4096. Hay que repetirlo si cambian los límites de los países. Uso: node entrada.cjs
const fs=require('fs'),path=require('path'),raiz=path.join(__dirname,'..'),W=8192,TOL=.9;
const lee=f=>JSON.parse(fs.readFileSync(`${raiz}/datos/${f}.json`));
/* Douglas-Peucker por arcos: los vecinos comparten arco, así que no quedan rendijas */
function rdp(p){
  const ok=new Uint8Array(p.length);ok[0]=ok[p.length-1]=1;const pila=[[0,p.length-1]];
  while(pila.length){const[a,b]=pila.pop();let m=0,k=0;const[x,y]=p[a],dx=p[b][0]-x,dy=p[b][1]-y,l=Math.hypot(dx,dy);
    for(let i=a+1;i<b;i++){const u=p[i][0]-x,v=p[i][1]-y,d=l?Math.abs(u*dy-v*dx)/l:Math.hypot(u,v);if(d>m){m=d;k=i}}
    if(m>TOL){ok[k]=1;pila.push([a,k],[k,b])}}
  return p.filter((_,i)=>ok[i]);
}
const arcos=[],formas=[];
for(const[f,capa,min]of[['mundo','p',0],['lagos','l',60]]){
  const t=lee(f),{scale:[a,b],translate:[c,d]}=t.transform,n=new Map();
  const de=t.arcs.map(q=>{let x=0,y=0;return q.map(([m,n])=>{x+=m;y+=n;return[(x*a+c+180)/360*W,(90-y*b-d)/360*W]})});
  const nuevo=i=>{const r=i<0,k=r?~i:i;if(!n.has(k)){const p=rdp(de[k]).map(z=>z.map(Math.round));n.set(k,arcos.length);let x=0,y=0;arcos.push(p.flatMap(([u,v],j)=>{const o=[u-x,v-y];x=u;y=v;return j&&!o[0]&&!o[1]?[]:o}))}return r?~n.get(k):n.get(k)};
  for(const g of t.objects[capa].geometries){
    if(!g.arcs)continue;const an=[];
    for(const p of g.type==='Polygon'?[g.arcs]:g.arcs){
      const ar=q=>{const z=q.flatMap(i=>i<0?de[~i].slice().reverse():de[i]);let s=0;for(let i=1;i<z.length;i++)s+=z[i-1][0]*z[i][1]-z[i][0]*z[i-1][1];return Math.abs(s/2)};
      if(ar(p[0])<Math.max(min,3))continue;for(const q of p)if(ar(q)>=3)an.push(q.map(nuevo));
    }
    if(an.length)formas.push([capa==='p'?g.properties.k:'',an]);
  }
}
const s=JSON.stringify({arcos,formas});fs.writeFileSync(raiz+'/entrada.json',s);
console.log(formas.length,'formas,',arcos.length,'arcos,',(s.length/1024|0)+' KB,',(require('zlib').gzipSync(s).length/1024|0)+' KB comprimido');
