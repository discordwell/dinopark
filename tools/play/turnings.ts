/**
 * How one gets round a corner with a jeep (R396; playtests far-8, 1588 to 1652: "went back and forth twice like a driving test ... fair as a death, not fair as a driving test"; day-4, 4086 to 4107: "20 s of
 * reversing like my dad on holiday"). A driver with the hands of those three takes every turning of the islands' roads: he comes to it at the pace they had, sees it early or late, presses ahead and the
 * wheel in steps of half a second, and where it lies behind him brakes, backs with the wheel the other way as with any car, and tries again.
 *
 *   node tools/play/turnings.ts <seeds, 1-24> [roads=0,1] [--alone]          a line of JSON for each turning; --alone: nothing hunts him
 *   node tools/play/turnings.ts --table FILE ...                             those lines as a table
 *
 * `late`: metres past the fork at which his hands begin (less than 0: before it). `from`: the way he comes, 'road' from the gate, or 'arm' back up another arm (`turned` round in the road first: a jeep that
 * cannot is `never`). `seconds`: from thirty metres before the fork (where the arrow began to blink until R396), or from where it stands, till he is ten metres down the arm he wants. `tries`: how often he had to back. ISLES: the folder the islands are kept in.
 */
import { readFileSync } from 'node:fs'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Tick } from '../../src/contract/ids.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { JEEP } from '../../src/core/data/journey.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { distance } from '../../src/core/geom/vec2.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { roadFrom, startJourney } from '../../src/core/journey/areas.ts'
import { onJeep, signals } from '../../src/core/journey/jeep.ts'
import { layLeg } from '../../src/core/journey/legs.ts'
import { metresOf, offLine, pointAlong, yawAlong } from '../../src/core/journey/roadLine.ts'
import { isleOf } from './ways.ts'

const LATE = [-30, -12, -3, 5, 12] as const, MOST = 60, STEP = 15
type Row = { readonly seed: number; readonly nth: number; readonly from: 'road' | 'arm'; readonly arm: number; readonly late: number; readonly seconds: number | null; readonly tries: number; readonly bites: number; readonly died: boolean; readonly warned: number | null }
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** The road of the night, after so many areas. */
function roadOf(seed: number, nth: number): BreachAct {
  const isle = isleOf(seed, 16), j = startJourney(isle), seen = j.areas.slice(0, Math.min(j.areas.length, nth + 1)), at = { ...j, seen, done: seen }
  return layLeg(isle, { ...at, leg: { kind: 'road', road: roadFrom(isle, at) } })
}

/** He at the wheel of its first jeep, on an arm, so far along it and at that pace, pointing up it or back. */
function driving(act: BreachAct, arm: number, along: number, pace: number, alone: boolean): BreachAct {
  const { level, breach: b } = act, q = pointAlong(level.road!.lines[arm]!, along), n = { ...b.jeeps![0]!, at: q.at, yaw: yawAlong(q.along), runs: true, took: true as const, shells: true as const, turned: JEEP.key.seconds + JEEP.key.settles, road: { arm, along, off: 0, pace } }, seat = onJeep(n, JEEP.seat)
  const { draws: _d, ...jeep } = n as typeof n & { draws?: unknown }
  return { ...act, breach: { ...b, tick: 6000 as Tick, opening: null, armed: true, phase: 'crossing', jeeps: [jeep, ...b.jeeps!.slice(1)], actors: alone ? b.actors.map((a) => ({ ...a, mode: 'dead' as const, at: { x: -400, z: -400 } })) : b.actors, player: { ...b.player, at: seat, feet: groundAt(level, seat), yaw: n.yaw, underground: null, inside: null, jeep: { id: 0, since: 5000 as Tick, door: seat } } } }
}

