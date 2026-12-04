/**
 * Datos del mapa del día (página /mapa), calculados al compilar: por cada día de /mapa, sus
 * paradas y tramos ya listos para pintar (coordenadas, textos y enlaces a Google Maps).
 *
 * La página los serializa en un <script type="application/json"> y el mapa
 * (features/map/dayMap.ts) solo los lee: al navegador no viajan ni el itinerario ni la lógica de
 * tramos. Las rutas a pie, en taxi y en bus salen de data/map-routes.json (precalculado por
 * tools/map-routes/build.mjs; el build nunca llama a la red); un tramo sin ruta guardada va en
 * línea recta.
 *
 * Anti-spoiler (NOSPOIL-04): de cada paso solo la hora y la etiqueta, nunca más.
 */
import { hotels, itinerary } from '@/data'
import { LEG_OVERRIDES } from '@/data/legOverrides'
import { PLACES } from '@/data/places'
import { VISIT_WALK_METERS } from '@/data/visitWalks'
import routesJson from '@/data/map-routes.json'
import type { Day, LegMode, LngLat } from '@/data/types'
import { calendarDay } from '@/data/trip'
import { daySubtitle, mapsUrl } from '@/features/landing/dayView'
import { dayEffort, type DayEffort } from '@/features/map/dayEffort'
import { dayStay, HOTEL_RETURN_STEP, isDayMapped, legProfile, mapLegs, mapStops, routeKey } from '@/features/map/dayLegs'
import { legUrl, transitUrl } from '@/features/map/directions'

/** Ruta guardada en map-routes.json: distancia (m), duración (s) y geometría [lng, lat]. */
interface StoredRoute {
  readonly distance: number
  readonly duration: number
  readonly coordinates: readonly (readonly [number, number])[]
}

const ROUTES = routesJson.routes as unknown as Readonly<Record<string, StoredRoute>>

export interface DayMapStop {
  readonly n: number
  readonly time: string
  readonly label: string
  readonly optional: boolean
  readonly at: [number, number]
  /** Búsqueda del sitio en Google Maps. */
  readonly placeUrl: string
  /** Cómo llegar desde la parada anterior en transporte público (no en la primera ni en el mismo sitio). */
  readonly transitUrl?: string
}

export interface DayMapLeg {
  readonly from: number           // n de la parada de salida
  readonly to: number             // n de la parada de llegada
  readonly mode: LegMode
  readonly line?: string
  /** Las dos paradas son el mismo sitio: sin trazo (y sin enlace). */
  readonly samePlace?: true
  /** Recorrido por calle guardado (a pie, taxi o bus); si no, línea recta entre las paradas. */
  readonly routed: boolean
  /** Metros: los de la ruta si la hay; si no, en línea recta. */
  readonly meters: number
  /** Minutos de la ruta (solo si la hay). */
  readonly minutes?: number
  readonly coordinates: [number, number][]
  /** Cómo llegar en Google Maps con el modo del tramo (a pie, en coche o en transporte público). */
  readonly url: string
}

export interface DayMapDay {
  readonly id: number
  readonly weekday: string        // 'sáb'
  readonly dayOfMonth: number     // 8
  readonly title: string          // 'Llegada a Tokio'
  readonly stops: readonly DayMapStop[]
  readonly legs: readonly DayMapLeg[]
  /** Cuánto se anda: pasos, metros y nivel (estimación, features/map/dayEffort.ts). */
  readonly effort: DayEffort
}

const pair = (p: LngLat): [number, number] => [p[0], p[1]]
const samePoint = (a: readonly [number, number], b: readonly [number, number]) => a[0] === b[0] && a[1] === b[1]

/**
 * Geometría del tramo: la ruta guardada cosida a las dos paradas (OSRM empieza y acaba en el
 * punto de calle más cercano, no en el marcador) o, sin ruta, la recta entre ellas.
 */
function legLine(from: LngLat, to: LngLat, route: StoredRoute | undefined): [number, number][] {
  if (!route || route.coordinates.length < 2) return [pair(from), pair(to)]
  const line = route.coordinates.map(pair)
  if (!samePoint(line[0], from)) line.unshift(pair(from))
  if (!samePoint(line[line.length - 1], to)) line.push(pair(to))
  return line
}

function dayMapDay(day: Day): DayMapDay {
  const stay = dayStay(day, hotels)
  const stops = mapStops(day, PLACES, stay)
  const legs = mapLegs(day, PLACES, LEG_OVERRIDES, stay).map((leg): DayMapLeg => {
    const route = leg.samePlace ? undefined : ROUTES[routeKey(legProfile(leg), leg.from.at, leg.to.at, leg.via)]
    return {
      from: leg.from.n,
      to: leg.to.n,
      mode: leg.mode,
      ...(leg.line ? { line: leg.line } : {}),
      ...(leg.samePlace ? { samePlace: true as const } : {}),
      routed: route !== undefined,
      meters: route ? route.distance : Math.round(leg.km * 1000),
      ...(route ? { minutes: Math.max(1, Math.round(route.duration / 60)) } : {}),
      coordinates: legLine(leg.from.at, leg.to.at, route),
      url: legUrl(leg.mode, leg.from.maps, leg.to.maps),
    }
  })
  // Tipo del paso de cada parada (sin tipo, las de hotel: no suman metros de visita)
  const effortStops = stops.map((s) => ({
    maps: s.maps,
    type: s.stepIndex >= 0 && s.stepIndex !== HOTEL_RETURN_STEP ? day.steps[s.stepIndex]?.type : undefined,
  }))
  const cal = calendarDay(day.date)
  return {
    id: day.id,
    weekday: cal.weekdayShort,
    dayOfMonth: cal.day,
    title: daySubtitle(day),
    stops: stops.map((s, i) => ({
      n: s.n,
      time: s.time,
      label: s.label,
      optional: s.optional,
      at: pair(s.at),
      placeUrl: mapsUrl(s.maps),
      ...(i > 0 && stops[i - 1].maps !== s.maps ? { transitUrl: transitUrl(stops[i - 1].maps, s.maps) } : {}),
    })),
    legs,
    effort: dayEffort(effortStops, legs, VISIT_WALK_METERS),
  }
}

/** Días de /mapa en orden de viaje (los que tienen sitio para todos sus pasos con `maps` y sus hoteles). */
export function dayMapDays(): DayMapDay[] {
  return itinerary.filter((d) => isDayMapped(d, PLACES, dayStay(d, hotels))).map(dayMapDay)
}
