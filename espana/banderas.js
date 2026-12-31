/* Tema Banderas: dibuja las teselas del mapa, con la bandera de cada lugar recortada con su forma. Corre en un hilo aparte (Worker)
   para no frenar el movimiento del mapa; si el navegador no puede, temas.js usa pintor() en el hilo principal.
   Recibe {lugar,anillos,origen} una vez por sitio, {lista} con lo visitado, {tesela,z,x,y,lado} y {deja}; responde {tesela,data}. */
const crudas=new Map(),figuras=new Map(),origenes=new Map(),imagenes=new Map();
let lista=[];
/* Contornos en coordenadas de 0 a 1, agrupados por territorio continuo: cada trozo grande y cada isla separada lleva su propia
   bandera, y los islotes pegados a una costa siguen la de su costa. c es el rectángulo que ocupa y x su centro. */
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
    else{const n={ps:[p],p,A:p.A,c:p.c,x:p.x};jefes.push(n);r.push(n)}
  }
  figuras.set(id,r);crudas.delete(id);return r;
}
/* El hueco: el rectángulo más grande, con proporción de bandera, que cabe dentro de la forma. Ahí va la bandera entera; lo que sobra
   alrededor se rellena prolongando sus bordes. Se busca en una cuadrícula; an y c, en las mismas unidades que figura(). */
export function hueco(an,c,cx=(c[0]+c[2])/2,cy=(c[1]+c[3])/2){
  const N=56,u=Math.max(c[2]-c[0],c[3]-c[1])/N,C=Math.max(1,Math.ceil((c[2]-c[0])/u-1e-6)),F=Math.max(1,Math.ceil((c[3]-c[1])/u-1e-6)),cruces=Array.from({length:F},()=>[]);
  for(const o of an)for(let i=0,n=o.length,k=n-2;i<n;k=i,i+=2){
    let y0=(o[k+1]-c[1])/u-.5,y1=(o[i+1]-c[1])/u-.5,x0=(o[k]-c[0])/u,x1=(o[i]-c[0])/u;if(y0>y1){[y0,y1]=[y1,y0];[x0,x1]=[x1,x0]}
    for(let y=Math.max(0,Math.ceil(y0));y<y1&&y<F;y++)cruces[y].push(x0+(x1-x0)*(y-y0)/(y1-y0));
  }
  const S=new Int32Array((C+1)*(F+1));   // sumas acumuladas de casillas de dentro
  for(let y=0;y<F;y++){const z=cruces[y].sort((a,b)=>a-b);let fila=0,k=0;for(let x=0;x<C;x++){while(k<z.length&&z[k]<x+.5)k++;fila+=k%2;S[(y+1)*(C+1)+x+1]=S[y*(C+1)+x+1]+fila}}
  let m=null,mejor=0;
  for(const[a,q]of[[1.333,1],[1.2,.95],[1.5,.95],[1.05,.86],[1.7,.86]])for(let h=F;h>1;h--){
    const w=Math.round(h*a);if(w>C)continue;const v=w*h*q;if(v<=mejor)break;
    let d0=1e9,b=null;
    for(let y=0;y+h<=F;y++)for(let x=0;x+w<=C;x++)if(S[(y+h)*(C+1)+x+w]-S[y*(C+1)+x+w]-S[(y+h)*(C+1)+x]+S[y*(C+1)+x]>=w*h*.97){
      const d=Math.hypot(c[0]+(x+w/2)*u-cx,c[1]+(y+h/2)*u-cy);if(d<d0){d0=d;b=[c[0]+x*u,c[1]+y*u,c[0]+(x+w)*u,c[1]+(y+h)*u]}
    }
    if(b){m=b;mejor=v;break}
  }
  return m||[cx-u*4,cy-u*3,cx+u*4,cy+u*3];
}
const hueca=j=>j.h??=hueco(j.p.an,j.p.c,j.x);
/* un trozo de la bandera en un rectángulo del mapa, recortado a la tesela para no estirar imágenes enormes */
function trozo(x,L,i,sx,sy,sw,sh,dx,dy,dw,dh){
  const a=Math.max(0,dx),b=Math.max(0,dy),d=Math.min(L,dx+dw),e=Math.min(L,dy+dh);
  if(d>a&&e>b)x.drawImage(i,sx+(a-dx)/dw*sw,sy+(b-dy)/dh*sh,(d-a)/dw*sw,(e-b)/dh*sh,a,b,d-a,e-b);
}
function ondear(x,L,im,g,k,ox,oy){
  const h=hueca(g),X=[g.c[0]*k-ox-2,h[0]*k-ox,h[2]*k-ox,g.c[2]*k-ox+2],Y=[g.c[1]*k-oy-2,h[1]*k-oy,h[3]*k-oy,g.c[3]*k-oy+2],t=im.w/88; // t: margen que se ignora en los bordes
  const sx=[im.x+t,im.x+t,im.x+im.w-2*t],sw=[t,im.w-2*t,t],sy=[im.y+t,im.y+t,im.y+im.h-2*t],sh=[t,im.h-2*t,t];
  if(im.fondo){x.fillStyle=im.fondo;x.fillRect(0,0,L,L)}   // banderas con cenefa: alrededor va un color liso
  for(const[i,j]of im.fondo?[[1,1]]:[[0,0],[2,0],[0,2],[2,2],[1,0],[1,2],[0,1],[2,1],[1,1]]){
    const m=i===1&&j===1?0:1;   // los bordes montan un punto sobre el centro para que no queden rendijas
    const a=X[i]-(i===2?m:0),b=Y[j]-(j===2?m:0),d=X[i+1]+(i===0?m:0),e=Y[j+1]+(j===0?m:0);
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
    ondear(x,L,im,g,k,ox,oy);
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
