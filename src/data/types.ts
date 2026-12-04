/**
 * Domain types for itinerary-web
 *
 * Constraints (TS6):
 * - NO enum (erasableSyntaxOnly) → use `as const` unions
 * - `import type` mandatory for type-only imports
 * - Zone deliberately has NO `description` field (anti-spoiler — NOSPOIL-01)
 * - LngLat order: ALWAYS [longitude, latitude] (GeoJSON convention)
 */

// ── Primitives ──────────────────────────────────────────────────────────────

/** GeoJSON coordinate tuple — ALWAYS [longitude, latitude] */
export type LngLat = readonly [number, number]

// ── City ────────────────────────────────────────────────────────────────────

export interface City {
  readonly slug: string       // 'tokio', 'kioto', 'osaka', 'kanazawa'...
  readonly name: string       // 'Tokio'
  readonly center: LngLat     // map center for encuadre [lng, lat]
}

// ── Transfers (trayectos entre ciudades / localizaciones) ────────────────────

/** Transport mode for a transfer leg — union literal (NOT enum) */
export type TransferMode =
  | 'shinkansen'
  | 'tren'
  | 'bus'
  | 'avion'
  | 'ferry'
  | 'pie'
  | 'coche'

/**
 * A transfer leg between two locations (inter-city move or day-trip round trip).
 * Pure logistics — NO spoilers. It lives on the Step where the leg happens (`Step.transfer`):
 * the timeline marks that step and its sheet shows the leg. A round trip goes on the outbound
 * step; the way back is a plain step. A day can have 0..n legs (e.g. Kioto → Osaka → Nara).
 * The step label is the short action + destination; `line` holds the route detail (never the
 * same sentence twice).
 */
export interface Transfer {
  readonly from: string                  // 'Tokio' | 'Takayama'
  readonly to: string                    // 'Takaragawa Onsen' | 'Kioto'
  readonly mode: TransferMode
  readonly line?: string                 // 'Hokuriku Shinkansen + JR Hida (vía Toyama)'
  readonly duration?: string             // '~2h30 + transbordo en Toyama'
  readonly roundTrip?: boolean           // true para day-trips (ida y vuelta en el día)
  readonly notes?: readonly string[]     // transbordos, equipaje, reservas, avisos
}

/**
 * A day-trip excursion OFF the main round route (e.g. Shirakawa-go, Hiroshima).
 * Rendered on the global map as a separate marker + dashed line from its base
 * city, so the closed round-trip route (routeOrder) stays undistorted.
 */
export interface Excursion {
  readonly id: string          // 'shirakawago' | 'nara' | 'hiroshima' | 'katsuoji'
  readonly fromSlug: string    // base city slug (→ City.slug)
  readonly toSlug: string      // destination slug (→ City.slug)
  readonly label: string       // 'Excursión a Shirakawa-go'
}

// ── Itinerary ────────────────────────────────────────────────────────────────

/** Practical logistics info — no narrative, no spoilers */
export interface ZonePractical {
  readonly access?: string                  // 'JR Yamanote — salida Hachiko'
  readonly hours?: string                   // 'Tiendas 10:00–21:00 (orientativo)'
  readonly logistics?: readonly string[]    // ['Combina con Harajuku a 15 min a pie']
}

// ── Steps (hour-by-hour plan of a day) ──────────────────────────────────────

/** Kind of step — union literal (NOT enum) */
export type StepType = 'visita' | 'comida' | 'traslado' | 'compras' | 'descanso' | 'noche'

/**
 * One step of the day plan (orientative time + logistic label).
 * ANTI-SPOILER (NOSPOIL-04): `label` is place name + action or time, never what
 * you will see or experience inside.
 */
export interface Step {
  readonly time: string          // '09:30' | 'mañana' | 'tarde' | 'noche'
  readonly label: string         // 'Museo Nacional de Tokio (apertura)'
  readonly type: StepType
  readonly zoneId?: string       // → Zone.id
  readonly maps?: string         // Google Maps search text
  readonly optional?: boolean    // optional step (e.g. depends on a festival)
  readonly reserve?: boolean     // needs a booking in advance
  readonly transfer?: Transfer   // the leg done in this step (inter-city move or day-trip outbound)
}

// ── Day map legs (page /mapa) ───────────────────────────────────────────────

/**
 * How a leg between two consecutive mapped steps of a day is done on the day map — union
 * literal (NOT enum). walk gets a real footpath route; taxi and bus (bus, hotel shuttle,
 * excursion bus) a real road route; transit (train/metro/shinkansen) a straight line.
 */
export type LegMode = 'walk' | 'transit' | 'taxi' | 'bus'

