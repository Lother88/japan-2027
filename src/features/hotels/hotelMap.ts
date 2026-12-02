/**
 * hotelMap — mapa de la zona de una estancia en /hoteles-mapa/ (MapLibre GL, imperativo).
 *
 * Mismo planteamiento que el mapa de la ruta (features/map/routeMap.ts): mapa base de
 * OpenFreeMap recoloreado con la paleta del sitio (`buildZoneStyle` de basemap.ts), una sola
 * instancia por caja que cambia de estilo con `setStyle` al cambiar `data-theme` en <html>, y
 * markers DOM pintados con variables CSS (se adaptan solos al tema). Gestos cooperativos: la
 * rueda desplaza la página y el zoom pide Ctrl/⌘ + rueda (o los botones).
 *
 * Datos: `data-zone` de la caja (ZoneMapData, serializado en el build por la página). Cada hotel
 * es un marcador con su número y su cifra (estilos en hotel-map.css por `data-kind`, `data-state`
 * y `data-trend`) y abre un Popup con el contenido de su <template data-zone-pop>, pintado en el
 * build. Los puntos del itinerario van como marcadores más pequeños con su nombre corto.
 *
 * Itinerario de la estancia (itineraryOverlay.ts): apagado al cargar; su estado entra en cada
 * estilo, así que sobrevive al cambio de tema, y nunca mueve la cámara.
 *
 * Lista de al lado ([data-zone-item]): un clic vuela al hotel y abre su ventana; pasar el ratón
 * resalta el marcador y al revés. El hotel con la ventana abierta queda marcado en los dos
 * (`data-active`) y la lista se desplaza para dejarlo a la vista.
 */
import mapCssUrl from 'maplibre-gl/dist/maplibre-gl.css?url'
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  Popup,
  ScaleControl,
  setWorkerUrl,
  type Offset,
} from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { currentTheme, type ThemeMode } from '@/lib/themeMode'
import { buildZoneStyle, loadBasemap } from '@/features/map/basemap'
import { mountItinerary } from '@/features/hotels/itineraryOverlay'
import type { ZoneMapData, ZonePoint } from '@/features/hotels/zoneMaps'

setWorkerUrl(workerUrl)

/** Textos de MapLibre en español (los que se ven en esta página). */
const LOCALE: Record<string, string> = {
  'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rueda para acercar o alejar el mapa',
  'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rueda para acercar o alejar el mapa',
  'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
  'NavigationControl.ZoomIn': 'Acercar',
  'NavigationControl.ZoomOut': 'Alejar',
  'Popup.Close': 'Cerrar',
}

/** Margen del encuadre inicial: deja sitio a las etiquetas de los bordes. */
const FIT_PADDING = { top: 70, bottom: 40, left: 60, right: 60 }

/** Zoom al ir a un hotel desde la lista (o el actual, si ya está más cerca). */
const FOCUS_ZOOM = 15

/** Al ir a un hotel, queda en esta fracción del alto bajo el centro: la ventana cabe encima. */
const FOCUS_DROP = 0.38

/** Alto del marcador (globo + pico, en px, como hotel-map.css): separa la ventana del globo. */
const PIN_HEIGHT: Readonly<Record<ZonePoint['kind'], number>> = { pick: 38, top: 31, other: 29 }

function popupOffset(height: number): Offset {
  const above: [number, number] = [0, -height]
  const below: [number, number] = [0, 4]
  return {
    center: [0, -height / 2],
    top: below,
    'top-left': below,
    'top-right': below,
    bottom: above,
    'bottom-left': above,
    'bottom-right': above,
    left: [12, -height / 2],
    right: [-12, -height / 2],
  }
}

let cssReady: Promise<void> | null = null

/** Enlaza la hoja de MapLibre (una vez para todos los mapas) y resuelve cuando está aplicada. */
function loadMapCss(): Promise<void> {
  cssReady ??= new Promise((resolve) => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = mapCssUrl
    // Si falla, el mapa funciona igual (controles sin estilo): no se bloquea.
    link.onload = link.onerror = () => resolve()
    document.head.append(link)
  })
  return cssReady
}

