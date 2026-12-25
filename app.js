import{leerTodo,guardar}from'./almacen.js';
import*as ML from'./lib/maplibre-gl.mjs';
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
const bandera=c=>/^[A-Z]{2}$/.test(c)?String.fromCodePoint(...[...c].map(l=>127397+l.charCodeAt(0))):'';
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
  paises.sort(orden);for(const h of hijos.values())h.sort(orden);
  for(const l of lugares.values())l.b=simple(l.n);
}

/* ---------- datos del usuario ---------- */
const marcas=new Map(),viajes=new Map();
const FABRICA={vista:'mundo',plano:false,tema:'noche',c1:'#2f5fdc',c2:'#8fd0cf',c3:'#d95673',ciudades:true,nombres:true,ocultos:[]};
let aj={...FABRICA};
let ef=new Map(),conHijos=new Set();   // estado que se ve de cada lugar, contando lo marcado dentro y los viajes

function recalcular(){
  ef=new Map();conHijos=new Set();const h=hoy();
  const sube=(l,e)=>{ // haber estado en una ciudad cuenta para su región y su país
    for(let p=l.padre&&lugares.get(l.padre);p;p=p.padre&&lugares.get(p.padre)){
      if(p.tipo==='p')conHijos.add(p.id);
      if(e!==3&&![1,2].includes(ef.get(p.id)))ef.set(p.id,1);
    }
  };
  for(const[id,m]of marcas)if(lugares.has(id))ef.set(id,m.e);
  for(const[id,m]of marcas)if(lugares.has(id))sube(lugares.get(id),m.e);
  for(const v of viajes.values())for(const id of v.l){
    const l=lugares.get(id);if(!l)continue;
    if(v.d&&v.d>h){if(!ef.has(id))ef.set(id,3)}
    else{if(![1,2].includes(ef.get(id)))ef.set(id,1);sube(l,1)}
  }
}
const estuve=id=>ef.get(id)===1||ef.get(id)===2;

async function salvar(cambios){
  try{await guardar(cambios);return true}
  catch(e){console.error(e);avisar('No se ha podido guardar en este dispositivo.');return false}
}
function ponerMarca(id,e){
  if(e)marcas.set(id,{e,t:marcas.get(id)?.t||Date.now()});else marcas.delete(id);
  return['marca/'+id,marcas.get(id)];
}
const dentro=l=>[...marcas.keys()].filter(id=>{for(let p=lugares.get(id);p;p=p.padre&&lugares.get(p.padre))if(p.id===l.id)return true;return false});
const viajesDe=l=>[...viajes.entries()].filter(([,v])=>v.l.some(id=>{for(let p=lugares.get(id);p;p=p.padre&&lugares.get(p.padre))if(p.id===l.id)return true;return false}));

async function marcar(id,e){
  const l=lugares.get(id),antes=[];let cambios;
  if(ef.get(id)===e){ // quitar la marca quita también lo marcado dentro, y se puede deshacer
    const ids=e===3?[id].filter(x=>marcas.has(x)):dentro(l);
    for(const x of ids)antes.push([x,marcas.get(x)]);
    cambios=ids.map(x=>ponerMarca(x,0));
    recalcular();
    if(ef.has(id)){
      const v=viajesDe(l)[0];
      avisar(v?`Sigue marcado por el viaje «${v[1].n}».`:'Sigue marcado por otro lugar.');
    }else avisar(ids.length>1?`Quitado ${l.n} y ${plural(ids.length-1,'lugar','lugares')} de dentro.`:`Quitado ${l.n}.`,()=>{
      const c=antes.map(([x,m])=>{marcas.set(x,m);return['marca/'+x,m]});recalcular();salvar(c);refrescar();
    });
  }else{cambios=[ponerMarca(id,e)];recalcular()}
  if(cambios.length)salvar(cambios);
  refrescar();
}

/* ---------- mapa ---------- */
const TEMAS={
  noche:{n:'Noche',espacio:'#1b0548',barra:'#12022f',boton:'#5b2bf5',mar:'#93dbfd',tierra:'#faf8f1',claro:'#8fabff'},
  marino:{n:'Marino',espacio:'#08204a',barra:'#041430',boton:'#1f5fd8',mar:'#8cc9ee',tierra:'#f8f6ef',claro:'#8fb8ff'},
  burdeos:{n:'Burdeos',espacio:'#360713',barra:'#23030b',boton:'#a3142f',mar:'#a8dcef',tierra:'#fbf6ee',claro:'#ff9aaa'},
  carbon:{n:'Carbón',espacio:'#17181c',barra:'#0c0d10',boton:'#3a3d48',mar:'#6f8196',tierra:'#e4e5e9',claro:'#c3cbe0'}
};
let mapa,listo=false;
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

