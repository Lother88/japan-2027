/**
 * dayMap — mapa del día de /mapa (MapLibre GL, imperativo y sin framework). También lo usa la
 * home (scripts/day-maps-inline.ts): un mapa por día dentro del itinerario, con
 * gestos cooperativos (`options.cooperative`) y desmontable (`destroy`) para no pasar de unos
 * pocos contextos WebGL vivos.
 *
 * Mismo planteamiento que el mapa de la ruta (routeMap.ts): mapa base de OpenFreeMap
 * recoloreado con la paleta del sitio (`buildStreetStyle` de basemap.ts, con los rótulos de
 * calles y estaciones), una sola instancia que cambia de estilo con `setStyle` al cambiar
 * `data-theme` en <html>, y markers DOM pintados con variables CSS (siguen solos al tema).
 *
 * Datos: los de un DayMapDay (features/map/dayMapData.ts, calculados al compilar). Los tramos
 * van en la fuente GeoJSON «legs» DENTRO del estilo (sobreviven al cambio de tema), con una capa
 * por modo: a pie y en taxi, línea continua por calle; en bus o lanzadera, por calle y con una
 * raya central; tren o metro, discontinua y recta. Una capa invisible más ancha recoge los
 * toques sobre los tramos. Un tramo entre dos paradas en el mismo sitio no se dibuja. Al cambiar
 * de día se vuelve a aplicar el estilo con los tramos nuevos (MapLibre calcula el diff: solo
 * cambian los datos de la fuente), se cambian los markers y se reencuadra.
 *
 * Encuadre: las paradas del día, libres de la leyenda y los controles (`fitPadding`); en un día
 * con un tramo muy largo, solo el grupo de paradas que domina (`framedStops`). Mientras nadie
 * mueva el mapa, se reencuadra si cambia el tamaño de la caja.
 *
 * Paradas: marker numerado (las opcionales, con borde discontinuo) con su ventana: número, hora,
 * etiqueta, «Abrir en Google Maps» y «Cómo llegar en transporte público» desde la anterior. Si
 * dos paradas comparten sitio, la segunda se desplaza un poco para que se vean las dos.
 * Tramos: ventana con modo, distancia, duración y el enlace a Google Maps del modo del tramo
 * (a pie, en coche o en transporte público).
 * Estilos de markers y ventanas en styles/day-map.css.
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
  type LayerSpecification,
  type PositionAnchor,
  type StyleSpecification,
} from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import type { LegMode } from '@/data/types'
import { currentTheme, type ThemeMode } from '@/lib/themeMode'
import { buildStreetStyle, loadBasemap } from '@/features/map/basemap'
import { distanceKm, LEG_LINK_TEXTS, legSummary } from '@/features/map/dayLegs'
import type { DayMapDay, DayMapLeg, DayMapStop } from '@/features/map/dayMapData'

setWorkerUrl(workerUrl)

/** Textos de MapLibre en español (los que se ven en esta página y, con gestos cooperativos, en la home). */
const LOCALE: Record<string, string> = {
  'NavigationControl.ZoomIn': 'Acercar',
  'NavigationControl.ZoomOut': 'Alejar',
  'Popup.Close': 'Cerrar',
  'CooperativeGesturesHandler.WindowsHelpText': 'Usa Ctrl + rueda para hacer zoom en el mapa',
  'CooperativeGesturesHandler.MacHelpText': 'Usa ⌘ + rueda para hacer zoom en el mapa',
  'CooperativeGesturesHandler.MobileHelpText': 'Usa dos dedos para mover el mapa',
}

/** Color de cada modo por tema (mismos valores que --leg-* en styles/day-map.css). */
const LEG_COLORS: Readonly<Record<ThemeMode, Readonly<Record<LegMode, string>>>> = {
  light: { walk: '#1b2a4a', taxi: '#b48a35', bus: '#6d4b9e', transit: '#3f6f5f' },
  dark: { walk: '#ff8a5c', taxi: '#e2a743', bus: '#b59cf2', transit: '#76b89a' },
}

/** Borde de las líneas: el papel de cada tema (las separa del mapa base y de los rótulos). */
const CASING_COLORS: Readonly<Record<ThemeMode, string>> = { light: '#fbf6f0', dark: '#12141b' }

/** Desplazamiento (px) de una parada en el mismo sitio que otra anterior: se ven las dos. */
const SAME_PLACE_SHIFT = 16

