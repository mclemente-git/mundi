/* Mundi España: la misma app que Mundi (carpeta de arriba) con el mapa de España. Va aparte: sus datos, su service worker y sus cachés son propios.
   Los tres niveles son comunidad («p»), provincia («r») y municipio («c», que hasta la versión 6 eran ciudades sueltas). Ceuta y Melilla son «p» sin provincias.
   En Canarias y Baleares el nivel «r» son las islas, no las provincias (así lo pidió el usuario).
   Se llama «unidad» a lo que se cuenta y sella en el Pasaporte: las 47 provincias de la Península, las 12 islas, Ceuta y Melilla. */
import{leerTodo,guardar}from'./almacen.js';
import*as ML from'../lib/maplibre-gl.mjs';
import{TEMAS,ORO,e,porEstado,vivo,montar,ponerBanderas,ponerPuntos,prepararTemas,guardarFoto,rascar,listaRasca}from'./temas.js';
import{sello}from'./sellos.js';
import ENCAJES from'./encajes.js';
ML.setWorkerUrl(new URL('../lib/maplibre-gl-worker.mjs',import.meta.url).href);

const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const num=n=>n.toLocaleString('es');
const plural=(n,uno,varios)=>`${num(n)} ${n===1?uno:varios}`;
const simple=s=>s.normalize('NFD').replace(/[\u0300-\u036f‘’'ʿ]/g,'').toLowerCase();
const dos=n=>String(n).padStart(2,'0');
const hoy=()=>{const d=new Date();return`${d.getFullYear()}-${dos(d.getMonth()+1)}-${dos(d.getDate())}`};
const fecha=f=>new Date(f+'T12:00').toLocaleDateString('es',{day:'numeric',month:'short',year:'numeric'});
const ic={
  ok:'<svg viewBox="0 0 24 24"><path d="m5 12.500 4.500 4.500L19 7.500"/></svg>',
  x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  atras:'<svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg>',
  mas:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  ajustes:'<svg viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 17h2M12 17h8"/><circle cx="16" cy="7" r="3"/><circle cx="9" cy="17" r="3"/></svg>',
  bandera:'<svg viewBox="0 0 24 24"><path d="M5 21V4"/><path class="lleno" d="M5 4h14l-2.500 4.500L19 13H5z"/></svg>',
  corazon:'<svg viewBox="0 0 24 24"><path d="M12 20S3.500 15 3.500 9A4.600 4.600 0 0 1 12 6.700 4.600 4.600 0 0 1 20.500 9C20.500 15 12 20 12 20z"/></svg>',
  casa:'<svg viewBox="0 0 24 24"><path class="lleno" d="M12 2.800 2.500 11H5v9.500h5V15h4v5.500h5V11h2.500z"/></svg>',
  viaje:'<svg viewBox="0 0 24 24"><circle cx="6" cy="18" r="2.500"/><path d="M8.500 18H14a3 3 0 0 0 0-6h-3a3 3 0 0 1-2.800-4"/><path class="lleno" fill-rule="evenodd" d="M17.500 1.500a4 4 0 0 1 4 4c0 2.600-2.300 4.700-4 6.500-1.700-1.800-4-3.900-4-6.500a4 4 0 0 1 4-4zm0 2.600a1.400 1.400 0 1 0 0 2.800 1.400 1.400 0 0 0 0-2.800z"/></svg>',
  play:'<svg viewBox="0 0 24 24"><path class="lleno" d="M8 5v14l11-7z"/></svg>',
  pausa:'<svg viewBox="0 0 24 24"><path class="lleno" d="M7 5h3.500v14H7zM13.500 5H17v14h-3.500z"/></svg>',
  fecha:'<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8.500 3v4M15.500 3v4"/></svg>',
  tampon:'<svg viewBox="0 0 24 24"><path d="M5 21h14M6 17h12v-2.500a2 2 0 0 0-2-2h-2.500c-.5-2 1.500-3.500 1.500-6a3 3 0 0 0-6 0c0 2.500 2 4 1.500 6H8a2 2 0 0 0-2 2z"/></svg>',
  puntos:'<svg viewBox="0 0 24 24"><g class="lleno"><circle cx="5" cy="12" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="19" cy="12" r="2.200"/></g></svg>',
  cambio:'<svg viewBox="0 0 24 24"><path d="M20 8H5m4-4L5 8l4 4M4 16h15m-4-4 4 4-4 4"/></svg>',
  lupa:'<svg viewBox="0 0 24 24"><circle cx="10.500" cy="10.500" r="7"/><path d="m16 16 5 5"/></svg>',
  rejilla:'<svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></svg>',
  lista:'<svg viewBox="0 0 24 24"><path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  orden:'<svg viewBox="0 0 24 24"><path d="M3 6h18M6 12h12M10 18h4"/></svg>',
  tema:'<svg viewBox="0 0 24 24"><path d="M12 3c4 4.500 6 7.500 6 11a6 6 0 0 1-12 0c0-3.500 2-6.500 6-11z"/><path class="lleno" d="M12 3v17a6 6 0 0 1-6-6c0-3.500 2-6.500 6-11z"/></svg>',
  mundo:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" class="lleno"/><path class="tierra" d="M4 7c3-1 5 0 5 2s-2 2-1 4 3 1 3 4-1 3-1 5C5 21 2 17 2 12c0-2 1-4 2-5zM14 2.300c0 2-2 3-1 5s4 1 5 3-1 3 0 5 2 1 2.500 1.500C22 14 22 11 21 8s-4-5-7-5.700z"/></svg>',
  ciudades:'<svg viewBox="0 0 24 24"><path class="lleno" fill-rule="evenodd" d="M12 1.500a8 8 0 0 1 8 8c0 5-4.500 9.500-8 13-3.500-3.500-8-8-8-13a8 8 0 0 1 8-8zm0 5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/></svg>',
  regiones:'<svg viewBox="0 0 24 24"><path class="lleno" d="M6 2h5.200L14 9.600 2 14V6a4 4 0 0 1 4-4zm7.400 0H18a4 4 0 0 1 4 4v12c0 1.500-.8 2.700-2 3.400zM2 16.200l12.800-4.700L18.600 22H6a4 4 0 0 1-4-4z"/></svg>'
};

/* ---------- lugares ---------- */
const ESTADO={1:'He estado',2:'He vivido',3:'Quiero ir'};
const lugares=new Map();   // id → {id,n,tipo,padre,...}
const paises=[],unidades=[],hijos=new Map(),ciudadesDe=new Map();
/* todas las banderas van en una lámina de 8 columnas y en este orden: comunidades, provincias e islas. Lo que no está (las provincias que son también comunidad, La Coruña, que no viene en la colección, y La Graciosa, que no tiene bandera oficial) usa la de su comunidad.
   Al cambiar esta lista hay que repetir herramientas/banderas.cjs y subir PESADOS en sw.js */
const BAND='AN AR AS IB CN CB CM CL CT CE VC EX GA RI MD ML MC NC PV AN-AL AN-CA AN-CO AN-GR AN-H AN-J AN-MA AN-SE AR-HU AR-TE AR-Z CM-AB CM-CR CM-CU CM-GU CM-TO CL-AV CL-BU CL-LE CL-P CL-SA CL-SG CL-SO CL-VA CL-ZA CT-B CT-GI CT-L CT-T VC-A VC-CS VC-V EX-BA EX-CC GA-LU GA-OR GA-PO PV-BI PV-SS PV-VI CN-TEN CN-HIE CN-FUE CN-LAN IB-MAL IB-FOR CN-LPA CN-GOM CN-GCA IB-MEN IB-IBI'.split(' '),FILAS=Math.ceil(BAND.length/8);
const nBand=id=>{const i=BAND.indexOf(id);return i<0?BAND.indexOf(id.slice(0,2)):i};
const bandera=id=>{if(!id)return'';const i=nBand(id);return`<i class="fl" style="background-size:800% ${FILAS*100}%;background-position:${i%8*100/7}% ${(i>>3)*100/(FILAS-1)}%"></i>`};
const icono=l=>l.tipo==='c'?ic.ciudades:bandera(l.id);
const pais=l=>l.tipo==='p'?l:pais(lugares.get(l.padre));
const deIslas=p=>p.id==='CN'||p.id==='IB',esIsla=l=>l.tipo==='r'&&deIslas(pais(l));
/* las tres provincias insulares: solo cuentan en las cifras, y están visitadas si lo está alguna de sus islas */
const INSULARES=[['IB',['IB-MAL','IB-MEN','IB-IBI','IB-FOR']],['CN',['CN-TEN','CN-LPA','CN-GOM','CN-HIE']],['CN',['CN-GCA','CN-FUE','CN-LAN','CN-GRA']]];
/* ids de versiones anteriores → ids de ahora; las ciudades, que pasaron a su municipio en la 7, vienen en lugares.json.
   En la versión 1 Canarias y Baleares iban por provincias: lo marcado entonces pasa a la comunidad, porque no se sabe qué isla era */
const ANTES={'IB-PM':'IB','CN-GC':'CN','CN-TF':'CN'};
const unidad=l=>l.tipo==='c'?lugares.get(l.padre):l.tipo==='r'||!hijos.get(l.id).length?l:sola(l)?hijos.get(l.id)[0]:null;
/* comunidades de una sola provincia: marcar una es marcar la otra, y se guarda siempre en la provincia */
const sola=p=>p.tipo==='p'&&hijos.get(p.id).length===1;
const propio=id=>{const l=lugares.get(id);return l&&sola(l)?hijos.get(id)[0].id:id};
const lados=l=>l.tipo==='p'?(l.sob?'Comunidad autónoma':'Ciudad autónoma'):l.tipo==='r'?(esIsla(l)?'Isla · '+pais(l).n:sola(pais(l))?'Provincia':'Provincia · '+pais(l).n):[l.comun&&'Territorio común de varios municipios',lugares.get(l.padre).n,lugares.get(l.padre).tipo==='r'&&!sola(pais(l))&&pais(l).n].filter(Boolean).join(', ');

function cargarLugares(d){
  for(const[id,n,cont,sob,x,y,t,caja]of d.paises){
    const p={id,n,tipo:'p',cont,sob,x,y,t,caja};paises.push(p);lugares.set(id,p);hijos.set(id,[]);
  }
  /* Ceuta y Melilla tienen una sola región «XX-0», que no se ofrece como lugar aparte */
  for(const[id,n,x,y,t]of d.regiones)if(!id.endsWith('-0')){
    const r={id,n,tipo:'r',padre:id.slice(0,2),x,y,t};lugares.set(id,r);hijos.get(r.padre).push(r);
  }
  for(const[ine,n,ir,x,y,rango,cap,otro]of d.ciudades){   // otro: el nombre oficial, si no es el que se enseña
    const padre=d.regiones[ir][0],c={id:'m'+ine,n,tipo:'c',padre,x,y,rango,cap,otro,comun:ine>='53000'};   // comun: tierra de varios municipios, como las Bardenas Reales; se marca, pero no cuenta como municipio
    lugares.set(c.id,c);(ciudadesDe.get(padre)||ciudadesDe.set(padre,[]).get(padre)).push(c);
  }
  Object.assign(ANTES,d.antes);
  const orden=(a,b)=>a.n.localeCompare(b.n,'es');
  paises.sort(orden);for(const h of hijos.values())h.sort(orden);
  for(const p of paises)unidades.push(...hijos.get(p.id).length?hijos.get(p.id):[p]);unidades.sort(orden);
  
}

/* ---------- datos del usuario ---------- */
const marcas=new Map(),viajes=new Map(),fechas=new Map();   // fechas: lugar → primera visita puesta a mano, «2019» o «2019-06»
const FABRICA={vista:'regiones',plano:false,tema:'espana',c1:'#c8102e',c2:'#f6b500',c3:'#2f8f8b',pestana:'ciudades',lista:'lista',solo:'todas'};
let aj={...FABRICA};
let ef=new Map(),conHijos=new Set(),primera=new Map();   // primera: lugar → fecha de la primera visita · ef: estado que se ve de cada lugar, contando lo marcado dentro y los viajes

function recalcular(){
  ef=new Map();conHijos=new Set();const h=hoy();
  const sube=(l,e)=>{ // haber estado o vivido en un sitio cuenta también para su provincia y su comunidad
    for(let p=l.padre&&lugares.get(l.padre);p;p=p.padre&&lugares.get(p.padre)){
      if(p.tipo==='p')conHijos.add(p.id);
      if(e===2||e===1&&!estuve(p.id))ef.set(p.id,e);
    }
  };
  /* la fecha más antigua sube de una ciudad a su provincia y su comunidad; la que se pone a mano manda en su propio lugar */
  primera=new Map();
  const antes=(a,b)=>a.slice(0,4)===b.slice(0,4)?(a.length<7?b:b.length<7?a:a<b?a:b):a<b?a:b;
  const desde=(l,f)=>{for(;l;l=l.padre&&lugares.get(l.padre))primera.set(l.id,primera.has(l.id)?antes(primera.get(l.id),f):f)};
  for(const[id,m]of marcas)if(lugares.has(id))ef.set(id,m.e);
  for(const[id,m]of marcas)if(lugares.has(id))sube(lugares.get(id),m.e);
  for(const v of viajes.values())for(const id of v.l){
    const l=lugares.get(id);if(!l)continue;
    if(v.d&&v.d>h){if(!ef.has(id))ef.set(id,3)}
    else{if(![1,2].includes(ef.get(id)))ef.set(id,1);sube(l,1);if(v.d)desde(l,v.d)}
  }
  for(const p of paises)if(sola(p)){const h=hijos.get(p.id)[0].id,a=ef.get(p.id),b=ef.get(h),e=[2,1,3].find(k=>a===k||b===k);if(e){ef.set(p.id,e);ef.set(h,e)}}
  for(const[id,f]of fechas)if(lugares.has(id)&&estuve(id))desde(lugares.get(id),f);
  for(const[id,f]of fechas)if(estuve(id))primera.set(id,f);
}
const quiere=id=>ef.get(id)===3;
const estuve=id=>ef.get(id)===1||ef.get(id)===2;

async function salvar(cambios){
  try{await guardar(cambios);return true}
  catch(e){console.error(e);avisar('No se ha podido guardar en este dispositivo.');return false}
}
function ponerMarca(id,e){
  const a=marcas.get(id);
  if(e)marcas.set(id,{e,t:a?.t||Date.now()});else marcas.delete(id);
  return['marca/'+id,marcas.get(id)];
}
const dentro=l=>[...marcas.keys()].filter(id=>{for(let p=lugares.get(id);p;p=p.padre&&lugares.get(p.padre))if(p.id===l.id)return true;return false});
const viajesDe=l=>[...viajes.entries()].filter(([,v])=>v.l.some(id=>{for(let p=lugares.get(id);p;p=p.padre&&lugares.get(p.padre))if(p.id===l.id)return true;return false}));

/* sin avisos, a petición del usuario; quitar la marca quita también lo marcado dentro */
const nuevos=new Set();   // provincias marcadas desde la última vez que se vio la página de sellos: su sello se estampa
async function marcar(id,e){
  id=propio(id);
  const l=lugares.get(id),quita=ef.get(id)===e,p=unidad(l)?.id,habia=p&&estuve(p),ya=estuve(id);
  const fuera=quita?(e===3?[id].filter(x=>marcas.has(x)):dentro(l)):[];
  const cambios=quita?fuera.map(x=>ponerMarca(x,0)):[ponerMarca(id,e)];
  recalcular();
  for(const x of fechas.keys())if(!estuve(x)){fechas.delete(x);cambios.push(['fecha/'+x])}
  if(p){if(estuve(p)&&!habia)nuevos.add(p);else if(!estuve(p))nuevos.delete(p)}
  if(cambios.length)salvar(cambios);
  const raspa=TEMAS[aj.tema].tipo==='rascar'&&!ya&&estuve(id)&&prepararRascado(l);
  refrescar();raspa?raspar(l):destello(l);
}
function ponerFecha(id,f){id=propio(id);f?fechas.set(id,f):fechas.delete(id);recalcular();salvar([['fecha/'+id,f||undefined]]);refrescar()}

/* ---------- mapa ---------- */
let mapa,listo=false;
const formas=new Map(),NADA={type:'FeatureCollection',features:[]};
const mezcla=(a,b,k)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-k)+parseInt(b.substr(i,2),16)*k).toString(16).padStart(2,'0')).join('');
const luz=c=>{const[r,g,b]=[1,3,5].map(i=>parseInt(c.substr(i,2),16));return(r*299+g*587+b*114)/1000>150?'#1d1a2e':'#fff'};

