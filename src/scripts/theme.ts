/**
 * theme — interruptores flotantes de tema: claro/oscuro ([data-ttoggle]) y modo neón
 * ([data-ntoggle]).
 *
 * El modo neón es una variante del oscuro: <html> conserva `data-theme="dark"` (todas las reglas
 * del tema oscuro, arte SVG incluido, siguen aplicando) y suma `data-skin="neon"`, bajo el que
 * index.css remapea la paleta y añade los brillos. Semántica de los botones:
 *   - Neón: lo enciende (forzando el oscuro) o lo apaga (se queda en el oscuro normal).
 *   - Claro/oscuro: alterna el tema; desde neón pasa a claro y apaga el neón.
 *
 * Al pulsar, el cambio va en una View Transition cuyo círculo nace en el botón pulsado
 * (theme-transition.ts). Los atributos de <html> se cambian dentro del callback de la transición
 * (de forma síncrona) y se persisten en localStorage['jp-theme'] y ['jp-skin'] (lo lee el
 * anti-FOUC de Base.astro). El botón de tema mantiene su nombre accesible, que describe la
 * acción («Activar tema oscuro/claro»); el de neón tiene nombre fijo («Modo neón») y su estado
 * va en aria-pressed. Mientras dura una transición, los clics se ignoran (guard anti doble clic).
 * Quien deba reaccionar al tema (el mapa) observa `data-theme` en <html>.
 */
import { originOf, swapTheme } from '@/scripts/theme-transition'
import { NEON_SKIN, SKIN_STORAGE_KEY, THEME_STORAGE_KEY, currentTheme, isNeon, type ThemeMode } from '@/lib/themeMode'

const themeButton = document.querySelector<HTMLButtonElement>('[data-ttoggle]')
const neonButton = document.querySelector<HTMLButtonElement>('[data-ntoggle]')

/** Estado visual completo: tema y, solo en oscuro, la variante neón. */
interface Look {
  readonly mode: ThemeMode
  readonly neon: boolean
}

/** Nombre accesible del botón de tema y estado del de neón (el HTML sale con los del claro). */
function syncButtons({ mode, neon }: Look) {
  if (themeButton) {
    const label = mode === 'dark' ? 'Activar tema claro' : 'Activar tema oscuro'
    themeButton.setAttribute('aria-label', label)
    themeButton.title = label
  }
  neonButton?.setAttribute('aria-pressed', String(neon))
}

/** Guarda una preferencia; sin localStorage, el cambio sigue funcionando en memoria. */
function persist(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // localStorage no disponible: el tema sigue funcionando en memoria
  }
}

/** Aplica el aspecto al documento, lo persiste y actualiza los botones (idempotente). */
function applyLook(look: Look) {
  const root = document.documentElement
  const neon = look.neon && look.mode === 'dark'
  root.setAttribute('data-theme', look.mode)
  if (neon) root.setAttribute('data-skin', NEON_SKIN)
  else root.removeAttribute('data-skin')
  persist(THEME_STORAGE_KEY, look.mode)
  persist(SKIN_STORAGE_KEY, neon ? NEON_SKIN : null)
  syncButtons({ mode: look.mode, neon })
}

let busy = false

function swapTo(next: Look, origin: Element) {
  if (busy) return
  busy = true
  swapTheme({
    origin: originOf(origin),
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    commit: () => applyLook(next),
  }).finally(() => {
    busy = false
  })
}

syncButtons({ mode: currentTheme(), neon: isNeon() })

// Claro ↔ oscuro; desde neón, a claro (el neón se apaga con él).
themeButton?.addEventListener('click', () => {
  swapTo({ mode: currentTheme() === 'dark' ? 'light' : 'dark', neon: false }, themeButton)
})

// Neón encendido (siempre sobre el oscuro) ↔ oscuro normal.
neonButton?.addEventListener('click', () => {
  swapTo({ mode: 'dark', neon: !isNeon() }, neonButton)
})
