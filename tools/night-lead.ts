// Usage: node tools/night-lead.ts [--who follower|firstTimer|skilled] [--parks compact,sprawling,exposed] [--seeds 1-10] [--trace] [--minutes 25]
// Round sixteen, step 1 (stranger P: "the arrow lay at the foot of a broken 18 post; E there did nothing";
// "thirteen minutes to the first relay in the sprawling park"): what the lead names and where its arrow aims, on the
// test door's parks (tools/test-door/parks.ts) at each night seed. One JSON row a night: seconds from the map to the
// first job pulled, and the lead's places in turn (`--trace` prints them): its kind, the seconds it stayed the lead,
// whether E works there (a job's lever in reach from open ground the player can walk to; a rack's station a walk
// away), and what the arrow aimed at meanwhile (a broken numbered pen, a station, a job's lever, open way).
// `follower` sees only the screen's lead (breachView + the scene's createLead, as look's tools/look/follow.ts walks it)
// and walks at it, holding E where E works; the night's animals are taken off, as follow.ts does: this is about the
// way, not the fights. `firstTimer` and `skilled` are the scripted players with the night's animals.
import type { FirstPersonInput } from '../src/contract/breach.ts'
import { IDLE_INPUT } from '../src/contract/breach.ts'
import type { BreachAct, GameEvent, GameState } from '../src/contract/game.ts'
import type { Seed } from '../src/contract/ids.ts'
import type { BreachLevel } from '../src/contract/level.ts'
import { leadOf, type Lead } from '../src/core/breach/lead.ts'
import { boardNumberOf, relayInReach } from '../src/core/breach/power.ts'
import { costFrom, fieldTo } from '../src/core/breach/way.ts'
import { JOB, PLAYER } from '../src/core/data/breach.ts'
const COMES = new Set(['leap', 'crouch', 'stalk', 'charge', 'swing'])
import { TICK_HZ } from '../src/core/data/scale.ts'
import { advanceGame } from '../src/core/game.ts'
import { cellCentreWorld, cellX, cellY } from '../src/core/ids.ts'
import { FRESH_MIND, nextBreachStep, nextOpeningInput, type BotMind } from '../src/core/scripted/breachBot.ts'
import { NIGHT_PLAYERS } from '../src/core/testing/night.ts'
import { AMMO } from '../src/core/data/breach.ts'
import { spineOf } from '../src/core/breach/shot.ts'
import { atTheDoor, cutAt } from '../src/core/testing/cut.ts'
import type { ReferenceParkName } from '../src/core/testing/referenceParks.ts'
import { breachView } from '../src/core/view/firstPersonView.ts'
import { penNumber } from '../src/core/view/parkPlan.ts'
import { penSide } from '../src/core/park/footprint.ts'
import { createLead } from '../src/game/scene/lead.ts'
import { levelNav } from '../src/level/geometry.ts'
import { playNight } from './night-measure.ts'
import { buildReferencePark } from './test-door/parks.ts'
import { islandNight } from '../src/core/island/night.ts'
import { newRisk } from '../src/core/park/newPark.ts'
import { REFERENCE_ISLAND_NAMES, referenceIsland, type ReferenceIslandName } from '../src/core/testing/islands.ts'
import type { BuildAct } from '../src/contract/game.ts'

const args = process.argv.slice(2)
const flag = (name: string, or: string): string => {
  const i = args.indexOf(name)
  return i >= 0 ? (args[i + 1] ?? or) : or
}
const who = flag('--who', 'follower') as 'follower' | 'firstTimer' | 'skilled'
const parks = flag('--parks', 'compact,sprawling,exposed').split(',') as ReferenceParkName[]
const [s0, s1] = flag('--seeds', '1-10').split('-').map(Number) as [number, number]
const seeds = Array.from({ length: (s1 ?? s0) - s0 + 1 }, (_, i) => s0 + i)
const trace = args.includes('--trace')
const minutes = Number(flag('--minutes', '25'))
// --animals: the follower keeps the night's animals and, while one comes at it within the rifle's reach (or a large
// animal charges), plays that tick as the scripted first-timer does (turns, shoots, backs off); otherwise it follows.
const animals = args.includes('--animals')
// --glance (the coordinator's ask after night-local-5: "It kept switching sides. When I turned toward it, it moved away."):
// the follower turns to face the lead once a second and walks straight between; `sides` counts the glances at which the
// lead stood on the other side of the view (past 10 degrees) from the glance before, `sides5` those within 5 s of the last.
const glance = args.includes('--glance')