function topo(t,nombre,clave){
  const{scale:[sx,sy],translate:[tx,ty]}=t.transform;
  t.pts??=t.arcs.map(a=>{let x=0,y=0;return a.map(([dx,dy])=>[(x+=dx)*sx+tx,(y+=dy)*sy+ty])});
  const anillo=r=>{const o=[];for(const i of r){const a=i<0?t.pts[~i].slice().reverse():t.pts[i];for(let j=o.length?1:0;j<a.length;j++)o.push(a[j])}return o};
  return{type:'FeatureCollection',features:t.objects[nombre].geometries.filter(g=>g.arcs).map(g=>({type:'Feature',properties:{id:g.properties?.[clave]},
    geometry:{type:g.type,coordinates:g.type==='Polygon'?g.arcs.map(anillo):g.arcs.map(p=>p.map(anillo))}}))};
}
/* fronteras a partir de los arcos compartidos: así no se dibuja el corte del meridiano 180 ni el del polo */
function bordes(t){
  const de=n=>{const s=new Set(),v=a=>typeof a==='number'?s.add(a<0?~a:a):a.forEach(v);t.objects[n].geometries.forEach(g=>g.arcs&&v(g.arcs));return s};
  const p=de('p'),r=de('r'),lin=ids=>{
    const c=[];
    for(const i of ids){let o=[];for(const q of t.pts[i]){const corte=Math.abs(q[0])>179.98||q[1]<-85;if(corte){if(o.length>1)c.push(o);o=[]}else o.push(q)}if(o.length>1)c.push(o)}
    return{type:'MultiLineString',coordinates:c};
  };
  return{type:'FeatureCollection',features:[{type:'Feature',properties:{p:1},geometry:lin(p)},{type:'Feature',properties:{p:0},geometry:lin([...r].filter(i=>!p.has(i)))}]};
}
const puntos=(l,p)=>({type:'FeatureCollection',features:l.map(x=>({type:'Feature',properties:{id:x.id,n:x.n,...p(x)},geometry:{type:'Point',coordinates:[x.x,x.y]}}))});
const MARES=[['Mar\nCantábrico',-4.6,44.35],['Océano\nAtlántico',-11.6,39.6],['Mar\nMediterráneo',1.9,37.9],['Golfo de\nCádiz',-7.9,36.1],['Océano\nAtlántico',-13.4,31.6]];

const fuente=p=>[`Figtree ${p}`];

/* lo que se ve al abrir: la Península y las Baleares; a Canarias se va con su botón */
const PENINSULA=[-9.45,35.1,4.45,43.95],CANARIAS=[-18.35,27.5,-13.25,29.5];
function encuadre([a,b,c,d]){
  const w=$('#mapa').clientWidth,h=$('#mapa').clientHeight,y0=mercY(b),y1=mercY(d);
  return{center:[(a+c)/2,latDe((y0+y1)/2)],zoom:Math.log2(Math.min(w*.95/(c-a),h*.62/(y1-y0))*360/512)};
}
const encuadreInicial=()=>encuadre(PENINSULA).zoom;
/* Canarias, a un toque; y de vuelta. Mientras se ve algo del archipiélago el botón ofrece la Península */
const enCanarias=()=>{const c=mapa.getCenter();return c.lat<32.2&&c.lng<-11};
function rotular(){$('#salto span').textContent=enCanarias()?'Península':'Canarias'}
function saltar(){mapa.flyTo({...encuadre(enCanarias()?PENINSULA:CANARIAS),duration:1500,essential:true})}
/* fuera de España no hay nada que ver: si el mapa se aleja, vuelve solo */
function volverACasa(){
  if(!listo||mapa.isMoving()||!hoja.hidden)return;
  const c=mapa.getCenter(),lim=(v,a,b)=>Math.max(a,Math.min(b,v)),x=lim(c.lng,-19.5,6),y=lim(c.lat,26.5,45);
  if(Math.abs(x-c.lng)+Math.abs(y-c.lat)>.05)mapa.easeTo({center:[x,y],duration:450});
}
const ALREDEDOR=['bottom','top','left','right'],PUNTO=['case',['>',['get','cap'],0],'capital','punto'];
const ANCLA=['case',['==',['get','b'],1],'top','center'];
async function crearMapa(mundo){
  const T=TEMAS[aj.tema];
  ML.addProtocol('muni',tesela);
  prepararTemas(ML,{traza:id=>formas.get(id)?.geometry,origen:origenBandera});
  const{center:[LNG,LAT],zoom:z}=encuadre(PENINSULA);
  const pr=topo(mundo,'p','k'),rr=topo(mundo,'r','i');mundoTopo=mundo;
  for(const f of[...pr.features,...rr.features])formas.set(f.properties.id,f);
  /* comunidades y límites van en una sola fuente: en el globo, cada fuente añade una pasada entera de recorte por fotograma */
  const base={type:'FeatureCollection',features:[...pr.features.map(f=>({...f,properties:{...f.properties,k:'p',t:lugares.get(f.properties.id).t}})),
    ...bordes(mundo).features.map(f=>({...f,properties:{id:f.properties.p?'_bp':'_br',k:f.properties.p?'bp':'br'}}))]};
  const peq=paises.filter(p=>p.t<.45);
  const crece=!aj.plano&&!quieto();
  mapa=new ML.Map({container:'mapa',center:[crece?LNG-GIRO:LNG,LAT],zoom:crece?z-ACERCA:z,minZoom:crece?z-ACERCA:z-.8,maxZoom:13,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,maxPitch:0,fadeDuration:120,renderWorldCopies:true,
    canvasContextAttributes:{antialias:true},
    style:{version:8,projection:{type:aj.plano?'mercator':'globe'},
      sources:{
        p:{type:'geojson',data:base,promoteId:'id',tolerance:.3,maxzoom:12,attribution:''},
        r:{type:'geojson',data:rr,promoteId:'id',tolerance:.3,maxzoom:12},
        sel:{type:'geojson',data:NADA,tolerance:.3,maxzoom:12},
        luz:{type:'geojson',data:NADA,tolerance:.3,maxzoom:12},
        np:{type:'geojson',data:puntos(paises,p=>({t:p.t})),promoteId:'id'},
        nr:{type:'geojson',data:puntos([...hijos.values()].flat(),r=>({t:r.t})),promoteId:'id'},
        pq:{type:'geojson',data:puntos(peq,()=>({})),promoteId:'id'},
        m:{type:'vector',tiles:['muni://{z}/{x}/{y}'],minzoom:3,maxzoom:9},
        mares:{type:'geojson',data:puntos(MARES.map(([n,x,y],i)=>({id:i,n,x,y})),(x)=>({id:x.id})),promoteId:'id'}
      },
      layers:[
        {id:'mar',type:'background',paint:{'background-color':T.mar}},
        {id:'p',type:'fill',source:'p',filter:['==',['get','k'],'p'],paint:{'fill-color':T.tierra,'fill-antialias':false}},
        {id:'r',type:'fill',source:'r',layout:{visibility:'none'},paint:{'fill-color':'#000','fill-opacity':0,'fill-antialias':false}},
        {id:'lagos',type:'fill',source:'p',filter:['==',['get','k'],'l'],paint:{'fill-color':T.mar}},
        {id:'m',type:'fill',source:'m','source-layer':'m',layout:{visibility:'none'},paint:{'fill-color':'#000','fill-opacity':0,'fill-antialias':false}},
        {id:'bm',type:'line',source:'m','source-layer':'b',minzoom:6,layout:{visibility:'none'},paint:{'line-width':['interpolate',['linear'],['zoom'],6,.35,8,.6,12,1.300],'line-opacity':['interpolate',['linear'],['zoom'],6,.25,7.5,.45,10,.6]}},
        {id:'br',type:'line',source:'p',filter:['==',['get','k'],'br'],paint:{'line-color':'#28304f','line-width':['interpolate',['linear'],['zoom'],4,.6,6,.9,8,1.200,12,1.900],'line-opacity':.65}},
        {id:'bp',type:'line',source:'p',filter:['==',['get','k'],'bp'],paint:{'line-color':'#28304f','line-width':['interpolate',['linear'],['zoom'],4,1,7,1.700,12,2.600],'line-opacity':.9}},
        {id:'luz',type:'fill',source:'luz',layout:{visibility:'none'},paint:{'fill-color':'#fff','fill-opacity':0,'fill-antialias':false}},
        {id:'sel',type:'line',source:'sel',layout:{visibility:'none','line-join':'round'},paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],4,1.500,9,2.800],'line-opacity':0}},
        {id:'mluz',type:'fill',source:'m','source-layer':'m',filter:NINGUNO,paint:{'fill-color':'#fff','fill-opacity':0,'fill-antialias':false}},
        {id:'msel',type:'line',source:'m','source-layer':'m',filter:NINGUNO,layout:{'line-join':'round'},paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],4,1.500,9,2.800]}},
        {id:'pq',type:'circle',source:'pq',maxzoom:9.5,paint:{'circle-radius':['interpolate',['linear'],['zoom'],3.5,2.600,7,5,9,6.500],'circle-color':T.tierra,'circle-stroke-color':'#28304f','circle-stroke-width':.8}},
        {id:'mares',type:'symbol',source:'mares',maxzoom:8,layout:{'text-field':['get','n'],'text-font':fuente('Medium Italic'),'text-size':['interpolate',['linear'],['zoom'],4,12.500,7,20],'text-letter-spacing':.22,'text-line-height':1.500,'text-max-width':20},paint:{'text-color':'#ffffff','text-opacity':['case',['boolean',['feature-state','b'],false],0,.85]}},
        {id:'nr',type:'symbol',source:'nr',minzoom:4,filter:['step',['zoom'],['>',['get','t'],.75],5,true],layout:{'text-anchor':ANCLA,'text-field':['get','n'],'text-font':fuente('SemiBold'),'text-size':['interpolate',['linear'],['zoom'],4.2,9.500,5.500,12,8,16],'text-max-width':7,'symbol-sort-key':['-',['get','t']],'text-padding':3},paint:{'text-color':'#2c2940','text-halo-color':'#fffffff0','text-halo-width':1.400}},
        {id:'c',type:'symbol',source:'m','source-layer':'c',minzoom:3.500,layout:{'icon-image':PUNTO,'icon-size':.5,'icon-allow-overlap':false,'text-field':['get','n'],'text-font':fuente('Medium'),'text-size':['interpolate',['linear'],['zoom'],4,12,10,14.500],'text-variable-anchor':ALREDEDOR,'text-radial-offset':.55,'text-optional':false,'symbol-sort-key':['get','r'],'text-padding':4,'text-max-width':9},paint:{'text-color':'#1c1930','text-halo-color':'#fffffff0','text-halo-width':1.300}},
        {id:'np',type:'symbol',source:'np',maxzoom:9.5,filter:['step',['zoom'],['>',['get','t'],1.500],4.600,['>',['get','t'],.8],5.400,['>',['get','t'],.4],6,true],layout:{'text-anchor':ANCLA,'text-field':['get','n'],'text-font':fuente('Bold'),'text-size':['interpolate',['linear'],['zoom'],4,12.500,6,16,8,20],'text-max-width':7,'symbol-sort-key':['-',['get','t']],'text-padding':2},paint:{'text-opacity':['case',['boolean',['feature-state','b'],false],0,1],'text-color':'#12101f','text-halo-color':'#fffffff5','text-halo-width':1.700}}
      ]}});
  mapa.touchZoomRotate.disableRotation();mapa.keyboard.disableRotation();
  mapa.on('error',ev=>console.error(ev.error||ev));
  iconosMapa();
  mapa.on('styleimagemissing',iconosMapa);
  await new Promise(ok=>mapa.once('load',ok));
  listo=true;
  mapa.on('click',tocar);mapa.on('render',colocarHalo);mapa.on('moveend',()=>{rotular();setTimeout(volverACasa,60)});$('#salto').onclick=saltar;
  pintar();
  await entrar(LNG,LAT,z);
}
/* La entrada: espera a que el logo se haya abierto, el nombre esté puesto y el primer dibujo esté completo, y entonces suelta la animación de estilo.css
   mientras el globo gira y crece hasta su sitio (con la cámara: encogido con CSS se verían cortados los lados que no caben en la pantalla). Los nombres salen al pararse: en marcha parpadearían. */
