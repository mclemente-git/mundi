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
R=pickle.load(open('datos/a.pkl','rb'));a2.update({'BES':'BQ'})
# puesta al día con la lista de divisiones de primer nivel de Wikipedia (diciembre de 2026)
def fusion(k,m):
  for n,v in m.items():
    x=[r for r in R if r[0]==k and r[1].strip() in v];assert len(x)==len(v),(k,n,v,[r[1] for r in x])
    for r in x:R[:]=[q for q in R if q is not r]
    R.append([k,n,'',poly(unary_union([r[3] for r in x]))])
def separar(k,origen,nuevas,fuente=None):
  # origen: nombre o parte del nombre de la región de la que salen
  r=[r for r in R if r[0]==k and origen==r[1]] or [r for r in R if r[0]==k and origen in r[1]];assert len(r)==1,(k,origen,[q[1] for q in r]);r=r[0]
  D=collections.defaultdict(list)
  for n,g in fuente or gb(k+'_ADM2'):D[n.strip()].append(g)
  ps=[]
  for n,v in nuevas.items():
    for x in v:assert x in D,(k,x)
    g=poly(r[3].intersection(unary_union([g for x in v for g in D[x]])));assert g.area>.001,(k,n);ps.append((n,g))
  ps.append((r[1],poly(r[3].difference(unary_union([g for _,g in ps]).buffer(1e-9)))))
  # las astillas del recorte vuelven a la vecina con más frontera común
  lim=[]
  for n,g in ps:
    q=sorted(getattr(g,'geoms',[g]),key=lambda p:-p.area);lim.append((n,unary_union([p for i,p in enumerate(q) if i==0 or p.area>.004])))
  for n,g in split(r[3],lim):
    if n==r[1]:r[3]=g
    else:R.append([k,n,'',g])
fusion('VNM',{'Tuyên Quang':['Tuyên Quang','Hà Giang'],'Lào Cai':['Lào Cai','Yên Bái'],'Thái Nguyên':['Thái Nguyên','Bắc Kạn'],'Phú Thọ':['Phú Thọ','Vĩnh Phúc','Hòa Bình'],'Bắc Ninh':['Bắc Ninh','Bắc Giang'],'Hưng Yên':['Hưng Yên','Thái Bình'],
 'Hải Phòng':['Hải Phòng','Hải Dương'],'Ninh Bình':['Ninh Bình','Hà Nam','Nam Định'],'Quảng Trị':['Quảng Trị','Quảng Bình'],'Đà Nẵng':['Đà Nẵng','Quảng Nam'],'Quảng Ngãi':['Quảng Ngãi','Kon Tum'],'Gia Lai':['Gia Lai','Bình Định'],'Khánh Hòa':['Khánh Hòa','Ninh Thuận'],
 'Lâm Đồng':['Lâm Đồng','Đắk Nông','Bình Thuận'],'Đắk Lắk':['Đắk Lắk','Phú Yên'],'Ho Chi Minh':['Ho Chi Minh','Bình Dương','Bà Rịa–Vũng Tàu','Côn Đảo'],'Đồng Nai':['Đồng Nai','Bình Phước'],'Tây Ninh':['Tây Ninh','Long An'],'Cần Thơ':['Cần Thơ','Sóc Trăng','Hậu Giang'],
 'Vĩnh Long':['Vĩnh Long','Bến Tre','Trà Vinh'],'Đồng Tháp':['Đồng Tháp','Tiền Giang'],'Cà Mau':['Cà Mau','Bạc Liêu'],'An Giang':['An Giang','Kiên Giang']})
