/**
 * day-maps-inline — home: el mapa de cada día dentro del itinerario (DayWithMap).
 *
 * Pestañas «Plan | Mapa» ([data-dv], solo por debajo de WIDE_QUERY; en escritorio ancho los dos
 * paneles se ven a la vez y las pestañas no):
 *  - Patrón tabs con activación automática: clic o flechas ←/→, Inicio y Fin. La pestaña
 *    elegida lleva aria-selected y es la única con tabindex 0; el panel que no se ve es `inert`.
 *  - Los paneles van lado a lado en un carril con scroll-snap horizontal: la pestaña desplaza el
 *    carril y, al deslizar con el dedo, la pestaña sigue al panel que queda (al acabar el scroll).
 *  - El carril toma el alto del panel visible (ResizeObserver: si el plan crece, crece con él);
 *    al cambiar a un panel más corto desde lo hondo del plan, la vista sube al principio del panel.
 *
 * Mapas: MapLibre (~1 MB) y su CSS van en el chunk de features/map/dayMap.ts, pedido la primera
 * vez que una caja [data-dv-map] se acerca a la pantalla (IntersectionObserver con MOUNT_MARGIN).
 * Con las pestañas, la caja del panel oculto queda recortada por el carril y no cuenta como
 * visible: el mapa se monta al enseñar el panel. Los navegadores limitan los contextos WebGL
 * (~16, y «La ruta» ya usa uno), así que vive un máximo de MAX_LIVE mapas de día: al montar
 * otro se desmonta el que hace más que no se ve (`destroy`), y vuelve a montarse si se vuelve a
 * él. Gestos cooperativos: la rueda y un dedo mueven la página; Ctrl/⌘ + rueda o dos dedos, el
 * mapa. Sin WebGL o sin red para el chunk, la caja enseña un aviso con el enlace a /mapa (la
 * leyenda y el resumen siguen ahí).
 */
import type { DayMapController } from '@/features/map/dayMap'
import type { DayMapDay } from '@/features/map/dayMapData'

/** Mismo punto de corte que day-with-map.css: desde aquí, plan y mapa en dos columnas. */
const WIDE_QUERY = '(min-width: 1200px)'
/** Mapas de día vivos a la vez, como mucho. */
const MAX_LIVE = 3
/** Margen (vertical) con el que se monta un mapa antes de entrar en pantalla. */
const MOUNT_MARGIN = '300px 0px'
/** Espera tras el último evento de scroll del carril si no hay `scrollend`. */
const SETTLE_MS = 120

const wide = window.matchMedia(WIDE_QUERY)
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')

function readDays(): Map<number, DayMapDay> {
  try {
    const days = JSON.parse(document.getElementById('day-maps-data')?.textContent ?? '[]') as DayMapDay[]
    return new Map(days.map((d) => [d.id, d]))
  } catch {
    return new Map()
  }
}

/* ── Pestañas «Plan | Mapa» ─────────────────────────────────────────────── */

function setupTabs(root: HTMLElement): void {
  const bar = root.querySelector<HTMLElement>('[data-dv-bar]')
  const track = root.querySelector<HTMLElement>('[data-dv-track]')
  const tabs = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-dv-tab]'))
  const panes = Array.from(root.querySelectorAll<HTMLElement>('[data-dv-pane]'))
  if (!bar || !track || tabs.length !== 2 || panes.length !== 2) return
  const labels = panes.map((p) => p.getAttribute('aria-labelledby') ?? '')
  let active = 0

  /** El carril, al alto del panel visible (en escritorio ancho, el suyo). */
  const fitHeight = () => {
    track.style.height = wide.matches ? '' : `${panes[active].offsetHeight}px`
  }

  /** Atributos de pestañas y paneles según el panel activo y el ancho. */
  const apply = () => {
    const tabbed = !wide.matches
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-selected', String(i === active))
      tab.tabIndex = i === active ? 0 : -1
    })
    panes.forEach((pane, i) => {
      pane.toggleAttribute('inert', tabbed && i !== active)
      // En escritorio ancho no hay pestañas: los paneles son contenido normal.
      if (tabbed) {
        pane.setAttribute('role', 'tabpanel')
        pane.setAttribute('aria-labelledby', labels[i])
      } else {
        pane.removeAttribute('role')
        pane.removeAttribute('aria-labelledby')
      }
    })
    fitHeight()
  }

  /** Si el principio del carril quedó por encima de las pestañas (sticky), sube hasta él. */
  const alignTop = () => {
    const line = bar.getBoundingClientRect().bottom
    const top = track.getBoundingClientRect().top
    if (top < line - 1) window.scrollBy({ top: top - line, behavior: 'instant' })
  }

  const select = (i: number, scroll: boolean) => {
    if (i !== active) {
      active = i
      apply()
      alignTop()
    }
    if (scroll) track.scrollTo({ left: i * track.clientWidth, behavior: reduce.matches ? 'instant' : 'smooth' })
  }

  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i, true)))

  bar.addEventListener('keydown', (e) => {
    const keys: Record<string, number> = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: tabs.length - 1 }
    if (!(e.key in keys)) return
    e.preventDefault()
    const i = (keys[e.key] + tabs.length) % tabs.length
    select(i, true)
    tabs[i].focus()
  })

  // Al acabar un deslizamiento (o un desplazamiento por la pestaña), el panel que queda manda.
  let settle = 0
  const settled = () => {
    window.clearTimeout(settle)
    if (wide.matches) return
    const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth))
    if (i !== active && panes[i]) select(i, false)
  }
  track.addEventListener(
    'scroll',
    () => {
      window.clearTimeout(settle)
      settle = window.setTimeout(settled, SETTLE_MS)
    },
    { passive: true },
  )
  track.addEventListener('scrollend', settled)

  new ResizeObserver(fitHeight).observe(panes[0])
  new ResizeObserver(fitHeight).observe(panes[1])
  // Si cambia el ancho del carril (giro del móvil, ventana), sigue en el panel activo.
  let trackWidth = 0
  new ResizeObserver(() => {
    if (wide.matches || track.clientWidth === trackWidth) return
    trackWidth = track.clientWidth
    track.scrollLeft = active * trackWidth
  }).observe(track)
  wide.addEventListener('change', apply)

  apply()
  // Transición del alto solo a partir de aquí (el primer ajuste no se anima)
  requestAnimationFrame(() => track.setAttribute('data-dv-ready', ''))
}

