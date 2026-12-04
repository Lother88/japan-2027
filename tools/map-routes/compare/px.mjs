// node px.mjs <profile> <centerLat> <centerLng> <zoom> x,y [x,y ...]   (viewport 1400x950 screenshot px) -> snapped OSM points
const [profile, la, ln, z, ...pts] = process.argv.slice(2)
const scale = 256 * 2 ** Number(z)
const X = (lng) => (lng + 180) / 360 * scale
const Y = (lat) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale }
const invY = (y) => { const n = Math.PI - 2 * Math.PI * y / scale; return 180 / Math.PI * Math.atan(Math.sinh(n)) }
const x0 = X(+ln), y0 = Y(+la)
const OSRM = { foot: 'https://routing.openstreetmap.de/routed-foot/nearest/v1/foot', car: 'https://routing.openstreetmap.de/routed-car/nearest/v1/driving' }
for (const p of pts) {
  const [px, py] = p.split(',').map(Number)
  const lng = (x0 + px - 700) / scale * 360 - 180, lat = invY(y0 + py - 475)
  const r = await (await fetch(`${OSRM[profile]}/${lng.toFixed(6)},${lat.toFixed(6)}?number=1`, { headers: { 'User-Agent': 'japan-trip-map-builder/1.0' } })).json()
  const w = r.waypoints[0]
  console.log(`${p} -> ${lat.toFixed(6)},${lng.toFixed(6)} snap ${w.location[1]},${w.location[0]} d=${Math.round(w.distance)} ${w.name || ''}`)
  await new Promise(r => setTimeout(r, 1000))
}