const e=['coalesce',['feature-state','e'],0];
const porEstado=(no,f=c=>c)=>['case',['==',e,1],f(aj.c1),['==',e,2],f(aj.c2),['==',e,3],f(aj.c3),no];
const fuente=p=>[`Figtree ${p}`];

function encuadreInicial(){
  const c=$('#mapa'),d=Math.min(c.clientWidth*1.3,c.clientHeight*.8);
  return Math.log2(d*Math.PI/512);
}
async function crearMapa(mundo,lagos){
  const T=TEMAS[aj.tema];
  /* el zoom del globo depende de la latitud: a 38° la esfera se ve 1/cos(38°) veces mayor */
  const z=encuadreInicial()+Math.log2(Math.cos(38*Math.PI/180));
  const pr=topo(mundo,'p','k'),rr=topo(mundo,'r','i');
  const lineas=bordes(mundo);
  const peq=paises.filter(p=>p.t<.45);
  mapa=new ML.Map({container:'mapa',center:[8,38],zoom:z,minZoom:.4,maxZoom:10,attributionControl:false,dragRotate:false,pitchWithRotate:false,touchPitch:false,maxPitch:0,fadeDuration:120,renderWorldCopies:true,
    canvasContextAttributes:{antialias:true},
    style:{version:8,projection:{type:aj.plano?'mercator':'globe'},
      sources:{
        p:{type:'geojson',data:pr,promoteId:'id',tolerance:.3,maxzoom:9,attribution:''},
        r:{type:'geojson',data:rr,promoteId:'id',tolerance:.3,maxzoom:9},
        b:{type:'geojson',data:lineas,tolerance:.3,maxzoom:9},
        lagos:{type:'geojson',data:topo(lagos,'l','x'),maxzoom:8},
        np:{type:'geojson',data:puntos(paises,p=>({t:p.t})),promoteId:'id'},
        nr:{type:'geojson',data:puntos([...hijos.values()].flat(),r=>({t:r.t})),promoteId:'id'},
        pq:{type:'geojson',data:puntos(peq,()=>({})),promoteId:'id'},
        c:{type:'geojson',data:puntos([...lugares.values()].filter(l=>l.tipo==='c'),c=>({r:c.rango,cap:c.cap})),promoteId:'id'},
        cm:{type:'geojson',data:puntos([],()=>({})),promoteId:'id'},
        mares:{type:'geojson',data:puntos(MARES.map(([n,x,y],i)=>({id:i,n,x,y})),()=>({}))}
      },
      layers:[
        {id:'mar',type:'background',paint:{'background-color':T.mar}},
        {id:'p',type:'fill',source:'p',paint:{'fill-color':T.tierra,'fill-antialias':false}},
        {id:'r',type:'fill',source:'r',paint:{'fill-color':'#000','fill-opacity':0,'fill-antialias':false}},
        {id:'lagos',type:'fill',source:'lagos',paint:{'fill-color':T.mar}},
        {id:'br',type:'line',source:'b',filter:['==',['get','p'],0],paint:{'line-color':'#28304f','line-width':['interpolate',['linear'],['zoom'],2,.3,5,.7,9,1.300],'line-opacity':.5}},
        {id:'bp',type:'line',source:'b',filter:['==',['get','p'],1],paint:{'line-color':'#28304f','line-width':['interpolate',['linear'],['zoom'],1,.45,4,1,9,2],'line-opacity':.75}},
        {id:'pq',type:'circle',source:'pq',maxzoom:6.5,paint:{'circle-radius':['interpolate',['linear'],['zoom'],1,1.800,4,4,6,6],'circle-color':T.tierra,'circle-stroke-color':'#28304f','circle-stroke-width':.8}},
        {id:'mares',type:'symbol',source:'mares',maxzoom:4.500,layout:{'text-field':['get','n'],'text-font':fuente('Medium Italic'),'text-size':['interpolate',['linear'],['zoom'],1,13,4,21],'text-letter-spacing':.22,'text-line-height':1.500,'text-max-width':20},paint:{'text-color':'#ffffff','text-opacity':.85}},
        {id:'nr',type:'symbol',source:'nr',minzoom:4,filter:['step',['zoom'],['>',['get','t'],2.500],5,['>',['get','t'],1],6,['>',['get','t'],.4],7,true],layout:{'text-field':['get','n'],'text-font':fuente('SemiBold'),'text-size':['interpolate',['linear'],['zoom'],4,11.500,7,14],'text-max-width':7,'symbol-sort-key':['-',['get','t']],'text-padding':3},paint:{'text-color':'#2c2940','text-halo-color':'#fffffff0','text-halo-width':1.400}},
        {id:'c',type:'symbol',source:'c',minzoom:1.200,layout:{'icon-image':['case',['==',['get','cap'],2],'capital','punto'],'icon-size':.5,'icon-allow-overlap':false,'text-field':['get','n'],'text-font':fuente('Medium'),'text-size':['interpolate',['linear'],['zoom'],2,12,7,14],'text-variable-anchor':['bottom','top','left','right'],'text-radial-offset':.55,'text-optional':false,'symbol-sort-key':['get','r'],'text-padding':4,'text-max-width':9},paint:{'text-color':'#1c1930','text-halo-color':'#fffffff0','text-halo-width':1.300}},
        {id:'cm',type:'symbol',source:'cm',layout:{'icon-image':['concat','pin',['to-string',['get','e']]],'icon-size':['interpolate',['linear'],['zoom'],1,.32,5,.5],'icon-anchor':'bottom','icon-allow-overlap':true,'text-optional':true,'text-field':['step',['zoom'],'',4,['get','n']],'text-font':fuente('SemiBold'),'text-size':13,'text-anchor':'top','text-offset':[0,.15],'text-max-width':9},paint:{'text-color':'#1c1930','text-halo-color':'#fff','text-halo-width':1.500}},
        {id:'np',type:'symbol',source:'np',maxzoom:7,filter:['step',['zoom'],['>',['get','t'],5],1.500,['>',['get','t'],2.500],2.500,['>',['get','t'],1],3.500,['>',['get','t'],.45],5.500,true],layout:{'text-field':['get','n'],'text-font':fuente('Bold'),'text-size':['interpolate',['linear'],['zoom'],1,12.500,3,14.500,6,18],'text-max-width':7,'symbol-sort-key':['-',['get','t']],'text-padding':2},paint:{'text-color':'#12101f','text-halo-color':'#fffffff5','text-halo-width':1.700}}
      ]}});
  mapa.touchZoomRotate.disableRotation();mapa.keyboard.disableRotation();
  mapa.on('error',ev=>console.error(ev.error||ev));
  iconosMapa();
  mapa.on('styleimagemissing',iconosMapa);
  await new Promise(ok=>mapa.once('load',ok));
  listo=true;
  mapa.on('click',tocar);mapa.on('move',colocarHalo);mapa.on('resize',colocarHalo);
  pintar();
  $('#cargando').hidden=true;
}
function iconosMapa(){
  const pon=(n,w,h,f)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x);
    const d=x.getImageData(0,0,w,h);mapa.hasImage(n)?mapa.updateImage(n,d):mapa.addImage(n,d);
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
function colocarHalo(){
  const z=mapa.getZoom(),ver=!aj.plano&&z<5.5,h=mapa.transform?.height||$('#mapa').clientHeight;
  $('#halo').hidden=$('#sombra').hidden=!ver;if(!ver)return;
  const lat=mapa.getCenter().lat*Math.PI/180,R=512*2**z/(2*Math.PI*Math.cos(lat)),d=1.5*h,r=d*R/Math.sqrt((d+R)**2-R**2);
  const c=mapa.project(mapa.getCenter()),t=`translate(${c.x}px,${c.y}px) scale(${r/100})`;
  $('#halo').style.transform=$('#sombra').style.transform=t;
}
let pintado=new Map();
function pintar(){
  if(!listo)return;
  colocarHalo();
  const T=TEMAS[aj.tema],v=aj.vista,visto=new Map();
  for(const[id,s]of ef)if(!aj.ocultos.includes(s))visto.set(id,s);
  for(const id of new Set([...pintado.keys(),...visto.keys()])){
    const s=visto.get(id)||0,l=lugares.get(id);if(pintado.get(id)===s||l.tipo==='c')continue;
    mapa.setFeatureState({source:l.tipo,id},{e:s});
    if(l.tipo==='p'&&l.t<.45)mapa.setFeatureState({source:'pq',id},{e:s});
  }
  pintado=visto;
  const suave=c=>mezcla(T.tierra,c,.22);
  const pc=v==='mundo'?porEstado(T.tierra):porEstado(T.tierra,suave);
  mapa.setPaintProperty('p','fill-color',pc);
  mapa.setPaintProperty('pq','circle-color',porEstado(T.tierra));
  for(const k of['circle-opacity','circle-stroke-opacity'])mapa.setPaintProperty('pq',k,['interpolate',['linear'],['zoom'],2.6,['case',['>',e,0],1,0],3.2,1]);
  mapa.setPaintProperty('r','fill-color',porEstado(T.tierra));
  mapa.setPaintProperty('r','fill-opacity',v==='regiones'?['case',['>',e,0],1,0]:0);
  mapa.setLayoutProperty('br','visibility',v==='regiones'?'visible':'none');
  mapa.setLayerZoomRange('br',2.6,24);
  mapa.setLayoutProperty('nr','visibility',v==='regiones'&&aj.nombres?'visible':'none');
  mapa.setPaintProperty('mar','background-color',T.mar);mapa.setPaintProperty('lagos','fill-color',T.mar);
  const mas=v==='ciudades'?2:0;
  mapa.setFilter('c',['step',['zoom'],['<=',['get','r'],mas-1],1.8,['<=',['get','r'],mas],3,['<=',['get','r'],1+mas],4,['<=',['get','r'],3+mas],5,['<=',['get','r'],6+mas],6,true]);
  mapa.setLayoutProperty('c','visibility',aj.ciudades||v==='ciudades'?'visible':'none');
  mapa.setLayoutProperty('np','visibility',aj.nombres?'visible':'none');mapa.setLayoutProperty('mares','visibility',aj.nombres?'visible':'none');
  mapa.getSource('cm').setData(puntos(v==='ciudades'?[...visto.keys()].map(i=>lugares.get(i)).filter(l=>l.tipo==='c'):[],l=>({e:visto.get(l.id)})));
}
function tocar(ev){
  const{x,y}=ev.point,caja=d=>[[x-d,y-d],[x+d,y+d]],v=aj.vista;
  const cerca=(capas,d)=>{ // el punto más próximo al dedo
    const f=mapa.queryRenderedFeatures(caja(d),{layers:capas.filter(c=>mapa.getLayer(c))});
    return f.map(q=>{const p=mapa.project(q.geometry.coordinates);return[Math.hypot(p.x-x,p.y-y),q.properties.id]}).sort((a,b)=>a[0]-b[0])[0]?.[1];
  };
  if(v==='ciudades'){const c=cerca(['cm','c'],18);if(c)return verLugar(c)}
  const q=cerca(['pq'],12);if(q&&(mapa.getZoom()>2.8||pintado.has(q))&&(v!=='regiones'||!hijos.get(q).length||mapa.getZoom()<5))return verLugar(q);
  const f=c=>mapa.queryRenderedFeatures(ev.point,{layers:[c]})[0]?.id??mapa.queryRenderedFeatures(ev.point,{layers:[c]})[0]?.properties.id;
  if(v==='regiones'){const r=f('r');if(r&&lugares.has(r))return verLugar(r)}
  const p=f('p');if(p)verLugar(p);else cerrarHoja();
}
function volar(l,alto=.5){
  if(!listo)return;
  const abajo=Math.round($('#mapa').clientHeight*alto),op={offset:[0,-abajo/2],duration:900};
  let z=l.tipo==='c'?6.5:Math.max(1.6,Math.min(7.5,Math.log2(150/(l.t||.05))-.1));
  if(l.tipo==='c'||mapa.getZoom()>z+1.2||mapa.getZoom()<z-1.5)mapa.easeTo({center:[l.x,l.y],zoom:z,...op});
  else mapa.easeTo({center:[l.x,l.y],...op});
}

