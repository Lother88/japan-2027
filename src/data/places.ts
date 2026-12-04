/**
 * Coordenadas de los sitios del mapa del día (página /mapa), por el texto exacto de
 * `Step.maps`: un sitio que sale en varios días se guarda una sola vez.
 *
 * Coordinates: [lng, lat] GeoJSON order (como todo LngLat).
 * Fuente: geocodificación de OpenStreetMap (Nominatim, 3 dic 2026; nombre en inglés, japonés o
 * el de OSM), contrastada con las `coordinates` de la zona del paso (zones.ts) cuando la tiene
 * y con la ciudad del día. Nunca de memoria: un sitio sin geocodificación fiable se queda fuera,
 * y el día que lo use no sale en /mapa (ver features/map/dayLegs.ts, `isDayMapped`).
 *
 * Al añadir o mover un sitio, regenerar las rutas a pie, en taxi y en bus: `pnpm map-routes`.
 */

import type { LngLat } from './types'

export const PLACES: Readonly<Record<string, LngLat>> = {
  // ── Tokio · bloque 1 (días 8–11) ─────────────────────────────────────────

  // Terminal 1 del aeropuerto (Narita, Chiba), no la estación de tren de debajo
  'Narita Airport Terminal 1': [140.386371, 35.763096],
  // Estación Keisei-Ueno (railway=station; la búsqueda literal solo daba sus bocas)
  'Keisei Ueno Station': [139.773504, 35.710941],
  // Motoasakusa 1-chome, Taito (coincide con la dirección de la reserva, hotels.ts)
  'APA Hotel Asakusa Shin Okachimachi Ekimae': [139.782201, 35.707631],
  'Kanda Myojin': [139.767739, 35.70194],
  // Pabellón principal (Hondō o Kannon-dō, way 91008673 de OSM). El centro del recinto que da
  // Nominatim cae junto al jardín de Denbō-in y la ruta a pie salía rodeando el templo.
  'Senso-ji': [139.7967501, 35.7147355],
  // Centro del parque (búsqueda «Imperial Palace East Gardens»)
  'East Gardens of the Imperial Palace': [139.757396, 35.686701],
  // Centro del barrio de Marunouchi (Chiyoda), no la estación de Tokio
  'Marunouchi Tokyo': [139.765299, 35.67907],
  // Chūō-dōri a la altura de Ginza 4-chome (parada de Ginza sobre la avenida)
  'Ginza Chuo-dori': [139.765257, 35.67149],
  'Kabukiza Theatre': [139.768111, 35.669657],
  // Santuario principal
  'Meiji Jingu': [139.699627, 35.674842],
  'Takeshita Street': [139.703066, 35.671593],
  // Avenida Omotesandō (tramo de Jingūmae 4)
  'Omotesando': [139.707207, 35.667704],
  'Shibuya Scramble Crossing': [139.700498, 35.659495],
  'Shibuya PARCO': [139.698749, 35.661927],
  // Mirador en lo alto de Shibuya Scramble Square
  'Shibuya Sky': [139.702262, 35.658286],
  'Omoide Yokocho': [139.699502, 35.693069],
  'Tokyo National Museum': [139.775968, 35.719045],
  'Tsukiji Outer Market': [139.770473, 35.665388],
  'Tsukiji Hongwanji': [139.772128, 35.6666],
  // Calle peatonal (Yanaka 3, Taito)
  'Yanaka Ginza': [139.765317, 35.727669],
  'Nezu Shrine': [139.760663, 35.719973],

  // ── Takaragawa (día 12) ──────────────────────────────────────────────────

  // Edificio de la estación (Nominatim: building=train_station)
  'Jomo-Kogen Station': [138.977633, 36.693163],
  'Takaragawa Onsen Osenkaku': [139.046817, 36.847955],

  // ── Kanazawa (días 13–15) ────────────────────────────────────────────────

  // «Manten Hotel» de OSM en Kitayasue 1-chome: la dirección de la reserva (hotels.ts)
  'Kanazawa Manten Hotel Ekimae': [136.649768, 36.581505],
  'Omicho Market': [136.655778, 36.571866],
  // Calle de las casas de té (attraction «Higashi-chaya street»)
  'Higashi Chaya District': [136.666676, 36.572556],
  // Centro del jardín
  'Kenrokuen': [136.662355, 36.562427],
  // Centro del parque
  'Kanazawa Castle Park': [136.659447, 36.565762],
  'Nomura Samurai House': [136.649997, 36.564083],
  'Nishi Chaya District': [136.64746, 36.556954],
  // Terminal de autobuses de la salida oeste (amenity=bus_station «Kanazawa Station West Gate»)
  'Kanazawa Station West Exit Bus Terminal': [136.646475, 36.578579],

  // ── Takayama y Shirakawa-go (días 15–17) ─────────────────────────────────

  // «Super Hotel Hida-Takayama» de OSM: mismo teléfono que la reserva (hotels.ts)
  'Super Hotel Hida Takayama': [137.253616, 36.140399],
  'Takayama Festival Floats Exhibition Hall': [137.260099, 36.148418],
  // Sanmachi-dori (attraction «Sanmachi-suji» de OSM); la zona sanmachi-suji de zones.ts queda ~800 m al oeste
  'Sanmachi Suji': [137.259633, 36.141257],
  'Miyagawa Morning Market': [137.257852, 36.144694],
  // Recinto del Jinya, en su lado norte (no el nodo del puente Nakabashi): desde el centro del
  // edificio la ruta salía por la calle del sur y daba la vuelta; Google Maps sale por el norte
  'Takayama Jinya': [137.25762, 36.1399],
  // Museo al aire libre (Kamiokamoto); la zona hida-no-sato de zones.ts queda ~2,3 km al norte
  'Hida Folk Village': [137.235702, 36.131492],
  // amenity=bus_station «Takayama Nohi Bus Centre» (Overpass)
  'Takayama Nohi Bus Center': [137.251476, 36.142056],
  // Aldea (place=quarter «Ogimachi»)
  'Shirakawa-go Ogimachi': [136.90574, 36.254119],

  // ── Kioto (días 17–21) ───────────────────────────────────────────────────

  // Plaza de la salida central (Karasuma, al norte): parada «Kyoto Station» de Kita-dōri. El nodo
  // railway=station queda entre las vías y el taxi al hotel (Gojō, al norte) salía por Hachijō.
  'Kyoto Station': [135.758614, 34.986983],
  // El edificio no está en OSM: el barrio (chō) de la dirección de la reserva, Kakimotochō
  // 600-8357 (Nominatim). Los edificios 573 y 579 del mismo chō quedan a 100–150 m.
  'KIORI Exec Gojo Kyoto': [135.750896, 34.995723],
  'Kiyomizu-dera': [135.784439, 34.994303],
  // La calle (highway=pedestrian «Three-year Slope»)
  'Sannenzaka': [135.781062, 34.997529],
  'Kodai-ji': [135.780596, 35.000303],
  'Yasaka Shrine': [135.778261, 35.003603],
  'Nanzen-ji': [135.792721, 35.011525],
  // Tramo central del camino (footway «Philosopher's Walk» de OSM)
  "Philosopher's Path": [135.794989, 35.022518],
  'Ginkaku-ji': [135.798371, 35.0269],
  // Tramo sur de Shijō (Gion-machi Minamigawa), el de las casas de té
  'Hanamikoji Street': [135.774868, 35.002654],
  'Arashiyama Bamboo Grove': [135.671148, 35.016742],
  'Tenryu-ji': [135.672941, 35.016224],
  'Togetsukyo Bridge': [135.677762, 35.012871],
  'Sanjusangendo': [135.771778, 34.988172],
  'Nijo Castle': [135.748537, 35.014008],
  // railway=station «Shichijō» (Keihan, calle Kawabata)
  'Shichijo Station Keihan Kyoto': [135.767914, 34.989069],
  // Santuario principal (place_of_worship), no el centro del recinto de la montaña
  'Fushimi Inari Taisha': [135.773355, 34.967173],
  'Kinkaku-ji': [135.729537, 35.039529],
  'Ryoan-ji': [135.718088, 35.033463],
  'Nishiki Market': [135.76557, 35.005024],
  'To-ji': [135.747719, 34.980631],

  // ── Osaka, Nara, Minoh e Hiroshima (días 21–25) ──────────────────────────

  // «Namba» es ambiguo (Nankai, Metro, JR, Kintetsu): Ōsaka-Namba (Kintetsu/Hanshin), de donde
  // sale el tren a Nara del mismo día, en Minatomachi 1-chōme como el hotel (hotels.ts)
  'Namba Station Osaka': [135.497776, 34.667181],
  // railway=station «Kintetsu Nara» (Overpass; la búsqueda literal solo daba paradas de bus)
  'Kintetsu Nara Station': [135.828541, 34.684138],
  // Centro del recinto del templo
  'Kofuku-ji': [135.831865, 34.682974],
  'Todai-ji': [135.840429, 34.688494],
  'Dotonbori': [135.501572, 34.669031],
  // Centro del recinto del templo (Minoh)
  'Katsuo-ji': [135.492257, 34.865623],
  'Hozenji Yokocho': [135.50267, 34.668185],
  // railway=station «Shin-Ōsaka» del Sanyō Shinkansen (no la del metro Midōsuji)
  'Shin-Osaka Station': [135.500189, 34.733539],
  // Bajo los pilotes del edificio principal, en su lado norte (punto del camino de OSM): en OSM
  // no hay paso bajo el edificio, y desde su centro la ruta al cenotafio daba la vuelta (416 m)
  'Hiroshima Peace Memorial Museum': [132.452116, 34.392041],
  // Centro del parque
  'Hiroshima Peace Memorial Park': [132.452301, 34.393171],
  'Atomic Bomb Dome': [132.453524, 34.395466],
  'Okonomimura Hiroshima': [132.461884, 34.391304],
  // Centro del parque
  'Osaka Castle Park': [135.527246, 34.686527],
  'Kuromon Market': [135.507039, 34.666272],
  'Den Den Town': [135.505824, 34.659215],
  'Tsutenkaku': [135.50631, 34.652539],
  'Umeda Sky Building': [135.490535, 34.705293],

  // ── Tokio · bloque 2 (días 25–28) ────────────────────────────────────────

  // «アパホテル＆リゾート 大阪難波駅タワー» de OSM (way 220482076), Minatomachi 1 como la reserva
  'APA Hotel & Resort Osaka Namba Ekimae Tower': [135.4959571, 34.6661101],
  // «APA Hotel (Asakusa Ekimae)» de OSM, Komagata (código postal de la reserva, hotels.ts)
  'APA Hotel Asakusa Ekimae': [139.795593, 35.708295],
  'Akihabara Radio Kaikan': [139.77195, 35.697882],
  'Super Potato Akihabara': [139.770741, 35.699371],
  'Nakamise Shopping Street': [139.796486, 35.712282],
  'Tokyo Skytree': [139.810714, 35.710054],
  // Centro del jardín
  'Kiyosumi Teien': [139.797787, 35.679981],
  'Fukagawa Edo Museum': [139.800548, 35.681052],
  'Tomioka Hachimangu': [139.799754, 35.671616],
  'Fukagawa Fudodo': [139.798285, 35.673015],
  'Nakano Broadway': [139.665685, 35.709241],
}
