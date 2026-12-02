/**
 * Itinerario de cada estancia para los mapas de zona de /hoteles-mapa/: por cada día que se
 * duerme en la estancia (`Day.hotelId`), el recorrido de sus pasos con zona, para ver por dónde
 * se mueve el grupo y juzgar qué hotel encaja mejor.
 *
 * Se calcula en el build y viaja al mapa dentro de `ZoneMapData` (features/hotels/zoneMaps.ts).
 * Por día: las paradas (pasos con `zoneId`, en el orden del día; los pasos seguidos en la misma
 * zona se funden en una parada) y los tramos entre paradas. Un tramo que llega a una parada
 * opcional, o sale de ella, es opcional (el mapa lo pinta discontinuo); una parada es opcional
 * si todos sus pasos lo son.
 *
 * Colores: Okabe-Ito (seguros con daltonismo), sin rojos ni ámbar para no confundirse con los
 * marcadores de hotel; una versión más clara para el tema oscuro.
 */
import { getZone, itinerary } from '@/data'
import type { Day } from '@/data/types'
import { dateParts } from '@/features/landing/theme'

export interface ZoneDayStop {
  readonly n: number                     // orden de la parada en el día
  readonly lng: number
  readonly lat: number
  readonly place: string                 // nombre de la zona
  readonly optional: boolean
  /** Pasos fundidos en la parada: hora y texto. */
  readonly steps: readonly { readonly time: string; readonly label: string; readonly optional: boolean }[]
}

export interface ZoneDaySegment {
  readonly from: readonly [number, number]
  readonly to: readonly [number, number]
  readonly optional: boolean
}

export interface ZoneDay {
  readonly key: string                   // 'd9'
  readonly label: string                 // 'Dom 9 · Palacio Imperial y Ginza'
  readonly colorLight: string
  readonly colorDark: string
  readonly stops: readonly ZoneDayStop[]
  readonly segments: readonly ZoneDaySegment[]
  /** La mayoría de las paradas caen fuera del encuadre de los hoteles. */
  readonly offMap: boolean
}

/** Rectángulo [oeste, sur, este, norte] del encuadre de los hoteles. */
export type ZoneBounds = readonly [number, number, number, number]

/** Okabe-Ito: verde azulado, púrpura rojizo, azul y azul cielo (claro / oscuro). */
const DAY_COLORS: readonly { readonly light: string; readonly dark: string }[] = [
  { light: '#007a5a', dark: '#3fd0a4' },
  { light: '#a8467f', dark: '#e696c6' },
  { light: '#0062a0', dark: '#62aee8' },
  { light: '#2b8cc4', dark: '#9fd8f7' },
]

/** Margen alrededor del encuadre de los hoteles antes de dar una parada por «fuera del mapa». */
const OFF_MAP_MARGIN = 0.25

/** 'Dom 9 · Palacio Imperial y Ginza': fecha corta y el texto del título tras el último «—». */
function dayLabel(day: Day): string {
  const { weekday, day: n } = dateParts(day.date)
  const title = day.title.split('—').pop()?.trim() ?? day.title
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)} ${n} · ${title}`
}

function toStops(day: Day): ZoneDayStop[] {
  const stops: { zoneId: string; place: string; lng: number; lat: number; steps: ZoneDayStop['steps'][number][] }[] = []
  for (const step of day.steps) {
    const zone = step.zoneId ? getZone(step.zoneId) : undefined
    if (!zone) continue
    const entry = { time: step.time, label: step.label, optional: step.optional === true }
    const last = stops[stops.length - 1]
    if (last && last.zoneId === zone.id) last.steps.push(entry)
    else stops.push({ zoneId: zone.id, place: zone.name, lng: zone.coordinates[0], lat: zone.coordinates[1], steps: [entry] })
  }
  return stops.map((stop, i) => ({
    n: i + 1,
    lng: stop.lng,
    lat: stop.lat,
    place: stop.place,
    optional: stop.steps.every((step) => step.optional),
    steps: stop.steps,
  }))
}

function isOffMap(stops: readonly ZoneDayStop[], [west, south, east, north]: ZoneBounds): boolean {
  if (stops.length === 0) return false
  const padX = (east - west) * OFF_MAP_MARGIN
  const padY = (north - south) * OFF_MAP_MARGIN
  const outside = stops.filter(
    (s) => s.lng < west - padX || s.lng > east + padX || s.lat < south - padY || s.lat > north + padY,
  )
  return outside.length / stops.length > 0.5
}

/** Días de la estancia `stayId` (en orden), con su recorrido y su color. */
export function stayDays(stayId: string, bounds: ZoneBounds): ZoneDay[] {
  return itinerary
    .filter((day) => day.hotelId === stayId)
    .map((day, i) => {
      const stops = toStops(day)
      const color = DAY_COLORS[i % DAY_COLORS.length]
      return {
        key: `d${day.id}`,
        label: dayLabel(day),
        colorLight: color.light,
        colorDark: color.dark,
        stops,
        segments: stops.slice(1).map((stop, j) => {
          const prev = stops[j]
          return { from: [prev.lng, prev.lat] as const, to: [stop.lng, stop.lat] as const, optional: prev.optional || stop.optional }
        }),
        offMap: isOffMap(stops, bounds),
      }
    })
}
