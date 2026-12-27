/**
 * The land by rule (src/contract/land.ts; docs/design/round-13/land-by-rule.md) on the three test parks' one night: where feet
 * stand and what stops them, what is seen over the ground, that everywhere the night sends a player can be got to and out of
 * again, and that each zone's three ways across it can be walked and leave nobody long without something to get behind.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type PlayerState } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { LandLevel } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import { cutArea } from '../areas/night.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { movePlayer } from '../breach/player.ts'
import { LAND } from '../data/land.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { eventsOf, fromCheckpoint, tick, toward, walkTo, type Played } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { reachOf, unreached } from '../testing/landReach.ts'
import { REFERENCE_PARK_NAMES, referencePark } from '../testing/referenceParks.ts'
import { builtWayPark } from '../testing/wayParks.ts'
import { newArea } from '../areas/site.ts'
import { areaOf } from '../areas/state.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg } from '../journey/legs.ts'
import { add, distance, scale, sub, type Vec2 } from '../geom/vec2.ts'
import { animalSeesYou } from '../ground/sight.ts'
import { groundAt } from '../ground/world.ts'
import { cellCentreWorld } from '../ids.ts'
import { crossingAt, footingAt, goesUp, groundOf, isThick, onCrossing, sampleAt, sideOf, sidesOf, surfaceAt } from './ground.ts'
import { depthOf, flatKept } from './lay.ts'
import { along } from './place/cuts.ts'
import { SIDES, siteOf } from './place/site.ts'

type Landed = BreachLevel & { readonly land: LandLevel }
/** Each test park's one night with its land everywhere: compact without the houses laid by hand on one of its zones. */
const landed = (name: (typeof REFERENCE_PARK_NAMES)[number]): BreachAct => {
  const found = referencePark(name)
  return withOneNight(atTheDoor(nightOf(found.park, found.seed as Seed).act), { heart: null })
}
const nights = REFERENCE_PARK_NAMES.map((name) => ({ name, act: landed(name) }))
const act = nights[0]!.act
const level = act.level as Landed
const { land } = level
const g = groundOf(land)
/** A night from its checkpoint with nothing alive in it. */
const emptied = (a: BreachAct): Played => {
  const p = fromCheckpoint(a)
  return { ...p, act: { ...p.act, breach: { ...p.act.breach, actors: p.act.breach.actors.map((x) => ({ ...x, mode: 'dead' as const })) } } }
}
const empty = emptied(act)

const stood = (p: Played, at: Vec2, feet = groundAt(p.act.level, at)): PlayerState => ({ ...p.act.breach.player, at, feet, stance: 'walk', inside: null, underground: null })
const placed = (p: Played, at: Vec2, feet?: number): Played => ({ ...p, act: { ...p.act, breach: { ...p.act.breach, player: stood(p, at, feet) } } })
const feet = (p: Played): number => p.act.breach.player.feet!
const seconds = (p: Played, n: number, to: Vec2): Played => {
  let s = p
  for (let i = 0; i < n * 30; i++) s = tick(s, toward(s, to))
  return s
}

describe('feet and edges', () => {
  // A side guests look in from, at a place on it with nothing standing there.
  const { pen, sides } = land.haha.find((h) => land.zones[0]!.pens.includes(h.pen))!
  const box = land.pits.find((p) => p.pen === pen)!.box
  const { out } = SIDES.find((s) => s.side === sides[0])!
  const reach = reachOf(level)
  const wall = [0.3, 0.4, 0.5, 0.6, 0.7].map((t) => along(box, sides[0]!, t, out, 0)).find((p) => [-4, -3, -2, 1.6, 2.6].every((d) => reach.at(add(p, scale(out, d))) !== null))!
  it('a pen is dropped into from its guests’ wall, heard as a run is, and not climbed out of', () => {
    const top = placed(empty, add(wall, scale(out, 1.6)))
    expect(feet(top)).toBeGreaterThan(-0.3)
    // He is held at the lip for 1.7 seconds of pushing on.
    const down = seconds(top, 3, add(wall, scale(out, -4)))
    expect(feet(down)).toBeLessThan(-0.6 * depthOf(land, pen))
    expect(eventsOf(down, 'noise').some((e) => e.noise.kind === 'sprint')).toBe(true)
    expect(feet(seconds(down, 3, add(wall, scale(out, 5))))).toBeLessThan(-0.6 * depthOf(land, pen))
  })
  it('a footbridge is walked over, and what it crosses walked under it', () => {
    const c = land.crossings.find((x) => x.kind === 'deck')!
    const middle = scale(add(c.a, c.b), 0.5)
    expect(footingAt(g, middle, c.upper)).toBe(c.upper)
    expect(footingAt(g, middle, c.lower)).toBeLessThan(-1.5)
    const across = walkTo(placed(empty, c.a), c.b, { straight: true, seconds: 20 })
    expect(distance(across.act.breach.player.at, c.b)).toBeLessThan(0.7)
    expect(feet(across)).toBeGreaterThan(-0.6)
  })
  it('a drain is crept through under the ground into its pen', () => {
    const c = land.crossings.find((x) => x.id.startsWith('drain:'))!
    const middle = scale(add(c.a, c.b), 0.5)
    const through = walkTo(placed(empty, c.a, c.lower), middle, { straight: true, seconds: 40, crouch: true })
    expect(crossingAt(g, through.act.breach.player.at, feet(through))?.crossing.id).toBe(c.id)
    expect(sampleAt(g, middle.x, middle.z).top).toBeGreaterThan(-0.5)
    const inside = walkTo(through, add(c.b, scale({ x: c.b.x - c.a.x, z: c.b.z - c.a.z }, 2 / distance(c.a, c.b))), { straight: true, seconds: 40, crouch: true })
    expect(sampleAt(g, inside.act.breach.player.at.x, inside.act.breach.player.at.z).out).toBeLessThan(0)
  })
})

