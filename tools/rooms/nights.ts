// Scripted players through whole nights of rooms (`&night=one`): each goes in by one way where a zone has it, and how long a zone takes and
// what it costs is counted zone by zone. home/rooms, 2026-12-22; notes/design/round-11/rooms.md quotes it. The players read the
// whole state (src/core/scripted/roomsBot.ts): no row is what a person would do.
//
//   node tools/rooms/nights.ts [--places=compact,sprawling,exposed] [--seeds=1-3] [--ways=any,out,asleep,feeding,held,shot]
//     [--policy=firstTimer] [--minutes=60] [--jobs=6] [--zones] [--built=0]
import { spawn } from 'node:child_process'
import { availableParallelism } from 'node:os'
import type { BreachAct, GameEvent, GameState } from '../../src/contract/game.ts'
import type { BreachProfile } from '../../src/core/data/bot.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { FRESH_MIND, nextBreachStep, type BotMind } from '../../src/core/scripted/breachBot.ts'
import type { WayIn } from '../../src/core/scripted/roomsBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { builtWayPark } from '../../src/core/testing/wayParks.ts'
import { nightAtTheDoor } from '../play/night.ts'

export interface ZoneRow {
  readonly zone: number
  /** How the pen it went in by spent the night, and whether its keepers were up, shot or stunned first. */
  readonly by: string
  /** Minutes of night at the first step within 60 m of any of its hatches; seconds from there to under the lid, below, and out again. */
  readonly from: number
  readonly inSeconds: number
  readonly belowSeconds: number
  readonly sameHatch: boolean
  readonly outBy: string
  readonly rounds: number
  readonly hurts: number
  readonly men: number
  readonly deaths: number
}
export interface NightRow {
  readonly place: string
  readonly seed: number
  readonly way: WayIn
  readonly ended: string | null
  readonly minutes: number
  readonly rounds: number
  readonly hurts: number
  readonly men: number
  readonly deaths: number
  readonly signalled: number
  readonly zones: number
  readonly woke: number
  readonly watched: number
  readonly rows: readonly ZoneRow[]
  readonly stuckAt?: string
}

