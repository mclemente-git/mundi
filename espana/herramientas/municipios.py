# Municipios: escribe muni.geojson (contornos) y la lista de datos/lugares.json. Ver LEEME.md.
# Uso, en dos pasos: python3 municipios.py junta <carpeta con las páginas del WFS del IGN> <ign.geojson>
#   (mapshaper simplifica ign.geojson → simple.geojson) y python3 municipios.py encaja <simple.geojson> <lugares.json con las ciudades de lugares.py> <cities500.json> <muni.geojson>
# El id de un municipio es su código del INE; lo marcado en una ciudad de las versiones anteriores pasa a su municipio («antes»). No puede desaparecer ninguno.
import json,sys,glob,re,math,os,unicodedata
from collections import defaultdict
AQUI=os.path.dirname(os.path.abspath(__file__));D=os.path.join(AQUI,'..','datos')
if sys.argv[1]=='junta':
    v={}
    for f in glob.glob(sys.argv[2]+'/p*.json'):
        for a in json.load(open(f)).get('features',[]):
            p=a['properties'];c=p['nationalCode']
            if p['nationalLevel']['href'].endswith('4thOrder') and a['geometry']:v[c]={'type':'Feature','properties':{'i':c[-5:],'p':c[4:6],'n':p['name']['GeographicalName']['spelling']['SpellingOfName']['text']},'geometry':a['geometry']}
    print(len(v),'unidades;',sum(c[-5:]>='53000' for c in v),'comunidades de montes');json.dump({'type':'FeatureCollection','features':list(v.values())},open(sys.argv[3],'w'),ensure_ascii=False);sys.exit()
import numpy as np,shapely
from shapely import STRtree,set_precision,make_valid
from shapely.geometry import shape,mapping,Polygon,MultiPolygon,Point,box
from shapely.ops import polylabel,unary_union
G=1e-6;S=lambda s:re.sub(r'[^a-z]','',unicodedata.normalize('NFD',re.sub(r"\b(el|la|los|las|l|els|les|o|a|os|as|de|del|d)\b|'",' ',s.lower())).encode('ascii','ignore').decode())
solo=lambda g:MultiPolygon([q for x in getattr(make_valid(g),'geoms',[g]) for q in getattr(x,'geoms',[x]) if q.geom_type=='Polygon' and q.area>0])
T=json.load(open(D+'/espana.json'));(sx,sy),(tx,ty)=T['transform']['scale'],T['transform']['translate'];A=[]
for a in T['arcs']:
    x=y=0;o=[]
    for d in a:x+=d[0];y+=d[1];o.append((x*sx+tx,y*sy+ty))
    A.append(o)
ani=lambda r:[q for k,i in enumerate(r) for q in(A[i] if i>=0 else A[~i][::-1])[1 if k else 0:]]
R={g['properties']['i']:solo(unary_union([Polygon(ani(p[0]),[ani(h) for h in p[1:]]).buffer(0) for p in([g['arcs']] if g['type']=='Polygon' else g['arcs'])])) for g in T['objects']['r']['geometries']}
M=[(f['properties'],solo(shape(f['geometry']))) for f in json.load(open(sys.argv[2]))['features'] if f['geometry']]
# cada municipio, recortado a su provincia del mapa: las dos fuentes difieren en unos metros
kr=list(R);tr=STRtree([R[k] for k in kr]);de=defaultdict(lambda:defaultdict(float));padre={}
for n,(p,g) in enumerate(M):
    q=[(R[kr[i]].intersection(g).area,kr[i]) for i in tr.query(g,'intersects')]
    padre[n]=max(q)[1]if q else None
    for a,k in q:de[p['p']][k]+=a
prov={p:[k for k,a in d.items() if a>max(d.values())*.004 and(a>.9*R[k].area)] for p,d in de.items()};print(prov)
sal={}
for pv,ks in prov.items():
    P=set_precision(solo(unary_union([R[k] for k in ks])),G);shapely.prepare(P);ns=[n for n,(p,g) in enumerate(M) if p['p']==pv];piezas={}
    for n in ns:
        g=set_precision(M[n][1],G);piezas[n]=g if P.contains(g) else set_precision(solo(P.intersection(g)),G)
    falta=[q for q in solo(P.difference(unary_union(list(piezas.values())))).geoms if q.area>1e-11];t=STRtree([piezas[n] for n in ns]);extra=defaultdict(list)
    for q in falta: # lo que queda suelto en el borde se lo lleva el municipio con el que más linda
        c=[(q.boundary.intersection(piezas[ns[i]].buffer(2*G)).length,ns[i]) for i in t.query(q.buffer(.002),'intersects')]
        if not c or max(c)[0]==0:
            i=t.nearest(q);c=[(1,ns[i])]
        extra[max(c)[1]].append(q)
    for n,l in extra.items():piezas[n]=set_precision(solo(unary_union([piezas[n],*l])),G)
    print(pv,len(ns),'sobraba',round(sum(q.area for q in falta)*9500,2),'km2; mayor',round(max([q.area for q in falta],default=0)*9500,2));sal.update(piezas)
