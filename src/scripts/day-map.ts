/**
 * day-map — página /mapa: día elegido, lista de paradas y arranque del mapa.
 *
 * - Día: el de `?dia=NN` en la URL si sale en /mapa; si no, el primero. Los chips
 *   ([data-day-chip]) son enlaces `?dia=NN` (sin JS recargan la página); con JS cambian de día
 *   sin recargar y dejan la URL al día (replaceState), lista para compartir.
 * - Resumen de lo que se anda ([data-day-effort], uno por día): solo el del día visible.
 * - Lista ([data-day-stops], una por día, solo la del día visible): tocar una parada
 *   ([data-stop-btn]) vuela a su marker y abre su ventana; la parada con la ventana abierta
 *   queda marcada (`data-active`).
 * - Mapa: MapLibre (~1 MB) y su CSS van en un chunk aparte (features/map/dayMap.ts), pedido nada
 *   más cargar: aquí el mapa es el contenido principal. Los datos de los días los deja la página
 *   en <script id="mapa-data" type="application/json"> (features/map/dayMapData.ts).
 */
import type { DayMapController } from '@/features/map/dayMap'
import type { DayMapDay } from '@/features/map/dayMapData'

const root = document.querySelector<HTMLElement>('[data-mapa]')
const box = root?.querySelector<HTMLElement>('[data-day-map]')

function readDays(): DayMapDay[] {
  try {
    return JSON.parse(document.getElementById('mapa-data')?.textContent ?? '[]') as DayMapDay[]
  } catch {
    return []
  }
}

const days = readDays()

if (root && box && days.length > 0) {
  const chips = root.querySelectorAll<HTMLAnchorElement>('[data-day-chip]')
  const lists = root.querySelectorAll<HTMLElement>('[data-day-stops]')
  const efforts = root.querySelectorAll<HTMLElement>('[data-day-effort]')
  const byId = (id: number) => days.find((d) => d.id === id)

  const fromUrl = Number(new URLSearchParams(location.search).get('dia'))
  let current = byId(fromUrl) ?? days[0]
  let controller: DayMapController | null = null

  const visibleList = () => root.querySelector<HTMLElement>(`[data-day-stops="${current.id}"]`)

  /** Marca en la lista la parada con la ventana abierta (o ninguna). */
  const markActive = (n: number | null) => {
    visibleList()
      ?.querySelectorAll<HTMLElement>('[data-stop-btn]')
      .forEach((b) => b.toggleAttribute('data-active', Number(b.dataset.stopBtn) === n))
  }

  /** Chips, resumen y lista del día `day` (y el mapa, si ya está). */
  const render = (day: DayMapDay) => {
    current = day
    chips.forEach((chip) => {
      const on = Number(chip.dataset.dayChip) === day.id
      if (on) chip.setAttribute('aria-current', 'true')
      else chip.removeAttribute('aria-current')
      if (on) chip.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    })
    lists.forEach((list) => (list.hidden = Number(list.dataset.dayStops) !== day.id))
    efforts.forEach((effort) => (effort.hidden = Number(effort.dataset.dayEffort) !== day.id))
    controller?.show(day)
  }

  chips.forEach((chip) => {
    chip.addEventListener('click', (e) => {
      const day = byId(Number(chip.dataset.dayChip))
      if (!day) return
      e.preventDefault()
      if (day === current) return
      render(day)
      const url = new URL(location.href)
      url.searchParams.set('dia', String(day.id))
      history.replaceState(history.state, '', url)
    })
  })

  root.addEventListener('click', (e) => {
    const button = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-stop-btn]') : null
    if (button) controller?.focusStop(Number(button.dataset.stopBtn))
  })

  // La página sale con el primer día: si la URL pide otro, se cambia antes de montar el mapa.
  if (current !== days[0]) render(current)

  import('@/features/map/dayMap')
    .then(({ mountDayMap }) => mountDayMap(box, current, markActive))
    .then((c) => {
      controller = c
      // Si el día cambió mientras cargaba el chunk, el mapa lo alcanza.
      c?.show(current)
      if (c) box.setAttribute('data-map-ready', '')
    })
    .catch(() => {
      // Sin red para el chunk: sin mapa; la lista sigue con sus enlaces a Google Maps.
    })
}
