/* Pantalla de inicio: el globo de mesa gira mientras carga la app; cuando el mapa está listo frena, el pie se retira y el globo crece hasta
   coincidir con el de verdad. Este archivo se carga antes que app.js para que el globo salga cuanto antes. El dibujo está en globo.js. */
const app=document.querySelector('#app'),c=document.querySelector('#cargando'),lienzo=c.querySelector('canvas'),CLAVE='mundi-entrada';
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* los colores del último mapa, para que el globo salga ya con los países marcados. Es solo una copia para dibujar: si falta, se usan los de fábrica */
let tema={mar:'#93dbfd',tierra:'#faf8f1',linea:'#28304f',espacio:'#1b0548',halo:'#a88bff',halo2:'#7f5cf0',c:['#2f5fdc','#8fd0cf','#d95673'],e:{}},guardado='';
try{guardado=localStorage.getItem(CLAVE)||'';if(guardado)tema=JSON.parse(guardado)}catch{}
let manda=()=>{},obrero,roto=false,cerrada=false,acaba;const fin=new Promise(r=>acaba=r);
/* app.js espera un instante a que el globo se vea antes de ponerse con el mapa, que ocupa todo el móvil */
let sale;export const visible=Promise.race([new Promise(r=>sale=r),new Promise(r=>setTimeout(r,700))]);
function mide(){
  const w=app.clientWidth,h=app.clientHeight,u=Math.min(1,h/720);c.style.setProperty('--u',u+'px');
  return{w,h,u,k:Math.min(2,devicePixelRatio||1),quieto};
}
function avisa(q,x){
  if(q==='sale'){c.classList.add('sale');sale()}
  else if(q==='va')app.classList.replace('espera','entra');
  else if(q==='llega')app.classList.add('llega');
  else if(q==='fin')cierra();
  else{sale();console.warn('Entrada sin globo:',x);roto=true;c.classList.add('sin');if(app.classList.contains('entra')||pedida)cierra()}
}
let pedida=false;
function cierra(){
  if(cerrada)return;cerrada=true;app.classList.remove('espera');app.classList.add('entra','llega');removeEventListener('resize',alCambiar);
  setTimeout(()=>{c.hidden=true;obrero?.terminate();lienzo.remove();acaba()},roto?700:0);setTimeout(()=>app.classList.remove('entra','llega','liso'),1500);
}
const alCambiar=()=>{const tam=mide();manda(pedida?{tam,lista:pedida()}:{tam})};
/* app.js la llama con el mapa ya dibujado; «donde» dice en qué sitio está el globo de verdad */
export function entrar(donde,plano){
  app.classList.toggle('liso',plano);pedida=()=>({D:1.5*app.clientHeight,quieto,...donde()});
  if(roto)cierra();else{manda({lista:pedida()});setTimeout(cierra,6000)} // el plazo es por si el móvil deja de dibujar a medias
  return fin;
}
/* app.js la llama cada vez que cambian los colores o las marcas */
export function colores(t){
  const s=JSON.stringify(t);if(s===guardado)return;guardado=s;
  try{localStorage.setItem(CLAVE,s)}catch{}
  if(!cerrada)manda({tema:t});
}
addEventListener('resize',alCambiar);
try{
  if(globalThis.OffscreenCanvas&&lienzo.transferControlToOffscreen&&new OffscreenCanvas(1,1).getContext('webgl2')){
    obrero=new Worker(new URL('globo.js',import.meta.url),{type:'module'});obrero.onmessage=e=>avisa(...e.data);obrero.onerror=e=>avisa('no',e.message);
    const l=lienzo.transferControlToOffscreen();obrero.postMessage({lienzo:l,tam:mide(),tema},[l]);manda=m=>obrero.postMessage(m);
  }else{
    const pend=[{lienzo,tam:mide(),tema}];manda=m=>pend.push(m);
    import('./globo.js').then(({crea})=>{manda=crea(avisa,(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}));pend.forEach(m=>manda(m))}).catch(x=>avisa('no',x));
  }
}catch(x){avisa('no',x)}
