/* Tema Banderas: dibuja las teselas del mapa, con la bandera de cada lugar recortada con su forma. Corre en un hilo aparte (Worker)
   para no frenar el movimiento del mapa; si el navegador no puede, temas.js usa pintor() en el hilo principal.
   Recibe {lugar,anillos,origen} una vez por sitio, {lista} con lo visitado, {tesela,z,x,y,lado} y {deja}; responde {tesela,data}. */
const crudas=new Map(),figuras=new Map(),origenes=new Map(),imagenes=new Map();
let lista=[];
/* Contornos en coordenadas de 0 a 1, agrupados por territorio continuo: cada trozo grande y cada isla separada lleva su propia
   bandera, y los islotes pegados a una costa siguen la de su costa. m es el rectángulo que cubre la bandera y x su centro. */
function figura(id){
  if(figuras.has(id))return figuras.get(id);
  const Y=v=>.5-Math.log(Math.tan(Math.PI/4+Math.max(-85,Math.min(85,v))*Math.PI/360))/(2*Math.PI);
  const trozos=crudas.get(id).map(pol=>{
    let a=9,b=9,c=-9,d=-9,A=0,mx=0;
    const an=pol.map((r,n)=>{const o=r;for(let i=0;i<o.length/2;i++){
      const u=o[i*2]=o[i*2]/360+.5,v=o[i*2+1]=Y(o[i*2+1]);a=Math.min(a,u);c=Math.max(c,u);b=Math.min(b,v);d=Math.max(d,v);
      if(!n&&i){const q=o[i*2-2]*v-u*o[i*2-1];A+=q;mx+=(o[i*2-2]+u)*q}}return o});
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
  figuras.set(id,r);crudas.delete(id);return r;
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
/* Donde la bandera, al moverla para que se vea el escudo, no llega a un borde del territorio, se alargan sus propios bordes. r es el sitio de la
   bandera [x, y, ancho, alto] y c lo que hay que cubrir, ya en puntos de la tesela */
function trozo(x,L,i,sx,sy,sw,sh,dx,dy,dw,dh){   // recortado a la tesela para no estirar imágenes enormes
  const a=Math.max(0,dx),b=Math.max(0,dy),d=Math.min(L,dx+dw),e=Math.min(L,dy+dh);
  if(d>a&&e>b)x.drawImage(i,sx+(a-dx)/dw*sw,sy+(b-dy)/dh*sh,(d-a)/dw*sw,(e-b)/dh*sh,a,b,d-a,e-b);
}
function poner(x,L,im,r,c){
  const X=[c[0]-2,r[0],r[0]+r[2],c[2]+2],Y=[c[1]-2,r[1],r[1]+r[3],c[3]+2],t=im.w/88;   // t: lo que se ignora en los bordes de la imagen
  const sx=[im.x+t,im.x+t,im.x+im.w-2*t],sw=[t,im.w-2*t,t],sy=[im.y+t,im.y+t,im.y+im.h-2*t],sh=[t,im.h-2*t,t];
  if(im.fondo){x.fillStyle=im.fondo;x.fillRect(0,0,L,L)}   // banderas con cenefa: alrededor va un color liso
  for(const[i,j]of im.fondo?[[1,1]]:[[0,0],[2,0],[0,2],[2,2],[1,0],[1,2],[0,1],[2,1],[1,1]]){
    const a=X[i]-(i===2?1:0),b=Y[j]-(j===2?1:0),d=X[i+1]+(i===0?1:0),e=Y[j+1]+(j===0?1:0);   // montan un punto sobre el centro para que no queden rendijas
    if(d>a&&e>b)trozo(x,L,im.i,sx[i],sy[j],sw[i],sh[j],a,b,d-a,e-b);
  }
}
/* la imagen grande de una bandera y, si no hay conexión, la pequeña */
function abrirImagen(u){
  if(!imagenes.has(u)){const p=(async()=>{const r=await fetch(u);if(!r.ok)throw Error(u);return createImageBitmap(await r.blob())})();imagenes.set(u,p);p.catch(()=>imagenes.delete(u))}
  return imagenes.get(u);
}
async function bandera(id){
  for(const o of origenes.get(id)||[])try{return{...o,i:await abrirImagen(o.u)}}catch{}
  return null;
}
const lienzo=l=>{if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(l,l);const c=document.createElement('canvas');c.width=c.height=l;return c};
async function dibujar({z,x:X,y:Y,lado:L}){
  const k=L*2**z,ox=X*L,oy=Y*L,toca=c=>c[0]*k<ox+L&&c[2]*k>ox&&c[1]*k<oy+L&&c[3]*k>oy,l=[];
  for(const id of lista)for(const g of figura(id))if(toca(g.c)&&Math.max(g.c[2]-g.c[0],g.c[3]-g.c[1])*k>1)l.push([id,g]);
  const c=lienzo(l.length?L:1),x=c.getContext('2d'),ims=new Map();
  await Promise.all([...new Set(l.map(q=>q[0]))].map(async id=>ims.set(id,await bandera(id))));
  x.imageSmoothingQuality='high';
  for(const[id,g]of l){
    const im=ims.get(id);if(!im)continue;x.save();x.beginPath();
    for(const p of g.ps)if(toca(p.c))for(const r of p.an){
      let ax=1e9,ay=1e9;const fin=r.length;
      for(let j=0;j<fin;j+=2){const u=r[j]*k-ox,v=r[j+1]*k-oy;if(j&&Math.abs(u-ax)+Math.abs(v-ay)<.7)continue;j?x.lineTo(u,v):x.moveTo(u,v);ax=u;ay=v}
      x.closePath();
    }
    x.clip('evenodd');
    if(im.r&&g===figura(id)[0])poner(x,L,im,[im.r[0]*k-ox,im.r[1]*k-oy,im.r[2]*k,im.r[3]*k],[g.c[0]*k-ox,g.c[1]*k-oy,g.c[2]*k-ox,g.c[3]*k-oy]);
    else{const[x0,y0,W,H]=encaje(g,im.p,k,ox,oy),a=Math.max(0,x0),b=Math.max(0,y0),d=Math.min(L,x0+W),e=Math.min(L,y0+H); // solo el trozo de esta tesela
    if(d>a&&e>b)x.drawImage(im.i,im.x+(a-x0)/W*im.w,im.y+(b-y0)/H*im.h,(d-a)/W*im.w,(e-b)/H*im.h,a,b,d-a,e-b)}
    x.restore();
  }
  return c.transferToImageBitmap?c.transferToImageBitmap():createImageBitmap(c);
}
export function pintor(responder){
  const cola=[];let ocupado=false;
  const sigue=async()=>{
    if(ocupado)return;ocupado=true;
    while(cola.length){
      const q=cola.pop();   // primero lo último que se ha pedido, que es lo que se está viendo
      try{const data=await dibujar(q);responder({tesela:q.tesela,data},[data])}catch(e){responder({tesela:q.tesela,fallo:String(e)})}
      await new Promise(r=>setTimeout(r,16));   // una por fotograma como mucho, y deja entrar los avisos de las que ya no hacen falta
    }
    ocupado=false;
  };
  return m=>{
    if(m.lugar){crudas.set(m.lugar,m.anillos);origenes.set(m.lugar,m.origen)}
    else if(m.lista)lista=m.lista;
    else if(m.deja){const i=cola.findIndex(q=>q.tesela===m.deja);if(i>=0)cola.splice(i,1)}
    else{cola.push(m);sigue()}
  };
}
if(typeof document==='undefined'){const h=pintor((m,t)=>postMessage(m,t));onmessage=e=>h(e.data)}