const islandBuilds = new Map<string, BuildAct>()
/** A reference island at its cut as the test door's ?islandcut= builds it (round nineteen: islands in the night's tables). */
function islandBuild(name: ReferenceIslandName): BuildAct {
  let b = islandBuilds.get(name)
  if (!b) {
    const game = referenceIsland(name)
    b = { version: 1, act: 'build', seed: game.seed as Seed, park: islandNight(game.island).state, risk: newRisk(), round: 'seriesA' }
    islandBuilds.set(name, b)
  }
  return b
}

/** The test door's park (or reference island: thin, rich, fenced) cut at a night seed (the page's own park seed when `seed` is 0). */
export function doorNight(name: ReferenceParkName, seed: number): BreachAct {
  const build = (REFERENCE_ISLAND_NAMES as readonly string[]).includes(name) ? islandBuild(name as unknown as ReferenceIslandName) : buildReferencePark(name)
  return cutAt(seed === 0 ? build : { ...build, seed: seed as Seed }).act
}

/** The night with the map just taken (as tools/look/outside.ts). */
function mapTaken(start: BreachAct): BreachAct {
  let s: GameState = atTheDoor(start)
  for (let i = 0; s.act === 'breach' && s.breach.opening !== null; i++) {
    if (i > 600) throw new Error('the map was not taken')
    const next = advanceGame(s, { act: 'breach', input: nextOpeningInput(s) })
    if (!next.ok) throw new Error(JSON.stringify(next.refusal))
    s = next.state
  }
  if (s.act !== 'breach') throw new Error('the night ended at the door')
  return s
}

/** What stands at a point, as a person would name it: a broken pen's numbered bay, a station, a job's lever, or open way. */
export function thingAt(act: BreachAct, p: { x: number; z: number }): string {
  const { level, park } = act
  const m = level.cellWorldMetres
  for (const r of level.relays) if (Math.hypot(r.box.x - p.x, r.box.z - p.z) <= 3) return `job ${boardNumberOf(level, r.id) ?? 'off-board'}`
  for (const s of level.stations) {
    const c = cellCentreWorld(s.cell, m)
    if (Math.hypot(c.x - p.x, c.z - p.z) <= m / 2 + 1) return s.cell === level.strongpoint ? 'shelter' : 'station'
  }
  for (const pen of park.pens) {
    const animal = level.animals.find((a) => a.pen === pen.id)
    const loose = animal !== undefined && animal.state !== 'held'
    const side = penSide(pen)
    const x0 = cellX(pen.corner) * m
    const z0 = cellY(pen.corner) * m
    const s = side * m
    const inX = p.x >= x0 - 3 && p.x <= x0 + s + 3
    const inZ = p.z >= z0 - 3 && p.z <= z0 + s + 3
    const nearEdge = inX && inZ && Math.min(Math.abs(p.x - x0), Math.abs(p.x - x0 - s), Math.abs(p.z - z0), Math.abs(p.z - z0 - s)) <= 3
    if (nearEdge) return loose ? `broken pen ${String(penNumber(pen.id)).padStart(2, '0')}` : `held pen ${String(penNumber(pen.id)).padStart(2, '0')}`
  }
  return 'way'
}

/** Whether E works at a lead's place: a job's lever with open ground in reach that the player can walk to; a rack's station or the shelter a walk away. */
export function eWorks(level: BreachLevel, lead: Pick<Lead, 'kind' | 'at'>, from: { x: number; z: number }): boolean {
  const field = fieldTo(level, lead.at, JOB.leadOffWalkCost)
  if (!Number.isFinite(costFrom(level, field, from))) return false
  if (lead.kind !== 'job') return true
  const nav = levelNav(level)
  const reach = PLAYER.relayReachMetres
  for (let a = 0; a < 32; a++) {
    for (const r of [reach * 0.5, reach * 0.9]) {
      const q = { x: lead.at.x + Math.cos((a / 32) * 2 * Math.PI) * r, z: lead.at.z + Math.sin((a / 32) * 2 * Math.PI) * r }
      const i = Math.floor((q.x - nav.origin.x) / nav.cellSize)
      const j = Math.floor((q.z - nav.origin.z) / nav.cellSize)
      if (i < 0 || j < 0 || i >= nav.cols || j >= nav.rows || nav.blocked[j * nav.cols + i]) continue
      const own = fieldTo(level, from, JOB.leadOffWalkCost)
      if (Number.isFinite(own[j * nav.cols + i] as number)) return true
    }
  }
  return false
}