# los territorios comunes de varios municipios (53…: Bardenas Reales y otros 80) se quedan, para que no haya huecos en el mapa; Ceuta y Melilla no: son una sola cosa con su municipio
comun=lambda n:M[n][0]['i']>='53000'
sal={n:g for n,g in sal.items() if (M[n][0]['i']<'51000' or '53000'<=M[n][0]['i']<'54000') and not g.is_empty};ns=sorted(sal,key=lambda n:M[n][0]['i']);tm=STRtree([sal[n] if not comun(n) else Point(0,0) for n in ns])
L=json.load(open(sys.argv[3]));reg=[r[0] for r in L['regiones']]
KM=111.32
def en(x,y):
    q=Point(x,y);i=tm.query(q,'intersects');return ns[i[0]] if len(i) else ns[tm.nearest(q)]
antes={};pt=defaultdict(list)
partes=lambda n:{S(q) for x in re.split(r'/| - |-',n) for q in(x,' '.join(reversed(x.split(', '))))}|{S(n)}
viejas={}
for c in L['ciudades']:
    k=reg[c[2]]
    if k.endswith('-0'):antes['c'+c[0]]=k[:2];continue
    # el municipio que se llama igual, aunque el punto caiga justo al otro lado del límite
    n=en(c[3],c[4]);z=Point(c[3],c[4])
    if S(c[1]) not in partes(M[n][0]['n']):n=next((ns[i] for i in tm.query(z.buffer(.03),'intersects') if S(c[1]) in partes(M[ns[i]][0]['n'])),n)
    antes['c'+c[0]]='m'+M[n][0]['i'];pt[n].append((c[5]-(20 if S(c[1]) in partes(M[n][0]['n']) else 0)-(40 if c[6] else 0),c))
pob=defaultdict(int);sitio={}
for g in json.load(open(sys.argv[4])).values():
    if g['countrycode']!='ES':continue
    n=en(g['longitude'],g['latitude'])
    if {S(q) for q in re.split(r'/| - ',g['name'])}&partes(M[n][0]['n']) and g['population']>=pob[n]:pob[n]=g['population'];sitio[n]=(g['longitude'],g['latitude'])
rg=lambda p:2 if p>=400000 else 3 if p>=150000 else 4 if p>=60000 else 5 if p>=25000 else 6 if p>=10000 else 7 if p>=5000 else 8 if p>=2000 else 9
gira=lambda q:re.sub(r'^(.*), (.*)$',lambda m:m[2]+('' if m[2].endswith("'") else ' ')+m[1],q.strip())
# los nombres dobles se enseñan en castellano: va detrás de la barra, menos en Álava y Navarra, donde suele ir delante
DETRAS={S(x) for x in 'Llodio,Salvatierra,Ribera Alta,Abaurrea Alta,Abaurrea Baja,Alsasua,Burguete,Olazagutía,Roncesvalles,Santesteban,Urdax,Valcarlos,Villanueva de Aezkoa,Valle de Arana,Iruña de Oca'.split(',')}
ciu=[];dobles=[]
for n in ns:
    p,g=M[n][0],sal[n];of=p['n'];q=[gira(x) for x in of.split('/')];nombre=q[0] if p['p'] in('01','31') and S(q[-1]) not in DETRAS else q[-1]
    m=min(pt[n],key=lambda c:c[0]) if pt[n] else None
    if m and m[0]<0:m=m[1];nombre=nombre if len(q)>1 else m[1];x,y,r,cap=m[3],m[4],m[5],m[6]
    else:
        cap=0;r=rg(pob[n])
        if n in sitio:x,y=sitio[n]
        else:h=max(g.geoms,key=lambda a:a.area);c=polylabel(h.simplify(.001).buffer(0),.002);x,y=c.x,c.y
    if not g.buffer(1e-4).contains(Point(x,y)):h=max(g.geoms,key=lambda a:a.area);c=h.representative_point();x,y=c.x,c.y
    if comun(n):nombre='Territorio común sin nombre' if re.search(r'\d{5}',of) else of.replace(' (E.L.M.)','');q=[nombre];r=7 if g.area*9300>200 else 9
    nombre=nombre[0].upper()+nombre[1:]
    if len(q)>1:dobles.append((p['i'],of,nombre))
    b=g.bounds;otro=' / '.join(x for x in q if S(x)!=S(nombre))
    ciu.append([p['i'],nombre,reg.index(padre[n]),round(x,4),round(y,4),r,cap]+([otro] if otro else []))
json.dump({'type':'FeatureCollection','features':[{'type':'Feature','properties':{'i':M[n][0]['i']},'geometry':mapping(sal[n])} for n in ns]},open(sys.argv[5],'w'))
L['ciudades']=ciu;L['antes']=antes;json.dump(L,open(D+'/lugares.json','w'),ensure_ascii=False,separators=(',',':'))
print(sum(c[0]<'53000' for c in ciu),'municipios',sum(c[0]>='53000' for c in ciu),'territorios comunes',len(antes),'ciudades de antes');json.dump(dobles,open('/tmp/dobles.json','w'),ensure_ascii=False)
