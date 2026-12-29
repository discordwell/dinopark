/** R444, his own park by night, visited: calm, everybody is at home and nothing of the great night's story is there; hunted, it is the great night's first area as it would be there, less the story. */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import { playIsle } from '../areas/play.ts'
import type { Isle } from '../areas/state.ts'
import { landingZoo } from '../areas/zoo.ts'
import { PLAYER } from '../data/breach.ts'
import { KEPT, keptPlan } from '../data/houses/kept.ts'
import { PLANS } from '../data/houses/plans.ts'
import { SITE, TICK_HZ } from '../data/scale.ts'
import { advanceGame } from '../game.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { screenOf, viewOf, IDLE_UI } from '../view/screen.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { keeperNow } from './calm.ts'
import { layVisit, visitFrom } from './lay.ts'
import { lampsOfCalm } from './life.ts'
import { visitScenery } from './notHere.ts'

let isle: Isle, calm: BreachAct, hunted: BreachAct
beforeAll(() => {
  isle = playIsle(5, landingZoo(5), 'sensible', 12, { keepers: 'back' }).isle
  calm = layVisit(isle, 'landing', 'calm')
  hunted = layVisit(isle, 'landing', 'hunted')
}, 240_000)

/** So many seconds of it, with this under his hands. */
function goes(act: BreachAct, seconds: number, input: Partial<FirstPersonInput> | ((k: number) => Partial<FirstPersonInput>)): { readonly act: BreachAct; readonly events: readonly string[] } {
  let at = act
  const events: string[] = []
  for (let k = 0; k < seconds * TICK_HZ; k++) {
    const out = advanceGame(at, { act: 'breach', input: { ...IDLE_INPUT, ...(typeof input === 'function' ? input(k) : input) } })
    if (!out.ok) throw new Error(JSON.stringify(out.refusal))
    if (out.state.act !== 'breach') throw new Error(`it ended as ${out.state.act}`)
    at = out.state
    events.push(...out.events.map((e) => e.kind))
  }
  return { act: at, events }
}
const cellOf = (act: BreachAct, { x, z }: Vec2): number => Math.floor(z / act.level.cellWorldMetres) * SITE.width + Math.floor(x / act.level.cellWorldMetres)
const seen = (act: BreachAct) => { const v = viewOf(act, IDLE_UI, []); if (v?.screen !== 'firstPerson') throw new Error('no picture'); return v.view }
/** The middle of the ground before the gate: he can stand there. */
const gate = (act: BreachAct): Vec2 => ({ x: act.breach.player.at.x, z: act.breach.player.at.z })

