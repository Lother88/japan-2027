/**
 * Tramos del mapa del día (página /mapa) con el modo fijado a mano.
 *
 * Por defecto el modo de un tramo sale de la distancia en línea recta entre las dos paradas
 * (features/map/dayLegs.ts: hasta 1,5 km a pie; más, tren o metro). Aquí solo van los tramos
 * en los que el itinerario (etiquetas de los pasos, `transfer`, notas) dice cómo se hacen. Cada
 * uno lleva al lado el texto del itinerario que lo justifica.
 *
 * Clave: Day.id → índice en `steps` del paso de DESTINO del tramo (el tramo llega a él desde
 * la parada anterior con sitio en el mapa). El tramo que sale del hotel por la mañana se fija
 * por el primer paso del día; el de vuelta al hotel, por la clave 99 (HOTEL_RETURN_STEP de
 * features/map/dayLegs.ts). Modos: `walk` (a pie), `taxi`, `bus` (autobús,
 * lanzadera del hotel o de una excursión; ruta por carretera) y `transit` (tren, metro o
 * shinkansen; en línea recta). `line` nombra la línea o las líneas del tramo. `via` son puntos
 * de paso [lng, lat] sacados de OpenStreetMap (nunca de memoria) para que la ruta vaya por la
 * calle que pide el plan del día; al cambiarlos, `pnpm map-routes`.
 */

import type { LegOverride } from './types'

