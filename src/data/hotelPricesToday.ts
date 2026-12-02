/**
 * Precios de hoy — relectura en Booking del 2 dic 2026 (último día de la campaña Black Friday)
 * de los mismos hoteles de la v2, para la página /hoteles-mapa/.
 *
 * Fuente: src/data/hoteles-precios-2026-12-02.json, que se va rellenando a mano durante la
 * jornada: mientras un hotel no se ha leído lleva `ok: false` y `reason: 'pendiente'`, y todas
 * sus cifras a `null`. Este módulo solo tipa el fichero y lo indexa por estancia (la clave del
 * fichero de la v2, p. ej. 'tokio1-ueno') y por el nombre exacto de la ficha.
 */

import pricesFile from './hoteles-precios-2026-12-02.json'

/** Lo leído hoy de un hotel (los importes son totales de la estancia, en euros). */
export interface TodayPrice {
  /** Nombre exacto de la ficha (el mismo que en el JSON de la v2). */
  readonly name: string
  /** Hay precio leído hoy. */
  readonly ok: boolean
  /** Por qué no hay precio: 'pendiente' (aún sin leer), 'sin disponibilidad'… */
  readonly reason: string | null
  /** 2 habitaciones con dos camas separadas cada una, la tarifa más barata. */
  readonly twinTotal: number | null
  /** Lo mismo, con cancelación gratuita. */
  readonly twinFreeCancelTotal: number | null
  /** Combinación más barata de 2 habitaciones para 4 adultos, sea o no twin. */
  readonly minTotal: number | null
  /** Descripción de la combinación twin. */
  readonly combo: string | null
  /** Ofertas aplicadas (Genius, Black Friday…). */
  readonly deals: readonly string[]
}

export interface HotelPricesFile {
  /** Fecha ISO de la relectura. */
  readonly checkedAt: string
  /** Sesión de Booking con la que se leyó ('Genius nivel 1'). */
  readonly session: string
  /** Por clave de fichero de estancia. */
  readonly stays: Readonly<Record<string, readonly TodayPrice[]>>
}

const file: HotelPricesFile = pricesFile

/** Fecha ISO de los precios de hoy. */
export const pricesCheckedAt: string = file.checkedAt

/** Sesión de Booking con la que se leyeron. */
export const pricesSession: string = file.session

/** Lo leído hoy de un hotel; `undefined` si el fichero no lo recoge. */
export function todayPrice(stayFileKey: string, hotelName: string): TodayPrice | undefined {
  return file.stays[stayFileKey]?.find((entry) => entry.name === hotelName)
}
