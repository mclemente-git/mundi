# Mundi España: cómo se generan el mapa y las imágenes

La app es una copia de Mundi (carpeta de arriba) adaptada a España. Comparte con ella solo `lib/` y `fuentes/`. Base de datos: `mundi-espana`. Cachés: `espana-*` (el service worker de Mundi borra las que empiezan por `mundi-`). En cada cambio hay que subir `VERSION` en `espana/sw.js`, y `PESADOS` si cambian `datos/`, las banderas, `lib/` o `fuentes/`.

Si cambia `lib/` o `fuentes/` por Mundi, hay que subir `PESADOS` también aquí.

## Mapa

1. Provincias: `provincias.overpassql` en Overpass (`provincias.json`, 50 MB) y la relación de la isla de Mallorca con sus vías (`mallorca.json`), porque a la de Baleares le falta esa costa. `mallorca50.json` es el polígono de Mallorca de npm `@geo-maps/earth-lands-50m`. Overpass bloquea por horas si se le insiste: pocas consultas y espaciadas.
2. `limites.py provincias.json mallorca.json mallorca50.json prov.geojson`
3. `mapshaper prov.geojson name=r -simplify weighted interval=15 keep-shapes -clean -dissolve k + name=p -o datos/espana.json format=topojson target=p,r quantization=1000000`
4. `lugares.py prov.geojson <municipalities.json de npm es-atlas> <cities500.json de PyPI geonamescache> <ciudades y pueblos de OSM…>`

Los pueblos de OpenStreetMap (`place=city|town|village` con población) están completos en ciudades y villas y, en los pueblos, solo en parte; el resto sale de GeoNames. Los identificadores de `lugares.json` no pueden cambiar ni desaparecer: los datos guardados dependen de ellos.

En Canarias y Baleares `limites.py` separa isla por isla (`ISLAS`); los ids antiguos `IB-PM`, `CN-GC` y `CN-TF` no se pueden volver a usar (`ANTES` en `app.js`).

Faltan las plazas de soberanía sin población (Chafarinas, peñones). Lo que no está en `BAND` lleva la bandera de su comunidad: La Coruña, que no viene en la colección, y La Graciosa, que no tiene bandera oficial.

## Imágenes

- `icono.cjs`: iconos y láminas de la pantalla de inicio. La animación es la de Mundi.
- `banderas.cjs`: `iconos/banderas.webp` y `iconos/grandes.webp`, en el orden de `BAND` (`app.js`). Comunidades y provincias salen de iso3166-flags; las de las islas, de Wikimedia Commons («Flag of Tenerife.svg», «Flag of Mallorca.svg», «Bandera de Formentera.svg»…), guardadas en la misma carpeta como `ES-TEN.svg`, `ES-MAL.svg`…; La Palma, La Gomera y Gran Canaria, de simbolosdecanarias.proel.net (CC BY-SA, hay que recortarles el marco) y Menorca e Ibiza, de www.fotw.info (metidas en un SVG). Wikimedia corta con 429 si se piden seguidas: de una en una y respetando `Retry-After`.
- `encajes.py`: `encajes.js`, dónde va cada bandera en su territorio (tema Banderas) para que el escudo no salga cortado, y dónde va el nombre. Se repite si cambian los límites o las banderas; el sitio del dibujo en cada bandera está en `DIBUJO`.
- `satelite.py`: `fondos/sat/`, con la tierra de los países vecinos tapada.
- `miniaturas.cjs`: miniaturas de los temas.
