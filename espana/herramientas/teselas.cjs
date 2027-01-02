/* Trocea los municipios en teselas vectoriales para que el mapa solo cargue lo que se ve: datos/municipios-1.bin (de lejos, hasta el zoom 6) y datos/municipios-2.bin (de cerca).
   Uso: NODE_PATH=<node_modules con geojson-vt, vt-pbf y topojson-client> node teselas.cjs <municipios.json de mapshaper>
   Formato del primero: longitud de la cabecera (uint32) · cabecera JSON {ids, t: {«z/x/y»: [inicio, largo]}, con inicio desde la primera tesela de su archivo} · cajas (Float32 × 4 por id: oeste, sur, este y norte, en grados de Mercator) · teselas pbf con gzip. El segundo solo lleva teselas */
const fs=require('fs'),zlib=require('zlib'),G=require('geojson-vt').default||require('geojson-vt'),vt=(d,o)=>G.prototype?.getTile?new G(d,o):G(d,o),pbf=require('vt-pbf'),D=__dirname+'/../datos/';
const t=JSON.parse(fs.readFileSync(process.argv[2])),L=JSON.parse(fs.readFileSync(D+'lugares.json')),[Z0,Z1]=[3,9];
const{scale:[sx,sy],translate:[tx,ty]}=t.transform,pts=t.arcs.map(a=>{let x=0,y=0;return a.map(([dx,dy])=>[(x+=dx)*sx+tx,(y+=dy)*sy+ty])});
const anillo=r=>{const o=[];for(const i of r){const a=i<0?pts[~i].slice().reverse():pts[i];for(let j=o.length?1:0;j<a.length;j++)o.push(a[j])}return o};
const M=t.objects.m.geometries.map(g=>({type:'Feature',id:+g.properties.i,properties:{},geometry:{type:g.type,coordinates:g.type==='Polygon'?g.arcs.map(anillo):g.arcs.map(p=>p.map(anillo))}}));
const n=new Uint8Array(pts.length),v=a=>typeof a==='number'?n[a<0?~a:a]++:a.forEach(v);t.objects.m.geometries.forEach(g=>v(g.arcs));
const fc=f=>({type:'FeatureCollection',features:f}),op={maxZoom:Z1,indexMaxZoom:5,tolerance:1.5,extent:2048,buffer:32},fino={...op,tolerance:3,extent:4096,buffer:64};
const LIN=fc(pts.filter((_,i)=>n[i]>1).map(c=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:c}})));
/* los nombres, solo desde el zoom en que pueden salir (ver los pasos de pintar() en app.js) */
const hasta=z=>z<5?3:z<6?4:z<7?6:z<8?7:z<9?8:99;
const NOM=fc(L.ciudades.map(([i,n,,x,y,r,cap])=>({type:'Feature',id:+i,properties:{n,r,cap},geometry:{type:'Point',coordinates:[x,y]}})));
const J=[op,fino].map(o=>({m:vt(fc(M),o),b:vt(LIN,o),c:vt(NOM,{...o,buffer:0})}));
const my=y=>Math.log(Math.tan(Math.PI/4+y*Math.PI/360))*180/Math.PI,ids=[],cajas=[];
for(const f of M){
  const cs=(f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates).map(p=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const[x,y]of p[0]){a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,my(y));d=Math.max(d,my(y))}return[a,b,c,d]}).sort((p,q)=>(q[2]-q[0])*(q[3]-q[1])-(p[2]-p[0])*(p[3]-p[1]));
  let m=cs.shift();for(const c of cs){const l=Math.max(m[2]-m[0],m[3]-m[1]);if(Math.max(c[0]-m[2],m[0]-c[2],c[1]-m[3],m[1]-c[3])<l*.6)m=[Math.min(m[0],c[0]),Math.min(m[1],c[1]),Math.max(m[2],c[2]),Math.max(m[3],c[3])]}
  ids.push(f.id);cajas.push(...m);
}
const T={},trozos=[[],[]],cu={},p=[0,0];
const X=(g,z)=>Math.floor((g+180)/360*2**z),Y=(g,z)=>Math.floor((.5-my(g)/360)*2**z);
for(let z=Z0;z<=Z1;z++)for(let x=X(-18.4,z);x<=X(4.5,z);x++)for(let y=Y(44,z);y<=Y(27.4,z);y++){
  const j=J[+(z>7)],c=j.c.getTile(z,x,y),o={m:j.m.getTile(z,x,y),b:z>5?j.b.getTile(z,x,y):null,c:c&&{...c,features:c.features.filter(f=>f.tags.r<=hasta(z))}};
  for(const k in o)if(!o[k]?.features.length)delete o[k];if(!Object.keys(o).length)continue;
  const g=zlib.gzipSync(Buffer.from(pbf.fromGeojsonVt(o,{version:2,extent:z>7?4096:2048})),{level:9}),k=+(z>6);T[`${z}/${x}/${y}`]=[p[k],g.length];p[k]+=g.length;trozos[k].push(g);cu[z]=(cu[z]||0)+g.length;
}
let h=JSON.stringify({ids,t:T});while((4+Buffer.byteLength(h))%4)h+=' ';const l=Buffer.alloc(4);l.writeUInt32LE(Buffer.byteLength(h));
fs.writeFileSync(D+'municipios-1.bin',Buffer.concat([l,Buffer.from(h),Buffer.from(new Float32Array(cajas).buffer),...trozos[0]]));fs.writeFileSync(D+'municipios-2.bin',Buffer.concat(trozos[1]));
console.log(M.length,'contornos',trozos.flat().length,'teselas; por zoom (kB)',Object.fromEntries(Object.entries(cu).map(([k,v])=>[k,Math.round(v/1e3)])),[1,2].map(i=>fs.statSync(D+`municipios-${i}.bin`).size));
