/**
 * Paradas y tramos del mapa del día (página /mapa): lógica pura, sin DOM ni red.
 *
 * - Día: los que tienen sitio para todos sus pasos con `maps` (`isDayMapped`).
 * - Parada: cada paso del día con texto `maps` cuyo sitio está en PLACES (data/places.ts),
 *   numerada en el orden del itinerario. Los pasos sin `maps` (comida sin sitio, «Línea Hibiya…»)
 *   no son parada. El día empieza en el hotel donde se ha dormido y acaba en el de esa noche
 *   (`dayStay`): si el primer o el último paso no es ya ese hotel, se añade como parada.
 * - Tramo: de una parada a la siguiente del mismo día. Su modo sale de la distancia en línea
 *   recta (hasta WALK_MAX_KM, a pie; más, tren o metro) salvo que LEG_OVERRIDES
 *   (data/legOverrides.ts) lo fije por Day.id + índice del paso de destino; ahí también puede
 *   llevar puntos de paso (`via`) para que la ruta vaya por la calle que pide el plan. Dos
 *   paradas seguidas en el mismo sitio (mismo texto `maps`) dan un tramo «en el mismo sitio»,
 *   sin trazo ni ruta.
 * - Ruta: los tramos a pie, en taxi y en bus o lanzadera llevan su recorrido real por calle,
 *   precalculado por tools/map-routes/build.mjs en data/map-routes.json y buscado por
 *   `routeKey`. Los de tren o metro van en línea recta hasta que haya rutas de perfil «rail» en
 *   ese mismo JSON.
 *
 * Los datos entran por parámetro y solo se importan tipos: así lo usan igual la página al
 * compilar y tools/map-routes/build.mjs, que corre en Node con type stripping (borra los
 * `import type`, pero no resolvería el alias `@/` de un import de verdad).
 */
import type { Day, Hotel, LegMode, LegOverride, LngLat } from '@/data/types'

/** Distancia máxima en línea recta (km) para que un tramo sea a pie por defecto. */
export const WALK_MAX_KM = 1.5

/** Radio medio de la Tierra (km, IUGG). */
const EARTH_RADIUS_KM = 6371.0088

export type Places = Readonly<Record<string, LngLat>>
export type LegOverrides = Readonly<Record<number, Readonly<Record<number, LegOverride>>>>

/**
 * Índice de paso de la parada de vuelta al hotel: la clave de LEG_OVERRIDES del tramo que acaba
 * el día. La parada de salida del hotel usa -1 (el tramo que sale de ella se fija, como siempre,
 * por el índice del paso de destino).
 */
export const HOTEL_RETURN_STEP = 99
const HOTEL_START_STEP = -1

/** Hotel del principio o del final del día: su texto `maps` (clave de PLACES) y su nombre. */
export interface HotelStop {
  readonly maps: string
  readonly name: string
}

/** Hoteles del día: donde se ha dormido (salida) y donde se duerme esa noche (vuelta). */
export interface DayStay {
  readonly start?: HotelStop
  readonly end?: HotelStop
}

/** Parada del mapa del día. */
export interface MapStop {
  readonly n: number            // 1..k, orden en el mapa
  readonly stepIndex: number    // índice en Day.steps (-1: salida del hotel; HOTEL_RETURN_STEP: vuelta)
  readonly time: string
  readonly label: string
  readonly maps: string         // texto de búsqueda de Google Maps (clave de PLACES)
  readonly at: LngLat
  readonly optional: boolean
}

/** Tramo entre dos paradas consecutivas. */
export interface MapLeg {
  readonly from: MapStop
  readonly to: MapStop
  readonly mode: LegMode
  readonly line?: string
  /** Puntos de paso forzados (LEG_OVERRIDES), en orden; vacío si no hay. */
  readonly via: readonly LngLat[]
  readonly km: number           // en línea recta
  readonly override: boolean    // modo fijado en LEG_OVERRIDES
  /** Tramo a pie por la red de carreteras (LegOverride.alongRoads). */
  readonly alongRoads: boolean
  /** Las dos paradas son el mismo sitio (mismo texto `maps`): sin trazo ni ruta. */
  readonly samePlace: boolean
}

