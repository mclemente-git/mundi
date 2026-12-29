/* El globo de mesa de la pantalla de inicio. Se dibuja en un Worker para que gire sin tirones aunque la app esté ocupada cargando el mapa;
   donde no se puede (iOS 16 o anterior), entrada.js lo usa igual desde la página.
   Recibe {lienzo}, {tam}, {tema} y {lista}; avisa con «sale» (ya se ve), «va» (empieza a pararse y acercarse), «llega» (ya está donde el mapa), «fin» y «no» (no se puede dibujar). */
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;
/* cada punto de la pantalla lanza un rayo a la esfera, con la misma cámara que el mapa: así, al llegar, coinciden */
const FS=`#version 300 es
precision highp float;out vec4 o;uniform sampler2D tex;uniform vec2 uC;uniform float uk,ur,uD,uLat,uLon,uRoll,uLuz,uA,uH,uAlto;uniform vec3 uE,uH1,uH2;const float P=3.14159265;
float tramo(float a,float b,float x){return clamp((x-a)/(b-a),0.,1.);}
void main(){
  vec2 q=vec2(gl_FragCoord.x,uAlto-gl_FragCoord.y)/uk-uC;q.y=-q.y;float d=length(q),h=d/(ur*1.4);
  float ha=h<.7?.627:h<.78?mix(.627,.27,tramo(.7,.78,h)):h<.9?mix(.27,.07,tramo(.78,.9,h)):.07*(1.-tramo(.9,1.,h));ha*=uH;
  vec4 fin=vec4(mix(uH1,uH2,tramo(.7,.78,h)),1.)*ha;
  float dentro=clamp((ur-d)*uk+.5,0.,1.);
  if(dentro>0.){
    vec2 s=q*min(1.,(ur-.02)/max(d,.001));float R=(ur*ur+ur*sqrt(ur*ur+uD*uD))/uD,Z=uD+R;
    vec3 v=normalize(vec3(s,-uD));float b=-v.z*Z,t=b-sqrt(max(0.,b*b-Z*Z+R*R));vec3 n=(vec3(0.,0.,Z)+v*t)/R;
    float c=cos(uRoll),e=sin(uRoll);vec3 m=vec3(n.x*c+n.y*e,n.y*c-n.x*e,n.z);c=cos(uLat);e=sin(uLat);m=vec3(m.x,m.y*c+m.z*e,m.z*c-m.y*e);
    float u=(atan(m.x,m.z)+uLon)/(2.*P)+.5,w=.5-asin(clamp(m.y,-1.,1.))/P,u1=fract(u),u2=fract(u+.5)-.5;
    float du=min(fwidth(u1),fwidth(u2)),dv=fwidth(w);vec3 k=textureGrad(tex,vec2(u1,w),vec2(du,0.),vec2(0.,dv)).rgb;
    k*=mix(1.,.62+.45*max(0.,dot(n,normalize(vec3(-.45,.55,.8)))),uLuz);
    float z=d/ur,so=z<.78?.11*tramo(.55,.78,z):mix(.11,.4,tramo(.78,1.,z));k=mix(k,uE,so);
    fin=mix(fin,vec4(k,1.),dentro);
  }
  o=fin*uA;
}`;
const rad=Math.PI/180,lim=x=>Math.min(1,Math.max(0,x)),mix=(a,b,k)=>a+(b-a)*k,suave=u=>u*u*u*(u*(6*u-15)+10),rgb=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
const TW=4096,TH=2048,LNG=8,LAT=38,INCL=-23.5;
export function crea(avisa,otro){
  let gl,U={},mapa,tema,clave,tam,lista,t0=0,ant=0,lon=-150,v,fin=null,llego=0,cerrado=false,primera=true;
  const cuadro=globalThis.requestAnimationFrame?.bind(globalThis)||(f=>setTimeout(()=>f(performance.now()),16));
  function abre(c){
    gl=c.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false});if(!gl)throw Error('sin WebGL 2');
    const p=gl.createProgram();
    for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}
    gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);gl.useProgram(p);
    for(const n of'uC uk ur uD uLat uLon uRoll uLuz uA uH uAlto uE uH1 uH2'.split(' '))U[n]=gl.getUniformLocation(p,n);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,4);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  }
  /* el mapa plano que envuelve la esfera, con los colores del tema y los países marcados */
  function pinta(){
    const k=JSON.stringify(tema);if(!mapa||!tema||k===clave)return;clave=k;
    const c=otro(TW,TH),x=c.getContext('2d'),q=TW/8192;x.fillStyle=tema.mar;x.fillRect(0,0,TW,TH);x.strokeStyle=tema.linea;x.lineWidth=1.9;x.lineJoin='round';
    for(const[id,an]of mapa.formas){
      x.beginPath();
      for(const a of an){
        let n=0;for(const i of a){const p=mapa.arcos[i<0?~i:i];for(let j=0;j<p.length;j+=2){const m=i<0?p.length-2-j:j;n++?x.lineTo(p[m]*q,p[m+1]*q):x.moveTo(p[m]*q,p[m+1]*q)}}
        x.closePath();
      }
      x.fillStyle=id?tema.c[tema.e[id]-1]||tema.tierra:tema.mar;x.fill('evenodd');if(id)x.stroke();
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);c.width=c.height=1;
    gl.uniform3f(U.uE,...rgb(tema.espacio));gl.uniform3f(U.uH1,...rgb(tema.halo));gl.uniform3f(U.uH2,...rgb(tema.halo2));
  }
  /* se para en Europa: con la velocidad que lleva, solo empieza a frenar cuando le queda un trecho que pueda recorrer sin notarse */
  function frena(t){
    if(lista.quieto){lon=LNG;return{t,T:1.2,de:LNG,falta:0,p:2}}
    const falta=((LNG-lon)%360+360)%360,T=Math.min(1.95,Math.max(1.6,2.6*falta/v)),p=v*T/falta;
    return p>1.7&&p<5?{t,T,de:lon,falta,p}:null;
  }
  function dibuja(ahora){
    if(cerrado)return;
    t0||=ahora;const t=(ahora-t0)/1000,dt=Math.min(.1,t-ant);ant=t;
    const quieto=tam.quieto;v=250+370*Math.exp(-t/.35);
    if(!fin&&lista&&t>(quieto?.5:.85)&&(fin=frena(t)))avisa('va');
    let s=0,a=1-(1-lim(t/.5))**3,h=1;
    if(fin){
      const u=lim((t-fin.t)/fin.T);lon=fin.de+fin.falta*(1-(1-u)**fin.p);s=quieto?0:suave(lim((u-.13)/.77));
      if(u>=.9){if(!llego){llego=t;avisa('llega')}h=1-lim((t-llego)/.3)}
      if(llego&&t-llego>.75){cerrado=true;avisa('fin');return}
    }else if(quieto)lon=LNG;else lon+=v*dt;
    const{w,h:al,k,u:e}=tam,r0=118*e*mix(.86,1,a),d=lista||{r:r0,x:w/2,y:al*.41,D:1.5*al};
    if(gl.canvas.width!==Math.round(w*k)||gl.canvas.height!==Math.round(al*k)){gl.canvas.width=Math.round(w*k);gl.canvas.height=Math.round(al*k)}
    gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
    const f=(n,x)=>gl.uniform1f(U[n],x);
    gl.uniform2f(U.uC,mix(w/2,d.x,s),mix(al*.41,d.y,s));f('uk',k);f('ur',mix(r0,d.r,s));f('uD',d.D);f('uLat',mix(8,LAT,s)*rad);f('uLon',lon*rad);f('uRoll',INCL*(1-s)*rad);f('uLuz',.9*(1-s));f('uA',a);f('uH',mix(.35,1,s)*h);f('uAlto',gl.canvas.height);
    gl.drawArrays(gl.TRIANGLES,0,3);
    /* leer un punto obliga a que el dibujo haya llegado de verdad a la pantalla; hasta entonces no empieza a contar el tiempo */
    if(!t){gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));t0=0;if(primera){primera=false;cuadro(x=>{t0=x-1;avisa('sale');dibuja(x)});return}}
    cuadro(dibuja);
  }
  const arranca=()=>{if(gl&&mapa&&tema&&tam&&!t0&&!cerrado){pinta();cuadro(dibuja)}};
  return async m=>{
    try{
      if(m.tam)tam=m.tam;if(m.tema)tema=m.tema;if(m.lista)lista=m.lista;
      if(m.lienzo){abre(m.lienzo);const r=await fetch(new URL('entrada.json',import.meta.url));if(!r.ok)throw Error('entrada.json '+r.status);mapa=await r.json();for(const p of mapa.arcos)for(let i=2;i<p.length;i++)p[i]+=p[i-2];arranca()}
      else if(m.tema&&t0)pinta();
    }catch(x){cerrado=true;avisa('no',String(x))}
  };
}
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  const al=crea((q,x)=>postMessage([q,x]),(w,h)=>new OffscreenCanvas(w,h));onmessage=e=>al(e.data);
}