const GIRO=75,ACERCA=2.6,quieto=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
async function entrar(lng,lat,zoom){
  const app=$('#app'),c=$('#cargando'),esp=ms=>new Promise(r=>setTimeout(r,ms)),gira=!aj.plano&&!quieto();
  const nombres=gira?['mares','np','nr','c'].map(k=>[k,mapa.getLayoutProperty(k,'visibility')||'visible']):[];
  for(const[k]of nombres)mapa.setLayoutProperty(k,'visibility','none');
  await Promise.all([Promise.race([new Promise(r=>mapa.once('idle',r)),esp(2500)]),...[...c.querySelectorAll('.mapa i:first-child,b')].flatMap(e=>e.getAnimations()).map(a=>a.finished.catch(()=>{}))]);
  const a=c.querySelector('.mapa').getBoundingClientRect(),b=lienzo.getBoundingClientRect();
  c.style.setProperty('--al-globo',b.top+b.height/2-a.top-a.height*.45+'px');
  app.classList.toggle('liso',aj.plano);app.classList.replace('espera','entra');
  if(gira){
    mapa.once('moveend',()=>{ mapa.setMinZoom(zoom-.8); // también si se toca el mapa a mitad de giro
      const f=mapa._fadeDuration;mapa._fadeDuration=600;for(const[k,v]of nombres)mapa.setLayoutProperty(k,'visibility',v);
      pintar();setTimeout(()=>mapa._fadeDuration=f,1500);
    });
    mapa.easeTo({center:[lng,lat],zoom,duration:2500,easing:u=>1-(1-u**1.4)**3.2,essential:true});
  }
  setTimeout(()=>c.hidden=true,1150);setTimeout(()=>app.classList.remove('entra','liso'),2700);
}
function iconosMapa(){
  const k=Math.max(1,Math.ceil((devicePixelRatio||1)/2)); // los iconos se muestran a la mitad: así salen a la resolución de la pantalla
  const pon=(n,w,h,f)=>{
    const c=document.createElement('canvas');c.width=w*k;c.height=h*k;const x=c.getContext('2d');x.scale(k,k);f(x);
    const d=x.getImageData(0,0,w*k,h*k);mapa.hasImage(n)?mapa.updateImage(n,d):mapa.addImage(n,d,{pixelRatio:k});
  };
  const disco=(x,a,b,r,c)=>{x.beginPath();x.arc(a,b,r,0,7);x.fillStyle=c;x.fill()};
  pon('punto',22,22,x=>{disco(x,11,11,10,'#fff');disco(x,11,11,7.5,'#1c1930')});
  pon('capital',32,32,x=>{disco(x,16,16,15,'#fff');disco(x,16,16,12.5,'#1c1930');disco(x,16,16,9.5,'#fff');disco(x,16,16,5.5,'#1c1930')});
}
/* la esfera se ve en perspectiva: su radio en pantalla sale de la tangente desde la cámara */
const halo=$('#halo'),sombra=$('#sombra'),lienzo=$('#mapa');
/* los nombres que caen junto al borde del globo se saldrían de la esfera: se apagan hasta que giran hacia el centro */
const enBorde=new Set();let rotulos;
function nombresAlBorde(m,d,R,r){
  rotulos??=[...paises.map(p=>['np',p.id,p.x,p.y,30]),...MARES.map(([,x,y],i)=>['mares',i,x,y,50])];
  const a=Math.PI/180,s=Math.sin(m.lat*a),k=Math.cos(m.lat*a);
  for(const[f,id,x,y,l]of rotulos){
    const c=s*Math.sin(y*a)+k*Math.cos(y*a)*Math.cos((x-m.lng)*a),fuera=c<=0||d*R*Math.sqrt(Math.max(0,1-c*c))/(d+R*(1-c))>r-l,cl=f+id;
    if(fuera===enBorde.has(cl))continue;
    fuera?enBorde.add(cl):enBorde.delete(cl);mapa.setFeatureState({source:f,id},{b:fuera});
  }
}
function colocarHalo(){
  const z=mapa.getZoom(),ver=!aj.plano&&z<5.5;
  if(!ver){halo.hidden=sombra.hidden=true;return}
  /* se mide sobre el propio mapa, a 1° del centro, para que siempre vaya con el globo que se acaba de dibujar */
  const m=mapa.getCenter(),c=mapa.project(m),q=mapa.project([m.lng,m.lat+(m.lat>0?-1:1)]),a=Math.PI/180;
  const w=lienzo.clientWidth,h=lienzo.clientHeight,d=1.5*h,o=Math.hypot(q.x-c.x,q.y-c.y),R=o*d/(d*Math.sin(a)-o*(1-Math.cos(a))),r=d*R/Math.sqrt((d+R)**2-R**2);
  nombresAlBorde(m,d,R,r);
  /* cuando la esfera se sale de la pantalla ya no se ven, y a ese tamaño frenan el movimiento */
  const media=Math.hypot(w,h)/2;
  halo.hidden=r>media;sombra.hidden=r*.55>media;
  const t=`translate3d(${c.x}px,${c.y}px,0) scale(${r/200})`;
  halo.style.transform=sombra.style.transform=t;
}
/* de qué lámina y de qué trozo sale la bandera de un lugar: la grande y, si no hay conexión, la pequeña */
function origenBandera(id){
  const i=nBand(id),r=ENCAJES[id]?.slice(0,4).map(v=>v/1e7);return[['grandes',264,198],['banderas',88,66]].map(([u,w,h])=>({u:`iconos/${u}.webp`,x:i%8*w,y:(i>>3)*h,w,h,p:4/3,r,fondo:id==='AN-CA'?'#b5121b':''}));
}
const AUT=['in',['get','id'],['literal',['CE','ML']]];   // Ceuta y Melilla: no tienen provincia, así que se pintan ellas mismas en todas las vistas
const colores=T=>T.marcas||[aj.c1,aj.c2,aj.c3];
/* colores de las capas p (comunidades) y r (provincias) según el tema: [color p, opacidad p, color r, opacidad r] */
function relleno(T,v,visto){
  const est=(no,f=c=>c)=>porEstado(no,...colores(T).map(f)),suave=c=>mezcla(T.tierra,c,.22),sel=['boolean',['feature-state','sel'],false];
  const R=v==='regiones',marcada=['case',['>',e,0],1,0],ids=t=>[...visto].filter(([i])=>lugares.get(i).tipo===t);
  if(T.tipo==='rascar'){
    const col=(l,rep)=>l.length?['match',['get','id'],...l.flatMap(([i,s])=>[i,s===3?aj.c3:s===2?ORO:rep.get(i)||ORO]),T.tierra]:T.tierra;
    const tapado=['boolean',['feature-state','k'],false];
    mapa.setPaintProperty('foil','fill-opacity',['case',tapado,1,['any',['==',e,1],['==',e,2]],v==='mundo'?0:['case',AUT,0,.7],['==',e,3],.5,1]);
    return[col(ids('p'),vivo(mundoTopo,'p','k')),1,R?col(ids('r'),vivo(mundoTopo,'r','i')):T.tierra,['case',tapado,0,['==',e,3],.6,['>',e,0],1,0]];
  }
  if(T.tipo==='satelite'){
    /* lo visitado, a la luz; lo demás, en penumbra. De cerca la foto se vería borrosa y pasa a colores lisos */
    const cerca=(a,b)=>['interpolate',['linear'],['zoom'],8,a,9.2,b],luz=porEstado('#0a1226','#ffffff','#5fe0d2',aj.c3),op=porEstado(R?.45:.62,.06,.36,.5);
    return[cerca(luz,R?T.tierra:est(T.tierra)),cerca(R?porEstado(.36,0,0,.2):op,1),cerca(luz,est(T.tierra)),cerca(op,marcada)];
  }
  if(T.tipo==='puntos')ponerPuntos(mapa,ids('p').map(([i])=>i));
  if(T.tipo==='banderas'){
    const c=porEstado(T.tierra,T.tierra,T.tierra,mezcla(T.tierra,aj.c3,.6));
    ponerBanderas(mapa,[...ids('r'),...ids('p').filter(([i])=>!hijos.get(i).length)].filter(([,s])=>R&&s!==3).map(([i])=>i).concat(R?[]:ids('p').filter(([,s])=>s!==3).map(([i])=>i)));
    mapa.setPaintProperty('ban','raster-opacity',v==='ciudades'?0:1);
    return[R?['case',AUT,T.tierra,sel,T.tierra,est(T.tierra,suave)]:c,1,est(T.tierra),['case',['==',e,3],.75,0]];
  }
  return[v==='mundo'?est(T.tierra):['case',AUT,est(T.tierra),sel,T.tierra,est(T.tierra,suave)],1,est(T.tierra),marcada];
}
let pintado=new Map(),letras;
function vestir(T){ // líneas y letras del tema
  letras??=Object.fromEntries(['np','nr','c'].map(k=>[k,['text-color','text-halo-color'].map(q=>mapa.getPaintProperty(k,q))]));
  /* los temas con imágenes o texturas pintan cada punto varias veces: con algo menos de resolución se mueven mucho más sueltos */
  const pr=Math.min(devicePixelRatio||1,T.tipo?2.25:3);if(Math.abs(mapa.getPixelRatio()-pr)>.01)mapa.setPixelRatio(pr);
  const L=T.linea||'#28304f',w=T.lineaAncho||1,P=(k,q,x)=>mapa.setPaintProperty(k,q,x);
  P('bp','line-color',L);P('bp','line-opacity',T.lineaOp||.9);P('bp','line-width',['interpolate',['linear'],['zoom'],4,w,7,1.7*w,12,2.6*w]);
  P('br','line-color',L);P('br','line-opacity',(T.lineaOp||.9)*.72);
  for(const k in letras){P(k,'text-color',T.texto||letras[k][0]);P(k,'text-halo-color',T.borde||letras[k][1])}
  P('mares','text-color',T.mares||'#ffffff');P('lagos','fill-opacity',T.tipo==='satelite'?['interpolate',['linear'],['zoom'],8,0,9.2,1]:1);
}
/* tema Banderas: el nombre de lo visitado baja al pie del escudo para no taparlo */
let conBandera='';
function nombrarBanderas(ids){
  const k=ids.sort().join();if(k===conBandera)return;conBandera=k;const s=new Set(ids);
  const L=l=>{const q=s.has(l.id)&&ENCAJES[l.id];return q?{...l,x:q[4]/1e7*360-180,y:latDe(180-q[5]/1e7*360),b:1}:l};
  mapa.getSource('np').setData(puntos(paises.map(L),l=>({t:l.t,b:l.b||0})));
  mapa.getSource('nr').setData(puntos([...hijos.values()].flat().map(L),l=>({t:l.t,b:l.b||0})));
}
/* ---------- municipios: van troceados en teselas (herramientas/teselas.cjs) y el mapa solo abre las que se ven.
   El archivo 1 trae el índice, el rectángulo de cada uno y las teselas de lejos; el 2, las de cerca ---------- */
