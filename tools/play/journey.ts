// The night across the island (R339 to R343; notes/design/12-the-night-across-the-island.md): what it does to a player, by how he plays.
//
// Islands played natively by day (src/core/areas/play.ts, the sensible player), and their big night leg by leg as the page plays it
// (src/core/journey/legs.ts), by a scripted player: `sneak` (sneakBot.ts), or `driver` (driverBot.ts: sneaks, and takes the road's jeep where one runs).
// A line a night: the areas in the order he took them, minutes a leg, hurts and nights begun again in each, how it ended, the slowest tick.
//
//   node tools/play/journey.ts [--seeds=1-10] [--days=8,14,24] [--policy=sneak|driver] [--minutes=90] [--jobs=4] [--json] [--trace] [--keep=DIR]
//   --keep=DIR   the islands are kept there, for the next run of them
//   --stuck=DIR  a night that is not out is kept there as it stood at the end (v8), to be opened and asked why
//   --player=squares|zoos|breeder|sensible   who built the island; `sensible` is another name of `squares`
//   --many       islands with two stables and three zoos (src/core/testing/manyOfAKind.ts)
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { deserialize, serialize } from 'node:v8'
import type { FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct, GameEvent } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { playIsle } from '../../src/core/areas/play.ts'
import type { IslePlayer } from '../../src/core/areas/players.ts'
import type { Isle } from '../../src/core/areas/state.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { legOver } from '../../src/core/journey/clock.ts'
import { cutJourney, headedFor, layingOf, nextLeg } from '../../src/core/journey/legs.ts'
import { inTheRoom } from '../../src/core/breach/roomPlace.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import type { BreachLevel } from '../../src/contract/level.ts'
import { FRESH_DRIVER, nextDriverStep, type DriverMind } from '../../src/core/scripted/driverBot.ts'
import { atTheDoor } from '../../src/core/testing/cut.ts'
import { manyOfAKind } from '../../src/core/testing/manyOfAKind.ts'

export interface LegRow {
  readonly leg: string
  readonly minutes: number
  readonly hurts: number
  readonly again: number
  /** Milliseconds to lay it, and how long before he came to it that could begin, seconds. */
  readonly laid: number
  readonly ahead: number
  /** On a road: whether a jeep was driven, and how far. */
  readonly drove?: number
  /** On a road by which one of his is behind a shut entrance (R381): who, and what it did: `came`, beside him; `fled`, before that; `waits`, he never came by. */
  readonly dear?: string
  /** In an area: whether its hall is a small room of a later zone (R449), and the minutes he was under the ground, in the hall itself and in the tunnels and shafts. */
  readonly later?: true
  readonly inHall?: number
  readonly inTunnels?: number
  /** Megabytes the process holds as it ends. */
  readonly holds: number
  /** The longest he went with nothing near, nothing heard and nothing new to see (a wreck, a hut, a crossing, the fork, one who lies there), seconds. */
  readonly quiet: number
}
export interface JourneyRow {
  readonly seed: number
  readonly days: number
  readonly policy: string
  readonly areas: readonly string[]
  readonly legs: readonly LegRow[]
  readonly minutes: number
  readonly hurts: number
  readonly again: number
  readonly slowest: number
  readonly ended: string | null
}

/** What the process holds: after a collection, where node was asked for one (--expose-gc). */
const held = (): number => { (globalThis as { gc?: () => void }).gc?.(); return Math.round(process.memoryUsage().rss / 1e6) }

function comesOnRoad({ level, breach }: BreachAct): Pick<LegRow, 'dear'> {
  const k = level.road?.shut?.findIndex((g) => g.dear !== undefined) ?? -1
  if (k < 0) return {}
  const d = breach.dears?.find((x) => x.gate === k)
  return { dear: `${level.road!.shut![k]!.dear!.species} ${d?.came !== undefined ? 'came' : d === undefined || d.does === 'waits' ? 'waits' : 'fled'}` }
}

/** Something is near within this many metres; a thing by the way is come to within so many. */
const NEAR = 45, COMES_BY = 24

/** What there is to come by on a leg. */
function things(l: BreachLevel): readonly Vec2[] {
  const { land, road } = l
  return [...(land?.things ?? []).filter((t) => t.asset === 'prop.jeep').map((t) => t.at), ...(land?.crossings ?? []).map((c) => c.a), ...(l.lie ?? []).map((d) => d.at), ...l.stations.map((s) => cellCentreWorld(s.cell, l.cellWorldMetres)),
    ...(road === undefined ? [] : [...road.jeeps.map((j) => j.at), ...road.blocks.map((b) => b.at), ...(road.fork === null ? [] : [road.fork])])]
}