export function playRooms(start: BreachAct, place: string, seed: number, way: WayIn, profile: BreachProfile, minutes: number): NightRow {
  let state: GameState = start
  let last = start
  let mind: BotMind = { ...FRESH_MIND, waysIn: way }
  const count = { rounds: 0, hurts: 0, men: 0, deaths: 0, woke: 0, watched: 0 }
  const rows: ZoneRow[] = []
  const rooms = start.level.rooms ?? []
  let open: { zone: number; from: number; tick: number; was: typeof count; by?: string; in?: { tick: number; way: number; by: string } } | null = null
  const most = minutes * 60 * TICK_HZ
  let ticks = 0
  for (; state.act === 'breach' && ticks < most; ticks++) {
    last = state
    const b = state.breach
    const step = nextBreachStep(state, NIGHT_PLAYERS[profile], 'escape', profile, mind)
    mind = step.mind
    const next = advanceGame(state, { act: 'breach', input: step.input })
    if (!next.ok) throw new Error('refused')
    const events: readonly GameEvent[] = next.events
    for (const e of events) {
      if (e.kind === 'shot') count.rounds++
      else if (e.kind === 'hurt') count.hurts++
      else if (e.kind === 'guardSaves') count.men++
      else if (e.kind === 'reloaded' && e.nightLost) count.deaths++
      else if (e.kind === 'wakes') count.woke++
      else if (e.kind === 'watches') count.watched++
    }
    const zone = mind.rooms?.zone ?? -1
    if (open === null && zone >= 0 && b.rooms!.zones[zone]!.thrownAt === undefined && b.player.underground === null && rooms[zone]!.pens.some((h) => distance(h.gate.inside, b.player.at) < 60)) open = { zone, from: ticks / TICK_HZ / 60, tick: ticks, was: { ...count } }
    for (const e of events) {
      // In to a pen: its animals as he left them behind him tell how it was gone through.
      if (e.kind === 'keeperGate' && next.state.act === 'breach') {
        const z = rooms.findIndex((r) => r.pens.some((h) => h.pen === e.pen)), n = rooms[z]!.pens.findIndex((h) => h.pen === e.pen), h = rooms[z]!.pens[n]!
        if (open === null || open.zone !== z) open = { zone: z, from: ticks / TICK_HZ / 60, tick: ticks, was: { ...count } }
        const keepers = h.keeps === undefined ? [] : b.actors.filter((a) => (h.keeps!.pack === null ? a.pen === h.pen && a.pack === null : a.pack === h.keeps!.pack))
        open.by = `${h.hold}${keepers.length > 0 && keepers.every((a) => a.mode === 'dead') ? ' shot' : keepers.some((a) => a.mode === 'stunned' || a.damaged === true) ? ' stunned' : h.hold !== 'held' && h.keeps !== undefined && b.rooms!.zones[z]!.risen[n] !== null ? ' woken' : ''}`
      }
      if (e.kind === 'wentDown' && next.state.act === 'breach') {
        const z = rooms.findIndex((r) => r.ways.some((w) => w.door.at === e.at))
        if (open === null || open.zone !== z) open = { zone: z, from: ticks / TICK_HZ / 60, tick: ticks, was: { ...count } }
        open.in ??= { tick: ticks, way: e.way, by: open.by ?? 'by no pen' }
      }
      if (e.kind === 'cameUp' && open?.in !== undefined && b.rooms!.zones[open.zone]!.thrownAt !== undefined) {
        rows.push({ zone: open.zone, by: open.in.by, from: open.from, inSeconds: (open.in.tick - open.tick) / TICK_HZ, belowSeconds: (ticks - open.in.tick) / TICK_HZ, sameHatch: open.in.way === e.way, outBy: `way ${e.way}`, rounds: count.rounds - open.was.rounds, hurts: count.hurts - open.was.hurts, men: count.men - open.was.men, deaths: count.deaths - open.was.deaths })
        open = null
      }
    }
    state = next.state
  }
  const b = last.breach
  const stuck = state.act === 'breach' ? { stuckAt: `${b.player.at.x.toFixed(0)},${b.player.at.z.toFixed(0)} under ${b.player.underground} zone ${mind.rooms?.zone}.${mind.rooms?.by} rounds ${b.rounds} rings ${b.mapNight?.rings.map((r) => `${r.kind}${r.crossed ? 'x' : ''}`).join(',')}` } : {}
  return { place, seed, way, ended: state.act === 'ending' ? state.card.ending : null, minutes: ticks / TICK_HZ / 60, ...count, signalled: b.relaysOn.filter(Boolean).length, zones: rooms.length, rows, ...stuck }
}

function startOf(place: string, seed: number): BreachAct {
  if (!place.startsWith('built')) return nightAtTheDoor(place, seed, { way: 'map', night: 'one' }).act
  const park = builtWayPark(Number(place.slice(5)))
  if (park === null) throw new Error(`no park ${place}`)
  return withOneNight(park.today)
}

const mean = (xs: readonly number[]): number => (xs.length === 0 ? 0 : xs.reduce((a, b) => a + b, 0) / xs.length)
const median = (xs: readonly number[]): number => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0

