/**
 * itineraryOverlay — capa «Mostrar itinerario» de los mapas de zona de /hoteles-mapa/.
 *
 * Pinta el recorrido de cada día de la estancia (ZoneDay, calculado en el build por
 * features/hotels/zoneItinerary.ts): los tramos como líneas DENTRO del estilo (fuente GeoJSON
 * `itinerary` + capas de borde, línea y línea discontinua para lo opcional) y las paradas como
 * marcadores DOM numerados con el color del día. Las líneas van en el lienzo, por debajo de
 * todos los marcadores; las paradas, con un z-index menor que los hoteles (hotel-map.css), así
 * que nunca les quitan el clic.
 *
 * Apagada al cargar. El estado (encendida y días visibles) vive aquí: hotelMap.ts lo mete en
 * cada estilo que aplica (`withItinerary`), de modo que sobrevive al cambio de tema
 * (`setStyle`), y al cambiar se actualiza la fuente con `setData`. Nunca se mueve la cámara:
 * los días que salen de la zona (excursiones) se quedan fuera del encuadre.
 */
import { Marker, Popup, type GeoJSONSource, type LayerSpecification, type Map as MapLibreMap, type StyleSpecification } from 'maplibre-gl'
import type { ThemeMode } from '@/lib/themeMode'
import type { ZoneDay, ZoneDayStop } from '@/features/hotels/zoneItinerary'

const SOURCE = 'itinerary'

/** Borde del color del fondo bajo cada línea: se lee sobre calles y sobre agua. */
const CASING: Readonly<Record<ThemeMode, string>> = { light: '#fffdf9', dark: '#12141b' }

interface SegmentFeature {
  type: 'Feature'
  geometry: { type: 'LineString'; coordinates: [number, number][] }
  properties: { day: string; cl: string; cd: string; opt: boolean }
}

interface SegmentCollection {
  type: 'FeatureCollection'
  features: SegmentFeature[]
}

function itineraryLayers(mode: ThemeMode): LayerSpecification[] {
  // Color del día según el tema: propiedad `cl` (claro) o `cd` (oscuro) de cada tramo
  const key = mode === 'dark' ? 'cd' : 'cl'
  const layout = { 'line-cap': 'round', 'line-join': 'round' } as const
  return [
    {
      id: 'itinerary-casing',
      type: 'line',
      source: SOURCE,
      layout,
      paint: { 'line-color': CASING[mode], 'line-width': 7, 'line-opacity': 0.85 },
    },
    {
      id: 'itinerary-line',
      type: 'line',
      source: SOURCE,
      filter: ['!', ['get', 'opt']],
      layout,
      paint: { 'line-color': ['get', key], 'line-width': 4 },
    },
    {
      id: 'itinerary-optional',
      type: 'line',
      source: SOURCE,
      filter: ['get', 'opt'],
      layout: { 'line-join': 'round' },
      paint: { 'line-color': ['get', key], 'line-width': 3, 'line-dasharray': [1.6, 1.4], 'line-opacity': 0.9 },
    },
  ]
}

/** Texto de la ventana de una parada: día, y hora y paso de cada paso fundido en ella. */
function stopContent(day: ZoneDay, stop: ZoneDayStop): HTMLElement {
  const box = document.createElement('div')
  box.dataset.stopPop = ''
  const head = document.createElement('p')
  head.dataset.stopDay = ''
  head.textContent = `${day.label} · parada ${stop.n}`
  const place = document.createElement('p')
  place.dataset.stopPlace = ''
  place.textContent = stop.place
  const list = document.createElement('ul')
  for (const step of stop.steps) {
    const li = document.createElement('li')
    const time = document.createElement('b')
    time.textContent = step.time
    li.append(time, ` ${step.label}${step.optional ? ' (opcional)' : ''}`)
    list.append(li)
  }
  box.append(head, place, list)
  return box
}

function makeStopEl(day: ZoneDay, stop: ZoneDayStop): HTMLDivElement {
  const el = document.createElement('div')
  el.dataset.zoneStop = day.key
  if (stop.optional) el.dataset.optional = ''
  el.style.setProperty('--day-light', day.colorLight)
  el.style.setProperty('--day-dark', day.colorDark)
  el.textContent = String(stop.n)
  el.tabIndex = 0
  el.setAttribute('aria-label', `${day.label}, parada ${stop.n}: ${stop.place}`)
  el.hidden = true
  return el
}

