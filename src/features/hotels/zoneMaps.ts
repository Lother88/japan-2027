/**
 * Modelo de la página «Mapa de hoteles» (/hoteles-mapa/): por estancia, los hoteles de la v2
 * (hotelResearchV2.ts) con sus coordenadas, los precios leídos hoy (hotelPricesToday.ts) y la
 * comparación con los del 30 nov 2026, más los puntos del itinerario que explican la ubicación.
 *
 * Se calcula en el build. La página pinta la lista y el contenido de cada ventana con
 * `ZoneStay`; al mapa (features/hotels/hotelMap.ts) solo viaja `ZoneMapData`, serializado en el
 * atributo `data-zone` de su caja.
 *
 * Las coordenadas, el desayuno y los impuestos no están en el modelo de la v2: se leen de los
 * mismos JSON (src/data/hoteles-v2/) emparejando por el nombre exacto de la ficha.
 */

import kanazawaFile from '@/data/hoteles-v2/kanazawa.json'
import kiotoFile from '@/data/hoteles-v2/kioto.json'
import osakaFile from '@/data/hoteles-v2/osaka.json'
import takayamaFile from '@/data/hoteles-v2/takayama.json'
import tokio1File from '@/data/hoteles-v2/tokio1-ueno.json'
import tokio2File from '@/data/hoteles-v2/tokio2-asakusa.json'
import type { HotelOption, LaundryStatus, RankingKey, StayResearch } from '@/data/hotelResearch'
import { hotelResearchV2 } from '@/data/hotelResearchV2'
import { todayPrice } from '@/data/hotelPricesToday'
import { euros } from '@/features/hotels/format'
import { stayDays, type ZoneBounds, type ZoneDay } from '@/features/hotels/zoneItinerary'

// ── Lo que viaja al mapa (cliente) ──────────────────────────────────────────

/** Estilo del marcador: la propuesta, un hotel de alguna lista o el resto. */
export type ZoneMarkerKind = 'pick' | 'top' | 'other'

/** Estado del precio de hoy: leído, aún sin leer o sin precio (sin disponibilidad…). */
export type TodayState = 'today' | 'pending' | 'unavailable'

export interface ZonePoint {
  readonly id: string                    // id de su <template> y de su botón en la lista
  readonly n: number                     // número del marcador (orden de la lista)
  readonly name: string
  readonly lat: number
  readonly lng: number
  readonly kind: ZoneMarkerKind
  readonly state: TodayState
  readonly trend: ZoneTrend | null
  readonly label: string                 // cifra del marcador ('822 €', 'Sin twin', 'Sin disp.')
}

export interface ZoneAnchorPoint {
  readonly name: string
  readonly short: string
  readonly lat: number
  readonly lng: number
}

export interface ZoneMapData {
  readonly title: string
  readonly points: readonly ZonePoint[]
  readonly anchors: readonly ZoneAnchorPoint[]
  /** Días que se duerme en la estancia, con su recorrido (capa «Mostrar itinerario»). */
  readonly days: readonly ZoneDay[]
}

// ── Lo que pinta la página ──────────────────────────────────────────────────

export interface ZoneTop {
  readonly key: RankingKey
  readonly label: string                 // 'Precio', 'Calidad-precio', 'Ubicación'
  readonly position: number
}

/** Movimiento grande respecto al 30 nov: sube ≥ 150 € o baja ≥ 100 €. */
export type ZoneTrend = 'up' | 'down'

export interface ZoneToday {
  readonly state: TodayState
  /** Precio de cabecera (2 × twin): con cancelación gratuita si la hay; si no, el más barato. */
  readonly total: number | null
  /** `total` es con cancelación gratuita. */
  readonly freeCancel: boolean
  /** 2 × twin no reembolsable, solo si es más barato que `total`. */
  readonly nonRefundable: number | null
  /** 2 × twin más barato con cualquier tarifa: la base de la comparación con el 30 nov. */
  readonly cheapestTwin: number | null
  readonly reason: string | null
  readonly combo: string | null
  readonly deals: readonly string[]
  /** Combinación más barata de 2 habitaciones, sea o no twin. */
  readonly minTotal: number | null
}

