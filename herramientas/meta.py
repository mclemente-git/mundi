import json,pickle,re,math,collections,unicodedata,difflib,sys
import shapely
from shapely.geometry import shape,Point
from shapely.ops import polylabel
from shapely.strtree import STRtree
t=json.load(open('datos/mundo.json'));sx,sy=t['transform']['scale'];tx,ty=t['transform']['translate']
arcs=[]
for a in t['arcs']:
  x=y=0;r=[]
  for dx,dy in a:x+=dx;y+=dy;r.append((x*sx+tx,y*sy+ty))
  arcs.append(r)
print('vertices',sum(map(len,arcs)))
def ring(r):
  o=[]
  for i in r:
    a=arcs[i] if i>=0 else arcs[~i][::-1];o+=a[1 if o else 0:]
  return o
def G(g):
  ps=g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']] if g['type']=='Polygon' else []
  return shapely.make_valid(shapely.MultiPolygon([(ring(p[0]),[ring(h) for h in p[1:]]) for p in ps])) if ps else None
rg={g['properties']['i']:G(g) for g in t['objects']['r']['geometries']}
o=pickle.load(open('datos/reg3.pkl','rb'));nm=json.load(open('nombres.json'));info={x[0]:[x[0],x[1],nm.get(x[0],x[2])]+list(x[3:]) for x in o}
print('perdidas',[(i,info[i][2]) for i in info if not rg.get(i)])
def lab(g):
  ps=[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon']
  if not ps:c=g.representative_point();return [round(c.x,3),round(c.y,3)]
  p=max(ps,key=lambda p:p.area*math.cos(math.radians(p.centroid.y)))
  try:c=polylabel(p,max(p.length/300,.002))
  except Exception:c=p.representative_point()
  return [round(c.x,3),round(c.y,3)]
ids=[i for i in rg if rg[i]];gs=[rg[i] for i in ids];T=STRtree(gs)
def norm(s):
  s=unicodedata.normalize('NFKD',s or '').encode('ascii','ignore').decode().lower()
  return re.sub(r'[^a-z]','',s)
ne=json.load(open('datos/ne_10m_populated_places.geojson'))['features']
C=[];bad=collections.defaultdict(list);tot=collections.Counter();badc=[]
FIX={'KOS':'XK','PSX':'PS'}
for f in ne:
  p=f['properties'];x,y=f['geometry']['coordinates'][:2];pt=Point(x,y)
  h=[ids[j] for j in T.query(pt,predicate='intersects')]
  if not h:
    j=T.nearest(pt)
    if gs[j].distance(pt)>.5:continue
    h=[ids[j]]
  iso=p['ISO_A2'] if p['ISO_A2']!='-99' else h[0][:2]
  if h[0][:2]!=iso and h[0][:2] not in('UA','EH','FI'):
    c=[j for j in T.query(pt.buffer(.25)) if ids[j][:2]==iso]
    if c:
      j=min(c,key=lambda j:gs[j].distance(pt))
      if gs[j].distance(pt)<.25:h=[ids[j]]
  i=h[0];k=i[:2];n=p['NAME_ES'] or p['NAME']
  if p['ISO_A2'] not in(k,'-99') :badc.append((n,p['ISO_A2'],i))
  a=norm(p['ADM1NAME']);tot[k]+=1
  if a and not i.endswith('-0'):
    if max(difflib.SequenceMatcher(None,a,norm(q)).ratio() for q in(info[i][2],info[i][3]))<.6:bad[k].append((n,p['ADM1NAME'],info[i][2]))
  cap=2 if p['FEATURECLA'].startswith('Admin-0 cap') else 1 if 'Admin-1 cap' in p['FEATURECLA'] else 0
  C.append([p['NE_ID'],n,i,round(x,3),round(y,3),p['SCALERANK'],cap,p['POP_MAX']])
print(len(C),'pais distinto',badc)
if len(sys.argv)>1:
  for k in sorted(bad):print(k,len(bad[k]),'/',tot[k],bad[k][:7])
R=[[i,info[i][2]]+lab(rg[i])+[round(math.sqrt(rg[i].area),2)] for i in ids]
json.dump(R,open('datos/R.json','w'),ensure_ascii=False,separators=(',',':'))
C.sort(key=lambda c:(c[5],-c[7]));json.dump([c[:7] for c in C],open('datos/C.json','w'),ensure_ascii=False,separators=(',',':'))
pg={g['properties']['k']:G(g) for g in t['objects']['p']['geometries']}
json.dump({k:lab(g)+[round(math.sqrt(g.area),2),[round(v,2) for v in g.bounds]] for k,g in pg.items()},open('datos/P.json','w'))
ne0={}