it('a feed chute through a pen’s fence lets in who creeps, and nobody upright', () => {
  const night = nights.find((n) => n.name === 'sprawling')!.act
  const at = night.level as Landed
  const run = at.land.runs.find((r) => r.kind === 'chute' && !at.land.crossings.some((c) => c.id === r.id))!
  const pen = at.land.pits.find((p) => p.id === `pen:${run.id.split(':')[1]}`)!
  const mid = scale(add(run.a, run.b), 0.5)
  const { out } = SIDES.find((s) => s.side === sideOf(pen, mid))!
  const [from, to] = [add(mid, scale(out, 2.5)), add(mid, scale(out, -2.5))]
  const by = (crouch: boolean): number => distance(walkTo(placed(emptied(night), from), to, { straight: true, seconds: 8, crouch }).act.breach.player.at, to)
  expect(by(true)).toBeLessThan(0.8)
  expect(by(false)).toBeGreaterThan(2.5)
})

describe('what is seen over the ground', () => {
  it('a bank between hides you from what stands at its other foot', () => {
    const reach = reachOf(level)
    const hunter = empty.act.breach.actors.find((a) => a.kind === 'velociraptor') as Actor
    for (let z = 200; z < 440; z += 3) for (let x = 24; x < 690; x += 3) {
      const [a, b, top] = [{ x: x - 9, z }, { x: x + 9, z }, sampleAt(g, x, z)]
      if (top.out < 1 || top.top < 2.6 || Math.abs(groundAt(level, a)) > 0.3 || Math.abs(groundAt(level, b)) > 0.3 || reach.at(a) === null || reach.at(b) === null) continue
      expect(animalSeesYou(level, { ...hunter, at: b, feet: groundAt(level, b) }, stood(empty, a))).toBe(false)
      return
    }
    throw new Error('no bank to stand behind')
  })
})

it('the same park gives the same land', () => {
  const again = landed('compact').level.land
  expect(JSON.stringify(again)).toBe(JSON.stringify(land))
})

it('the river is waded: nothing of the flat night’s water stops a walk', () => {
  expect(level.geometry.colliders.some((c) => c.id.startsWith('water:'))).toBe(false)
  expect(flatKept(level, land, { id: 'water:3:4', shape: { kind: 'circle', center: { x: 0, z: 0 }, radius: 1 }, blocksMove: true, blocksSight: false })).toBe(false)
})

