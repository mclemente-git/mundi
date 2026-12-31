# Escribe datos/lugares.json: comunidades, provincias, ciudades y pueblos.
# Uso: python3 lugares.py <prov.geojson> <municipalities.json de es-atlas> <cities500.json de geonamescache> <osm1.json> [osm2.json…]
# Los ids de las ciudades (O = nodo de OSM, G = GeoNames) son la clave de lo que el usuario ha marcado: al rehacer la lista no puede desaparecer ni cambiar ninguno.
import json,sys,math,re,os,unicodedata
from shapely.geometry import shape,Point,Polygon
from shapely.ops import polylabel
from shapely.strtree import STRtree
S=lambda s:re.sub(r'[^a-z]','',unicodedata.normalize('NFD',re.sub(r"\b(el|la|los|las|l|els|les|o|a|os|as|de|del|d)\b|'",' ',s.lower())).encode('ascii','ignore').decode())
P={'AN':'Andalucía','AR':'Aragón','AS':'Asturias','IB':'Islas Baleares','CN':'Canarias','CB':'Cantabria','CM':'Castilla-La Mancha','CL':'Castilla y León','CT':'Cataluña','CE':'Ceuta','VC':'Comunidad Valenciana','EX':'Extremadura','GA':'Galicia','RI':'La Rioja','MD':'Comunidad de Madrid','ML':'Melilla','MC':'Región de Murcia','NC':'Navarra','PV':'País Vasco'}
R=dict(x.replace('_',' ').split(':') for x in 'A:Alicante AB:Albacete AL:Almería AV:Ávila B:Barcelona BA:Badajoz BI:Vizcaya BU:Burgos C:La_Coruña CA:Cádiz CC:Cáceres CO:Córdoba CR:Ciudad_Real CS:Castellón CU:Cuenca GC:Las_Palmas GI:Gerona GR:Granada GU:Guadalajara H:Huelva HU:Huesca J:Jaén L:Lérida LE:León LO:La_Rioja LU:Lugo M:Madrid MA:Málaga MU:Murcia NA:Navarra O:Asturias OR:Orense P:Palencia PM:Islas_Baleares PO:Pontevedra S:Cantabria SA:Salamanca SE:Sevilla SG:Segovia SO:Soria SS:Guipúzcoa T:Tarragona TE:Teruel TF:Santa_Cruz_de_Tenerife TO:Toledo V:Valencia VA:Valladolid VI:Álava Z:Zaragoza ZA:Zamora'.split())
ISLA={'MAL':'Mallorca','MEN':'Menorca','IBI':'Ibiza','FOR':'Formentera','TEN':'Tenerife','LPA':'La Palma','GOM':'La Gomera','HIE':'El Hierro','GCA':'Gran Canaria','FUE':'Fuerteventura','LAN':'Lanzarote','GRA':'La Graciosa'};R.update(ISLA)
CAP={'A':'Alicante','C':'La Coruña','CS':'Castellón de la Plana','GCA':'Las Palmas de Gran Canaria','VI':'Vitoria','SS':'San Sebastián','BI':'Bilbao','MAL':'Palma','TEN':'Santa Cruz de Tenerife','NA':'Pamplona','O':'Oviedo','S':'Santander','LO':'Logroño','GI':'Gerona','L':'Lérida','OR':'Ourense'}
CORTO={'Vitoria-Gasteiz':'Vitoria','Castelló de la Plana':'Castellón de la Plana','Palma de Mallorca':'Palma','Donostia':'San Sebastián','Donostia-San Sebastián':'San Sebastián','Donostia / San Sebastián':'San Sebastián','Castellón':'Castellón de la Plana','A Coruña':'La Coruña','Ourense':'Orense','Barakaldo':'Baracaldo','Pamplona/Iruña':'Pamplona'}
# pueblos con encanto que entran aunque sean muy pequeños
BONITOS={S(x) for x in '''Albarracín,Aínsa,Alquézar,Ansó,Beceite,Calaceite,Cantavieja,Mirambel,Puertomingalvo,Rubielos de Mora,Valderrobres,Anento,Sos del Rey Católico,Roda de Isábena,Benasque,Torla-Ordesa,Jaca,Bielsa,Biescas,Loarre,Daroca,Frigiliana,Zahara,Zahara de la Sierra,Grazalema,Setenil de las Bodegas,Vejer de la Frontera,Mojácar,Lucainena de las Torres,Pampaneira,Capileira,Bubión,Trevélez,Júzcar,Genalguacil,Iznájar,Cazorla,Segura de la Sierra,Aracena,Linares de la Sierra,Almonaster la Real,El Rocío,Bolonia,Cudillero,Lastres,Tazones,Taramundi,Llanes,Ribadesella,Cangas de Onís,Covadonga,Bulnes,Luarca,Puerto de Vega,Tapia de Casariego,Valldemossa,Deià,Fornalutx,Sóller,Pollença,Alcúdia,Santanyí,Fornells,Binibeca,Binibèquer Vell,Santillana del Mar,Comillas,San Vicente de la Barquera,Bárcena Mayor,Carmona,Liérganes,Potes,Mogrovejo,Santoña,Suances,La Alberca,Mogarraz,San Martín del Castañar,Miranda del Castañar,Candelario,Ciudad Rodrigo,Pedraza,Maderuelo,Ayllón,Sepúlveda,Riaza,Cuéllar,Frías,Covarrubias,Santo Domingo de Silos,Lerma,Caleruega,Peñaranda de Duero,Poza de la Sal,Orbaneja del Castillo,Puentedey,Castrillo de los Polvazares,Puebla de Sanabria,Peñafiel,Urueña,Calatañazor,El Burgo de Osma,Medinaceli,Vinuesa,Yanguas,Molinaseca,Las Médulas,Peñalba de Santiago,Villafranca del Bierzo,Riaño,Frómista,Aguilar de Campoo,Alcalá del Júcar,Almagro,Campo de Criptana,Consuegra,Belmonte,Alarcón,Atienza,Sigüenza,Brihuega,Pastrana,Hita,Torija,Valverde de los Arroyos,Campillo de Ranas,Cogolludo,Villanueva de los Infantes,San Carlos del Valle,Oropesa,Tembleque,Puerto Lápice,Letur,Liétor,Riópar,Besalú,Cadaqués,Pals,Peratallada,Begur,Calella de Palafrugell,Tossa de Mar,Santa Pau,Castellfollit de la Roca,Rupit,Beget,Ribes de Freser,Queralbs,Llívia,Puigcerdà,Taüll,Arties,Vielha,Bagergue,Garòs,Salardú,Boí,Sort,Esterri d'Àneu,Siurana,Montblanc,Horta de Sant Joan,Miravet,Montclar,Cardona,Mura,Monells,Peníscola,Morella,Vilafamés,Culla,Ares del Maestre,Guadalest,El Castell de Guadalest,Altea,Polop,Tabarca,Nueva Tabarca,Bocairent,Chulilla,Xàtiva,Trujillo,Guadalupe,Hervás,Garganta la Olla,Cuacos de Yuste,Jarandilla de la Vera,Zafra,Olivenza,Robledillo de Gata,Trevejo,Monfragüe,Combarro,O Cebreiro,Allariz,Ribadavia,Mondoñedo,Fisterra,Muros,Muxía,Betanzos,Pontedeume,Cedeira,Ortigueira,Ribadeo,Viveiro,Castro Caldelas,Baiona,Cambados,Caldelas de Tui,Sarria,Portomarín,Ezcaray,San Millán de la Cogolla,Briones,Sajazarra,Haro,Enciso,Patones,Patones de Arriba,Chinchón,Rascafría,Buitrago del Lozoya,Nuevo Baztán,Manzanares el Real,Navacerrada,Cercedilla,Caravaca de la Cruz,Moratalla,Cehegín,Cabo de Palos,Olite,Ujué,Ochagavía,Roncal,Isaba,Artajona,Puente la Reina,Estella,Roncesvalles,Zugarramurdi,Elizondo,Etxalar,Burguete,Hondarribia,Getaria,Zumaia,Mundaka,Lekeitio,Elantxobe,Ea,Bakio,Bermeo,Laguardia,Elciego,Labastida,Santa Pola,Betancuria,Tejeda,Teguise,Yaiza,Haría,Teror,Artenara,Garachico,Masca,La Orotava,Vilaflor,Agulo,Vallehermoso,Hermigua,Valverde,La Restinga,Los Llanos de Aridane,Caleta de Sebo,El Cotillo,Corralejo,San José,Cabo de Gata,Agua Amarga,Castellar de la Frontera,Baños de la Encina,Montefrío,Olvera,Arcos de la Frontera,Ronda,Nerja,Alájar,Espinosa de los Monteros,Oña,Medina de Pomar,Briviesca'''.split(',')}
prov,muni,gn,*osm=sys.argv[1:]
F=[(f['properties']['k'],f['properties']['i'],shape(f['geometry'])) for f in json.load(open(prov))['features']]
gr=[g for _,_,g in F];arbol=STRtree(gr)
def provincia(x,y):
    p=Point(x,y)
    for i in arbol.query(p):
        if gr[i].contains(p):return i
    i=arbol.nearest(p);return i if gr[i].distance(p)<.01 else None