export function isleOf(seed: number, days: number, keep: string | undefined, player: IslePlayer = 'squares'): Isle {
  const file = keep === undefined ? null : `${keep}/isle-${player}-${seed}-${days}.bin`
  if (file !== null && existsSync(file)) return deserialize(readFileSync(file)) as Isle
  const { isle } = playIsle(seed, landingZoo(seed), player, days, { desk: 'good' })
  if (file !== null) { mkdirSync(keep!, { recursive: true }); writeFileSync(file, serialize(isle)) }
  return isle
}

/** `hear`: told of every tick, as it was before it and with what happened in it; `hand`: what else his hands do in it. */
export function playJourney(isle: Isle, seed: number, days: number, policy: string, most: number, say: (text: string) => void = () => {}, hear?: (act: BreachAct, events: readonly GameEvent[]) => void, hand?: (act: BreachAct) => Partial<FirstPersonInput>, stuck?: (act: BreachAct) => void): JourneyRow {
  const cut = cutJourney(isle)
  if (cut === null) return { seed, days, policy, areas: [], legs: [], minutes: 0, hurts: 0, again: 0, slowest: 0, ended: 'no night' }
  let t0 = Date.now()
  let act: BreachAct = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
  let laid = Date.now() - t0, mind: DriverMind = FRESH_DRIVER, ticks = 0, slowest = 0
  const fresh = { ticks: 0, hurts: 0, again: 0, quiet: 0, longest: 0, headed: -1, drove: 0, hall: 0, tunnels: 0 }
  let leg = { ...fresh }
  let by = new Set(things(act.level))
  const legs: LegRow[] = [], order: string[] = ['landing']
  const nameOf = (a: BreachAct): string => { const l = a.journey!.leg; return l.kind === 'area' ? l.area : `road to ${l.road.to.join('/')}` }
  const done = (): void => {
    const minutes = (t: number): number => Math.round((t / TICK_HZ / 60) * 10) / 10
    legs.push({ leg: nameOf(act), minutes: minutes(leg.ticks), ...(act.level.rooms?.[0]?.plan === undefined ? {} : { later: true as const }), ...(act.level.rooms === undefined ? {} : { inHall: minutes(leg.hall), inTunnels: minutes(leg.tunnels) }), hurts: leg.hurts, again: leg.again, laid, ahead: leg.headed < 0 ? 0 : Math.round((leg.ticks - leg.headed) / TICK_HZ), ...(act.level.road === undefined ? {} : { drove: Math.round(leg.drove) }), ...comesOnRoad(act), quiet: Math.round(leg.longest / TICK_HZ), holds: held() })
    say(`${nameOf(act)}: ${JSON.stringify(legs.at(-1))} heap ${Math.round(process.memoryUsage().heapUsed / 1e6)} buffers ${Math.round(process.memoryUsage().arrayBuffers / 1e6)}`)
  }
  const row = (ended: string | null): JourneyRow => ({ seed, days, policy, areas: order, legs, minutes: Math.round(ticks / TICK_HZ / 6) / 10, hurts: legs.reduce((n, l) => n + l.hurts, 0), again: legs.reduce((n, l) => n + l.again, 0), slowest: Math.round(slowest), ended })
  say(`seed ${seed} days ${days}: ${cut.act.journey!.areas.join(', ')}`)
  for (; ticks < most * 60 * TICK_HZ; ticks++) {
    let input
    { const s = nextDriverStep(act, 0.7, mind, policy === 'driver'); mind = s.mind; input = s.input }
    if (hand !== undefined) input = { ...input, ...hand(act) }
    const t = performance.now(), next = advanceBreach(act, input)
    slowest = Math.max(slowest, performance.now() - t)
    if (!next.ok) throw new Error('the rules refused a step')
    hear?.(act, next.events)
    leg.ticks++
    if (act.breach.player.underground !== null) leg[act.level.rooms?.some((r) => inTheRoom(r, act.breach.player.at)) === true ? 'hall' : 'tunnels']++
    let told = false
    for (const e of next.events) {
      if (e.kind === 'hurt') {
        leg.hurts++
        told = true
        const { breach: b } = act, n = b.jeeps?.[0], big = b.headline
        say(`   ${Math.round(leg.ticks / TICK_HZ)} s hurt${n?.dead === undefined ? '' : `, ${Math.round((b.tick - n.dead) / TICK_HZ)} s after the jeep stopped, ${distance(n.at, b.player.at).toFixed(0)} m from it`}${act.level.bigOne !== undefined && distance(big.at, b.player.at) < 12 ? ', by the big one' : ''}; near ${b.actors.filter((a) => a.mode !== 'dead' && distance(a.at, b.player.at) < 15).map((a) => `${a.kind.slice(0, 5)} ${a.mode}`).join(', ')}`)
      }
      if (e.kind === 'reloaded') { leg.again++; say(`   begun again at ${Math.round(leg.ticks / TICK_HZ)} s, he was at ${act.breach.player.at.x.toFixed(0)},${act.breach.player.at.z.toFixed(0)}`) }
      if (e.kind === 'nightStirs' || e.kind === 'prowl' || e.kind === 'jeep' || e.kind === 'jobPulled' || e.kind === 'roomEntered' || e.kind === 'gatePassed') told = true
      if (e.kind === 'jeep' && e.what !== 'struck' && e.what !== 'turns') say(`   ${Math.round(leg.ticks / TICK_HZ)} s jeep ${e.what}`)
    }
    if (next.state.act !== 'breach') { done(); return row(next.state.act === 'ending' ? (next.state.card.out ?? next.state.card.ending) : next.state.act) }
    const was = act
    act = next.state
    const { breach: b } = act
    const n = b.jeeps?.[0], w = was.breach.jeeps?.[0]
    if (n !== undefined && w !== undefined && b.player.jeep !== undefined) leg.drove += distance(n.at, w.at)
    // A thing by the way counts as he first comes to it.
    if (ticks % 15 === 0) for (const p of by) if (distance(p, b.player.at) < COMES_BY) { by.delete(p); told = true }
    leg.quiet = told || b.actors.some((a) => a.mode !== 'dead' && distance(a.at, b.player.at) < NEAR) || b.player.underground !== null ? 0 : leg.quiet + 1
    leg.longest = Math.max(leg.longest, leg.quiet)
    if (leg.headed < 0 && ticks % 15 === 0 && headedFor(act) !== null) leg.headed = leg.ticks
    if (leg.ticks % (120 * TICK_HZ) === 0) say(`   ${leg.ticks / TICK_HZ} s at ${b.player.at.x.toFixed(0)},${b.player.at.z.toFixed(0)} ${b.player.underground === null ? '' : 'below'} ${b.phase}${leg.ticks / TICK_HZ < 600 ? '' : `, bound ${JSON.stringify({ ...mind.sneak.bot, path: undefined, route: undefined }).slice(0, 400)}, since ${mind.sneak.stoodSince}, near: ${b.actors.filter((a) => a.mode !== 'dead' && distance(a.at, b.player.at) < 60).map((a) => `${a.kind} ${a.mode} ${a.prowl?.does ?? ''} at ${a.at.x.toFixed(0)},${a.at.z.toFixed(0)}`).join('; ')}`}`)
    if (!legOver(act)) continue
    done()
    t0 = Date.now()
    act = nextLeg(isle, act)
    laid = Date.now() - t0
    if (act.journey!.leg.kind === 'area') order.push(act.journey!.leg.area)
    by = new Set(things(act.level))
    ;[mind, leg] = [FRESH_DRIVER, { ...fresh }]
  }
  const { at } = act.breach.player
  stuck?.(act)
  say(`   not out: at ${at.x.toFixed(0)},${at.z.toFixed(0)} ${act.breach.player.underground === null ? '' : 'below'} on ${nameOf(act)}`)
  done()
  return row(null)
}