const NINGUNO=['==',['id'],-1],deNum=n=>'m'+String(n).padStart(5,'0'),pedidos={},cajasM=new Map();let pintadoM=new Map(),conPunto=true;
function archivo(k){
  return pedidos[k]??=(async()=>{
    const r=await fetch(`datos/municipios-${k}.bin`);if(!r.ok)throw Error('municipios '+r.status);
    const b=await r.arrayBuffer();if(k===2)return{b,p:0};
    const n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))),c=new Float32Array(b,4+n,h.ids.length*4);
    h.ids.forEach((id,i)=>cajasM.set(deNum(id),[...c.subarray(i*4,i*4+4)]));
    return{b,t:h.t,p:4+n+h.ids.length*16};
  })().catch(e=>{delete pedidos[k];if(aj.vista==='ciudades')avisar('No se han podido cargar los municipios. Prueba otra vez con conexión.');throw e});
}
async function tesela({url}){
  const q=url.slice(7),uno=await archivo(1),s=uno.t[q];if(!s)return{data:new ArrayBuffer(0)};
  const a=+q.split('/')[0]>6?await archivo(2):uno,z=new Uint8Array(a.b,a.p+s[0],s[1]);
  return{data:await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()};
}
function pintarMunicipios(T,v,visto){
  const si=v==='ciudades';
  if(si===conPunto){ // en su vista, el nombre va en el sitio del pueblo y sin punto
    conPunto=!si;
    mapa.setLayoutProperty('c','icon-image',si?'':PUNTO);mapa.setLayoutProperty('c','text-variable-anchor',si?['center']:ALREDEDOR);mapa.setLayoutProperty('c','text-radial-offset',si?0:.55);
  }
  mapa.setLayoutProperty('br','visibility',v==='mundo'?'none':'visible');
  for(const k of['m','bm'])mapa.setLayoutProperty(k,'visibility',si?'visible':'none');
  if(!si)return;
  setTimeout(()=>archivo(2).catch(()=>{}),3000); // las de cerca, antes de que hagan falta
  for(const id of new Set([...pintadoM.keys(),...visto.keys()])){
    if(id[0]!=='m')continue;const s=visto.get(id)||0;
    if(pintadoM.get(id)!==s)mapa.setFeatureState({source:'m',sourceLayer:'m',id:+id.slice(1)},{e:s});
  }
  pintadoM=new Map(visto);
  mapa.setPaintProperty('m','fill-color',porEstado(T.tierra,...colores(T)));mapa.setPaintProperty('m','fill-opacity',['case',['>',e,0],1,0]);
  mapa.setPaintProperty('bm','line-color',T.linea||'#28304f');
}
let vestido;
const FNP=['step',['zoom'],['>',['get','t'],1.500],4.600,['>',['get','t'],.8],5.400,['>',['get','t'],.4],6,true];
function pintar(){
  if(!listo)return;
  colocarHalo();
  const T=TEMAS[aj.tema],v=aj.vista,visto=new Map();
  montar(mapa,T.tipo);if(vestido!==T){vestido=T;vestir(T)}
  for(const[id,s]of ef)if(!anio||enAnio(id,s))visto.set(id,s);
  for(const id of new Set([...pintado.keys(),...visto.keys()])){
    const s=visto.get(id)||0,l=lugares.get(id);if(pintado.get(id)===s||l.tipo==='c')continue;
    mapa.setFeatureState({source:l.tipo,id},{e:s});
    if(l.tipo==='p'&&l.t<.45)mapa.setFeatureState({source:'pq',id},{e:s});
  }
  pintado=visto;
  const[pc,po,rc,ro]=relleno(T,v,visto);
  mapa.setPaintProperty('p','fill-color',pc);mapa.setPaintProperty('p','fill-opacity',po);
  mapa.setPaintProperty('pq','circle-color',T.tipo==='rascar'?pc:porEstado(T.tipo==='satelite'?'#55617a':T.tierra,...colores(T)));
  for(const k of['circle-opacity','circle-stroke-opacity'])mapa.setPaintProperty('pq',k,['interpolate',['linear'],['zoom'],2.6,0,3.4,1]);
  mapa.setPaintProperty('r','fill-color',rc);
  mapa.setLayoutProperty('r','visibility',v==='regiones'?'visible':'none');
  mapa.setPaintProperty('r','fill-opacity',v==='regiones'?ro:0);
  mapa.setLayoutProperty('br','visibility',v==='regiones'?'visible':'none');
  mapa.setLayerZoomRange('br',3,24);
  mapa.setLayoutProperty('nr','visibility',v==='regiones'?'visible':'none');
  mapa.setPaintProperty('mar','background-color',T.mar);mapa.setPaintProperty('lagos','fill-color',T.mar);
  nombrarBanderas(T.tipo==='banderas'?[...visto].filter(([,s])=>s!==3).map(([i])=>i):[]);
  /* nombres: cada vista lleva los suyos; Ceuta y Melilla salen también con las provincias */
  mapa.setLayoutProperty('np','visibility',v==='ciudades'?'none':'visible');
  mapa.setFilter('np',v==='mundo'?FNP:['step',['zoom'],false,6,['<',['get','t'],.4]]);
  const hasta=n=>['<=',['get','r'],n];
  /* en las vistas de provincias y comunidades los municipios esperan a que se vea de cerca */
  const d=v==='ciudades'?0:1.6,pasos=[[4.6,2],[5.1,3],[5.7,4],[6.4,5],[7.1,6],[7.8,7],[8.7,8]].flatMap(([z,n])=>[z+d,hasta(n)]);
  mapa.setFilter('c',['step',['zoom'],hasta(d?0:1),...pasos,9.6+d,true]);
  /* en Banderas, los nombres de los municipios taparían los escudos: esperan a que se vea muy de cerca */
  mapa.setLayerZoomRange('c',T.tipo==='banderas'&&v!=='ciudades'?9.2:3.5,24);
  pintarMunicipios(T,v,visto);
  mapa.setPaintProperty('sel','line-color',colorSel(sel));
}
/* contorno blanco del lugar abierto; sobre un fondo claro, del color de los botones */
const colorSel=id=>['puntos','satelite'].includes(TEMAS[aj.tema].tipo)||pintado.has(id)&&!(TEMAS[aj.tema].tipo==='banderas')?'#fff':TEMAS[aj.tema].boton;
let sel=null;
function seleccionar(id){
  if(!listo||sel===id)return;
  const antes=lugares.get(sel),l=lugares.get(id);sel=id;
  if(antes?.tipo==='p')mapa.setFeatureState({source:'p',id:antes.id},{sel:false});
  if(l?.tipo==='p')mapa.setFeatureState({source:'p',id},{sel:true});
  const f=formas.get(id);
  mapa.setFilter('msel',l?.tipo==='c'?['==',['id'],+id.slice(1)]:NINGUNO);if(l?.tipo==='c')mapa.setPaintProperty('msel','line-color',colorSel(id));
  mapa.setPaintProperty('sel','line-opacity-transition',{duration:0});mapa.setPaintProperty('sel','line-opacity',0);
  mapa.setLayoutProperty('sel','visibility',f?'visible':'none');const lista=mapa.getSource('sel').setData(f||NADA);
  if(f){
    mapa.setPaintProperty('sel','line-color',colorSel(id));
    lista.then(()=>requestAnimationFrame(()=>{if(sel!==id)return;mapa.setPaintProperty('sel','line-opacity-transition',{duration:350});mapa.setPaintProperty('sel','line-opacity',1)}));
  }
}
/* al marcar, el lugar da un fogonazo blanco que se apaga dejando ver su color nuevo */
let turnoLuz=0;
async function destello(l){
  if(l.tipo==='c'&&listo&&aj.vista==='ciudades'){
    const n=++turnoLuz,P=(q,x)=>mapa.setPaintProperty('mluz',q,x);P('fill-opacity-transition',{duration:0});P('fill-opacity',.85);mapa.setFilter('mluz',['==',['id'],+l.id.slice(1)]);
    setTimeout(()=>{P('fill-opacity-transition',{duration:650});P('fill-opacity',0)},60);setTimeout(()=>n===turnoLuz&&mapa.setFilter('mluz',NINGUNO),900);return;
  }
  if(!listo||!formas.has(l.id))return;
  const n=++turnoLuz,s=mapa.getSource('luz');mapa.setLayoutProperty('luz','visibility','visible');
  mapa.setPaintProperty('luz','fill-pattern',undefined);mapa.setPaintProperty('luz','fill-opacity-transition',{duration:0});mapa.setPaintProperty('luz','fill-opacity',.85);
  await s.setData(formas.get(l.id));if(n!==turnoLuz)return;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{mapa.setPaintProperty('luz','fill-opacity-transition',{duration:650});mapa.setPaintProperty('luz','fill-opacity',0)}));
  setTimeout(()=>{if(n!==turnoLuz)return;s.setData(NADA);mapa.setLayoutProperty('luz','visibility','none')},900);
}
/* tema Rascar: el lugar sigue tapado hasta que la lámina que se raspa está puesta encima */
function prepararRascado(l){
  if(!listo||l.tipo==='c'||!formas.has(l.id)||anio||matchMedia('(prefers-reduced-motion:reduce)').matches||l.tipo!==(aj.vista==='regiones'?'r':'p'))return false;
  mapa.setFeatureState({source:l.tipo,id:l.id},{k:true});return true;
}
async function raspar(l){
  const n=++turnoLuz,s=mapa.getSource('luz'),P=(q,x)=>mapa.setPaintProperty('luz',q,x);
  listaRasca(mapa);P('fill-opacity-transition',{duration:0});P('fill-pattern','rasca');P('fill-opacity',1);mapa.setLayoutProperty('luz','visibility','visible');
  await s.setData(formas.get(l.id));
  const suelta=()=>mapa.setFeatureState({source:l.tipo,id:l.id},{k:false}),fin=()=>{if(n!==turnoLuz)return;mapa.setLayoutProperty('luz','visibility','none');P('fill-pattern',undefined);P('fill-opacity',0);s.setData(NADA)};
  requestAnimationFrame(()=>requestAnimationFrame(()=>{suelta();n===turnoLuz&&rascar(mapa,fin)}));
}
function tocar(ev){
  const{x,y}=ev.point,caja=d=>[[x-d,y-d],[x+d,y+d]],v=aj.vista;
  const cerca=(capas,d)=>{ // el punto más próximo al dedo
    const f=mapa.queryRenderedFeatures(caja(d),{layers:capas.filter(c=>mapa.getLayer(c))});
    return f.map(q=>{const p=mapa.project(q.geometry.coordinates);return[Math.hypot(p.x-x,p.y-y),q.properties.id]}).sort((a,b)=>a[0]-b[0])[0]?.[1];
  };
  const q=cerca(['pq'],12);if(q&&(mapa.getZoom()>3.6||pintado.has(q))&&(v!=='regiones'||!hijos.get(q).length||mapa.getZoom()<8))return verLugar(q,false,ev);
  const f=c=>mapa.queryRenderedFeatures(ev.point,{layers:[c]})[0]?.id??mapa.queryRenderedFeatures(ev.point,{layers:[c]})[0]?.properties.id;
  /* de lejos los municipios son demasiado pequeños para acertar con el dedo: se abre la comunidad, que acerca el mapa */
  if(v==='ciudades'&&mapa.getZoom()>=6.2){const m=f('m');if(m)return verLugar(deNum(m),false,ev)}
  if(v==='regiones'){
    /* las islas pequeñas se tocan también un poco por fuera */
    const isla=()=>mapa.queryRenderedFeatures(caja(12),{layers:['r']}).map(q=>lugares.get(q.id??q.properties.id)).filter(l=>l&&esIsla(l)).sort((a,b)=>a.t-b.t)[0]?.id;
    const r=f('r')||isla();if(r&&lugares.has(r))return verLugar(r,false,ev);
  }
  const p=f('p');if(p)verLugar(p,false,ev);else cerrarHoja();
}
/* encuadra el lugar en el hueco que queda por encima de la hoja */
/* rectángulo que ocupa un lugar (grados de longitud y latitud de Mercator): su parte principal y todo lo cercano a ella.
   Lo muy lejano se deja fuera (Canarias al ver España) para no alejar el mapa hasta que no se distinga nada */
const mercY=g=>Math.log(Math.tan(Math.PI/4+Math.max(-84,Math.min(84,g))*Math.PI/360))*180/Math.PI,latDe=y=>Math.atan(Math.exp(y*Math.PI/180))*360/Math.PI-90;
const marcos=new Map();
function marco(l){
  if(l.tipo==='c')return cajasM.get(l.id)||null;
  if(marcos.has(l.id))return marcos.get(l.id);
  const g=formas.get(l.id)?.geometry;let m=null;
  if(g){
    const cs=(g.type==='Polygon'?[g.coordinates]:g.coordinates).map(p=>{let a=1/0,b=1/0,c=-1/0,d=-1/0;for(const[x,y]of p[0]){const v=mercY(y);a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,v);d=Math.max(d,v)}return[a,b,c,d]})
      .sort((p,q)=>(q[2]-q[0])*(q[3]-q[1])-(p[2]-p[0])*(p[3]-p[1]));
    m=cs.shift().slice();const x0=(m[0]+m[2])/2;
    for(const c of cs){const k=Math.round((x0-(c[0]+c[2])/2)/360)*360;c[0]+=k;c[2]+=k} // al otro lado del meridiano 180
    for(let sigue=true;sigue;){
      sigue=false;
      for(const c of cs){
        if(c.ya)continue;const lado=Math.max(m[2]-m[0],m[3]-m[1]);
        if(Math.max(c[0]-m[2],m[0]-c[2],c[1]-m[3],m[1]-c[3])>lado*.6)continue;
        m=[Math.min(m[0],c[0]),Math.min(m[1],c[1]),Math.max(m[2],c[2]),Math.max(m[3],c[3])];c.ya=sigue=true;
      }
    }
  }
  marcos.set(l.id,m);return m;
}
function volar(l,toque){
  if(!listo)return;
  const W=$('#mapa').clientWidth,H=$('#mapa').clientHeight,nav=$('nav').offsetHeight;
  const tapa=Math.max(0,Math.min(H*.6,(hoja.hidden?0:hoja.offsetHeight)-nav));
  /* hueco que se ve: debajo de la barra de estado y encima de los botones de la hoja */
  const arriba=Math.min(76,H*.1),abajo=tapa+(hoja.hidden?16:66),alto=Math.max(120,H-arriba-abajo),dy=(arriba-abajo)/2;
  const m=marco(l);let z=9.6,cabe=99,centro=[l.x,l.y];
  if(m){
    cabe=Math.log2(Math.min(W*.8/Math.max(m[2]-m[0],.01),alto*.84/Math.max(m[3]-m[1],.01))*360/512);
    z=Math.max(4,Math.min(11,cabe));centro=[(m[0]+m[2])/2,latDe((m[1]+m[3])/2)];
  }
  if(toque){ // tocado en el mapa: si ya se ve de cerca y cabe, el zoom se queda como está
    const zz=mapa.getZoom();
    if(zz>z-.8&&zz<=cabe+.1){
      const w=512*2**zz/360,p=mapa.project(centro),mx=m?Math.min(W/2,(m[2]-m[0])*w/2+16):40,my=m?Math.min(alto/2,(m[3]-m[1])*w/2+8):40;
      const fuera=(v,a,b)=>v<a?v-a:v>b?v-b:0,x=fuera(p.x,mx,W-mx),y=fuera(p.y,arriba+my,H-abajo-my);
      if(x||y)mapa.panBy([x,y],{duration:600});
      return;
    }
  }
  mapa.easeTo({center:centro,zoom:z,offset:[0,dy],duration:900,easing:t=>1-(1-t)**4});
}

/* ---------- hojas ---------- */
let pila=[];
const hoja=$('#hoja');
/* crece: la hoja tiene dos alturas y se estira arrastrando · sel: lugar que se contornea en el mapa */
function abrir(f,{sustituye=false,limpia=false,...o}={}){
  if(limpia)pila=[];if(sustituye)pila.pop();
  pila.push({f,...o});dibujarHoja(true);
}
function dibujarHoja(nueva){
  const t=pila.at(-1);if(!t)return cerrarHoja();
  hoja.querySelector('.fantasma')?.remove();
  const sc=[...hoja.querySelectorAll('.cuerpo,[data-sc]')].map(e=>[e.scrollLeft,e.scrollTop]);
  const abierta=!hoja.hidden,funde=abierta&&(nueva||t.clase==='resumen'),arriba=hoja.getBoundingClientRect().top,alto=hoja.offsetHeight,habia=hoja.innerHTML,vieja=funde?[...hoja.children].filter(e=>!e.matches('.flota')):[];
  hoja.hidden=false;document.body.classList.add('con-hoja');
  hoja.className=`hoja ${t.clase||''}${t.alta?' alta':''}${nueva&&!abierta?' nueva':''}`;$('#velo').hidden=!t.velo;$('#aviso').classList.add('arriba');
  const{titulo='',html,al,flota,cruda}=t.f(),cierra=pila.length>1?`<button class="volver" aria-label="Volver">${ic.atras}</button>`:`<button class="cerrar" aria-label="Cerrar">${ic.x}</button>`;
  const contenido=(flota===undefined?`<div class="asa">${pila.length>1?cierra:''}<h2>${esc(titulo)}</h2><button class="cerrar" aria-label="Cerrar">${ic.x}</button></div>`
    :`<div class="flota">${cierra}${flota}</div><div class="asa sola"></div>`)+(cruda?html:`<div class="cuerpo">${html}</div>`);
  hoja.replaceChildren();hoja.innerHTML=contenido;const cambia=hoja.innerHTML!==habia;
  hoja.setAttribute('aria-label',titulo||hoja.querySelector('h2')?.textContent||'Panel');
  al?.(hoja,nueva);
  if(nueva)hoja.focus({preventScroll:true});
  else hoja.querySelectorAll('.cuerpo,[data-sc]').forEach((e,i)=>{if(sc[i])[e.scrollLeft,e.scrollTop]=sc[i]});
  if(funde&&cambia)fundir(vieja,sc,arriba,alto);
  seleccionar(t.sel||null);
}
/* de un menú a otro: lo anterior se desvanece encima de lo nuevo mientras la hoja sube o baja hasta su altura.
   Solo se animan transform y opacity, que no obligan a recolocar nada en cada fotograma */