interface Held {
  kind: string
  place: string
  seconds: number
  e: boolean
  aims: Map<string, number>
}

interface Row {
  park: string
  seed: number
  who: string
  firstJob: number | null
  jobs: number
  ended: boolean
  seconds: number
  leads: { kind: string; place: string; seconds: number; e: boolean; aims: Record<string, number> }[]
  aimBroken: number
  flips: number
  sides?: number
  sides5?: number
}

const leadKey = (l: Lead): string => `${l.kind}:${l.kind === 'job' ? `job ${l.job}` : `${l.at.x.toFixed(0)},${l.at.z.toFixed(0)}`}`

function night(park: ReferenceParkName, seed: number): Row {
  const start = doorNight(park, seed)
  const held: Held[] = []
  let mapTick = -1
  let firstJob: number | null = null
  let jobs = 0
  let lastKey = ''
  let flips = 0
  let lastSide = 0
  let aimBroken = 0
  let sides = 0
  let sides5 = 0
  let lastAct: BreachAct = start
  const look = (act: BreachAct, aim: { x: number; z: number } | null): void => {
    const b = act.breach
    if (mapTick < 0) {
      if (b.map === null || b.opening !== null) return
      mapTick = b.tick
    }
    const l = leadOf(act.level, b)
    if (l === null) {
      // The coordinator, 08:03Z (stranger Q: "after the second job, neither park showed a chevron again"): time with no lead at all.
      if (b.phase !== 'crossing') return
      if (lastKey !== 'none') {
        lastKey = 'none'
        held.push({ kind: 'none', place: 'none', seconds: 0, e: false, aims: new Map() })
      }
      held[held.length - 1]!.seconds += 1 / TICK_HZ
      return
    }
    const key = leadKey(l)
    if (key !== lastKey) {
      lastKey = key
      const place = l.kind === 'job' ? `job ${boardNumberOf(act.level, l.job!)}` : l.kind === 'rack' ? `rack ${l.station}` : 'shelter'
      held.push({ kind: l.kind, place, seconds: 0, e: eWorks(act.level, l, b.player.at), aims: new Map() })
      lastSide = 0
    }
    const h = held[held.length - 1]!
    h.seconds += 1 / TICK_HZ
    const at = aim ?? l.toward
    const thing = thingAt(act, at)
    h.aims.set(thing, (h.aims.get(thing) ?? 0) + 1 / TICK_HZ)
    if (thing.startsWith('broken')) aimBroken += 1 / TICK_HZ
    // The arrow's side of you, against where you walk: a flip is the aim jumping across behind you, held a second.
    const side = Math.sign((at.x - b.player.at.x) * Math.cos(b.player.yaw) - (at.z - b.player.at.z) * Math.sin(b.player.yaw))
    if (b.tick % TICK_HZ === 0) {
      if (lastSide !== 0 && side !== 0 && side !== lastSide) flips++
      if (side !== 0) lastSide = side
    }
  }
  let followT = 0
  const pulled = (before: BreachAct, after: GameState): void => {
    if (after.act !== 'breach') return
    const n = after.breach.relaysOn.filter((on, i) => on && !before.breach.relaysOn[i]).length
    if (n > 0) {
      jobs += n
      if (process.env.SIDES && who === 'follower') console.log(`  pull t=${((after.breach.tick - before.breach.tick + followT) / TICK_HZ).toFixed(0)}`)
      if (firstJob === null && mapTick >= 0) firstJob = (after.breach.tick - mapTick) / TICK_HZ
    }
  }
  if (who === 'follower') {
    let s: GameState = mapTaken(start)
    const lead = createLead(start.level.cellWorldMetres)
    let events: readonly GameEvent[] = []
    let history: { x: number; z: number }[] = []
    let lastPlace = ''
    let mind: BotMind = FRESH_MIND
    let lastSideAt = -Infinity
    let glanceSide = 0
    for (let t = 0; t < minutes * 60 * TICK_HZ && s.act === 'breach' && s.breach.phase !== 'ended'; t++) {
      followT = t
      const act: BreachAct = animals ? s : { ...s, breach: { ...s.breach, actors: [] } }
      const b = act.breach
      const fight = animals ? nextBreachStep(act, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind) : null
      if (fight) mind = fight.mind
      const reach = Math.min(20, AMMO.rangeCells * act.level.cellWorldMetres)
      const threat = fight !== null && b.actors.some((a) => COMES.has(a.mode) && Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z) <= reach)
      const view = breachView(act, events)
      const l = lead(view)
      look(act, l === null ? null : l.clear ? { x: l.x, z: l.z } : l.toward)
      let input: FirstPersonInput = { ...IDLE_INPUT, pitchDelta: -b.player.pitch }
      if (b.phase === 'atStrongpoint') input = { ...input, choose: 'escape' }
      else if (threat) {
        // As a person does: turn on the nearest thing coming and fire once the sights are on it.
        const foe = b.actors.filter((a) => COMES.has(a.mode) && a.rounds > 0).sort((x, y) => Math.hypot(x.at.x - b.player.at.x, x.at.z - b.player.at.z) - Math.hypot(y.at.x - b.player.at.x, y.at.z - b.player.at.z))[0]
        if (foe === undefined) input = fight!.input
        else {
          const bearing = bearingOf(b.player.yaw, b.player.at, foe.at)
          const spine = spineOf(foe)
          const pitch = Math.atan2((spine.low + spine.high) / 2 - PLAYER.eyeHeight, Math.hypot(foe.at.x - b.player.at.x, foe.at.z - b.player.at.z))
          input = { ...input, yawDelta: -bearing, pitchDelta: pitch - b.player.pitch, fire: Math.abs(bearing) < 0.05 && b.rounds > 0 && b.player.cooldown === 0 }
          if (b.rounds === 0) input = fight!.input
        }
      }
      else if (l) {
        const place = `${l.kind}@${l.x.toFixed(0)},${l.z.toFixed(0)}`
        if (place !== lastPlace) {
          lastPlace = place
          history = []
        }
        const eye = b.player.at
        if (l.here) input = l.kind === 'fault' ? { ...input, use: true } : { ...input, moveZ: 1, yawDelta: turn(b.player.yaw, eye, l) }
        else {
          const aim = l.clear ? l : l.toward
          const bearing = bearingOf(b.player.yaw, eye, aim)
          input = { ...input, yawDelta: Math.max(-0.12, Math.min(0.12, -bearing * 0.5)), moveZ: Math.abs(bearing) < 0.6 ? 1 : 0.2 }
          if (glance) {
            if (t % TICK_HZ === 0) {
              const side = Math.abs(bearing) > (10 * Math.PI) / 180 ? Math.sign(bearing) : 0
              if (side !== 0 && glanceSide !== 0 && side !== glanceSide) {
                sides++
                if (t - lastSideAt <= 5 * TICK_HZ) sides5++
                if (process.env.SIDES) console.log(`  side t=${(t / TICK_HZ).toFixed(0)} ${t - lastSideAt <= 5 * TICK_HZ ? 'WITHIN 5 s' : ''} bearing ${((bearing * 180) / Math.PI).toFixed(0)} ${l.clear ? 'V' : 'arrow'} ${l.kind} ${Math.hypot(eye.x - l.x, eye.z - l.z).toFixed(1)} m from it, aim ${Math.hypot(eye.x - aim.x, eye.z - aim.z).toFixed(1)} m`)
                lastSideAt = t
              }
              if (side !== 0) glanceSide = side
              input = { ...input, yawDelta: -bearing, moveZ: 1 }
            } else input = { ...input, yawDelta: 0, moveZ: 1 }
          }
          history.push({ x: eye.x, z: eye.z })
          if (history.length > 2 * TICK_HZ) history.shift()
          const moved = history.length === 2 * TICK_HZ ? Math.hypot(eye.x - history[0]!.x, eye.z - history[0]!.z) : Infinity
          // Stopped, or under the V with nothing happening: a person steps aside and tries again.
          if (moved < 0.3 || (l.clear && Math.hypot(eye.x - l.x, eye.z - l.z) < 1.5)) input = { ...input, moveX: 1, moveZ: -0.5 }
        }
      }
      if (process.env.DEBUG && t % (Number(process.env.DEBUG) * TICK_HZ) === 0 && t >= Number(process.env.FROM ?? 0) * TICK_HZ) {
        const near = b.actors.filter((a) => a.mode !== 'dead' && Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z) < 30).map((a) => `${a.kind}:${a.mode}:${Math.hypot(a.at.x - b.player.at.x, a.at.z - b.player.at.z).toFixed(0)}`)
        console.log(`t=${(t / TICK_HZ).toFixed(0)} yaw ${b.player.yaw.toFixed(2)} hurt ${JSON.stringify((b.player as any).hurt ?? null)} in ${JSON.stringify(input)} at ${b.player.at.x.toFixed(1)},${b.player.at.z.toFixed(1)} rounds ${b.rounds} threat ${threat} lead ${l ? `${l.kind} ${l.x.toFixed(0)},${l.z.toFixed(0)} here ${l.here} clear ${l.clear} toward ${l.toward.x.toFixed(0)},${l.toward.z.toFixed(0)}` : '-'} near ${near.join(' ')}`)
      }
      const next = advanceGame(act, { act: 'breach', input })
      if (!next.ok) break
      pulled(act, next.state)
      lastAct = act
      s = next.state
      events = next.events
    }
    return { ...row(park, seed, held, firstJob, jobs, s, mapTick, flips, aimBroken, lastAct), sides, sides5 }
  }
  const { final } = playNight(start, who, (t) => {
    if (t.before.act === 'breach') {
      look(t.before, null)
      pulled(t.before, t.after)
      lastAct = t.before
    }
  })
  return row(park, seed, held, firstJob, jobs, final, mapTick, flips, aimBroken, lastAct)
}