/* ── Mapas de cada día ──────────────────────────────────────────────────── */

interface Slot {
  readonly box: HTMLElement
  readonly day: DayMapDay
  /** En pantalla (o a MOUNT_MARGIN) ahora mismo. */
  visible: boolean
  /** Última vez que entró o salió de pantalla (para desmontar el que hace más que no se ve). */
  seen: number
  controller: DayMapController | null
  pending: boolean
  /** Sube al desmontar: un montaje en curso de una generación anterior se descarta al llegar. */
  generation: number
}

type DayMapModule = typeof import('@/features/map/dayMap')
let chunk: Promise<DayMapModule> | null = null

const slots = new Map<Element, Slot>()

/** Sin mapa posible (sin WebGL o sin red para el chunk): aviso con el enlace a /mapa. */
function showFallback(slot: Slot): void {
  slot.box.setAttribute('data-map-failed', '')
  slot.box.querySelector<HTMLElement>('[data-dv-map-fallback]')?.removeAttribute('hidden')
}

function unmount(slot: Slot): void {
  slot.generation++
  slot.pending = false
  slot.controller?.destroy()
  slot.controller = null
  slot.box.removeAttribute('data-map-ready')
}

/** Deja sitio para un mapa más: desmonta, de los otros vivos, primero los que no se ven y, entre ellos, el más antiguo. */
function makeRoom(except: Slot): void {
  const others = [...slots.values()].filter((s) => s !== except && (s.controller || s.pending))
  others.sort((a, b) => Number(a.visible) - Number(b.visible) || a.seen - b.seen)
  while (others.length >= MAX_LIVE) unmount(others.shift()!)
}

function mount(slot: Slot): void {
  if (slot.controller || slot.pending || slot.box.hasAttribute('data-map-failed')) return
  makeRoom(slot)
  slot.pending = true
  const generation = slot.generation
  chunk ??= import('@/features/map/dayMap')
  chunk
    .then(({ mountDayMap }) => mountDayMap(slot.box, slot.day, () => {}, { cooperative: true }))
    .then((controller) => {
      if (generation !== slot.generation) {
        // Desmontado mientras cargaba: fuera también el que acaba de llegar.
        controller?.destroy()
        return
      }
      slot.pending = false
      if (!controller) return showFallback(slot)
      slot.controller = controller
      slot.box.setAttribute('data-map-ready', '')
    })
    .catch(() => {
      // Sin red para el chunk: aviso en esta caja; la próxima podrá volver a pedirlo.
      chunk = null
      if (generation !== slot.generation) return
      slot.pending = false
      showFallback(slot)
    })
}

const days = readDays()
const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-dv]'))
roots.forEach(setupTabs)

if (days.size > 0) {
  const io = new IntersectionObserver(
    (entries) => {
      const now = performance.now()
      entries.forEach((en) => {
        const slot = slots.get(en.target)
        if (!slot) return
        slot.visible = en.isIntersecting
        slot.seen = now
        if (en.isIntersecting) mount(slot)
      })
    },
    { rootMargin: MOUNT_MARGIN },
  )
  document.querySelectorAll<HTMLElement>('[data-dv-map]').forEach((box) => {
    const day = days.get(Number(box.dataset.dvMap))
    if (!day) return
    slots.set(box, { box, day, visible: false, seen: 0, controller: null, pending: false, generation: 0 })
    io.observe(box)
  })
}