/** Marcador de hotel: globo con el número y la cifra, anclado por la punta (abajo). */
function makeHotelEl(point: ZonePoint): HTMLDivElement {
  const el = document.createElement('div')
  el.dataset.zoneMarker = point.id
  el.dataset.kind = point.kind
  el.dataset.state = point.state
  if (point.trend) el.dataset.trend = point.trend
  el.setAttribute('aria-label', `${point.n}. ${point.name}: ${point.label}`)
  el.title = point.name
  const pin = document.createElement('span')
  pin.dataset.zonePin = ''
  const n = document.createElement('b')
  n.textContent = String(point.n)
  const label = document.createElement('span')
  label.textContent = point.label
  pin.append(n, label)
  if (point.trend) {
    const arrow = document.createElement('i')
    arrow.setAttribute('aria-hidden', 'true')
    arrow.textContent = point.trend === 'up' ? '▲' : '▼'
    pin.append(arrow)
  }
  el.append(pin)
  return el
}

/** Punto del itinerario: rombo pequeño con su nombre corto al lado. */
function makeAnchorEl(name: string, short: string): HTMLDivElement {
  const el = document.createElement('div')
  el.dataset.zoneAnchor = ''
  el.title = name
  const dot = document.createElement('span')
  dot.dataset.zoneAnchorDot = ''
  const tag = document.createElement('span')
  tag.dataset.zoneAnchorLabel = ''
  tag.textContent = short
  el.append(dot, tag)
  return el
}

function readData(box: HTMLElement): ZoneMapData | null {
  try {
    return JSON.parse(box.dataset.zone ?? '') as ZoneMapData
  } catch {
    return null
  }
}

interface HotelEntry {
  readonly point: ZonePoint
  readonly marker: Marker
  readonly popup: Popup
  readonly item: HTMLElement | null
}

/** Deja `item` a la vista dentro de la lista sin mover la página. */
function revealInList(list: HTMLElement, item: HTMLElement) {
  const top = item.offsetTop
  const bottom = top + item.offsetHeight
  if (top < list.scrollTop) list.scrollTop = top - 8
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight + 8
}

