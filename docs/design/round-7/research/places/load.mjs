// Reads one place that dump.ts wrote and prints its pens, its animals awake and its distances; imports nothing from src/.
// Usage: node docs/design/round-7/research/places/load.mjs <compact|sprawling|exposed|thin|rich|fenced> [night seed, 1 to 5]
import { readFileSync } from 'node:fs'
const [name = 'compact', seed = '1'] = process.argv.slice(2)
const place = JSON.parse(readFileSync(new URL(`./${name}.json`, import.meta.url), 'utf8'))
const n = place.nights.find((x) => x.nightSeed === Number(seed)) ?? place.nights[0]
const w = (d) => (d ? `${d.metres} m, ${d.walkS} s walked, ${d.sprintS} s sprinted` : 'not joined')
console.log(`${place.place} (${place.kind}, built by ${place.builtBy}, day seed ${place.daySeed}), night seed ${n.nightSeed}: ${n.size.metres.w} by ${n.size.metres.h} m`)
console.log(`way out (${n.wayOut.kind}) from the tunnel mouth: ${w(n.wayOut.fromTunnelMouth)}; jobs ${n.jobs.needed} of ${n.jobs.onTheBoard}; the walk through the ${n.jobs.needed} first: ${n.walks.routeKJobs.metres} m, ${n.walks.routeKJobs.walkS} s`)
console.log('pens:')
for (const p of n.pens) console.log(`  ${p.id} ${p.species} ${p.night} awake ${p.headsAwake}, ${p.sideM?.w ?? '?'} by ${p.sideM?.h ?? '?'} m, gate from the mouth ${w(p.fromTunnelMouth)}, to the way out ${p.toWayOut?.metres ?? '-'} m`)
for (const g of n.grounds) console.log(`  ground ${g.id} ${g.name}: ${g.head} head, ${g.species ?? 'no hunters'}, front gate from the mouth ${w(g.fromTunnelMouth)}`)
console.log('awake:', Object.entries(n.awake).map(([k, v]) => `${k} ${v.heads}${v.packs ? ` in ${v.packs} packs` : ''}`).join(', '))
for (const s of n.stations.filter((x) => x.rounds > 0)) console.log(`  rack ${s.rounds} rounds at cell ${s.col},${s.row}: from the mouth ${w(s.fromTunnelMouth)}`)
