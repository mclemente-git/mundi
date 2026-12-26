/* Temas del mapa. Para añadir uno basta con otra entrada en TEMAS (y su miniatura en iconos/temas/<clave>.webp, que dibuja
   herramientas/miniaturas.cjs). Sin «tipo» es un tema de colores lisos; los tipos especiales se montan en este archivo.
   marcas (colores propios para visitado, vivido y quiero ir), linea, texto, borde (halo de las letras), mares, halo y sombra son opcionales: si faltan, valen los de siempre. */
export const TEMAS={
  noche:{n:'Noche',espacio:'#1b0548',barra:'#12022f',boton:'#5b2bf5',mar:'#93dbfd',tierra:'#faf8f1',claro:'#8fabff'},
  marino:{n:'Marino',espacio:'#08204a',barra:'#041430',boton:'#1f5fd8',mar:'#8cc9ee',tierra:'#f8f6ef',claro:'#8fb8ff'},
  burdeos:{n:'Burdeos',espacio:'#360713',barra:'#23030b',boton:'#a3142f',mar:'#a8dcef',tierra:'#fbf6ee',claro:'#ff9aaa'},
  carbon:{n:'Carbón',espacio:'#17181c',barra:'#0c0d10',boton:'#3a3d48',mar:'#6f8196',tierra:'#e4e5e9',claro:'#c3cbe0'},
  rascar:{n:'Rascar',tipo:'rascar',espacio:'#1d1f27',barra:'#111218',boton:'#c8374a',mar:'#22303f',tierra:'#bcc0ca',claro:'#ff9aa6',
    linea:'#3d4354',texto:'#1b1d26',borde:'#ffffffd8',mares:'#9fb2c8',halo:'#8c95ab'},
  banderas:{n:'Banderas',tipo:'banderas',espacio:'#10203f',barra:'#08132a',boton:'#2e63d6',mar:'#a9d3ee',tierra:'#e9e6de',claro:'#8fb0ff',
    linea:'#1b2440',halo:'#7fa6ff'},
  puntos:{n:'Puntos',tipo:'puntos',espacio:'#0f1420',barra:'#080b13',boton:'#e4483c',mar:'#151b2a',tierra:'#53617f',claro:'#ff9a90',marcas:['#ff5a4a','#4fe0c4','#b79bff'],
    linea:'#151b2a',lineaAncho:1.7,texto:'#ffffff',borde:'#151b2af2',mares:'#5a6a8c',halo:'#5d7bb0',sombra:'transparent 62%,#0f142018 84%,#0f142080 100%'}
};
export const e=['coalesce',['feature-state','e'],0];
export const porEstado=(no,a,b,c)=>['case',['==',e,1],a,['==',e,2],b,['==',e,3],c,no];

