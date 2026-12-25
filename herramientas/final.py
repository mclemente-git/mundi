import pickle,json,math,subprocess,collections
from shapely.geometry import mapping
from shapely.ops import unary_union
import shapely
o=pickle.load(open('datos/reg4.pkl','rb'))
A=lambda p:p.area*math.cos(math.radians(p.centroid.y))*12364
pais=collections.Counter()
for r in o:pais[r[0][:2]]+=sum(A(p) for p in getattr(r[4],'geoms',[r[4]]) if p.geom_type=='Polygon')
fs=[]
def fino(a,t,y): # metros de detalle: cuanto más pequeña es la isla o el país, más fino; menos en costas heladas y países enormes
  if abs(y)>58:return 900 if t>70000 else 300
  if t<32000:
    a=min(a,t);return 60 if a<60 else 100 if a<600 else 180 if a<3000 else 320 if a<12000 else 500
  return 220 if a<60 else 260 if a<600 else 380 if a<3000 else 550 if a<12000 else 900
for i,k,n,src,g,e in o:
  ps=[p for p in(g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon']
  tot=sum(map(A,ps));t=pais[i[:2]];ps.sort(key=A,reverse=True)
  ps=[p for j,p in enumerate(ps) if j==0 or A(p)>(3 if t<1e6 and abs(p.centroid.y)<58 else 8) or A(p)>tot*.02 or t<5000 and A(p)>.25]
  if tot<1:ps=[p for q in ps for p in getattr(q.buffer(.004),'geoms',[q.buffer(.004)])]
  # el tamaño que cuenta es el de la isla entera, no el de su parte de región
  for p in ps:fs.append((i,p,t))
T=shapely.STRtree([p for _,p,_ in fs]);G=[p for _,p,_ in fs];ar=[A(p) for p in G]
padre=list(range(len(G)))
def raiz(a):
  while padre[a]!=a:padre[a]=padre[padre[a]];a=padre[a]
  return a
peq=[j for j,a in enumerate(ar) if a<12000]
P=shapely.STRtree([G[j] for j in peq]);a,b=P.query([G[j] for j in peq],predicate='intersects')
for x,y in zip(a,b):
  if x<y:padre[raiz(peq[x])]=raiz(peq[y])
s=collections.Counter()
for j,a in enumerate(ar):s[raiz(j)]+=a
F=[{'type':'Feature','properties':{'i':i,'k':i[:2],'v':fino(s[raiz(j)] if ar[j]<12000 else 1e9,t,p.centroid.y)},'geometry':mapping(p)} for j,(i,p,t) in enumerate(fs)]
json.dump({'type':'FeatureCollection','features':F},open('datos/r.geojson','w'))
print(subprocess.run('npm/node_modules/.bin/mapshaper datos/r.geojson name=r -clean snap-interval=0.00005 gap-fill-area=1km2 -simplify variable weighted interval=v keep-shapes -dissolve i copy-fields=k -dissolve k name=p + -o datos/mundo.json format=topojson quantization=1000000 target=r,p bbox && ls -la datos/mundo.json && gzip -c datos/mundo.json|wc -c',shell=True,capture_output=True,text=True))
