// usage: node osmway.mjs minLng,minLat,maxLng,maxLat "<name regex>"
const [bbox, re] = process.argv.slice(2)
const r = await fetch(`https://api.openstreetmap.org/api/0.6/map.json?bbox=${bbox}`, { headers: { 'User-Agent': 'japan-trip-map-builder/1.0' } })
if (!r.ok) { console.error('OSM API', r.status, await r.text()); process.exit(1) }
const b = await r.json()
const byId = Object.fromEntries(b.elements.filter(e => e.type === 'node').map(n => [n.id, n]))
const rx = new RegExp(re)
for (const w of b.elements.filter(e => e.type === 'way' && e.tags?.highway && rx.test(`${e.tags.name ?? ''} ${e.tags['name:en'] ?? ''} ${e.tags.ref ?? ''}`))) {
  const ns = w.nodes.map(i => byId[i]).filter(Boolean)
  const m = ns[Math.floor(ns.length / 2)]
  console.log(`way/${w.id} ${w.tags.highway} ${w.tags.oneway ?? ''} ${w.tags.name ?? ''} n=${ns.length} ${ns[0]?.lat},${ns[0]?.lon} → mid ${m?.lat},${m?.lon} (node ${m?.id}) → ${ns.at(-1)?.lat},${ns.at(-1)?.lon}`)
}