/* ---------- rascar: lámina plateada encima del país y un color vivo debajo ---------- */
export const ORO='#e0a92e',VIVOS=['#c8374a','#2f7fb8','#2f9a72','#7a4fb5','#d9713b','#c24f8e','#2d9aa6'];
/* un color para cada lugar, distinto del de sus vecinos: son vecinos los que comparten un arco del mapa */
const repartos={};
export function vivo(t,capa,clave){
  if(repartos[capa])return repartos[capa];
  const gs=t.objects[capa].geometries.filter(g=>g.arcs),de=new Map(),arcos=gs.map(g=>{const s=new Set(),v=a=>typeof a==='number'?s.add(a<0?~a:a):a.forEach(v);v(g.arcs);return s});
  arcos.forEach((s,i)=>s.forEach(a=>(de.get(a)||de.set(a,[]).get(a)).push(i)));
  const col=[],r=new Map();
  gs.forEach((g,i)=>{const no=new Set();arcos[i].forEach(a=>de.get(a).forEach(j=>col[j]!==undefined&&no.add(col[j])));let k=i*3%7,n=0;while(no.has(k)&&n++<7)k=(k+1)%7;col[i]=k;r.set(g.properties[clave],VIVOS[k])});
  return repartos[capa]=r;
}
/* ruido que casa por los bordes */
function ruido(s,sem,oct){
  let r=sem;const az=()=>(r=r*16807%2147483647)/2147483647,o=new Float32Array(s*s);
  for(const[n,a]of oct){
    const g=Array.from({length:n*n},az);
    for(let y=0;y<s;y++)for(let x=0;x<s;x++){const u=x/s*n,v=y/s*n,i=u|0,j=v|0,f=u-i,h=v-j,q=(a,b)=>g[(b%n)*n+a%n],w=t=>t*t*(3-2*t);o[y*s+x]+=a*((q(i,j)*(1-w(f))+q(i+1,j)*w(f))*(1-w(h))+(q(i,j+1)*(1-w(f))+q(i+1,j+1)*w(f))*w(h)-.5)}
  }
  return o;
}
let papel;
export function lamina(){
  if(papel)return papel;
  const s=256,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d',{willReadFrequently:true}),d=x.createImageData(s,s),o=ruido(s,9,[[3,26],[7,18],[128,16]]);
  for(let i=0;i<s*s;i++){const X=i%s,Y=i/s|0,v=o[i]+Math.sin((X+Y)/s*4*Math.PI)*8+Math.sin((X-Y)/s*48*Math.PI)*2.5;d.data.set([188+v,192+v,202+v,255],i*4)}
  x.putImageData(d,0,0);return papel=c;
}
const pixeles=c=>c.getContext('2d').getImageData(0,0,c.width,c.height);
/* la lámina se va en unas cuantas pasadas en zigzag, como con una moneda */
export function rascar(mapa,fin){
  const s=256,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(lamina(),0,0);
  const P=[];for(let i=0;i<=22;i++)P.push(i%2?[i*s/22+s+10,s+10]:[i*s/22-10,-10]); // trazos a 45°, que casan de una baldosa a la siguiente
  const t0=performance.now(),dura=720;let de=0;
  x.globalCompositeOperation='destination-out';x.lineCap=x.lineJoin='round';x.lineWidth=15;
  const en=u=>{const i=Math.min(21,u|0),f=u-i;return[P[i][0]+(P[i+1][0]-P[i][0])*f,P[i][1]+(P[i+1][1]-P[i][1])*f]};
  const paso=()=>{
    const a=Math.min(1,(performance.now()-t0)/dura)*22;
    for(const m of[-2*s,-s,0]){x.setTransform(1,0,0,1,m,0);x.beginPath();x.moveTo(...en(de));for(let i=Math.ceil(de);i<a;i++)x.lineTo(...P[i]);x.lineTo(...en(a));x.stroke()}
    de=a;
    if(!mapa.hasImage('rasca'))return fin();
    mapa.updateImage('rasca',pixeles(c));mapa.triggerRepaint();
    a<22?requestAnimationFrame(paso):fin();
  };
  requestAnimationFrame(paso);
}
export function listaRasca(mapa){const d=pixeles(lamina());mapa.hasImage('rasca')?mapa.updateImage('rasca',d):mapa.addImage('rasca',d,{pixelRatio:2})}

/* ---------- banderas: teselas que se dibujan aquí mismo, con la bandera recortada con la forma del lugar ---------- */
const LADO=devicePixelRatio>2?1024:768;   // píxeles de una tesela de 512
let puestas=[],version=0,traza,imagen;
const figuras=new Map();
/* Contornos en coordenadas de 0 a 1, agrupados por territorio continuo: cada trozo grande y cada isla separada lleva su propia
   bandera, y los islotes pegados a una costa siguen la de su costa. m es el rectángulo que cubre la bandera y x su centro. */
