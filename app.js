import{leerTodo,guardar}from'./almacen.js';
import*as ML from'./lib/maplibre-gl.mjs';
import{TEMAS,ORO,e,porEstado,vivo,montar,ponerBanderas,ponerPuntos,prepararTemas,guardarFoto,rascar,listaRasca}from'./temas.js';
import{sello}from'./sellos.js';
ML.setWorkerUrl(new URL('lib/maplibre-gl-worker.mjs',import.meta.url).href);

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
const CONT={E:'Europa',S:'Asia',A:'África',N:'América del Norte y Central',M:'América del Sur',O:'Oceanía',X:'Antártida'};
const ENCUADRE={E:[14,52,2.9],S:[90,32,2],A:[19,3,2.1],N:[-95,42,1.9],M:[-61,-21,2.1],O:[150,-24,2.3],X:[0,-85,1.9]};
const ESTADO={1:'He estado',2:'He vivido',3:'Quiero ir'};
const lugares=new Map();   // id → {id,n,tipo,padre,...}
const paises=[],hijos=new Map(),ciudadesDe=new Map();
/* todas las banderas van en una imagen de 16 columnas, por orden alfabético de código */
const nBandera=new Map();
const bandera=c=>{const i=nBandera.get(c);return i===undefined?'':`<i class="fl" style="--x:${i%16};--y:${i>>4}"></i>`};
/* regiones con bandera propia: una lámina por país en iconos/regiones/, de 8 columnas y en este orden. Con * las cuadradas.
   Al cambiar esta lista hay que repetir herramientas/banderas-regiones.cjs y subir BANDERAS en sw.js */
const REGB={
  ES:'AN AR AS IB CN S CM CL CT CE VC EX GA RI MD ML MC NC PV',
  FR:'IDF CVL BFC NOR HDF GES PDL BRE NAQ OCC ARA PAC 20R',
  NO:'42 11 18 15 46 03 50 34 STFOLD AKERSHUS BUSKERUD VESTFOLD TELEMARK TROMS FINNMARK',
  US:'AK AL AR AZ CA CO CT DC DE FL GA HI IA ID IL IN KS KY LA MA MD ME MI MN MO MS MT NC ND NE NH NJ NM NV NY OH OK OR PA RI SC SD TN TX UT VA VT WA WI WV WY',
  IT:'21 23 25 32 34 36 42 45 52 55 57 62 65 67 72 75 77 78 82 88',
  MD:'AN BA BD BR BS CA CL CM CR CS CT CU DO DR DU ED FA FL GA GL HI IA LE NI OC OR RE RI SD SI SN SO ST SV TA TE UN',
  MX:'AGU BCN BCS CAM CHP CHH COA COL FEDERAL DUR GUA GRO HID JAL MEX MIC MOR NAY NLE OAX PUE QUE ROO SLP SIN SON TAB TAM TLA VER YUC ZAC',
  AD:'06 02 05 04 03 08 07',
  AL:'01 09 02 03 04 05 06 07 08 10 11 12',
  AT:'1 2 3 4 5 6 7 8 9',
  BA:'BRC SRP',
  BE:'BRUSSELSHOOFDS VLG WALLONNEGEWEST',
  BY:'HO VI HR BR MA MI HM',
  CH:'AG* AR* AI* BL* BS* BE* FR* GE* GL* GR* JU* LU* NE* NW* OW* SH* SZ* SO* SG* TG* TI* UR* VS* VD* ZG* ZH*',
  CZ:'10 20 31 32 41 42 51 52 53 63 64 71 80 72',
  DE:'BW BY BE BB HB HH HE MV NI NW RP SL SN ST SH TH',
  DK:'81 82 85 84 83',
  EE:'74 PARNUMAAKOND 39 LAANEMAAKOND IDAVIRUMAAKOND 37 LAANEVIRUMAAKO TARTUMAAKOND VALGAMAAKOND 84 POLVAMAAKOND JARVAMAAKOND RAPLAMAAKOND VORUMAAKOND JOGEVAMAAKOND',
  FI:'18 19* 04 15 06 08* 11 03 07 16* 10* 14* 05 13 12* 17 02* 09* 01',
  GB:'NIR ENG SCT WLS',
  GR:'MONTEATHOS',
  HR:'14 16 12 10 11 03 07 20 06 05 02 21 01 04 18 08 09 13 15 17 19',
  HU:'PE SZ HB BZ NO HE BE CS JN KE GS VA ZA VE BA SO TO BK FE BU',
  LI:'09 08 03 10 02 06 04 07 01 05 11',
  LT:'UT MR VL PN KU AL KL TE SA TA',
  LV:'007 056 033 106 101 087 JEL REZ JUR VEN RIX LPX 112 050 088 097 099 026 041 062 016 067 002 042 058 077 015 059 094 022 113 011 080 091 073 047 DGV 052 068 089 054 111 102',
  ME:'08 13 17 01 03 16 02 04 05 06 07 09 10 11 12 14 15 19 20 18 21 22 23',
  NL:'GR DR UT FL OV NH GE ZH FR NB LI ZE',
  PL:'SUBCARPATHIANV PODLASKIEVOIVO ODZVOIVODESHIP LOWERSILESIANV OPOLEVOIVODESH SWIETOKRZYSKIE MASOVIANVOIVOD GREATERPOLANDV LESSERPOLANDVO LUBUSZVOIVODES KUYAVIANPOMERA POMERANIANVOIV WESTPOMERANIAN LUBLINVOIVODES WARMIANMASURIA SILESIANVOIVOD',
  PT:'30 20 01 02 03 04 05 06 07 08 09 10 11 12 13 14 15 16 17 18',
  RO:'AB AR AG BC BH BN BT BR BV BZ CL CS CJ CT CV DB DJ GL GR GJ HR HD IL IS IF MM MH B MS NT OT PH SJ SM SB SV TR TM TL VL VS VN',
  RS:'00* 14 15 18 22',
  RU:'ALT MO TUL KGN IN KHM KIR KO KOS KYA ZAB SVE VGG IRK PER PSK ROS RYA AD SAM KK TAM TA TOM NIZ KR ARK AST BEL BRY BU CE CHE CU TYU SE PNZ AMU KB KDA KRS LEN ME MOW MOS MUR NEN NGR NVS OMS ORL SPE SAK SA SAR SMO STA TY TVE UD KLU LIP MAG ULY VLA VLG YAR VOR YAN AL IVA YEV KL KAM KC KEM KHA CHU DA KGD ORE PRI BA',
  SE:'Y* AC* Z* X* W* C* U* T* S* O* N* M* G* K* H* F* AB* E* D* BD* I*',
  SK:'BL TA TC NI ZI BC PV KI',
  SM:'01 06 02 03 04 05 08 07 09',
  UA:'65 07 56 18 32 74 59 63 09 14 23 46 26 21 61 77 51 48 43 05 68 71 53 12 35 30 40'};
const nReg=new Map(Object.entries(REGB).flatMap(([c,s])=>s.split(' ').map((k,i,a)=>[c+'-'+k.replace('*',''),{c,i,f:Math.ceil(a.length/8),q:k.endsWith('*')}])));
const banderaR=id=>{const r=nReg.get(id);return r?`<i class="fl flr${r.q?' cuad':''}" style="background-image:url(iconos/regiones/${r.c}.webp);background-size:800% ${r.f*100}%;background-position:${r.i%8*100/7}% ${r.f>1?(r.i>>3)*100/(r.f-1):0}%"></i>`:''};
const icono=l=>l.tipo==='p'?bandera(l.id):l.tipo==='r'?banderaR(l.id)||ic.regiones:ic.ciudades;
const pais=l=>l.tipo==='p'?l:pais(lugares.get(l.padre));
const lados=l=>l.tipo==='p'?CONT[l.cont]:l.tipo==='r'?pais(l).n:[lugares.get(l.padre).tipo==='r'&&lugares.get(l.padre).n,pais(l).n].filter(Boolean).join(', ');

