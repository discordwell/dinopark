// Usage: node tools/way-reads.ts [--who firstTimer,slow,skilled] [--parks compact,sprawling,exposed] [--seeds 1,2,3]
// lane/way, 2026-12-19 (R182 (4): "Tune the time to tighten so that a pair reaches a player who reads in the open, and a
// player with a fence at their back usually finishes: your bots measure both"): the map readers' nights of
// tools/way-nights.ts, forked at each reading begun with a hunter pack's animal alive within WAY_MEASURE.pairNearMetres.
// In the fork the player reads there from the loosest circle (BEARINGS.loosest), standing, the map held up, for at most
// WAY_MEASURE.forkSeconds, and the fork counts: finished (the circle at BEARINGS.tightestStanding), knocked down by a
// warning (R81), hurt or hit while up; each split by in the open or with a fence within WAY_MEASURE.backToFenceMetres.
import type { BreachProfile } from '../src/core/data/bot.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import type { GameState } from '../src/contract/game.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { BEARINGS, WAY_MEASURE } from '../src/core/data/mapNight.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { advanceGame } from '../src/core/game.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { levelColliders } from '../src/level/geometry.ts'
import { playNight } from './night-measure.ts'
import { doorNight } from './night-lead.ts'

type Outcome = 'finished' | 'knocked' | 'hurt' | 'neither'
interface Fork { readonly open: boolean; readonly outcome: Outcome; readonly seconds: number }

function fork(from: GameState): { outcome: Outcome; seconds: number } {
  if (from.act !== 'breach' || from.breach.mapNight === undefined) return { outcome: 'neither', seconds: 0 }
  const { circleMetres, fanDegrees } = BEARINGS.loosest
  let s: GameState = { ...from, breach: { ...from.breach, mapNight: { ...from.breach.mapNight, bearings: { ...from.breach.mapNight.bearings, circleMetres, fanDegrees } } } }
  const ticks = Math.round(WAY_MEASURE.forkSeconds * TICK_HZ)
  for (let i = 0; i < ticks; i++) {
    const next = advanceGame(s, { act: 'breach', input: { ...IDLE_INPUT, map: true } })
    if (!next.ok) throw new Error('refused')
    if (next.events.some((e) => e.kind === 'hurt' || e.kind === 'hit')) return { outcome: 'hurt', seconds: i / TICK_HZ }
    s = next.state
    if (s.act !== 'breach') return { outcome: 'neither', seconds: i / TICK_HZ }
    if (s.breach.map?.knocked === true) return { outcome: 'knocked', seconds: i / TICK_HZ }
    if ((s.breach.mapNight?.bearings.circleMetres ?? Infinity) <= BEARINGS.tightestStanding.circleMetres + 1e-9) return { outcome: 'finished', seconds: i / TICK_HZ }
  }
  return { outcome: 'neither', seconds: WAY_MEASURE.forkSeconds }
}

function forksOf(park: ReferenceParkName, seed: number, who: BreachProfile): Fork[] {
  const start = withWay(doorNight(park, seed), 'map')
  const level = start.level
  const out: Fork[] = []
  playNight(start, who, (t) => {
    if (t.after.act !== 'breach' || t.before.act !== 'breach') return
    const w = t.mind.way
    const a = t.after.breach
    if (w === undefined || w.readingSince !== (t.before.breach.tick as number)) return
    if (!a.actors.some((x) => x.pack !== null && x.mode !== 'dead' && distance(x.at, a.player.at) <= WAY_MEASURE.pairNearMetres)) return
    const m = WAY_MEASURE.backToFenceMetres
    const p = a.player.at
    const near = collidersIn(levelColliders(level), { min: { x: p.x - m, z: p.z - m }, max: { x: p.x + m, z: p.z + m } }, (c) => c.blocksMove)
    const open = !near.some((c) => signedDistance(c.shape, p).distance <= m)
    out.push({ open, ...fork(t.after) })
  })
  return out
}

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const whos = flag('--who', 'firstTimer,slow,skilled').split(',') as BreachProfile[]
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const seeds = flag('--seeds', WAY_MEASURE.seeds.join(',')).split(',').map(Number)
console.log('who        park       where  forks finished knocked hurt neither  mean_s_to_finish')
for (const who of whos) {
  for (const park of parks) {
    const all = seeds.flatMap((s) => forksOf(park, s, who))
    for (const open of [true, false]) {
      const f = all.filter((x) => x.open === open)
      const n = (o: Outcome): number => f.filter((x) => x.outcome === o).length
      const done = f.filter((x) => x.outcome === 'finished')
      const mean = done.length === 0 ? '-' : (done.reduce((s, x) => s + x.seconds, 0) / done.length).toFixed(1)
      console.log([who.padEnd(10), park.padEnd(10), (open ? 'open' : 'fence').padEnd(5), String(f.length).padStart(6), String(n('finished')).padStart(8), String(n('knocked')).padStart(7), String(n('hurt')).padStart(4), String(n('neither')).padStart(7), mean.padStart(17)].join(' '))
    }
  }
}
