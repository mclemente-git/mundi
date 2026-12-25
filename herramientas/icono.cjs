const{chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('http://localhost:8123/README.md');
for(const s of[180,192,512,'inicio']){ // inicio: el globo sin fondo, para la pantalla de carga
const u=await p.evaluate(async s=>{
const t=await(await fetch('datos/mundo.json')).json();const{scale:[a,b],translate:[c,d]}=t.transform;const arcs=t.arcs.map(q=>{let x=0,y=0;return q.map(([m,n])=>[(x+=m)*a+c,(y+=n)*b+d])});
const S=1024,cv=document.createElement('canvas');cv.width=cv.height=S;const x=cv.getContext('2d');
const g=x.createLinearGradient(0,0,0,S);g.addColorStop(0,'#3a12a0');g.addColorStop(1,'#1b0548');x.fillStyle=g;if(s!=='inicio')x.fillRect(0,0,S,S);
const R=370,X=512,Y=512,L0=8*Math.PI/180,F=22*Math.PI/180;
x.beginPath();x.arc(X,Y,R,0,7);x.fillStyle='#7fd2fb';x.fill();x.save();x.clip();x.fillStyle='#fff';
const P=([l,f])=>{l=l*Math.PI/180-L0;f*=Math.PI/180;const co=Math.sin(F)*Math.sin(f)+Math.cos(F)*Math.cos(f)*Math.cos(l);let u=Math.cos(f)*Math.sin(l),v=Math.cos(F)*Math.sin(f)-Math.sin(F)*Math.cos(f)*Math.cos(l);if(co<0){const h=Math.hypot(u,v)||1;u/=h;v/=h}return[X+R*u,Y-R*v,co]};
for(const o of t.objects.p.geometries){if(!o.arcs)continue;const ps=o.type=='Polygon'?[o.arcs]:o.arcs;for(const q of ps){const r=[];for(const i of q[0]){const m=i<0?arcs[~i].slice().reverse():arcs[i];r.push(...m)}const w=r.map(P);if(!w.some(z=>z[2]>0))continue;
let ar=0;for(let i=1;i<w.length;i++)ar+=w[i-1][0]*w[i][1]-w[i][0]*w[i-1][1];if(Math.abs(ar)<500)continue;
x.beginPath();w.forEach((z,i)=>i?x.lineTo(z[0],z[1]):x.moveTo(z[0],z[1]));x.fill();x.strokeStyle='#fff';x.lineWidth=3;x.stroke()}}
x.restore();
// chincheta
const px=640,py=300,r=150;x.beginPath();x.arc(px,py,r,Math.PI*.85,Math.PI*.15);x.quadraticCurveTo(px+95,py+175,px,py+300);x.quadraticCurveTo(px-95,py+175,px-r*Math.cos(Math.PI*.15),py+r*Math.sin(Math.PI*.15));x.closePath();x.fillStyle='#b3183a';x.fill();x.strokeStyle='#fff';x.lineWidth=26;x.lineJoin='round';x.stroke();x.beginPath();x.arc(px,py,56,0,7);x.fillStyle='#fff';x.fill();
if(s==='inicio'){const o=document.createElement('canvas');o.width=o.height=528;const y=o.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(cv,122,117,780,780,0,0,528,528);return o.toDataURL('image/webp',.92)}
const o=document.createElement('canvas');o.width=o.height=s;const y=o.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(cv,0,0,s,s);return o.toDataURL('image/png')},s);
fs.writeFileSync(__dirname+(s==='inicio'?'/../iconos/inicio.webp':`/../iconos/mundi-${s}.png`),Buffer.from(u.split(',')[1],'base64'))}
await b.close()})()