fusion('BDI',{'Buhumuza':['Cankuzo','Muyinga','Ruyigi'],'Bujumbura':['Bubanza','Bujumbura Mairie','Bujumbura Rural','Cibitoke'],'Burunga':['Bururi','Makamba','Rutana','Rumonge'],'Butanyerera':['Kayanza','Kirundo','Ngozi'],'Gitega':['Gitega','Karuzi','Mwaro','Muramvya']})
kn=[r[1] for r in R if r[0]=='KNA'];nev=[n for n in kn if any(w in n for w in('Charlestown','Figtree','Gingerland','Windward','Lowland'))];assert len(nev)==5,kn
fusion('KNA',{'Nieves':nev,'San Cristóbal':[n for n in kn if n not in nev]})
ir={'Dún Laoghaire–Rathdown':'Dublín','Fingal':'Dublín','South Dublin':'Dublín','Dublin':'Dublín','Laoighis':'Laois','North Tipperary':'Tipperary','South Tipperary':'Tipperary'}
redo('IRL',neparts('IRL',lambda p:ir.get(p['name'],p['name'])))
redo('NER',neparts('NER',lambda p:p['name']))
om={'Al Batnah North':'Al Batinah Norte','Al Batnah South':'Al Batinah Sur','Ash Sharqiyah North':'Ash Sharqiyah Norte','Ash Sharqiyah South':'Ash Sharqiyah Sur','Muscat':'Mascate','Al Wusta':'Al Wusta','Ad Dakhliyah':'Ad Dakhiliyah','Dhofar':'Dhofar','Al Dhahira':'Az Zahirah','Al Buraymi':'Al Buraymi','Musandam':'Musandam'}
redo('OMN',neparts('OMN',lambda p:om[p['name']]))
separar('KAZ','East Kazakhstan',{'Abai':['Abayskiy','Ayagozskiy','Beskaragayskiy','Borodulikhinskiy','Zharminskiy','Kokpektinskiy','Urdzharskiy','Semipalatinskiy']})
separar('KAZ','Almaty Region',{'Jetisu':['Taldyqorghan','Aksuskiy','Alakolskiy','Karatal`skiy','Kerbulakskiy','Koksuskiy','Panfilovskiy','Sarkandskiy']})
separar('KAZ','Karaganda',{'Ulytau':['Ulytauskiy','Zhanaarkinskiy']});separar('KAZ','South Kazakhstan',{'Shymkent':['Shymkent']})
separar('IDN','West Papua',{'Papúa Suroccidental':['Kota Sorong','Sorong','Sorong Selatan','Raja Ampat','Tambrauw','Maybrat']})
separar('IDN',[r[1] for r in R if r[0]=='IDN' and 'Papua' in r[1] and 'West' not in r[1]][0],{'Papúa Meridional':['Merauke','Boven Digoel','Mappi','Asmat'],'Papúa Central':['Nabire','Paniai','Mimika','Puncak Jaya','Puncak','Dogiyai','Intan Jaya','Deiyai'],'Papúa de las Tierras Altas':['Jayawijaya','Pegunungan Bintang','Yahukimo','Tolikara','Yalimo','Mamberamo Tengah','Lanny Jaya','Nduga']})
separar('PHL','Western Visayas',{'Negros A':['Negros Occidental']});separar('PHL','Central Visayas',{'Negros B':['Negros Oriental','Siquijor']});fusion('PHL',{'Isla de Negros':['Negros A','Negros B']})
separar('TZA','Mbeya',{'Songwe':['Ileje','Mbozi','Momba','Songwe','Tunduma']})
separar('IRQ',[r[1] for r in R if r[0]=='IRQ' and 'ulai' in r[1]][0],{'Halabja':['Halabcha']})
separar('SLE','Northern',{'Noroeste':['Kambia','Port Loko']})
separar('MDG','Analanjirofo',{'Ambatosoa':['Mananara-Avaratra','Maroantsetra']});separar('MDG','Vatovavy',{'Fitovinany':['Manakara Atsimo','Vohipeno','Ikongo']})
separar('AGO','Moxico',{'Moxico Este':['Alto Zambeze','Luau','Luacano','Cameia (Lumeje)']});separar('AGO','Luanda',{'Ícolo y Bengo':['Icolo e Bengo','Quissama']})
separar('AGO',[r[1] for r in R if r[0]=='AGO' and 'ubango' in r[1]][0],{'Cuando':['Mavinga','Cuito Cuanavale','Rivungo','Dirico']})
separar('ETH','SNNPR',{'Sidama':['Sidama'],'Etiopía Suroccidental':['Bench Maji','Keffa','Sheka','Dawro','Konta'],'Etiopía Central':['Gurage','Selti','Hadiya','KT','Alaba','Yem']})
for o,m in {'Kayes':{'Nioro':['Nioro','Diema'],'Kita':['Kita']},'Koulikouro':{'Dioïla':['Dioila'],'Nara':['Nara']},'Sikasso':{'Bougouni':['Bougouni','Kolondieba','Yanfolila'],'Koutiala':['Koutiala','Yorosso']},'Mopti':{'Douentza':['Douentza'],'Bandiagara':['Bandiagara','Bankass','Koro']},'Gao':{'Ménaka':['Menaka']}}.items():separar('MLI',o,m)
separar('MLI','Segou',{'San':['San','Tominian']})
nef=lambda k:[(f['properties']['name'],geo(f)) for f in ne1 if f['properties']['adm0_a3']==k]
separar('BFA','Boucle',{'Sourou':['Sourou','Kossi','Nayala']},nef('BFA'));separar('BFA','Est',{'Sirba':['Gnagna','Komondjari'],'Tapoa':['Tapoa']},nef('BFA'));separar('BFA','Sahel',{'Soum':['Soum']},nef('BFA'))
separar('KGZ','Chuy',{'Biskek':['Bishkek']},nef('KGZ'))
mz=min((g for n,g in nef('MOZ') if n=='Maputo'),key=lambda g:g.area);separar('MOZ','Maputo',{'Maputo (ciudad)':['c']},[('c',mz)])
separar('PRK','North Hamgyong',{'Rason':['r']},[('r',[g for n,g in nef('PRK') if n.startswith('Ras')][0])])
# trozos de costa e islas que faltan en geoBoundaries, tomados de Natural Earth
gs=[r[3] for r in R];T=STRtree(gs);add=collections.defaultdict(list);km2=collections.Counter()
for f in ne1:
  p=f['properties'];k=p['adm0_a3']
  if k not in('CHN','ARG','BRA','HKG','SLB','MEX','GRL','MDV','MUS','FJI','CHL','RUS','MDG','PLW','IND','COL','TZA','KIR'):continue
  if k=='RUS' and p['longitude']<135:continue
  if p['name'] in('Paracel Islands','Agaléga'):continue
  g=geo(f);js=T.query(g,predicate='intersects');h=poly(g.difference(shapely.union_all([gs[j] for j in js]))) if len(js) else g
  for q in getattr(h,'geoms',[h]):
    if q.is_empty:continue
    if q.buffer(-.02).is_empty:
      j=T.query(q.buffer(.002),predicate='intersects')
      if len(j) or q.area<1e-4:continue
    c=min((j for j in range(len(R)) if R[j][0]==k),key=lambda j:(round(gs[j].distance(q),3),-gs[j].buffer(.01).intersection(q).area) if gs[j].distance(q)<3 else (99,0))
    if gs[c].distance(q)<3:add[c].append(q);km2[R[c][0],R[c][1]]+=q.area*9000
