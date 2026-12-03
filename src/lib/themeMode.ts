/**
 * Tema claro/oscuro y modo neón: tipos, claves de persistencia y lectura del estado vigente.
 *
 * La fuente de verdad son los atributos de <html>: `data-theme` (claro/oscuro) y `data-skin`
 * (variante «neon» del tema oscuro). Los fija antes del primer pintado el script anti-FOUC de
 * layouts/Base.astro y los cambia scripts/theme.ts. Quien necesite reaccionar al tema (el
 * mapa) observa `data-theme`: el modo neón mantiene `data-theme="dark"`, así que para él es
 * el tema oscuro.
 */
export type ThemeMode = 'light' | 'dark'

/** Clave en localStorage (la misma que lee el anti-FOUC de Base.astro). */
export const THEME_STORAGE_KEY = 'jp-theme'

/**
 * Clave del modo neón en localStorage: «neon» si está activo; sin valor, apagado. Solo cuenta
 * con el tema oscuro (el anti-FOUC de Base.astro lo ignora si el tema guardado es claro).
 */
export const SKIN_STORAGE_KEY = 'jp-skin'

/** Valor de `data-skin` en <html> (y en localStorage) con el modo neón activo. */
export const NEON_SKIN = 'neon'

/** Tema vigente según `data-theme` en <html> (claro si falta). */
export function currentTheme(): ThemeMode {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light'
}

/** ¿Está activo el modo neón? (`data-skin="neon"` en <html>, siempre sobre el tema oscuro). */
export function isNeon(): boolean {
  return document.documentElement.getAttribute('data-skin') === NEON_SKIN
}