/**
 * Perfil de ruta precalculada: «foot» y «car» (OSRM; el taxi y el bus); «foot-road», a pie
 * con el trazado de «car» (LegOverride.alongRoads); «rail», reservado para tren y metro.
 */
export type RouteProfile = 'foot' | 'foot-road' | 'car' | 'rail'

const PROFILE_BY_MODE: Readonly<Record<LegMode, RouteProfile>> = {
  walk: 'foot',
  taxi: 'car',
  bus: 'car',
  transit: 'rail',
}

/** Distancia ortodrómica (haversine) entre dos puntos, en km. */
export function distanceKm(a: LngLat, b: LngLat): number {
  const rad = Math.PI / 180
  const dLat = (b[1] - a[1]) * rad
  const dLng = (b[0] - a[0]) * rad
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[1] * rad) * Math.cos(b[1] * rad) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Modo por defecto según la distancia en línea recta. */
export function defaultMode(km: number): LegMode {
  return km <= WALK_MAX_KM ? 'walk' : 'transit'
}

/** Modo del tramo que llega al paso `toStepIndex` del día `dayId`: el fijado o el de la distancia. */
export function resolveMode(
  dayId: number,
  toStepIndex: number,
  km: number,
  overrides: LegOverrides,
): { mode: LegMode; line?: string; via: readonly LngLat[]; override: boolean; alongRoads: boolean } {
  const fixed = overrides[dayId]?.[toStepIndex]
  if (fixed) {
    return {
      mode: fixed.mode,
      line: fixed.line,
      via: fixed.via ?? [],
      override: true,
      alongRoads: fixed.mode === 'walk' && fixed.alongRoads === true,
    }
  }
  return { mode: defaultMode(km), via: [], override: false, alongRoads: false }
}

/**
 * Hoteles del día: el de la noche anterior (su estancia empieza antes de la fecha del día y no
 * acaba antes) y el de esa noche (`Day.hotelId`). Sin hotel la primera mañana (se llega en
 * avión) ni la última noche (se vuelve a casa).
 */
export function dayStay(day: Day, hotels: readonly Hotel[]): DayStay {
  const stop = (h: Hotel | undefined): HotelStop | undefined => (h ? { maps: h.maps, name: h.booking.name } : undefined)
  return {
    start: stop(hotels.find((h) => h.checkIn < day.date && day.date <= h.checkOut)),
    end: stop(hotels.find((h) => h.id === day.hotelId)),
  }
}

/** Textos `maps` del día (pasos y hoteles) que no están en PLACES (vacío si el día está completo). */
export function missingPlaces(day: Day, places: Places, stay: DayStay = {}): string[] {
  const texts = [stay.start?.maps, ...day.steps.map((s) => s.maps), stay.end?.maps]
  return [...new Set(texts.filter((t): t is string => t !== undefined && !places[t]))]
}

/**
 * ¿Sale el día en /mapa? Si TODOS sus pasos con `maps` (y sus hoteles) tienen sitio y hay algún
 * paso con `maps`: un día a medias dibujaría tramos falsos entre paradas que no son consecutivas.
 */
export function isDayMapped(day: Day, places: Places, stay: DayStay = {}): boolean {
  return day.steps.some((s) => s.maps) && missingPlaces(day, places, stay).length === 0
}

/**
 * Paradas del día en orden de itinerario (pasos con `maps` y sitio en PLACES), con el hotel de
 * salida delante y el de vuelta detrás cuando el día no empieza o no acaba ya en él.
 */
export function mapStops(day: Day, places: Places, stay: DayStay = {}): MapStop[] {
  const steps: Omit<MapStop, 'n'>[] = []
  day.steps.forEach((step, stepIndex) => {
    const at = step.maps ? places[step.maps] : undefined
    if (!step.maps || !at) return
    steps.push({ stepIndex, time: step.time, label: step.label, maps: step.maps, at, optional: step.optional === true })
  })
  const hotel = (h: HotelStop | undefined, stepIndex: number, time: string, label: string) => {
    const at = h ? places[h.maps] : undefined
    return h && at ? { stepIndex, time, label: `${label} · ${h.name}`, maps: h.maps, at, optional: false } : undefined
  }
  const start = hotel(stay.start, HOTEL_START_STEP, 'salida', 'Salida del hotel')
  const end = hotel(stay.end, HOTEL_RETURN_STEP, 'vuelta', 'Vuelta al hotel')
  const all = [
    ...(start && steps[0]?.maps !== start.maps ? [start] : []),
    ...steps,
    ...(end && steps.at(-1)?.maps !== end.maps ? [end] : []),
  ]
  return all.map((s, i) => ({ n: i + 1, ...s }))
}

