"""Coloca cada bandera en su territorio y escribe espana/encajes.js. Uso: python encajes.py (necesita numpy y pillow).
La bandera ocupa todo el territorio, como siempre, pero se mueve (y, si hace falta, se encoge algo) para que el escudo quede dentro.
Hay que repetirlo si cambian los límites o las banderas."""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw
R = os.path.dirname(os.path.abspath(__file__)) + '/../'
# dónde está el dibujo en cada bandera (izquierda, arriba, derecha, abajo; de 0 a 1). Si no sale aquí: un escudo en el centro
CENTRO = (.39, .25, .61, .77)
DIBUJO = {'AN': (.41, .28, .59, .74), 'AR': (.21, .22, .43, .8), 'AS': (.17, .16, .51, .84), 'IB': (.03, .06, .5, .5), 'CB': (.4, .27, .6, .75), 'CM': (.09, .23, .4, .77),
 'CL': (.12, .04, .88, .96), 'CT': (.3, .1, .7, .9), 'VC': (.06, .38, .5, .62), 'VC-V': (.06, .25, .55, .75), 'EX': (.25, .26, .42, .68), 'GA': (.4, .17, .59, .77),
 'MD': (.14, .27, .86, .72), 'MC': (.03, .05, .97, .97), 'PV': (.2, .15, .8, .85), 'AN-CA': (.33, .23, .67, .77), 'AN-CO': (.22, .23, .42, .77), 'AN-H': (.31, .22, .7, .77),
 'AN-MA': (.38, .22, .62, .78), 'AN-SE': (.32, .2, .68, .82), 'AR-HU': (.37, .22, .63, .78), 'AR-TE': (.35, .22, .65, .77), 'CM-TO': (.27, .12, .73, .9), 'CL-LE': (.36, .24, .64, .74),
 'CL-ZA': (.1, .02, .97, .6), 'CL-VA': (.32, .22, .68, .8), 'CL-SG': (.36, .25, .64, .75), 'CT-B': (.32, .22, .68, .79), 'CT-GI': (.34, .25, .66, .78), 'CT-L': (.32, .22, .68, .79),
 'CT-T': (.37, .26, .63, .77), 'VC-A': (.36, .18, .64, .81), 'EX-CC': (.05, .1, .91, .9), 'GA-PO': (.38, .27, .63, .74), 'PV-BI': (.36, .26, .64, .7), 'PV-SS': (.31, .22, .7, .77),
 'CN-TEN': (.3, .25, .7, .75), 'CN-HIE': (.2, .25, .62, .75), 'CN-FUE': (.38, .24, .62, .78), 'CN-LAN': (.38, .26, .62, .75), 'IB-MAL': (.05, .1, .55, .9), 'IB-FOR': (.32, .2, .68, .82),
 'CN-LPA': (.38, .18, .62, .82), 'CN-GOM': (.4, .28, .6, .73), 'IB-MEN': (.18, .26, .47, .7), 'IB-IBI': (.14, .04, .84, .96)}
# dibujos sueltos: tiene que caber cada uno
VARIOS = {'IB-IBI': [(.15, .03, .35, .33), (.64, .03, .84, .33), (.15, .67, .35, .97), (.64, .67, .84, .97)], 'MC': [(.04, .05, .24, .47), (.72, .7, .96, .97)],
 'EX-CC': [(.05, .1, .41, .9), (.6, .1, .91, .9)], 'CM-TO': [(.27, .12, .73, .9), (.17, .32, .26, .88), (.75, .32, .84, .88)], 'CL': [(.15, .04, .35, .47), (.65, .04, .86, .47), (.15, .55, .35, .97), (.65, .55, .86, .97)]}
LISAS = 'NC AN-CO AN-GR AN-H AN-J AN-SE CM-AB CM-CR CM-GU CM-TO CL-AV CL-BU CL-LE CL-P CL-SA CL-SG CL-SO CL-VA CT-T EX-BA MD MC PV-BI PV-SS PV-VI AS ML'.split()  # de un solo color: da igual que sobre sitio alrededor
SIN = {'CN', 'IB', 'CE', 'ML', 'CN-GRA'}   # muy pequeños o de varias islas: van centradas, como en banderas.js

