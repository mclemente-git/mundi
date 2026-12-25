import pickle,json,math,re,subprocess,unicodedata,difflib,collections
import shapely
from shapely.geometry import mapping,MultiPolygon,Point
from shapely.ops import polylabel,unary_union
from shapely.strtree import STRtree
o=pickle.load(open('datos/reg3.pkl','rb'))
import pycountry
ab=json.load(open('datos/ab.json')) if 0 else None
fs=[]
for i,k,n,src,g,e in o:
  ps=[p for p in(g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon']
  A=lambda p:p.area*math.cos(math.radians(p.centroid.y))*12364
  tot=sum(map(A,ps));ps.sort(key=A,reverse=True)
  ps=[p for j,p in enumerate(ps) if j==0 or A(p)>3 or A(p)>tot*.02]
  if tot<1.5:ps=[unary_union([p.buffer(.007) for p in ps])];ps=[p for q in ps for p in getattr(q,'geoms',[q])]
  fs.append({'type':'Feature','properties':{'i':i,'k':i[:2]},'geometry':mapping(MultiPolygon(ps))})
json.dump({'type':'FeatureCollection','features':fs},open('datos/r.geojson','w'))
print(subprocess.run('npm/node_modules/.bin/mapshaper datos/r.geojson name=r -clean snap-interval=0.0001 gap-fill-area=20km2 -simplify weighted interval=900 keep-shapes -dissolve k name=p + -o datos/mundo.json format=topojson quantization=500000 target=r,p bbox && ls -la datos/mundo.json && gzip -c datos/mundo.json|wc -c',shell=True,capture_output=True,text=True))