for c,v in add.items():R[c][3]=poly(unary_union([R[c][3]]+[q.buffer(1e-6) for q in v]))
print('RELLENO',[(a,round(b)) for a,b in km2.most_common(40)])
gib=[r for r in R if r[0]=='GIB'][0][3]
for r in R:
  if r[0]=='ESP' and r[1]=='Andalucía':r[3]=r[3].difference(gib)
# nombres e identificadores
def norm(s):
  s=unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
  s=re.sub(r"\b(province|region|state|district|governorate|municipality|autonomous|uyghur|zhuang|hui|departamento|department|of|the|de|del|la|and|y|provincia|comunidad|comunitat|ciudad|autonoma|principado|foral|autonome|parish|county|prefecture|oblast|distrito|condado|al|ad|as|az|ash|d)\b",' ',s)
  return re.sub(r'[^a-z]+',' ',s).strip()
MAN={('ESP','País Vasco/Euskadi'):'ES-PV',('ESP','Cataluña/Catalunya'):'ES-CT',('ESP','Illes Balears'):'ES-IB',('ESP','Comunitat Valenciana'):'ES-VC',('BEL','Brussels'):'BE-BRU',
 ('CHN','Guangzhou Province'):'CN-GD',('CHN','Ningxia Ningxia Hui Autonomous Region'):'CN-NX',('CHN','Tibet Autonomous Region'):'CN-XZ',('CHN','Inner Mongolia Autonomous Region'):'CN-NM',('CHN','Xinjiang Uyghur Autonomous Region'):'CN-XJ',
 ('CHL','Región de Aysén del Gral.Ibañez del Campo'):'CL-AI',("CHL","Región del Libertador Bernardo O'Higgins"):'CL-LI',('CHL','Región Metropolitana de Santiago'):'CL-RM',('CHL','Región de Magallanes y Antártica Chilena'):'CL-MA',('CHL','Región del Bío-Bío'):'CL-BI',
 ('BEL','Henegouwen'):'BE-WHT',('BEL','Luik'):'BE-WLG',('BEL','Namen'):'BE-WNA',('BEL','Waals-Brabant'):'BE-WBR',('BEL','Luxemburg'):'BE-WLX',('BEL','Limburg'):'BE-VLI',
 ('ZAF','KwaZulu-Natal'):'ZA-KZN',('ZAF','Nothern Cape'):'ZA-NC',('IRN','Tehran'):'IR-23'}
