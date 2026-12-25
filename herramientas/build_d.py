"""Ajusta las fronteras entre países poco detalladas de datos/reg2.pkl a Natural Earth 10m. Escribe datos/reg3.pkl."""
import pickle,json,collections,shapely,math
from shapely.geometry import shape
from shapely.ops import unary_union
from shapely.strtree import STRtree
from multiprocessing import Pool
LISTA=set('KZ CN MN RU BW NA ZA MZ SZ ZW ZM AO SA DZ TN KE TZ UG RW IQ JO SY KW AE MM IN PK AF LY OM YE KP KR AR BO PY CL CO VE PE EC BR GY SR GF BJ TG GH CI BF NE NG ML MR SN GN CF CG CD CM GA GQ SS SD ET SO DJ ER EG TD UZ TM KG TJ IR BD NP BT LA VN KH TH GT BZ MX UY'.split())
NO={frozenset(x.split('-')) for x in('SD-SS','EG-SD','KP-KR')}   # criterios propios o frontera ya buena
A2={'SOL':'SO'}
def poly(g):
    g=g if g.is_valid else g.buffer(0)
    return g if g.geom_type in('Polygon','MultiPolygon') else unary_union([x for x in getattr(g,'geoms',[]) if x.geom_type in('Polygon','MultiPolygon')])
o=[list(r) for r in pickle.load(open('datos/reg2.pkl','rb'))]
NE=collections.defaultdict(list)
for f in json.load(open('datos/ne_10m_admin_0_countries_esp.geojson'))['features']:
    p=f['properties'];k=A2.get(p['ADM0_A3'],p['ISO_A2_EH'])
    if k in LISTA:NE[k]+=[(k,q) for q in getattr(shape(f['geometry']).buffer(0),'geoms',[shape(f['geometry']).buffer(0)])]
NP=[x for v in NE.values() for x in v];TN=STRtree([g for _,g in NP]);TR=STRtree([r[4] for r in o])
km2=lambda g:g.area*12364*math.cos(math.radians(g.centroid.y))
def sale(j):
    r=o[j];k=r[0][:2];out=[];g=r[4]
    if k not in LISTA:return j,g,out,[]
    fuera=[]
    for t in TN.query(g,predicate='intersects'):
        m,q=NP[t]
        if m==k or frozenset((m,k)) in NO:continue
        for x in getattr(poly(g.intersection(q)),'geoms',None) or [poly(g.intersection(q))]:
            if x.is_empty or x.area<1e-8:continue
            if not x.buffer(-.22).is_empty:fuera.append((r[0],m,round(km2(x))));continue
            c=[i for i in TR.query(x.buffer(.05)) if o[i][0][:2]==m and o[i][4].distance(x)<.05]
            if len(c)<2:
                if c:out.append((c[0],x))
                continue
            # varias regiones cerca: cada trozo, para la más próxima
            for d in(.002,.006,.015,.03,.06,.12,.25,.5):
                for i in c:
                    y=poly(x.intersection(o[i][4].intersection(x.buffer(d*1.5)).buffer(d,quad_segs=3)))
                    if not y.is_empty:out.append((i,y));x=poly(x.difference(y))
                if x.is_empty:break
    if out:g=poly(g.difference(unary_union([x for _,x in out])))
    return j,g,out,fuera
def limpiar(o):
    # tiras sueltas y muy finas pegadas a otra región del mismo país: pasan a esa región
    T=STRtree([r[4] for r in o]);mv=[]
    for j,r in enumerate(o):
        ps=list(getattr(r[4],'geoms',[r[4]]))
        if len(ps)<2:continue
        M=max(p.area for p in ps);q=[]
        for p in ps:
            if p.area<M*.05 and p.buffer(-.02).is_empty:
                b=p.buffer(2e-4)
                c=[(p.exterior.intersection(o[i][4].intersection(shapely.box(*b.bounds)).buffer(2e-4)).length,i) for i in T.query(b) if i!=j and o[i][0][:2]==r[0][:2]]
                if c and max(c)[0]>.45*p.exterior.length:mv.append((max(c)[1],p));continue
            q.append(p)
        if len(q)<len(ps):r[4]=shapely.MultiPolygon(q)
    d=collections.defaultdict(list)
    for i,p in mv:d[i].append(p.buffer(1e-6))
    for i,v in d.items():o[i][4]=poly(unary_union([o[i][4]]+v))
    print('tiras recolocadas',len(mv))
if __name__=='__main__':
    add=collections.defaultdict(list);F=[];n=0
    with Pool(4) as p:
        for j,g,out,f in p.imap_unordered(sale,range(len(o)),chunksize=20):
            if out:o[j]=o[j][:4]+[g]+o[j][5:]
            F+=f
            for i,x in out:add[i].append(x);n+=1
    for i,v in add.items():o[i][4]=poly(unary_union([o[i][4]]+[x.buffer(1e-7) for x in v]))
    print(n,'trozos; no tocados por grandes:',F)
    # Kazajistán Oriental arrastra una tira fina junto a Abai
    j=[i for i,r in enumerate(o) if r[0]=='KZ-EASTKAZAKHSTAN'][0];a=[i for i,r in enumerate(o) if r[0]=='KZ-ABAI'][0]
    x=[p for p in o[j][4].difference(o[j][4].buffer(-.06).buffer(.075)).geoms if p.distance(o[a][4])<1e-3 and p.area>.004]
    print('tira KZ',[round(p.area,3) for p in x]);x=unary_union(x).buffer(1e-6)
    o[j][4]=poly(o[j][4].difference(x));o[a][4]=poly(unary_union([o[a][4],x]))
    limpiar(o)
    pickle.dump(o,open('datos/reg3.pkl','wb'))