function cargarLugares(d){
  for(const[id,n,cont,sob,x,y,t,caja]of d.paises){
    const p={id,n,tipo:'p',cont,sob,x,y,t,caja};paises.push(p);lugares.set(id,p);hijos.set(id,[]);
  }
  /* los países sin divisiones tienen una sola región «XX-0», que no se ofrece como lugar aparte */
  for(const[id,n,x,y,t]of d.regiones)if(!id.endsWith('-0')){
    const r={id,n,tipo:'r',padre:id.slice(0,2),x,y,t};lugares.set(id,r);hijos.get(r.padre).push(r);
  }
  for(const[ne,n,ir,x,y,rango,cap]of d.ciudades){
    const r=d.regiones[ir][0],padre=r.endsWith('-0')?r.slice(0,2):r,c={id:'c'+ne,n,tipo:'c',padre,x,y,rango,cap};
    lugares.set(c.id,c);(ciudadesDe.get(padre)||ciudadesDe.set(padre,[]).get(padre)).push(c);
  }
  const orden=(a,b)=>a.n.localeCompare(b.n,'es');
  paises.map(p=>p.id).sort().forEach((id,i)=>nBandera.set(id,i));
  paises.sort(orden);for(const h of hijos.values())h.sort(orden);
  for(const l of lugares.values())l.b=simple(l.n);
}

/* ---------- datos del usuario ---------- */
const marcas=new Map(),viajes=new Map(),fechas=new Map();   // fechas: lugar → primera visita puesta a mano, «2019» o «2019-06»
const FABRICA={vista:'mundo',plano:false,tema:'noche',c1:'#2f5fdc',c2:'#8fd0cf',c3:'#d95673',pestana:'ciudades',lista:'lista',solo:'todos'};
let aj={...FABRICA};
let ef=new Map(),conHijos=new Set(),primera=new Map();   // primera: lugar → fecha de la primera visita · ef: estado que se ve de cada lugar, contando lo marcado dentro y los viajes

function recalcular(){
  ef=new Map();conHijos=new Set();const h=hoy();
  const sube=(l,e)=>{ // haber estado o vivido en un sitio cuenta también para su región y su país
    for(let p=l.padre&&lugares.get(l.padre);p;p=p.padre&&lugares.get(p.padre)){
      if(p.tipo==='p')conHijos.add(p.id);
      if(e===2||e===1&&!estuve(p.id))ef.set(p.id,e);
    }
  };
  /* la fecha más antigua sube de una ciudad a su región y su país; la que se pone a mano manda en su propio lugar */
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
const nuevos=new Set();   // países marcados desde la última vez que se vio la página de sellos: su sello se estampa
async function marcar(id,e){
  const l=lugares.get(id),quita=ef.get(id)===e,p=pais(l).id,habia=estuve(p),ya=estuve(id);
  const fuera=quita?(e===3?[id].filter(x=>marcas.has(x)):dentro(l)):[];
  const cambios=quita?fuera.map(x=>ponerMarca(x,0)):[ponerMarca(id,e)];
  recalcular();
  for(const x of fechas.keys())if(!estuve(x)){fechas.delete(x);cambios.push(['fecha/'+x])}
  if(estuve(p)&&!habia)nuevos.add(p);else if(!estuve(p))nuevos.delete(p);
  if(cambios.length)salvar(cambios);
  const raspa=TEMAS[aj.tema].tipo==='rascar'&&!ya&&estuve(id)&&prepararRascado(l);
  refrescar();raspa?raspar(l):destello(l);
}
function ponerFecha(id,f){f?fechas.set(id,f):fechas.delete(id);recalcular();salvar([['fecha/'+id,f||undefined]]);refrescar()}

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
const MARES=[['Océano\nAtlántico Norte',-40,32],['Océano\nAtlántico Sur',-16,-24],['Océano\nPacífico Norte',-155,28],['Océano\nPacífico Sur',-125,-28],['Océano\nÍndico',78,-24],['Océano\nÁrtico',-10,83],['Océano\nAntártico',70,-62]];

const fuente=p=>[`Figtree ${p}`];

function encuadreInicial(){
  const c=$('#mapa'),d=Math.min(c.clientWidth*1.3,c.clientHeight*.8);
  return Math.log2(d*Math.PI/512);
}
async function crearMapa(mundo,lagos){
  const T=TEMAS[aj.tema];
  /* el zoom del globo depende de la latitud: a 38° la esfera se ve 1/cos(38°) veces mayor */
  prepararTemas(ML,{traza:id=>formas.get(id)?.geometry,origen:origenBandera});
  const z=encuadreInicial()+Math.log2(Math.cos(38*Math.PI/180));
  const pr=topo(mundo,'p','k'),rr=topo(mundo,'r','i');mundoTopo=mundo;
  for(const f of[...pr.features,...rr.features])formas.set(f.properties.id,f);
  /* países, lagos y fronteras van en una sola fuente: en el globo, cada fuente añade una pasada entera de recorte por fotograma */
  const base={type:'FeatureCollection',features:[...pr.features.map(f=>({...f,properties:{...f.properties,k:'p',t:lugares.get(f.properties.id).t}})),
    ...topo(lagos,'l','x').features.map((f,i)=>({...f,properties:{id:'_l'+i,k:'l'}})),
    ...bordes(mundo).features.map(f=>({...f,properties:{id:f.properties.p?'_bp':'_br',k:f.properties.p?'bp':'br'}}))]};
  const peq=paises.filter(p=>p.t<.45);
  const LNG=8,crece=!aj.plano&&!quieto();
  mapa=new ML.Map({container:'mapa',center:[crece?LNG-GIRO:LNG,38],zoom:crece?Math.max(.4,z-1):z,minZoom:.4,maxZoom:10,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,maxPitch:0,fadeDuration:120,renderWorldCopies:true,
    canvasContextAttributes:{antialias:true},
    style:{version:8,projection:{type:aj.plano?'mercator':'globe'},
      sources:{
        p:{type:'geojson',data:base,promoteId:'id',tolerance:.3,maxzoom:9,attribution:''},
        r:{type:'geojson',data:rr,promoteId:'id',tolerance:.3,maxzoom:9},
        sel:{type:'geojson',data:NADA,tolerance:.3,maxzoom:9},
        luz:{type:'geojson',data:NADA,tolerance:.3,maxzoom:9},
        np:{type:'geojson',data:puntos(paises,p=>({t:p.t})),promoteId:'id'},
        nr:{type:'geojson',data:puntos([...hijos.values()].flat(),r=>({t:r.t})),promoteId:'id'},
        pq:{type:'geojson',data:puntos(peq,()=>({})),promoteId:'id'},
        c:{type:'geojson',data:puntos([...lugares.values()].filter(l=>l.tipo==='c'),c=>({r:c.rango,cap:c.cap})),promoteId:'id'},
        cm:{type:'geojson',data:puntos([],()=>({})),promoteId:'id'},
        mares:{type:'geojson',data:puntos(MARES.map(([n,x,y],i)=>({id:i,n,x,y})),(x)=>({id:x.id})),promoteId:'id'}
      },
      layers:[
        {id:'mar',type:'background',paint:{'background-color':T.mar}},
        {id:'p',type:'fill',source:'p',filter:['==',['get','k'],'p'],paint:{'fill-color':T.tierra,'fill-antialias':false}},
        {id:'r',type:'fill',source:'r',layout:{visibility:'none'},paint:{'fill-color':'#000','fill-opacity':0,'fill-antialias':false}},
        {id:'lagos',type:'fill',source:'p',filter:['==',['get','k'],'l'],paint:{'fill-color':T.mar}},
        {id:'br',type:'line',source:'p',filter:['==',['get','k'],'br'],paint:{'line-color':'#28304f','line-width':['interpolate',['linear'],['zoom'],1,.5,3,.8,5,1.100,9,1.600],'line-opacity':.65}},
        {id:'bp',type:'line',source:'p',filter:['==',['get','k'],'bp'],paint:{'line-color':'#28304f','line-width':['interpolate',['linear'],['zoom'],1,.85,4,1.500,9,2.300],'line-opacity':.9}},
        {id:'luz',type:'fill',source:'luz',layout:{visibility:'none'},paint:{'fill-color':'#fff','fill-opacity':0,'fill-antialias':false}},
        {id:'sel',type:'line',source:'sel',layout:{visibility:'none','line-join':'round'},paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],2,1.200,6,2.600],'line-opacity':0}},
        {id:'pq',type:'circle',source:'pq',maxzoom:6.5,paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,1.800,4,4,6,6],'circle-color':T.tierra,'circle-stroke-color':'#28304f','circle-stroke-width':.8}},
        {id:'mares',type:'symbol',source:'mares',maxzoom:4.500,layout:{'text-field':['get','n'],'text-font':fuente('Medium Italic'),'text-size':['interpolate',['linear'],['zoom'],1,13,4,21],'text-letter-spacing':.22,'text-line-height':1.500,'text-max-width':20},paint:{'text-color':'#ffffff','text-opacity':['case',['boolean',['feature-state','b'],false],0,.85]}},
        {id:'nr',type:'symbol',source:'nr',minzoom:4,filter:['step',['zoom'],['>',['get','t'],2.500],5,['>',['get','t'],1],6,['>',['get','t'],.4],7,true],layout:{'text-field':['get','n'],'text-font':fuente('SemiBold'),'text-size':['interpolate',['linear'],['zoom'],4,11.500,7,14],'text-max-width':7,'symbol-sort-key':['-',['get','t']],'text-padding':3},paint:{'text-color':'#2c2940','text-halo-color':'#fffffff0','text-halo-width':1.400}},
        {id:'c',type:'symbol',source:'c',minzoom:1.200,layout:{'icon-image':['case',['==',['get','cap'],2],'capital','punto'],'icon-size':.5,'icon-allow-overlap':false,'text-field':['get','n'],'text-font':fuente('Medium'),'text-size':['interpolate',['linear'],['zoom'],2,12,7,14],'text-variable-anchor':['bottom','top','left','right'],'text-radial-offset':.55,'text-optional':false,'symbol-sort-key':['get','r'],'text-padding':4,'text-max-width':9},paint:{'text-color':'#1c1930','text-halo-color':'#fffffff0','text-halo-width':1.300}},
        {id:'cd',type:'circle',source:'cm',paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,2.200,5,4],'circle-stroke-width':1.600,'circle-stroke-color':'#fff','circle-color':'#000'}},
        {id:'cm',type:'symbol',source:'cm',layout:{'icon-image':['concat','pin',['to-string',['get','e']]],'icon-size':['interpolate',['linear'],['zoom'],1,.32,5,.5],'icon-anchor':'bottom','icon-padding':6,'symbol-sort-key':['get','r'],'text-field':['step',['zoom'],'',4,['get','n']],'text-font':fuente('SemiBold'),'text-size':12.500,'text-anchor':'bottom','text-offset':[0,-3.100],'text-max-width':14},paint:{'text-color':'#1c1930','text-halo-color':'#fff','text-halo-width':3}},
        {id:'np',type:'symbol',source:'np',maxzoom:7,filter:['step',['zoom'],['>',['get','t'],5],1.500,['>',['get','t'],2.500],2.500,['>',['get','t'],1],3.500,['>',['get','t'],.45],5.500,true],layout:{'text-field':['get','n'],'text-font':fuente('Bold'),'text-size':['interpolate',['linear'],['zoom'],1,12.500,3,14.500,6,18],'text-max-width':7,'symbol-sort-key':['-',['get','t']],'text-padding':2},paint:{'text-opacity':['case',['boolean',['feature-state','b'],false],0,1],'text-color':'#12101f','text-halo-color':'#fffffff5','text-halo-width':1.700}}
      ]}});
  mapa.touchZoomRotate.disableRotation();mapa.keyboard.disableRotation();
  mapa.on('error',ev=>console.error(ev.error||ev));
  iconosMapa();
  mapa.on('styleimagemissing',iconosMapa);
  await new Promise(ok=>mapa.once('load',ok));
  listo=true;
  mapa.on('click',tocar);mapa.on('render',colocarHalo);
  pintar();
  await entrar(LNG,z);
}
/* La entrada: espera a que el logo se haya abierto, el nombre esté puesto y el primer dibujo esté completo, y entonces suelta la animación de estilo.css
   mientras el globo gira y crece hasta su sitio (con la cámara: encogido con CSS se verían cortados los lados que no caben en la pantalla). Los nombres salen al pararse: en marcha parpadearían. */
