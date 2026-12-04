import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const ROOT = process.argv[2]
const m = (p) => import(pathToFileURL(join(ROOT, 'src', p)).href)
const { itinerary } = await m('data/itinerary.ts')
const { hotels } = await m('data/hotels.ts')
const { PLACES } = await m('data/places.ts')
const { LEG_OVERRIDES } = await m('data/legOverrides.ts')
const { dayStay, isDayMapped, mapLegs, legProfile, routeKey, HOTEL_RETURN_STEP } = await m('features/map/dayLegs.ts')
const routes = JSON.parse(readFileSync(join(ROOT, 'src/data/map-routes.json'), 'utf8')).routes
const tpl = readFileSync('ov-template.js', 'utf8')
mkdirSync('hfinal', { recursive: true })
const tm = { walk: 'walking', taxi: 'driving', bus: 'driving' }
let i = 0
for (const day of itinerary) {
  const stay = dayStay(day, hotels)
  if (!isDayMapped(day, PLACES, stay)) continue
  for (const leg of mapLegs(day, PLACES, LEG_OVERRIDES, stay)) {
    if (leg.from.stepIndex !== -1 && leg.to.stepIndex !== HOTEL_RETURN_STEP) continue
    const p = legProfile(leg)
    if (!['foot', 'car', 'foot-road'].includes(p)) continue
    const r = routes[routeKey(p, leg.from.at, leg.to.at, leg.via)]
    i++
    const n = String(i).padStart(2, '0')
    writeFileSync(`hfinal/ov${n}.js`, tpl.replace('__LINE__', JSON.stringify(r.coordinates)).replace('__DIST__', String(r.distance)))
    const ll = (a) => `${a[1]},${a[0]}`
    console.log(`${n} d${day.id} ${leg.mode} ${leg.from.maps} -> ${leg.to.maps} ${r.distance}m https://www.google.com/maps/dir/?api=1&origin=${ll(leg.from.at)}&destination=${ll(leg.to.at)}&travelmode=${tm[leg.mode]}`)
  }
}
