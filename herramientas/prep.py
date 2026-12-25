import json,pickle,re,collections,unicodedata,difflib,urllib.request,concurrent.futures as cf
import shapely
from shapely.geometry import shape
G=json.load(open('datos/gb_props.json'))
fs=json.load(open('datos/cgaz1.geojson'))['features']
out=[]
for f in fs:
  g=shapely.from_geojson(json.dumps(f['geometry'])) if 0 else shape(f['geometry'])
  p=f['properties']
  g=shapely.simplify(g,0.0003) if p['shapeGroup'].isdigit() else g
  out.append((p['shapeGroup'],p['shapeName'],p['shapeID'],g))
pickle.dump(out,open('datos/cgaz.pkl','wb'))
for a,n,i,g in out:
  if a.isdigit():print(a,n,round(g.area,3),[round(x,2) for x in g.bounds])