// Built park 21: a guards' hut stood before pen 12's keepers' gate, so no road fitted, and its court had no room for steps: nobody could get in.
it('a keepers’ gate with a hut before it still has a way to the yard', () => {
  const { level } = withOneNight(builtWayPark(21)!.today, { heart: null })
  expect(unreached(level, reachOf(level))).toEqual([])
})
// The landing of island 7 on day 22, 2026-12-23: pen 10's court had room for no steps, and whoever came out by its gate stood in a pit.
it('whoever comes out by a keepers’ gate walks on from there, without going back through it', () => {
  // A drop on his way is no wall: the steps of pen 8's court at island 7's stables come up on the bank of a keepers' road, and he goes on down into that.
  const left = (level: BreachLevel): string[] => {
    const reach = reachOf(level)
    return level.rooms!.flatMap((r) => r.hatches).filter((h) => h.fence === 'whole' && (reach.at(h.gate.outside) === null || reach.held.some((p) => distance(p, h.gate.outside) < 1))).map((h) => `pen ${h.pen}`)
  }
  // At its stables the command center's dome stands before pen 9's gate.
  const isle = playIsle(7, landingZoo(7), 'sensible', 22).isle
  for (const id of ['landing', 'stables'] as const) expect(left(withOneNight(atTheDoor(cutArea(isle, id)!.act)).level), id).toEqual([])
  for (const { name, act } of nights) expect(left(act.level), name).toEqual([])
  // The walk's bridge stood over the steps of a court, on the landing of island 3 and at the stables of island 14. As the islands go since 2026-12-25 it is pen 6 on island 19's high land whose court has no room for steps.
  for (const [seed, id] of [[3, 'landing'], [14, 'stables'], [19, 'high']] as const) expect(left(withOneNight(atTheDoor(cutArea(playIsle(seed, landingZoo(seed), 'sensible', 22).isle, id)!.act)).level), `${seed} ${id}`).toEqual([])
}, 480_000)
// Island 1022's high land on day 20, 2026-12-27: the yard ended in the middle of pen 5's keepers' gate, which stood open on a wall of earth, and a scripted player who came up in that pen stayed in it.
it('a keepers’ gate opens on dug ground on all its width', () => {
  const played = playIsle(1022, landingZoo(1022), 'sensible', 20, { desk: 'good' }).isle, isle = areaOf(played, 'high') === undefined ? { ...played, areas: [...played.areas, newArea(1022, 'high', 0)] } : played, j = startJourney(isle), first = j.areas[0]!
  const { level } = layLeg(isle, { ...j, areas: [first, 'high'], seen: [first, 'high'], done: [first], leg: { kind: 'area', area: 'high' } })
  for (const h of level.rooms!.flatMap((r) => r.hatches).filter((x) => x.fence === 'whole')) {
    const out = scale(sub(h.gate.outside, h.gate.inside), 1 / distance(h.gate.outside, h.gate.inside)), floor = groundAt(level, h.gate.inside)
    for (const by of [-0.5, 0, 0.5]) for (const on of [0.4, 0.8, 1.2]) expect(groundAt(level, add(h.gate.at, add(scale(out, on), scale({ x: -out.z, z: out.x }, by)))) - floor, `pen ${h.pen}, ${by} m to a side`).toBeLessThan(0.45)
  }
}, 480_000)
// The same landing: the guests' way in was level from its building to the south edge as in the zoo, which there is the whole of the area.
it('an area’s way in is level to its own edge and no farther', () => {
  const isle = playIsle(7, landingZoo(7), 'sensible', 6).isle
  for (const id of ['landing', 'stables'] as const) {
    const { level, park } = withOneNight(atTheDoor(cutArea(isle, id)!.act))
    const way = cellCentreWorld(park.visitorCenter!, level.cellWorldMetres)
    const [pad] = level.land!.pads.filter(({ box: b }) => way.x > b.min.x && way.x < b.max.x && way.z > b.min.z && way.z < b.max.z && b.max.x - b.min.x > 40)
    expect(pad!.box.max.x - pad!.box.min.x, id).toBeLessThan(60)
    expect(pad!.box.max.z - pad!.box.min.z, id).toBeLessThan(60)
  }
}, 60_000)
// Built park 4: a slab put in reach of a footbridge stood in the keepers' road under it and shut the road between two pens' gates.
it('nothing put by a footbridge shuts the road under it', () => {
  const { level } = withOneNight(builtWayPark(4)!.today, { heart: null })
  expect(unreached(level, reachOf(level))).toEqual([])
})
// A big gate near its pen's hatch had no earth behind it and opened over a sheer drop, a drain or a feed chute in its place.
it('a pen’s big gate opens on earth that goes down into it, and on nothing else', () => {
  for (const { act } of nights) {
    const { land } = act.level as Landed
    const g = groundOf(land)
    for (const p of siteOf(act.level, act.park).pens) {
      const [before, behind] = [add(p.gate.at, scale(p.gate.out, 2.5)), add(p.gate.at, scale(p.gate.out, -1.2))]
      if (sampleAt(g, before.x, before.z).out < 0) continue
      expect(groundAt(act.level, behind), `pen ${p.id}`).toBeGreaterThan(-0.8)
      for (const c of land.crossings.filter((x) => x.kind === 'pipe')) expect(Math.min(distance(c.a, p.gate.at), distance(c.b, p.gate.at)), c.id).toBeGreaterThan(3)
    }
    for (const r of land.runs.filter((x) => x.kind === 'chute')) for (const p of siteOf(act.level, act.park).pens) expect(distance(scale(add(r.a, r.b), 0.5), p.gate.at), r.id).toBeGreaterThan(3)
  }
})
// two-2, 1479: one stood under a bridge's end, where its bank comes up to the planks, and was on top of it; and 1329: one stepped off the end of its rail into the lane.
it('who stands under a footbridge is under it, and nobody steps off its side over a drop', () => {
  let asked = 0
  for (const { act } of nights) {
    const g = groundOf(act.level.land!)
    for (const c of act.level.land!.crossings.filter((x) => x.kind === 'deck')) {
      const l = distance(c.a, c.b)
      const on = (t: number, side: number): Vec2 => ({ x: c.a.x + (c.b.x - c.a.x) * t - ((c.b.z - c.a.z) / l) * side, z: c.a.z + (c.b.z - c.a.z) * t + ((c.b.x - c.a.x) / l) * side })
      for (let t = 0.02; t < 1; t += 0.04) {
        const y = surfaceAt(g, on(t, 0).x, on(t, 0).z)
        if (y > c.upper - 0.6) continue
        asked++
        expect(footingAt(g, on(t, 0), y), c.id).toBeCloseTo(y, 5)
        for (const s of [-1, 1] as const) {
          const beside = on(t, s * (c.half + 0.45))
          if (c.upper - surfaceAt(g, beside.x, beside.z) < 1.4) continue
          const meets = act.level.land!.crossings.some((o) => o !== c && o.kind === 'deck' && onCrossing({ ...o, half: o.half + 0.2 }, on(t, s * c.half).x, on(t, s * c.half).z) !== null)
          if (!meets) expect(sidesOf(g, c).some((r) => r.s === s && r.from <= t + 0.03 && r.to >= t - 0.03), `${c.id} at ${t.toFixed(2)}, ${s}`).toBe(true)
        }
      }
    }
  }
  expect(asked).toBeGreaterThan(100)
})
it('two things that stop you stand apart by as much as you are wide, or against one another', () => {
  for (const { act, name } of nights) {
    const hard = act.level.land!.stands.filter((s) => !isThick(s) && s.half === undefined && !/:road:/.test(s.id))
    const tight = hard.flatMap((a, i) => hard.slice(i + 1).filter((b) => { const d = distance(a.at, b.at) - a.radius - b.radius; return d > 0.15 && d < 0.75 }).map((b) => `${a.id} ${b.id}`))
    expect(tight, name).toEqual([])
  }
})
// Every stand was tried where a road's wall left it no room, so one ran fifty metres with nothing in it.
it('a long keepers’ road has things in it to get behind', () => {
  for (const { act } of nights) for (const w of act.level.land!.ways.filter((x) => x.id.startsWith('road:') && x.half > 2)) {
    const metres = w.at.reduce((s, q, i) => s + (i === 0 ? 0 : distance({ x: q[0], z: q[1] }, { x: w.at[i - 1]![0], z: w.at[i - 1]![1] })), 0)
    // Its two ends stay open.
    if (metres > 24) expect(act.level.land!.stands.filter((x) => x.id.includes(`:${w.id}:`)).length, w.id).toBeGreaterThan((metres - 12) / 15)
  }
})
it('ground the houses take is left level and empty', () => {
  const found = referencePark('compact')
  const with_ = withOneNight(atTheDoor(nightOf(found.park, found.seed as Seed).act)).level as Landed
  const inside = (p: Vec2): boolean => with_.houses!.area.some((b) => p.x > b.min.x + 1 && p.x < b.max.x - 1 && p.z > b.min.z + 1 && p.z < b.max.z - 1)
  expect(with_.land.stands.filter((s) => inside(s.at)).map((s) => s.id)).toEqual([])
  const ground = groundOf(with_.land)
  for (const b of with_.houses!.area) for (let x = b.min.x + 2; x < b.max.x; x += 7) for (let z = b.min.z + 2; z < b.max.z; z += 7) expect(Math.abs(sampleAt(ground, x, z).top), `${x},${z}`).toBeLessThan(0.05)
})

