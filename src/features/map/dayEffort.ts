/**
 * Cuánto se anda cada día (página /mapa): pasos aproximados, km a pie y nivel. Lógica pura.
 *
 * Metros a pie del día = la suma de tres partes:
 * - Tramos a pie: los `meters` de los tramos en modo «walk» entre dos sitios distintos (rutas
 *   reales de OSM, o la línea recta si no hay ruta guardada).
 * - Visitas: lo que se anda dentro de cada parada, de VISIT_WALK_METERS (data/visitWalks.ts) o,
 *   si el sitio no está, el valor por defecto de su tipo de paso. Las paradas de hotel (salida y
 *   vuelta) cuentan 0; dos paradas seguidas en el mismo sitio son dos pasos y cuentan las dos.
 * - Estaciones: andenes, pasillos y transbordos, un tanto fijo por tramo en tren o metro y otro
 *   por tramo en bus (el taxi no suma).
 *
 * Pasos = metros / STEP_LENGTH_M. Es una estimación orientativa, no una medida.
 *
 * Los datos entran por parámetro y solo se importan tipos, como en dayLegs.ts: así también se
 * puede usar desde Node con type stripping (que no resolvería el alias `@/`).
 */
import type { LegMode, StepType } from '@/data/types'

/** Longitud media del paso (m): la zancada de un adulto andando de turismo. */
export const STEP_LENGTH_M = 0.75

/** Metros andados dentro de una parada que no está en VISIT_WALK_METERS, por tipo de paso. */
export const VISIT_WALK_BY_TYPE: Readonly<Record<StepType, number>> = {
  visita: 800,
  compras: 800,
  comida: 300,
  noche: 600,
  descanso: 0,
  traslado: 0,
}

/** Metros andados en las estaciones por cada tramo, según el modo. */
export const STATION_WALK_BY_MODE: Readonly<Record<LegMode, number>> = {
  walk: 0,
  taxi: 0,
  bus: 150,
  transit: 400,
}

export type EffortLevel = 'suave' | 'moderado' | 'exigente' | 'muy-exigente'

/** Umbrales de nivel por pasos, de mayor a menor: el primero cuyo mínimo se alcanza. */
export const EFFORT_LEVEL_THRESHOLDS: readonly { readonly minSteps: number; readonly level: EffortLevel }[] = [
  { minSteps: 20000, level: 'muy-exigente' },
  { minSteps: 15000, level: 'exigente' },
  { minSteps: 10000, level: 'moderado' },
  { minSteps: 0, level: 'suave' },
]

/** Etiqueta de cada nivel (lista del día). */
export const EFFORT_LEVEL_LABELS: Readonly<Record<EffortLevel, string>> = {
  suave: 'Suave',
  moderado: 'Moderado',
  exigente: 'Exigente',
  'muy-exigente': 'Muy exigente',
}

/** Parada para el cálculo: su texto `maps` y el tipo de su paso (sin tipo: hotel de salida o vuelta). */
export interface EffortStop {
  readonly maps: string
  readonly type?: StepType
}

/** Tramo para el cálculo: modo, metros y si une dos paradas en el mismo sitio. */
export interface EffortLeg {
  readonly mode: LegMode
  readonly meters: number
  readonly samePlace?: boolean
}

/** Esfuerzo del día (serializable). */
export interface DayEffort {
  readonly legMeters: number      // tramos a pie entre paradas
  readonly visitMeters: number    // dentro de las paradas
  readonly stationMeters: number  // en estaciones (tren, metro y bus)
  readonly totalMeters: number
  readonly steps: number
  readonly level: EffortLevel
}

export type VisitWalks = Readonly<Record<string, number>>

/** Metros andados dentro de una parada: los de la tabla, los de su tipo o 0 si es un hotel. */
export function stopWalkMeters(stop: EffortStop, visitWalks: VisitWalks): number {
  if (stop.type === undefined) return 0
  return visitWalks[stop.maps] ?? VISIT_WALK_BY_TYPE[stop.type]
}

/** Nivel de un día por sus pasos. */
export function effortLevel(steps: number): EffortLevel {
  return EFFORT_LEVEL_THRESHOLDS.find((t) => steps >= t.minSteps)?.level ?? 'suave'
}

/** Esfuerzo de un día a partir de sus paradas y tramos. */
export function dayEffort(stops: readonly EffortStop[], legs: readonly EffortLeg[], visitWalks: VisitWalks): DayEffort {
  const legMeters = Math.round(
    legs.filter((l) => l.mode === 'walk' && !l.samePlace).reduce((sum, l) => sum + l.meters, 0),
  )
  const visitMeters = stops.reduce((sum, s) => sum + stopWalkMeters(s, visitWalks), 0)
  const stationMeters = legs.reduce((sum, l) => sum + (l.samePlace ? 0 : STATION_WALK_BY_MODE[l.mode]), 0)
  const totalMeters = legMeters + visitMeters + stationMeters
  const steps = Math.round(totalMeters / STEP_LENGTH_M)
  return { legMeters, visitMeters, stationMeters, totalMeters, steps, level: effortLevel(steps) }
}

// es-ES no agrupa los números de 4 cifras por defecto («5600»): 'always' da «5.600».
const STEPS_FORMAT = new Intl.NumberFormat('es-ES', { useGrouping: 'always' })

/** Pasos legibles, redondeados a la centena: «14.900 pasos». */
export function formatSteps(steps: number): string {
  return `${STEPS_FORMAT.format(Math.round(steps / 100) * 100)} pasos`
}

/** Kilómetros con un decimal: «11,2 km». */
export function formatKm(meters: number): string {
  return `${(meters / 1000).toFixed(1).replace('.', ',')} km`
}

/** Línea principal del resumen: «≈ 14.900 pasos · 11,2 km a pie». */
export function effortSummary(effort: DayEffort): string {
  return `≈ ${formatSteps(effort.steps)} · ${formatKm(effort.totalMeters)} a pie`
}

/** Desglose: «6,4 km entre paradas · 4,8 km en visitas y estaciones · estimación orientativa». */
export function effortBreakdown(effort: DayEffort): string {
  return [
    `${formatKm(effort.legMeters)} entre paradas`,
    `${formatKm(effort.visitMeters + effort.stationMeters)} en visitas y estaciones`,
    'estimación orientativa',
  ].join(' · ')
}
