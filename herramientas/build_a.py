import json,re,collections,unicodedata,difflib,pickle
import pycountry,shapely
from shapely.geometry import shape,mapping,MultiPolygon,Polygon
from shapely.ops import unary_union
from shapely.strtree import STRtree
L=lambda p:json.load(open('datos/'+p+'.geojson'))['features']
def geo(f):
  g=shape(f['geometry']);return poly(g if g.is_valid else shapely.make_valid(g))
def poly(g):
  if g.geom_type in('Polygon','MultiPolygon'):return g
  return unary_union([x for x in getattr(g,'geoms',[]) if x.geom_type in('Polygon','MultiPolygon')])
G=json.load(open('datos/gb_props.json'))
cldr={}
for l in('en','es'):
  cldr[l]={}
  for t,n in re.findall(r'<subdivision type="(\w+)"[^>]*>([^<]+)<',open(f'datos/cldr_{l}.xml').read()):
    cldr[l].setdefault(t[:2].upper()+'-'+t[2:].upper(),n.replace('&apos;',"'").replace('&amp;','&'))
a2={c.alpha_3:c.alpha_2 for c in pycountry.countries};a2['XKX']='XK'
isoid={(k,p['shapeID']):p.get('shapeISO') or '' for k,v in G.items() if isinstance(v,list) for p in v}
R=[]  # [pais, nombre, iso, geom]
ZON={'111':('SDN',),'112':('CHN','Xinjiang'),'113':('IND',),'114':('IND','Ladakh'),'115':('SVN',),'116':('CHN','Tibet'),'119':('IND','Uttarakhand'),'120':('BRA',),'121':('IND','Ladakh'),'122':('BEN',),'123':('KOR',),'124':('ISR',),'126':('SAU',),'127':('JPN',)}
sueltas=[]
FUERA={'USA':{'Puerto Rico':'PRI','American Samoa':'ASM','United States Virgin Islands':'VIR','Guam':'GUM','Commonwealth of the Northern Mariana Islands':'MNP'},
 'CHN':{'Hong Kong Special Administrative Region':'HKG','Macau Special Administrative Region':'MAC','Taiwan Province':None}}
for f in L('c200'):
  p=f['properties'];k=p['shapeGroup'];g=geo(f);n=p['shapeName']
  if 'Ã' in n:
    try:n=n.encode('latin1').decode('utf8')
    except Exception:pass
  if k=='117':R.append(['FLK','Islas Malvinas','',g])
  elif k in('118','129'):R.append(['PSE','Franja de Gaza' if k=='118' else 'Cisjordania','',g])
  elif k in('125','128'):pass
  elif k.isdigit():sueltas.append((ZON[k],g))
  elif k=='AUS' and n.startswith('Other'):pass
  elif n in FUERA.get(k,{}):
    if FUERA[k][n]:R.append([FUERA[k][n],n,'',g])
  else:R.append([k,n,isoid.get((k,p['shapeID']),''),g])
# errores de frontera de geoBoundaries CGAZ, corregidos con el contorno oficial del país perjudicado
def ceder(de,a,forma):
  for r in list(R):
    if de(r):
      x=poly(r[3].intersection(forma))
      if x.is_empty or x.area<1e-4:continue
      r[3]=poly(r[3].difference(x))
      for q in getattr(x,'geoms',[x]):
        c=[t for t in R if a(t)];t=min(c,key=lambda t:(round(t[3].distance(q),3),-t[3].buffer(.01).intersection(q).area));t[3]=poly(unary_union([t[3],q.buffer(1e-7)]))
def contorno(n):return poly(unary_union([geo(f) for f in L(n)]))
bel=contorno('BEL_ADM2');svn=contorno('SVN_ADM2')
ceder(lambda r:r[0]in('FRA','LUX'),lambda t:t[0]=='BEL',bel)
ceder(lambda r:r[0]in('ITA','HRV','AUT'),lambda t:t[0]=='SVN',svn)
sik=[geo(f) for f in L('gb/IND') if f['properties']['shapeName']=='Sikkim'][0]
r=[r for r in R if r[1]=='Sikkim'][0]
ceder(lambda q:q is r,lambda t:t[0]=='CHN' and 'Tibet' in t[1],r[3].difference(sik.buffer(.01)))
# subdividir lo que geoBoundaries da demasiado grueso
near=lambda x,ps:min(ps,key=lambda q:q[1].distance(x))
def split(parent,parts):
  """reparte `parent` entre partes: recorta y da los huecos a la vecina con más frontera común"""
  parts=[[n,poly(parent.intersection(g.buffer(0)))] for n,g in parts]
  used=Polygon();o=[]
  for n,g in parts:
    g=poly(g.difference(used));used=used.union(g);o.append([n,g])
  o=[x for x in o if not x[1].is_empty]
  rest=poly(parent.difference(used));add=collections.defaultdict(list)
  for q in getattr(rest,'geoms',[rest]):
    if q.is_empty:continue
    b=q.buffer(1e-5);c=[(b.intersection(g).area if g.intersects(b) else 0,-g.distance(q),i) for i,(n,g) in enumerate(o)]
    add[max(c)[2]].append(q)
  return [[n,poly(unary_union([g]+add[i]))] for i,(n,g) in enumerate(o)]
ne1=L('ne_10m_admin_1_states_provinces')
def neparts(k,key):
  d=collections.defaultdict(list)
  for f in ne1:
    if f['properties']['adm0_a3']==k:
      n=key(f['properties'])
      if n:d[n].append(geo(f))
  return [(n,unary_union(v)) for n,v in d.items()]
