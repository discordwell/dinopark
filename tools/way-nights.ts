// Usage: node tools/way-nights.ts [--who firstTimer,slow,skilled] [--parks compact,sprawling,exposed] [--seeds 1,2,3] [--rows] [--check]
// After the table, where the minutes go (WayRow.split), a line a profile and park.
// lane/way, 2026-12-19 (the brief's step 5; R173, R182 (4)): the map's night played to its end by the scripted players that
// read the map as a person must (src/core/scripted/mapReader.ts: stand, wait for the circle, walk a leg, read again), with
// no lead. One line a profile and park (the seeds' sum or mean), or with --rows one JSON row a night: the night's minutes,
// seconds with the map up, how often and for how long the circle stood at its loosest, metres walked against the shortest
// way between the places it went, hurts (each with whether the map was up, and in the open or with its back to a fence)
// and men lost. `--check` exits 1 on a night that did not end. Every number it measures by is WAY_MEASURE's.
import type { BreachProfile } from '../src/core/data/bot.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import type { GameState } from '../src/contract/game.ts'
import type { BreachState } from '../src/contract/breach.ts'
import { cellCentreWorld } from '../src/core/ids.ts'
import type { BreachLevel } from '../src/contract/level.ts'
import { TICK_HZ } from '../src/core/data/scale.ts'
import { PLAYER } from '../src/core/data/breach.ts'
import { BEARINGS, WAY_MEASURE } from '../src/core/data/mapNight.ts'
import { withWay } from '../src/core/breach/mapNight.ts'
import { costFrom, fieldTo } from '../src/core/breach/way.ts'
import { rackAt } from '../src/core/breach/power.ts'
import { collidersIn } from '../src/core/geom/colliders.ts'
import { signedDistance } from '../src/core/geom/shapes.ts'
import { distance, type Vec2 } from '../src/core/geom/vec2.ts'
import { levelColliders } from '../src/level/geometry.ts'
import { playNight } from './night-measure.ts'
import { doorNight } from './night-lead.ts'

/** Metres from `p` to the nearest thing that stops a walker (wall, fence, building's side); Infinity past `within`. */
function wallMetres(level: BreachLevel, p: Vec2, within: number): number {
  const area = { min: { x: p.x - within, z: p.z - within }, max: { x: p.x + within, z: p.z + within } }
  let best = Infinity
  for (const c of collidersIn(levelColliders(level), area, (c) => c.blocksMove)) best = Math.min(best, signedDistance(c.shape, p).distance)
  return best
}

export interface WayHurt {
  readonly t: number
  readonly mapUp: boolean
  readonly open: boolean
  readonly kind: 'hurt' | 'man' | 'death'
}

export interface WayRow {
  readonly park: ReferenceParkName
  readonly seed: number
  readonly who: BreachProfile
  readonly ended: string
  readonly minutes: number
  readonly mapUpSeconds: number
  readonly readings: number
  readonly loosest: { readonly times: number; readonly seconds: number }
  readonly walked: number
  readonly shortest: number
  readonly hurts: number
  readonly men: number
  readonly deaths: number
  readonly hurtsLog: readonly WayHurt[]
  /** R179: each rifle taken at a rack, with the rounds the gun in hand held then (0: forced by an empty gun; more: chosen). */
  readonly racks: readonly { readonly t: number; readonly heldRounds: number }[]
  /**
   * Round three, step 2: the night's seconds from the checkpoint's end, split (WAY_MEASURE's rules, first that holds):
   * fighting, waiting at a thing held (a job's lever, the radio's hold), standing with the map up (walking with it up
   * too), walking toward a ring left, toward a rack and no ring, away from every ring left, sideways, and the rest (standing with the
   * map down, inside, the moments that hold you).
   */
  readonly split: Split
  /** The circle's radius each second (the night's record's "radius over time"). */
  readonly radius: readonly number[]
}

export const SPLIT_KEYS = ['toward', 'rack', 'wrong', 'sideways', 'map', 'fight', 'held', 'rest'] as const
export type Split = Record<(typeof SPLIT_KEYS)[number], number>
const FIGHT_EVENTS: ReadonlySet<string> = new Set(['shot', 'dryFire', 'hurt', 'hit', 'grab', 'tell', 'windup', 'leap', 'charge'])

