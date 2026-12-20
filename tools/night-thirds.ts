// Usage: node tools/night-thirds.ts [--way today,map] [--who skilled,firstTimer] [--parks compact,sprawling,exposed,thin,rich,fenced] [--seeds 1-10]
// lane/pack, 2026-12-20 (09 section 14 step 1, "the island worsens, on today's night"; sim table E): one JSON row a night,
// played from the door by a scripted player, on today's night or the map's night (`withWay`): the fights by third of the
// night, the longest stretch with no animal minding the player, men lost, deaths, rounds fired, hurts, the jobs done, the
// pairs the jobs woke, minutes and the ending. Every number it measures by is NIGHT_THIRDS's (src/core/data/breach.ts).
//
// A fight: a group of hunters (a pack, or a loose hunter alone) turning hostile to the player or hit by his round, after
// none of it had been either for NIGHT_THIRDS.fightGapSeconds. A third: the share of the night (its first breach tick to its last) the fight
// began in, as the sim's `thirds` reads it. Minding: some animal hostile, risen by its own sight, crouched, leaping,
// charging or swinging, a turned pair walking with the player, or the big one called or striking; a pack only searching
// where a horn or a job called it is not minding the player (it does not know where he is).
import type { BreachProfile } from '../src/core/data/bot.ts'
import type { BreachState } from '../src/contract/breach.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { NIGHT_THIRDS } from '../src/core/data/breach.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { distance } from '../src/core/geom/vec2.ts'
import { playNight } from './night-measure.ts'
import { doorNight } from './night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}

export type NightWay = 'today' | 'map'

export interface ThirdsRow {
  readonly way: NightWay
  readonly park: string
  readonly seed: number
  readonly who: BreachProfile
  readonly ended: string
  readonly minutes: number
  /** Seconds from the night's first tick at which each fight began. */
  readonly fightsAt: readonly number[]
  /** For each fight, whether its pair was the night's own ('own') or woken by a job and there or on its way. */
  readonly fightsBy: readonly string[]
  readonly thirds: readonly [number, number, number]
  readonly longestQuiet: number
  readonly men: number
  readonly deaths: number
  readonly fired: number
  readonly hurts: number
  readonly jobsAt: readonly number[]
  /** Pairs a job done woke (09 rule 10, `JOB.wakes`: given a new feeding place). */
  readonly woke: number
  /** Seconds outside a station with no round in either gun (Addendum 33 item 5), and of those the ones in the last third. */
  readonly drySeconds: number
  readonly dryLastSeconds: number
  /** By fight (as `fightsAt`): whether it began with no round in either gun. */
  readonly fightsDry: readonly boolean[]
}

/** No round in either gun (the map's night's holstered gun counted). */
const dry = (b: BreachState): boolean => b.armed && b.rounds === 0 && (b.mapNight?.holstered?.rounds ?? 0) === 0

const ATTACKING: readonly string[] = ['crouch', 'leap', 'charge', 'swing']

export function minding(b: Pick<BreachState, 'actors' | 'attention' | 'headline'>): boolean {
  if (b.headline.phase === 'striking') return true
  return b.actors.some((a) => {
    if (a.mode === 'dead') return false
    const att = b.attention[a.id]
    if (att?.state === 'hostile' || (att?.state === 'warning' && att.by === 'sight')) return true
    if (ATTACKING.includes(a.mode)) return true
    return a.turned !== undefined && a.turned.phase !== 'quit' && a.turned.phase !== 'gone'
  })
}

const groupOf = (a: BreachState['actors'][number]): string => (a.pack === null ? `a${a.id as number}` : `p${a.pack as number}`)