/** Desplazamiento del marker de cada parada: [0, 0] salvo si repite el sitio de una anterior. */
function markerOffsets(day: DayMapDay): Map<number, [number, number]> {
  const seen = new Map<string, number>()
  return new Map(
    day.stops.map((stop) => {
      const key = stop.at.join(',')
      const k = seen.get(key) ?? 0
      seen.set(key, k + 1)
      return [stop.n, [k * SAME_PLACE_SHIFT, -k * SAME_PLACE_SHIFT]]
    }),
  )
}

/** Separación (px) entre una parada y su ventana. */
const POPUP_GAP = 18

/**
 * Desplazamiento de la ventana de una parada: POPUP_GAP en la dirección de su anclaje, más el
 * del marker si está desplazado (la ventana sale de él, no del punto del sitio).
 */
function popupOffset([dx, dy]: [number, number]): number | Record<PositionAnchor, [number, number]> {
  if (dx === 0 && dy === 0) return POPUP_GAP
  const r = POPUP_GAP
  const d = Math.round(r / Math.SQRT2)
  return {
    center: [dx, dy],
    top: [dx, dy + r],
    'top-left': [dx + d, dy + d],
    'top-right': [dx - d, dy + d],
    bottom: [dx, dy - r],
    'bottom-left': [dx + d, dy - d],
    'bottom-right': [dx - d, dy - d],
    left: [dx + r, dy],
    right: [dx - r, dy],
  }
}

/** Zoom al ir a una parada desde la lista (o el actual, si ya está más cerca). */
const FOCUS_ZOOM = 15

/** Al ir a una parada, queda en esta fracción del alto bajo el centro: la ventana cabe encima. */
const FOCUS_DROP = 0.22

/**
 * Margen del encuadre: más estrecho en el móvil, y arriba y abajo deja libres la leyenda
 * ([data-map-legend]) y la escala y la atribución, para que ninguna parada quede debajo.
 */
function fitPadding(box: HTMLElement, el: HTMLElement): { top: number; bottom: number; left: number; right: number } {
  const side = Math.round(Math.min(64, Math.max(32, el.clientWidth * 0.08)))
  const legend = box.querySelector<HTMLElement>('[data-map-legend]')
  const top = legend ? legend.offsetTop + legend.offsetHeight + 24 : side
  return { top: Math.max(side, top), bottom: Math.max(side, 56), left: side, right: side }
}

let cssReady: Promise<void> | null = null

/** Enlaza la hoja de MapLibre (una vez) y resuelve cuando está aplicada. */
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

/**
 * Tramos del día como GeoJSON (propiedad `mode` para el estilo, `i` para la ventana). Los de
 * dos paradas en el mismo sitio no tienen trazo.
 */
function legsData(day: DayMapDay) {
  return {
    type: 'FeatureCollection' as const,
    features: day.legs.flatMap((leg, i) =>
      leg.samePlace
        ? []
        : [
            {
              type: 'Feature' as const,
              properties: { mode: leg.mode, i },
              geometry: { type: 'LineString' as const, coordinates: leg.coordinates },
            },
          ],
    ),
  }
}

/**
 * Capas de los tramos: borde, una por modo (el tren debajo; el bus, con una raya central del
 * color del borde) y la de toques, invisible.
 */
function legLayers(mode: ThemeMode): LayerSpecification[] {
  const colors = LEG_COLORS[mode]
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const
  const byMode = (m: LegMode) => ['==', ['get', 'mode'], m] as ['==', ['get', string], string]
  return [
    {
      id: 'legs-casing',
      type: 'line',
      source: 'legs',
      filter: ['!=', ['get', 'mode'], 'transit'],
      layout: round,
      paint: { 'line-color': CASING_COLORS[mode], 'line-width': 7, 'line-opacity': 0.85 },
    },
    {
      id: 'legs-transit',
      type: 'line',
      source: 'legs',
      filter: byMode('transit'),
      paint: { 'line-color': colors.transit, 'line-width': 3, 'line-dasharray': [2, 1.6] },
    },
    {
      id: 'legs-bus',
      type: 'line',
      source: 'legs',
      filter: byMode('bus'),
      layout: round,
      paint: { 'line-color': colors.bus, 'line-width': 5.5 },
    },
    {
      id: 'legs-bus-core',
      type: 'line',
      source: 'legs',
      filter: byMode('bus'),
      layout: round,
      paint: { 'line-color': CASING_COLORS[mode], 'line-width': 1.5 },
    },
    {
      id: 'legs-taxi',
      type: 'line',
      source: 'legs',
      filter: byMode('taxi'),
      layout: round,
      paint: { 'line-color': colors.taxi, 'line-width': 4.5 },
    },
    {
      id: 'legs-walk',
      type: 'line',
      source: 'legs',
      filter: byMode('walk'),
      layout: round,
      paint: { 'line-color': colors.walk, 'line-width': 4 },
    },
    {
      id: 'legs-hit',
      type: 'line',
      source: 'legs',
      paint: { 'line-color': '#000', 'line-width': 22, 'line-opacity': 0 },
    },
  ]
}

