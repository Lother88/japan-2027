/**
 * Rutas reales de los tramos a pie, en taxi y en bus del mapa del día (página /mapa).
 *
 * Recorre los días que salen en /mapa (los que tienen sitio para todos sus pasos con `maps`,
 * en src/data/places.ts), calcula sus tramos con la misma lógica que la página
 * (src/features/map/dayLegs.ts) y, para cada tramo a pie, en taxi o en bus, pide la ruta a los
 * servidores OSRM públicos de FOSSGIS (routing.openstreetmap.de, datos de © OpenStreetMap):
 * perfil «foot» para ir a pie y «car» para el taxi y el bus (y para los tramos a pie con
 * `alongRoads`, perfil «foot-road», con el tiempo a 5 km/h). Si el tramo lleva puntos de paso
 * (`via` en src/data/legOverrides.ts), la ruta pasa por ellos en orden. Escribe
 * src/data/map-routes.json (geometría, distancia en m y duración en s por tramo), que va en el
 * repo: el build del sitio solo lee ese JSON y nunca llama a la red.
 *
 * Educado con un servicio gratuito: peticiones en serie, ~1 por segundo, y solo las que
 * faltan (una ruta ya guardada con los mismos extremos y puntos de paso se reutiliza; `--force`
 * las pide todas). Las rutas que ya no usa ningún tramo se borran. Los tramos de tren o metro
 * no se piden: van en línea recta hasta que haya rutas de perfil «rail» en el mismo JSON. Ni
 * los de dos paradas en el mismo sitio, que no tienen trazo.
 *
 * Uso: `pnpm map-routes` (o `node tools/map-routes/build.mjs`) · `--force` vuelve a pedir
 * todas · `--check` falla, sin red, si falta alguna ruta · `--audit`, sin red, revisa las
 * rutas guardadas (ver `audit`).
 * Node con type stripping (22.18+ / 23.6+): importa los .ts de src/ directamente.
 */
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const OUT_FILE = join(ROOT, 'src', 'data', 'map-routes.json')

const srcModule = (path) => import(pathToFileURL(join(ROOT, 'src', path)).href)
const { itinerary } = await srcModule('data/itinerary.ts')
const { PLACES } = await srcModule('data/places.ts')
const { LEG_OVERRIDES } = await srcModule('data/legOverrides.ts')
const { hotels } = await srcModule('data/hotels.ts')
const { dayStay, distanceKm, isDayMapped, legProfile, mapLegs, missingPlaces, routeKey } = await srcModule('features/map/dayLegs.ts')

/** Servidores OSRM de FOSSGIS por perfil (servicio y perfil en la URL). */
const OSRM = {
  foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/foot',
  car: 'https://routing.openstreetmap.de/routed-car/route/v1/driving',
  // A pie por la red de carreteras (LegOverride.alongRoads): trazado de coche, tiempo a pie
  'foot-road': 'https://routing.openstreetmap.de/routed-car/route/v1/driving',
}

/** Ritmo a pie de «foot-road» (m/s): 5 km/h, el mismo que usa el perfil «foot» de OSRM. */
const WALK_M_PER_S = 5000 / 3600

/** User-Agent genérico (la política de uso de FOSSGIS pide identificar la aplicación). */
const USER_AGENT = 'japan-trip-map-builder/1.0'
/** Pausa entre peticiones (ms): ~1 por segundo. */
const PAUSE_MS = 1100
/** Decimales de las coordenadas guardadas (5 ≈ 1 m): suficiente para pintar y la mitad de bytes. */
const DECIMALS = 5

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const round = (n, d) => Number(n.toFixed(d))

