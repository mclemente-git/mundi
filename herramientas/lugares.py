import json
l=lambda f:json.load(open(f'datos/{f}.json'))
R=l('R');ix={r[0]:i for i,r in enumerate(R)}
json.dump({'paises':l('P2'),'regiones':R,'ciudades':[[c[0],c[1],ix[c[2]],*c[3:]] for c in l('C')]},open('/home/user/mundi/datos/lugares.json','w'),ensure_ascii=False,separators=(',',':'))
