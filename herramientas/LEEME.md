# Cómo se generan los mapas

Los guiones trabajan en una carpeta aparte con una subcarpeta `datos/`, que no está en el repositorio (ocupa unos 800 MB). Hacen falta Python con `shapely` y `pycountry`, y `mapshaper` en `npm/`.

Descargas en `datos/`: geoBoundaries CGAZ ADM1 (`cgaz1.geojson`), geoBoundaries gbOpen por país (`<ISO3>_ADM1|ADM2|ADM3.geojson`, versión simplificada), Natural Earth 10m (países, países según España, provincias, lagos y poblaciones) y las subdivisiones de CLDR (`cldr_es.xml`, `cldr_en.xml`).

Orden:

1. `prep.py`, `build_a.py`, `build_b.py`: regiones base, correcciones y divisiones al día.
2. `build_c.py`: sustituye los límites interiores toscos por fuentes más finas.
3. `build_d.py`: ajusta las fronteras entre países a Natural Earth.
4. `build_e.py <earth-lands-50m/map.geo.json>`: rehace el contorno de las islas de menos de 12 000 km² con OpenStreetMap (npm `@geo-maps/earth-lands-50m`).
5. `nombres.py`: nombres en español.
6. `final.py`: simplifica, con más detalle cuanto más pequeña es la isla, y escribe `datos/mundo.json`.
7. `meta.py v`, `paises.mjs`, `lugares.py`: comprueba con ciudades y escribe `lugares.json`.

`t2.cjs`, `t3.cjs` y `t4.cjs` son pruebas con Playwright contra `http://localhost:8123`; `icono.cjs` dibuja los iconos de la app; `entrada.cjs` saca de `mundo.json` el mapa ligero del globo de la entrada (`entrada.json`) y hay que repetirlo si cambian los límites de los países. `banderas-regiones.cjs` junta las banderas de regiones, una lámina por país, y `t7.cjs` comprueba la altura en iPhone y `cabe.cjs` que cada sitio elegido cabe en pantalla.

Tras `lugares.py` hay que devolver a mano dos ciudades a su región: Diekirch a `LU-DI` y Victoria a `SC-22`.

## Temas

Cada tema es una entrada de `TEMAS` en `temas.js` (los especiales, con `tipo`, se montan ahí mismo y se colorean en `relleno`, en `app.js`). `miniaturas.cjs` dibuja su miniatura en `iconos/temas/`, que hay que añadir a la lista de `sw.js`. `satelite.py` prepara `fondos/sat/` (NASA Blue Marble, del paquete npm `@freetiler/nasa-bluemarble`) y `banderas-grandes.cjs` y `banderas-regiones.cjs`, las banderas de `iconos/grandes/`, que no se descargan al instalar: se guardan la primera vez que se usa su tema (caché `FONDOS` en `sw.js`).

`diminutos.py` rehace el contorno de Vaticano, Mónaco y Gibraltar directamente sobre `datos/mundo.json`; hay que pasarlo después de `final.py`.