/** Tramos del día: uno por cada par de paradas consecutivas. */
export function mapLegs(day: Day, places: Places, overrides: LegOverrides, stay: DayStay = {}): MapLeg[] {
  const stops = mapStops(day, places, stay)
  return stops.slice(1).map((to, i) => {
    const from = stops[i]
    const km = distanceKm(from.at, to.at)
    return { from, to, km, samePlace: from.maps === to.maps, ...resolveMode(day.id, to.stepIndex, km, overrides) }
  })
}

/** Perfil de ruta de un modo. */
export function routeProfile(mode: LegMode): RouteProfile {
  return PROFILE_BY_MODE[mode]
}

/** Perfil de ruta de un tramo: el de su modo, o «foot-road» si va a pie por carreteras. */
export function legProfile(leg: Pick<MapLeg, 'mode' | 'alongRoads'>): RouteProfile {
  return leg.alongRoads ? 'foot-road' : routeProfile(leg.mode)
}

/** Coordenada con 6 decimales (~0,1 m): estable para usarla en claves. */
function fmt(p: LngLat): string {
  return `${p[0].toFixed(6)},${p[1].toFixed(6)}`
}

/**
 * Clave de una ruta precalculada en data/map-routes.json: perfil + extremos (y puntos de paso,
 * en orden, entre ellos). Si se mueve un sitio o un punto de paso, la clave cambia y el tramo
 * vuelve a la línea recta hasta regenerar (`pnpm map-routes`).
 */
export function routeKey(profile: RouteProfile, from: LngLat, to: LngLat, via: readonly LngLat[] = []): string {
  return `${profile}:${[from, ...via, to].map(fmt).join(';')}`
}

/** Etiqueta de un modo (leyenda, lista y ventanas del mapa). */
export const LEG_MODE_LABELS: Readonly<Record<LegMode, string>> = {
  walk: 'A pie',
  taxi: 'Taxi',
  bus: 'Bus o lanzadera',
  transit: 'Tren o metro',
}

/** Texto del enlace de un tramo a Google Maps (lista y ventanas), según su modo. */
export const LEG_LINK_TEXTS: Readonly<Record<LegMode, string>> = {
  walk: 'Ver a pie en Google Maps',
  taxi: 'Ver en Google Maps',
  bus: 'Ver en Google Maps',
  transit: 'Transporte público',
}

/** Cómo lo dice el enlace a un lector de pantalla: «a pie», «en coche», «en transporte público». */
export const LEG_LINK_HOW: Readonly<Record<LegMode, string>> = {
  walk: 'a pie',
  taxi: 'en coche',
  bus: 'en coche',
  transit: 'en transporte público',
}

/** Distancia legible: «350 m», «1,2 km», «58 km». */
export function formatDistance(meters: number): string {
  const tens = Math.round(meters / 10) * 10
  if (tens < 1000) return `${tens} m`
  const km = meters / 1000
  return `${km < 10 ? km.toFixed(1).replace('.', ',') : Math.round(km)} km`
}

/** Duración legible: «25 min», «1 h 40 min», «2 h». */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/**
 * Resumen de un tramo: «A pie · 1,2 km · 15 min». Sin ruta por calle (tren o metro), la
 * distancia es en línea recta y se marca con «~». Dos paradas en el mismo sitio: «En el mismo sitio».
 */
export function legSummary(leg: { mode: LegMode; meters: number; minutes?: number; routed: boolean; samePlace?: boolean }): string {
  if (leg.samePlace) return 'En el mismo sitio'
  const distance = `${leg.routed ? '' : '~'}${formatDistance(leg.meters)}`
  const parts = [LEG_MODE_LABELS[leg.mode], distance]
  if (leg.minutes !== undefined) parts.push(formatMinutes(leg.minutes))
  return parts.join(' · ')
}