const pad = (s: string | number, n: number): string => String(s).padStart(n)
export function journeyTable(rows: readonly JourneyRow[]): string {
  const lines = rows.map((r) => `${pad(r.seed, 4)} ${pad(r.days, 4)} ${pad(r.minutes.toFixed(1), 6)} min ${pad(r.hurts, 2)} hurt ${pad(r.again, 2)} again ${pad(r.ended ?? 'NOT OUT', 12)}  ${r.legs.map((l) => `${l.leg.replace('road to ', '>').slice(0, 14)} ${l.minutes.toFixed(1)}${l.hurts ? ` h${l.hurts}` : ''}${l.again ? ` a${l.again}` : ''}${l.drove ? ` d${l.drove}` : ''}`).join(' | ')}`)
  const out = rows.filter((r) => r.ended !== null && r.areas.length > 0), hours = rows.reduce((n, r) => n + r.minutes, 0) / 60
  const areas = rows.flatMap((r) => r.legs.filter((l) => l.drove === undefined)), roads = rows.flatMap((r) => r.legs.filter((l) => l.drove !== undefined))
  const mean = (ns: readonly number[]): string => (ns.reduce((a, b) => a + b, 0) / Math.max(1, ns.length)).toFixed(1)
  return [...lines, '', `${out.length} of ${rows.length} out; ${mean(out.map((r) => r.minutes))} min a night, ${Math.min(...out.map((r) => r.minutes)).toFixed(0)} to ${Math.max(...out.map((r) => r.minutes)).toFixed(0)}; ${(rows.reduce((n, r) => n + r.hurts, 0) / hours).toFixed(1)} hurts and ${(rows.reduce((n, r) => n + r.again, 0) / hours).toFixed(1)} begun again an hour`,
    `an area ${mean(areas.map((l) => l.minutes))} min, a road ${mean(roads.map((l) => l.minutes))} min; driven on ${roads.filter((l) => (l.drove ?? 0) > 100).length} of ${roads.length} roads`,
    `laid in ${mean(rows.flatMap((r) => r.legs.map((l) => l.laid / 1000)))} s, most ${Math.max(...rows.flatMap((r) => r.legs.map((l) => l.laid / 1000))).toFixed(1)}; begun at least ${Math.min(...rows.flatMap((r) => r.legs.slice(0, -1).map((l) => l.ahead)))} s before he came to it; longest quiet on a road ${mean(roads.map((l) => l.quiet))} s, most ${Math.max(0, ...roads.map((l) => l.quiet))}; slowest tick ${Math.max(...rows.map((r) => r.slowest))} ms; it holds ${Math.max(...rows.flatMap((r) => r.legs.map((l) => l.holds)))} MB at most`].join('\n')
}