KM=111.32
def ficha(g):
    m=max(getattr(g,'geoms',[g]),key=lambda q:q.area);q=polylabel(m.simplify(.003).buffer(0),.02);A=sum(x.area for x in getattr(g,'geoms',[g]))
    return round(q.x,3),round(q.y,3),round(math.sqrt(A*math.cos(math.radians(q.y))),2)
from shapely.ops import unary_union
pais=[];reg=[]
for k,n in P.items():
    g=unary_union([h.simplify(.002) for c,_,h in F if c==k]);x,y,t=ficha(g.buffer(0));pais.append([k,n,'E',0 if k in('CE','ML') else 1,x,y,t,[round(v,2) for v in g.bounds]])
for c,i,g in F:
    x,y,t=ficha(g);reg.append([i,R.get(i[3:],P[c]),x,y,t])
# municipios: un nombre de GeoNames solo vale si está en el municipio que se llama así (o pegado a él); así no entran barrios
T=json.load(open(muni));(sx,sy),(tx,ty)=T['transform']['scale'],T['transform']['translate'];AR=[]
for a in T['arcs']:
    x=y=0;o=[]
    for d in a:x+=d[0];y+=d[1];o.append((x*sx+tx,y*sy+ty))
    AR.append(o)
ani=lambda r:[q for i in r for q in(AR[i] if i>=0 else AR[~i][::-1])]
MU=[]
for m in T['objects']['municipalities']['geometries']:
    n=(m.get('properties') or {}).get('name')
    if not n or not m.get('arcs'):continue
    g=unary_union([Polygon(ani(p[0])).buffer(0) for p in([m['arcs']] if m['type']=='Polygon' else m['arcs']) if len(ani(p[0]))>3]);s=set()
    for q in re.split(r'/| - ',n):s|={S(q),S(' '.join(reversed(q.split(', '))))}
    if not g.is_empty:MU.append((n,s,g))