function row(park: string, seed: number, held: Held[], firstJob: number | null, jobs: number, s: GameState, mapTick: number, flips: number, aimBroken: number, last: BreachAct): Row {
  const ended = s.act !== 'breach' || s.breach.phase === 'ended'
  const tick = s.act === 'breach' ? s.breach.tick : last.breach.tick
  const round1 = (x: number): number => Math.round(x * 10) / 10
  return {
    park,
    seed,
    who: who === 'follower' && animals ? 'follower+animals' : who,
    firstJob: firstJob === null ? null : round1(firstJob),
    jobs,
    ended,
    seconds: round1((tick - mapTick) / TICK_HZ),
    leads: held.map((h) => ({ kind: h.kind, place: h.place, seconds: round1(h.seconds), e: h.e, aims: Object.fromEntries([...h.aims].map(([k, v]) => [k, round1(v)])) })),
    aimBroken: round1(aimBroken),
    flips,
  }
}

const bearingOf = (yaw: number, eye: { x: number; z: number }, to: { x: number; z: number }): number => {
  const [dx, dz] = [to.x - eye.x, to.z - eye.z]
  const ahead = -Math.sin(yaw) * dx - Math.cos(yaw) * dz
  const right = Math.cos(yaw) * dx - Math.sin(yaw) * dz
  return Math.atan2(right, ahead)
}
const turn = (yaw: number, eye: { x: number; z: number }, to: { x: number; z: number }): number => Math.max(-0.12, Math.min(0.12, -bearingOf(yaw, eye, to) * 0.5))

if (import.meta.url === `file://${process.argv[1]}`) {
  for (const park of parks) {
    for (const seed of seeds) {
      const r = night(park, seed)
      if (trace) {
        console.log(`${park} seed ${seed} ${who}: first job ${r.firstJob ?? '-'} s, jobs ${r.jobs}, ${r.ended ? 'ended' : 'not ended'} at ${r.seconds} s, arrow at a broken pen ${r.aimBroken} s, flips ${r.flips}`)
        for (const l of r.leads) console.log(`  ${l.kind.padEnd(4)} ${l.place.padEnd(10)} ${String(l.seconds).padStart(6)} s  E ${l.e ? 'works' : 'NOT'}  aims ${Object.entries(l.aims).map(([k, v]) => `${k} ${v}`).join(', ')}`)
      } else console.log(JSON.stringify(r))
    }
  }
}