describe('a calm night', () => {
  it('has every animal in its own pen, and nobody out', () => {
    expect(calm.level.packs).toEqual([])
    expect(calm.level.bigOne).toBeUndefined()
    // Nobody had got out when it was laid either: no fence of a pen lies broken, no wall of one has fallen in.
    expect(calm.level.animals.filter((a) => a.state !== 'held' && a.roams !== true)).toEqual([])
    expect(calm.level.land!.ramps.filter((r) => r.fallen)).toEqual([])
    expect(hunted.level.land!.ramps.some((r) => r.fallen)).toBe(true)
    expect(calm.breach.actors.length).toBeGreaterThan(3)
    for (const a of calm.breach.actors) {
      expect(a.mode).toBe('home')
      if (a.pen !== null) expect(calm.level.animals.find((p) => p.pen === a.pen)!.cells).toContain(cellOf(calm, a.at))
    }
    // Most sleep; some are on their feet.
    const lie = calm.breach.actors.filter((a) => a.penned === 'lies').length / calm.breach.actors.length
    expect(lie).toBeGreaterThan(0.3)
    expect(lie).toBeLessThan(1)
  })

  it('goes on for as long as he likes: he runs, shoots, calls and pulls at whatever he passes, and nobody stirs from its place or does him harm', () => {
    const { act, events } = goes(calm, 50, (k) => ({ moveZ: 1, sprint: true, fire: k % 20 === 0, open: k % 31 === 0, use: k % 40 < 20, flare: k % 97 === 0, yawDelta: k % 50 === 0 ? 0.9 : 0 }))
    expect(act.breach.actors.map((a) => a.at)).toEqual(calm.breach.actors.map((a) => a.at))
    expect(act.breach.hurt).toBeUndefined()
    expect(act.breach.player.sprintLeft).toBe(PLAYER.sprintSeconds)
    expect(events.filter((e) => ['hurt', 'reloaded', 'shot', 'headline', 'card'].includes(e))).toEqual([])
  })

  it('has one that is awake turn to him as he comes to its fence', () => {
    const awake = calm.breach.actors.findIndex((a) => a.penned === 'listens'), its = calm.breach.actors[awake]!
    // It looks along (-sin, -cos) of its facing, as he does of his yaw.
    const to = { x: its.at.x + 14, z: its.at.z + 6 }, off = (act: BreachAct): number => { const a = act.breach.actors[awake]!, { at } = act.breach.player, want = Math.atan2(a.at.x - at.x, a.at.z - at.z); return Math.abs(Math.atan2(Math.sin(want - a.facing), Math.cos(want - a.facing))) }
    const there = visitFrom(calm, { ...to, yaw: 0 }), later = goes(there, 6, {}).act
    expect(off(later)).toBeLessThan(0.15)
    expect(off(later)).toBeLessThanOrEqual(off(there))
  })

  it('holds his foot at the edge of a sunk pen for good', () => {
    const m = calm.level.cellWorldMetres
    let tried = 0
    for (const a of calm.level.animals) {
      const cells = new Set<number>(a.cells), xs = a.cells.map((c) => (c % SITE.width) * m), zs = a.cells.map((c) => Math.floor(c / SITE.width) * m)
      const [west, north, east, south] = [Math.min(...xs), Math.min(...zs), Math.max(...xs) + m, Math.max(...zs) + m], mid = { x: (west + east) / 2, z: (north + south) / 2 }
      if (groundAt(calm.level, mid) > -1.2) continue
      // From every side, straight at its middle, for as long as the great night would need to let him down three times over.
      for (const from of [{ x: west - 3, z: mid.z }, { x: east + 3, z: mid.z }, { x: mid.x, z: north - 3 }, { x: mid.x, z: south + 3 }]) {
        const start = visitFrom(calm, { ...from, yaw: Math.atan2(-(mid.x - from.x), -(mid.z - from.z)) })
        if (cells.has(cellOf(calm, start.breach.player.at))) continue
        tried++
        let at = start, fell = false
        for (let s = 0; s < 14; s++) { at = goes(at, 0.5, { moveZ: 1 }).act; fell ||= at.breach.player.fell !== undefined }
        const { player } = at.breach
        expect(fell || (cells.has(cellOf(calm, player.at)) && (player.feet ?? 0) < -0.5), `pen ${a.pen} from ${from.x},${from.z}`).toBe(false)
      }
    }
    expect(tried).toBeGreaterThan(3)
  })

  // 2026-12-28: a resort had every window of three of its walls lit, and none of the others.
  it('lights a window here and there in his hotels, and not all of a wall', () => {
    let [lit, whole] = [0, 0]
    for (let seed = 1; seed <= 40; seed++) {
      const act = { ...calm, level: { ...calm.level, seed: seed as Seed, houses: { ...calm.level.houses! } } }, walls = new Map<string, number>()
      for (const { key } of lampsOfCalm(act, [])) if (key.startsWith('lamp:visit:window:')) { const wall = key.slice(0, key.lastIndexOf(':')); walls.set(wall, (walls.get(wall) ?? 0) + 1) }
      for (const n of walls.values()) { lit++; if (n >= 3) whole++ }
    }
    expect(lit).toBeGreaterThan(40)
    expect(whole / lit).toBeLessThan(0.1)
  })

  it('shows a dry night with a moon and every lamp of his, a keeper on his round, and not a thing of the story', () => {
    const v = seen(calm)
    expect(v.rain).toBe(false)
    expect(v.moon!.open).toBeGreaterThan(0)
    // With lightning told of at all, the land has no light of its own (game/horror/storm.ts).
    expect('sky' in v).toBe(false)
    expect(v.hands).toBeUndefined()
    // Every one on its post; of his houses' a few, and here and there a window.
    expect(v.lamps.filter((l) => l.key.startsWith('lamp:land:')).every((l) => l.on)).toBe(true)
    const houses = v.lamps.filter((l) => l.key.startsWith('lamp:built:')), windows = v.lamps.filter((l) => l.key.startsWith('lamp:visit:window:'))
    expect(houses.filter((l) => l.on).length).toBeLessThan(houses.length / 2)
    expect(windows.length).toBeGreaterThan(0)
    // And over the steps of each house that has one, its lantern.
    const lanterns = houses.filter((l) => l.light?.pool === 'street')
    expect(lanterns.length).toBeGreaterThan(0)
    expect(lanterns.every((l) => l.on)).toBe(true)
    expect(v.entities.filter((e) => e.key === 'visit:keeper').length).toBe(1)
    const stands = visitScenery('calm', breachScenery(calm.level, calm.park, calm.risk)), keys = [...v.entities, ...stands.entities].map((e) => e.key)
    expect(keys.filter((k) => /^(way:|relay:|opening:|held:|left:)/.test(k))).toEqual([])
    expect(stands.gateNames ?? []).toEqual([])
    // His land and his houses as he keeps them: no trunk lying about, no wreck, and nothing of either stops him; no pane of a house is broken.
    expect(calm.level.land!.stands.filter((s) => s.kind === 'log' || s.kind === 'crates')).toEqual([])
    expect(calm.level.geometry.colliders.filter((c) => /^land:(log|crates):/.test(c.id))).toEqual([])
    expect(stands.entities.filter((e) => e.asset === 'built.house').every((e) => e.variant! >= KEPT)).toBe(true)
    const kept = JSON.stringify(Object.values(PLANS).map(keptPlan))
    expect(kept).not.toMatch(/"(broken|shards|claws|smear|tableOver|carcass)"/)
    expect(v.hud.prompt).toBeNull()
    expect(screenOf(calm, IDLE_UI)).toBe('firstPerson')
  })

  it('has a keeper who gets round', () => {
    const at = [0, 60, 120, 240].map((s) => keeperNow(calm.level, s)!.at)
    expect(Math.max(...at.map((p) => distance(p, at[0]!)))).toBeGreaterThan(20)
  })
})

