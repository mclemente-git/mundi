# Provincias de España desde OpenStreetMap → prov.geojson (lo simplifica mapshaper; ver LEEME.md).
# Uso: python3 limites.py <provincias.json> <mallorca.json> <mallorca50.json> <salida.geojson>
import json,sys,math
from shapely.geometry import LineString,Point,Polygon,MultiPolygon,mapping,shape
from shapely.ops import linemerge,polygonize,substring,unary_union
CCAA={'AN':'AL CA CO GR H J MA SE','AR':'HU TE Z','AS':'O','IB':'PM','CN':'GC TF','CB':'S','CM':'AB CR CU GU TO','CL':'AV BU LE P SA SG SO VA ZA',
 'CT':'B GI L T','CE':'CE','ML':'ML','VC':'A CS V','EX':'BA CC','GA':'C LU OR PO','RI':'LO','MD':'M','MC':'MU','NC':'NA','PV':'BI SS VI'}
# un punto de cada isla y la provincia en la que está
ISLAS={'IB':{'MAL':(3,39.6,'PM'),'MEN':(4.1,39.97,'PM'),'IBI':(1.42,38.99,'PM'),'FOR':(1.46,38.69,'PM')},
 'CN':{'TEN':(-16.57,28.27,'TF'),'LPA':(-17.86,28.68,'TF'),'GOM':(-17.23,28.12,'TF'),'HIE':(-18.0,27.74,'TF'),'GCA':(-15.58,27.95,'GC'),'FUE':(-14.02,28.4,'GC'),'LAN':(-13.63,29.03,'GC'),'GRA':(-13.505,29.25,'GC')}}
DE={p:c for c,l in CCAA.items() for p in l.split()}
linea=lambda g:LineString([(p['lon'],p['lat']) for p in g])
def poli(rel,W,roles):return list(polygonize(unary_union([linea(W[m['ref']]['geometry']) for m in rel['members'] if m['type']=='way' and m['role'] in roles and m['ref'] in W])))
def lee(f):
    d=json.load(open(f))['elements'];return{e['id']:e for e in d if e['type']=='way'},[e for e in d if e['type']=='relation']
def mallorca():
    # el 31-12-2026 a la costa de Mallorca le faltaban en OSM cuatro trozos cerca de Cala Ratjada: se cierran con @geo-maps/earth-lands-50m
    m=[q for q in Q if q['tags'].get('name')=='Mallorca'][0];g=linemerge([linea(V[x['ref']]['geometry']) for x in m['members'] if x['type']=='way'])
    T=[list(x.coords) for x in g.geoms if not x.is_ring and x.length>.03];c=LineString(shape(json.load(open(sys.argv[3]))).exterior.coords);L=c.length
    ruta=T.pop(max(range(len(T)),key=lambda i:len(T[i])))
    def une(a,b): # el trozo corto de costa entre dos puntos
        u,v=c.project(Point(a)),c.project(Point(b))
        if abs(u-v)<L/2:return list(substring(c,u,v).coords)
        r=list(substring(c,max(u,v),L).coords)+list(substring(c,0,min(u,v)).coords);return r if u>v else r[::-1]
    while T:
        f=ruta[-1];i,inv=min(((i,z) for i in range(len(T)) for z in(0,-1)),key=lambda q:math.dist(f,T[q[0]][q[1]]));t=T.pop(i);t=t[::-1] if inv else t
        ruta+=une(f,t[0])[1:-1]+t
    ruta+=une(ruta[-1],ruta[0])[1:-1];p=Polygon(ruta);print('Mallorca',p.is_valid,round(p.area*111.32**2*.77));return p.buffer(0)
W,R=lee(sys.argv[1]);V,Q=lee(sys.argv[2]);o=[]
for r in R:
    k=r['tags']['ISO3166-2'].split('-')[1];p=poli(r,W,('outer',''));h=poli(r,W,('inner',))
    if k=='PM':p.append(mallorca())
    g=unary_union(p)
    if h:g=g.difference(unary_union(h))
    km=111.32**2*math.cos(math.radians(g.centroid.y));gs=[x for x in getattr(g,'geoms',[g]) if x.area*km>.012]
    c=DE[k];i=f'{c}-0' if c in('CE','ML') else f'{c}-{k}'
    if c in ISLAS:
        # Canarias y Baleares van isla por isla: cada islote sigue a la isla más próxima
        pr={n:Point(x,y) for n,(x,y,q) in ISLAS[c].items() if q==k};pz={n:min(gs,key=lambda g:g.distance(t)) for n,t in pr.items()};gr={n:[] for n in pr}
        for g in gs:gr[min(pz,key=lambda n:g.distance(pz[n]))].append(g)
        for n,l in gr.items():print(f'{c}-{n}',len(l),round(sum(x.area for x in l)*km));o.append({'type':'Feature','properties':{'k':c,'i':f'{c}-{n}'},'geometry':mapping(MultiPolygon(l))})
        continue
    print(i,len(gs),round(sum(x.area for x in gs)*km));o.append({'type':'Feature','properties':{'k':c,'i':i},'geometry':mapping(MultiPolygon(gs))})
json.dump({'type':'FeatureCollection','features':o},open(sys.argv[4],'w'))