/* ---------- hojas ---------- */
let pila=[];
const hoja=$('#hoja');
function abrir(f,{sustituye=false,limpia=false,alta=false,velo=false}={}){
  if(limpia)pila=[];if(sustituye)pila.pop();
  pila.push({f,alta,velo});dibujarHoja(true);
}
function dibujarHoja(nueva){
  const t=pila.at(-1);if(!t)return cerrarHoja();
  const sc=nueva?0:hoja.querySelector('.cuerpo')?.scrollTop||0;
  if(hoja.hidden)hoja.hidden=false;
  hoja.classList.toggle('alta',t.alta);$('#velo').hidden=!t.velo;$('#aviso').classList.toggle('arriba',true);
  const{titulo='',html,al}=t.f();
  hoja.innerHTML=`<div class="asa${titulo?'':' sola'}">${pila.length>1?`<button class="volver" aria-label="Volver">${ic.atras}</button>`:''}${titulo?`<h2>${esc(titulo)}</h2>`:''}<button class="cerrar" aria-label="Cerrar">${ic.x}</button></div><div class="cuerpo">${html}</div>`;
  hoja.setAttribute('aria-label',titulo||hoja.querySelector('h2:not(:empty)')?.textContent||'Panel');
  al?.(hoja);hoja.querySelector('.cuerpo').scrollTop=sc;
  if(nueva)hoja.focus({preventScroll:true});
}
function cerrarHoja(){pila=[];hoja.hidden=true;hoja.innerHTML='';hoja.style.transform='';$('#velo').hidden=true;$('#aviso').classList.remove('arriba')}
function atras(){pila.pop();dibujarHoja(true)}
{ // arrastrar el asa hacia abajo cierra la hoja
  let y0=null;
  hoja.addEventListener('pointerdown',ev=>{if(ev.target.closest('.asa')&&!ev.target.closest('button')){y0=ev.clientY;hoja.setPointerCapture(ev.pointerId)}});
  hoja.addEventListener('pointermove',ev=>{if(y0!==null)hoja.style.transform=`translateY(${Math.max(0,ev.clientY-y0)}px)`});
  const fin=ev=>{if(y0===null)return;const d=ev.clientY-y0;y0=null;hoja.style.transform='';if(d>70)cerrarHoja()};
  hoja.addEventListener('pointerup',fin);hoja.addEventListener('pointercancel',fin);
}
$('#velo').onclick=cerrarHoja;
addEventListener('keydown',ev=>{if(ev.key==='Escape'&&!hoja.hidden)cerrarHoja()});