const seedsOf = (text: string): number[] => text.split(',').flatMap((s) => { const [a, b] = s.split('-').map(Number) as [number, number | undefined]; return Array.from({ length: (b ?? a) - a + 1 }, (_, i) => a + i) })

if (process.argv[1]?.endsWith('journey.ts') === true) {
  const flags = new Map(process.argv.slice(2).map((a) => { const [k, v] = a.replace(/^--/, '').split('='); return [k!, v ?? ''] }))
  const policy = flags.get('policy') ?? 'sneak', most = Number(flags.get('minutes') ?? 90), keep = flags.get('keep'), player = (flags.get('player') ?? 'squares') as IslePlayer
  const nights = (flags.get('days') ?? '24').split(',').flatMap((d) => seedsOf(flags.get('seeds') ?? '1-4').map((seed) => ({ seed, days: Number(d) })))
  const say = flags.has('trace') ? (t: string): void => console.error(t) : undefined
  const stuck = flags.get('stuck'), stuckAt = (n: { seed: number; days: number }) => (act: BreachAct): void => { if (stuck !== undefined) { mkdirSync(stuck, { recursive: true }); writeFileSync(`${stuck}/stuck-${n.seed}-${n.days}.v8`, serialize(act)) } }
  if (flags.has('one')) for (const n of nights) process.stdout.write(`${JSON.stringify(playJourney(flags.has('many') ? manyOfAKind(n.seed, n.days) : isleOf(n.seed, n.days, keep, player), n.seed, n.days, policy, most, say, undefined, undefined, stuckAt(n)))}\n`)
  else {
    const rows: (JourneyRow | null)[] = []
    let next = 0
    await Promise.all(Array.from({ length: Math.min(Number(flags.get('jobs') ?? Math.max(1, availableParallelism() - 1)), nights.length) }, async () => {
      while (next < nights.length) {
        const k = next++, n = nights[k]!
        rows[k] = await new Promise<JourneyRow | null>((end) => {
          const child = spawn(process.execPath, [...process.execArgv, process.argv[1]!, '--one', `--seeds=${n.seed}`, `--days=${n.days}`, `--policy=${policy}`, `--minutes=${most}`, `--player=${player}`, ...(keep === undefined ? [] : [`--keep=${keep}`]), ...(stuck === undefined ? [] : [`--stuck=${stuck}`]), ...(say === undefined ? [] : ['--trace']), ...(flags.has('many') ? ['--many'] : [])], { stdio: ['ignore', 'pipe', 'inherit'] })
          let text = ''
          child.stdout.on('data', (d: Buffer) => (text += d.toString()))
          child.on('close', (code, signal) => { if (code !== 0) console.error(`${n.seed} ${n.days}: its process ended with ${signal ?? code}; this night is not in the table`); end(text.trim() === '' ? null : (JSON.parse(text) as JourneyRow)) })
        })
        const r = rows[k]
        if (r != null) console.error(journeyTable([r]).split('\n')[0])
      }
    }))
    const good = rows.filter((r): r is JourneyRow => r != null)
    if (flags.has('json')) for (const r of good) process.stdout.write(`${JSON.stringify(r)}\n`)
    process.stdout.write(`${policy}\n${journeyTable(good)}\n`)
  }
}
