// Usage: node tools/night-stuck.ts [--parks 1-8] [--islands 1-20] [--who skilled] [--check]
// Round twenty-one (cut.seed4: the big one wedged for good between a gate's leaf, a trunk and a relay's case): over the
// gate's 24 batch nights (follower, optimiser and careful at the cut, seeds 1 to 8, as `pnpm play:node batch all 1 8`
// cuts them) and the twenty prebuilt islands (as tools/island-pieces.ts cuts them), played from the door by a scripted
// player, whether any animal on its way somewhere stands still for more than `STILL_SECONDS` short of where it is going:
// - the big one called (to a horn or the shelter's door) before it gets there, or going home before it is home;
// - a pack animal searching toward a relay before it is round it, or going back to its food before it is there;
// - a large animal or a held one going home before it is home.
// One line a night, then the totals. `--check` exits 1 when one does.
import type { Actor, BreachState, HeadlineState } from '../src/contract/breach.ts'
import type { BreachAct } from '../src/contract/game.ts'
import type { BreachLevel } from '../src/contract/level.ts'
import type { Seed } from '../src/contract/ids.ts'
import type { BreachProfile } from '../src/core/data/bot.ts'
import { REACH, RELAY_SEARCH } from '../src/core/data/animals.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { SPECIES } from '../src/core/data/species.ts'
import { feedingSpot, heldHome, indexInPack, penCentre } from '../src/core/breach/animals/spawn.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { nightOf } from '../src/core/frontback/night.ts'
import { PLAYERS } from '../src/core/frontback/players.ts'
import { seedOf } from '../src/core/ids.ts'
import { islandNight } from '../src/core/island/night.ts'
import { newRisk } from '../src/core/park/newPark.ts'
import { cutAt } from '../src/core/testing/cut.ts'
import { TWENTY_ISLANDS, islandGameAtTheCut } from '../src/core/testing/islands.ts'
import { parkAtTheCut } from '../src/core/testing/referenceParks.ts'
import { playNight } from './night-measure.ts'

const STILL_SECONDS = 60
/** Moving less than this from where it stood counts as standing still. */
const STILL_METRES = 1
/** Within this of a walk's end counts as there (a feeding spot, a pen's middle, home). */
const THERE_METRES = 2

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const range = (s: string): number[] => {
  if (s === 'none') return []
  const [a, b] = s.split('-').map(Number) as [number, number]
  return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i)
}
const whos = flag('--who', 'skilled').split(',') as BreachProfile[]
const parks = range(flag('--parks', '1-8'))
const islands = range(flag('--islands', '1-20'))
const check = args.includes('--check')

/** Where an animal is walking to and how near counts as there, or null when it is not on its way anywhere. */
function goalOfHeadline(level: BreachLevel, h: HeadlineState, tick: number): { to: Vec2; there: number } | null {
  const big = level.bigOne
  if (big === undefined) return null
  if (h.phase === 'called' && h.until === undefined) return { to: h.goal ?? penCentre(level, big.pen), there: REACH.largeMetres }
  if (h.phase === 'away' && (h.until === undefined || tick >= (h.until as number))) return { to: penCentre(level, big.pen), there: THERE_METRES }
  return null
}

function goalOfActor(level: BreachLevel, a: Actor): { to: Vec2; there: number } | null {
  if (a.mode === 'search' && a.searchAt !== undefined) return { to: a.searchAt, there: RELAY_SEARCH.circleMetres + THERE_METRES }
  if (a.mode === 'feeding' && a.busy === undefined && a.pack !== null) {
    const pack = level.packs.find((p) => p.id === a.pack)
    return pack === undefined ? null : { to: feedingSpot(level, pack, indexInPack(level, a)), there: THERE_METRES }
  }
  if (a.mode === 'home' && a.pen !== null && a.kind in SPECIES) {
    const placed = level.animals.find((x) => x.pen === a.pen)
    return { to: placed?.state === 'held' ? heldHome(level, a.pen) : penCentre(level, a.pen), there: REACH.largeMetres + THERE_METRES }
  }
  return null
}

interface Watch {
  from: Vec2
  since: number
  reported: boolean
}

interface Stuck {
  readonly who: string
  readonly at: Vec2
  readonly to: Vec2
  readonly fromSecond: number
  readonly mode: string
}

function watchNight(name: string, start: BreachAct, who: BreachProfile): { ending: string; minutes: number; stuck: Stuck[] } {
  const level = start.level
  const watches = new Map<string, Watch>()
  const stuck: Stuck[] = []
  const look = (key: string, at: Vec2, goal: { to: Vec2; there: number } | null, tick: number, mode: string): void => {
    const w = watches.get(key)
    if (goal === null || distance(at, goal.to) <= goal.there) {
      watches.delete(key)
      return
    }
    if (w === undefined || distance(w.from, at) > STILL_METRES) {
      watches.set(key, { from: at, since: tick, reported: false })
      return
    }
    if (!w.reported && tick - w.since >= STILL_SECONDS * TICK_HZ) {
      w.reported = true
      stuck.push({ who: key, at, to: goal.to, fromSecond: Math.round(w.since / TICK_HZ), mode })
    }
  }
  const { final, ticks } = playNight(start, who, (t) => {
    if (t.after.act !== 'breach') return
    const b: BreachState = t.after.breach
    const tick = b.tick as number
    look('headline', b.headline.at, goalOfHeadline(level, b.headline, tick), tick, b.headline.phase)
    for (const a of b.actors) look(`actor ${a.id} ${a.kind}`, a.at, a.mode === 'dead' ? null : goalOfActor(level, a), tick, a.mode)
  })
  const ending = final.act === 'ending' ? final.card.ending : 'none'
  const minutes = ticks / TICK_HZ / 60
  console.log(JSON.stringify({ night: name, who, ending, minutes: Number(minutes.toFixed(1)), stuck }))
  return { ending, minutes, stuck }
}

let nights = 0
let stuckNights = 0
let unended = 0
for (const who of whos) {
  for (const player of PLAYERS) {
    for (const seed of parks) {
      const { act } = nightOf(parkAtTheCut(seed, player), seedOf(seed))
      const r = watchNight(`${player} ${seed}`, act, who)
      nights++
      if (r.stuck.length > 0) stuckNights++
      if (r.ending === 'none') unended++
    }
  }
  for (const i of islands) {
    const t = TWENTY_ISLANDS[i - 1]
    if (t === undefined) continue
    const game = islandGameAtTheCut(t.seed, t.player)
    const night = islandNight(game.island)
    const act: BreachAct = cutAt({ version: 1, act: 'build', seed: game.seed as Seed, park: night.state, risk: newRisk(), round: 'seriesA' }).act
    const r = watchNight(`island ${t.player} ${t.seed}`, act, who)
    nights++
    if (r.stuck.length > 0) stuckNights++
    if (r.ending === 'none') unended++
  }
}
console.log(`nights ${nights}; with an animal standing ${STILL_SECONDS} s short of where it is going: ${stuckNights}; not ended: ${unended}`)
if (check && (stuckNights > 0 || unended > 0)) process.exitCode = 1