def redo(k,parts,only=None):
  global R
  old=[r for r in R if r[0]==k and (only is None or r[1] in only)]
  R=[r for r in R if r not in old]
  for r in old if only else [[k,'','',unary_union([r[3] for r in old])]]:
    for n,g in split(r[3],parts):
      if only and g.area<0.004:continue
      R.append([k,n,'',g])
gb=lambda n:[(f['properties']['shapeName'],geo(f)) for f in L(n)]
redo('ITA',gb('ITA_ADM2'))
grc=dict(zip([n for n,_ in gb('GRC_ADM2')],['Macedonia Oriental y Tracia','Macedonia Central','Macedonia Occidental','Epiro','Tesalia','Grecia Central','Islas Jónicas','Grecia Occidental','Peloponeso','Ática','Egeo Septentrional','Egeo Meridional','Creta','Monte Athos']))
redo('GRC',[(grc[n],g) for n,g in gb('GRC_ADM2')])
sv={'Obalno-kraška':'Litoral-Karst','Pomurska':'Mura','Gorenjska':'Alta Carniola','Goriška':'Gorizia','Podravska':'Drava','Koroška':'Carintia','Savinjska':'Savinja','Spodnjeposavska':'Bajo Sava','Jugovzhodna Slovenija':'Eslovenia Suroriental','Notranjsko-kraška':'Carniola Interior-Karst','Osrednjeslovenska':'Eslovenia Central','Zasavska':'Sava Central'}
redo('SVN',neparts('SVN',lambda p:sv[p['region']]))
az={'Ganja':'Ganyá-Qazaj','Kalbajar':'Kalbajar-Lachín','Nax':'Najicheván','Shaki':'Shaki-Zaqatala','Guba':'Quba-Jachmaz','Aran':'Arán','Lankaran':'Lankarán','Yukhari':'Alto Karabaj','Absheron':'Bakú y Absheron','Daghlig':'Shirván Montañoso'}
redo('AZE',neparts('AZE',lambda p:next(v for a,v in az.items() if p['region'].startswith(a))))
redo('MLT',neparts('MLT',lambda p:'Gozo y Comino' if p['region']=='Gozo' else 'Malta'))
nn=lambda *w:(lambda p:p['name'] if p['name'] in w else None)
nor=dict(neparts('NOR',lambda p:p['name_es']))
def sub(*w):return [(n,nor[n]) for n in w]
redo('NOR',sub('Østfold','Akershus','Buskerud'),['Viken']);redo('NOR',sub('Vestfold','Telemark'),['Vestfold og Telemark']);redo('NOR',sub('Troms','Finnmark'),['Troms og Finnmark'])
mun=unary_union([geo(f) for f in L('NOR_ADM2') if f['properties']['shapeName'] in('Lunner nor','Jevnaker nor')])
ceder(lambda r:r[0]=='NOR' and r[1]!='Akershus',lambda t:t[1]=='Akershus',mun)
pest=[r for r in R if r[0]=='HUN' and r[1]=='Pest'][0];bud=dict(neparts('HUN',lambda p:p['name_es']))['Budapest']
R.append(['HUN','Budapest','HU-BU',poly(pest[3].intersection(bud))]);pest[3]=poly(pest[3].difference(bud))
# fusionar repetidos y zonas en disputa
m={}
for r in R:
  q=(r[0],r[1])
  if q in m:m[q][3]=unary_union([m[q][3],r[3]]);m[q][2]=m[q][2] or r[2]
  else:m[q]=r
R=list(m.values())
for z,g in sueltas:
  c=[r for r in R if r[0]==z[0] and(len(z)<2 or z[1] in unicodedata.normalize('NFKD',r[1]).encode('ascii','ignore').decode())]
  assert c,z
  r=min(c,key=lambda r:(round(r[3].distance(g),3),-r[3].buffer(.01).intersection(g).area));r[3]=poly(unary_union([r[3],g.buffer(1e-6)]))
# territorios que faltan, de Natural Earth
ne0={f['properties']['ADM0_A3']:f for f in L('ne_10m_admin_0_countries')}
have={r[0] for r in R}
SKIP={'SOL','CYN','USG','ESB','CNM','KAS','KAB','WSB','SPI','BRT','UMI','ATC','CSI','PGA','CLP','BJN','SER','SCR','IOA','ALD','BRI','SAH','KOS','SDS','PSX','HMD'}
for k,f in ne0.items():
  if k not in have and k not in SKIP:R.append([k,f['properties']['NAME_ES'],'',geo(f)])
def terr(k,name,test):
  g=[geo(f) for f in ne1 if test(f['properties'])];assert g,k
  R.append([k,name,'',unary_union(g)])
for k,n in [('GLP','Guadeloupe'),('MTQ','Martinique'),('REU','Réunion'),('MYT','Mayotte')]:terr(k,n,lambda p:p['adm0_a3']=='FRA' and p['region']==n)
terr('GUF','Guyana Francesa',lambda p:p['adm0_a3']=='FRA' and p['region'].startswith('Guyane'))
terr('SJM','Svalbard',lambda p:p['adm0_a3']=='NOR' and p['name']=='Svalbard')
for n in('Bonaire','San Eustaquio','Saba'):terr('BES',n,lambda p:p['adm0_a3']=='NLD' and p['name_es']==n)
terr('TKL','Tokelau',lambda p:p['adm0_a3']=='NZL' and p['name_es']=='Tokelau')
ioa=[geo(f) for f in ne1 if f['properties']['adm0_a3']=='IOA'];ioa=[x for g in ioa for x in getattr(g,'geoms',[g])]
R.append(['CXR','Isla de Navidad','',unary_union([x for x in ioa if x.centroid.x>100])]);R.append(['CCK','Islas Cocos','',unary_union([x for x in ioa if x.centroid.x<100])])
a2.update({'BES':'BQ'})
pickle.dump(R,open('datos/a.pkl','wb'))