am=STRtree([m[2] for m in MU])
def municipio(x,y,s):return any(MU[i][1]&s for i in am.query(Point(x,y).buffer(.02)) if MU[i][2].distance(Point(x,y))<.02)
def en_ciudad(x,y):return any(D(c[2],c[3],x,y)<14 and c[4]>=400000 for c in cerca(x,y))
C=[] # id,nombre,x,y,población,capital
def nom(t):
    n=t.get('name:es') or t['name'];n=CORTO.get(n,n);return CORTO.get(n,n.split('/')[-1].strip())
vistos=set()
for f in osm:
    for e in json.load(open(f))['elements']:
        t=e['tags']
        if e['id'] in vistos or 'name' not in t:continue
        vistos.add(e['id']);po=re.sub(r'\D','',t.get('population','').split('.')[0] if t.get('population','').count('.')==1 and len(t['population'].split('.')[1])<3 else t.get('population',''));po=int(po or 0);i=provincia(e['lon'],e['lat'])
        if i is None:continue
        C.append(['O'+str(e['id']),nom(t),e['lon'],e['lat'],po,i,t['place'],{S(v) for k,v in t.items() if k in('name','name:es','alt_name','official_name','name:ca','name:eu','name:gl','alt_name:es')}|{S(v) for v in t['name'].split('/')}])
celdas={}
def pon(c):celdas.setdefault((int(c[2]*5),int(c[3]*5)),[]).append(c)
for c in C:pon(c)
def cerca(x,y):
    for i in(-1,0,1):
        for j in(-1,0,1):yield from celdas.get((int(x*5)+i,int(y*5)+j),[])
D=lambda a,b,x,y:math.hypot((a-x)*KM*math.cos(math.radians(y)),(b-y)*KM)
for g in json.load(open(gn)).values():
    if g['countrycode']!='ES':continue
    x,y,n=g['longitude'],g['latitude'],g['name'];s={S(q) for q in re.split(r'/| - ',n)}|{S(n)}
    if not municipio(x,y,s) and(not s&BONITOS or en_ciudad(x,y)):continue
    if any((D(c[2],c[3],x,y)<14 and s&c[7]) or D(c[2],c[3],x,y)<.9 for c in cerca(x,y)):continue
    i=provincia(x,y)
    if i is None:continue
    c=['G'+str(g['geonameid']),n.split('/')[-1].strip(),x,y,g['population'],i,'gn',s];C.append(c);pon(c)
