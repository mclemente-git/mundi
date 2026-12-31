# Teselas de la foto de satélite (NASA Blue Marble) para el tema Satélite: fondos/sat/<z>/<x>/<y>.webp, 512 px, zoom 2 a 6, solo alrededor de España.
# La tierra de los países vecinos se tapa con el color del mar, para que se vea solo España.
# Uso: python3 satelite.py <carpeta tiles de @freetiler/nasa-bluemarble> <map.geo.json de @geo-maps/earth-lands-50m> <prov.geojson>
import sys,os,glob,json,math
from PIL import Image,ImageDraw,ImageFilter
from shapely.geometry import shape,box,Polygon
from shapely.ops import unary_union
A,T,PR=sys.argv[1:];S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','fondos','sat')
CAJA=(-24,22,10,50)
g=json.load(open(T));P=g['coordinates'] if 'coordinates' in g else [c for x in(g.get('geometries') or [f['geometry'] for f in g['features']]) for c in(x['coordinates'] if x['type']=='MultiPolygon' else [x['coordinates']])]
esp=unary_union([shape(f['geometry']).simplify(.002).buffer(.012) for f in json.load(open(PR))['features']])
zona=box(-60,0,60,75);otros=[]
for c in P:
    xs=[q[0] for q in c[0]];ys=[q[1] for q in c[0]]
    if max(xs)<-60 or min(xs)>60 or max(ys)<0 or min(ys)>75:continue
    q=Polygon(c[0]).simplify(.004).buffer(.01).intersection(zona)
    if not q.is_empty:otros.append(q)
otros=unary_union(otros).difference(esp)
def px(x,y,z):n=512*2**z;return(x+180)/360*n,(.5-math.log(math.tan(math.pi/4+math.radians(y)/2))/(2*math.pi))*n
MAR=(20,56,98);n=0
for z in range(2,7):
    a,b=px(CAJA[0],CAJA[3],z);c,d=px(CAJA[2],CAJA[1],z)
    for X in range(int(a//512),int(c//512)+1):
        for Y in range(int(b//512),int(d//512)+1):
            t=Image.new('RGB',(512,512))
            for i in(0,1):
                for j in(0,1):t.paste(Image.open(glob.glob(f'{A}/{z+1}/{2*X+i}/{2*Y+j}.*')[0]).convert('RGB').resize((256,256)),(256*i,256*j))
            m=Image.new('L',(512,512));D=ImageDraw.Draw(m)
            for q in getattr(otros,'geoms',[otros]):
                x0,y0,x1,y1=q.bounds;u=px(x0,y1,z);v=px(x1,y0,z)
                if v[0]<X*512-9 or u[0]>X*512+521 or v[1]<Y*512-9 or u[1]>Y*512+521:continue
                f=lambda r:[(lambda p:(p[0]-X*512,p[1]-Y*512))(px(*k,z)) for k in r.coords]
                D.polygon(f(q.exterior),fill=255)
                for h in q.interiors:D.polygon(f(h),fill=0)
            t=Image.composite(Image.new('RGB',(512,512),MAR),t,m.filter(ImageFilter.GaussianBlur(1.5)))
            os.makedirs(f'{S}/{z}/{X}',exist_ok=True);t.save(f'{S}/{z}/{X}/{Y}.webp',quality=78,method=5);n+=1
print(n)