describe('with the hunters out', () => {
  it('is the first area of the great night as it would be there, by its numbers', () => {
    const j = startJourney(isle), first = layLeg(isle, { ...j, areas: ['landing'], seen: ['landing'], done: [], leg: { kind: 'area', area: 'landing' } })
    // Where each of them begins hangs on the way to the gate, which nobody goes here.
    const of = (a: BreachAct) => a.breach.actors.filter((x) => x.mode !== 'home').map((x) => x.kind).sort()
    expect(of(hunted).length).toBeGreaterThan(0)
    expect(of(hunted)).toEqual(of(first))
    // As many packs as strong, though one or another begins a few steps aside of something that stands there for the story alone.
    const packs = (a: BreachAct) => a.level.packs.map((p) => [p.species, p.count, p.strength, p.behaviour])
    expect(packs(hunted)).toEqual(packs(first))
    expect(hunted.breach.rounds).toBe(first.breach.rounds || 6)
    expect(hunted.breach.armed).toBe(true)
  })

  it('has nothing that lets him out: whatever he pulls at, the night goes on', () => {
    const { act } = goes(visitFrom(hunted, { ...gate(hunted), yaw: 0 }), 20, (k) => ({ moveZ: 1, use: k % 60 < 50, yawDelta: k % 45 === 0 ? 0.7 : 0 }))
    expect(act.act).toBe('breach')
    expect(act.breach.phase).toBe('crossing')
    expect(act.breach.mapNight?.gateOpens).toBeUndefined()
  })
})

describe('where he goes down', () => {
  it('is where he stood by day, or the nearest place there is room', () => {
    // In the middle of a walk, where the keeper goes too.
    const { at } = keeperNow(calm.level, 25)!, free =visitFrom(calm, { ...at, yaw: 1.2 }).breach.player
    expect(free.at).toEqual(at)
    expect(free.yaw).toBe(1.2)
    const wall = calm.level.geometry.colliders.flatMap((c) => (c.blocksMove && c.shape.kind === 'circle' && c.shape.radius > 0.6 && !('band' in c && c.band) ? [c.shape] : []))[0]!
    const beside = visitFrom(calm, { ...wall.center, yaw: 0 }).breach.player
    expect(distance(beside.at, wall.center)).toBeGreaterThan(wall.radius)
    expect(distance(beside.at, wall.center)).toBeLessThan(wall.radius + 12)
  })
})
