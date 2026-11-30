/**
 * Búsqueda de hoteles, versión 2 — los mismos hoteles releídos en Booking el 30 nov 2026 con la
 * sesión iniciada (Genius nivel 1) y la campaña Black Friday activa (reservable hasta el 2 dic
 * 2026). Página /hoteles-v2/; la versión del 13 nov 2026 sigue en hotelResearch.ts (/hoteles/).
 *
 * Fuentes: los JSON de src/data/hoteles-v2/ (los del 13 nov con precios, combinaciones de
 * habitaciones, notas y listas rehechos a partir de docs/hoteles-datos/habitaciones-2026-11-30.json
 * y docs/informe-black-friday-2026.md). El ryokan de Takaragawa ya está reservado: su bloque en
 * takayama.json recoge la reserva (sin localizador ni PIN).
 *
 * Reutiliza el constructor y los textos fijos de cada estancia de hotelResearch.ts; aquí solo
 * cambian los ficheros y las propuestas. Criterio de la propuesta, como en la v1: el hotel que
 * mejor equilibra las tres listas, con 2 habitaciones de camas separadas reservables. El Black
 * Friday solo se cita cuando baja el total de verdad o cuando el precio depende de la campaña:
 * el % se calcula sobre un precio de referencia inflado.
 */

import kanazawaFile from './hoteles-v2/kanazawa.json'
import kiotoFile from './hoteles-v2/kioto.json'
import osakaFile from './hoteles-v2/osaka.json'
import takayamaFile from './hoteles-v2/takayama.json'
import tokio1File from './hoteles-v2/tokio1-ueno.json'
import tokio2File from './hoteles-v2/tokio2-asakusa.json'
import { buildHotelResearch, STAYS, type HotelResearch, type RawStay, type StayMeta, type StayPick } from './hotelResearch'

/** La estancia de la v1 con el fichero y la propuesta del 30 nov 2026. */
function restate(id: string, file: RawStay, pick: StayPick): StayMeta {
  const base = STAYS.find((meta) => meta.id === id)
  if (!base) throw new Error(`Estancia desconocida: ${id}`)
  return { ...base, file, pick }
}

/** Estancias en el orden del itinerario. */
const STAYS_V2: readonly StayMeta[] = [
  restate('tokio1', tokio1File, {
    match: 'Best Western Hotel Fino Tokyo Akihabara',
    price: 822,
    room: '2 × twin de 16 m², cancelación gratuita',
    why: 'Número 1 por precio y por calidad-precio: nota 8,5 con más de 3.300 opiniones y aquí el Black Friday sí baja el total (de 950 a 822 €; la oferta solo se puede reservar hasta el 2 dic 2026). A cambio, queda a 15 min a pie de Keisei Ueno y 19 de JR Ueno, así que los dos días con maletas conviene taxi; Ueno-Hirokōji (línea Ginza) está a 9 min.',
    alt: 'Si se prefiere resolver a pie los dos días con maletas: Tabist HOTEL UENO 39 (1.316 €, 8,0), a 4 min de Keisei Ueno y 7 de JR Ueno; sube 262 € respecto al 13 nov y cuesta 494 € más que la propuesta.',
  }),
  restate('kanazawa', kanazawaFile, {
    match: 'Smile Hotel Premium Kanazawa Higashiguchiekimae',
    price: 258,
    room: '2 × twin Hollywood de 21 m², cancelación gratuita',
    why: 'Sigue siendo el único que sale en las tres listas: a 3 min de la estación y 6 del bus de las 8:10, lavandería de monedas en varias plantas, nota 8,8 e impuestos incluidos. Baja 24 € respecto al 13 nov por el descuento Genius.',
    alt: 'Si se prefiere estar a medio camino del mercado: HOTEL TORIFITO KANAZAWA (404 €, 8,8), a 12 min de Ōmichō; quedan 3 twin de ese tipo.',
  }),
  restate('takayama', takayamaFile, {
    match: 'Hida Takayama Washington Hotel Plaza',
    price: 442,
    room: '2 × twin superior de 24 m², cancelación gratuita',
    why: 'Número 1 en las tres listas: a 1 min de la estación y del centro de autobuses, ideal para dejar las maletas y coger el bus de las 7:20, y con baño público. Ya no quedan twin económicas: la superior sale a 442 €, 30 € más que el 13 nov, y quedan 3.',
    alt: 'Si se quiere baño termal y mejor nota: Takayama Ouan (834 €, 8,7), con onsen en la azotea y a 5 min de la estación. hotel around TAKAYAMA ya no tiene twin a buen precio (1.172 €).',
  }),
  restate('kioto', kiotoFile, {
    match: 'MR T Kyoto Station East 29',
    price: 806,
    room: '2 × twin de 22 m² con lavadora en la habitación, tarifa flexible',
    why: 'Sale en las tres listas (número 1 en calidad-precio): a 3 min de Keihan Shichijō para el tren de las 5:29, 22 m² y nota 9,1. Cada habitación tiene su lavadora: sin colas, pero sin secadora, así que conviene lavar el 18 o el 19 para que seque. Sube 110 € respecto al 13 nov aunque la tarifa lleve la etiqueta Black Friday (reservable hasta el 2 dic 2026); la tarifa no reembolsable cuesta 750 €.',
    alt: 'Si se prefiere hotel convencional con recepción 24 h: Wander Kyoto Nanajo (884 € con cancelación gratuita, 9,0), a 3 min de Keihan y 12 de la estación; solo quedan 2 twin de ese tipo.',
  }),
  restate('osaka', osakaFile, {
    match: 'Dotonbori Hotel',
    price: 884,
    room: '2 × twin de 18 m², cancelación gratuita',
    why: 'Número 1 por ubicación y número 3 en calidad-precio: a 5 min de la línea Midōsuji y 3 de Kintetsu Namba, con lavandería de monedas confirmada en la propia ficha y opiniones que lo describen como tranquilo. Baja 84 € respecto al 13 nov por el descuento Genius; quedan 4 twin de ese tipo.',
    alt: 'Si se busca gastar menos: Henn na Hotel Osaka Namba (706 € con cancelación gratuita, 8,6), a 9 min de Midōsuji Namba, en Amerikamura (zona de bares); la lavandería consta por opiniones y tiene pocas máquinas.',
  }),
  restate('tokio2', tokio2File, {
    match: 'Henn na Hotel Premier Tokyo Asakusa Tawaramachi',
    price: 590,
    room: '1 twin de 16 m² + 1 twin superior de 18 m², cancelación gratuita',
    why: 'Número 1 en calidad-precio: nota 8,7 con casi 5.000 opiniones, en el lado oeste de Asakusa, mejor para el taxi a Ueno de las 7:15 del día del vuelo. Sensō-ji a 9 min. Ya solo queda 1 twin básica, así que la segunda es superior: 38 € más que el 13 nov. El precio de la superior es de la campaña Black Friday, reservable hasta el 2 dic 2026.',
    alt: 'Si se quiere estar más cerca del templo: Far East Village Hotel Tokyo, Asakusa (676 € con cancelación gratuita, 8,5), en Kokusai-dōri a 6 min de Kaminarimon; B:CONTE Asakusa ha subido a 1.132 € con cancelación.',
  }),
]

/** Relectura del 30 nov 2026 (página /hoteles-v2/). */
export const hotelResearchV2: HotelResearch = buildHotelResearch(STAYS_V2)