const color=s=>`--c:${aj['c'+s]};--t:${luz(aj['c'+s])}`;
const fila=(l,sub=lados(l))=>{const s=ef.get(l.id)||0;return`<div class="fila"><button class="ir" data-ver="${l.id}"><span class="bandera">${bandera(pais(l).id)}</span><span><b>${esc(l.n)}</b>${sub?`<small>${esc(sub)}</small>`:''}</span></button><button class="marca" data-marca="${l.id}" data-e="${s}" ${s?`style="${color(s)}"`:''} aria-pressed="${!!s}" aria-label="${esc(s?`Quitar ${l.n}`:`Marcar ${l.n} como visitado`)}"><span>${ic.ok}</span></button></div>`};
const fechas=v=>v.d?(v.h&&v.h!==v.d?`${fecha(v.d)} – ${fecha(v.h)}`:fecha(v.d)):'Sin fecha';
const filaViaje=([id,v])=>`<div class="fila viaje"><button class="ir" data-viaje="${esc(id)}"><span class="bandera">${bandera(v.l.map(i=>lugares.get(i)).filter(Boolean).map(l=>pais(l).id)[0]||'')||'·'}</span><span><b>${esc(v.n)}</b><small>${esc(fechas(v))}</small></span></button></div>`;
const porFecha=(a,b)=>(b[1].d||'').localeCompare(a[1].d||'');

