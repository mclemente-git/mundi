"""Sustituye los límites interiores poco detallados de datos/reg.pkl por fuentes más finas. Escribe datos/reg2.pkl."""
import pickle,json,collections,shapely,pycountry
from shapely.geometry import shape,Polygon,MultiPolygon
from shapely.ops import unary_union
from multiprocessing import Pool
FUENTE={}
for s,l in {'NE':'CN LY GB AR','ADM2':'TM AF PE NA PK BD ET','ADM1':'CF GA CM DJ BJ DO JO IQ TD AL SD BT KR BZ VN EC BG AM BY MN HU GN BA UZ SR NG GE BR US'}.items():
    for k in l.split():FUENTE[k]=s
def poly(g):
    g=g if g.is_valid else g.buffer(0)
    return g if g.geom_type in('Polygon','MultiPolygon') else unary_union([x for x in getattr(g,'geoms',[]) if x.geom_type in('Polygon','MultiPolygon')])
o=[list(r) for r in pickle.load(open('datos/reg.pkl','rb'))]
def leer(k,s):
    if s=='NE':return [f for f in json.load(open('datos/ne_10m_admin_1_states_provinces.geojson'))['features'] if f['properties']['iso_a2']==k and f['geometry']]
    return json.load(open(f'datos/{pycountry.countries.get(alpha_2=k).alpha_3}_{s}.geojson'))['features']
if not any(r[0]=='AR-E' for r in o):
    # geoBoundaries deja Entre Ríos dentro de Buenos Aires
    er=poly(shape(next(f for f in leer('AR','NE') if f['properties']['iso_3166_2']=='AR-E')['geometry']))
    b=next(r for r in o if r[0]=='AR-B');o.append(['AR-E','ARG','Entre Ríos','Entre Ríos',poly(b[4].intersection(er)),True]);b[4]=poly(b[4].difference(er))
def repartir(pais,partes):
    """partes: [i,geom] en orden de prioridad; los huecos van a la vecina con más contacto"""
    usado=Polygon();out=[]
    for i,g in partes:
        g=poly(poly(g.intersection(pais)).difference(usado));usado=unary_union([usado,g]);out.append([i,g])
    resto=poly(pais.difference(usado));add=collections.defaultdict(list)
    for q in getattr(resto,'geoms',[resto]):
        if q.is_empty:continue
        b=q.buffer(1e-5);add[max((b.intersection(g).area if g.intersects(b) else 0,-g.distance(q),i) for i,g in out)[2]].append(q)
    return {i:poly(unary_union([g]+add[i])) for i,g in out}
def uno(k):
    import os
    c=f'datos/c/{k}_{FUENTE[k]}.pkl'
    if os.path.exists(c):return pickle.load(open(c,'rb'))
    R=[(i,r[4]) for i,r in enumerate(o) if r[0][:2]==k];pais=poly(unary_union([g for _,g in R]))
    viejo=[(i,shapely.simplify(g,.001).buffer(0)) for i,g in R];d=collections.defaultdict(list)
    fs=[(poly(shape(f['geometry'])),f['properties']) for f in leer(k,FUENTE[k])]
    for g,p in fs:
        # misma región: la que más se parece; un trozo suelto (nivel 2) va a la que más lo contiene
        t=[(g.intersection(v).area,i,v) for i,v in viejo if g.intersects(v)]
        if not t:continue
        a,i,v=max(t,key=lambda z:(z[0]/z[2].union(g).area if FUENTE[k]!='ADM2' else z[0]))
        d[i].append(g)
    falta=[(i,g) for i,g in R if i not in d]
    n=repartir(pais,falta+[(i,unary_union(v)) for i,v in d.items()])
    r=(k,n,[o[i][0] for i,_ in falta]);pickle.dump(r,open(f'datos/c/{k}_{FUENTE[k]}.pkl','wb'));return r
if __name__=='__main__':
    km=lambda g:round(shapely.transform(g,lambda c:c).area*12364*__import__('math').cos(__import__('math').radians(g.centroid.y)))
    with Pool(4) as p:
        for k,n,f in p.imap_unordered(uno,sorted(FUENTE,key=lambda k:k not in('US','BR','VN','NG','CN'))):
            c=[]
            for i,g in n.items():
                a,b=km(o[i][4]),km(g);o[i][4]=g
                if abs(b/max(a,1)-1)>.1:c.append((o[i][0],a,b))
            print(k,'conserva',f,'cambian',c,flush=True)
    # Bélgica entera: el contorno de partida también era malo
    fs=leer('BE','ADM2');print([f['properties']['shapeName'] for f in fs])
    VL=('Antwerp','West','Oost','East','Limburg','Vlaams','Flemish')
    V,W,B=[],[],[]
    for f in fs:
        n=f['properties']['shapeName'];(B if 'Bru' in n and 'Brabant' not in n else V if any(x in n for x in VL) else W).append(poly(shape(f['geometry'])))
    print(len(V),len(W),len(B));N={'BE-VLG':V,'BE-WALLONNEGEWEST':W,'BE-BRUSSELSHOOFDS':B}
    bel=unary_union(V+W+B)
    for r in o:
        if r[0][:2]=='DE' and r[4].intersects(bel):r[4]=poly(r[4].difference(bel))
    vec=unary_union([r[4] for r in o if r[0][:2] in('NL','DE','LU','FR') and r[4].distance(shape({'type':'Point','coordinates':[4.6,50.6]}))<3])
    for r in o:
        if r[0] in N and N[r[0]]:r[4]=poly(unary_union(N[r[0]]).difference(vec))
    pickle.dump(o,open('datos/reg2.pkl','wb'))