/** Monta el mapa de una zona en su caja [data-zone-map] (una sola vez). */
export async function mountZoneMap(box: HTMLElement): Promise<void> {
  const data = readData(box)
  if (!data || data.points.length === 0) return
  await loadMapCss()

  const container = document.createElement('div')
  container.dataset.zoneCanvas = ''
  box.append(container)

  const bounds = new LngLatBounds()
  data.points.forEach((p) => bounds.extend([p.lng, p.lat]))
  data.anchors.forEach((a) => bounds.extend([a.lng, a.lat]))

  let map: MapLibreMap
  try {
    map = new MapLibreMap({
      container,
      bounds,
      fitBoundsOptions: { padding: FIT_PADDING },
      attributionControl: { compact: true },
      cooperativeGestures: true,
      locale: LOCALE,
    })
  } catch {
    // Sin WebGL: sin mapa (la lista de al lado sigue enlazando a Booking).
    container.remove()
    return
  }

  // Capa «Mostrar itinerario» (apagada): sus líneas van dentro de cada estilo que se aplique
  const itinerary = mountItinerary(map, box, data.days ?? [])

  /** Tema del último estilo pedido: descarta respuestas de un tema ya superado. */
  let styleMode: ThemeMode | null = null
  const requestStyle = (mode: ThemeMode) => {
    styleMode = mode
    loadBasemap(mode)
      .then((base) => {
        if (styleMode === mode) map.setStyle(itinerary.withItinerary(buildZoneStyle(base, mode), mode))
      })
      .catch(() => {
        // Sin red: el mapa conserva el último estilo aplicado (o queda vacío la 1.ª vez).
      })
  }
  requestStyle(currentTheme())
  new MutationObserver(() => {
    const mode = currentTheme()
    if (mode !== styleMode) requestStyle(mode)
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

  map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
  map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left')

  // Puntos del itinerario primero: quedan por debajo de los hoteles.
  data.anchors.forEach((a) => {
    new Marker({ element: makeAnchorEl(a.name, a.short), anchor: 'center' }).setLngLat([a.lng, a.lat]).addTo(map)
  })

  const section = box.closest<HTMLElement>('[data-zone-stay]')
  const list = section?.querySelector<HTMLElement>('[data-zone-list]') ?? null
  const entries = new Map<string, HotelEntry>()
  let activeId: string | null = null

  const setActive = (id: string | null) => {
    if (activeId) {
      const prev = entries.get(activeId)
      prev?.marker.getElement().removeAttribute('data-active')
      prev?.item?.removeAttribute('data-active')
    }
    activeId = id
    const next = id ? entries.get(id) : undefined
    if (!next) return
    next.marker.getElement().setAttribute('data-active', '')
    next.item?.setAttribute('data-active', '')
    if (list && next.item) revealInList(list, next.item)
  }

  const highlight = (id: string, on: boolean) => {
    const entry = entries.get(id)
    entry?.marker.getElement().toggleAttribute('data-hl', on)
    entry?.item?.toggleAttribute('data-hl', on)
  }

  // La propuesta, la última: queda por encima de las demás (orden del DOM).
  const ordered = [...data.points].sort((a, b) => Number(a.kind === 'pick') - Number(b.kind === 'pick'))
  for (const point of ordered) {
    const content = section?.querySelector<HTMLTemplateElement>(`template[data-zone-pop="${point.id}"]`)?.content
    const popup = new Popup({
      maxWidth: '400px',
      offset: popupOffset(PIN_HEIGHT[point.kind]),
      focusAfterOpen: false,
      className: 'zone-popup',
    })
    if (content) popup.setDOMContent(content.cloneNode(true))
    const el = makeHotelEl(point)
    const marker = new Marker({ element: el, anchor: 'bottom' }).setLngLat([point.lng, point.lat]).setPopup(popup).addTo(map)
    const item = section?.querySelector<HTMLElement>(`[data-zone-item="${point.id}"]`)?.closest<HTMLElement>('[data-zone-row]') ?? null
    entries.set(point.id, { point, marker, popup, item })

    popup.on('open', () => setActive(point.id))
    popup.on('close', () => {
      if (activeId === point.id) setActive(null)
    })
    el.addEventListener('pointerenter', () => highlight(point.id, true))
    el.addEventListener('pointerleave', () => highlight(point.id, false))
  }

  /** Abre la ventana de un hotel (cerrando la que hubiera) y vuela hasta él. */
  const focusHotel = (id: string) => {
    const entry = entries.get(id)
    if (!entry) return
    if (activeId && activeId !== id) entries.get(activeId)?.popup.remove()
    map.flyTo({
      center: [entry.point.lng, entry.point.lat],
      zoom: Math.max(map.getZoom(), FOCUS_ZOOM),
      offset: [0, container.clientHeight * FOCUS_DROP],
      essential: true,
    })
    if (!entry.popup.isOpen()) entry.marker.togglePopup()
  }

  section?.querySelectorAll<HTMLButtonElement>('[data-zone-item]').forEach((button) => {
    const id = button.dataset.zoneItem ?? ''
    button.addEventListener('click', () => focusHotel(id))
    button.addEventListener('pointerenter', () => highlight(id, true))
    button.addEventListener('pointerleave', () => highlight(id, false))
  })

  section?.querySelector<HTMLButtonElement>('[data-zone-fit]')?.addEventListener('click', () => {
    if (activeId) entries.get(activeId)?.popup.remove()
    map.fitBounds(bounds, { padding: FIT_PADDING })
  })
}