document.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.classList.contains('cerrar'))cerrarHoja();
  else if(b.classList.contains('volver'))atras();
  else if(b.dataset.ver){irA('mapa');verLugar(b.dataset.ver,true)}
  else if(b.dataset.viaje)editarViaje(b.dataset.viaje);
  else if(b.dataset.marca){const id=b.dataset.marca;marcar(id,ef.get(id)||1)}
  else if(b.dataset.estado)marcar(b.dataset.id,+b.dataset.estado);
});

function verLugar(id,apilar=false){
  const l=lugares.get(id);if(!l)return;
  const f=()=>{
    const s=ef.get(id),h=hijos.get(id)||[],vs=viajesDe(l).sort(porFecha),cs=(ciudadesDe.get(id)||[]);
    const todasC=l.tipo==='p'?[...cs,...h.flatMap(r=>ciudadesDe.get(r.id)||[])]:cs;
    const ciud=[...todasC].sort((a,b)=>(ef.has(b.id)-ef.has(a.id))||a.rango-b.rango).slice(0,l.tipo==='p'?8:12);
    const n=h.filter(r=>estuve(r.id)).length;
    return{html:`<div class="cabeza"><span class="bandera">${bandera(pais(l).id)}</span><div><h2>${esc(l.n)}</h2>${l.tipo==='p'?`<p class="sub">${CONT[l.cont]}${l.sob?'':' · territorio'}</p>`:`<button class="enlace" data-ver="${l.padre}">${esc(lados(l))}</button>`}</div></div>
      <div class="tres">${[1,2,3].map(k=>`<button data-id="${id}" data-estado="${k}" aria-pressed="${s===k}" style="${color(k)}"><i></i>${ESTADO[k]}</button>`).join('')}</div>
      <div class="sec"><header><h3>Viajes</h3><button class="enlace" id="nuevo-viaje">Añadir viaje</button></header>${vs.length?`<div class="lista">${vs.map(filaViaje).join('')}</div>`:''}</div>
      ${h.length?`<div class="sec"><header><h3>Regiones <small>${n} de ${h.length}</small></h3>${n<h.length?'<button class="enlace" id="todas">Marcar todas</button>':''}</header><div class="lista">${h.map(r=>fila(r,'')).join('')}</div></div>`:''}
      ${ciud.length?`<div class="sec"><header><h3>Ciudades</h3>${todasC.length>ciud.length?'<button class="enlace" id="mas-ciudades">Buscar más</button>':''}</header><div class="lista">${ciud.map(c=>fila(c,l.tipo==='p'&&lugares.get(c.padre).tipo==='r'?lugares.get(c.padre).n:'')).join('')}</div></div>`:''}`,
      al(e){
        e.querySelector('#nuevo-viaje').onclick=()=>editarViaje(null,[id]);
        const t=e.querySelector('#todas');if(t)t.onclick=()=>{
          const q=h.filter(r=>!estuve(r.id)),prev=q.map(r=>[r.id,marcas.get(r.id)]);
          salvar(q.map(r=>ponerMarca(r.id,1)));recalcular();refrescar();
          avisar(`Marcadas ${plural(q.length,'región','regiones')}.`,()=>{salvar(prev.map(([i,m])=>{if(m)marcas.set(i,m);else marcas.delete(i);return['marca/'+i,m]}));recalcular();refrescar()});
        };
        const m=e.querySelector('#mas-ciudades');if(m)m.onclick=()=>anadir({dentro:id});
      }};
  };
  abrir(f,{limpia:!apilar});volar(l);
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
    const f=elegir?l=>`<div class="fila"><button class="ir" data-elige="${l.id}"><span class="bandera">${bandera(pais(l).id)}</span><span><b>${esc(l.n)}</b><small>${esc(lados(l))}</small></span></button><button class="marca" data-elige="${l.id}" aria-label="Añadir ${esc(l.n)}">${ic.mas}</button></div>`:l=>fila(l);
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
        viajes.set(k,v);recalcular();atras();refrescar();avisar('Viaje guardado.');
      };
      const no=e.querySelector('#v-no');if(no)no.onclick=async()=>{
        const w=viajes.get(id);if(!await salvar([['viaje/'+id,undefined]]))return;
        viajes.delete(id);recalcular();atras();refrescar();
        avisar('Viaje borrado.',()=>{viajes.set(id,w);salvar([['viaje/'+id,w]]);recalcular();refrescar()});
      };
    }});
  abrir(f,{alta:true,velo:true});
}