export function wayNight(park: ReferenceParkName, seed: number, who: BreachProfile, states?: GameState[]): WayRow {
  const start = withWay(doorNight(park, seed), 'map')
  const level = start.level
  const loose = BEARINGS.loosest.circleMetres * WAY_MEASURE.loosestShare
  let upTicks = 0
  let readings = 0
  let looseTimes = 0
  let looseTicks = 0
  let wasLoose = false
  let walked = 0
  let hurts = 0
  let men = 0
  let deaths = 0
  const hurtsLog: WayHurt[] = []
  const racks: { t: number; heldRounds: number }[] = []
  const radius: number[] = []
  // The places it went, in order: where the night was armed, then each place the map's night marked (a ring found or
  // crossed, the gate found shut, the radio, the gate opened, the way out); the shortest way is the sum of the walks between.
  const went: Vec2[] = []
  const split: Split = { toward: 0, rack: 0, wrong: 0, sideways: 0, map: 0, fight: 0, held: 0, rest: 0 }
  let fightUntil = -Infinity
  // Walking ticks wait for the second's end, when the walks to the rings left are compared with the second before.
  let walking = 0
  let walkedThisSecond = 0
  let lastCosts: Map<number, number> | null = null
  const ringCosts = (night: NonNullable<BreachState['mapNight']>, at: Vec2): Map<number, number> => {
    const out = new Map<number, number>()
    for (const r of night.rings) if (!r.crossed) out.set(r.cell, costFrom(level, fieldTo(level, cellCentreWorld(r.cell, level.cellWorldMetres), 1), at))
    return out
  }
  // The walk to the nearest rack with rounds (a station's), and where it was a second ago.
  let lastRack = Infinity
  const rackCost = (b: BreachState, at: Vec2): number => {
    let best = Infinity
    for (const s of level.stations) if (s.rounds > 0 && rackAt(level, b, s.cell) > 0) best = Math.min(best, costFrom(level, fieldTo(level, cellCentreWorld(s.cell, level.cellWorldMetres), 1), at))
    return best
  }
  const { final, ticks } = playNight(start, who, (t) => {
    states?.push(t.after)
    if (t.before.act !== 'breach' || t.after.act !== 'breach') return
    const b = t.before.breach
    const a = t.after.breach
    const night = a.mapNight
    if (night === undefined || night.armedAt === undefined) return
    if (went.length === 0) went.push(a.player.at)
    if (b.player.underground === null && a.player.underground === null) walked += distance(b.player.at, a.player.at)
    const up = a.map !== null && a.map.raisedSeconds > 0
    if (up) upTicks++
    if (up && !(b.map !== null && b.map.raisedSeconds > 0)) readings++
    const r = night.bearings.circleMetres
    const isLoose = r >= loose
    if (isLoose) looseTicks++
    if (isLoose && !wasLoose) looseTimes++
    wasLoose = isLoose
    if ((a.tick as number) % TICK_HZ === 0) radius.push(Math.round(r * 10) / 10)
    const now = (a.tick as number) / TICK_HZ
    if (t.events.some((e) => FIGHT_EVENTS.has(e.kind))) fightUntil = now + WAY_MEASURE.fightSeconds
    const step = distance(b.player.at, a.player.at)
    if (now <= fightUntil) split.fight++
    else if (t.events.some((e) => e.kind === 'holdProgress')) split.held++
    else if (up) split.map++
    else if (step > 1e-3 && a.player.underground === null) {
      walking++
      walkedThisSecond += step
    } else split.rest++
    if ((a.tick as number) % TICK_HZ === 0) {
      const costs = ringCosts(night, a.player.at)
      const rack = rackCost(a, a.player.at)
      if (walking > 0) {
        let kind: 'toward' | 'rack' | 'wrong' | 'sideways' | 'rest' = 'rest'
        if (walkedThisSecond >= WAY_MEASURE.walkingMetres && lastCosts !== null) {
          const deltas = [...costs].flatMap(([cell, c]) => {
            const was = lastCosts!.get(cell)
            return was === undefined || !Number.isFinite(was) || !Number.isFinite(c) ? [] : [c - was]
          })
          const by = WAY_MEASURE.towardShare * walkedThisSecond
          const toRack = Number.isFinite(rack) && Number.isFinite(lastRack) && rack - lastRack <= -by
          kind = deltas.some((d) => d <= -by) ? 'toward' : toRack ? 'rack' : deltas.length > 0 && deltas.every((d) => d >= by) ? 'wrong' : 'sideways'
        }
        split[kind] += walking
      }
      lastCosts = costs
      lastRack = rack
      walking = 0
      walkedThisSecond = 0
    }
    for (const e of t.events) {
      if (e.kind === 'wrecksFound' || e.kind === 'gateShut' || e.kind === 'radio' || e.kind === 'gateOpens') went.push(e.at)
      if (e.kind === 'rings' && e.why === 'crossed') went.push(a.player.at)
      if (e.kind === 'rifleTaken') racks.push({ t: Math.round((a.tick as number) / TICK_HZ), heldRounds: b.rounds })
      const open = wallMetres(level, b.player.at, WAY_MEASURE.backToFenceMetres) > WAY_MEASURE.backToFenceMetres
      if (e.kind === 'hurt') {
        hurts++
        hurtsLog.push({ t: Math.round((a.tick as number) / TICK_HZ), mapUp: e.mapUp === true, open, kind: 'hurt' })
      }
      if (e.kind === 'hit') {
        if (e.hit.takenBy === 'player') deaths++
        else men++
        hurtsLog.push({ t: Math.round((a.tick as number) / TICK_HZ), mapUp: e.mapUp === true, open, kind: e.hit.takenBy === 'player' ? 'death' : 'man' })
      }
    }
  })
  if (final.act === 'ending' && went.length > 0 && level.way !== undefined) went.push(level.way.town.gate.at)
  let shortest = 0
  for (let i = 1; i < went.length; i++) {
    const c = costFrom(level, fieldTo(level, went[i]!, 1), went[i - 1]!)
    shortest += Number.isFinite(c) ? c : distance(went[i - 1]!, went[i]!)
  }
  return {
    park, seed, who,
    ended: final.act === 'ending' ? final.card.ending : 'none',
    minutes: Math.round(ticks / TICK_HZ / 6) / 10,
    mapUpSeconds: Math.round(upTicks / TICK_HZ),
    readings,
    loosest: { times: looseTimes, seconds: Math.round(looseTicks / TICK_HZ) },
    walked: Math.round(walked),
    shortest: Math.round(shortest),
    hurts, men, deaths, hurtsLog, racks, radius,
    split: Object.fromEntries(SPLIT_KEYS.map((k) => [k, Math.round(split[k] / TICK_HZ)])) as Split,
  }
}

