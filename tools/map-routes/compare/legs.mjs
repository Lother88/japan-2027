import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
const ROOT = process.argv[2]
const m = (p) => import(pathToFileURL(join(ROOT, 'src', p)).href)
const { itinerary } = await m('data/itinerary.ts')
const { PLACES } = await m('data/places.ts')
const { LEG_OVERRIDES } = await m('data/legOverrides.ts')
const { isDayMapped, legProfile, mapLegs, routeKey } = await m('features/map/dayLegs.ts')
const routes = JSON.parse(readFileSync(join(ROOT, 'src/data/map-routes.json'), 'utf8')).routes
for (const day of itinerary) {
  if (day.id < Number(process.argv[3] ?? 12) || day.id > Number(process.argv[4] ?? 99) || !isDayMapped(day, PLACES)) continue
  for (const leg of mapLegs(day, PLACES, LEG_OVERRIDES)) {
    const profile = legProfile(leg)
    if (leg.samePlace || !profile || !["foot","car","foot-road"].includes(profile)) continue
    const r = routes[routeKey(profile, leg.from.at, leg.to.at, leg.via)]
    const ll = (a) => `${a[1]},${a[0]}`
    console.log([day.id, `${leg.from.n}->${leg.to.n}#${leg.to.stepIndex}`, leg.mode, leg.from.maps, leg.to.maps, ll(leg.from.at), ll(leg.to.at), leg.via.map(ll).join('|'), r ? r.distance : '-', r ? Math.round(r.duration/60) : "-", routeKey(profile, leg.from.at, leg.to.at, leg.via)].join('\t'))
  }
}