export const LEG_OVERRIDES: Readonly<Record<number, Readonly<Record<number, LegOverride>>>> = {
  8: {
    // Sensō-ji → hotel (1,5 km), tras el primer día con jet lag: decisión de mapa, a pie. Por
    // Kokusai-dōri y Kasuga-dōri, la primera opción de Google Maps (puntos de paso de OSM).
    99: {
      mode: 'walk',
      via: [
        [139.796307, 35.71166],
        [139.791232, 35.708176],
        [139.786431, 35.707409],
      ],
    },
    // Narita T1 → Keisei Ueno: el `transfer` del paso dice Skyliner
    1: { mode: 'transit', line: 'Keisei Skyliner (Narita T1 → Keisei Ueno)' },
    // Keisei Ueno → hotel: «+ taxi al hotel» (con maletas; ver la cabecera de itinerary.ts).
    // Por Chūō-dōri y Kasuga-dōri, la primera opción de Google Maps: sin el punto de paso
    // (nodo 1041237634 de OSM, en Kasuga-dōri) OSRM iba por Asakusa-dōri.
    2: { mode: 'taxi', via: [[139.7770928, 35.7075611]] },
  },
  9: {
    // Kabuki-za → hotel: línea Hibiya directa de Higashi-ginza a Naka-okachimachi (hotels.ts:
    // «línea Hibiya a Tsukiji»), a unos 10 min a pie del hotel
    99: { mode: 'transit', line: 'Línea Hibiya (Higashi-ginza → Naka-okachimachi)' },
    // Marunouchi → Ginza: por el lado este del Tokyo International Forum y bajo las vías de
    // Yūrakuchō hasta Sotobori-dōri, como la primera opción de Google Maps; sin el punto de
    // paso (camino peatonal de OSM junto al Forum) OSRM se iba ~100 m al este.
    3: { mode: 'walk', via: [[139.764253, 35.675251]] },
  },
  10: {
    // Meiji Jingū → Takeshita-dōri: por el Minami-sandō hasta la estación de Harajuku y por el
    // lado este de las vías, la primera opción de Google Maps; sin los puntos de paso (caminos
    // de OSM: Minami-sandō y la acera junto a la estación) OSRM bajaba junto al museo y daba la
    // vuelta por el sur.
    1: {
      mode: 'walk',
      via: [
        [139.701699, 35.671923],
        [139.702783, 35.670967],
      ],
    },
    // Takeshita-dōri → Omotesandō: la visita es recorrer la calle, así que la ruta va por ella
    // (way 26604007 de OSM) hasta su final en Meiji-dōri y de ahí a Omotesandō. Sin
    // puntos de paso, OSRM iba junto a las vías de la JR. Puntos: un nodo del centro de la
    // calle y el de su extremo este.
    2: {
      mode: 'walk',
      via: [
        [139.704817, 35.671229],
        [139.706705, 35.670208],
      ],
    },
    // Omotesandō → cruce de Shibuya: por Meiji-dōri, la primera opción de Google Maps; sin los
    // puntos de paso (aceras de Meiji-dōri en OSM) OSRM iba por Cat Street.
    4: {
      mode: 'walk',
      via: [
        [139.705329, 35.668355],
        [139.703645, 35.665736],
        [139.702341, 35.662416],
      ],
    },
    // Cruce de Shibuya → Parco: por Kōen-dōri, la primera opción de Google Maps; sin los puntos
    // de paso (aceras de Kōen-dōri en OSM) OSRM iba por Center-gai e Inokashira-dōri.
    5: {
      mode: 'walk',
      via: [
        [139.700931, 35.660589],
        [139.700156, 35.66147],
      ],
    },
    // Parco → Shibuya Sky: de vuelta por Kōen-dōri y junto a la estación, la primera opción de
    // Google Maps; sin los puntos de paso (aceras de OSM) OSRM iba por Center-gai.
    6: {
      mode: 'walk',
      via: [
        [139.700406, 35.661277],
        [139.701666, 35.659809],
      ],
    },
  },
  11: {
    // Hotel → Museo Nacional: por Higashi-Ueno, la estación de Ueno y el parque, la primera opción
    // de Google Maps; sin los puntos de paso (calles de OSM) OSRM subía por Kiyosubashi-dōri.
    0: {
      mode: 'walk',
      via: [
        [139.781779, 35.709769],
        [139.779065, 35.710944],
        [139.777212, 35.711954],
        [139.77582, 35.714301],
        [139.775609, 35.717095],
      ],
    },
    // Museo Nacional → mercado de Tsukiji: paso «Línea Hibiya directa de Ueno a Tsukiji»
    2: { mode: 'transit', line: 'Línea Hibiya (Ueno → Tsukiji)' },
    // Tsukiji Hongwanji → Yanaka Ginza: paso «Línea Hibiya a Ueno y JR a Nippori»
    5: { mode: 'transit', line: 'Línea Hibiya (Tsukiji → Ueno) + JR (Ueno → Nippori)' },
    // Yanaka Ginza → Nezu Jinja: Shinobazu-dōri hasta la altura del santuario, la primera opción
    // de Google Maps; sin los puntos de paso (aceras de OSM) OSRM atajaba por calles del oeste.
    6: {
      mode: 'walk',
      via: [
        [139.762228, 35.721555],
        [139.761183, 35.720963],
      ],
    },
  },
  12: {
    // Hotel → Jōmō-Kōgen: `transfer`, «Equipaje: taxi del hotel a la estación» + Jōetsu Shinkansen
    1: { mode: 'transit', line: 'Taxi a Ueno + Jōetsu Shinkansen (Ueno → Jōmō-Kōgen)' },
    // Jōmō-Kōgen → ryokan: paso «Lanzadera del ryokan (salida Este)»; `transfer`: «… +
    // lanzadera del ryokan»
    // Por la orilla oeste del lago de Fujiwara, la primera opción de Google Maps (25 km); sin los
    // puntos de paso (carretera de OSM al oeste del lago) OSRM lo rodeaba por el este (28 km).
    3: {
      mode: 'bus',
      line: 'Lanzadera del ryokan (salida Este de Jōmō-Kōgen)',
      via: [
        [139.029748, 36.821636],
        [139.048517, 36.83411],
      ],
    },
  },
  13: {
    // Ryokan → hotel de Kanazawa: paso «Lanzadera y trenes a Kanazawa» y su `transfer`
    1: { mode: 'transit', line: 'Lanzadera del ryokan a Jōmō-Kōgen + Jōetsu y Hokuriku Shinkansen' },
    // Higashi Chaya → hotel: hotels.ts, «Higashi Chaya a unos 20 [min a pie]»
    99: { mode: 'walk' },
    // Hotel → Ōmichō: por Kanazawa-ekimae-dōri desde el principio, la primera opción de Google
    // Maps; sin los puntos de paso (aceras de OSM) OSRM bajaba una calle más al oeste.
    2: {
      mode: 'walk',
      via: [
        [136.65134, 36.57933],
        [136.651096, 36.578324],
      ],
    },
    // Ōmichō → Higashi Chaya: por Hyakumangoku-dōri y el puente Hashiba, la primera opción de
    // Google Maps. Es la nacional 157 (trunk en OSM), que el perfil a pie de OSRM deja fuera
    // aunque tiene aceras: sin `alongRoads` iba por Shinmachi, más al norte.
    3: { mode: 'walk', alongRoads: true },
  },
  14: {
    // Hotel → Kenroku-en (2,4 km) y Nishi Chaya → hotel (2,7 km): el itinerario no dice cómo.
    // Decisión de mapa: bus urbano, como Ōmichō → Nishi Chaya (en Kanazawa no hay metro).
    // Comparados con el autobús de Google Maps (transporte público): por Musashi y la nacional
    // 157 (Kōrinbō, Katamachi), con puntos de paso de OSM (ways 901875672 y 304506273…).
    0: {
      mode: 'bus',
      line: 'Bus urbano de Kanazawa',
      via: [
        [136.653187, 36.575047],
        [136.6547332, 36.5701558],
        [136.6536781, 36.5636749],
        [136.656841, 36.561891],
      ],
    },
    99: {
      mode: 'bus',
      line: 'Bus urbano de Kanazawa',
      via: [
        [136.6532036, 36.5609075],
        [136.6547332, 36.5701558],
      ],
    },
    // Kenroku-en → castillo: por el camino del jardín que baja hacia la puerta Ishikawa, la
    // primera opción de Google Maps; sin el punto de paso (camino de OSM) OSRM iba por el este.
    1: { mode: 'walk', via: [[136.661695, 36.563766]] },
    // Castillo → casa Nomura: sale del parque por el suroeste hacia Ōhori-dōri, la primera
    // opción de Google Maps; sin los puntos de paso (caminos de OSM) OSRM salía por el norte.
    2: {
      mode: 'walk',
      via: [
        [136.657304, 36.5645],
        [136.655489, 36.565075],
      ],
    },
    // Ōmichō → Nishi Chaya (1,8 km; en medio, la tarde libre y la colada en el hotel): el
    // itinerario no dice cómo. Decisión de mapa: bus urbano, tras una mañana entera a pie.
    5: { mode: 'bus', line: 'Bus urbano de Kanazawa' },
  },
  16: {
    // Hotel → mercado de Miyagawa: por Hirokōji y Honmachi, la primera opción de Google Maps; los
    // últimos metros llegan por la calle paralela (el paseo del río no tiene salida al sur en OSM)
    0: {
      mode: 'walk',
      via: [
        [137.255448, 36.140721],
        [137.256848, 36.142158],
      ],
    },
    // Hida no Sato → hotel (1,9 km, cuesta abajo): el mismo bus urbano que sube a Hida no Sato
    99: { mode: 'bus', line: 'Bus urbano de Takayama (Hida no Sato → estación)' },
    // Mercado de Miyagawa → Jinya: por la calle del mercado junto al río, el puente de la
    // nacional 158 y Honmachi-dōri, la primera opción de Google Maps. La 158 es trunk en OSM y el
    // perfil a pie no la cruza (rodeaba por el norte): `alongRoads`, con puntos de paso en
    // Honmachi-dōri para no dar la vuelta por el sentido único del final.
    1: {
      mode: 'walk',
      alongRoads: true,
      via: [
        [137.257454, 36.141809],
        [137.257798, 36.140299],
      ],
    },
    // Jinya → Sanmachi: hacia el norte y por el puente de la 462, la primera opción de Google
    // Maps; sin el punto de paso (en el puente, OSM) OSRM cruzaba por el Nakabashi, al sur.
    2: { mode: 'walk', via: [[137.258813, 36.141145]] },
    // Sanmachi → Hida no Sato (2,4 km, cuesta arriba): el itinerario no dice cómo. Decisión de
    // mapa: el bus urbano que sube a Hida no Sato desde la estación.
    3: { mode: 'bus', line: 'Bus urbano de Takayama a Hida no Sato' },
  },
  15: {
    // Sanmachi → hotel: por Hirokōji (la 462), la primera opción de Google Maps
    99: { mode: 'walk', via: [[137.255332, 36.140715]] },
    // Kanazawa → hotel de Takayama: `transfer` en autobús, «Bus Nōhi / Hokutetsu directo desde la
    // salida oeste de la estación de Kanazawa»
    // Puntos de paso por autopista, como el bus real (y Google Maps): sin ellos OSRM cruzaba
    // las montañas por las nacionales 471/41 (132 km). Puntos: la Hokuriku (E8, al este de
    // Kanazawa), la Tōkai-Hokuriku al sur del enlace de Oyabe-Tonami (way 195049597 de OSM),
    // su túnel de Hida (nodo 5486838454) y la Chūbu-Jūkan (E67, way 487465611).
    1: {
      mode: 'bus',
      line: 'Bus Nōhi / Hokutetsu directo (Kanazawa → Takayama)',
      via: [
        [136.79058, 36.60441],
        [136.9030045, 36.5815412],
        [137.0027985, 36.2263029],
        [137.1951615, 36.1451087],
      ],
    },
    // Hotel → sala de las carrozas: hacia el norte por el oeste de la estación y luego junto al
    // río Miyagawa, la primera opción de Google Maps; sin los puntos de paso (calles de OSM)
    // OSRM iba por el este, por Kokubunji-dōri.
    3: {
      mode: 'walk',
      via: [
        [137.254117, 36.144644],
        [137.254635, 36.145231],
        [137.255804, 36.145986],
        [137.256897, 36.147136],
        [137.258619, 36.147806],
      ],
    },
    // Sala de las carrozas → Sanmachi: por el este del templo Betsuin, la primera opción de
    // Google Maps; sin los puntos de paso (calles de OSM) OSRM bajaba por el oeste.
    4: {
      mode: 'walk',
      via: [
        [137.260101, 36.144242],
        [137.260487, 36.142964],
      ],
    },
  },
  17: {
    // Takayama → Shirakawa-go: `transfer` en autobús, «Bus Nōhi desde el centro de autobuses»
    // Por la Chūbu-Jūkan (E67, way 487465611 de OSM) y el túnel de Hida de la Tōkai-Hokuriku
    // (nodo 5486838454), como el bus real: sin ellos OSRM iba por la nacional 360 (60 km).
    1: {
      mode: 'bus',
      line: 'Bus Nōhi (Takayama → Shirakawa-go)',
      via: [
        [137.1951615, 36.1451087],
        [137.0027985, 36.2263029],
      ],
    },
    // Shirakawa-go → Kioto: paso «Bus de vuelta a Takayama · recoger maletas» y `transfer` del
    // tren, «JR Hida (limited express) a Nagoya + Tōkaidō Shinkansen a Kioto»
    3: { mode: 'transit', line: 'Bus Nōhi a Takayama + JR Hida a Nagoya + Tōkaidō Shinkansen a Kioto' },
    // Estación de Kioto → hotel: nota del `transfer`, «Taxi de la estación de Kioto al hotel (Gojō)»
    4: { mode: 'taxi' },
  },
  18: {
    // Hotel → Kiyomizu-dera a las 6:00 (3 km) y Gion → hotel tras 8–10 km a pie: el itinerario
    // no dice cómo. Decisión de mapa: taxi (4 personas; a esa hora no hay buses).
    0: { mode: 'taxi' },
    99: { mode: 'taxi' },
    // Sannenzaka → Kōdai-ji: Ninenzaka abajo, Ichinenzaka y Nene-no-michi, la primera opción de
    // Google Maps; sin los puntos de paso (calles de OSM) OSRM subía por Ishin-no-michi.
    2: {
      mode: 'walk',
      via: [
        [135.780075, 34.999012],
        [135.780144, 34.999722],
        [135.780509, 35.00008],
      ],
    },
    // Kōdai-ji → Yasaka Jinja: Nene-no-michi y la calle que baja hacia Shimogawara, la primera
    // opción de Google Maps; sin el punto de paso (OSM) OSRM giraba una calle antes.
    3: { mode: 'walk', via: [[135.779306, 35.001625]] },
    // Yasaka Jinja → Nanzen-ji (1,6 km en línea recta): nota del día, «Día largo: unos 8–10 km a pie».
    // Por Maruyama, Jingū-michi y la calle de Nanzen-ji, la primera opción de Google Maps; sin
    // los puntos de paso (calles de OSM) OSRM seguía por Sanjō y el túnel del Keage.
    4: {
      mode: 'walk',
      via: [
        [135.783412, 35.010363],
        [135.785592, 35.011057],
        [135.788998, 35.011285],
      ],
    },
    // Nanzen-ji → Camino del Filósofo: el paso es recorrer el camino, y sin puntos de paso OSRM
    // subía por Shishigatani-dōri, la calle paralela. Puntos: dos nodos del tramo sur del camino
    // (ways 593317511 y 196173123 de OSM); el tramo norte ya va por él.
    6: {
      mode: 'walk',
      via: [
        [135.79601, 35.017479],
        [135.793981, 35.020564],
      ],
    },
    // Ginkaku-ji → Gion (3,4 km) al final de un día de 8–10 km a pie: el itinerario no dice
    // cómo. Decisión de mapa: taxi (4 personas, buses de Kioto llenos a esa hora).
    8: { mode: 'taxi' },
  },
  19: {
    // Hotel → Arashiyama: hotels.ts, «JR Tambaguchi a unos 12 min a pie: línea Sagano, directa a
    // Saga-Arashiyama»
    0: { mode: 'transit', line: 'JR Sagano (Tambaguchi → Saga-Arashiyama)' },
    // Nijō → hotel (2 km): decisión de mapa, a pie. Por Inokuma-dōri, la primera opción de Google
    // Maps; sin los puntos de paso (OSM) OSRM bajaba por Horikawa-dōri.
    99: {
      mode: 'walk',
      via: [
        [135.750429, 35.006876],
        [135.75057, 34.999845],
      ],
    },
    // Puente Togetsukyō → Sanjūsangen-dō: paso «Comida en Arashiyama · JR a Kioto»
    4: { mode: 'transit', line: 'JR a Kioto' },
  },
  20: {
    // Hotel → Keihan Shichijō: nota del día, «El hotel (Gojō) queda a unos 27 min a pie de Keihan
    // Shichijō» (o taxi); el mapa, a pie, por Horikawa y Shichijō-dōri, la primera opción de Google
    0: {
      mode: 'walk',
      via: [
        [135.750691, 34.994115],
        [135.752929, 34.990951],
        [135.760172, 34.989322],
      ],
    },
    // Nishiki → hotel (1,7 km): decisión de mapa, a pie, por Shijō-dōri (primera opción de Google)
    99: {
      mode: 'walk',
      via: [
        [135.763275, 35.00365],
        [135.756404, 35.003619],
        [135.75274, 35.000556],
      ],
    },
    // Shichijō → Fushimi Inari: paso «Tren Keihan local desde Shichijō»
    1: { mode: 'transit', line: 'Keihan, tren local desde Shichijō' },
    // Fushimi Inari → Kinkaku-ji: paso «Taxi a Kinkaku-ji (~35–40 min)»
    3: { mode: 'taxi' },
  },
  21: {
    // Hotel → Tō-ji (1,7 km, a las 8:00): decisión de mapa, a pie
    0: { mode: 'walk' },
    // Tō-ji → Namba: `transfer`, «JR Kioto → Osaka + taxi al hotel»
    2: { mode: 'transit', line: 'JR Kioto → Osaka + taxi al hotel' },
    // Namba → Nara: `transfer`, «Kintetsu (Osaka-Namba → Kintetsu-Nara)»
    4: { mode: 'transit', line: 'Kintetsu (Osaka-Namba → Kintetsu-Nara)' },
    // Kōfuku-ji → Tōdai-ji: por el parque, al sur de Kōfuku-ji y junto al Museo Nacional hasta
    // la Nandaimon, la primera opción de Google Maps; sin los puntos de paso (caminos de OSM)
    // OSRM subía a Ōmiya-dōri.
    6: {
      mode: 'walk',
      via: [
        [135.834381, 34.682715],
        [135.8374, 34.68359],
        [135.838995, 34.685015],
      ],
    },
    // Tōdai-ji → Dōtonbori: el mismo `transfer` es de ida y vuelta («~40 min cada sentido»)
    7: { mode: 'transit', line: 'Kintetsu (Kintetsu-Nara → Osaka-Namba)' },
  },
  22: {
    // Hotel → Katsuo-ji: paso «Metro y autobús a Katsuo-ji» y su `transfer`
    1: { mode: 'transit', line: 'Metro Midōsuji a Minoh-Kayano + autobús Hankyu 30 (o taxi)' },
    // Katsuo-ji → Hōzen-ji Yokochō: paso «Vuelta a Namba» y `transfer` de ida y vuelta, «Metro
    // Midōsuji directo a Minoh-Kayano (final de línea) + autobús Hankyu 30 (o taxi)»
    3: { mode: 'transit', line: 'Autobús Hankyu 30 (o taxi) a Minoh-Kayano + metro Midōsuji a Namba' },
  },
  23: {
    // Hotel → Shin-Osaka: hotels.ts, «Línea Midōsuji directa a Shin-Osaka»
    0: { mode: 'transit', line: 'Metro Midōsuji (Namba → Shin-Osaka)' },
    // Hiroshima → hotel: paso «Vuelta a Osaka»
    99: { mode: 'transit', line: 'Sanyō Shinkansen a Shin-Osaka + metro Midōsuji a Namba' },
    // Shin-Osaka → Museo de la Paz: `transfer`, «Sanyō Shinkansen desde Shin-Osaka»
    1: { mode: 'transit', line: 'Sanyō Shinkansen (Shin-Osaka → Hiroshima)' },
  },
  24: {
    // Umeda → hotel: hotels.ts, «Línea Midōsuji directa a … Umeda»
    99: { mode: 'transit', line: 'Metro Midōsuji (Umeda → Namba)' },
    // Kuromon → Den Den Town: por la calle de Kuromon hasta Sakaisuji, la primera opción de
    // Google Maps; sin los puntos de paso (OSM) OSRM salía hacia el oeste por arriba.
    3: {
      mode: 'walk',
      via: [
        [135.507011, 34.665662],
        [135.506567, 34.664604],
      ],
    },
  },
  25: {
    // Hotel → Shin-Osaka: nota del `transfer`, «Taxi del hotel de Namba a Shin-Osaka»
    0: { mode: 'taxi' },
    // Radio Kaikan → Super Potato: por la calle al oeste de Chūō-dōri, la primera opción de
    // Google Maps; sin los puntos de paso (calles de OSM) OSRM subía por Chūō-dōri.
    3: {
      mode: 'walk',
      via: [
        [139.770808, 35.698214],
        [139.770528, 35.698758],
      ],
    },
    // Shin-Osaka → hotel de Asakusa: `transfer`, «Tōkaidō Shinkansen desde Shin-Osaka» y su nota
    // «en Tokio, [taxi] al hotel de Asakusa»
    1: { mode: 'transit', line: 'Tōkaidō Shinkansen (Shin-Osaka → Tokio) + taxi al hotel' },
  },
  26: {
    // Nakamise → Skytree: Nakamise abajo hasta Kaminarimon-dōri y por el puente Azuma, la
    // primera opción de Google Maps; sin el punto de paso (OSM) OSRM salía por el este.
    3: { mode: 'walk', via: [[139.796641, 35.71089]] },
  },
  27: {
    // Fudō-dō → Nakano Broadway: paso «Línea Tōzai directa a Nakano (~35 min)»
    5: { mode: 'transit', line: 'Línea Tōzai directa a Nakano' },
  },
  28: {
    // Hotel → Keisei Ueno: paso «Check-out · taxi a Ueno (~10 min)»
    1: { mode: 'taxi' },
    // Keisei Ueno → Narita T1: `transfer`, «Keisei Skyliner (Keisei Ueno → Narita T1)»
    2: { mode: 'transit', line: 'Keisei Skyliner (Keisei Ueno → Narita T1)' },
  },
}
