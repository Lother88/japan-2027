// node prep.mjs <ROOT> <i>  (1-based line of all.tsv) -> writes ov.js (stored route overlay), prints Google URL + info
import { readFileSync, writeFileSync } from 'node:fs'
const [ROOT, i] = process.argv.slice(2)
const row = readFileSync(new URL('./all.tsv', import.meta.url), 'utf8').trim().split('\n')[Number(i) - 1].split('\t')
const [day, leg, mode, from, to, fa, ta, via, dist, min, key] = row
const routes = JSON.parse(readFileSync(`${ROOT}/src/data/map-routes.json`, 'utf8')).routes
const line = routes[key].coordinates
const tm = { walk: 'walking', taxi: 'driving', bus: 'driving' }
const wp = ''
const tpl = readFileSync(new URL('./ov-template.js', import.meta.url), 'utf8')
writeFileSync(new URL('./ov.js', import.meta.url), tpl.replace('__LINE__', JSON.stringify(line)).replace('__DIST__', String(routes[key].distance)))
console.log(`${day} ${leg} ${mode} ${from} -> ${to} | ours ${dist} m ${min} min`)
console.log(`https://www.google.com/maps/dir/?api=1&origin=${fa}&destination=${ta}${wp}&travelmode=${tm[mode]}`)
