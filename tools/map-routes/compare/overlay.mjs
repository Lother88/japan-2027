// node overlay.mjs <ROOT> <profile> <lat,lng> [via lat,lng ...] <lat,lng>  -> prints JS function source drawing the route (from OSRM live) over Google Maps
const [ROOT, profile, ...pts] = process.argv.slice(2)
const OSRM = { foot: 'https://routing.openstreetmap.de/routed-foot/route/v1/foot', car: 'https://routing.openstreetmap.de/routed-car/route/v1/driving' }
const coords = pts.map(p => { const [la, ln] = p.split(','); return `${ln},${la}` }).join(';')
const r = await fetch(`${OSRM[profile]}/${coords}?overview=full&geometries=geojson`, { headers: { 'User-Agent': 'japan-trip-map-builder/1.0' } })
const b = await r.json()
const line = b.routes[0].geometry.coordinates
const fn = `async () => {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let m; for (let i = 0; i < 30; i++) { m = location.href.match(/@(-?[0-9.]+),(-?[0-9.]+),([0-9.]+)z/); if (m) break; await sleep(500) }
  if (!m) return 'no view';
  await sleep(1500);
  m = location.href.match(/@(-?[0-9.]+),(-?[0-9.]+),([0-9.]+)z/);
  const [lat0, lng0, z] = [+m[1], +m[2], +m[3]];
  const scale = 256 * Math.pow(2, z);
  const X = (lng) => (lng + 180) / 360 * scale;
  const Y = (lat) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * scale };
  const cx = innerWidth / 2, cy = innerHeight / 2, x0 = X(lng0), y0 = Y(lat0);
  const line = ${JSON.stringify(line)};
  const d = line.map(([lng, lat], i) => (i ? 'L' : 'M') + (cx + X(lng) - x0).toFixed(1) + ' ' + (cy + Y(lat) - y0).toFixed(1)).join(' ');
  document.getElementById('osm-overlay')?.remove();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = 'osm-overlay';
  svg.setAttribute('style', 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:99999');
  svg.innerHTML = '<path d="' + d + '" fill="none" stroke="#e00" stroke-width="3" stroke-opacity="0.85" stroke-dasharray="6 4"/>';
  document.body.appendChild(svg);
  return 'ok z=' + z + ' pts=' + line.length + ' dist=${Math.round(b.routes[0].distance)}';
}`
process.stdout.write(fn)