# sitios conocidos que no traen las otras listas, puestos a mano
MANO='''Santillana del Mar 43.3893 -4.1085|Olite 42.4817 -1.6505|Rupit 42.0253 2.4655|Guadalest 38.677 -.198|Taüll 42.518 .849|Boí 42.522 .834|Cabo de Palos 37.63 -.695|Covadonga 43.309 -5.055|O Cebreiro 42.708 -7.043|Roncesvalles 43.009 -1.3195|Burguete 42.99 -1.336|Roncal 42.811 -.956|Isaba 42.86 -.923|Peratallada 41.979 3.09|Monells 41.976 2.996|Queralbs 42.349 2.163|Beget 42.32 2.481|Bulnes 43.237 -4.82|Lastres 43.513 -5.269|Tazones 43.541 -5.399|Fornells 40.054 4.131|Binibeca 39.817 4.24|Masca 28.304 -16.84|Vilaflor 28.157 -16.636|Las Médulas 42.46 -6.767|Peñalba de Santiago 42.428 -6.542|Castrillo de los Polvazares 42.465 -6.128|Orbaneja del Castillo 42.834 -3.793|Puentedey 42.979 -3.687|Zahara de los Atunes 36.136 -5.846|Bolonia 36.089 -5.773|Agua Amarga 36.939 -1.935|Salardú 42.707 .902|Arties 42.699 .872|Esterri d'Àneu 42.629 1.123|Roda de Isábena 42.289 .529|Torla-Ordesa 42.627 -.112|Vilafamés 40.115 -.05|Bárcena Mayor 43.145 -4.193|Mogrovejo 43.15 -4.712|Nueva Tabarca 38.166 -.48|Trevejo 40.166 -6.79|Sant Francesc Xavier 38.705 1.428|Es Pujols 38.725 1.456|La Savina 38.733 1.415'''
for q in MANO.split('|'):
    n,y,x=q.rsplit(' ',2);x,y=float(x),float(y);s=S(n)
    if any(s in c[7] and D(c[2],c[3],x,y)<14 for c in cerca(x,y)):print('ya estaba',n);continue
    i=provincia(x,y);print(n,F[i][1] if i is not None else 'FUERA',end='; ')
    if i is not None:c=['M'+s,n,x,y,0,i,'mano',{s}];BONITOS.add(s);C.append(c);pon(c)
# los repetidos dentro de OSM se quedan con el más poblado; y se eligen los que entran
r_isla=lambda i:F[i][1][3:] in ISLA
C.sort(key=lambda c:-c[4]);cu={};sal=[];puesto=[]
caps={}
for i,(k,r,_) in enumerate(F):
    if r[3:] in ISLA and r[3:] not in CAP:continue
    q=r[3:];n=S(CAP.get(q,R.get(q,P[k])));o=[c for c in C if c[5]==i and n in c[7]|{S(c[1])}]
    if not o:print('sin capital',r);continue
    caps[o[0][0]]=2 if q=='M' else 1
for c in C:
    i=c[5];cu[i]=cu.get(i,0)
    if not(c[0] in caps or c[4]>=1000 or c[6] in('city','town') or cu[i]<(8 if r_isla(i) else 25) or c[7]&BONITOS):continue
    if any(o[1]==c[1] and D(o[2],o[3],c[2],c[3])<6 for o in sal):continue
    cu[i]+=1;sal.append(c)
def rango(c):
    p=c[4];k=caps.get(c[0])
    if k==2:return 1
    r=2 if p>=400000 else 3 if p>=150000 else 4 if p>=60000 else 5 if p>=25000 else 6 if p>=10000 else 7 if p>=5000 else 8 if p>=2000 else 9
    if k:r=min(r,4)
    return min(r,7) if c[7]&BONITOS else r
ciu=[[c[0],c[1][0].upper()+c[1][1:],int(c[5]),round(c[2],4),round(c[3],4),rango(c),caps.get(c[0],0)] for c in sal]
ciu.sort(key=lambda c:c[5])
json.dump({'paises':pais,'regiones':reg,'ciudades':ciu},open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','datos','lugares.json'),'w'),ensure_ascii=False,separators=(',',':'))
from collections import Counter
print(len(ciu),Counter(c[5] for c in ciu),Counter(c[0][0] for c in ciu));print({reg[i][1]:n for i,n in sorted(cu.items(),key=lambda q:q[1])})
print([c[1] for c in ciu[:75]]);print([c[1] for c in ciu if c[6]]);print('nuevos G grandes',[(c[1],c[4]) for c in sal if c[0][0]=='G'][:40])
print('faltan',[b for b in BONITOS if not any(b in c[7] for c in sal)])
