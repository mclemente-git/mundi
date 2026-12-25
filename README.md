# mundi

Mapa de viajes personal: un globo donde marcar los países, regiones y ciudades visitados, con viajes y un pasaporte de estadísticas. Es una página web que se instala en el móvil y funciona sin conexión.

Lo que se marca se guarda solo en el dispositivo (IndexedDB). Este repositorio no contiene datos de viajes.

- `app.js`, `estilo.css`, `index.html`: la app. `almacen.js`: el guardado.
- `sw.js`: uso sin conexión. **Sube `VERSION` en cada cambio**; si no, los móviles no lo reciben. Si cambia algo en `datos/`, `lib/` o `fuentes/`, sube también `PESADOS`.
- `datos/mundo.json`: fronteras de países (`p`) y regiones (`r`) en TopoJSON. `datos/lugares.json`: nombres, puntos y ciudades. No cambies los identificadores: los datos guardados dependen de ellos.
- `herramientas/`: guiones con los que se generaron los mapas.

## Fuentes

- Límites: [geoBoundaries](https://www.geoboundaries.org) (CC BY 4.0) y [Natural Earth](https://www.naturalearthdata.com) (dominio público), puestos al día con la lista de divisiones de primer nivel de Wikipedia.
- Nombres en español: Unicode CLDR y Natural Earth.
- Mapa: [MapLibre GL JS](https://maplibre.org) (BSD de 3 cláusulas). Letra: Figtree (OFL). Banderas: [flag-icons](https://github.com/lipis/flag-icons) (MIT), reunidas con `herramientas/banderas.cjs`.