function dayStyle(base: StyleSpecification, mode: ThemeMode, day: DayMapDay): StyleSpecification {
  const street = buildStreetStyle(base, mode)
  return {
    ...street,
    sources: { ...street.sources, legs: { type: 'geojson', data: legsData(day) } },
    layers: [...street.layers, ...legLayers(mode)],
  }
}

/** Enlace externo de una ventana (pestaña nueva). */
function popLink(href: string, text: string, kind: 'place' | 'transit' | 'leg'): HTMLAnchorElement {
  const a = document.createElement('a')
  a.href = href
  a.target = '_blank'
  a.rel = 'noopener'
  a.dataset.popLink = kind
  a.textContent = text
  return a
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, attr: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  node.setAttribute(attr, '')
  if (text !== undefined) node.textContent = text
  return node
}

/** Ventana de una parada (solo hora y etiqueta: nada de lo que se ve dentro). */
function stopContent(stop: DayMapStop): HTMLElement {
  const box = el('div', 'data-pop')
  const head = el('p', 'data-pop-head')
  head.append(el('span', 'data-pop-n', String(stop.n)), el('span', 'data-pop-time', stop.time))
  if (stop.optional) head.append(el('span', 'data-pop-opt', 'Opcional'))
  box.append(head, el('p', 'data-pop-label', stop.label), popLink(stop.placeUrl, 'Abrir en Google Maps', 'place'))
  if (stop.transitUrl) {
    box.append(popLink(stop.transitUrl, `Cómo llegar en transporte público (desde la ${stop.n - 1})`, 'transit'))
  }
  return box
}

/** Ventana de un tramo. */
function legContent(leg: DayMapLeg): HTMLElement {
  const box = el('div', 'data-pop')
  box.dataset.mode = leg.mode
  const head = el('p', 'data-pop-head')
  head.append(el('span', 'data-pop-leg', `De la ${leg.from} a la ${leg.to}`))
  box.append(head, el('p', 'data-pop-label', legSummary(leg)))
  if (leg.line) box.append(el('p', 'data-pop-note', leg.line))
  if (leg.samePlace) return box
  if (!leg.routed) box.append(el('p', 'data-pop-note', 'Trazo en línea recta: el recorrido real, en Google Maps.'))
  box.append(popLink(leg.url, LEG_LINK_TEXTS[leg.mode], 'leg'))
  return box
}

/** Marker de parada: círculo con el número (estilos en day-map.css). */
function makeStopEl(stop: DayMapStop): HTMLDivElement {
  const node = document.createElement('div')
  node.dataset.stopMarker = String(stop.n)
  if (stop.optional) node.dataset.optional = ''
  node.title = `${stop.n} · ${stop.time} · ${stop.label}`
  const n = document.createElement('span')
  n.textContent = String(stop.n)
  node.append(n)
  return node
}

/** Tramo (km en línea recta) a partir del cual un día de viaje se parte en grupos para encuadrar. */
const FRAME_SPLIT_KM = 25

/**
 * Paradas que encuadra el mapa. Normalmente, todas. En un día con un tramo largo (Narita →
 * Tokio, Shin-Osaka → Hiroshima…), las paradas se agrupan cortando por los tramos de más de
 * FRAME_SPLIT_KM; si un grupo tiene más de la mitad de las paradas, se encuadra solo ese (la
 * línea del tramo largo sale del mapa hacia la otra punta, y la lista lleva a ella). Así las
 * paradas de la ciudad no quedan amontonadas en un punto. Si ningún grupo domina (un día
 * repartido entre varias ciudades), se encuadran todas.
 */
function framedStops(day: DayMapDay): readonly DayMapStop[] {
  const groups: DayMapStop[][] = []
  day.stops.forEach((stop, i) => {
    const prev = day.stops[i - 1]
    if (!prev || distanceKm(prev.at, stop.at) > FRAME_SPLIT_KM) groups.push([stop])
    else groups[groups.length - 1].push(stop)
  })
  const largest = groups.reduce((a, b) => (b.length > a.length ? b : a), [])
  return largest.length > day.stops.length / 2 ? largest : day.stops
}

