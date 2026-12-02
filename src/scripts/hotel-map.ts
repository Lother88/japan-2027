/**
 * hotel-map — arranque diferido de los mapas de zona de /hoteles-mapa/ (cajas [data-zone-map]).
 *
 * Como scripts/map.ts: MapLibre y su CSS van en un chunk aparte (features/hotels/hotelMap.ts)
 * que se pide la primera vez que una caja queda a 400 px de la pantalla; cada mapa se monta
 * cuando le toca, así que las seis instancias no compiten en la carga inicial.
 */
const boxes = document.querySelectorAll<HTMLElement>('[data-zone-map]')

if (boxes.length > 0) {
  let chunk: Promise<typeof import('@/features/hotels/hotelMap')> | null = null

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const box = entry.target as HTMLElement
        io.unobserve(box)
        chunk ??= import('@/features/hotels/hotelMap')
        chunk
          .then(({ mountZoneMap }) => mountZoneMap(box))
          .then(() => box.setAttribute('data-map-ready', ''))
          .catch(() => {
            // Sin red para el chunk: la caja queda vacía; la lista de al lado sigue enlazando a Booking.
            chunk = null
          })
      }
    },
    { rootMargin: '400px 0px' },
  )
  boxes.forEach((box) => io.observe(box))
}