export interface ZoneHotel {
  readonly id: string
  readonly n: number
  readonly name: string
  readonly url?: string
  readonly stars: number | null
  readonly score: number | null
  readonly reviews: number | null
  readonly kind: ZoneMarkerKind
  readonly isPick: boolean
  readonly tops: readonly ZoneTop[]
  readonly today: ZoneToday
  /** Precio del 30 nov 2026 (2 × twin si lo había; si no, la combinación más barata). */
  readonly nov30: number | null
  readonly nov30Twin: boolean
  /**
   * Hoy − 30 nov, comparando lo mismo: el 2 × twin más barato de hoy con cualquier tarifa
   * menos el del 30 nov (que a veces era no reembolsable). Solo con las dos cifras.
   */
  readonly delta: number | null
  readonly trend: ZoneTrend | null
  readonly combo: string                 // la de hoy si se ha leído; si no, la del 30 nov
  readonly freeCancel: string
  readonly breakfast: string
  readonly taxes: string
  readonly laundry: LaundryStatus
  readonly laundryText: string
  readonly walks: readonly { readonly label: string; readonly minutes: number }[]
  readonly lat: number | null
  readonly lng: number | null
}

export interface ZoneStay {
  readonly stay: StayResearch
  readonly fileKey: string
  /** De más barato a más caro (hoy; si aún no se ha leído, el del 30 nov); sin precio, al final. */
  readonly hotels: readonly ZoneHotel[]
  readonly pick?: ZoneHotel
  /** Hoteles con el precio de hoy ya leído (con cifra o sin disponibilidad). */
  readonly readToday: number
  readonly map: ZoneMapData
}

// ── Ficheros (solo lo que no recoge el modelo de la v2) ─────────────────────

interface RawGeo {
  readonly name: string
  readonly lat?: number | null
  readonly lng?: number | null
}

interface RawGeoCandidate extends RawGeo {
  readonly breakfast?: string | null
  readonly taxesIncluded?: string | null
}

interface RawGeoStay {
  readonly anchors: readonly RawGeo[]
  readonly candidates: readonly RawGeoCandidate[]
}

/** Fichero de cada estancia (por `StayResearch.id`) y su clave en el JSON de precios de hoy. */
const FILES: Readonly<Record<string, { readonly key: string; readonly file: RawGeoStay }>> = {
  tokio1: { key: 'tokio1-ueno', file: tokio1File },
  kanazawa: { key: 'kanazawa', file: kanazawaFile },
  takayama: { key: 'takayama', file: takayamaFile },
  kioto: { key: 'kioto', file: kiotoFile },
  osaka: { key: 'osaka', file: osakaFile },
  tokio2: { key: 'tokio2-asakusa', file: tokio2File },
}

/** Etiqueta corta de cada lista en las insignias. */
const TOP_LABELS: Readonly<Record<RankingKey, string>> = {
  precio: 'Precio',
  valor: 'Calidad-precio',
  ubicacion: 'Ubicación',
}

const PENDING = /^pendiente$/i
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n)

/** Umbrales del aviso de subida o bajada fuerte respecto al 30 nov (en euros). */
const BIG_RISE = 150
const BIG_DROP = -100

function toToday(fileKey: string, name: string): ZoneToday {
  const read = todayPrice(fileKey, name)
  const empty = { total: null, freeCancel: false, nonRefundable: null, cheapestTwin: null, combo: null, deals: [], minTotal: null }
  if (!read || (!read.ok && (!read.reason || PENDING.test(read.reason.trim())))) {
    return { ...empty, state: 'pending', reason: read?.reason ?? null }
  }
  const twinFree = finite(read.twinFreeCancelTotal) ? read.twinFreeCancelTotal : null
  const twinAny = finite(read.twinTotal) ? read.twinTotal : null
  const min = finite(read.minTotal) ? read.minTotal : null
  const total = twinFree ?? twinAny
  if (!read.ok || total === null) {
    return { ...empty, state: 'unavailable', reason: read.reason ?? 'Sin precio de 2 habitaciones con camas separadas', deals: read.deals, minTotal: min }
  }
  return {
    state: 'today',
    total,
    freeCancel: twinFree !== null,
    nonRefundable: twinFree !== null && twinAny !== null && twinAny < twinFree ? twinAny : null,
    cheapestTwin: twinAny ?? twinFree,
    reason: read.reason,
    combo: read.combo,
    deals: read.deals,
    minTotal: min,
  }
}

function toTrend(delta: number | null): ZoneTrend | null {
  if (delta === null) return null
  if (delta >= BIG_RISE) return 'up'
  if (delta <= BIG_DROP) return 'down'
  return null
}