function turning(act0: BreachAct, seed: number, nth: number, from: 'road' | 'arm', arm: number, late: number, alone: boolean): Row {
  const road = act0.level.road!, fork = offLine(road.lines[0]!, road.fork!).along, line = road.lines[arm]!, other = road.lines.findIndex((_, k) => k !== arm)
  let act = from === 'road' ? driving(act0, arm === 0 ? road.lines.length - 1 : 0, Math.max(8, fork - 85), JEEP.pace.drives, alone) : driving(act0, other, Math.min(road.blocks[other]!.along - 24, fork + 60), 0, alone)
  let keys: Partial<FirstPersonInput> = { moveZ: 1 }, hands = false, backs = 0, tries = 0, since = 0, best = Infinity, learned = false, begun: number | null = null, warned: number | null = null, bites = 0, died = false
  const row = (t: number | null): Row => ({ seed, nth, from, arm, late, seconds: t === null ? null : Math.round(((t - (begun ?? 0)) / TICK_HZ) * 10) / 10, tries, bites, died, warned })
  for (let t = 0; t < MOST * TICK_HZ; t++) {
    const n = act.breach.jeeps![0]!, r = n.road!, mine = offLine(line, n.at), ahead = offLine(road.lines[r.arm]!, n.at).along - fork, there = mine.d < 3 && mine.along > fork + 10 && Math.abs(wrap(n.yaw - yawAlong(pointAlong(line, mine.along).along))) < 0.7
    if (warned === null && from === 'road' && signals(road, n) !== null) warned = Math.round(((fork - r.along) / Math.max(1, r.pace)) * 10) / 10
    if (begun === null && (from === 'arm' || r.along >= fork - 30)) begun = t
    if (there && distance(n.at, road.fork!) > 9) return row(t)
    if (n.dead !== undefined || act.breach.player.jeep === undefined) return row(null)
    if (process.env.EACH !== undefined && process.env.TRACE === `${from}:${arm}:${late}` && t >= Number(process.env.EACH) * TICK_HZ && t < (Number(process.env.EACH) + 1) * TICK_HZ) console.log('EACH', JSON.stringify(r), JSON.stringify(keys))
    if (t % STEP === 0) {
      if (process.env.TRACE === `${from}:${arm}:${late}`) console.log(`${(t / TICK_HZ).toFixed(1)}s at ${n.at.x.toFixed(1)},${n.at.z.toFixed(1)} nose ${((n.yaw * 180) / Math.PI).toFixed(0)} ${JSON.stringify({ ...r, along: Math.round(r.along - fork), off: Math.round(r.off * 10) / 10, pace: Math.round(r.pace * 10) / 10 })} keys ${JSON.stringify(keys)}`)
      // Far down another arm he looks to the road that brings him back to the fork; by the fork to the arm he wants, ten metres on.
      const lost = offLine(road.lines[r.arm]!, n.at), to = r.arm !== arm && mine.d > 4 && lost.along > fork + 13 ? pointAlong(road.lines[r.arm]!, lost.along - 8).at : pointAlong(line, fork + Math.max(10, mine.along - fork + 8)).at, rel = wrap(yawAlong({ x: to.x - n.at.x, z: to.z - n.at.z }) - n.yaw), side = rel > 0 ? -1 : 1
      if (!hands && (from === 'arm' || ahead >= late)) { hands = true; since = t; best = Math.abs(rel) }
      if (!hands) keys = { moveZ: 1 }
      // He backs till it lies before him again, or for six seconds, and longer each time.
      else if (backs > 0) { backs = Math.abs(rel) < 0.9 ? 0 : backs - STEP; since = t; keys = { moveZ: -1, moveX: learned ? side : -side } }
      else {
        if (Math.abs(rel) < best - 0.25 || Math.abs(rel) <= 1.75) { best = Math.abs(rel); since = t }
        // It does not come round, or it lies behind him: after two seconds and a half he brakes and backs, as far-8 did; the second time that did not help he tries the wheel the other way.
        if (Math.abs(rel) > 1.75 && t - since > 2.4 * TICK_HZ) { tries++; backs = (3 + 3 * Math.min(3, tries)) * TICK_HZ; best = Infinity; learned = tries >= 2 && tries % 2 === 0; keys = { moveZ: -1, moveX: learned ? side : -side } }
        else keys = { moveZ: 1, moveX: Math.abs(rel) < 0.35 ? 0 : side }
      }
    }
    const next = advanceBreach(act, { ...IDLE_INPUT, ...keys })
    if (!next.ok || next.state.act !== 'breach') return row(null)
    act = next.state
    for (const e of next.events) { if (e.kind === 'hurt') bites++; if (e.kind === 'reloaded' || (e.kind === 'hit' && e.hit.takenBy === 'player' && act.breach.phase !== 'crossing')) died = true }
    if (died) return row(null)
  }
  return row(null)
}

const args = process.argv.slice(2)
if (args[0] === '--table') {
  const rows = args.slice(1).flatMap((f) => readFileSync(f, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l) as Row)), at = (l: number[], s: number): string => (l.length === 0 ? '-' : [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * s))]!.toFixed(1))
  const said = (name: string, of: readonly Row[]): void => { const made = of.filter((r) => r.seconds !== null); console.log(`${name}: ${of.length} turnings; round in one ${((100 * made.filter((r) => r.tries === 0).length) / of.length).toFixed(0)} %, never ${((100 * (of.length - made.length)) / of.length).toFixed(0)} %; seconds from thirty metres before it ${at(made.map((r) => r.seconds!), 0.5)}, nine in ten ${at(made.map((r) => r.seconds!), 0.9)}; he backs ${(of.reduce((s, r) => s + r.tries, 0) / of.length).toFixed(2)} times; bitten in ${((100 * of.filter((r) => r.bites > 0).length) / of.length).toFixed(0)} %, dead in ${((100 * of.filter((r) => r.died).length) / of.length).toFixed(0)} %; the arrow ${at(of.flatMap((r) => r.warned ?? []), 0.5)} s before the fork`) }
  const road = rows.filter((r) => r.from === 'road')
  for (const l of LATE) { const of = road.filter((r) => r.late === l); if (of.length > 0) said(l < 0 ? `his hands ${-l} m before the fork` : `his hands ${l} m past the fork`, of) }
  if (road.length > 0) said('all that come from the gate', road)
  const arm = rows.filter((r) => r.from === 'arm'); if (arm.length > 0) said('back up another arm', arm)
} else {
  const [a, b] = (args[0] ?? '1-24').split('-').map(Number) as [number, number?], nths = (args.find((x, i) => i > 0 && /^[\d,]+$/.test(x)) ?? '0,1').split(',').map(Number)
  for (let seed = a; seed <= (b ?? a); seed++) for (const nth of nths) {
    const act = roadOf(seed, nth), road = act.level.road!
    if (road.fork === null) continue
    road.lines.forEach((l, arm) => {
      if (metresOf(l) < 0) return
      for (const late of LATE) console.log(JSON.stringify(turning(act, seed, nth, 'road', arm, late, args.includes('--alone'))))
      console.log(JSON.stringify(turning(act, seed, nth, 'arm', arm, 0, args.includes('--alone'))))
    })
  }
}