function figura(id){
  if(figuras.has(id))return figuras.get(id);
  const g=traza(id);if(!g){figuras.set(id,null);return null}
  const Y=v=>.5-Math.log(Math.tan(Math.PI/4+Math.max(-85,Math.min(85,v))*Math.PI/360))/(2*Math.PI);
  const trozos=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(pol=>{
    let a=9,b=9,c=-9,d=-9,A=0,mx=0;
    const an=pol.map((r,n)=>{const o=new Float64Array(r.length*2);r.forEach(([x,y],i)=>{
      const u=o[i*2]=x/360+.5,v=o[i*2+1]=Y(y);a=Math.min(a,u);c=Math.max(c,u);b=Math.min(b,v);d=Math.max(d,v);
      if(!n&&i){const q=o[i*2-2]*v-u*o[i*2-1];A+=q;mx+=(o[i*2-2]+u)*q}});return o});
    return{an,c:[a,b,c,d],A:Math.abs(A)/2,x:A?mx/(3*A):(a+c)/2};
  }).sort((p,q)=>q.A-p.A);
  const jefes=[],r=[];
  for(const p of trozos){
    const[a,b,c,d]=p.c,lado=Math.max(c-a,d-b);let suyo=null,cerca=1/0;
    for(const j of jefes){
      if(j.A<p.A*15)continue;
      const m=j.p.c,h=lado*.6+Math.max(m[2]-m[0],m[3]-m[1])*.012;
      if(a>m[2]+h||c<m[0]-h||b>m[3]+h||d<m[1]-h)continue;
      const o=j.p.an[0],salto=2*Math.max(1,o.length/2400|0);
      for(let i=0;i<o.length;i+=salto){const D=Math.max(a-o[i],o[i]-c,b-o[i+1],o[i+1]-d,0);if(D<cerca&&D<h){cerca=D;suyo=j}}
    }
    if(suyo){suyo.ps.push(p);suyo.c=[Math.min(suyo.c[0],a),Math.min(suyo.c[1],b),Math.max(suyo.c[2],c),Math.max(suyo.c[3],d)]}
    else{const n={ps:[p],p,A:p.A,c:p.c,m:p.c,x:p.x};jefes.push(n);r.push(n)}
  }
  for(const j of r)j.m=j.c;
  /* el trozo de Rusia que queda al otro lado del meridiano 180 sigue la bandera del resto */
  const e=r[0],o=r.find(q=>q!==e&&q.c[0]<.0005&&q.A>e.A*.001);
  if(o&&e.c[2]>.9995){const m=[e.c[0],Math.min(e.c[1],o.c[1]),1+o.c[2],Math.max(e.c[3],o.c[3])];e.m=m;o.m=[m[0]-1,m[1],m[2]-1,m[3]];o.x=e.x-1}
  figuras.set(id,r);return r;
}
/* La bandera va de la punta norte a la punta sur, sin deformarse, y se ve lo que cae dentro. Si el sitio es más ancho que la bandera
   se ensancha un poco y, si no basta, pierde algo por arriba y por abajo; si es muy estrecho, se estrecha para que se reconozca. */
function encaje(g,p,k,ox,oy){
  const w=(g.m[2]-g.m[0])*k,h=(g.m[3]-g.m[1])*k;
  let H=h,W=h*p;
  if(w>W){H=Math.min(h*1.3,Math.max(h,w/p/1.35));W=w}else W=Math.max(w,Math.min(W,w/.55));
  const x0=g.m[0]*k-ox,x=Math.min(x0,Math.max(x0+w-W,g.x*k-ox-W/2));
  return[x,g.m[1]*k-oy+(h-H)/2,W,H];
}
async function tesela({url}){
  const[z,X,Y]=url.split('/').slice(-3).map(Number),n=2**z,k=LADO*n,ox=X*LADO,oy=Y*LADO;
  const toca=c=>c[0]*k<ox+LADO&&c[2]*k>ox&&c[1]*k<oy+LADO&&c[3]*k>oy,lista=[];
  for(const id of puestas)for(const g of figura(id)||[])if(toca(g.c)&&Math.max(g.c[2]-g.c[0],g.c[3]-g.c[1])*k>1)lista.push([id,g]);
  const c=document.createElement('canvas');c.width=c.height=lista.length?LADO:1;const x=c.getContext('2d');
  if(lista.length){
    const ims=await Promise.all(lista.map(([id])=>imagen(id)));x.imageSmoothingQuality='high';
    lista.forEach(([,g],i)=>{
      const im=ims[i];if(!im)return;x.save();x.beginPath();
      for(const p of g.ps)if(toca(p.c))for(const r of p.an){
        let ax=1e9,ay=1e9;const fin=r.length;
        for(let j=0;j<fin;j+=2){const u=r[j]*k-ox,v=r[j+1]*k-oy;if(j&&Math.abs(u-ax)+Math.abs(v-ay)<.7)continue;j?x.lineTo(u,v):x.moveTo(u,v);ax=u;ay=v}
        x.closePath();
      }
      x.clip('evenodd');
      const[x0,y0,W,H]=encaje(g,im.p,k,ox,oy);
      const a=Math.max(0,x0),b=Math.max(0,y0),c=Math.min(LADO,x0+W),d=Math.min(LADO,y0+H); // solo el trozo de esta tesela
      if(c>a&&d>b)x.drawImage(im.i,im.x+(a-x0)/W*im.w,im.y+(b-y0)/H*im.h,(c-a)/W*im.w,(d-b)/H*im.h,a,b,c-a,d-b);
      x.restore();
    });
  }
  return{data:await createImageBitmap(c)};
}