/** Encuadre del día: las paradas de `framedStops` y los tramos entre ellas. */
function dayBounds(day: DayMapDay): LngLatBounds {
  const stops = framedStops(day)
  const ns = new Set(stops.map((s) => s.n))
  const bounds = new LngLatBounds()
  stops.forEach((s) => bounds.extend(s.at))
  day.legs.forEach((l) => {
    if (ns.has(l.from) && ns.has(l.to)) l.coordinates.forEach((c) => bounds.extend(c))
  })
  return bounds
}

export interface DayMapController {
  /** Pinta otro día (tramos, markers) y lo encuadra. */
  show(day: DayMapDay): void
  /** Vuela a la parada `n` del día y abre su ventana. */
  focusStop(n: number): void
  /**
   * Desmonta el mapa y libera su contexto WebGL (map.remove()), el observador del tema y el
   * temporizador de precarga. Después, el controlador ya no sirve.
   */
  destroy(): void
}

export interface DayMapOptions {
  /**
   * Gestos cooperativos de MapLibre (mapa dentro de una página con scroll, como en la home): zoom
   * con Ctrl/⌘ + rueda y arrastre con dos dedos; la rueda y un dedo siguen moviendo la página.
   */
  readonly cooperative?: boolean
}

/**
 * Monta el mapa en la caja [data-day-map] con el día `initial`. `onActive` avisa de la parada
 * con la ventana abierta (o null) para resaltarla en la lista. Sin WebGL devuelve null.
 */
