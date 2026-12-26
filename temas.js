/* Temas del mapa. Para añadir uno basta con otra entrada en TEMAS (y su miniatura en iconos/temas/<clave>.webp, que dibuja
   herramientas/miniaturas.cjs). Sin «tipo» es un tema de colores lisos; los tipos especiales se montan en este archivo.
   linea, texto, borde (halo de las letras), mares, halo y sombra son opcionales: si faltan, valen los de siempre. */
export const TEMAS={
  noche:{n:'Noche',espacio:'#1b0548',barra:'#12022f',boton:'#5b2bf5',mar:'#93dbfd',tierra:'#faf8f1',claro:'#8fabff'},
  marino:{n:'Marino',espacio:'#08204a',barra:'#041430',boton:'#1f5fd8',mar:'#8cc9ee',tierra:'#f8f6ef',claro:'#8fb8ff'},
  burdeos:{n:'Burdeos',espacio:'#360713',barra:'#23030b',boton:'#a3142f',mar:'#a8dcef',tierra:'#fbf6ee',claro:'#ff9aaa'},
  carbon:{n:'Carbón',espacio:'#17181c',barra:'#0c0d10',boton:'#3a3d48',mar:'#6f8196',tierra:'#e4e5e9',claro:'#c3cbe0'},
  satelite:{n:'Satélite',tipo:'satelite',espacio:'#04060d',barra:'#020308',boton:'#2f5fdc',mar:'#154172',tierra:'#26313d',claro:'#8fb8ff',
    linea:'#ffffff',lineaOp:.6,lineaAncho:.75,texto:'#ffffff',borde:'#07101fcc',mares:'#cfe4ff',halo:'#6fa8ff',sombra:'transparent 62%,#04060d20 82%,#04060d80 100%'},
  rascar:{n:'Rascar',tipo:'rascar',espacio:'#1d1f27',barra:'#111218',boton:'#c8374a',mar:'#22303f',tierra:'#bcc0ca',claro:'#ff9aa6',
    linea:'#3d4354',texto:'#1b1d26',borde:'#ffffffd8',mares:'#9fb2c8',halo:'#8c95ab'},
  banderas:{n:'Banderas',tipo:'banderas',espacio:'#10203f',barra:'#08132a',boton:'#2e63d6',mar:'#a9d3ee',tierra:'#e9e6de',claro:'#8fb0ff',
    linea:'#1b2440',halo:'#7fa6ff'}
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
/* contornos en coordenadas de 0 a 1 y, para cada uno, el rectángulo que ocupa la bandera */
function figura(id){
  if(figuras.has(id))return figuras.get(id);
  const{geometria:g,marco:m}=traza(id);if(!g){figuras.set(id,null);return null}
  const Y=v=>.5-Math.log(Math.tan(Math.PI/4+Math.max(-85,Math.min(85,v))*Math.PI/360))/(2*Math.PI),cerca=[],f=[];
  const M=[m[0]/360+.5,.5-m[3]/360,m[2]/360+.5,.5-m[1]/360],e=.003;
  const une=l=>l.reduce((a,p)=>[Math.min(a[0],p.c[0]),Math.min(a[1],p.c[1]),Math.max(a[2],p.c[2]),Math.max(a[3],p.c[3])],[9,9,-9,-9]);
  for(const pol of g.type==='Polygon'?[g.coordinates]:g.coordinates){
    let a=9,b=9,c=-9,d=-9;const an=pol.map(r=>{const o=new Float64Array(r.length*2);r.forEach(([x,y],i)=>{const u=o[i*2]=x/360+.5,v=o[i*2+1]=Y(y);a=Math.min(a,u);c=Math.max(c,u);b=Math.min(b,v);d=Math.max(d,v)});return o});
    const p={an,c:[a,b,c,d]};(a>=M[0]-e&&c<=M[2]+e&&b>=M[1]-e&&d<=M[3]+e?cerca:f).push(p);
  }
  const r=[...(cerca.length?[{ps:cerca,c:une(cerca)}]:[]),...f.map(p=>({ps:[p],c:p.c}))];figuras.set(id,r);return r;
}
async function tesela({url}){
  const[z,X,Y]=url.split('/').slice(-3).map(Number),n=2**z,k=LADO*n,ox=X*LADO,oy=Y*LADO;
  const toca=c=>c[0]*k<ox+LADO&&c[2]*k>ox&&c[1]*k<oy+LADO&&c[3]*k>oy,lista=[];
  for(const id of puestas)for(const g of figura(id)||[])if(toca(g.c))lista.push([id,g]);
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
      /* la bandera cubre el rectángulo entero; se reparte la deformación entre recortar y estirar */
      const w=(g.c[2]-g.c[0])*k,h=(g.c[3]-g.c[1])*k,p=im.p,q=Math.max(w/p,h),W=Math.sqrt(q*p*w),H=Math.sqrt(q*h),x0=g.c[0]*k-ox+(w-W)/2,y0=g.c[1]*k-oy+(h-H)/2;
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
  for(const c of['sat','ban','foil'])if(mapa.getLayer(c))mapa.removeLayer(c);
  for(const c of['sat','ban'])if(mapa.getSource(c))mapa.removeSource(c);
  montado=tipo;
  if(tipo==='satelite'){
    mapa.addSource('sat',{type:'raster',tiles:[new URL('fondos/sat/',location.href).href+'{z}/{x}/{y}.webp'],tileSize:256,maxzoom:4});
    mapa.addLayer({id:'sat',type:'raster',source:'sat',maxzoom:7.2,paint:{'raster-fade-duration':150,'raster-saturation':.2,'raster-brightness-min':.05,'raster-contrast':.08,'raster-opacity':['interpolate',['linear'],['zoom'],6,1,7.2,0]}},'p');
  }
  if(tipo==='banderas'){
    mapa.addSource('ban',{type:'raster',tiles:[`banderas://${version}/{z}/{x}/{y}`],tileSize:512,maxzoom:9});
    mapa.addLayer({id:'ban',type:'raster',source:'ban',paint:{'raster-fade-duration':0}},'lagos');
  }
  if(tipo==='rascar'){
    if(!mapa.hasImage('foil'))mapa.addImage('foil',pixeles(lamina()),{pixelRatio:2});
    mapa.addLayer({id:'foil',type:'fill',source:'p',filter:['==',['get','k'],'p'],paint:{'fill-pattern':'foil','fill-antialias':false}},'r');
  }
}
export function ponerBanderas(mapa,ids){
  const l=[...ids].sort();if(l.join()===puestas.join())return;
  puestas=l;version++;mapa.getSource('ban')?.setTiles([`banderas://${version}/{z}/{x}/{y}`]);
}
/* la foto entera se guarda en el móvil la primera vez, para tenerla también sin conexión */
let pedida;
export async function guardarFoto(){
  if(pedida||!navigator.serviceWorker?.controller)return;pedida=true;
  const l=[];for(let z=0;z<5;z++)for(let x=0;x<2**z;x++)for(let y=0;y<2**z;y++)l.push(`fondos/sat/${z}/${x}/${y}.webp`);
  await Promise.all([0,1,2,3].map(async()=>{for(let u;u=l.shift();)await fetch(u,{priority:'low'}).catch(()=>{pedida=false})}));
}