irn=json.load(open('irn.json'))
nom=json.load(open('nombres.json'))  # correcciones a mano: id -> nombre
used={};faltan=[];dudas=[]
pyc={s.code:s.name for s in pycountry.subdivisions}
valid=set(pyc)|{'IT-32'}
porpais=collections.defaultdict(list)
for i in valid:porpais[i[:2]].append(i)
OLD={'IR','MA','NO','GR','KZ','IS','NP'} # en CLDR quedan nombres de códigos antiguos: aquí solo mandan los actuales
bp=collections.defaultdict(list)
for r in R:bp[r[0]].append(r)
strip=re.compile(r"^(Provincia|Condado|Óblast|Distrito|Gobernación|Departamento|Voivodato|Región|Regi[oó]n Autónoma|Municipio|Municipalidad|Estado|República|Principado|Comunidad|Prefectura|Cantón|Parroquia|Ciudad|Krai|Emirato|División|Isla y condado|Wilaya|Raión|Atolón|Comuna|Territorio)( de| del)? (?=(La |El |Los |Las )?[^\Wa-záéíóúñ\d_])")
used={};faltan=[];dudas=[];out=[]
for k in sorted(bp):
  c=a2[k];rs=bp[k];ids=porpais[c];asig={}
  if len(rs)==1:asig[0]=c+'-0'
  else:
    S=[]
    for a,r in enumerate(rs):
      if (k,r[1]) in MAN:asig[a]=MAN[k,r[1]];continue
      for i in ids:
        q=[difflib.SequenceMatcher(None,norm(r[1]),norm(x)).ratio()+(.02 if x.lower()==r[1].lower() else 0) for x in(pyc.get(i),None if c in OLD else cldr['en'].get(i),None if c in OLD else cldr['es'].get(i)) if x]
        S.append((max(q or [0])+(.06 if i==r[2].strip('*') else 0),a,i))
    for sc,a,i in sorted(S,reverse=True):
      if sc>=.84 and a not in asig and i not in asig.values():asig[a]=i
    for a,r in enumerate(rs):
      j=r[2].strip('*')
      if a not in asig and j in ids and j not in asig.values():asig[a]=j;dudas.append((r[1],j,pyc[j]))
  for a,r in enumerate(rs):
    i=asig.get(a)
    if not i:
      i=c+'-'+norm(r[1]).replace(' ','')[:14].upper();faltan.append(i)
    assert i not in used,(i,r[1],used[i])
    used[i]=1;es=None if c in OLD else cldr['es'].get(i)
    n=strip.sub('',re.sub('[²¹³]','',es or r[1]))
    n=re.sub(r"( maakond| Voivodeship| Region| Province| Municipality| novads)$| \((estado|atolón|Singapur|Uganda|Seychelles|provincia|distrito|isla|aymag|Zambia|Jamaica|Fiyi|Cabo Verde|Trinidad y Tobago)\)$|^District of ",'',n)
    if k=='IRN':n=irn.get(r[1],n)
    out.append([i,k,nom.get(i) or n[0].upper()+n[1:],r[1],r[3],bool(es)])
pickle.dump(out,open('datos/reg.pkl','wb'))
print(len(out),len({r[0] for r in R}));
c=collections.Counter((o[1],o[2]) for o in out);print('NOMBRES REPETIDOS',[(o[0],o[2],o[3]) for o in out if c[o[1],o[2]]>1])
print('ID SOBRANTES',[x for x in nom if x not in used])
print('LARGOS',[(o[0],o[2]) for o in out if re.search(r'(Provinc|Region|Distr|Munic|County|Gober|,|\()',o[2])])
for k in('ESP','ITA','IRN','USA','PRT'):print(k,[o[2] for o in out if o[1]==k])
