# Costas finas de islas: sustituye el contorno de cada isla de menos de 12 000 km² por el de OpenStreetMap
# (npm @geo-maps/earth-lands-50m, ODbL) y reparte la tierra nueva entre las regiones más cercanas.
import time;t0=time.time()
import json,pickle,math,collections,sys
import numpy as np,shapely
from shapely.geometry import shape,Point,MultiPolygon,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
LIM=12000
def km2(p):return p.area*math.cos(math.radians(p.centroid.y))*12364
def pol(g):return[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>0]
def polis(g):
  if g.is_empty:return[]
  if g.geom_type=='GeometryCollection':return[q for h in g.geoms for q in polis(h)]
  return pol(g)
o=[list(x) for x in pickle.load(open('datos/reg3.pkl','rb'))]
tot={}
for x in o:tot[x[0][:2]]=tot.get(x[0][:2],0)+sum(map(km2,pol(x[4])))
osm=[]
for g in json.load(open(sys.argv[1]))['geometries']:
  for c in(g['coordinates'] if g['type']=='MultiPolygon' else [g['coordinates']]):
    p=shapely.Polygon(c[0],c[1:])
    if abs(km2(p))>LIM*1.3:continue
    p=p if p.is_valid else shapely.make_valid(p)
    osm+=[q for q in polis(p)]
osm=[p for p in osm if km2(p)<LIM*1.3 and p.centroid.y>-60]
print('islas OSM',len(osm),time.time()-t0)
partes=[(i,p) for i,x in enumerate(o) for p in pol(x[4])]
gs=[p for _,p in partes];T=STRtree(gs)
# componentes de tierra: partes que se tocan
padre=list(range(len(gs)))
def raiz(a):
  while padre[a]!=a:padre[a]=padre[padre[a]];a=padre[a]
  return a
ar=[km2(p) for p in gs];peq=[i for i,A in enumerate(ar) if A<LIM];gra=[i for i,A in enumerate(ar) if A>=LIM]
TP=STRtree([gs[i] for i in peq])
a,b=TP.query([gs[i] for i in peq],predicate='dwithin',distance=.0004)
for i,j in zip(a,b):
  if i<j:padre[raiz(peq[i])]=raiz(peq[j])
# las partes grandes se comparan por trozos de contorno, que es mucho más rápido
tr=[];due=[]
for i in gra:
  for l in[gs[i].exterior,*gs[i].interiors]:
    c=shapely.get_coordinates(l)
    for k in range(0,len(c)-1,40):tr.append(shapely.LineString(c[k:k+41]));due.append(i)
a,b=TP.query(tr,predicate='dwithin',distance=.0004)
for i,j in zip(a,b):padre[raiz(due[i])]=raiz(peq[j])
print('partes',len(gs),time.time()-t0)
comp=collections.defaultdict(list)
for i in range(len(gs)):comp[raiz(i)].append(i)
area={c:sum(ar[i] for i in l) for c,l in comp.items()}
de={i:c for c,l in comp.items() for i in l}
asig=collections.defaultdict(list);nuevas=[]
TO=STRtree(osm);_,b=TO.query([gs[i] for i in gra],predicate='intersects');en_grande=set(b.tolist())
TB=STRtree(tr);print('listo',time.time()-t0)
for np_,p in enumerate(osm):
  h=[peq[i] for i in TP.query(p,predicate='intersects')];s=collections.defaultdict(float)
  for i in h:s[de[i]]+=gs[i].intersection(p).area
  if s:
    c=max(s,key=s.get)
    if area[c]<LIM:asig[c].append(p)
    continue
  if np_ in en_grande:continue
  A=km2(p)
  if A<.3:continue
  j=peq[TP.nearest(p)];d=gs[j].distance(p);jj=TB.nearest(p);dd=tr[jj].distance(p)
  if dd<d:j=due[jj];d=dd
  k=o[partes[j][0]][0][:2]
  if area[de[j]]<LIM and d<.02 and A>area[de[j]]*.3:asig[de[j]].append(p)      # misma isla, desplazada
  elif tot[k]<5000 and d<.35 or A>3 and d<.12:nuevas.append((partes[j][0],p))
print('asignadas',len(asig),len(nuevas),time.time()-t0)
fuera=set();mas=collections.defaultdict(list);n=0
def reparte(land,idx):
  rs=sorted({partes[i][0] for i in idx})
  if len(rs)==1:return{rs[0]:land}
  R={r:unary_union([gs[i] for i in idx if partes[i][0]==r]) for r in rs}
  sal={r:[land.intersection(g)] for r,g in R.items()}
  resto=land.difference(unary_union(list(R.values())))
  if not resto.is_empty:
    paso=max(.0008,math.sqrt(land.area)/150);pts=[];own=[]
    for r,g in R.items():
      for q in pol(g):
        l=q.exterior
        for t in np.arange(0,l.length,paso):
          z=l.interpolate(t);pts.append((round(z.x,5)+(r%7)*1e-6,round(z.y,5)));own.append(r)
    u={};[u.setdefault(p,r) for p,r in zip(pts,own)]
    # las celdas se asignan por el punto que contienen; en las divisorias decide la región que lo contiene
    P=list(u);v=shapely.get_parts(shapely.voronoi_polygons(shapely.MultiPoint(P),extend_to=box(*land.buffer(.3).bounds)))
    tv=STRtree(v);pi,vi=tv.query(shapely.points(P),predicate='intersects');cel=collections.defaultdict(list);ya=set()
    for a_,b_ in zip(pi,vi):
      if b_ not in ya:ya.add(b_);cel[u[P[a_]]].append(v[b_])
    for r,c in cel.items():sal[r].append(resto.intersection(unary_union(c)))
  return{r:unary_union([q for g in l for q in polis(g)]) for r,l in sal.items()}
for c,ps in asig.items():
  viejo=area[c];nuevo=sum(map(km2,ps))
  if not .45<nuevo/max(viejo,.5)<2.2 and viejo>30:print('ojo',o[partes[comp[c][0]][0]][:3],round(viejo),round(nuevo))
  if viejo>30 and nuevo<viejo*.45:continue
  r=reparte(unary_union(ps),comp[c]);fuera|=set(comp[c]);n+=1
  for k,g in r.items():mas[k]+=polis(g)
for k,p in nuevas:mas[k].append(p)
print('islas rehechas',n,'nuevas',len(nuevas))
for i,x in enumerate(o):
  ps=[p for j,p in zip(range(len(gs)),[]) ]
sale=collections.defaultdict(list)
for j,(i,p) in enumerate(partes):
  if j not in fuera:sale[i].append(p)
for i,x in enumerate(o):
  ps=sale[i]+mas.get(i,[])
  if not ps:print('se quedaría vacía',x[:3]);ps=pol(x[4])
  x[4]=MultiPolygon(ps)
pickle.dump([tuple(x) for x in o],open('datos/reg4.pkl','wb'))