/* vista del mapa, filtro y tema */
const VISTAS={mundo:'Mundo',ciudades:'Ciudades',regiones:'Regiones'};
function cambiar(c){aj={...aj,...c};salvar([['ajustes',aj]]);tematizar();refrescar()}
function verVista(){
  abrir(()=>({titulo:'Vista del mapa',html:`<div class="vistas">${Object.entries(VISTAS).map(([k,n])=>`<button data-v="${k}" aria-pressed="${aj.vista===k}"><i>${ic[k]}</i>${n}</button>`).join('')}</div>
    <div class="vista-pie"><div class="seg" role="group" aria-label="Forma del mapa"><button data-plano="1" aria-pressed="${aj.plano}">2D</button><button data-plano="" aria-pressed="${!aj.plano}">3D</button></div><button class="ficha" id="filtro">${ic.ajustes}Filtro</button><button class="ficha" id="tema">${ic.tema}Tema</button></div>`,
    al(e){
      e.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>cambiar({vista:b.dataset.v}));
      e.querySelectorAll('[data-plano]').forEach(b=>b.onclick=()=>{cambiar({plano:!!b.dataset.plano});mapa?.setProjection({type:aj.plano?'mercator':'globe'})});
      e.querySelector('#filtro').onclick=verFiltro;e.querySelector('#tema').onclick=verTema;
    }}),{limpia:true});
}
function verFiltro(){
  abrir(()=>({titulo:'Filtro',html:`<div>${[1,2,3].map(k=>`<label class="opcion">${ESTADO[k]}<input type="checkbox" data-o="${k}" ${aj.ocultos.includes(k)?'':'checked'}></label>`).join('')}
    <label class="opcion">Nombres de países y regiones<input type="checkbox" data-a="nombres" ${aj.nombres?'checked':''}></label><label class="opcion">Ciudades sin marcar<input type="checkbox" data-a="ciudades" ${aj.ciudades?'checked':''}></label></div>
    <div class="sec"><h3>Ir a</h3><div class="fichas">${Object.entries(CONT).map(([k,n])=>`<button class="ficha" data-ir="${k}">${n}</button>`).join('')}</div></div>`,
    al(e){
      e.querySelectorAll('[data-o]').forEach(i=>i.onchange=()=>cambiar({ocultos:i.checked?aj.ocultos.filter(x=>x!=i.dataset.o):[...aj.ocultos,+i.dataset.o]}));
      e.querySelectorAll('[data-a]').forEach(i=>i.onchange=()=>cambiar({[i.dataset.a]:i.checked}));
      e.querySelectorAll('[data-ir]').forEach(b=>b.onclick=()=>irContinente(b.dataset.ir));
    }}));
}
function irContinente(k){const[x,y,z]=ENCUADRE[k];cerrarHoja();irA('mapa');mapa?.easeTo({center:[x,y],zoom:z-.35,duration:1000})}
function verTema(){
  abrir(()=>({titulo:'Tema',html:`<div class="temas">${Object.entries(TEMAS).map(([k,t])=>`<button data-t="${k}" aria-pressed="${aj.tema===k}"><i style="background:${t.espacio};--m:${t.mar};--s:${t.tierra}"></i>${t.n}</button>`).join('')}</div>
    <div>${[1,2,3].map(k=>`<label class="opcion">${ESTADO[k]}<input type="color" data-c="c${k}" value="${aj['c'+k]}"></label>`).join('')}</div>
    <button class="boton" id="fabrica">Volver a los colores originales</button>`,
    al(e){
      e.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>cambiar({tema:b.dataset.t}));
      e.querySelectorAll('[data-c]').forEach(i=>i.onchange=()=>cambiar({[i.dataset.c]:i.value}));
      e.querySelector('#fabrica').onclick=()=>cambiar({tema:FABRICA.tema,c1:FABRICA.c1,c2:FABRICA.c2,c3:FABRICA.c3});
    }}));
}
function tematizar(){
  const T=TEMAS[aj.tema]||TEMAS.noche,s=document.documentElement.style;
  for(const[k,v]of Object.entries({espacio:T.espacio,barra:T.barra,boton:T.boton,claro1:T.claro,e1:aj.c1,e2:aj.c2,e3:aj.c3}))s.setProperty('--'+k,v);
  document.querySelector('meta[name=theme-color]').content=T.espacio;
  $('#zona').innerHTML=ic[aj.vista]+`<span>${VISTAS[aj.vista]}</span>`;
  if(listo)iconosMapa();
}

