# mundi

Mapa de viajes personal: un globo donde marcar los países, regiones y ciudades visitados, con viajes y un pasaporte de estadísticas. Es una página web que se instala en el móvil y funciona sin conexión.

Lo que se marca se guarda solo en el dispositivo (IndexedDB). Este repositorio no contiene datos de viajes.

- `app.js`, `estilo.css`, `index.html`: la app. `almacen.js`: el guardado.
- `sw.js`: uso sin conexión. **Sube `VERSION` en cada cambio**; si no, los móviles no lo reciben. Si cambia algo en `datos/`, `lib/` o `fuentes/`, sube también `PESADOS`.
- `datos/mundo.json`: fronteras de países (`p`) y regiones (`r`) en TopoJSON. `datos/lugares.json`: nombres, puntos y ciudades. No cambies los identificadores: los datos guardados dependen de ellos.
- `herramientas/`: guiones con los que se generaron los mapas.
- `espana/`: **Mundi España**, una app aparte con el mismo diseño y solo el mapa de España (provincias, islas y municipios), en `/mundi/espana/`. Tiene sus propios datos, service worker y versión; ver `espana/herramientas/LEEME.md`.

## Fuentes

- Límites: [geoBoundaries](https://www.geoboundaries.org) (CC BY 4.0) y [Natural Earth](https://www.naturalearthdata.com) (dominio público), puestos al día con la lista de divisiones de primer nivel de Wikipedia.
- Costas de las islas: © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL), a través de [geo-maps](https://github.com/simonepri/geo-maps). `datos/mundo.json` se ofrece por eso bajo la [ODbL](https://opendatacommons.org/licenses/odbl/1-0/).
- Banderas de regiones: [iso3166-flags](https://github.com/amckenna41/iso3166-flags) (MIT, imágenes de Wikimedia Commons) y los escudos de [KGeography](https://invent.kde.org/education/kgeography).
- Nombres en español: Unicode CLDR y Natural Earth.
- Mapa: [MapLibre GL JS](https://maplibre.org) (BSD de 3 cláusulas). Letra: Figtree (OFL). Banderas: [flag-icons](https://github.com/lipis/flag-icons) (MIT), reunidas con `herramientas/banderas.cjs`.
- Tema Satélite: Blue Marble, de [NASA Earth Observatory](https://earthobservatory.nasa.gov), por [FreeTiler.com](https://www.npmjs.com/package/@freetiler/nasa-bluemarble) (MIT).
- Mundi España: términos municipales, © [Instituto Geográfico Nacional](https://www.ign.es) (CC BY 4.0). Límites, costas y buena parte de las ciudades, © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright) (`espana/datos/` se ofrece bajo la [ODbL](https://opendatacommons.org/licenses/odbl/1-0/)); otros pueblos, [GeoNames](https://www.geonames.org) (CC BY 4.0) e Instituto Geográfico Nacional, por [es-atlas](https://github.com/martgnz/es-atlas) (MIT).