/**
 * Explicit mode of one leg of the day map, only where the itinerary text says so (otherwise
 * the mode comes from the straight-line distance). `line` names the train/metro/bus line(s) of
 * the leg (for drawing the real rail path later). `via` forces a walk/road route through
 * waypoints taken from OpenStreetMap: a street the plan of the day walks along.
 */
export interface LegOverride {
  readonly mode: LegMode
  readonly line?: string              // 'Línea Hibiya (Ueno → Tsukiji)'
  readonly via?: readonly LngLat[]    // [lng, lat] waypoints, in order
  /**
   * walk only: route along the road network (OSRM car geometry, walking time from the
   * distance). For a walk along a trunk road with sidewalks that OSM's foot graph leaves out.
   */
  readonly alongRoads?: boolean
}

/**
 * Why a day is planned on that weekday / at that time — union literal (NOT enum).
 * - cierre: closing day or fixed date (market, festival)
 * - laborable: weekday, less local tourism
 * - oleada: "first wave" — arrive before the crowds
 * - finde: weekend gives something (pedestrian street, more buses)
 */
export type DayRule = 'cierre' | 'laborable' | 'oleada' | 'finde'

/** Single day in the itinerary */
export interface Day {
  readonly id: number             // 8..28 = day of month (stable; anchor #dia-NN)
  readonly date: string           // ISO 'YYYY-MM-DD' (2027-05-08 ... 2027-05-28)
  readonly citySlug: string       // → City.slug (city where you sleep that night / base city)
  readonly title: string          // 'Tokio · bloque 1 — Llegada a Tokio' (UI takes the text after the last '—')
  readonly steps: readonly Step[]            // hour-by-hour plan (source of truth for the day)
  readonly notes?: readonly string[]         // logistic notes (closures, tickets, cash...)
  readonly rules?: readonly DayRule[]        // planning criteria applied to this day
  readonly laundry?: boolean                 // laundry day (coin laundry at the hotel)
  readonly hotelId?: string                  // → Hotel.id (where you sleep that night)
}

// ── Hotels & reservations ───────────────────────────────────────────────────

/**
 * The booked property of a stay: practical data to use on the trip.
 * PRIVACY: the site is public — never confirmation numbers, PINs, check-in numbers or the
 * booker's name/email here (they live only in the Booking emails).
 */
export interface HotelBooking {
  readonly name: string                  // 'APA Hotel Asakusa Shin Okachimachi Ekimae'
  readonly address: string               // 'Motoasakusa 1-6-11, Taito-ku, Tokio'
  readonly phone: string                 // '+81 3 5830 5611' (international format)
  readonly checkInHours?: string         // 'de 15:00 a 00:00' (omitted when the booking does not say)
  readonly checkOutHours?: string        // 'hasta las 10:00'
  readonly meals?: string                // 'Desayuno incluido' | 'Sin comidas'
  readonly shuttle?: readonly string[]   // hotel shuttle as confirmed by the hotel, one line per leg/tip
}

/** Hotel stay: area of the city + the booked property */
export interface Hotel {
  readonly id: string                    // 'tokio1' | 'kanazawa' ...
  readonly citySlug: string              // → City.slug
  readonly area: string                  // 'Asakusa' | 'Gojō (Shimogyō)'
  readonly checkIn: string               // ISO date
  readonly checkOut: string              // ISO date
  readonly nights: number
  readonly maps: string                  // Google Maps search text (the hotel itself)
  readonly laundry: boolean              // coin laundry at the hotel (confirmed)
  readonly reasons?: readonly string[]   // why this area (logistics only)
  readonly booking: HotelBooking
}

/** Something that must be booked in advance */
export interface Reservation {
  readonly what: string                  // 'Shibuya Sky (franja del atardecer)'
  readonly how: string                   // 'Online, ~2 semanas antes'
  readonly date: string                  // ISO date of the day it is used
  readonly dayId: number                 // → Day.id
}

/**
 * Zone (neighbourhood / site) — the core content unit.
 *
 * IMPORTANT: NO `description` field by design.
 * The TypeScript type itself enforces the no-spoilers rule (NOSPOIL-01):
 * any consumer trying to add/read `description` will get a compile error.
 */
export interface Zone {
  readonly id: string             // 'shibuya', 'asakusa', 'gion-centro'...
  readonly name: string           // 'Shibuya'
  readonly citySlug: string       // → City.slug
  readonly coordinates: LngLat    // [lng, lat] — optional mini-map (ZONE-03)
  readonly tags: readonly string[]        // ['comercial', 'otaku', 'iconico']
  readonly practical: ZonePractical       // logistics, NO spoilers
}