function fundir(vieja,sc,arriba,alto){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  hoja.style.transition='none';for(const a of hoja.getAnimations())a.cancel();
  const salto=arriba-hoja.getBoundingClientRect().top,curva='cubic-bezier(.3,.8,.3,1)',f=document.createElement('div');
  f.className='fantasma';f.inert=true;f.style.height=alto+'px';f.append(...vieja);
  for(const e of f.querySelectorAll('[id]'))e.removeAttribute('id');
  hoja.append(f);f.querySelectorAll('.cuerpo,[data-sc]').forEach((e,i)=>{if(sc[i])[e.scrollLeft,e.scrollTop]=sc[i]});
  f.animate({opacity:[1,0]},{duration:260,easing:'ease-out',fill:'forwards'}).onfinish=()=>f.remove();
  hoja.querySelector('.flota')?.animate({opacity:[0,1]},{duration:260});
  if(Math.abs(salto)>1)hoja.animate({transform:[`translateY(${salto}px)`,'none']},{duration:360,easing:curva});
  hoja.style.transition='';
}
function cerrarHoja(){
  if(!hoja.hidden&&!matchMedia('(prefers-reduced-motion:reduce)').matches){ // la que se ve bajar es una copia
    const c=hoja.cloneNode(true);c.inert=true;for(const e of[c,...c.querySelectorAll('[id]')])e.removeAttribute('id');
    c.querySelector('.fantasma')?.remove();c.classList.remove('nueva');c.classList.add('sale');hoja.after(c);c.onanimationend=ev=>{if(ev.target===c)c.remove()};setTimeout(()=>c.remove(),600);
  }
  pila=[];hoja.hidden=true;hoja.innerHTML='';hoja.style.transform=hoja.style.height='';$('#velo').hidden=true;$('#aviso').classList.remove('arriba');
  document.body.classList.remove('con-hoja');seleccionar(null);
}
function atras(){pila.pop();dibujarHoja(true)}
{ // el asa: hacia abajo encoge o cierra, hacia arriba estira
  let y0=null,h0=0,d=0;
  hoja.addEventListener('pointerdown',ev=>{if(ev.target.closest('.asa,.cabeza')&&!ev.target.closest('button')){y0=ev.clientY;d=0;h0=hoja.offsetHeight;hoja.setPointerCapture(ev.pointerId);hoja.classList.add('arrastra')}});
  hoja.addEventListener('pointermove',ev=>{
    if(y0===null)return;d=ev.clientY-y0;const t=pila.at(-1);
    if(t?.crece&&(d<0||t.alta))hoja.style.height=Math.min($('#app').clientHeight-70,h0-d)+'px';else hoja.style.transform=`translateY(${d>0?d:d/6}px)`;
  });
  const fin=()=>{
    if(y0===null)return;y0=null;hoja.classList.remove('arrastra');const t=pila.at(-1);
    if(t?.crece&&d<-40)t.alta=true;
    else if(t?.crece&&t.alta&&d>40){t.alta=false;if(d>innerHeight*.55)return cerrarHoja()}
    else if(d>70)return cerrarHoja();
    hoja.offsetHeight;hoja.classList.toggle('alta',!!t?.alta);hoja.style.height=hoja.style.transform='';
  };
  hoja.addEventListener('pointerup',fin);hoja.addEventListener('pointercancel',fin);
}
$('#velo').onclick=cerrarHoja;
addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!hoja.hidden)cerrarHoja()});

const color=s=>`--c:${aj['c'+s]};--t:${luz(aj['c'+s])}`;
const botones=l=>{
  const s=ef.get(l.id)||0,v=s===1||s===2,q=quiere(l.id);
  return`<button class="marca" data-marca="${l.id}" data-e="${v?s:0}" ${v?`style="${color(s)}"`:''} aria-pressed="${v}" aria-label="${esc(v?`Quitar ${l.n}`:`Marcar ${l.n} como visitado`)}"><span>${s===2?ic.casa:ic.bandera}</span></button><button class="quiero" data-quiero="${l.id}" ${v?'disabled':''} aria-pressed="${q}" aria-label="${esc(`Quiero ir a ${l.n}`)}"><span>${ic.corazon}</span></button>`;
};
const fila=(l,sub=lados(l),ico=bandera(unidad(l)?.id||l.id))=>`<div class="fila"><button class="ir" data-ver="${l.id}"><span class="bandera">${ico}</span><span><b>${esc(l.n)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></button>${botones(l)}</div>`;
const fechasDe=v=>v.d?(v.h&&v.h!==v.d?`${fecha(v.d)} – ${fecha(v.h)}`:fecha(v.d)):'Sin fecha';
const filaViaje=([id,v])=>`<div class="fila viaje"><button class="ir" data-viaje="${esc(id)}"><span class="bandera">${bandera(v.l.map(i=>lugares.get(i)).filter(Boolean).map(l=>(unidad(l)||l).id)[0]||'')||'·'}</span><span><b>${esc(v.n)}</b><small>${esc(fechasDe(v))}</small></span></button></div>`;
const porFecha=(a,b)=>(b[1].d||'').localeCompare(a[1].d||'');

document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.classList.contains('cerrar'))cerrarHoja();
  else if(b.classList.contains('volver'))atras();
  else if(b.dataset.ver){const enc=['dentro','resumen'].includes(pila.at(-1)?.clase);irA('mapa');verLugar(b.dataset.ver,enc)}
  else if(b.dataset.viaje)editarViaje(b.dataset.viaje);
  else if(b.dataset.marca){const id=b.dataset.marca;marcar(id,estuve(id)?ef.get(id):1)}
  else if(b.dataset.quiero)marcar(b.dataset.quiero,3);
});

const contiene=l=>{ // regiones y ciudades de dentro
  const h=hijos.get(l.id)||[],cs=[...(ciudadesDe.get(l.id)||[]),...h.flatMap(r=>ciudadesDe.get(r.id)||[])];return{h,cs};
};
function verLugar(id,apilar=false,toque){
  const l=lugares.get(id);if(!l)return;
  if(l.tipo==='p'&&hijos.get(id).length&&aj.vista!=='mundo'&&!apilar)return verDentro(id,toque);
  const f=()=>{
    const s=ef.get(id)||0,vs=viajesDe(l),{h,cs}=contiene(l),todo=[...h,...cs],n=h.filter(r=>estuve(r.id)).length;
    const grande=k=>`<button class="grande-b" data-opciones style="${color(k)}">${k===1?ic.bandera:k===2?ic.casa:ic.corazon}${k===2?'He vivido aquí':ESTADO[k]}<span>${ic.puntos}</span></button>`;
    return{flota:l.tipo!=='c'&&todo.length?`<button data-dentro>${ic.cambio}Lugares</button>`:'',
      html:`<div class="cabeza"><span class="bandera">${icono(l)}</span><div><h2>${esc(l.n)}</h2>${l.tipo==='p'||l.tipo==='r'&&sola(pais(l))?`<p class="sub">${l.tipo==='p'?lados(l):'Provincia y comunidad autónoma'}</p>`:`<button class="enlace" data-ver="${l.padre}">${esc(lados(l))}</button>`}</div><button class="casa" aria-pressed="${s===2}" style="${color(2)}" aria-label="He vivido aquí">${ic.casa}</button></div>
      ${s?grande(s):`<div class="par"><button class="blanco" data-pon="1">${ic.bandera}He estado</button><button class="blanco" data-pon="3">${ic.corazon}Quiero ir</button></div>`}
      <div class="par"><button class="claro" id="ver-viajes">${ic.viaje}${vs.length?plural(vs.length,'viaje','viajes'):'Añadir viaje'}</button>${h.length>1?`<button class="claro" data-dentro>${ic.regiones}${n} de ${deIslas(l)?plural(h.length,'isla','islas'):plural(h.length,'provincia','provincias')}</button>`:''}</div>`,
      al(e){
        e.querySelectorAll('[data-pon]').forEach(b=>b.onclick=()=>marcar(id,+b.dataset.pon));
        e.querySelector('.casa').onclick=()=>marcar(id,2);
        const o=e.querySelector('[data-opciones]');if(o)o.onclick=()=>verOpciones(l);
        e.querySelectorAll('[data-dentro]').forEach(b=>b.onclick=()=>verDentro(id));
        e.querySelector('#ver-viajes').onclick=()=>vs.length?verViajes(l):editarViaje(null,[id]);
      }};
  };
  abrir(f,{limpia:!apilar,clase:'resumen',sel:id});volar(l,toque);
}
function verOpciones(l){
  abrir(()=>{const s=ef.get(l.id);return{titulo:'',flota:'',
    html:`<div class="cabeza"><span class="bandera">${icono(l)}</span><div><h2>${esc(l.n)}</h2>${l.tipo==='p'?'':`<p class="sub">${esc(lados(l))}</p>`}</div></div>
      <div class="opciones">${(estuve(l.id)?[1,2]:[1,3,2]).map(k=>`<button class="blanco" data-k="${k}" aria-pressed="${s===k}" style="${color(k)}">${k===1?ic.bandera:k===2?ic.casa:ic.corazon}${k===2?'He vivido aquí':ESTADO[k]}</button>`).join('')}</div>
      ${estuve(l.id)?`<button class="claro cuando" id="cuando">${ic.fecha}${primera.has(l.id)?`Primera visita: ${mesAnio(primera.get(l.id))}`:'Poner la fecha'}</button>`:''}
      ${s?'<button class="claro" id="quita">Desmarcar</button>':''}`,
    al(e){
      e.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{const k=+b.dataset.k;if(ef.get(l.id)!==k)marcar(l.id,k);atras()});
      const f=e.querySelector('#cuando');if(f)f.onclick=()=>verFecha(l);
      const x=e.querySelector('#quita');if(x)x.onclick=()=>{marcar(l.id,ef.get(l.id));atras()};
    }}},{sel:l.id,clase:'resumen'});
}
/* primera visita puesta a mano: el año y, si se quiere, el mes */
const mesAnio=f=>f.length>4?new Date(f.slice(0,7)+'-15T12:00').toLocaleDateString('es',{month:'long',year:'numeric'}):f;
const opAnios=(f,vacio)=>{const y=new Date().getFullYear();return`<option value="">${vacio}</option>`+Array.from({length:y-1939},(_,i)=>`<option ${f===String(y-i)?'selected':''}>${y-i}</option>`).join('')};
function verFecha(l){
  const f=primera.get(l.id)||'';
  abrir(()=>({titulo:'',flota:'',html:`<div class="cabeza"><span class="bandera">${icono(l)}</span><div><h2>${esc(l.n)}</h2><p class="sub">¿Cuándo estuviste por primera vez?</p></div></div>
    <div class="dos"><label>Mes<select id="f-m"><option value="">Sin mes</option>${Array.from({length:12},(_,i)=>`<option value="${dos(i+1)}" ${f.slice(5,7)===dos(i+1)?'selected':''}>${new Date(2020,i,15).toLocaleDateString('es',{month:'long'})}</option>`).join('')}</select></label>
    <label>Año<select id="f-a">${opAnios(f.slice(0,4),'Sin año')}</select></label></div>
    <button class="boton pri" id="f-ok">Guardar</button>`,
    al(e){e.querySelector('#f-ok').onclick=()=>{const a=e.querySelector('#f-a').value,m=e.querySelector('#f-m').value;ponerFecha(l.id,a&&(m?a+'-'+m:a));atras()}}}),{sel:l.tipo==='c'?null:pila.at(-1)?.sel,clase:'resumen',velo:pila.at(-1)?.velo});
}
function verViajes(l){
  abrir(()=>({titulo:`Viajes: ${l.n}`,html:`<div class="lista">${viajesDe(l).sort(porFecha).map(filaViaje).join('')}</div><button class="boton pri" id="nuevo-viaje">${ic.mas}Añadir viaje</button>`,
    al(e){e.querySelector('#nuevo-viaje').onclick=()=>editarViaje(null,[l.id])}}),{sel:l.id});
}
/* lugares de una comunidad o provincia: dos páginas que se pasan con el dedo; el mapa cambia de vista con ellas */
function ponerVista(v){
  if(aj.vista===v)return;
  aj={...aj,vista:v,...(v==='mundo'?{}:{pestana:v})};salvar([['ajustes',aj]]);tematizar();pintar();
}
function verDentro(id,toque){
  const l=lugares.get(id),{h,cs}=contiene(l);
  const pg=[cs.length&&'ciudades',h.length>1&&'regiones'].filter(Boolean);if(!pg.length){ponerVista('mundo');return verLugar(id)}
  let v=aj.vista==='mundo'?aj.pestana:aj.vista;if(!pg.includes(v))v=pg[0];ponerVista(v);
  const orden=(a,b)=>a.n.localeCompare(b.n,'es'),im=cs.filter(c=>c.rango<=(l.tipo==='p'&&h.length>1?4:6)||c.cap),porProv=l.tipo==='p'&&h.length>1&&cs.length>300,abiertos=new Set();
  const gr=(porProv?[['Municipios principales',im]]:im.length>=4?[['Municipios principales',im],['Otros municipios',cs.filter(c=>!im.includes(c))]]:[['Municipios',cs]]).filter(g=>g[1].length);
  gr.forEach(g=>g[1].sort(orden));
  const suyos=r=>ciudadesDe.get(r.id)||[],deProv=r=>`<details data-c="${r.id}" ${abiertos.has(r.id)?'open':''}><summary>${esc(r.n)}<span>${suyos(r).filter(c=>!c.comun&&estuve(c.id)).length} de ${suyos(r).filter(c=>!c.comun).length}</span></summary><div class="lista">${abiertos.has(r.id)?suyos(r).slice().sort(orden).map(c=>fila(c,'',ic.ciudades)).join(''):''}</div></details>`;
  const f=()=>{
    const quedan=h.filter(r=>!estuve(r.id));
    return{cruda:true,flota:`<button id="a-mundo">${ic.cambio}${l.tipo==='r'?'Provincias':'Comunidades'}</button>`,
    html:`<div class="cabeza"><span class="bandera">${icono(l)}</span><div><h2>${esc(l.n)}</h2></div><button class="lupa" aria-label="Buscar un municipio">${ic.lupa}</button></div>
      <div class="pestanas" role="tablist" style="--n:${pg.length}">${pg.map(k=>`<button role="tab" data-p="${k}" aria-selected="${k===v}">${k==='regiones'&&deIslas(l)?'Islas':VISTAS[k]}</button>`).join('')}<i></i></div>
      <div class="leyenda"><span>${ic.bandera}He estado</span><span>${ic.corazon}Quiero ir</span></div>
      <div class="paginas" data-sc>${pg.map(k=>`<div class="pagina" data-sc>${k==='regiones'?`<div class="lista">${h.map(r=>fila(r,'',icono(r))).join('')}</div>${quedan.length?'<button class="boton" id="todas">Marcar todas</button>':''}`
        :gr.map(([t,q])=>`<h3>${t}</h3><div class="lista">${q.map(c=>fila(c,l.tipo==='p'&&h.length>1?lugares.get(c.padre).n:'',ic.ciudades)).join('')}</div>`).join('')+(porProv?`<h3>Todos, por provincias</h3>${h.map(deProv).join('')}`:'')}</div>`).join('')}</div>`,
    al(e,nueva){
      const p=e.querySelector('.paginas'),raya=e.querySelector('.pestanas i'),tabs=[...e.querySelectorAll('[data-p]')];let espera;
      p.addEventListener('toggle',ev=>{const x=ev.target,k=x.dataset?.c;if(!k||x.open===abiertos.has(k))return;x.open?abiertos.add(k):abiertos.delete(k);x.outerHTML=deProv(lugares.get(k))},true);
      const mueve=()=>{const x=p.scrollLeft/(p.clientWidth||1);raya.style.transform=`translateX(${x*100}%)`;tabs.forEach((b,i)=>b.setAttribute('aria-selected',Math.round(x)===i))};
      if(nueva)p.scrollLeft=pg.indexOf(v)*p.clientWidth;mueve();
      p.onscroll=()=>{mueve();clearTimeout(espera);espera=setTimeout(()=>{const x=p.scrollLeft/(p.clientWidth||1),k=pg[Math.round(x)];if(p.isConnected&&k&&Math.abs(x-Math.round(x))<.05&&k!==v){v=k;ponerVista(k)}},70)};
      tabs.forEach((b,i)=>b.onclick=()=>p.scrollTo({left:i*p.clientWidth,behavior:'smooth'}));
      e.querySelector('.lupa').onclick=()=>anadir({dentro:id});
      e.querySelector('#a-mundo').onclick=()=>{ponerVista(l.tipo==='r'?'regiones':'mundo');verLugar(id)};
      const t=e.querySelector('#todas');if(t)t.onclick=()=>{
        salvar(quedan.map(r=>ponerMarca(r.id,1)));recalcular();refrescar();
      };
    }};
  };
  abrir(f,{limpia:true,clase:'dentro',sel:id,crece:true});volar(l,toque);
}