export interface ItineraryOverlay {
  /** Añade la fuente y las capas, con los días visibles ahora, al estilo de un tema. */
  withItinerary(style: StyleSpecification, mode: ThemeMode): StyleSpecification
}

/**
 * Enlaza el panel [data-zone-days] de la caja con el mapa y crea las paradas (ocultas). Sin
 * panel o sin días, la capa no existe y el estilo pasa tal cual.
 */
export function mountItinerary(map: MapLibreMap, box: HTMLElement, days: readonly ZoneDay[]): ItineraryOverlay {
  const panel = box.querySelector<HTMLElement>('[data-zone-days]')
  const toggle = panel?.querySelector<HTMLButtonElement>('[data-zone-days-toggle]')
  const chipsBox = panel?.querySelector<HTMLElement>('[data-zone-days-chips]')
  if (!panel || !toggle || !chipsBox || days.length === 0) return { withItinerary: (style) => style }

  let on = false
  const visible = new Set(days.map((day) => day.key))
  const chips = new Map<string, HTMLButtonElement>()
  chipsBox.querySelectorAll<HTMLButtonElement>('[data-zone-day]').forEach((chip) => chips.set(chip.dataset.zoneDay ?? '', chip))

  const stops: { readonly day: string; readonly el: HTMLElement }[] = []
  for (const day of days) {
    for (const stop of day.stops) {
      const el = makeStopEl(day, stop)
      const popup = new Popup({ closeButton: false, closeOnClick: true, focusAfterOpen: false, offset: 14, className: 'zone-stop-popup', maxWidth: '300px' })
      popup.setDOMContent(stopContent(day, stop))
      const marker = new Marker({ element: el, anchor: 'center' }).setLngLat([stop.lng, stop.lat]).addTo(map)
      const show = () => popup.setLngLat(marker.getLngLat()).addTo(map)
      const hide = () => popup.remove()
      el.addEventListener('pointerenter', show)
      el.addEventListener('pointerleave', hide)
      el.addEventListener('focus', show)
      el.addEventListener('blur', hide)
      stops.push({ day: day.key, el })
    }
  }

  const data = (): SegmentCollection => ({
    type: 'FeatureCollection',
    features: on
      ? days
          .filter((day) => visible.has(day.key))
          .flatMap((day) =>
            day.segments.map((seg) => ({
              type: 'Feature' as const,
              geometry: { type: 'LineString' as const, coordinates: [[seg.from[0], seg.from[1]], [seg.to[0], seg.to[1]]] },
              properties: { day: day.key, cl: day.colorLight, cd: day.colorDark, opt: seg.optional },
            })),
          )
      : [],
  })

  const render = () => {
    toggle.setAttribute('aria-pressed', String(on))
    toggle.textContent = on ? 'Ocultar itinerario' : 'Mostrar itinerario'
    chipsBox.hidden = !on
    chips.forEach((chip, key) => chip.setAttribute('aria-pressed', String(visible.has(key))))
    stops.forEach(({ day, el }) => (el.hidden = !on || !visible.has(day)))
    // Sin estilo aplicado todavía no hay fuente: el próximo estilo ya sale con estos datos
    const source = map.style ? (map.getSource(SOURCE) as GeoJSONSource | undefined) : undefined
    void source?.setData(data())
  }

  toggle.addEventListener('click', () => {
    on = !on
    render()
  })
  chipsBox.querySelector('[data-zone-days-all]')?.addEventListener('click', () => {
    days.forEach((day) => visible.add(day.key))
    render()
  })
  chipsBox.querySelector('[data-zone-days-none]')?.addEventListener('click', () => {
    visible.clear()
    render()
  })
  chips.forEach((chip, key) =>
    chip.addEventListener('click', () => {
      if (visible.has(key)) visible.delete(key)
      else visible.add(key)
      render()
    }),
  )
  render()

  return {
    withItinerary: (style, mode) => ({
      ...style,
      sources: { ...style.sources, [SOURCE]: { type: 'geojson', data: data() } },
      layers: [...style.layers, ...itineraryLayers(mode)],
    }),
  }
}