const GIRO=75,quieto=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
async function entrar(lng,zoom){
  const app=$('#app'),c=$('#cargando'),esp=ms=>new Promise(r=>setTimeout(r,ms)),gira=!aj.plano&&!quieto();
  const nombres=gira?['mares','np','nr','c','cd','cm'].map(k=>[k,mapa.getLayoutProperty(k,'visibility')||'visible']):[];
  for(const[k]of nombres)mapa.setLayoutProperty(k,'visibility','none');
  await Promise.all([Promise.race([new Promise(r=>mapa.once('idle',r)),esp(2500)]),...[...c.querySelectorAll('.mapa i:first-child,b s')].flatMap(e=>e.getAnimations()).map(a=>a.finished.catch(()=>{}))]);
  const a=c.querySelector('.mapa').getBoundingClientRect(),b=lienzo.getBoundingClientRect();
  c.style.setProperty('--al-globo',b.top+b.height/2-a.top-a.height*.45+'px');
  app.classList.toggle('liso',aj.plano);app.classList.replace('espera','entra');
  if(gira){
    mapa.once('moveend',()=>{ // también si se toca el mapa a mitad de giro
      const f=mapa._fadeDuration;mapa._fadeDuration=600;for(const[k,v]of nombres)mapa.setLayoutProperty(k,'visibility',v);
      pintar();setTimeout(()=>mapa._fadeDuration=f,1500);
    });
    mapa.easeTo({center:[lng,38],zoom,duration:2500,easing:u=>1-(1-u**1.4)**3.2,essential:true});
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
  for(const k of[1,2,3])pon('pin'+k,60,76,x=>{
    x.beginPath();x.arc(30,29,25,Math.PI*.82,Math.PI*.18);x.quadraticCurveTo(47,54,30,73);x.quadraticCurveTo(13,54,6.5,43);x.closePath();
    x.fillStyle=aj['c'+k];x.fill();x.lineWidth=5;x.strokeStyle='#fff';x.stroke();disco(x,30,29,8.5,'#fff');
  });
}
/* la esfera se ve en perspectiva: su radio en pantalla sale de la tangente desde la cámara */
const halo=$('#halo'),sombra=$('#sombra'),lienzo=$('#mapa');
/* los nombres que caen junto al borde del globo se saldrían de la esfera: se apagan hasta que giran hacia el centro */
const enBorde=new Set();let rotulos;
function nombresAlBorde(m,d,R,r){
  rotulos??=[...paises.filter(p=>p.t>1).map(p=>['np',p.id,p.x,p.y,38]),...MARES.map(([,x,y],i)=>['mares',i,x,y,62])];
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
  const r=nReg.get(id),n=nBandera.get(id),o=(u,c,f,w,h,p=4/3)=>({u,x:c*w,y:f*h,w,h,p});
  return r?[['grandes/r',264,198],['regiones',88,66]].map(([d,w,h])=>o(`iconos/${d}/${r.c}.webp`,r.i%8,r.i>>3,w,h,r.q?1:4/3)):[o(`iconos/grandes/${id}.webp`,0,0,264,198),o('iconos/banderas.webp',n%16,n>>4,88,66)];
}
const colores=T=>T.marcas||[aj.c1,aj.c2,aj.c3];
/* colores de las capas p (países) y r (regiones) según el tema: [color p, opacidad p, color r, opacidad r] */
function relleno(T,v,visto){
  const est=(no,f=c=>c)=>porEstado(no,...colores(T).map(f)),suave=c=>mezcla(T.tierra,c,.22),sel=['boolean',['feature-state','sel'],false];
  const R=v==='regiones',marcada=['case',['>',e,0],1,0],ids=t=>[...visto].filter(([i])=>lugares.get(i).tipo===t);
  if(T.tipo==='rascar'){
    const col=(l,rep)=>l.length?['match',['get','id'],...l.flatMap(([i,s])=>[i,s===3?aj.c3:s===2?ORO:rep.get(i)||ORO]),T.tierra]:T.tierra;
    const tapado=['boolean',['feature-state','k'],false];
    mapa.setPaintProperty('foil','fill-opacity',['case',tapado,1,['any',['==',e,1],['==',e,2]],v==='mundo'?0:.7,['==',e,3],.5,1]);
    return[col(ids('p'),vivo(mundoTopo,'p','k')),1,R?col(ids('r'),vivo(mundoTopo,'r','i')):T.tierra,['case',tapado,0,['==',e,3],.6,['>',e,0],1,0]];
  }
  if(T.tipo==='satelite'){
    /* lo visitado, a la luz; lo demás, en penumbra. De cerca la foto se vería borrosa y pasa a colores lisos */
    const cerca=(a,b)=>['interpolate',['linear'],['zoom'],6,a,7.2,b],luz=porEstado('#0a1226','#ffffff','#5fe0d2',aj.c3),op=porEstado(R?.45:.62,.06,.36,.5);
    return[cerca(luz,R?T.tierra:est(T.tierra)),cerca(R?porEstado(.36,0,0,.2):op,1),cerca(luz,est(T.tierra)),cerca(op,marcada)];
  }
  if(T.tipo==='puntos')ponerPuntos(mapa,ids('p').map(([i])=>i));
  if(T.tipo==='banderas'){
    const c=porEstado(T.tierra,T.tierra,T.tierra,mezcla(T.tierra,aj.c3,.6));
    /* las regiones sin bandera propia van de color */
    const sin=ids('r').filter(([i,s])=>s!==3&&!nReg.has(i)).map(([i])=>i);
    ponerBanderas(mapa,ids(R?'r':'p').filter(([i,s])=>s!==3&&(!R||nReg.has(i))).map(([i])=>i));
    mapa.setPaintProperty('ban','raster-opacity',v==='ciudades'?.4:1);
    return[R?['case',sel,T.tierra,est(T.tierra,suave)]:c,1,est(T.tierra),['case',['==',e,3],.75,['in',['get','id'],['literal',sin]],1,0]];
  }
  return[v==='mundo'?est(T.tierra):['case',sel,T.tierra,est(T.tierra,suave)],1,est(T.tierra),marcada];
}
let pintado=new Map(),letras;
function vestir(T){ // líneas y letras del tema
  letras??=Object.fromEntries(['np','nr','c','cm'].map(k=>[k,['text-color','text-halo-color'].map(q=>mapa.getPaintProperty(k,q))]));
  /* los temas con imágenes o texturas pintan cada punto varias veces: con algo menos de resolución se mueven mucho más sueltos */
  const pr=Math.min(devicePixelRatio||1,T.tipo?2.25:3);if(Math.abs(mapa.getPixelRatio()-pr)>.01)mapa.setPixelRatio(pr);
  const L=T.linea||'#28304f',w=T.lineaAncho||1,P=(k,q,x)=>mapa.setPaintProperty(k,q,x);
  P('bp','line-color',L);P('bp','line-opacity',T.lineaOp||.9);P('bp','line-width',['interpolate',['linear'],['zoom'],1,.85*w,4,1.5*w,9,2.3*w]);
  P('br','line-color',L);P('br','line-opacity',(T.lineaOp||.9)*.72);
  for(const k in letras){P(k,'text-color',T.texto||letras[k][0]);P(k,'text-halo-color',T.borde||letras[k][1])}
  P('mares','text-color',T.mares||'#ffffff');P('lagos','fill-opacity',T.tipo==='satelite'?['interpolate',['linear'],['zoom'],6,0,7.2,1]:1);
}
let vestido;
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
  for(const k of['circle-opacity','circle-stroke-opacity'])mapa.setPaintProperty('pq',k,['interpolate',['linear'],['zoom'],2.6,['case',['>',e,0],1,0],3.2,1]);
  mapa.setPaintProperty('r','fill-color',rc);
  mapa.setLayoutProperty('r','visibility',v==='regiones'?'visible':'none');
  mapa.setPaintProperty('r','fill-opacity',v==='regiones'?ro:0);
  mapa.setLayoutProperty('br','visibility',v==='regiones'?'visible':'none');
  mapa.setLayerZoomRange('br',2.6,24);
  mapa.setLayoutProperty('nr','visibility',v==='regiones'?'visible':'none');
  mapa.setPaintProperty('mar','background-color',T.mar);mapa.setPaintProperty('lagos','fill-color',T.mar);
  const mas=v==='ciudades'?2:0;
  const libre=['!',['in',['get','id'],['literal',v==='ciudades'?[...visto.keys()].filter(i=>i[0]==='c'):[]]]],hasta=n=>['all',['<=',['get','r'],n],libre];
  mapa.setFilter('c',['step',['zoom'],hasta(mas-1),1.8,hasta(mas),3,hasta(1+mas),4,hasta(3+mas),5,hasta(6+mas),6,libre]);
  const puestas=v==='ciudades'?[...visto.keys()].filter(i=>lugares.get(i).tipo==='c'):[];
  
  
  mapa.getSource('cm').setData(puntos(puestas.map(i=>lugares.get(i)),l=>({e:visto.get(l.id),r:l.rango})));
  mapa.setPaintProperty('sel','line-color',colorSel(sel));
  mapa.setPaintProperty('cd','circle-color',['match',['get','e'],1,aj.c1,2,aj.c2,aj.c3]);
}
/* contorno blanco del lugar abierto; sobre un fondo claro, del color de los botones */
const colorSel=id=>['puntos','satelite'].includes(TEMAS[aj.tema].tipo)||pintado.has(id)&&!(TEMAS[aj.tema].tipo==='banderas')?'#fff':TEMAS[aj.tema].boton;
let sel=null;
function seleccionar(id){
  if(!listo||sel===id)return;
  const antes=lugares.get(sel),l=lugares.get(id);sel=id;
  if(antes?.tipo==='p')mapa.setFeatureState({source:'p',id:antes.id},{sel:false});
  if(l?.tipo==='p')mapa.setFeatureState({source:'p',id},{sel:true});
  const f=l?.tipo!=='c'&&formas.get(id);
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
  if(!listo||l.tipo==='c'||!formas.has(l.id))return;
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
  if(v==='ciudades'){const c=cerca(['cm','cd','c'],18);if(c)return verLugar(c,false,ev)}
  const q=cerca(['pq'],12);if(q&&(mapa.getZoom()>2.8||pintado.has(q))&&(v!=='regiones'||!hijos.get(q).length||mapa.getZoom()<5))return verLugar(q,false,ev);
  const f=c=>mapa.queryRenderedFeatures(ev.point,{layers:[c]})[0]?.id??mapa.queryRenderedFeatures(ev.point,{layers:[c]})[0]?.properties.id;
  if(v==='regiones'){const r=f('r');if(r&&lugares.has(r))return verLugar(r,false,ev)}
  const p=f('p');if(p)verLugar(p,false,ev);else cerrarHoja();
}
/* encuadra el lugar en el hueco que queda por encima de la hoja */
/* rectángulo que ocupa un lugar (grados de longitud y latitud de Mercator): su parte principal y todo lo cercano a ella.
   Lo muy lejano se deja fuera (Canarias al ver España) para no alejar el mapa hasta que no se distinga nada */
