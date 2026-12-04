# Comparar rutas de /mapa con Google Maps (herramientas locales, sin commitear)

Solo para revisar a mano: Google se usa para mirar, nunca se copia su trazado.

- `legs.mjs <ROOT> [primerDía] [últimoDía]`: lista los tramos a pie/taxi/bus con su clave de ruta (TSV). Ojo: no pasa `dayStay`; para los tramos de hotel usar `hlegs.mjs`.
- `hlegs.mjs <ROOT>`: tramos de salida/vuelta al hotel; escribe `hfinal/ovNN.js` y la URL de Google de cada uno (ejecutar desde esta carpeta).
- `prep.mjs <ROOT> <n>`: usa `all.tsv` (salida de legs.mjs) y escribe `ov.js` con la ruta guardada del tramo n.
- `overlay.mjs x <foot|car> lat,lng [via…] lat,lng > ov.js`: pide la ruta a OSRM y genera `ov.js`.
- `ov.js` / `hfinal/ovNN.js`: se ejecutan con chrome-devtools `evaluate_script` (sourcePath) en la pestaña de Google Maps ya cargada: dibujan nuestra ruta en rojo discontinuo encima.
- `px.mjs <foot|car> <latCentro> <lngCentro> <zoom> x,y …`: convierte píxeles de una captura 1400×950 de Google (centro y zoom de la URL @lat,lng,zoom) a lat/lng y los ajusta a la red de OSM (OSRM nearest). Sirve para elegir puntos de paso.
- `steps.mjs <foot|car> lat,lng … `: calles por las que pasa la ruta de OSRM.
- `osmway.mjs minLng,minLat,maxLng,maxLat "<regex nombre/ref>"`: vías de OSM de una zona (API de OSM).

Flujo: navegar a la URL de Google del tramo → evaluate_script con ov.js → take_screenshot → si no coincide, px.mjs para puntos de paso → overlay.mjs para probar → añadir `via` en src/data/legOverrides.ts → `pnpm map-routes`.
Para tramos en bus comparar con Google en transporte público (`travelmode=transit`).
