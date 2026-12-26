"""Contorno fino de Vaticano, Mónaco y Gibraltar: la rejilla de mundo.json (unos 25 m) los dejaba en 5 o 10 puntos.
   python3 herramientas/diminutos.py <carpeta con VAT.json, MCO.json y GIB.json, de geoBoundaries gbOpen ADM0>
   Cambia los arcos ya existentes, así que los vecinos (Italia, Francia) encajan igual. Los pasos llevan decimales de rejilla."""
import json, re, sys
RUTA = 'datos/mundo.json'
t = json.load(open(RUTA)); (sx, sy), (tx, ty) = t['transform']['scale'], t['transform']['translate']

def puntos(a):
    x = y = 0; o = []
    for dx, dy in t['arcs'][a]: x += dx; y += dy; o.append((x * sx + tx, y * sy + ty))
    return o

def poner(a, pts):
    o = []; px = py = 0
    for x, y in pts:
        X, Y = round((x - tx) / sx, 2), round((y - ty) / sy, 2)
        o.append([round(X - px, 2), round(Y - py, 2)]); px, py = X, Y
    t['arcs'][a] = o

def anillo(f):
    g = json.load(open(f'{sys.argv[1]}/{f}.json'))['features'][0]['geometry']
    return max((p[0] for p in ([g['coordinates']] if g['type'] == 'Polygon' else g['coordinates'])), key=len)[:-1]

def giro(r): return sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))
d2 = lambda a, b: ((a[0] - b[0]) * .74) ** 2 + (a[1] - b[1]) ** 2

for pais, f in (('VA', 'VAT'), ('MC', 'MCO'), ('GI', 'GIB')):
    g = next(g for g in t['objects']['p']['geometries'] if g['properties']['k'] == pais)
    arcos = [i if i >= 0 else ~i for i in map(int, re.findall(r'-?\d+', json.dumps(g['arcs'])))]
    r = anillo(f)
    if len(arcos) == 1:
        if giro(r) * giro(puntos(arcos[0])[:-1]) < 0: r = r[::-1]
        poner(arcos[0], r + r[:1])
    else:  # Mónaco: un arco de tierra y otro de mar con los mismos extremos, que no se mueven
        for a in arcos:
            v = puntos(a); i = min(range(len(r)), key=lambda k: d2(r[k], v[0])); j = min(range(len(r)), key=lambda k: d2(r[k], v[-1]))
            ida = [r[(i + k) % len(r)] for k in range((j - i) % len(r) + 1)]; vuelta = [r[(i - k) % len(r)] for k in range((i - j) % len(r) + 1)]
            m = v[len(v) // 2]
            poner(a, [v[0]] + min(ida, vuelta, key=lambda c: min(d2(p, m) for p in c)) + [v[-1]])
    print(pais, [len(t['arcs'][a]) for a in arcos])
json.dump(t, open(RUTA, 'w'), separators=(',', ':'), ensure_ascii=False)