T = json.load(open(R + 'datos/espana.json')); (sx, sy), (tx, ty) = T['transform']['scale'], T['transform']['translate']
def arco(i):
    x = y = 0; o = []
    for a, b in T['arcs'][i if i >= 0 else ~i]: x += a; y += b; o.append((x * sx + tx, y * sy + ty))
    return o if i >= 0 else o[::-1]
mundo = lambda p: (p[0] / 360 + .5, .5 - math.log(math.tan(math.pi / 4 + p[1] * math.pi / 360)) / (2 * math.pi))
def anillo(l):
    o = []
    for i in l: o += arco(i)[1 if o else 0:]
    return [mundo(p) for p in o]
area = lambda o: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(o, o[1:]))) / 2
N = 240
BAND = open(R + 'app.js', encoding='utf8').read().split("const BAND='")[1].split("'")[0].split()
def coloca(id, g):
    ps = [[anillo(a) for a in p] for p in (g['arcs'] if g['type'] == 'MultiPolygon' else [g['arcs']])]
    p = max(ps, key=lambda p: area(p[0])); X, Y = zip(*p[0]); x0, y0, w, h = min(X), min(Y), max(X) - min(X), max(Y) - min(Y)
    u = max(w, h) / N; P = N // 2; im = Image.new('L', (N * 2, N * 2)); d = ImageDraw.Draw(im)
    for i, a in enumerate(p): d.polygon([((x - x0) / u + P, (y - y0) / u + P) for x, y in a], fill=0 if i else 1)
    M = np.asarray(im, dtype=np.int64); S = np.pad(M.cumsum(0).cumsum(1), ((1, 0), (1, 0))); total = S[-1, -1]; cy, cx = [q.mean() for q in np.nonzero(M)]
    def suma(a, b, c, e):
        a, b, c, e = [np.clip(np.rint(q).astype(int), 0, N * 2) for q in (a, b, c, e)]; return S[e, c] - S[b, c] - S[e, a] + S[b, a]
    v = id if id in BAND else id[:2]; k = DIBUJO.get(v, CENTRO); H0 = max(h / u, w / u / (4 / 3) / 1.0); H0 = min(H0, h / u * 1.3); mejor = None; hueco = .1 if v in LISAS else 1.1
    for f in np.arange(1, .3 if v[:3] == 'IB-' else .44, -.04):
        H = H0 * f; W = H * 4 / 3; gx, gy = np.meshgrid(np.arange(P - W * .6, P + w / u, 2), np.arange(P - H * .6, P + h / u, 2))
        E = np.minimum.reduce([suma(gx + q[0] * W, gy + q[1] * H, gx + q[2] * W, gy + q[3] * H) / ((q[2] - q[0]) * (q[3] - q[1]) * W * H) for q in VARIOS.get(v, [k])])
        G = 1 - suma(gx, gy, gx + W, gy + H) / total
        D = np.hypot(gx + (k[0] + k[2]) / 2 * W - cx, gy + (k[1] + k[3]) / 2 * H - cy) / N
        L = 5 * np.maximum(0, .985 - E) + hueco * G + 1.1 * (1 - f) + .5 * D; i = np.unravel_index(L.argmin(), L.shape)
        if mejor is None or L[i] < mejor[0]: mejor = (L[i], f, E[i], G[i], gx[i], gy[i], W, H)
    _, f, E, G, a, b, W, H = mejor; print(f'{id:7}{f:5.2f} dentro {E:.2f} hueco {G:.2f}')
    q = lambda v: round(v * 1e7); r = [(a - P) * u + x0, (b - P) * u + y0, W * u, H * u]
    return [*map(q, r), q(r[0] + (k[0] + k[2]) / 2 * r[2]), q(r[1] + k[3] * r[3])]
sal = {}
for c, k in ('p', 'k'), ('r', 'i'):
    for g in T['objects'][c]['geometries']:
        id = g['properties'][k]
        if id not in SIN: sal[id] = coloca(id, g)
open(R + 'encajes.js', 'w').write('/* Sale de herramientas/encajes.py. Dónde va la bandera de cada lugar (x, y, ancho, alto) y el pie de su escudo (x, y), en diezmillonésimas del mapa */\nexport default' + json.dumps(sal, separators=(',', ':')) + ';\n')
