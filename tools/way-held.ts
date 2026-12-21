// Usage: node tools/way-held.ts [built parks, default WAY_PARKS.built] [--seconds=300] [--rows] [--no-grounds] [--before] [--json=file]
// R213 (the coordinating session's, 2026-12-21): the headlong walker (src/core/testing/headlong.ts) over the map's night
// of the three test parks and the built ones: to each ringed place from the checkpoint, every other ringed place and the
// middle of every cell of every fenced ground. Per park, the longest time a walk went without getting nearer its place
// (held) and what held it; per kind of thing, the worst over the parks and how many walks it held a minute or more.
// `--before` lays the nights without R214's ways out of the grounds (WAY_APPROACH.waysOut.on false).
import { writeFileSync } from 'node:fs'
import { WAY_APPROACH, WAY_PARKS } from '../src/core/data/mapNight.ts'
import { wayParks } from '../src/core/testing/wayParks.ts'
import { FENCES, heldWalks, type HeldWalk } from '../src/core/testing/heldParks.ts'

const args = process.argv.slice(2)
const count = Number(args.find((a) => !a.startsWith('--')) ?? WAY_PARKS.built)
const seconds = Number(args.find((a) => a.startsWith('--seconds='))?.split('=')[1] ?? 300)
const rows = args.includes('--rows')
const grounds = !args.includes('--no-grounds')
const json = args.find((a) => a.startsWith('--json='))?.split('=')[1]
if (args.includes('--before')) (WAY_APPROACH.waysOut as { on: boolean }).on = false
const all: { park: string; walks: readonly HeldWalk[] }[] = []
const byKind = new Map<string, { worst: number; park: string; walk: HeldWalk | null; minute: number; walks: number }>()
const fmt = (w: HeldWalk): string => `${w.held.seconds.toFixed(0)} s ${w.from} -> ${w.to} at ${w.held.at.x.toFixed(1)},${w.held.at.z.toFixed(1)} (${w.held.kind ?? 'nothing'} ${w.held.id ?? ''})${w.reached ? '' : ', not reached'}`
for (const p of wayParks(count)) {
  const walks = heldWalks(p.act, seconds, grounds)
  all.push({ park: p.name, walks })
  const worst = [...walks].sort((a, b) => b.held.seconds - a.held.seconds)[0]
  const fence = [...walks].filter((w) => w.held.kind !== null && FENCES.has(w.held.kind)).sort((a, b) => b.held.seconds - a.held.seconds)[0]
  console.log(`${p.name.padEnd(13)} walks ${String(walks.length).padStart(4)}, not reached ${String(walks.filter((w) => !w.reached).length).padStart(3)}; longest held ${worst === undefined ? '-' : fmt(worst)}; at a fence ${fence === undefined ? '-' : fmt(fence)}`)
  for (const w of walks) {
    const kind = w.held.kind ?? 'nothing'
    const k = byKind.get(kind) ?? { worst: 0, park: '', walk: null, minute: 0, walks: 0 }
    k.walks += 1
    if (w.held.seconds >= 60) k.minute += 1
    if (w.held.seconds > k.worst) Object.assign(k, { worst: w.held.seconds, park: p.name, walk: w })
    byKind.set(kind, k)
    if (rows && w.held.seconds >= 60) console.log(`  ${fmt(w)}`)
  }
}
console.log('\nby what held it (the walk\'s longest), over every walk:')
for (const [kind, k] of [...byKind].sort((a, b) => b[1].worst - a[1].worst)) console.log(`  ${kind.padEnd(12)} walks ${String(k.walks).padStart(5)}, a minute or more ${String(k.minute).padStart(4)}; worst ${k.park}: ${k.walk === null ? '-' : fmt(k.walk)}`)
if (json !== undefined) writeFileSync(json, JSON.stringify(all))