/* buscador: comunidades, provincias y municipios */
function buscar(q,{dentro:d}={}){
  const b=simple(q.trim());if(!b)return[];
  const o=[];
  for(const l of lugares.values()){
    l.b??=simple(l.n)+(l.otro?` (${simple(l.otro)}`:'');const i=l.b.indexOf(b);if(i<0||l.tipo==='r'&&sola(pais(l)))continue;
    if(d&&(l.tipo!=='c'||(l.padre!==d&&lugares.get(l.padre).padre!==d)))continue;
    o.push([(i===0?0:/[\s(-]/.test(l.b[i-1])?20:60)+(l.b===b||l.b.startsWith(b+' (')?-15:0)+(l.tipo==='p'?0:l.tipo==='r'?6:8+l.rango),l]);
  }
  return o.sort((a,b)=>a[0]-b[0]||a[1].n.length-b[1].n.length).slice(0,40).map(x=>x[1]);
}
function anadir({dentro:d,elegir}={}){
  let q='',abiertos=new Set();
  const lista=()=>{
    const f=elegir?l=>`<div class="fila"><button class="ir" data-elige="${l.id}"><span class="bandera">${bandera(unidad(l)?.id||l.id)}</span><span><b>${esc(l.n)}</b><small>${esc(lados(l))}</small></span></button><button class="marca" data-elige="${l.id}" aria-label="Añadir ${esc(l.n)}"><span>${ic.mas}</span></button></div>`:l=>fila(l);
    if(q.trim()){const r=buscar(q,{dentro:d});return r.length?`<div class="lista">${r.map(f).join('')}</div>`:'<p class="sub">No aparece ningún lugar con ese nombre. Prueba con otro nombre o con la provincia.</p>'}
    if(d){const h=hijos.get(d)||[],c=[...(ciudadesDe.get(d)||[]),...h.flatMap(r=>ciudadesDe.get(r.id)||[])].sort((a,b)=>a.n.localeCompare(b.n,'es'));return`<div class="lista">${c.map(f).join('')}</div>`}
    return paises.map(({id:k,n})=>{const p=unidades.filter(x=>pais(x).id===k);return`<details data-c="${k}" ${abiertos.has(k)?'open':''}><summary>${n}<span>${p.filter(x=>estuve(x.id)).length} de ${p.length}</span></summary><div class="lista">${abiertos.has(k)?p.map(x=>elegir?f(x):fila(x,'')).join(''):''}</div></details>`}).join('');
  };
  abrir(()=>({titulo:elegir?'Elegir lugar':d?`Municipios de ${lugares.get(d).n}`:'Añadir',html:`${d||elegir?'':`<button class="boton pri" id="viaje-nuevo">${ic.mas}Nuevo viaje</button>`}<div class="buscador"><input id="busca" type="search" placeholder="${d?'Busca un municipio':'Busca una provincia, isla o municipio'}" aria-label="Buscar" autocomplete="off" autocorrect="off" value="${esc(q)}"></div><div id="res">${lista()}</div>`,
    al(e){
      const r=e.querySelector('#res');
      e.querySelector('#busca').oninput=ev=>{q=ev.target.value;r.innerHTML=lista()};
      r.addEventListener('toggle',ev=>{
        const x=ev.target,k=x.dataset?.c;if(!k||x.open===abiertos.has(k))return;
        x.open?abiertos.add(k):abiertos.delete(k);if(x.open)r.innerHTML=lista();
      },true);
      if(elegir)r.addEventListener('click',ev=>{const b=ev.target.closest('[data-elige]');if(b){pila.pop();elegir(b.dataset.elige)}});
      const v=e.querySelector('#viaje-nuevo');if(v)v.onclick=()=>editarViaje(null);
    }}),{alta:true,velo:true,limpia:!d&&!elegir});
}

/* viajes */
function editarViaje(id,lugs=[]){
  const v=id?structuredClone(viajes.get(id)):{n:'',d:'',h:'',l:[...lugs],x:''};if(!v)return;
  let aviso='';
  const f=()=>({titulo:id?'Viaje':'Nuevo viaje',html:`
    <label>Nombre<input id="v-n" maxlength="80" placeholder="${esc(v.l.length?`Viaje a ${lugares.get(v.l[0])?.n||''}`:'Ruta por Asturias')}" value="${esc(v.n)}"></label>
    <div class="dos"><label>Desde<input id="v-d" type="date" value="${esc(v.d)}"></label><label>Hasta<input id="v-h" type="date" value="${esc(v.h)}"></label></div>
    <div class="sec"><h3>Lugares</h3><div class="fichas">${v.l.map(i=>lugares.get(i)).filter(Boolean).map(l=>`<button class="ficha" data-quita="${l.id}" aria-label="Quitar ${esc(l.n)}">${bandera((unidad(l)||l).id)} ${esc(l.n)}${ic.x}</button>`).join('')}<button class="ficha" id="v-mas">${ic.mas}Añadir lugar</button></div></div>
    <label>Notas<textarea id="v-x" maxlength="4000">${esc(v.x)}</textarea></label>
    ${aviso?`<p role="alert" style="color:#b3183a;font-weight:600">${aviso}</p>`:''}
    <button class="boton pri" id="v-ok">Guardar viaje</button>${id?'<button class="boton peligro" id="v-no">Borrar viaje</button>':''}`,
    al(e){
      for(const k of['n','d','h','x'])e.querySelector('#v-'+k).oninput=ev=>{v[k]=ev.target.value};
      e.querySelectorAll('[data-quita]').forEach(b=>b.onclick=()=>{v.l=v.l.filter(i=>i!==b.dataset.quita);dibujarHoja()});
      e.querySelector('#v-mas').onclick=()=>anadir({elegir(i){if(!v.l.includes(i))v.l.push(i);dibujarHoja()}});
      e.querySelector('#v-ok').onclick=async()=>{
        aviso=!v.l.length?'Añade al menos un lugar.':v.d&&v.h&&v.h<v.d?'La fecha de vuelta es anterior a la de ida.':!v.d&&v.h?'Pon también la fecha de ida.':'';
        if(aviso)return dibujarHoja();
        v.n=v.n.trim()||`Viaje a ${lugares.get(v.l[0]).n}`;
        const k=id||crypto.randomUUID();
        if(!await salvar([['viaje/'+k,v]]))return;
        viajes.set(k,v);recalcular();atras();refrescar();
      };
      const no=e.querySelector('#v-no');if(no)no.onclick=async()=>{
        const w=viajes.get(id);if(!await salvar([['viaje/'+id,undefined]]))return;
        viajes.delete(id);recalcular();atras();refrescar();
        avisar('Viaje borrado.',()=>{viajes.set(id,w);salvar([['viaje/'+id,w]]);recalcular();refrescar()});
      };
    }});
  abrir(f,{alta:true,velo:true});
}

/* vista del mapa y temas */
const VISTAS={mundo:'Comunidades',ciudades:'Municipios',regiones:'Provincias'};
function cambiar(c){aj={...aj,...c};salvar([['ajustes',aj]]);tematizar();refrescar()}
function verVista(){
  abrir(()=>({flota:`<span class="seg" role="group" aria-label="Forma del mapa"><button data-plano="1" aria-pressed="${aj.plano}">2D</button><button data-plano="" aria-pressed="${!aj.plano}">3D</button></span>`,
    html:`<div class="cabeza"><div><h2>Vista del mapa</h2></div><button class="ficha-b" id="temas">${ic.tema}Temas</button><button class="ficha-b" id="anios">${ic.play}Año a año</button></div>
    <div class="vistas">${['regiones','ciudades','mundo'].map(k=>[k,VISTAS[k]]).map(([k,n])=>`<button data-v="${k}" aria-pressed="${aj.vista===k}"><i>${ic[k]}</i>${n}</button>`).join('')}</div>`,
    al(e){
      e.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{ponerVista(b.dataset.v);dibujarHoja();setTimeout(()=>{if(pila.at(-1)?.clase==='vista')cerrarHoja()},180)});
      e.querySelectorAll('[data-plano]').forEach(b=>b.onclick=()=>{cambiar({plano:!!b.dataset.plano});mapa?.setProjection({type:aj.plano?'mercator':'globe'})});
      e.querySelector('#temas').onclick=verTemas;e.querySelector('#anios').onclick=()=>{cerrarHoja();abrirAnios()};
    }}),{limpia:true,clase:'vista'});
}
/* temas, tres por fila para que quepa cualquier número, y colores de las marcas */
function verTemas(){
  abrir(()=>({titulo:'Temas',html:`<div class="temas">${Object.entries(TEMAS).map(([k,t])=>`<button data-t="${k}" aria-pressed="${aj.tema===k}"><i style="--f:${t.espacio};background-image:url(iconos/temas/${k}.webp)"></i>${t.n}</button>`).join('')}</div>
    <div class="sec"><h3>Colores de las marcas</h3><div>${[1,2,3].map(k=>`<label class="opcion">${ESTADO[k]}<input type="color" data-c="c${k}" value="${aj['c'+k]}"></label>`).join('')}</div>
    ${TEMAS[aj.tema].tipo&&TEMAS[aj.tema].tipo!=='satelite'?`<p class="sub">En el tema ${TEMAS[aj.tema].n}, los sitios visitados llevan ${TEMAS[aj.tema].tipo==='banderas'?'su bandera':'colores propios'}.</p>`:''}
    <button class="boton" id="fabrica">Volver a los colores originales</button></div>`,
    al(e){
      e.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{cambiar({tema:b.dataset.t});if(TEMAS[aj.tema].tipo==='satelite')guardarFoto()});
      e.querySelectorAll('[data-c]').forEach(i=>i.onchange=()=>cambiar({[i.dataset.c]:i.value}));
      e.querySelector('#fabrica').onclick=()=>cambiar({c1:FABRICA.c1,c2:FABRICA.c2,c3:FABRICA.c3});
    }}));
}
function irComunidad(k){cerrarHoja();irA('mapa');volar(lugares.get(k))}