const main = (): void => {
  const args = process.argv.slice(2)
  const flag = (name: string, or: string): string => {
    const i = args.indexOf(name)
    return i >= 0 ? (args[i + 1] ?? or) : or
  }
  const whos = flag('--who', 'firstTimer,slow,skilled').split(',') as BreachProfile[]
  const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
  const seeds = flag('--seeds', WAY_MEASURE.seeds.join(',')).split(',').map(Number)
  const check = args.includes('--check')
  const bad: string[] = []
  const splits: { who: BreachProfile; park: ReferenceParkName; rows: WayRow[] }[] = []
  console.log('who        park       nights ended  min  mapUp_s reads loosest(n,s) walked/shortest_m hurts(up:open/fence) men deaths racks(forced/chosen)')
  for (const who of whos) {
    for (const park of parks) {
      const rows = seeds.map((s) => wayNight(park, s, who))
      for (const r of rows) {
        if (args.includes('--rows')) console.log(JSON.stringify({ ...r, radius: undefined }))
        if (r.ended === 'none') bad.push(`${park} ${r.seed} ${who}: the night did not end (${r.minutes} minutes)`)
      }
      const sum = (f: (r: WayRow) => number): number => rows.reduce((n, r) => n + f(r), 0)
      const up = rows.flatMap((r) => r.hurtsLog.filter((h) => h.mapUp))
      console.log([
        who.padEnd(10), park.padEnd(10), String(rows.length).padStart(6),
        String(rows.filter((r) => r.ended !== 'none').length).padStart(5),
        (sum((r) => r.minutes) / rows.length).toFixed(1).padStart(5),
        String(Math.round(sum((r) => r.mapUpSeconds) / rows.length)).padStart(8),
        String(Math.round(sum((r) => r.readings) / rows.length)).padStart(5),
        `${(sum((r) => r.loosest.times) / rows.length).toFixed(1)},${Math.round(sum((r) => r.loosest.seconds) / rows.length)}`.padStart(13),
        `${Math.round(sum((r) => r.walked) / rows.length)}/${Math.round(sum((r) => r.shortest) / rows.length)}`.padStart(18),
        `${sum((r) => r.hurts)}(${up.length}:${up.filter((h) => h.open).length}/${up.filter((h) => !h.open).length})`.padStart(21),
        String(sum((r) => r.men)).padStart(4),
        String(sum((r) => r.deaths)).padStart(6),
        `${sum((r) => r.racks.filter((k) => k.heldRounds === 0).length)}/${sum((r) => r.racks.filter((k) => k.heldRounds > 0).length)}`.padStart(17),
      ].join(' '))
      splits.push({ who, park, rows })
    }
  }
  // Round three, step 2: where the minutes go, mean minutes a night (WayRow.split), and the shortest way's minutes at a walk.
  console.log('\nwho        park       ' + SPLIT_KEYS.map((k) => k.padStart(8)).join('') + '   shortest@walk')
  for (const { who, park, rows } of splits) {
    const mean = (f: (r: WayRow) => number): string => (rows.reduce((n, r) => n + f(r), 0) / rows.length / 60).toFixed(1).padStart(8)
    console.log(who.padEnd(10) + ' ' + park.padEnd(10) + ' ' + SPLIT_KEYS.map((k) => mean((r) => r.split[k])).join('') + mean((r) => r.shortest / PLAYER.walk).padStart(16))
  }
  for (const b of bad) console.error(b)
  if (check && bad.length > 0) process.exit(1)
}

if (import.meta.url === `file://${process.argv[1]}`) main()