/** Ruta de OSRM por los puntos [lng, lat] dados, en orden: geometría, distancia (m) y duración (s). */
async function fetchRoute(profile, points) {
  const url = `${OSRM[profile]}/${points.map((p) => `${p[0]},${p[1]}`).join(';')}?overview=full&geometries=geojson`
  const res = await fetch(url, { headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' } })
  if (!res.ok) throw new Error(`OSRM ${profile} respondió ${res.status}`)
  const body = await res.json()
  const route = body.routes?.[0]
  if (body.code !== 'Ok' || !route) throw new Error(`OSRM ${profile}: ${body.code ?? 'sin ruta'}`)
  return {
    distance: Math.round(route.distance),
    duration: Math.round(profile === 'foot-road' ? route.distance / WALK_M_PER_S : route.duration),
    coordinates: route.geometry.coordinates.map(([lng, lat]) => [round(lng, DECIMALS), round(lat, DECIMALS)]),
  }
}

/** JSON legible y con diffs cortos: una línea por ruta. */
function serialize(routes) {
  const keys = Object.keys(routes).sort()
  const lines = keys.map((k, i) => `    ${JSON.stringify(k)}: ${JSON.stringify(routes[k])}${i < keys.length - 1 ? ',' : ''}`)
  return (
    '{\n' +
    '  "source": "OSRM de FOSSGIS (routing.openstreetmap.de), datos de OpenStreetMap (ODbL). Generado por tools/map-routes/build.mjs",\n' +
    `  "routes": {\n${lines.join('\n')}\n  }\n` +
    '}\n'
  )
}

/** Umbrales de la revisión (`--audit`): ratio ruta / línea recta por perfil y hueco parada–ruta (m). */
const AUDIT_MAX_RATIO = { foot: 1.8, 'foot-road': 1.8, car: 2.2 }
const AUDIT_MAX_GAP_M = 60

/** Longitud (km) de una polilínea de puntos [lng, lat]. */
const pathKm = (points) => points.slice(1).reduce((km, p, i) => km + distanceKm(points[i], p), 0)

/**
 * Revisión sin red de las rutas guardadas: por tramo, distancia en línea recta, la de la ruta,
 * su ratio y el hueco entre cada parada y el principio o el final de la ruta (lo que cubre el
 * segmento recto que la cose a la parada, ver features/map/dayMapData.ts). Con puntos de paso,
 * el ratio se mide sobre la recta que pasa por ellos (el desvío es a propósito). Marca con «!»
 * los tramos con ratio > AUDIT_MAX_RATIO o con un hueco > AUDIT_MAX_GAP_M: hay que mirarlos en
 * el mapa (y aceptarlos, o arreglarlos con un punto de paso o moviendo el sitio).
 */
function audit(wanted, routes) {
  const rows = []
  for (const [key, { profile, leg, dayId }] of wanted) {
    const r = routes[key]
    if (!r) {
      rows.push({ flag: '?', dayId, leg, profile, note: 'sin ruta' })
      continue
    }
    const straightKm = pathKm([leg.from.at, ...leg.via, leg.to.at])
    const ratio = r.distance / 1000 / straightKm
    const gapFrom = distanceKm(leg.from.at, r.coordinates[0]) * 1000
    const gapTo = distanceKm(leg.to.at, r.coordinates[r.coordinates.length - 1]) * 1000
    const flagged = ratio > AUDIT_MAX_RATIO[profile] || gapFrom > AUDIT_MAX_GAP_M || gapTo > AUDIT_MAX_GAP_M
    rows.push({ flag: flagged ? '!' : ' ', dayId, leg, profile, straightKm, meters: r.distance, ratio, gapFrom, gapTo })
  }
  rows.sort((a, b) => a.dayId - b.dayId || a.leg.to.n - b.leg.to.n)
  for (const row of rows) {
    const head = `${row.flag} día ${row.dayId} · ${row.leg.from.n}→${row.leg.to.n} ${row.leg.from.maps} → ${row.leg.to.maps} (${row.profile}${row.leg.via.length ? `, ${row.leg.via.length} vía` : ''})`
    if (row.note) {
      console.log(`${head}: ${row.note}`)
      continue
    }
    console.log(
      `${head}: recta ${Math.round(row.straightKm * 1000)} m · ruta ${row.meters} m · ratio ${row.ratio.toFixed(2)} · hueco ${Math.round(row.gapFrom)} m / ${Math.round(row.gapTo)} m`,
    )
  }
  const flagged = rows.filter((r) => r.flag !== ' ').length
  console.log(`${rows.length} tramos con ruta · ${flagged} para revisar (ratio > ${AUDIT_MAX_RATIO.foot} a pie o > ${AUDIT_MAX_RATIO.car} por carretera, o hueco > ${AUDIT_MAX_GAP_M} m)`)
}

async function main() {
  const force = process.argv.includes('--force')
  const check = process.argv.includes('--check')
  const auditOnly = process.argv.includes('--audit')
  const previous = existsSync(OUT_FILE) ? JSON.parse(await readFile(OUT_FILE, 'utf8')).routes : {}

  // Tramos con ruta por calle de los días que salen en /mapa (sin repetir extremos ni puntos de paso)
  const wanted = new Map()
  for (const day of itinerary) {
    const stay = dayStay(day, hotels)
    if (!isDayMapped(day, PLACES, stay)) {
      const missing = missingPlaces(day, PLACES, stay)
      if (missing.length > 0) console.warn(`día ${day.id}: fuera de /mapa, faltan sitios: ${missing.join(' · ')}`)
      continue
    }
    for (const leg of mapLegs(day, PLACES, LEG_OVERRIDES, stay)) {
      const profile = legProfile(leg)
      if (!OSRM[profile] || leg.samePlace) continue
      const key = routeKey(profile, leg.from.at, leg.to.at, leg.via)
      if (!wanted.has(key)) wanted.set(key, { profile, leg, dayId: day.id })
    }
  }

  if (auditOnly) {
    audit(wanted, previous)
    return
  }

  const pending = [...wanted.entries()].filter(([key]) => force || !previous[key])
  if (check) {
    if (pending.length > 0) {
      console.error(`Faltan ${pending.length} rutas en ${relative(ROOT, OUT_FILE)}: ejecuta \`pnpm map-routes\`.`)
      process.exit(1)
    }
    console.log(`rutas al día (${wanted.size})`)
    return
  }

  const routes = {}
  for (const [key] of wanted) if (previous[key] && !force) routes[key] = previous[key]
  for (const [i, [key, { profile, leg, dayId }]] of pending.entries()) {
    if (i > 0) await sleep(PAUSE_MS)
    routes[key] = await fetchRoute(profile, [leg.from.at, ...leg.via, leg.to.at])
    const r = routes[key]
    console.log(`día ${dayId} · ${leg.from.maps} → ${leg.to.maps} (${profile}): ${r.distance} m, ${Math.round(r.duration / 60)} min`)
  }

  await writeFile(OUT_FILE, serialize(routes))
  const removed = Object.keys(previous).filter((k) => !routes[k]).length
  console.log(`${relative(ROOT, OUT_FILE)}: ${wanted.size} rutas (${pending.length} pedidas, ${removed} borradas)`)
}

await main()