async function main(): Promise<void> {
  const flags = new Map(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=') as [string, string | undefined]))
  const policy = (flags.get('policy') ?? 'firstTimer') as BreachProfile
  const minutes = Number(flags.get('minutes') ?? 60)
  const one = flags.get('one')
  if (one !== undefined) {
    const [place, seed, way] = one.split(':')
    process.stdout.write(JSON.stringify(playRooms(startOf(place!, Number(seed)), place!, Number(seed), way as WayIn, policy, minutes)))
    return
  }
  const [from, to] = (flags.get('seeds') ?? '1-3').split('-').map(Number)
  const seeds = Array.from({ length: (to ?? from!) - from! + 1 }, (_, i) => from! + i)
  const places = [...(flags.get('places') ?? 'compact,sprawling,exposed').split(',').filter(Boolean)]
  const ways = (flags.get('ways') ?? 'any,out,asleep,feeding,held,shot').split(',') as WayIn[]
  const nights = ways.flatMap((way) => places.flatMap((place) => seeds.map((seed) => `${place}:${seed}:${way}`)))
  for (let s = 1, n = 0; n < Number(flags.get('built') ?? 0) && s < 400; s++) if (builtWayPark(s) !== null) { n++; for (const way of ways) nights.push(`built${s}:${s}:${way}`) }
  const jobs = Math.min(Number(flags.get('jobs') ?? 6), availableParallelism())
  const rows: NightRow[] = new Array(nights.length)
  let next = 0
  await Promise.all(Array.from({ length: jobs }, async () => {
    while (next < nights.length) {
      const i = next++
      rows[i] = await new Promise<NightRow>((done, fail) => {
        const child = spawn(process.execPath, [new URL(import.meta.url).pathname, `--policy=${policy}`, `--minutes=${minutes}`, `--one=${nights[i]}`], { stdio: ['ignore', 'pipe', 'inherit'] })
        let out = ''
        child.stdout.on('data', (d: Buffer) => (out += d.toString()))
        child.on('close', (code) => (code === 0 ? done(JSON.parse(out) as NightRow) : fail(new Error(`${nights[i]} exited ${code}`))))
      })
    }
  }))
  for (const r of rows) {
    console.log(`${r.place.padEnd(10)} ${String(r.seed).padStart(3)} ${r.way.padEnd(8)} ${(r.ended ?? 'NOT ENDED').padEnd(9)} ${r.minutes.toFixed(1).padStart(5)} min, ${r.signalled}/${r.zones} zones, rounds ${r.rounds}, hurts ${r.hurts}, men ${r.men}, deaths ${r.deaths}, woke ${r.woke}, watched ${r.watched}${r.stuckAt === undefined ? '' : ` STUCK ${r.stuckAt}`}`)
    if (flags.has('zones')) for (const z of r.rows) console.log(`      zone ${z.zone} in by ${z.by}, ${z.inSeconds.toFixed(0)} s to the lid, ${z.belowSeconds.toFixed(0)} s below, out by ${z.outBy}${z.sameHatch ? ' (the same)' : ''}; rounds ${z.rounds}, hurts ${z.hurts}, men ${z.men}, deaths ${z.deaths}`)
  }
  const table = (title: string, groups: ReadonlyMap<string, readonly NightRow[]>): void => {
    console.log(`\n${title}: nights, ended, minutes (mean), rounds, hurts, men, deaths a night`)
    for (const [k, rs] of groups) console.log(`  ${k.padEnd(12)} ${rs.length} nights, ${rs.filter((r) => r.ended !== null).length} ended, ${mean(rs.map((r) => r.minutes)).toFixed(1)} min, ${mean(rs.map((r) => r.rounds)).toFixed(1)}, ${mean(rs.map((r) => r.hurts)).toFixed(2)}, ${mean(rs.map((r) => r.men)).toFixed(2)}, ${mean(rs.map((r) => r.deaths)).toFixed(2)}`)
  }
  const by = <T,>(xs: readonly T[], key: (x: T) => string): Map<string, T[]> => {
    const m = new Map<string, T[]>()
    for (const x of xs) m.set(key(x), [...(m.get(key(x)) ?? []), x])
    return m
  }
  table('By way in asked for', by(rows, (r) => r.way))
  table('By place', by(rows, (r) => (r.place.startsWith('built') ? 'built parks' : r.place)))
  console.log('\nBy the pen gone in by: zones, seconds to the lid and below (medians), out another way, rounds, hurts, men, deaths a zone')
  for (const [k, zs] of [...by(rows.flatMap((r) => r.rows), (z) => z.by)].sort((a, b) => b[1].length - a[1].length))
    console.log(`  ${k.padEnd(16)} ${String(zs.length).padStart(3)} zones, ${median(zs.map((z) => z.inSeconds)).toFixed(0)} s, ${median(zs.map((z) => z.belowSeconds)).toFixed(0)} s, ${((100 * zs.filter((z) => !z.sameHatch).length) / zs.length).toFixed(0)}% another way, ${mean(zs.map((z) => z.rounds)).toFixed(1)}, ${mean(zs.map((z) => z.hurts)).toFixed(2)}, ${mean(zs.map((z) => z.men)).toFixed(2)}, ${mean(zs.map((z) => z.deaths)).toFixed(2)}`)
}
await main()