export function thirdsNight(way: NightWay, park: ReferenceParkName, seed: number, who: BreachProfile): ThirdsRow {
  const door = doorNight(park, seed)
  const start = way === 'map' ? withWay(door, 'map') : door
  const gap = Math.round(NIGHT_THIRDS.fightGapSeconds * TICK_HZ)
  const lastHostile = new Map<string, number>()
  const fightsAt: number[] = []
  const jobsAt: number[] = []
  const fightsBy: string[] = []
  let first: number | null = null
  let last = 0
  let quietSince: number | null = null
  let longestQuiet = 0
  let men = 0
  let deaths = 0
  let fired = 0
  let hurts = 0
  let woke = 0
  const dryAt: number[] = []
  const fightsDry: boolean[] = []
  const { final } = playNight(start, who, (t) => {
    if (t.before.act !== 'breach' || t.after.act !== 'breach') return
    const b = t.before.breach
    const a = t.after.breach
    const tick = a.tick as number
    first ??= b.tick as number
    last = tick
    for (const e of t.events) {
      if (e.kind === 'shot') fired++
      if (e.kind === 'hurt') hurts++
      if (e.kind === 'hit') (e.hit.takenBy === 'player' ? deaths++ : men++)
      if (e.kind === 'jobPulled') jobsAt.push(Math.round((tick - first) / TICK_HZ))
    }
    woke += new Set(a.actors.filter((x) => x.feedsAt !== undefined && b.actors[x.id]?.feedsAt !== x.feedsAt && x.pack !== null).map(groupOf)).size
    const hostileNow = new Set(a.actors.filter((x) => x.mode !== 'dead' && a.attention[x.id]?.state === 'hostile').map(groupOf))
    // A pair the player shoots is in a fight with him, hostile or not (a careful player fires on a pair still asleep to him).
    for (const e of t.events) {
      const shot = e.kind === 'shot' && e.hit !== null ? b.actors[e.hit] : undefined
      if (shot !== undefined) hostileNow.add(groupOf(shot))
    }
    for (const g of hostileNow) {
      const was = lastHostile.get(g)
      if (was === undefined || tick - was > gap) {
        fightsAt.push(Math.round(((tick - first) / TICK_HZ) * 10) / 10)
        fightsDry.push(dry(b))
        // Whether the pair had been woken by a job (09 rule 10), and whether it had reached the place it was woken to.
        const members = a.actors.filter((x) => groupOf(x) === g && x.feedsAt !== undefined)
        fightsBy.push(members.length === 0 ? 'own' : members.some((x) => distance(x.at, x.feedsAt!) <= NIGHT_THIRDS.atPlaceMetres) ? 'woken, there' : 'woken, on its way')
      }
      lastHostile.set(g, tick)
    }
    if (a.opening !== null) return
    if (dry(a) && a.player.inside === null) dryAt.push(tick - first)
    if (!minding(a) && a.player.inside === null) quietSince ??= tick
    else if (quietSince !== null) {
      longestQuiet = Math.max(longestQuiet, (tick - quietSince) / TICK_HZ)
      quietSince = null
    }
  })
  if (quietSince !== null) longestQuiet = Math.max(longestQuiet, (last - quietSince) / TICK_HZ)
  const seconds = Math.max(1, (last - (first ?? 0)) / TICK_HZ)
  const thirds: [number, number, number] = [0, 0, 0]
  for (const f of fightsAt) thirds[Math.min(2, Math.floor((3 * f) / seconds)) as 0 | 1 | 2]++
  const ended = final.act === 'ending' ? final.card.ending : 'none'
  const drySeconds = Math.round(dryAt.length / TICK_HZ)
  const dryLastSeconds = Math.round(dryAt.filter((k) => (3 * k) / TICK_HZ >= 2 * seconds).length / TICK_HZ)
  return { way, park, seed, who, ended, minutes: Math.round((seconds / 60) * 10) / 10, fightsAt, fightsBy, thirds, longestQuiet: Math.round(longestQuiet), men, deaths, fired, hurts, jobsAt, woke, drySeconds, dryLastSeconds, fightsDry }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const ways = flag('--way', 'today,map').split(',') as NightWay[]
  const whos = flag('--who', 'skilled,firstTimer').split(',') as BreachProfile[]
  const parks = flag('--parks', 'compact,sprawling,exposed,thin,rich,fenced').split(',') as ReferenceParkName[]
  const [s0, s1] = flag('--seeds', '1-10').split('-').map(Number) as [number, number]
  for (const way of ways) for (const who of whos) for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) console.log(JSON.stringify(thirdsNight(way, park, seed, who)))
}