/* ---------- el mapa, año a año ---------- */
let anio=0,tAnio;
const anioHoy=()=>new Date().getFullYear();
/* lo que ya estaba visitado al acabar ese año; lo que no tiene fecha solo aparece al llegar a hoy */
const enAnio=(id,s)=>s!==3&&(anio>=anioHoy()||primera.has(id)&&+primera.get(id).slice(0,4)<=anio);
const primerAnio=()=>Math.min(anioHoy()-1,...[...primera].filter(([id])=>lugares.has(id)).map(([,f])=>+f.slice(0,4)));
const sinFecha=()=>unidades.filter(p=>estuve(p.id)&&!primera.has(p.id));
function abrirAnios(){irA('mapa');anio=anioHoy();document.body.classList.add('con-anios');dibujarAnios();pintar();mapa.easeTo({...encuadre(PENINSULA),padding:{bottom:130},duration:500})}
function cerrarAnios(){parar();anio=0;document.body.classList.remove('con-anios');$('#anios-p').hidden=true;pintar();mapa.easeTo({padding:{bottom:0},duration:300})}
function parar(){clearTimeout(tAnio);tAnio=0;const b=$('#an-play');if(b){b.innerHTML=ic.play;b.setAttribute('aria-label','Reproducir')}}
function dibujarAnios(){
  const c=$('#anios-p'),y0=primerAnio(),y1=anioHoy(),n=sinFecha().length;if(anio<y0)anio=y0;c.hidden=false;
  const pasos=Math.min(4,y1-y0),marcas=Array.from({length:pasos+1},(_,i)=>Math.round(y0+(y1-y0)*i/pasos));
  c.innerHTML=`<div class="l1"><button class="play" id="an-play" aria-label="Reproducir">${tAnio?ic.pausa:ic.play}</button><b class="an"></b><span class="cu"><b></b>hasta entonces</span><button class="cierra" aria-label="Cerrar">${ic.x}</button></div>
    <input type="range" id="an-r" min="${y0}" max="${y1}" step="1" value="${anio}" aria-label="Año"><div class="ans">${marcas.map(y=>`<span style="left:${(y-y0)/(y1-y0)*100}%">${y}</span>`).join('')}</div>
    ${n?`<button class="falta">${n===1?'1 sitio sin año':`${n} sitios sin año`}<b>Ponerlos</b></button>`:''}`;
  $('#an-play').onclick=()=>tAnio?parar():reproducir();c.querySelector('.cierra').onclick=cerrarAnios;
  $('#an-r').oninput=ev=>{parar();ponerAnio(+ev.target.value)};
  const f=c.querySelector('.falta');if(f)f.onclick=()=>{parar();verSinFecha()};
  cuentaAnio();
}
function cuentaAnio(){
  const c=$('#anios-p'),r=$('#an-r'),n=unidades.filter(p=>p.tipo==='r'&&estuve(p.id)&&enAnio(p.id,1)).length;
  c.querySelector('.an').textContent=anio;c.querySelector('.cu b').textContent=plural(n,'provincia o isla','provincias e islas');
  r.value=anio;r.style.setProperty('--v',(anio-r.min)/(r.max-r.min));
}
function ponerAnio(y){if(y===anio)return;anio=y;cuentaAnio();pintar()}
function reproducir(){
  const y0=primerAnio(),y1=anioHoy(),ms=Math.max(420,Math.min(1100,12000/(y1-y0+1)));
  if(anio>=y1){anio=y0-1}
  const paso=()=>{
    ponerAnio(anio+1);
    /* el mapa va hacia lo que se acaba de estrenar, si no se ve */
    const p=unidades.filter(p=>estuve(p.id)&&(primera.get(p.id)||'').startsWith(anio)).sort((a,b)=>b.t-a.t)[0];
    if(p&&(pais(p).id==='CN')!==enCanarias())mapa.easeTo({...encuadre(pais(p).id==='CN'?CANARIAS:PENINSULA),duration:ms*.9});
    if(anio<y1)tAnio=setTimeout(paso,ms);else parar();
  };
  if(mapa.getZoom()>encuadreInicial()+.4)mapa.easeTo({...encuadre(PENINSULA),duration:500});
  $('#an-play').innerHTML=ic.pausa;$('#an-play').setAttribute('aria-label','Pausa');tAnio=setTimeout(paso,150);
}
/* lista rápida para poner el año a las provincias marcadas sueltas */
function verSinFecha(){
  const l=unidades.filter(p=>estuve(p.id)&&(!primera.has(p.id)||fechas.has(p.id)));l.sort((a,b)=>primera.has(a.id)-primera.has(b.id));
  abrir(()=>({titulo:'¿Cuándo fuiste?',html:`<p class="sub">Pon el año de tu primera visita. Se guarda solo.</p><div class="lista">${l.filter(p=>estuve(p.id)).map(p=>{const f=(primera.get(p.id)||'').slice(0,4);return`<label class="opcion con-anio"><span class="bandera">${bandera(p.id)}</span><b>${esc(p.n)}</b><select data-f="${p.id}" class="${f?'':'vacio-s'}">${opAnios(f,'Año')}</select></label>`}).join('')}</div>`,
    al(e){e.querySelectorAll('[data-f]').forEach(s=>s.onchange=()=>{const id=s.dataset.f,a=fechas.get(id)||'';ponerFecha(id,s.value&&(a.startsWith(s.value)?a:s.value))})}}),{limpia:true,alta:true});
}

function tematizar(){
  const T=TEMAS[aj.tema]||TEMAS.noche,s=document.documentElement.style;
  for(const[k,v]of Object.entries({espacio:T.espacio,barra:T.barra,boton:T.boton,claro1:T.claro,e1:aj.c1,e2:aj.c2,e3:aj.c3}))s.setProperty('--'+k,v);
  document.querySelector('meta[name=theme-color]').content=T.espacio;
  $('#halo').style.background=T.halo?`radial-gradient(circle closest-side,${T.halo}a0 70%,${T.halo}45 78%,${T.halo}12 90%,transparent 100%)`:'';
  $('#sombra').style.background=T.sombra?`radial-gradient(circle closest-side,${T.sombra})`:T.tipo?`radial-gradient(circle closest-side,transparent 55%,${T.espacio}1c 78%,${T.espacio}66 100%)`:'';
  $('#zona').innerHTML=ic[aj.vista]+`<span>${VISTAS[aj.vista]}</span>`;
  if(listo)iconosMapa();
}

/* ---------- pasaporte ---------- */
const TONOS=['#a3172a','#b4431f','#9a6a00','#14854f','#1d6f7a','#0f6fb8','#4a3aa8','#8a2c6b'],TONO=k=>TONOS[paises.findIndex(p=>p.id===k)%TONOS.length];
let pPestana='visto',mundoTopo;
/* mapa del pasaporte: las provincias visitadas en blanco y Canarias en un recuadro. Se dibuja una vez por combinación */
let mini={};
function mapaMini(w,k){
  const v=[...unidades,...sueltas()].filter(p=>estuve(p.id)).map(p=>p.id),clave=[w,k,...v].join();if(mini.clave===clave)return mini.c;
  const W=w*k,[a,b,,d]=PENINSULA,ancho=17.6,e=W/ancho,y1=mercY(d),H=Math.round((y1-mercY(b))*e),c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d'),t=mundoTopo,si=new Set(v),x0=a-(ancho-13.9)/2;
  /* Canarias, algo más pequeñas, abajo a la izquierda */
  const f=e*.74,cx=.006*W,cy=H-.006*W-(mercY(29.6)-mercY(27.45))*f,cw=5.3*f,ch=(mercY(29.6)-mercY(27.45))*f;
  x.fillStyle='#ffffff14';x.beginPath();x.roundRect(cx,cy,cw,ch,8*k);x.fill();
  for(const g of t.objects.r.geometries){
    const i=g.properties.i,id=i.endsWith('-0')?i.slice(0,2):i,can=i.startsWith('CN');if(!g.arcs)continue;
    const X=can?u=>cx+(u+18.35)*f:u=>(u-x0)*e,Y=can?u=>cy+(mercY(29.6)-mercY(u))*f:u=>(y1-mercY(u))*e;
    x.beginPath();
    for(const pol of g.type==='Polygon'?[g.arcs]:g.arcs)for(const an of pol){
      let ax=-99,ay=-99,prim=true;
      for(const i of an){const q=t.pts[i<0?~i:i],n=q.length;for(let j=0;j<n;j++){const u=q[i<0?n-1-j:j],p=X(u[0]),r=Y(u[1]);if(prim){x.moveTo(p,r);prim=false}else if(Math.abs(p-ax)+Math.abs(r-ay)>.7)x.lineTo(p,r);else continue;ax=p;ay=r}}
      x.closePath();
    }
    x.fillStyle=si.has(id)?'#fff':si.has(id.slice(0,2))?'#ffffff80':'#ffffff30';x.fill('evenodd');x.lineWidth=.7*k;x.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--espacio');x.stroke();
    if(id.length<3){const l=lugares.get(id);x.beginPath();x.arc(X(l.x),Y(l.y),2.200*k,0,7);x.fillStyle=si.has(id)?'#fff':'#ffffff66';x.fill()}
  }
  mini={clave,c};return c;
}
const sueltas=()=>paises.filter(p=>hijos.get(p.id).length&&estuve(p.id)&&!hijos.get(p.id).some(h=>estuve(h.id)));
function cifras(){
  const pen=unidades.filter(p=>p.tipo==='r'&&!esIsla(p)),islas=unidades.filter(esIsla),con=INSULARES.filter(([,l])=>l.some(estuve)).map(q=>q[0]),mias=con.length+['IB','CN'].filter(c=>estuve(c)&&!con.includes(c)).length,total=pen.length+INSULARES.length,n=pen.filter(p=>estuve(p.id)).length+mias,com=paises.filter(p=>p.sob),m=com.filter(p=>estuve(p.id)).length,aut=paises.filter(p=>!p.sob&&estuve(p.id)).length;
  const c=[...ef.keys()].filter(id=>estuve(id)&&lugares.get(id).tipo==='c'&&!lugares.get(id).comun).length,h=hoy(),dias=new Set();
  const hechos=[...viajes.values()].filter(v=>!v.d||v.d<=h);
  for(const v of hechos)if(v.d){const fin=new Date((v.h&&v.h<=h?v.h:v.h?h:v.d)+'T12:00');for(let d=new Date(v.d+'T12:00'),i=0;d<=fin&&i<4000;d.setDate(d.getDate()+1),i++)dias.add(d.toDateString())}
  return[[`${n}/${total}`,'provincias'],[num(Math.round(n/total*100))+' %','de España'],[`${m}/${com.length}`,'comunidades'],[`${islas.filter(p=>estuve(p.id)).length}/${islas.length}`,'islas'],[num(c),c===1?'municipio':'municipios'],[aut+'/2','ciudades autónomas'],[num(hechos.length),hechos.length===1?'viaje':'viajes'],[num(dias.size),dias.size===1?'día de viaje':'días de viaje']];
}
const SOLO={todas:'Todas',peninsula:'Península',islas:'Islas, Ceuta y Melilla'},entraEn=l=>aj.solo==='todas'||['IB','CN','CE','ML'].includes(pais(l).id)===(aj.solo==='islas');
function verPasaporte(entra=false){
  const caja=$('#vista-pasaporte'),cy=caja.scrollTop,cx=caja.querySelector('.cifras')?.scrollLeft||0;
  const base=unidades.filter(entraEn),rej=aj.lista==='rejilla',tinta=aj.lista==='sellos'&&pPestana==='visto';
  const deViajes=new Map();for(const v of viajes.values())for(const k of new Set(v.l.map(i=>lugares.get(i)).filter(Boolean).map(l=>unidad(l)?.id).filter(Boolean)))deViajes.set(k,(deViajes.get(k)||0)+1);
  const dentroDe=new Map();for(const id of ef.keys())if(estuve(id)){const l=lugares.get(id);if(l.tipo==='c'&&!l.comun){const k=unidad(l).id,o=dentroDe.get(k)||{c:0};o.c++;dentroDe.set(k,o)}}
  const sub=p=>{const o=dentroDe.get(p.id)||{c:0},v=deViajes.get(p.id);return[o.c&&plural(o.c,'municipio','municipios'),v&&plural(v,'viaje','viajes')].filter(Boolean).join(' · ')};
  const uno=(l,s,fin='')=>rej?`<button class="sello" data-ver="${l.id}"><span class="bandera">${bandera((unidad(l)||l).id)}</span>${esc(l.n)}</button>`:`<button class="ir" data-ver="${l.id}"><span class="bandera">${bandera((unidad(l)||l).id)}</span><span><b>${esc(l.n)}</b>${s?`<small>${esc(s)}</small>`:''}</span>${fin}</button>`;
  const seccion=(k,l,total,h)=>`<section><header><button class="cont" style="background:${TONO(k)}" data-cont="${k}">${lugares.get(k).n}${ic.atras}</button><span>${total}</span></header><div class="${rej?'sellos':'lista'}">${h}</div></section>`;
  let cuerpo,cuantos;
  if(pPestana==='viajes'){
    const vs=[...viajes.entries()].sort(porFecha);cuerpo=`${vs.length?`<div class="lista viajes">${vs.map(filaViaje).join('')}</div>`:'<p class="vacio">Todavía no hay viajes.</p>'}<button class="boton pri" id="p-viaje">${ic.mas}Nuevo viaje</button>`;
  }else if(pPestana==='quiero'){
    const q=[...new Set([...ef.keys(),...marcas.keys()])].filter(i=>lugares.has(i)&&quiere(i)).map(i=>lugares.get(i)).filter(l=>entraEn(l)&&!(l.tipo==='p'&&sola(l))).sort((a,b)=>a.n.localeCompare(b.n,'es'));cuantos=q.length;
    cuerpo=paises.map(p=>p.id).map(k=>{const m=q.filter(l=>pais(l).id===k);return m.length?seccion(k,m,m.length,m.map(l=>uno(l,l.tipo==='p'?'':lados(l),`<i class="cora">${ic.corazon}</i>`)).join('')):''}).join('')||'<p class="vacio">Pulsa el corazón de un lugar para guardarlo aquí.</p>';
  }else{
    /* una comunidad marcada sin decir qué provincia o isla sale ella misma */
    const m=[...base,...sueltas().filter(entraEn)].filter(p=>estuve(p.id));cuantos=m.length;
    if(tinta&&m.length){
      const o=m.slice().sort((a,b)=>(primera.get(a.id)||'9').localeCompare(primera.get(b.id)||'9'));let i=0;
      cuerpo=`<div class="hoja-s">${o.map(p=>`<button data-sello="${p.id}" class="${nuevos.has(p.id)?'estampa':''}" ${nuevos.has(p.id)?`style="--d:${.35+i++*.22}s"`:''} aria-label="${esc(p.n)}">${hacerSello(p)}</button>`).join('')}</div>`;
      if(formas.size&&!caja.hidden)setTimeout(()=>nuevos.clear(),50);
    }else
    cuerpo=paises.map(p=>p.id).map(k=>{const v=m.filter(p=>pais(p).id===k);return v.length?seccion(k,v,`${v.filter(p=>base.includes(p)).length}/${base.filter(p=>pais(p).id===k).length}`,v.map(p=>uno(p,sub(p),ef.get(p.id)===2?`<i class="hogar">${ic.casa}</i>`:'')).join('')):''}).join('')||'<p class="vacio">Toca una provincia en el mapa o usa el botón + para empezar.</p>';
  }
  const modos=pPestana==='visto'?['lista','rejilla','sellos']:['lista','rejilla'],modo=modos.includes(aj.lista)?aj.lista:'lista';
  const pes=[['visto','Visitados',ic.bandera],['quiero','Quiero ir',ic.corazon],['viajes','Viajes',ic.viaje]],i=pes.findIndex(p=>p[0]===pPestana);
  caja.innerHTML=`<div class="arriba-p"><header><h1>Pasaporte</h1><button class="ajustes" id="copia" aria-label="Ajustes y copia de seguridad">${ic.ajustes}</button></header>
    <div class="mini${entra?' entra':''}"></div><div class="cifras">${cifras().map(([a,b])=>`<div><b>${a}</b><span>${b}</span></div>`).join('')}</div></div>
    <div class="panel${entra?' entra':''}"><div class="tira"><div class="tres-p" style="--i:${i}" role="tablist"><i></i>${pes.map(([k,n,c])=>`<button role="tab" data-pp="${k}" aria-selected="${k===pPestana}">${c}${n}</button>`).join('')}</div></div>
    ${pPestana==='viajes'?'':`<div class="barra-p"><button id="p-solo">${ic.orden}${SOLO[aj.solo]} <b>${cuantos}</b></button><div class="modos" role="group" aria-label="Cómo verlos">${modos.map(m=>`<button data-modo="${m}" aria-pressed="${m===modo}" aria-label="${{lista:'Lista',rejilla:'Cuadrícula',sellos:'Sellos'}[m]}">${ic[{lista:'lista',rejilla:'rejilla',sellos:'tampon'}[m]]}</button>`).join('')}</div></div>`}
    ${cuerpo}</div>`;
  if(mundoTopo?.pts){const c=mapaMini(Math.min(560,innerWidth)-24,Math.min(3,devicePixelRatio||1));caja.querySelector('.mini').append(c)}
  caja.querySelector('.cifras').scrollLeft=cx;caja.scrollTop=cy;
  $('#copia').onclick=verAjustes;
  const v=$('#p-viaje');if(v)v.onclick=()=>{pila=[];editarViaje(null)};
  caja.querySelectorAll('[data-pp]').forEach(b=>b.onclick=()=>{
    if(pPestana===b.dataset.pp)return;pPestana=b.dataset.pp;
    const t=caja.querySelector('.panel').offsetTop,y=caja.scrollTop;verPasaporte();caja.scrollTop=Math.min(y,t);
    const s=caja.querySelector('.tres-p');s.style.setProperty('--i',i);s.offsetWidth;s.style.setProperty('--i',pes.findIndex(p=>p[0]===pPestana));
  });
  caja.querySelectorAll('[data-cont]').forEach(b=>b.onclick=()=>irComunidad(b.dataset.cont));
  const so=$('#p-solo');if(so)so.onclick=()=>{const k=Object.keys(SOLO);cambiar({solo:k[(k.indexOf(aj.solo)+1)%3]})};
  caja.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>cambiar({lista:b.dataset.modo}));
  caja.querySelectorAll('[data-sello]').forEach(b=>b.onclick=()=>verSello(lugares.get(b.dataset.sello)));
}
const hacerSello=p=>sello(p,primera.get(p.id),{geo:formas.get(p.id)?.geometry,mercY,esc});
function verSello(p){
  abrir(()=>{
    const f=primera.get(p.id),en=t=>[...ef.keys()].filter(i=>estuve(i)&&lugares.get(i).tipo===t&&lugares.get(i).padre===p.id).map(i=>lugares.get(i)),l=en('c'),mas=l.length-12;
    return{titulo:'',flota:'',html:`<div class="papel">${hacerSello(p)}</div><div class="cabeza"><span class="bandera">${bandera(p.id)}</span><div><h2>${esc(p.n)}</h2><p class="sub">${f?`Primera visita: ${f.length>4?mesAnio(f):f}`:'Sin fecha todavía'}</p></div></div>
      ${l.length?`<div class="fichas">${l.slice(0,12).map(x=>`<button class="ficha" data-ver="${x.id}">${esc(x.n)}</button>`).join('')}${mas>0?`<span class="ficha">y ${mas} más</span>`:''}</div>`:''}
      <div class="par"><button class="claro" id="s-f">${ic.fecha}${f?'Cambiar la fecha':'Poner la fecha'}</button><button class="claro" data-ver="${p.id}">${ic.mundo}Ver en el mapa</button></div>`,
      al(e){e.querySelector('#s-f').onclick=()=>verFecha(p)}};
  },{limpia:true,clase:'resumen',velo:true});
}
function verAjustes(){
  abrir(()=>({titulo:'Ajustes',html:`<button class="boton" id="a-tema">${ic.tema}Temas y colores</button>
    <div class="sec"><h3>Copia de seguridad</h3><p class="sub">Tus viajes se guardan solo en este dispositivo. Descarga una copia de vez en cuando.</p><button class="boton pri" id="a-baja">Descargar copia</button><label class="boton">Restaurar una copia<input class="oculto" type="file" id="a-sube" accept="application/json,.json"></label></div>
    <p class="sub">Límites, ciudades y costas: © colaboradores de OpenStreetMap (ODbL). Términos municipales: © Instituto Geográfico Nacional (CC BY 4.0). Pueblos: GeoNames (CC BY 4.0). Banderas: iso3166-flags, Wikimedia Commons, Símbolos de Canarias (CC BY-SA) y, las de Menorca (Jaume Ollé) e Ibiza (Pascal Gross), Flags of the World. Satélite: NASA Earth Observatory (Blue Marble), por FreeTiler.</p>`,
    al(e){e.querySelector('#a-tema').onclick=verTemas;e.querySelector('#a-baja').onclick=descargar;e.querySelector('#a-sube').onchange=ev=>{const f=ev.target.files[0];if(f)restaurar(f)}}}),{limpia:true,velo:true});
}
async function descargar(){
  const t=JSON.stringify({app:'mundi-espana',version:1,fecha:new Date().toISOString(),marcas:Object.fromEntries(marcas),viajes:Object.fromEntries(viajes),fechas:Object.fromEntries(fechas),ajustes:aj},null,1);
  const f=new File([t],`mundi-espana-${hoy()}.json`,{type:'application/json'});
  /* en el móvil, el menú del sistema permite guardarla en Archivos */
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){
    try{return await navigator.share({files:[f]})}catch(x){if(x.name==='AbortError')return}
  }
  const a=document.createElement('a'),u=URL.createObjectURL(f);a.href=u;a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),6e4);
}
const esFecha=f=>f===''||/^\d{4}-\d\d-\d\d$/.test(f);
async function restaurar(f){
  let c;
  try{
    const d=JSON.parse(await f.text());if(d.app!=='mundi-espana'||!d.marcas||!d.viajes)throw 0;
    /* se suma a lo que ya hay: nada de lo guardado se borra */
    c=[...Object.entries(d.marcas).filter(([id,m])=>(lugares.has(id)||ANTES[id])&&[1,2,3].includes(m?.e)).map(([id,m])=>['marca/'+propio(id),{e:m.e,t:+m.t||Date.now()}]),
      ...Object.entries(d.viajes).filter(([id,v])=>/^[\w-]{1,60}$/.test(id)&&Array.isArray(v?.l)).map(([id,v])=>['viaje/'+id,{n:String(v.n||'Viaje').slice(0,80),d:esFecha(v.d)?v.d:'',h:esFecha(v.h)?v.h:'',l:v.l.filter(x=>lugares.has(x)||ANTES[x]),x:String(v.x||'').slice(0,4000)}]),
      ...Object.entries(d.fechas||{}).filter(([id,f])=>(lugares.has(id)||ANTES[id])&&/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(f)).map(([id,f])=>['fecha/'+id,f])];
  }catch{return avisar('Ese archivo no es una copia de Mundi España.')}
  if(!await salvar(c))return;
  await leerDatos();cerrarHoja();refrescar();avisar(`Copia restaurada: ${plural(marcas.size,'lugar','lugares')} y ${plural(viajes.size,'viaje','viajes')}.`);
}

