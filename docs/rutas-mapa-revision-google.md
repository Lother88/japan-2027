# Revisión de rutas de /mapa contra Google Maps (todo el viaje)

Revisado el 4 de diciembre de 2026. Criterio: cada tramo a pie, en taxi o en bus sigue la ruta que Google Maps propone como **primera opción**, salvo que haya un motivo de peso. Método: nuestra ruta (OSRM sobre OpenStreetMap) dibujada encima del mapa de Google, tramo a tramo. Google solo se usa para comparar. Las rutas de /mapa siguen siendo de OSM y, donde no coincidían, se corrigieron con puntos de paso de OSM (`src/data/legOverrides.ts`), con `alongRoads` (a pie con el trazado de carretera, para calles troncales con aceras que el perfil a pie de OSM excluye) o moviendo el sitio (`src/data/places.ts`).

Los tramos en tren, metro o shinkansen van en línea recta y no entran en esta revisión.

## Resultado

51 tramos: 16 ya coincidían, 26 se corrigieron para seguir la primera opción de Google y 9 siguen distintos con un motivo (tabla de abajo).

Comprobación final (4 de diciembre de 2026, tarde): repasados de nuevo los 45 tramos que deben coincidir con la primera opción de Google, con la ruta definitiva superpuesta. Todos coinciden. Los dos taxis vuelven a mostrar que su primera opción cambia con el tráfico (ahora Google los manda por otras calles, con el mismo tiempo).

## Tramos que siguen distintos, y por qué

| Día | Tramo | Diferencia | Motivo |
|---|---|---|---|
| 9 | Jardines del Este → Marunouchi | Google sale por la puerta norte (2,5 km) | La nuestra sale por Ōtemon (1,6 km), que es la salida real hacia Marunouchi |
| 10 | Takeshita-dōri → Omotesandō | Google va junto a las vías | La visita es recorrer Takeshita-dōri |
| 18 | Kiyomizu-dera → Sannenzaka | Bucle de ~150 m dentro del templo | En OSM falta el enlace entre los dos caminos; el bucle sigue el sentido único de la visita (Okunoin → Otowa). Desde Otowa, igual que Google |
| 18 | Nanzen-ji → Camino del Filósofo | Google va por Shishigatani-dōri | La visita es recorrer el camino |
| 18 | Camino del Filósofo → Ginkaku-ji | Google se sale por la calle de Hōnen-in | Recorrer el camino hasta el final (es la segunda opción de Google) |
| 18 | Taxi Ginkaku-ji → Gion | Google alterna entre Imadegawa-dōri y la ruta del sur, ambas en 18 min | La primera opción de Google cambia con el tráfico del momento |
| 20 | Taxi Fushimi Inari → Kinkaku-ji | Igual que el anterior | La primera opción de Google cambia con el tráfico del momento |
| 27 | Kiyosumi Teien → Museo de Fukagawa | Google sale del jardín por el suroeste | En OSM el jardín no tiene salida por ese lado; la nuestra sale por la esquina noreste. Pendiente de confirmar |
| 27 | Tomioka Hachimangū → Fudōdō | Google rodea por la calle del norte | Google sitúa el destino en una dirección postal de esa calle; la nuestra cruza el recinto hasta el Fudōdō |

Diferencias menores (los mismos ejes, solo cambia el acceso de los últimos metros): taxi de Ueno al hotel (pequeño giro en U al llegar), taxi de la estación de Kioto al hotel, Kōdai-ji → Yasaka (salida del templo), Radio Kaikan → Super Potato (salida del edificio) y museo → parque de la Paz (~30 m).

## Cambios en el código

- `LegOverride.alongRoads` (nuevo): tramo a pie con el trazado del perfil de coche y el tiempo a 5 km/h (perfil de ruta `foot-road`). Se usa en Ōmichō → Higashi Chaya (Hyakumangoku-dōri, nacional 157) y en mercado de Miyagawa → Jinya (puente de la nacional 158).
- Puntos de paso nuevos en los días 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 21, 24, 25 y 26.
- Sitios movidos: museo de la Paz de Hiroshima (lado norte del edificio) y Takayama Jinya (lado norte del recinto).

## Salida y vuelta al hotel (añadido el 4 de diciembre de 2026)

Cada día del mapa empieza en el hotel donde se ha dormido y acaba en el de esa noche (`dayStay` en `src/features/map/dayLegs.ts`), salvo el día 8 (se llega en avión) y el 28 (vuelo a casa). Se añade el hotel solo si el día no empieza o acaba ya en él. El modo de esos tramos sale del itinerario cuando lo dice (taxi a Ueno el 28, taxi a Shin-Osaka el 25, línea Sagano el 19, Keihan desde Shichijō a pie el 20…); si no, del criterio por distancia, con bus urbano en Kanazawa y Takayama y taxi en Kioto el día 18 (decisiones de mapa, anotadas en `legOverrides.ts`).

Los 23 tramos nuevos a pie, en taxi o en bus se compararon con Google Maps (los de bus, con su opción en transporte público). Coinciden, con estas salvedades:

- Hotel de Kanazawa → terminal de autobuses (día 15): la calle junto a las vías que usa Google no está conectada en OSM; la nuestra es la tercera opción de Google (575 frente a 550 m).
- Hotel de Takayama → mercado de Miyagawa (día 16): los últimos 150 m llegan por la calle paralela (el paseo del río no tiene salida al sur en OSM).
- Hotel de Kanazawa → Kenroku-en en bus (día 14): sigue la línea de Google hasta Hirosaka; el último tramo rodea el jardín (unos 400 m) porque en coche no se llega a su centro.
- Dōtonbori → hotel de Osaka (día 21): gira al sur una calle antes que Google.
