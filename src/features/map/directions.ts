/**
 * Enlaces «Cómo llegar» de Google Maps del mapa del día (página /mapa): puros, sin
 * dependencias. La búsqueda de un sitio es `mapsUrl` (features/landing/dayView.ts).
 *
 * Se usa el texto `maps` de cada paso, no sus coordenadas: Google resuelve mejor un nombre
 * (entrada principal, estación, horario del sitio) que un punto suelto. Google solo aparece
 * aquí, como enlace de salida: las rutas del mapa son de OpenStreetMap.
 */
import type { LegMode } from '@/data/types'

/** Modo de viaje de Google Maps (`travelmode`) de cada modo de tramo. */
const TRAVEL_MODES: Readonly<Record<LegMode, 'walking' | 'driving' | 'transit'>> = {
  walk: 'walking',
  taxi: 'driving',
  bus: 'driving',
  transit: 'transit',
}

/** Cómo llegar de `origin` a `destination` con el modo de viaje de Google Maps `travelmode`. */
function directionsUrl(origin: string, destination: string, travelmode: string): string {
  return (
    'https://www.google.com/maps/dir/?api=1' +
    `&origin=${encodeURIComponent(origin)}` +
    `&destination=${encodeURIComponent(destination)}` +
    `&travelmode=${travelmode}`
  )
}

/** Cómo llegar de `origin` a `destination` en transporte público (Google Maps). */
export function transitUrl(origin: string, destination: string): string {
  return directionsUrl(origin, destination, 'transit')
}

/** Enlace de un tramo según su modo: a pie, en coche (taxi y bus) o en transporte público. */
export function legUrl(mode: LegMode, origin: string, destination: string): string {
  return directionsUrl(origin, destination, TRAVEL_MODES[mode])
}