/* ---------- pasaporte ---------- */
function verPasaporte(){
  const sob=paises.filter(p=>p.sob),mios=paises.filter(p=>estuve(p.id)),n=mios.filter(p=>p.sob).length,terr=mios.length-n;
  const cuenta=t=>[...ef.keys()].filter(id=>estuve(id)&&lugares.get(id).tipo===t).length;
  const conts=Object.keys(CONT).filter(k=>mios.some(p=>p.cont===k)).length;
  const vs=[...viajes.entries()].sort(porFecha),h=hoy(),hechos=vs.filter(([,v])=>!v.d||v.d<=h);
  const dias=new Set();
  for(const[,v]of hechos)if(v.d){const fin=new Date((v.h&&v.h<=h?v.h:v.h?h:v.d)+'T12:00');for(let d=new Date(v.d+'T12:00'),i=0;d<=fin&&i<4000;d.setDate(d.getDate()+1),i++)dias.add(d.toDateString())}
  const quiero=[...ef].filter(([,s])=>s===3).map(([id])=>lugares.get(id));
  const pct=n/sob.length*100,cs=[[conts,'continente','continentes'],[cuenta('r'),'región','regiones'],[cuenta('c'),'ciudad','ciudades'],[terr,'territorio','territorios'],[hechos.length,'viaje','viajes'],[dias.size,'día de viaje','días de viaje']];
  $('#vista-pasaporte').innerHTML=`<header><h1>Pasaporte</h1><button class="ajustes" id="copia" aria-label="Ajustes y copia de seguridad">${ic.ajustes}</button></header>
    <div class="grande"><strong>${n}</strong><p>${n===1?'país':'países'} de ${sob.length}<br>${pct.toLocaleString('es',{maximumFractionDigits:1})} % del mundo</p></div>
    <div class="tramo"><i style="width:${pct}%"></i></div>
    <div class="cifras">${cs.map(([k,a,b])=>`<div><b>${num(k)}</b><span>${k===1?a:b}</span></div>`).join('')}</div>
    <div class="sec"><h3>Continentes</h3><div class="conts">${Object.entries(CONT).filter(([k])=>k!=='X').map(([k,t])=>{const p=sob.filter(x=>x.cont===k),m=p.filter(x=>estuve(x.id)).length;return`<div class="c">${t}<span>${m} de ${p.length}</span><div class="barra"><i style="width:${m/p.length*100}%"></i></div></div>`}).join('')}</div></div>
    <div class="sec"><h3>Países visitados</h3>${mios.length?`<div class="sellos">${mios.map(p=>`<button data-ver="${p.id}"><span class="bandera">${bandera(p.id)}</span>${esc(p.n)}</button>`).join('')}</div>`:'<p class="sub">Toca un país en el mapa o usa el botón + para empezar.</p>'}</div>
    <div class="sec"><h3>Viajes</h3>${vs.length?`<div class="lista">${vs.map(filaViaje).join('')}</div>`:'<p class="sub">Todavía no hay viajes.</p>'}<button class="boton" id="p-viaje">${ic.mas}Nuevo viaje</button></div>
    ${quiero.length?`<div class="sec"><h3>Quiero ir</h3><div class="sellos">${quiero.map(l=>`<button data-ver="${l.id}"><span class="bandera">${bandera(pais(l).id)}</span>${esc(l.n)}</button>`).join('')}</div></div>`:''}`;
  $('#copia').onclick=verAjustes;$('#p-viaje').onclick=()=>{pila=[];editarViaje(null)};
}
function verAjustes(){
  abrir(()=>({titulo:'Ajustes',html:`<button class="boton" id="a-tema">${ic.tema}Tema y colores</button>
    <div class="sec"><h3>Copia de seguridad</h3><p class="sub">Tus viajes se guardan solo en este dispositivo. Descarga una copia de vez en cuando.</p><button class="boton pri" id="a-baja">Descargar copia</button><label class="boton">Restaurar una copia<input class="oculto" type="file" id="a-sube" accept="application/json,.json"></label></div>
    <p class="sub">Mapas: geoBoundaries (CC BY 4.0), Natural Earth y Unicode CLDR.</p>`,
    al(e){e.querySelector('#a-tema').onclick=verTema;e.querySelector('#a-baja').onclick=descargar;e.querySelector('#a-sube').onchange=ev=>{const f=ev.target.files[0];if(f)restaurar(f)}}}),{limpia:true,velo:true});
}
async function descargar(){
  const t=JSON.stringify({app:'mundi',version:1,fecha:new Date().toISOString(),marcas:Object.fromEntries(marcas),viajes:Object.fromEntries(viajes),ajustes:aj},null,1);
  const f=new File([t],`mundi-${hoy()}.json`,{type:'application/json'});
  /* en el móvil, el menú Compartir permite guardarla en Archivos */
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
    c=[...Object.entries(d.marcas).filter(([id,m])=>lugares.has(id)&&[1,2,3].includes(m?.e)).map(([id,m])=>['marca/'+id,{e:m.e,t:+m.t||Date.now()}]),
      ...Object.entries(d.viajes).filter(([id,v])=>/^[\w-]{1,60}$/.test(id)&&Array.isArray(v?.l)).map(([id,v])=>['viaje/'+id,{n:String(v.n||'Viaje').slice(0,80),d:esFecha(v.d)?v.d:'',h:esFecha(v.h)?v.h:'',l:v.l.filter(x=>lugares.has(x)),x:String(v.x||'').slice(0,4000)}])];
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
function refrescar(){pintar();if(!$('#vista-pasaporte').hidden)verPasaporte();if(pila.length)dibujarHoja()}
function irA(v){
  const m=v==='mapa';if(!m===!$('#vista-pasaporte').hidden)return;
  cerrarHoja();$('#vista-mapa').hidden=!m;$('#vista-pasaporte').hidden=m;
  $('#tab-mapa').toggleAttribute('aria-current',m);$('#tab-pasaporte').toggleAttribute('aria-current',!m);
  if(m)mapa?.resize();else{verPasaporte();$('#vista-pasaporte').scrollTop=0}
}
$('#tab-mapa').onclick=()=>irA('mapa');$('#tab-pasaporte').onclick=()=>irA('pasaporte');
$('#mas').onclick=()=>anadir();$('#zona').onclick=verVista;
$('#ubicar').onclick=()=>{
  if(!navigator.geolocation)return avisar('Este dispositivo no ofrece la ubicación.');
  avisar('Buscando tu ubicación…');
  navigator.geolocation.getCurrentPosition(({coords:c})=>{
    $('#aviso').hidden=true;
    mapa.easeTo({center:[c.longitude,c.latitude],zoom:6,duration:1200});
    mapa.once('idle',()=>{
      const p=mapa.project([c.longitude,c.latitude]),q=k=>mapa.queryRenderedFeatures(p,{layers:[k]})[0]?.properties.id,r=q('r'),id=lugares.has(r)?r:q('p');
      if(id)verLugar(id);
    });
  },()=>avisar('No se ha podido obtener tu ubicación. Revisa el permiso en Ajustes.'),{timeout:12000,maximumAge:3e5});
};
function estrellas(){
  const c=$('#estrellas'),k=Math.min(2,devicePixelRatio||1),w=c.width=innerWidth*k,h=c.height=innerHeight*k,x=c.getContext('2d');let s=7;
  const az=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<innerWidth*innerHeight/3200;i++){x.globalAlpha=.25+az()*.6;x.fillStyle='#fff';x.beginPath();x.arc(az()*w,az()*h,(.4+az()*.9)*k,0,7);x.fill()}
}
async function leerDatos(){
  marcas.clear();viajes.clear();
  for(const[k,v]of await leerTodo()){
    if(k.startsWith('marca/'))marcas.set(k.slice(6),v);else if(k.startsWith('viaje/'))viajes.set(k.slice(6),v);else if(k==='ajustes')aj={...FABRICA,...v};
  }
  if(!TEMAS[aj.tema])aj.tema='noche';if(!VISTAS[aj.vista])aj.vista='mundo';
  recalcular();
}
const instalada=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
document.documentElement.classList.toggle('app',!!instalada);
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
  }catch(x){console.error(x);$('#cargando').textContent='No se ha podido cargar el mapa. Cierra la app y vuelve a abrirla.'}
}