function toHotel(option: HotelOption, stay: StayResearch, fileKey: string, raw: RawGeoCandidate | undefined): Omit<ZoneHotel, 'id' | 'n'> {
  const today = toToday(fileKey, option.name)
  const tops = stay.lists.flatMap(({ ranking, entries }) =>
    entries.filter((entry) => entry.hotel?.name === option.name).map((entry) => ({ key: ranking.key, label: TOP_LABELS[ranking.key], position: entry.position })),
  )
  const isPick = stay.pick.hotel?.name === option.name
  // Base del 30 nov: 2 × twin si lo había; si no, la combinación más barata (`option.price`)
  const delta = today.cheapestTwin !== null && option.price !== null ? today.cheapestTwin - option.price : null
  return {
    name: option.name,
    url: option.url,
    stars: option.stars,
    score: option.score,
    reviews: option.reviews,
    kind: isPick ? 'pick' : tops.length > 0 ? 'top' : 'other',
    isPick,
    tops,
    today,
    nov30: option.price,
    nov30Twin: option.twin,
    delta,
    trend: toTrend(delta),
    combo: today.combo || option.roomCombo,
    freeCancel: option.freeCancel,
    breakfast: raw?.breakfast ?? '',
    taxes: raw?.taxesIncluded ?? '',
    laundry: option.laundry,
    laundryText: option.laundryText,
    walks: option.walkMinutes.flatMap((minutes, i) => (minutes === null ? [] : [{ label: stay.anchors[i]?.short ?? '', minutes }])),
    lat: raw && finite(raw.lat) ? raw.lat : null,
    lng: raw && finite(raw.lng) ? raw.lng : null,
  }
}

/** Precio con el que se ordena la lista: el de hoy; si aún no se ha leído, el del 30 nov. */
function sortPrice(hotel: Omit<ZoneHotel, 'id' | 'n'>): number {
  if (hotel.today.state === 'today') return hotel.today.total ?? Infinity
  if (hotel.today.state === 'pending') return hotel.nov30 ?? Infinity
  return Infinity
}

/** Cifra del marcador. */
function markerLabel(hotel: ZoneHotel): string {
  if (hotel.today.state === 'today') return euros(hotel.today.total)
  if (hotel.today.state === 'pending') return euros(hotel.nov30)
  return hotel.today.minTotal === null ? 'Sin disp.' : 'Sin twin'
}

function toZoneStay(stay: StayResearch): ZoneStay {
  const source = FILES[stay.id]
  if (!source) throw new Error(`Estancia sin fichero: ${stay.id}`)
  const hotels: ZoneHotel[] = stay.candidates
    .map((option) => toHotel(option, stay, source.key, source.file.candidates.find((raw) => raw.name === option.name)))
    .sort((a, b) => sortPrice(a) - sortPrice(b) || a.name.localeCompare(b.name, 'es'))
    .map((hotel, i) => ({ ...hotel, id: `${stay.id}-h${i + 1}`, n: i + 1 }))

  const points: ZonePoint[] = hotels.flatMap((hotel) =>
    hotel.lat === null || hotel.lng === null
      ? []
      : [{ id: hotel.id, n: hotel.n, name: hotel.name, lat: hotel.lat, lng: hotel.lng, kind: hotel.kind, state: hotel.today.state, trend: hotel.trend, label: markerLabel(hotel) }],
  )
  const anchors: ZoneAnchorPoint[] = source.file.anchors.flatMap((anchor, i) =>
    finite(anchor.lat) && finite(anchor.lng)
      ? [{ name: anchor.name, short: stay.anchors[i]?.short ?? anchor.name, lat: anchor.lat, lng: anchor.lng }]
      : [],
  )

  // Encuadre de los hoteles y los puntos del itinerario: el mismo que el inicial del mapa
  const lngs = [...points, ...anchors].map((p) => p.lng)
  const lats = [...points, ...anchors].map((p) => p.lat)
  const bounds: ZoneBounds = [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)]

  return {
    stay,
    fileKey: source.key,
    hotels,
    pick: hotels.find((hotel) => hotel.isPick),
    readToday: hotels.filter((hotel) => hotel.today.state !== 'pending').length,
    map: { title: stay.title, points, anchors, days: stayDays(stay.id, bounds) },
  }
}

/** Estancias en el orden del itinerario (sin el ryokan de Takaragawa, ya reservado). */
export const zoneStays: readonly ZoneStay[] = hotelResearchV2.stays.map(toZoneStay)
