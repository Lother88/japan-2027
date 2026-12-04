const OSRM = { foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/foot', car: 'https://routing.openstreetmap.de/routed-car/route/v1/driving' }
const [profile, ...pts] = process.argv.slice(2)  // pts as lat,lng
const coords = pts.map(p => { const [la, ln] = p.split(','); return `${ln},${la}` }).join(';')
const res = await fetch(`${OSRM[profile]}/${coords}?steps=true&overview=false`, { headers: { 'User-Agent': 'japan-trip-map-builder/1.0' } })
const b = await res.json()
const r = b.routes[0]
console.log(`${r.distance.toFixed(0)} m, ${(r.duration/60).toFixed(0)} min`)
const agg = []
for (const leg of r.legs) for (const s of leg.steps) { const n = (s.name || '(sin nombre)') + (s.ref ? ` [${s.ref}]` : ''); const last = agg[agg.length-1]; if (last && last.n === n) last.d += s.distance; else agg.push({ n, d: s.distance, at: s.maneuver.location }) }
for (const a of agg) if (a.d > 0) console.log(`  ${Math.round(a.d)} m  ${a.n}  @${a.at[1].toFixed(5)},${a.at[0].toFixed(5)}`)
