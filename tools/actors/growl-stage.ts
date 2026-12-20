// Usage: node tools/actors/growl-stage.ts <out dir> [--parks compact,sprawling,exposed] [--who firstTimer] [--most 2]
// Actors round twenty, step 2 (R182 (1), 08 section 10.1; gameplay's `tell` with `seen`, Actor.toldAt/toldSeen): real
// nights of the scripted player from the door of each test park; at each growl (the rules' `tell` event) the state the
// tick it came, kept as growl-<park>-<n>-<seen|unseen>.json, with the bearing from the eye to the growler (degrees, left
// positive, as scene-frames.ts --turn takes it) and what followed (its bite, and when). For tools/actors/scene-frames.ts.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { doorNight } from '../night-lead.ts'
import { playNight } from '../night-measure.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'

const args = process.argv.slice(2)
const opt = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined)
const out = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!out) throw new Error('usage: node tools/actors/growl-stage.ts <out dir>')
const parks = (opt('--parks') ?? 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const who = (opt('--who') ?? 'firstTimer') as BreachProfile
const most = Number(opt('--most') ?? 2)
mkdirSync(out, { recursive: true })

for (const park of parks) {
  const start = doorNight(park, 0)
  type Kept = { name: string; state: BreachAct; by: string; at: number; bearing: number; distance: number; bite: string | null }
  const kept: Kept[] = []
  const counts = { seen: 0, unseen: 0 }
  playNight(start, who, ({ after, events }) => {
    if (after.act !== 'breach') return
    for (const k of kept) {
      if (k.bite !== null) continue
      const hit = events.find((e) => (e.kind === 'hurt' || e.kind === 'hit') && ('by' in e ? String(e.by) : '') === k.by)
      const hitBy = events.find((e) => e.kind === 'hit' && String(e.hit.by) === k.by)
      if (hit || hitBy) k.bite = `${(hit ?? hitBy)!.kind} ${((after.breach.tick - k.at) / TICK_HZ).toFixed(2)} s after`
    }
    for (const e of events) {
      if (e.kind !== 'tell' || e.seen === undefined) continue
      const which = e.seen ? 'seen' : 'unseen'
      if (counts[which] >= most) continue
      counts[which]++
      const p = after.breach.player
      const yaw = Math.atan2(-(e.at.x - p.at.x), -(e.at.z - p.at.z))
      const bearing = (Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw)) * 180) / Math.PI
      kept.push({ name: `growl-${park}-${kept.length}-${which}`, state: after, by: String(e.by), at: after.breach.tick, bearing, distance: Math.hypot(e.at.x - p.at.x, e.at.z - p.at.z), bite: null })
    }
  })
  for (const k of kept) {
    writeFileSync(join(out, `${k.name}.json`), JSON.stringify(k.state))
    console.log(`${k.name}: by ${k.by} at ${k.distance.toFixed(1)} m, bearing ${k.bearing.toFixed(0)} deg, t ${(k.at / TICK_HZ).toFixed(1)} s; then ${k.bite ?? 'no bite'}`)
  }
}