export async function mountDayMap(
  box: HTMLElement,
  initial: DayMapDay,
  onActive: (n: number | null) => void,
  options: DayMapOptions = {},
): Promise<DayMapController | null> {
  await loadMapCss()
  const container = document.createElement('div')
  container.dataset.dayMapCanvas = ''
  // En línea (como en routeMap.ts): maplibre-gl.css llega después y su .maplibregl-map
  // (position: relative) ganaría a una regla de la hoja con la misma especificidad.
  container.style.cssText = 'position:absolute;inset:0'
  box.prepend(container)

  let day = initial
  let map: MapLibreMap
  try {
    map = new MapLibreMap({
      container,
      bounds: dayBounds(day),
      fitBoundsOptions: { padding: fitPadding(box, container), maxZoom: 16 },
      attributionControl: { compact: true },
      locale: LOCALE,
      cooperativeGestures: options.cooperative ?? false,
    })
  } catch {
    // Sin WebGL: sin mapa (la lista de paradas sigue con sus enlaces a Google Maps).
    container.remove()
    return null
  }

  /** Tema del último estilo pedido: descarta respuestas de un tema ya superado. */
  let styleMode: ThemeMode | null = null
  /** Mapa desmontado (destroy): las respuestas que lleguen después se descartan. */
  let destroyed = false
  const requestStyle = (mode: ThemeMode) => {
    styleMode = mode
    loadBasemap(mode)
      .then((base) => {
        // El día se lee al aplicar: si cambió mientras llegaba el estilo, entra el nuevo.
        if (styleMode === mode && !destroyed) map.setStyle(dayStyle(base, mode, day))
      })
      .catch(() => {
        // Sin red: el mapa conserva el último estilo aplicado (o queda vacío la 1.ª vez).
      })
  }
  requestStyle(currentTheme())
  const themeObserver = new MutationObserver(() => {
    const mode = currentTheme()
    if (mode !== styleMode) requestStyle(mode)
  })
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  // Precarga el estilo del otro tema para que el cambio sea inmediato.
  const preloadTimer = window.setTimeout(() => void loadBasemap(currentTheme() === 'dark' ? 'light' : 'dark').catch(() => {}), 1500)

  // A escala de calle, el estilo de OpenFreeMap pide iconos que su sprite no trae («wood-pattern»,
  // «circle-11»): sin ellos no se pinta nada, así que se dan transparentes (sin avisos en consola).
  map.setMissingStyleImageResolver((id) => {
    if (!map.hasImage(id)) map.addImage(id, { width: 1, height: 1, data: new Uint8Array(4) })
  })

  map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
  map.addControl(new ScaleControl({ unit: 'metric' }), 'bottom-left')

  /* ── Paradas ── */
  const markers = new Map<number, { marker: Marker; popup: Popup }>()
  let activeN: number | null = null

  const setActive = (n: number | null) => {
    if (activeN !== null) markers.get(activeN)?.marker.getElement().removeAttribute('data-active')
    activeN = n
    if (n !== null) markers.get(n)?.marker.getElement().setAttribute('data-active', '')
    onActive(n)
  }

  const legPopup = new Popup({ maxWidth: '300px', focusAfterOpen: false, className: 'day-popup' })

  const drawStops = () => {
    markers.forEach(({ marker }) => marker.remove())
    markers.clear()
    setActive(null)
    const offsets = markerOffsets(day)
    // En orden inverso: la parada 1 queda encima si dos se tocan.
    ;[...day.stops].reverse().forEach((stop) => {
      const offset = offsets.get(stop.n) ?? [0, 0]
      const popup = new Popup({ maxWidth: '300px', offset: popupOffset(offset), focusAfterOpen: false, className: 'day-popup' })
      popup.setDOMContent(stopContent(stop))
      popup.on('open', () => {
        legPopup.remove()
        setActive(stop.n)
      })
      popup.on('close', () => {
        if (activeN === stop.n) setActive(null)
      })
      const marker = new Marker({ element: makeStopEl(stop), anchor: 'center', offset })
        .setLngLat(stop.at)
        .setPopup(popup)
        .addTo(map)
      markers.set(stop.n, { marker, popup })
    })
  }

  /**
   * ¿Sigue el mapa con el encuadre del día? Mientras nadie lo mueva, si cambia el tamaño de la
   * caja (fuentes, leyenda en dos líneas, lista más corta en otro día…) se vuelve a encuadrar:
   * con el centro y el zoom de antes, alguna parada podría quedar bajo la leyenda o los controles.
   */
  let framed = true
  const fit = (animate: boolean) => {
    framed = true
    map.fitBounds(dayBounds(day), { padding: fitPadding(box, container), maxZoom: 16, duration: animate ? 600 : 0 })
  }
  // Un gesto (arrastrar, pellizcar, rueda, botones de zoom) deja el encuadre en manos de quien mira.
  map.on('movestart', (e) => {
    if (e.originalEvent) framed = false
  })
  map.on('zoomstart', (e) => {
    if (e.originalEvent) framed = false
  })
  map.on('resize', () => {
    if (framed) fit(false)
  })

  drawStops()

  /* ── Tramos: toque → ventana (las capas existen ya con el primer estilo) ── */
  map.once('load', () => {
    map.on('click', 'legs-hit', (e) => {
      // Un toque en un marker (los tramos acaban en ellos) es de la parada, no del tramo.
      const target = e.originalEvent.target
      if (target instanceof Element && target.closest('[data-stop-marker]')) return
      const i = Number(e.features?.[0]?.properties?.i)
      const leg = day.legs[i]
      if (!leg) return
      if (activeN !== null) markers.get(activeN)?.popup.remove()
      legPopup.setLngLat(e.lngLat).setDOMContent(legContent(leg)).addTo(map)
    })
    map.on('mouseenter', 'legs-hit', () => (map.getCanvas().style.cursor = 'pointer'))
    map.on('mouseleave', 'legs-hit', () => (map.getCanvas().style.cursor = ''))
  })

  return {
    show(next) {
      if (next === day) return
      day = next
      legPopup.remove()
      // Mismo tema, otro día: el estilo (cacheado) se reaplica con los tramos nuevos.
      requestStyle(styleMode ?? currentTheme())
      drawStops()
      fit(true)
    },
    focusStop(n) {
      const entry = markers.get(n)
      const stop = day.stops.find((s) => s.n === n)
      if (!entry || !stop) return
      if (activeN !== null && activeN !== n) markers.get(activeN)?.popup.remove()
      legPopup.remove()
      framed = false
      map.flyTo({
        center: stop.at,
        zoom: Math.max(map.getZoom(), FOCUS_ZOOM),
        // Parada por debajo del centro: su ventana (encima) no choca con la leyenda.
        offset: [0, container.clientHeight * FOCUS_DROP],
        essential: true,
      })
      if (!entry.popup.isOpen()) entry.marker.togglePopup()
    },
    destroy() {
      if (destroyed) return
      destroyed = true
      themeObserver.disconnect()
      window.clearTimeout(preloadTimer)
      legPopup.remove()
      map.remove()
      container.remove()
    },
  }
}