describe.each(nights)('$name', ({ act: night }) => {
  const at = night.level as Landed
  const reach = reachOf(at)
  it('everywhere the night sends a player can be got to', () => {
    expect(unreached(at, reach)).toEqual([])
  })
  it('nothing holds a player: from everywhere reached there is a way back', () => {
    // A quarter of a square metre a node: a lone one is a corner the net rounds.
    expect(reach.held.length, reach.held.slice(0, 5).map((p) => `${p.x},${p.z}`).join(' ')).toBeLessThan(4)
  })
  // new-1 stood pushing into the corner of a yard's wall and the end of its stair's rail for three pictures (compact, 2026-12-23).
  it('who comes along a wall to a stair goes on to it, and is not held beside it', () => {
    for (const w of at.land.ways.filter((q) => goesUp(q) && q.half > 0.9)) {
      const [foot, head] = [w.at[1]!, w.at[2]!], long = Math.hypot(head[0] - foot[0], head[1] - foot[1]), [ux, uz] = [(head[0] - foot[0]) / long, (head[1] - foot[1]) / long]
      const of = (p: Vec2): readonly [number, number] => [(p.x - foot[0]) * ux + (p.z - foot[1]) * uz, (p.z - foot[1]) * ux - (p.x - foot[0]) * uz]
      for (const s of [-1, 1]) {
        const at0 = { x: foot[0] - ux * 0.6 - uz * s * (w.half + 0.5), z: foot[1] - uz * 0.6 + ux * s * (w.half + 0.5) }
        const from = reach.at(at0)
        if (from === null || distance(from, at0) > 0.5 || Math.abs(from.y - foot[2]) > 0.5) continue
        // Up the stair's way, and a little toward its middle.
        const to = { x: ux * 0.82 + uz * s * 0.57, z: uz * 0.82 - ux * s * 0.57 }
        let you: PlayerState = { ...night.breach.player, at: at0, feet: from.y, yaw: Math.atan2(-to.x, -to.z), inside: null, underground: null }
        for (let i = 0; i < 2 * TICK_HZ; i++) you = movePlayer(at, you, { ...IDLE_INPUT, moveZ: 1, crouch: true }, 1 / TICK_HZ).player
        expect(of(you.at)[0], `${w.id}, side ${s}: ${JSON.stringify(you.at)}`).toBeGreaterThan(0)
        // On up it, pressed to its side, his eyes stay on this side of its rail (new-2 looked through it, sprawling).
        for (let i = 0; i < 4 * TICK_HZ && of(you.at)[0] < long - 0.4; i++) {
          you = movePlayer(at, { ...you, yaw: Math.atan2(-(ux * 0.8 - uz * s * 0.6), -(uz * 0.8 + ux * s * 0.6)) }, { ...IDLE_INPUT, moveZ: 1, crouch: true }, 1 / TICK_HZ).player
          if (of(you.at)[0] > 0.4) expect(Math.abs(of(you.at)[1]), `${w.id}, side ${s}, ${of(you.at)[0].toFixed(1)} m up`).toBeLessThan(w.half - LAND.up.inner - 0.25)
        }
      }
    }
  })
  // The box of rounds stood between the two, and new-2 was wedged there for half a minute in sight of the town's gate (sprawling, 2026-12-24).
  it('one goes between a hut and its jeep, either way', () => {
    for (const st of at.stations) for (const dir of [1, -1]) {
      const c = cellCentreWorld(st.cell, at.cellWorldMetres), from = { x: c.x - 4.2, z: c.z - dir * 3.5 }
      let you: PlayerState = { ...night.breach.player, at: from, feet: groundAt(at, from), yaw: dir > 0 ? Math.PI : 0, inside: null, underground: null }
      for (let i = 0; i < 6 * TICK_HZ; i++) you = movePlayer(at, you, { ...IDLE_INPUT, moveZ: 1 }, 1 / TICK_HZ).player
      expect((you.at.z - c.z) * dir, `hut ${st.cell}`).toBeGreaterThan(2.5)
    }
  })
  it('no two zones are made alike', () => {
    const makes = at.land.zones.map((z) => z.character)
    expect(new Set(makes).size).toBe(makes.length)
  })
  it('every zone is crossed three ways that differ in kind, each walked to its end', () => {
    for (const [i, zone] of at.land.zones.entries()) {
      expect(zone.ways.map((w) => w.kind), `zone ${i}`).toEqual(['quick', 'hidden', 'risk'])
      for (const w of zone.ways) {
        let p = placed(emptied(night), w.at[0]!)
        for (const q of w.at) p = walkTo(p, q, { straight: true, within: 0.9, seconds: 40, crouch: w.kind === 'hidden' && crossingAt(groundOf(at.land), p.act.breach.player.at, feet(p)) !== null })
        // One that ends at a hatch may come to it from behind its block, which stands between: its wheel is in reach from there.
        expect(distance(p.act.breach.player.at, w.at.at(-1)!), `zone ${i}, ${w.kind}`).toBeLessThan(2.3)
      }
    }
  }, 120_000)
})