const mercY=g=>Math.log(Math.tan(Math.PI/4+Math.max(-84,Math.min(84,g))*Math.PI/360))*180/Math.PI,latDe=y=>Math.atan(Math.exp(y*Math.PI/180))*360/Math.PI-90;
const marcos=new Map();
function marco(l){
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
  const m=l.tipo==='c'?null:marco(l);let z=6.5,cabe=99,centro=[l.x,l.y];
  if(m){
    cabe=Math.log2(Math.min(W*.8/Math.max(m[2]-m[0],.01),alto*.84/Math.max(m[3]-m[1],.01))*360/512);
    z=Math.max(.7,Math.min(8.500,cabe));centro=[(m[0]+m[2])/2,latDe((m[1]+m[3])/2)];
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
const fila=(l,sub=lados(l),ico=bandera(pais(l).id))=>`<div class="fila"><button class="ir" data-ver="${l.id}"><span class="bandera">${ico}</span><span><b>${esc(l.n)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></button>${botones(l)}</div>`;
const fechasDe=v=>v.d?(v.h&&v.h!==v.d?`${fecha(v.d)} – ${fecha(v.h)}`:fecha(v.d)):'Sin fecha';
const filaViaje=([id,v])=>`<div class="fila viaje"><button class="ir" data-viaje="${esc(id)}"><span class="bandera">${bandera(v.l.map(i=>lugares.get(i)).filter(Boolean).map(l=>pais(l).id)[0]||'')||'·'}</span><span><b>${esc(v.n)}</b><small>${esc(fechasDe(v))}</small></span></button></div>`;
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
  if(l.tipo==='p'&&aj.vista!=='mundo'&&!apilar)return verDentro(id,toque);
  const f=()=>{
    const s=ef.get(id)||0,vs=viajesDe(l),{h,cs}=contiene(l),todo=[...h,...cs],n=h.filter(r=>estuve(r.id)).length;
    const grande=k=>`<button class="grande-b" data-opciones style="${color(k)}">${k===1?ic.bandera:k===2?ic.casa:ic.corazon}${k===2?'He vivido aquí':ESTADO[k]}<span>${ic.puntos}</span></button>`;
    return{flota:l.tipo==='p'&&todo.length?`<button data-dentro>${ic.cambio}Lugares</button>`:'',
      html:`<div class="cabeza"><span class="bandera">${icono(l)}</span><div><h2>${esc(l.n)}</h2>${l.tipo==='p'?l.sob?'':'<p class="sub">Territorio</p>':`<button class="enlace" data-ver="${l.padre}">${esc(lados(l))}</button>`}</div><button class="casa" aria-pressed="${s===2}" style="${color(2)}" aria-label="He vivido aquí">${ic.casa}</button></div>
      ${s?grande(s):`<div class="par"><button class="blanco" data-pon="1">${ic.bandera}He estado</button><button class="blanco" data-pon="3">${ic.corazon}Quiero ir</button></div>`}
      <div class="par"><button class="claro" id="ver-viajes">${ic.viaje}${vs.length?plural(vs.length,'viaje','viajes'):'Añadir viaje'}</button>${h.length?`<button class="claro" data-dentro>${ic.regiones}${n} de ${plural(h.length,'región','regiones')}</button>`:''}</div>`,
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
/* lugares de un país: dos páginas que se pasan con el dedo; el mapa cambia de vista con ellas */
function ponerVista(v){
  if(aj.vista===v)return;
  aj={...aj,vista:v,...(v==='mundo'?{}:{pestana:v})};salvar([['ajustes',aj]]);tematizar();pintar();
}
function verDentro(id,toque){
  const l=lugares.get(id),{h,cs}=contiene(l);
  const pg=[cs.length&&'ciudades',h.length&&'regiones'].filter(Boolean);if(!pg.length){ponerVista('mundo');return verLugar(id)}
  let v=aj.vista==='mundo'?aj.pestana:aj.vista;if(!pg.includes(v))v=pg[0];ponerVista(v);
  const orden=(a,b)=>a.n.localeCompare(b.n,'es'),im=cs.filter(c=>c.rango<=5||c.cap),gr=(im.length>=4?[['Ciudades principales',im],['Otras ciudades',cs.filter(c=>!im.includes(c))]]:[['Ciudades',cs]]).filter(g=>g[1].length);
  gr.forEach(g=>g[1].sort(orden));
  const f=()=>{
    const quedan=h.filter(r=>!estuve(r.id));
    return{cruda:true,flota:`<button id="a-mundo">${ic.cambio}Mundo</button>`,
    html:`<div class="cabeza"><span class="bandera">${icono(l)}</span><div><h2>${esc(l.n)}</h2></div><button class="lupa" aria-label="Buscar una ciudad">${ic.lupa}</button></div>
      <div class="pestanas" role="tablist" style="--n:${pg.length}">${pg.map(k=>`<button role="tab" data-p="${k}" aria-selected="${k===v}">${VISTAS[k]}</button>`).join('')}<i></i></div>
      <div class="leyenda"><span>${ic.bandera}He estado</span><span>${ic.corazon}Quiero ir</span></div>
      <div class="paginas" data-sc>${pg.map(k=>`<div class="pagina" data-sc>${k==='regiones'?`<div class="lista">${h.map(r=>fila(r,'',icono(r))).join('')}</div>${quedan.length?'<button class="boton" id="todas">Marcar todas</button>':''}`
        :gr.map(([t,q])=>`<h3>${t}</h3><div class="lista">${q.map(c=>fila(c,lugares.get(c.padre).tipo==='r'?lugares.get(c.padre).n:'',ic.ciudades)).join('')}</div>`).join('')}</div>`).join('')}</div>`,
    al(e,nueva){
      const p=e.querySelector('.paginas'),raya=e.querySelector('.pestanas i'),tabs=[...e.querySelectorAll('[data-p]')];let espera;
      const mueve=()=>{const x=p.scrollLeft/(p.clientWidth||1);raya.style.transform=`translateX(${x*100}%)`;tabs.forEach((b,i)=>b.setAttribute('aria-selected',Math.round(x)===i))};
      if(nueva)p.scrollLeft=pg.indexOf(v)*p.clientWidth;mueve();
      p.onscroll=()=>{mueve();clearTimeout(espera);espera=setTimeout(()=>{const x=p.scrollLeft/(p.clientWidth||1),k=pg[Math.round(x)];if(p.isConnected&&k&&Math.abs(x-Math.round(x))<.05&&k!==v){v=k;ponerVista(k)}},70)};
      tabs.forEach((b,i)=>b.onclick=()=>p.scrollTo({left:i*p.clientWidth,behavior:'smooth'}));
      e.querySelector('.lupa').onclick=()=>anadir({dentro:id});
      e.querySelector('#a-mundo').onclick=()=>{ponerVista('mundo');verLugar(id)};
      const t=e.querySelector('#todas');if(t)t.onclick=()=>{
        salvar(quedan.map(r=>ponerMarca(r.id,1)));recalcular();refrescar();
      };
    }};
  };
  abrir(f,{limpia:true,clase:'dentro',sel:id,crece:true});volar(l,toque);
}

/* buscador: países, regiones y ciudades */
function buscar(q,{dentro:d}={}){
  const b=simple(q.trim());if(!b)return[];
  const o=[];
  for(const l of lugares.values()){
    const i=l.b.indexOf(b);if(i<0)continue;
    if(d&&(l.tipo!=='c'||(l.padre!==d&&lugares.get(l.padre).padre!==d)))continue;
    o.push([(i===0?0:/[\s(-]/.test(l.b[i-1])?20:60)+(l.b===b?-15:0)+(l.tipo==='p'?0:l.tipo==='r'?6:8+l.rango),l]);
  }
  return o.sort((a,b)=>a[0]-b[0]||a[1].n.length-b[1].n.length).slice(0,40).map(x=>x[1]);
}
function anadir({dentro:d,elegir}={}){
  let q='',abiertos=new Set();
  const lista=()=>{
    const f=elegir?l=>`<div class="fila"><button class="ir" data-elige="${l.id}"><span class="bandera">${bandera(pais(l).id)}</span><span><b>${esc(l.n)}</b><small>${esc(lados(l))}</small></span></button><button class="marca" data-elige="${l.id}" aria-label="Añadir ${esc(l.n)}"><span>${ic.mas}</span></button></div>`:l=>fila(l);
    if(q.trim()){const r=buscar(q,{dentro:d});return r.length?`<div class="lista">${r.map(f).join('')}</div>`:'<p class="sub">No aparece ningún lugar con ese nombre. Prueba con la región o el país.</p>'}
    if(d){const h=hijos.get(d)||[],c=[...(ciudadesDe.get(d)||[]),...h.flatMap(r=>ciudadesDe.get(r.id)||[])].sort((a,b)=>a.n.localeCompare(b.n,'es'));return`<div class="lista">${c.map(f).join('')}</div>`}
    return Object.entries(CONT).map(([k,n])=>{const p=paises.filter(x=>x.cont===k);return`<details data-c="${k}" ${abiertos.has(k)?'open':''}><summary>${n}<span>${p.filter(x=>estuve(x.id)).length} de ${p.length}</span></summary><div class="lista">${abiertos.has(k)?p.map(x=>elegir?f(x):fila(x,x.sob?'':'Territorio')).join(''):''}</div></details>`}).join('');
  };
  abrir(()=>({titulo:elegir?'Elegir lugar':d?`Ciudades de ${lugares.get(d).n}`:'Añadir',html:`${d||elegir?'':`<button class="boton pri" id="viaje-nuevo">${ic.mas}Nuevo viaje</button>`}<div class="buscador"><input id="busca" type="search" placeholder="${d?'Busca una ciudad':'Busca un país, región o ciudad'}" aria-label="Buscar" autocomplete="off" autocorrect="off" value="${esc(q)}"></div><div id="res">${lista()}</div>`,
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
    <label>Nombre<input id="v-n" maxlength="80" placeholder="${esc(v.l.length?`Viaje a ${lugares.get(v.l[0])?.n||''}`:'Interrail 2026')}" value="${esc(v.n)}"></label>
    <div class="dos"><label>Desde<input id="v-d" type="date" value="${esc(v.d)}"></label><label>Hasta<input id="v-h" type="date" value="${esc(v.h)}"></label></div>
    <div class="sec"><h3>Lugares</h3><div class="fichas">${v.l.map(i=>lugares.get(i)).filter(Boolean).map(l=>`<button class="ficha" data-quita="${l.id}" aria-label="Quitar ${esc(l.n)}">${bandera(pais(l).id)} ${esc(l.n)}${ic.x}</button>`).join('')}<button class="ficha" id="v-mas">${ic.mas}Añadir lugar</button></div></div>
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
const VISTAS={mundo:'Mundo',ciudades:'Ciudades',regiones:'Regiones'};
function cambiar(c){aj={...aj,...c};salvar([['ajustes',aj]]);tematizar();refrescar()}
function verVista(){
  abrir(()=>({flota:`<span class="seg" role="group" aria-label="Forma del mapa"><button data-plano="1" aria-pressed="${aj.plano}">2D</button><button data-plano="" aria-pressed="${!aj.plano}">3D</button></span>`,
    html:`<div class="cabeza"><div><h2>Vista del mapa</h2></div><button class="ficha-b" id="temas">${ic.tema}Temas</button><button class="ficha-b" id="anios">${ic.play}Año a año</button></div>
    <div class="vistas">${Object.entries(VISTAS).map(([k,n])=>`<button data-v="${k}" aria-pressed="${aj.vista===k}"><i>${ic[k]}</i>${n}</button>`).join('')}</div>`,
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
function irContinente(k){const[x,y,z]=ENCUADRE[k];cerrarHoja();irA('mapa');mapa?.easeTo({center:[x,y],zoom:z-.35,duration:1000})}

/* ---------- el mapa, año a año ---------- */
let anio=0,tAnio;
const anioHoy=()=>new Date().getFullYear();
/* lo que ya estaba visitado al acabar ese año; lo que no tiene fecha solo aparece al llegar a hoy */
const enAnio=(id,s)=>s!==3&&(anio>=anioHoy()||primera.has(id)&&+primera.get(id).slice(0,4)<=anio);
const primerAnio=()=>Math.min(anioHoy()-1,...[...primera].filter(([id])=>lugares.get(id)?.tipo==='p').map(([,f])=>+f.slice(0,4)));
const sinFecha=()=>paises.filter(p=>estuve(p.id)&&!primera.has(p.id));
function abrirAnios(){irA('mapa');anio=anioHoy();document.body.classList.add('con-anios');dibujarAnios();pintar();if(mapa.getZoom()<3)mapa.easeTo({padding:{bottom:150},duration:400})}
function cerrarAnios(){parar();anio=0;document.body.classList.remove('con-anios');$('#anios-p').hidden=true;pintar();mapa.easeTo({padding:{bottom:0},duration:300})}
function parar(){clearTimeout(tAnio);tAnio=0;const b=$('#an-play');if(b){b.innerHTML=ic.play;b.setAttribute('aria-label','Reproducir')}}
function dibujarAnios(){
  const c=$('#anios-p'),y0=primerAnio(),y1=anioHoy(),n=sinFecha().length;if(anio<y0)anio=y0;c.hidden=false;
  const pasos=Math.min(4,y1-y0),marcas=Array.from({length:pasos+1},(_,i)=>Math.round(y0+(y1-y0)*i/pasos));
  c.innerHTML=`<div class="l1"><button class="play" id="an-play" aria-label="Reproducir">${tAnio?ic.pausa:ic.play}</button><b class="an"></b><span class="cu"><b></b>hasta entonces</span><button class="cierra" aria-label="Cerrar">${ic.x}</button></div>
    <input type="range" id="an-r" min="${y0}" max="${y1}" step="1" value="${anio}" aria-label="Año"><div class="ans">${marcas.map(y=>`<span style="left:${(y-y0)/(y1-y0)*100}%">${y}</span>`).join('')}</div>
    ${n?`<button class="falta">${n===1?'1 país sin año':`${n} países sin año`}<b>Ponerlos</b></button>`:''}`;
  $('#an-play').onclick=()=>tAnio?parar():reproducir();c.querySelector('.cierra').onclick=cerrarAnios;
  $('#an-r').oninput=ev=>{parar();ponerAnio(+ev.target.value)};
  const f=c.querySelector('.falta');if(f)f.onclick=()=>{parar();verSinFecha()};
  cuentaAnio();
}
function cuentaAnio(){
  const c=$('#anios-p'),r=$('#an-r'),n=paises.filter(p=>p.sob&&estuve(p.id)&&enAnio(p.id,1)).length;
  c.querySelector('.an').textContent=anio;c.querySelector('.cu b').textContent=plural(n,'país','países');
  r.value=anio;r.style.setProperty('--v',(anio-r.min)/(r.max-r.min));
}
function ponerAnio(y){if(y===anio)return;anio=y;cuentaAnio();pintar()}
function reproducir(){
  const y0=primerAnio(),y1=anioHoy(),ms=Math.max(420,Math.min(1100,12000/(y1-y0+1)));
  if(anio>=y1){anio=y0-1}
  const paso=()=>{
    ponerAnio(anio+1);
    /* el globo gira hacia lo que se acaba de estrenar, si no se ve */
    const p=paises.filter(p=>estuve(p.id)&&(primera.get(p.id)||'').startsWith(anio)).sort((a,b)=>b.t-a.t)[0];
    if(p){const q=mapa.getCenter(),g=Math.PI/180,co=Math.sin(q.lat*g)*Math.sin(p.y*g)+Math.cos(q.lat*g)*Math.cos(p.y*g)*Math.cos((p.x-q.lng)*g);if(co<.8)mapa.easeTo({center:[p.x,Math.max(-50,Math.min(55,p.y))],duration:ms*.9})}
    if(anio<y1)tAnio=setTimeout(paso,ms);else parar();
  };
  if(mapa.getZoom()>3)mapa.easeTo({zoom:encuadreInicial(),duration:500});
  $('#an-play').innerHTML=ic.pausa;$('#an-play').setAttribute('aria-label','Pausa');tAnio=setTimeout(paso,150);
}
/* lista rápida para poner el año a los países marcados sueltos */
function verSinFecha(){
  const l=paises.filter(p=>estuve(p.id)&&(!primera.has(p.id)||fechas.has(p.id)));l.sort((a,b)=>primera.has(a.id)-primera.has(b.id));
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
const TONO={E:'#0f6fb8',A:'#14854f',N:'#4a24a8',S:'#2b6b7a',M:'#b4431f',O:'#9a2c6b',X:'#5b6072'};
let pPestana='visto',mundoTopo;
/* mapa del pasaporte: Mercator, los visitados en blanco. Se dibuja una vez por combinación de países */
let mini={};
function mapaMini(w,k){
  const v=paises.filter(p=>estuve(p.id)).map(p=>p.id),clave=[w,k,...v].join();if(mini.clave===clave)return mini.c;
  const y=g=>Math.log(Math.tan(Math.PI/4+g*Math.PI/360)),y0=y(83),y1=y(-56),W=w*k,H=Math.round(W*(y0-y1)/(2*Math.PI)),c=document.createElement('canvas');c.width=W;c.height=H;
  const x=c.getContext('2d'),t=mundoTopo,si=new Set(v);
  for(const g of t.objects.p.geometries){
    const id=g.properties?.k;if(!g.arcs||id==='AQ')continue;
    x.beginPath();
    for(const pol of g.type==='Polygon'?[g.arcs]:g.arcs)for(const an of pol){
      let ax=-99,ay=-99,prim=true;
      for(const i of an){const q=t.pts[i<0?~i:i],n=q.length;for(let j=0;j<n;j++){const u=q[i<0?n-1-j:j],X=(u[0]+180)/360*W,Y=(y0-y(Math.min(83.500,u[1])))/(y0-y1)*H;if(prim){x.moveTo(X,Y);prim=false}else if(Math.abs(X-ax)+Math.abs(Y-ay)>.7)x.lineTo(X,Y);else continue;ax=X;ay=Y}}
      x.closePath();
    }
    x.fillStyle=si.has(id)?'#fff':'#ffffff2e';x.fill('evenodd');
  }
  /* los países diminutos no se verían: un punto */
  for(const p of paises)if(si.has(p.id)&&p.t<.45){x.beginPath();x.arc((p.x+180)/360*W,(y0-y(p.y))/(y0-y1)*H,1.600*k,0,7);x.fillStyle='#fff';x.fill()}
  mini={clave,c};return c;
}
function cifras(){
  const sob=paises.filter(p=>p.sob),mios=paises.filter(p=>estuve(p.id)),n=mios.filter(p=>p.sob).length;
  const cuenta=t=>[...ef.keys()].filter(id=>estuve(id)&&lugares.get(id).tipo===t).length;
  const conts=Object.keys(CONT).filter(k=>k!=='X'&&mios.some(p=>p.cont===k)).length,h=hoy(),dias=new Set();
  const hechos=[...viajes.values()].filter(v=>!v.d||v.d<=h);
  for(const v of hechos)if(v.d){const fin=new Date((v.h&&v.h<=h?v.h:v.h?h:v.d)+'T12:00');for(let d=new Date(v.d+'T12:00'),i=0;d<=fin&&i<4000;d.setDate(d.getDate()+1),i++)dias.add(d.toDateString())}
  const r=cuenta('r'),c=cuenta('c'),terr=mios.length-n;
  return[[`${n}/${sob.length}`,'países'],[(n/sob.length*100).toLocaleString('es',{maximumFractionDigits:n/sob.length<.1?1:0})+' %','del mundo'],[conts+'/6','continentes'],[num(c),c===1?'ciudad':'ciudades'],[num(r),r===1?'región':'regiones'],[num(terr),terr===1?'territorio':'territorios'],[num(hechos.length),hechos.length===1?'viaje':'viajes'],[num(dias.size),dias.size===1?'día de viaje':'días de viaje']];
}
const SOLO={todos:'Países y territorios',paises:'Solo países',territorios:'Solo territorios'};
function verPasaporte(entra=false){
  const caja=$('#vista-pasaporte'),cy=caja.scrollTop,cx=caja.querySelector('.cifras')?.scrollLeft||0;
  const base=paises.filter(p=>aj.solo==='todos'||!!p.sob===(aj.solo==='paises')),rej=aj.lista==='rejilla',tinta=aj.lista==='sellos'&&pPestana==='visto';
  const deViajes=new Map();for(const v of viajes.values())for(const k of new Set(v.l.map(i=>lugares.get(i)).filter(Boolean).map(l=>pais(l).id)))deViajes.set(k,(deViajes.get(k)||0)+1);
  const dentroDe=new Map();for(const id of ef.keys())if(estuve(id)){const l=lugares.get(id);if(l.tipo!=='p'){const k=pais(l).id,o=dentroDe.get(k)||{r:0,c:0};o[l.tipo]++;dentroDe.set(k,o)}}
  const sub=p=>{const o=dentroDe.get(p.id)||{r:0,c:0},v=deViajes.get(p.id);return[o.c&&plural(o.c,'ciudad','ciudades'),o.r&&plural(o.r,'región','regiones'),v&&plural(v,'viaje','viajes')].filter(Boolean).join(' · ')};
  const uno=(l,s,fin='')=>rej?`<button class="sello" data-ver="${l.id}"><span class="bandera">${bandera(pais(l).id)}</span>${esc(l.n)}</button>`:`<button class="ir" data-ver="${l.id}"><span class="bandera">${bandera(pais(l).id)}</span><span><b>${esc(l.n)}</b>${s?`<small>${esc(s)}</small>`:''}</span>${fin}</button>`;
  const seccion=(k,l,total,h)=>`<section><header><button class="cont" style="background:${TONO[k]}" data-cont="${k}">${CONT[k]}${ic.atras}</button><span>${total}</span></header><div class="${rej?'sellos':'lista'}">${h}</div></section>`;
  let cuerpo,cuantos;
  if(pPestana==='viajes'){
    const vs=[...viajes.entries()].sort(porFecha);cuerpo=`${vs.length?`<div class="lista viajes">${vs.map(filaViaje).join('')}</div>`:'<p class="vacio">Todavía no hay viajes.</p>'}<button class="boton pri" id="p-viaje">${ic.mas}Nuevo viaje</button>`;
  }else if(pPestana==='quiero'){
    const q=[...new Set([...ef.keys(),...marcas.keys()])].filter(i=>lugares.has(i)&&quiere(i)).map(i=>lugares.get(i)).filter(l=>aj.solo==='todos'||!!pais(l).sob===(aj.solo==='paises')).sort((a,b)=>a.n.localeCompare(b.n,'es'));cuantos=q.length;
    cuerpo=Object.keys(CONT).map(k=>{const m=q.filter(l=>pais(l).cont===k);return m.length?seccion(k,m,m.length,m.map(l=>uno(l,l.tipo==='p'?'':lados(l),`<i class="cora">${ic.corazon}</i>`)).join('')):''}).join('')||'<p class="vacio">Pulsa el corazón de un lugar para guardarlo aquí.</p>';
  }else{
    const m=base.filter(p=>estuve(p.id));cuantos=m.length;
    if(tinta&&m.length){
      const o=m.slice().sort((a,b)=>(primera.get(a.id)||'9').localeCompare(primera.get(b.id)||'9'));let i=0;
      cuerpo=`<div class="hoja-s">${o.map(p=>`<button data-sello="${p.id}" class="${nuevos.has(p.id)?'estampa':''}" ${nuevos.has(p.id)?`style="--d:${.35+i++*.22}s"`:''} aria-label="${esc(p.n)}">${hacerSello(p)}</button>`).join('')}</div>`;
      if(formas.size&&!caja.hidden)setTimeout(()=>nuevos.clear(),50);
    }else
    cuerpo=Object.keys(CONT).map(k=>{const v=m.filter(p=>p.cont===k);return v.length?seccion(k,v,`${v.length}/${base.filter(p=>p.cont===k).length}`,v.map(p=>uno(p,sub(p),ef.get(p.id)===2?`<i class="hogar">${ic.casa}</i>`:'')).join('')):''}).join('')||'<p class="vacio">Toca un país en el mapa o usa el botón + para empezar.</p>';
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
  caja.querySelectorAll('[data-cont]').forEach(b=>b.onclick=()=>irContinente(b.dataset.cont));
  const so=$('#p-solo');if(so)so.onclick=()=>{const k=Object.keys(SOLO);cambiar({solo:k[(k.indexOf(aj.solo)+1)%3]})};
  caja.querySelectorAll('[data-modo]').forEach(b=>b.onclick=()=>cambiar({lista:b.dataset.modo}));
  caja.querySelectorAll('[data-sello]').forEach(b=>b.onclick=()=>verSello(lugares.get(b.dataset.sello)));
}
const hacerSello=p=>sello(p,primera.get(p.id),{geo:formas.get(p.id)?.geometry,mercY,esc});
function verSello(p){
  abrir(()=>{
    const f=primera.get(p.id),en=t=>[...ef.keys()].filter(i=>estuve(i)&&lugares.get(i).tipo===t&&pais(lugares.get(i)).id===p.id).map(i=>lugares.get(i)),l=[...en('c'),...en('r')],mas=l.length-12;
    return{titulo:'',flota:'',html:`<div class="papel">${hacerSello(p)}</div><div class="cabeza"><span class="bandera">${bandera(p.id)}</span><div><h2>${esc(p.n)}</h2><p class="sub">${f?`Primera visita: ${f.length>4?mesAnio(f):f}`:'Sin fecha todavía'}</p></div></div>
      ${l.length?`<div class="fichas">${l.slice(0,12).map(x=>`<button class="ficha" data-ver="${x.id}">${esc(x.n)}</button>`).join('')}${mas>0?`<span class="ficha">y ${mas} más</span>`:''}</div>`:''}
      <div class="par"><button class="claro" id="s-f">${ic.fecha}${f?'Cambiar la fecha':'Poner la fecha'}</button><button class="claro" data-ver="${p.id}">${ic.mundo}Ver en el mapa</button></div>`,
      al(e){e.querySelector('#s-f').onclick=()=>verFecha(p)}};
  },{limpia:true,clase:'resumen',velo:true});
}
function verAjustes(){
  abrir(()=>({titulo:'Ajustes',html:`<button class="boton" id="a-tema">${ic.tema}Temas y colores</button>
    <div class="sec"><h3>Copia de seguridad</h3><p class="sub">Tus viajes se guardan solo en este dispositivo. Descarga una copia de vez en cuando.</p><button class="boton pri" id="a-baja">Descargar copia</button><label class="boton">Restaurar una copia<input class="oculto" type="file" id="a-sube" accept="application/json,.json"></label></div>
    <p class="sub">Mapas: geoBoundaries (CC BY 4.0), Natural Earth, © colaboradores de OpenStreetMap (ODbL, costas de las islas) y Unicode CLDR. Banderas: flag-icons, iso3166-flags y KGeography. Satélite: NASA Earth Observatory (Blue Marble), por FreeTiler.</p>`,
    al(e){e.querySelector('#a-tema').onclick=verTemas;e.querySelector('#a-baja').onclick=descargar;e.querySelector('#a-sube').onchange=ev=>{const f=ev.target.files[0];if(f)restaurar(f)}}}),{limpia:true,velo:true});
}
async function descargar(){
  const t=JSON.stringify({app:'mundi',version:1,fecha:new Date().toISOString(),marcas:Object.fromEntries(marcas),viajes:Object.fromEntries(viajes),fechas:Object.fromEntries(fechas),ajustes:aj},null,1);
  const f=new File([t],`mundi-${hoy()}.json`,{type:'application/json'});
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
    const d=JSON.parse(await f.text());if(d.app!=='mundi'||!d.marcas||!d.viajes)throw 0;
    /* se suma a lo que ya hay: nada de lo guardado se borra */
    c=[...Object.entries(d.marcas).filter(([id,m])=>lugares.has(id)&&[1,2,3].includes(m?.e)).map(([id,m])=>['marca/'+id,{e:m.e,t:+m.t||Date.now(),...(m.q?{q:1}:{})}]),
      ...Object.entries(d.viajes).filter(([id,v])=>/^[\w-]{1,60}$/.test(id)&&Array.isArray(v?.l)).map(([id,v])=>['viaje/'+id,{n:String(v.n||'Viaje').slice(0,80),d:esFecha(v.d)?v.d:'',h:esFecha(v.h)?v.h:'',l:v.l.filter(x=>lugares.has(x)),x:String(v.x||'').slice(0,4000)}]),
      ...Object.entries(d.fechas||{}).filter(([id,f])=>lugares.has(id)&&/^\d{4}(-(0[1-9]|1[0-2]))?$/.test(f)).map(([id,f])=>['fecha/'+id,f])];
  }catch{return avisar('Ese archivo no es una copia de Mundi.')}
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
async function leerDatos(){
  marcas.clear();viajes.clear();fechas.clear();
  for(const[k,v]of await leerTodo()){
    if(k.startsWith('marca/'))marcas.set(k.slice(6),v);else if(k.startsWith('viaje/'))viajes.set(k.slice(6),v);else if(k.startsWith('fecha/'))fechas.set(k.slice(6),v);else if(k==='ajustes')aj={...FABRICA,...v};
  }
  if(!TEMAS[aj.tema])aj.tema='noche';if(!SOLO[aj.solo])aj.solo='todos';if(!VISTAS[aj.vista])aj.vista='mundo';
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
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
{
  const traer=async u=>{const r=await fetch(u);if(!r.ok)throw Error(u+' '+r.status);return r.json()};
  try{
    const mapas=[traer('datos/mundo.json'),traer('datos/lagos.json')];mapas.forEach(p=>p.catch(()=>{}));
    cargarLugares(await traer('datos/lugares.json'));
    await leerDatos().catch(x=>{console.error(x);avisar('Este navegador no deja guardar datos: lo que marques se perderá al cerrar.')});
    tematizar();
    await Promise.all([500,600,700].map(p=>document.fonts.load(`${p} 16px Figtree`,'aÁłš'))).catch(()=>{});
    await crearMapa(await mapas[0],await mapas[1]);
    if(!$('#vista-pasaporte').hidden)verPasaporte(true);
    if(TEMAS[aj.tema].tipo==='satelite')setTimeout(guardarFoto,4000);
  }catch(x){console.error(x);$('#cargando').classList.add('fallo');$('#cargando p').textContent='No se ha podido cargar el mapa. Cierra la app y vuelve a abrirla.'}
}
