/* Temas del mapa. Para añadir uno basta con otra entrada en TEMAS (y su miniatura en iconos/temas/<clave>.webp, que dibuja
   herramientas/miniaturas.cjs). Sin «tipo» es un tema de colores lisos; los tipos especiales se montan en este archivo.
   marcas (colores propios para visitado, vivido y quiero ir), linea, texto, borde (halo de las letras), mares, halo y sombra son opcionales: si faltan, valen los de siempre. */
export const TEMAS={
  espana:{n:'España',espacio:'#4a0710',barra:'#33040a',boton:'#c8102e',mar:'#a9dcf5',tierra:'#fdf8ea',claro:'#ffc9a3',linea:'#5a2a2a',lineaOp:.75,halo:'#ff8f7a'},
  noche:{n:'Noche',espacio:'#1b0548',barra:'#12022f',boton:'#5b2bf5',mar:'#93dbfd',tierra:'#faf8f1',claro:'#8fabff'},
  carbon:{n:'Carbón',espacio:'#17181c',barra:'#0c0d10',boton:'#3a3d48',mar:'#6f8196',tierra:'#e4e5e9',claro:'#c3cbe0'},
  satelite:{n:'Satélite',tipo:'satelite',espacio:'#04060d',barra:'#020308',boton:'#2f5fdc',mar:'#154172',tierra:'#26313d',claro:'#8fb8ff',
    linea:'#ffffff',lineaOp:.6,lineaAncho:.75,texto:'#ffffff',borde:'#07101fcc',mares:'#cfe4ff',halo:'#6fa8ff',sombra:'transparent 62%,#04060d20 82%,#04060d80 100%'},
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

/* ---------- banderas: las teselas las dibuja banderas.js en un hilo aparte ---------- */
const LADO=devicePixelRatio>2?1024:768;   // píxeles de una tesela de 512
let puestas=[],version=0,traza,origen,envia,turno=0;
const enviados=new Set(),espera=new Map();
function recibe({tesela,data,fallo}){const q=espera.get(tesela);espera.delete(tesela);if(!q)data?.close();else fallo?q.no(Error(fallo)):q.ok({data})}
function mandarLista(){
  for(const id of puestas)if(!enviados.has(id)){
    const g=traza(id);if(!g)continue;enviados.add(id);
    const anillos=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(p=>p.map(r=>{const o=new Float64Array(r.length*2);for(let i=0;i<r.length;i++){o[i*2]=r[i][0];o[i*2+1]=r[i][1]}return o}));
    envia({lugar:id,anillos,origen:origen(id)},anillos.flat().map(a=>a.buffer));
  }
  envia({lista:puestas.filter(id=>enviados.has(id))});
}
function abrirPintor(){
  if(envia)return;
  const aqui=async()=>{ // sin hilo aparte: se dibuja en el principal
    const cola=[];envia=m=>cola.push(m);enviados.clear();mandarLista();
    const h=(await import('./banderas.js')).pintor(recibe);cola.forEach(h);envia=h;for(const q of espera.values())h(q.m);
  };
  try{
    if(typeof OffscreenCanvas==='undefined'||!new OffscreenCanvas(1,1).getContext('2d'))throw 0;
    const w=new Worker('banderas.js',{type:'module'});w.onmessage=e=>recibe(e.data);w.onerror=e=>{e.preventDefault();w.terminate();aqui()};
    envia=(m,t)=>w.postMessage(m,t||[]);
  }catch{aqui()}
}
function tesela({url},ctl){
  const[z,x,y]=url.split('/').slice(-3).map(Number),n=++turno,m={tesela:n,z,x,y,lado:LADO};
  return new Promise((ok,no)=>{
    espera.set(n,{ok,no,m});envia(m);
    ctl?.signal.addEventListener('abort',()=>{if(espera.delete(n)){envia({deja:n});no(new DOMException('','AbortError'))}});
  });
}

/* ---------- lo que cada tema añade al mapa. Las fuentes de imagen solo existen con su tema puesto: cada una resta fluidez al globo ---------- */
const FOTO=[-24,22,10,50];   // la zona que cubre fondos/sat (herramientas/satelite.py)
let montado;
export function prepararTemas(ML,f){traza=f.traza;origen=f.origen;ML.addProtocol('banderas',tesela)}
export function montar(mapa,tipo){
  if(montado===tipo)return;
  for(const c of['sat','ban','foil','pun'])if(mapa.getLayer(c))mapa.removeLayer(c);
  for(const c of['sat','ban'])if(mapa.getSource(c))mapa.removeSource(c);
  montado=tipo;
  if(tipo==='satelite'){
    mapa.addSource('sat',{type:'raster',tiles:[new URL('fondos/sat/',location.href).href+'{z}/{x}/{y}.webp'],tileSize:384,minzoom:2,maxzoom:6,bounds:FOTO});
    mapa.addLayer({id:'sat',type:'raster',source:'sat',maxzoom:9.2,paint:{'raster-fade-duration':0,'raster-saturation':.2,'raster-brightness-min':.05,'raster-contrast':.08,'raster-opacity':['interpolate',['linear'],['zoom'],8,1,9.2,0]}},'p');
  }
  if(tipo==='banderas'){
    mapa.addSource('ban',{type:'raster',tiles:[`banderas://${version}/{z}/{x}/{y}`],tileSize:512,maxzoom:11});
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
  puestas=l;version++;abrirPintor();mandarLista();mapa.getSource('ban')?.setTiles([`banderas://${version}/{z}/{x}/{y}`]);
}
/* la foto entera se guarda en el móvil la primera vez, para tenerla también sin conexión */
let pedida;
export async function guardarFoto(){
  if(pedida||!navigator.serviceWorker?.controller)return;pedida=true;
  const l=[];const X=(g,z)=>Math.floor((g+180)/360*2**z),Y=(g,z)=>Math.floor((.5-Math.log(Math.tan(Math.PI/4+g*Math.PI/360))/(2*Math.PI))*2**z);
  for(let z=2;z<7;z++)for(let x=X(FOTO[0],z);x<=X(FOTO[2],z);x++)for(let y=Y(FOTO[3],z);y<=Y(FOTO[1],z);y++)l.push(`fondos/sat/${z}/${x}/${y}.webp`);
  await Promise.all([0,1].map(async()=>{for(let u;u=l.shift();)await fetch(u,{priority:'low'}).catch(()=>{pedida=false})}));
}
