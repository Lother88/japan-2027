/**
 * Metros que se andan DENTRO de cada sitio del mapa del día (página /mapa), por el texto exacto
 * de `Step.maps` (las mismas claves que PLACES, data/places.ts).
 *
 * Estimación orientativa, NO medida: lo que se suele caminar por el recinto, el jardín, las salas
 * del museo o paseando una calle o un mercado. Los tramos entre paradas no cuentan aquí (salen de
 * las rutas a pie de data/map-routes.json). Un sitio que no está en la tabla usa el valor por
 * defecto de su tipo de paso (VISIT_WALK_BY_TYPE en features/map/dayEffort.ts); las estaciones y
 * los hoteles no están a propósito.
 */

export const VISIT_WALK_METERS: Readonly<Record<string, number>> = {
  // ── Tokio ────────────────────────────────────────────────────────────────
  'Narita Airport Terminal 1': 600,
  'Kanda Myojin': 300,
  'Senso-ji': 600,
  'East Gardens of the Imperial Palace': 2000,
  'Marunouchi Tokyo': 800,
  'Ginza Chuo-dori': 1500,
  'Kabukiza Theatre': 200,
  'Meiji Jingu': 1500,
  'Takeshita Street': 400,
  'Omotesando': 600,
  'Shibuya Scramble Crossing': 300,
  'Shibuya PARCO': 800,
  'Shibuya Sky': 300,
  'Omoide Yokocho': 300,
  'Tokyo National Museum': 1500,
  'Tsukiji Outer Market': 800,
  'Tsukiji Hongwanji': 200,
  'Yanaka Ginza': 500,
  'Nezu Shrine': 500,

  // ── Takaragawa ───────────────────────────────────────────────────────────
  'Takaragawa Onsen Osenkaku': 500,

  // ── Kanazawa ─────────────────────────────────────────────────────────────
  'Omicho Market': 500,
  'Higashi Chaya District': 800,
  'Kenrokuen': 2000,
  'Kanazawa Castle Park': 1500,
  'Nomura Samurai House': 300,
  'Nishi Chaya District': 400,

  // ── Takayama y Shirakawa-go ──────────────────────────────────────────────
  'Takayama Festival Floats Exhibition Hall': 400,
  'Sanmachi Suji': 1200,
  'Miyagawa Morning Market': 600,
  'Takayama Jinya': 500,
  'Hida Folk Village': 1500,
  'Shirakawa-go Ogimachi': 3000,

  // ── Kioto ────────────────────────────────────────────────────────────────
  'Kiyomizu-dera': 1200,
  'Sannenzaka': 300,
  'Kodai-ji': 600,
  'Yasaka Shrine': 400,
  'Nanzen-ji': 1000,
  "Philosopher's Path": 300,
  'Ginkaku-ji': 800,
  'Hanamikoji Street': 800,
  'Arashiyama Bamboo Grove': 1000,
  'Tenryu-ji': 1200,
  'Togetsukyo Bridge': 600,
  'Sanjusangendo': 400,
  'Nijo Castle': 1500,
  'Fushimi Inari Taisha': 4000,
  'Kinkaku-ji': 700,
  'Ryoan-ji': 700,
  'Nishiki Market': 800,
  'To-ji': 700,

  // ── Nara ─────────────────────────────────────────────────────────────────
  'Kofuku-ji': 600,
  'Todai-ji': 1500,

  // ── Osaka (y excursiones: Katsuo-ji, Hiroshima) ──────────────────────────
  'Dotonbori': 1200,
  'Katsuo-ji': 1200,
  'Hozenji Yokocho': 300,
  'Hiroshima Peace Memorial Museum': 1000,
  'Hiroshima Peace Memorial Park': 1000,
  'Atomic Bomb Dome': 200,
  'Okonomimura Hiroshima': 100,
  'Osaka Castle Park': 2500,
  'Kuromon Market': 500,
  'Den Den Town': 1000,
  'Tsutenkaku': 400,
  'Umeda Sky Building': 400,

  // ── Tokio · bloque final ─────────────────────────────────────────────────
  'Akihabara Radio Kaikan': 600,
  'Super Potato Akihabara': 300,
  'Nakamise Shopping Street': 300,
  'Tokyo Skytree': 400,
  'Kiyosumi Teien': 1000,
  'Fukagawa Edo Museum': 400,
  'Tomioka Hachimangu': 400,
  'Fukagawa Fudodo': 300,
  'Nakano Broadway': 1000,
}
