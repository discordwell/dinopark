// Usage: node tools/way-reads.ts [--who firstTimer,slow,skilled] [--parks compact,sprawling,exposed] [--seeds 1,2,3]
// lane/way, 2026-12-19 (R182 (4): "Tune the time to tighten so that a pair reaches a player who reads in the open, and a
// player with a fence at their back usually finishes: your bots measure both"): the map readers' nights of
// tools/way-nights.ts, forked at each reading begun with a hunter pack's animal alive within WAY_MEASURE.pairNearMetres.
// In the fork the player reads there from the loosest circle (BEARINGS.loosest), standing, the map held up, for at most
// WAY_MEASURE.forkSeconds, and the fork counts: finished (the circle at BEARINGS.tightestStanding), let go on a growl at
// the profile's own reaction time (R183 (1), mapReader.ts letsGoOnGrowl), knocked down (R81: a warning while
// BEARINGS.warningKnocks, else a hurt), hurt or hit while up; each split by in the open or with a fence within
// WAY_MEASURE.backToFenceMetres. R183 (4)'s target: in the open at least one in four ends before it is done (let go,
// knocked or hurt), with a fence at the back under one in ten; the last column says it.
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
import { learned } from '../src/core/scripted/breachBot.ts'
import { letsGoOnGrowl } from '../src/core/scripted/mapReader.ts'
import { doorNight } from './night-lead.ts'

type Outcome = 'finished' | 'letGo' | 'knocked' | 'hurt' | 'neither'
interface Fork { readonly open: boolean; readonly outcome: Outcome; readonly seconds: number; readonly pairMetres: number }

function fork(from: GameState, who: BreachProfile): { outcome: Outcome; seconds: number } {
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
    if (letsGoOnGrowl(s.breach, learned(who, s.breach.reloads).reactionSeconds, from.breach.tick as number)) return { outcome: 'letGo', seconds: i / TICK_HZ }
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
    const pairMetres = Math.min(...a.actors.filter((x) => x.pack !== null && x.mode !== 'dead').map((x) => distance(x.at, a.player.at)))
    if (!(pairMetres <= WAY_MEASURE.pairNearMetres)) return
    const m = WAY_MEASURE.backToFenceMetres
    const p = a.player.at
    const near = collidersIn(levelColliders(level), { min: { x: p.x - m, z: p.z - m }, max: { x: p.x + m, z: p.z + m } }, (c) => c.blocksMove)
    const open = !near.some((c) => signedDistance(c.shape, p).distance <= m)
    out.push({ open, pairMetres, ...fork(t.after, who) })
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
console.log('who        park       where  forks finished letGo knocked hurt neither  mean_s_to_finish  early')
const line = (who: string, park: string, open: boolean, f: readonly Fork[]): void => {
  const n = (o: Outcome): number => f.filter((x) => x.outcome === o).length
  const done = f.filter((x) => x.outcome === 'finished')
  const mean = done.length === 0 ? '-' : (done.reduce((s, x) => s + x.seconds, 0) / done.length).toFixed(1)
  const early = f.length === 0 ? '-' : `${Math.round((100 * (n('letGo') + n('knocked') + n('hurt'))) / f.length)}%`
  console.log([who.padEnd(10), park.padEnd(10), (open ? 'open' : 'fence').padEnd(5), String(f.length).padStart(6), String(n('finished')).padStart(8), String(n('letGo')).padStart(5), String(n('knocked')).padStart(7), String(n('hurt')).padStart(4), String(n('neither')).padStart(7), mean.padStart(17), early.padStart(6)].join(' '))
}
const every: Fork[] = []
for (const who of whos) {
  for (const park of parks) {
    const all = seeds.flatMap((s) => forksOf(park, s, who))
    every.push(...all)
    for (const open of [true, false]) line(who, park, open, all.filter((x) => x.open === open))
  }
}
for (const open of [true, false]) line('all', '', open, every.filter((x) => x.open === open))
// The same, by how near the nearest hunter was as the reading began: within half of WAY_MEASURE.pairNearMetres, or beyond.
const half = WAY_MEASURE.pairNearMetres / 2
for (const open of [true, false]) line(`<=${half} m`, '', open, every.filter((x) => x.open === open && x.pairMetres <= half))
for (const open of [true, false]) line(`>${half} m`, '', open, every.filter((x) => x.open === open && x.pairMetres > half))
