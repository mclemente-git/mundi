# Teselas de la foto de la Tierra (NASA Blue Marble) para el tema Satélite: fondos/sat/<z>/<x>/<y>.webp, 512 px, zoom 0 a 4.
# Uso: python3 satelite.py <carpeta tiles del paquete npm @freetiler/nasa-bluemarble>   (z/x/y de 256 px)
import sys,os,glob
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
A=sys.argv[1];S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','fondos','sat')
def una(a):
    z,x,y=a;t=Image.new('RGB',(512,512))
    for i in(0,1):
        for j in(0,1):
            t.paste(Image.open(glob.glob(f'{A}/{z+1}/{2*x+i}/{2*y+j}.*')[0]).convert('RGB').resize((256,256)),(256*i,256*j))
    os.makedirs(f'{S}/{z}/{x}',exist_ok=True);t.save(f'{S}/{z}/{x}/{y}.webp',quality=72 if z>2 else 80,method=5)
if __name__=='__main__':
    with ProcessPoolExecutor()as e:list(e.map(una,[(z,x,y)for z in range(5)for x in range(2**z)for y in range(2**z)],chunksize=8))