/* ---------- lo que cada tema añade al mapa. Las fuentes de imagen solo existen con su tema puesto: cada una resta fluidez al globo ---------- */
let montado;
export function prepararTemas(ML,f){traza=f.traza;imagen=f.imagen;ML.addProtocol('banderas',tesela)}
export function montar(mapa,tipo){
  if(montado===tipo)return;
  for(const c of['ban','foil','pun'])if(mapa.getLayer(c))mapa.removeLayer(c);
  if(mapa.getSource('ban'))mapa.removeSource('ban');
  montado=tipo;
  if(tipo==='banderas'){
    mapa.addSource('ban',{type:'raster',tiles:[`banderas://${version}/{z}/{x}/{y}`],tileSize:512,maxzoom:9});
    mapa.addLayer({id:'ban',type:'raster',source:'ban',paint:{'raster-fade-duration':0}},'lagos');
  }
  if(tipo==='puntos')montarPuntos(mapa);
  if(tipo==='rascar'){
    if(!mapa.hasImage('foil'))mapa.addImage('foil',pixeles(lamina()),{pixelRatio:2});
    mapa.addLayer({id:'foil',type:'fill',source:'p',filter:['==',['get','k'],'p'],paint:{'fill-pattern':'foil','fill-antialias':false}},'r');
  }
}
/* Puntos: por encima de los colores va una plantilla del color del mar con agujeros, pequeños en lo que falta y grandes en lo marcado.
   Así un solo dibujo vale para todos los colores. Los países muy pequeños se quedan lisos hasta que caben unos cuantos puntos. */
function plantilla(mar,r){
  const s=48,c=document.createElement('canvas');c.width=c.height=s;const x=c.getContext('2d',{willReadFrequently:true});
  x.fillStyle=mar;x.fillRect(0,0,s,s);x.globalCompositeOperation='destination-out';x.beginPath();x.arc(s/2,s/2,r*s,0,7);x.fill();return pixeles(c);
}
const tamano=ids=>ids.length?['match',['get','id'],ids,'pun2','pun1']:'pun1';
function montarPuntos(mapa){
  for(const[id,r]of[['pun1',.27],['pun2',.4]])if(!mapa.hasImage(id))mapa.addImage(id,plantilla(TEMAS.puntos.mar,r),{pixelRatio:6});
  const op=min=>['case',['>=',['get','t'],min],1,0];
  mapa.addLayer({id:'pun',type:'fill',source:'p',filter:['==',['get','k'],'p'],paint:{'fill-pattern':tamano(grandes=[]),'fill-antialias':false,'fill-opacity':['step',['zoom'],op(2),2,op(1.2),3,op(.6),4,op(.3),5,op(.12),6.5,op(0)]}},'lagos');
}
/* el color cambia al instante; el tamaño de los puntos obliga a rehacer la capa, así que solo se toca si hay países nuevos */
let grandes=[];
export function ponerPuntos(mapa,ids){const l=[...ids].sort();if(l.join()===grandes.join())return;grandes=l;mapa.setPaintProperty('pun','fill-pattern',tamano(l))}
export function ponerBanderas(mapa,ids){
  const l=[...ids].sort();if(l.join()===puestas.join())return;
  puestas=l;version++;mapa.getSource('ban')?.setTiles([`banderas://${version}/{z}/{x}/{y}`]);
}