/* ---------- general ---------- */
let tAviso;
function avisar(t,deshacer){
  const a=$('#aviso');clearTimeout(tAviso);a.innerHTML=`<span>${esc(t)}</span>${deshacer?'<button>Deshacer</button>':''}`;a.hidden=false;
  if(deshacer)a.querySelector('button').onclick=()=>{a.hidden=true;deshacer()};
  tAviso=setTimeout(()=>a.hidden=true,deshacer?7000:4000);
}
function refrescar(){pintar();if(anio)dibujarAnios();if(!$('#vista-pasaporte').hidden)verPasaporte();if(pila.length)dibujarHoja()}
function irA(v){
  const m=v==='mapa';if(!m===!$('#vista-pasaporte').hidden)return;
  cerrarHoja();$('#vista-mapa').hidden=!m;$('#vista-pasaporte').hidden=m;
  $('#tab-mapa').toggleAttribute('aria-current',m);$('#tab-pasaporte').toggleAttribute('aria-current',!m);
  if(m)mapa?.resize();else{verPasaporte(true);$('#vista-pasaporte').scrollTop=0}
}
$('#vista-pasaporte').addEventListener('scroll',ev=>{const c=ev.currentTarget,p=c.querySelector('.panel');if(p)c.classList.toggle('tapado',c.scrollTop>=p.offsetTop-40)},{passive:true});
$('#tab-mapa').onclick=()=>irA('mapa');$('#tab-pasaporte').onclick=()=>irA('pasaporte');
$('#mas').onclick=()=>anadir();$('#zona').onclick=verVista;
function estrellas(){
  const c=$('#estrellas'),k=Math.min(3,devicePixelRatio||1),w=c.width=innerWidth*k,h=c.height=innerHeight*k,x=c.getContext('2d');let s=7;
  const az=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<innerWidth*innerHeight/3200;i++){x.globalAlpha=.25+az()*.6;x.fillStyle='#fff';x.beginPath();x.arc(az()*w,az()*h,(.4+az()*.9)*k,0,7);x.fill()}
}
/* pasa lo guardado con la versión 1 a los lugares de ahora. Devuelve los cambios que hay que guardar */
function ponerAlDia(){
  const c=[];
  /* por si acaso, lo que había antes de pasar las ciudades a municipios se queda guardado tal cual */
  const vieja=i=>/^c[OGM]/.test(i);
  if([...marcas.keys(),...fechas.keys(),...[...viajes.values()].flatMap(v=>v.l)].some(vieja))c.push(['previo/ciudades',{marcas:Object.fromEntries(marcas),viajes:Object.fromEntries(viajes),fechas:Object.fromEntries(fechas)}]);
  for(const[a,n]of Object.entries(ANTES)){
    if(marcas.has(a)){
      const m=marcas.get(a),x=marcas.get(n),peso=[0,2,3,1];   // vivido, estado, quiero ir
      if(!x||peso[m.e]>peso[x.e]){marcas.set(n,m);c.push(['marca/'+n,m])}
      marcas.delete(a);c.push(['marca/'+a]);
    }
    if(fechas.has(a)){
      const f=fechas.get(a),x=fechas.get(n);if(!x||f<x){fechas.set(n,f);c.push(['fecha/'+n,f])}
      fechas.delete(a);c.push(['fecha/'+a]);
    }
  }
  for(const[k,v]of viajes)if(v.l.some(i=>ANTES[i])){const w={...v,l:[...new Set(v.l.map(i=>ANTES[i]||i))]};viajes.set(k,w);c.push(['viaje/'+k,w])}
  return c;
}
async function leerDatos(){
  marcas.clear();viajes.clear();fechas.clear();
  for(const[k,v]of await leerTodo()){
    if(k.startsWith('marca/'))marcas.set(k.slice(6),v);else if(k.startsWith('viaje/'))viajes.set(k.slice(6),v);else if(k.startsWith('fecha/'))fechas.set(k.slice(6),v);else if(k==='ajustes')aj={...FABRICA,...v};
  }
  if(!TEMAS[aj.tema])aj.tema=FABRICA.tema;if(!SOLO[aj.solo])aj.solo=FABRICA.solo;if(!VISTAS[aj.vista])aj.vista=FABRICA.vista;
  const c=ponerAlDia();if(c.length)salvar(c);
  recalcular();
}
const instalada=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
document.documentElement.classList.toggle('app',!!instalada);
/* iOS abre la app instalada una barra de estado más corta que la pantalla y la estira en menos de un segundo (ver #app en estilo.css) */
let tAlto;
function ajustarAlto(){
  const alta=innerHeight>innerWidth,pantalla=alta?Math.max(screen.width,screen.height):Math.min(screen.width,screen.height);
  clearTimeout(tAlto);tAlto=setTimeout(()=>document.documentElement.classList.toggle('corta',!!navigator.standalone&&$('#techo').offsetHeight>0&&pantalla-innerHeight>20),innerHeight<pantalla?1500:0);
}
ajustarAlto();for(const e of['resize','pageshow','orientationchange'])addEventListener(e,ajustarAlto);
estrellas();addEventListener('resize',estrellas);
const conSW='serviceWorker'in navigator&&(location.protocol==='https:'||location.hostname==='localhost'),registro=conSW?navigator.serviceWorker.register('sw.js').catch(()=>null):null;
/* versión nueva: se busca al abrir y cada vez que se vuelve a la app, y se pone sola; si hay algo abierto, espera a que se salga de la app */
if(conSW){
  let mandaba=!!navigator.serviceWorker.controller,nueva=false;
  const poner=()=>{if(nueva&&(hoja.hidden||document.hidden)){nueva=false;location.reload()}};
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(mandaba){nueva=true;poner()}mandaba=true});
  document.addEventListener('visibilitychange',()=>{poner();if(!document.hidden)registro.then(r=>r?.update()).catch(()=>{})});
}
/* Mundi, en la carpeta de arriba, puede tener aún un service worker antiguo que contesta aquí con su propia página. Se nota en que a la página
   le falta la marca de esta app: se espera a que el service worker de España quede activo, que manda más por ser de una carpeta más concreta, y se recarga */
const suya=!!document.querySelector('meta[name=mundi-espana]');
if(!suya){
  $('#cargando b').textContent='';
  const r=await registro,w=r&&(r.installing||r.waiting||r.active);
  if(w&&w.state!=='activated')await new Promise(ok=>{w.addEventListener('statechange',()=>['activated','redundant'].includes(w.state)&&ok());setTimeout(ok,60000)});
  if(sessionStorage.getItem('espana-recarga')!=='2'){sessionStorage.setItem('espana-recarga',sessionStorage.getItem('espana-recarga')?'2':'1');location.reload()}
  else{$('#cargando').classList.add('fallo');$('#cargando p').textContent='Cierra esta página y vuelve a abrirla.'}
}
if(suya){
  const traer=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r.json()};
  try{
    const mapas=[traer('datos/espana.json')];mapas.forEach(p=>p.catch(()=>{}));
    cargarLugares(await traer('datos/lugares.json'));
    await leerDatos().catch(x=>{console.error(x);avisar('Este navegador no deja guardar datos: lo que marques se perderá al cerrar.')});
    tematizar();
    await Promise.all([500,600,700].map(p=>document.fonts.load(`${p} 16px Figtree`,'aÁłš'))).catch(()=>{});
    await crearMapa(await mapas[0]);
    if(!$('#vista-pasaporte').hidden)verPasaporte(true);
    if(TEMAS[aj.tema].tipo==='satelite')setTimeout(guardarFoto,4000);
  }catch(x){console.error(x);$('#cargando').classList.add('fallo');$('#cargando p').textContent='No se ha podido cargar el mapa. Cierra la app y vuelve a abrirla.'}
}
