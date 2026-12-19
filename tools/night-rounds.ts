// Usage: node tools/night-rounds.ts [--who firstTimer|skilled] [--parks compact,sprawling,exposed] [--seeds 1-10]
// Round sixteen, step 2 (stranger P's rounds on compact: 6, 3, 6, 5, 8, 7, 10; "I never chose not to fire because of
// rounds"; the owner's side, Addendum 13: "Short of rounds is the good tension"): one JSON row a night on the test
// door's parks (tools/test-door/parks.ts) at each night seed, played by a scripted player: the rounds in hand at each
// minute from the map, the lowest, the times the rifle ran dry, the rounds in hand stepping into the shelter, the
// racks drawn and what they gave, the men lost, and the night's ending.
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { nightReader, playNight, type NightPlayer } from './night-measure.ts'
import { doorNight } from './night-lead.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const who = flag('--who', 'firstTimer') as NightPlayer
// Round nineteen: --parks also takes the reference islands (thin, rich, fenced; night-lead's doorNight), and each row
// counts the hurts, the fights (packs that turned on you) and the men's falls in the frame (R160).
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const [s0, s1] = flag('--seeds', '1-10').split('-').map(Number) as [number, number]

export interface RoundsRow {
  readonly park: string
  readonly seed: number
  readonly who: NightPlayer
  readonly ending: string
  readonly minutes: number
  /** In hand at the end of each minute from the map, while armed. */
  readonly perMinute: readonly number[]
  readonly lowest: number | null
  readonly dry: number
  readonly atShelter: number | null
  readonly racks: number
  readonly fromRacks: number
  readonly shots: number
  readonly menLost: number
  readonly deaths: number
  readonly racksOnLevel: readonly number[]
  readonly hurts: number
  readonly fights: number
  readonly packs: string
}

export function roundsOf(park: ReferenceParkName, seed: number, player: NightPlayer): RoundsRow {
  const start = doorNight(park, seed)
  const reader = nightReader(start)
  const perMinute: number[] = []
  let mapTick = -1
  let lowest: number | null = null
  let racks = 0
  let fromRacks = 0
  let hurts = 0
  const fought = new Set<number>()
  const { final, ticks } = playNight(start, player, (t) => {
    reader.read(t)
    if (t.before.act !== 'breach' || t.after.act !== 'breach') return
    const b = t.before.breach
    const a = t.after.breach
    if (mapTick < 0 && a.map !== null && a.opening === null) mapTick = a.tick
    for (const e of t.events) if (e.kind === 'hurt') hurts++
    for (const x of a.actors) if (x.pack !== null && a.attention[x.id]?.state === 'hostile') fought.add(x.pack as number)
    if (mapTick < 0 || !a.armed) return
    lowest = lowest === null ? a.rounds : Math.min(lowest, a.rounds)
    for (const e of t.events) if (e.kind === 'refilled' && (e.taken ?? 0) > 0) {
      racks++
      fromRacks += e.taken ?? 0
    }
    if (a.reloads === b.reloads && (a.tick - mapTick) % (60 * TICK_HZ) === 0) perMinute.push(a.rounds)
  })
  const row = reader.row(park, seed, player, final, ticks)
  return {
    park, seed, who: player, ending: row.ending, minutes: Math.round(row.minutes * 10) / 10, perMinute, lowest, dry: row.dry,
    atShelter: row.roundsAtShelter, racks, fromRacks, shots: row.shots, menLost: row.menLost, deaths: row.deaths,
    racksOnLevel: start.level.stations.map((s) => s.rounds).filter((r) => r > 0),
    hurts, fights: fought.size, packs: start.level.packs.map((p) => p.count).join(''),
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const park of parks) for (let seed = s0; seed <= (s1 ?? s0); seed++) console.log(JSON.stringify(roundsOf(park, seed, who)))
}
