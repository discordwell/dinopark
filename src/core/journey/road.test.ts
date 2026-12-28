/** The road between two areas (R340, R343): that it can be walked to every end, that there is something to hide by all along, and what its jeep does. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { ActorId } from '../../contract/ids.ts'
import type { Goal, JeepNight, RoadSpec } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { eyesOn } from '../breach/animals/prowl.ts'
import { wrapAngle } from '../breach/player.ts'
import { TICK_HZ } from '../data/scale.ts'
import { JEEP, ROAD_LIES } from '../data/journey.ts'
import { distance } from '../geom/vec2.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { groundAt, inTheWay, topAt, worldOf } from '../ground/world.ts'
import { cellCentreWorld, tickOf } from '../ids.ts'
import { onwardTo } from '../ground/ways.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { breachScenery, breachView } from '../view/firstPersonView.ts'
import { placeSign } from '../view/placeName.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import { gateFrame } from '../breach/gateWay.ts'
import { onJeep } from './jeep.ts'
import { roadNight } from './road.ts'
import { metresOf, offLine, pointAlong } from './roadLine.ts'

const TO: readonly (readonly Goal[])[] = [[AT.stables, AT.aviary, AT.hatchery], [AT.safari, AT.hatchery], ['town']]
const specOf = (seed: number): RoadSpec => ({ seed, zones: ZONES, from: seed % 2 === 0 ? 'landing' : AT.aviary, to: TO[seed % TO.length]!.filter((g) => g !== (seed % 2 === 0 ? 'landing' : AT.aviary)), late: seed % 4, bad: [1, 2, 3], hunters: ['velociraptor'], wild: 'triceratops', strays: [] })
const from = oneNight('compact')

describe('a road of the night', () => {
  // far-7, 2026-12-26 (1784 to 1789): "letters doubled, orange over white: one sign over another", over the gate of an area as he came to it by the road.
  it.each([1, 2, 3, 4, 5, 6])('%i: a gate says its name once, in the letters over it or on its lintel', (seed) => {
    const act = roadNight(specOf(seed), from), scene = breachScenery(act.level, act.park)
    const lintels = scene.entities.filter((e) => e.key.startsWith('road:gate:')).map((e) => ({ at: e.at, sign: placeSign(e.variant ?? 0)! }))
    expect(lintels.length).toBeGreaterThan(0)
    for (const { at, sign } of lintels) {
      const over = (scene.gateNames ?? []).some((n) => distance(n.at, at) < 6)
      expect(sign.beside, `${sign.name}: its lintel bare where letters stand over it`).toBe(over)
    }
    // 591: read from within, every one of them leads to the road.
    for (const n of (scene.gateNames ?? []).filter((x) => lintels.some((l) => distance(l.at, x.at) < 6))) expect(n.behind).toBe('The road')
  })

  it.each([1, 2, 3, 4, 5, 6])('%i: is walked from its gate to every end, and has something to hide by all along', (seed) => {
    const act = roadNight(specOf(seed), from), { level } = act, road = level.road!
    const spot = (p: { x: number; z: number }) => ({ ...p, y: groundAt(level, p) })
    road.lines.forEach((line, i) => {
      const end = road.ends[i + 1]!
      expect(metresOf(line), 'its length').toBeGreaterThan(330)
      expect(metresOf(line)).toBeLessThan(760)
      const steps = pointAlong(line, road.blocks[i]!.crosses).at
      expect(topAt(level, steps) - groundAt(level, steps), 'what steps out before a jeep is on the ground, and on no bridge').toBeLessThan(0.1)
      // Its signposts stand clear of every arm, and the day's meadow keeps off it: a drift has no body.
      for (const p of road.posts) expect(offLine(line, p.at).d, 'metres from a signpost to an arm').toBeGreaterThan(4.4)
      const way = onwardTo(level, spot(pointAlong(line, 4).at), spot(pointAlong(line, metresOf(line) - 4).at))
      expect(way, `a way to ${end.to}`).not.toBeNull()
      // Something that stands between him and what looks for him, or that he creeps into, within a run of any place on it.
      let bare = 0, most = 0
      for (let s = 8; s < metresOf(line) - 8; s += 4) {
        const at = pointAlong(line, s).at
        const near = level.geometry.colliders.some((c) => (c.blocksSight || c.soft !== undefined) && !c.id.startsWith('site:') && distance(middle(c.shape), at) < 15)
        bare = near ? 0 : bare + 4
        most = Math.max(most, bare)
      }
      expect(most, `metres of road to ${end.to} with nothing to hide by`).toBeLessThanOrEqual(24)
    })
    // Out by any of its gates the road goes on, on ground that is there, and nothing stands across it: he is left to look about out there (far-3, 889 to 912), and ten metres
    // on stood the island's fence, square over the road, with nothing behind it.
    const seen = [...breachScenery(level, act.park).entities, ...level.land!.stands.map((s) => ({ key: s.id, at: s.at }))]
    for (const e of road.ends) {
      const way = { town: { cell: level.door, at: e.at, gate: { at: e.at, yaw: e.yaw } } }
      expect(seen.filter((x) => !/^road:gate|^way:gate/.test(x.key)).filter((x) => { const f = gateFrame(way, x.at); return f.out < -0.5 && f.out > -30 && Math.abs(f.across) < 3.4 }).map((x) => x.key), `past the gate to ${e.to}`).toEqual([])
      const edge = fromGateFrame(way, 0, -30), { min, max } = level.land!.bounds
      expect(edge.x > min.x && edge.x < max.x && edge.z > min.z && edge.z < max.z, 'the ground is laid out there').toBe(true)
    }
    expect(roadNight(specOf(seed), from).level, 'the same road from the same spec').toEqual(level)
  }, 60_000)
})

const middle = (s: BreachAct['level']['geometry']['colliders'][number]['shape']): { x: number; z: number } =>
  s.kind === 'circle' ? s.center : s.kind === 'wall' ? { x: (s.a.x + s.b.x) / 2, z: (s.a.z + s.b.z) / 2 } : { x: (s.min.x + s.max.x) / 2, z: (s.min.z + s.max.z) / 2 }

// By hand, 2026-12-24: running for it he saw neither pier nor name in the last five metres, and turned round on its very line; so it is felt underfoot and heard overhead.
it('out by a road\'s gate his boots ring on its steel once, no rain falls on him under it, and he is out two steps on', () => {
  let act = roadNight({ ...specOf(1), late: 0 }, from)
  const end = act.level.road!.ends.find((e) => e.to !== null && e.to !== 'town')!, way = { town: { cell: act.level.door, at: end.at, gate: { at: end.at, yaw: end.yaw } } }
  act = { ...act, journey: { areas: ['landing', end.to as Exclude<Goal, 'town'>], before: 0, owns: ['landing', end.to as Exclude<Goal, 'town'>], zones: ZONES, seen: ['landing'], done: ['landing'], past: [], leg: { kind: 'road', road: act.level.road!.spec } } as unknown as NonNullable<BreachAct['journey']>, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...act.breach.player, at: fromGateFrame(way, 1, 4), yaw: end.yaw + Math.PI, underground: null, inside: null } } }
  let rings = 0, dry = 0, out = Infinity
  for (let i = 0; i < 6 * TICK_HZ && act.journey!.through === undefined; i++) {
    const n = advanceBreach(act, { ...IDLE_INPUT, moveZ: 1 })
    if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over')
    rings += n.events.filter((e) => e.kind === 'gateUnder').length
    act = n.state
    if (breachView(act, []).rain === false) dry++
    out = gateFrame(way, act.breach.player.at).out
  }
  expect([rings, dry > 4, act.journey!.through?.to]).toEqual([1, true, end.to])
  expect(out).toBeGreaterThan(-2)
  // What hunts him has come round the gate's pier: it is on the other side of it none the less.
  const past = act.breach.actors.map((a, i) => (i === 0 ? { ...a, mode: 'prowl' as const, at: fromGateFrame(way, 9, -1.5) } : a))
  act = { ...act, breach: { ...act.breach, actors: past } }
  for (let i = 0; i < 2 * TICK_HZ; i++) {
    const n = advanceBreach(act, { ...IDLE_INPUT, yawDelta: 0.05 })
    if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over')
    act = n.state
    expect(gateFrame(way, act.breach.actors[0]!.at).out).toBeGreaterThan(1)
  }
})

describe('its key and its wheel', () => {
  const sat = (): { readonly step: (input: Partial<FirstPersonInput>, ticks?: number) => void; readonly said: string[]; readonly jeep: () => JeepNight; readonly act: () => BreachAct } => {
    let act = roadNight({ ...specOf(2), late: 0 }, from)
    const spec = act.level.road!.jeeps[0]!, said: string[] = []
    act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: onJeep(spec, { ahead: 0, right: -1.9 }), yaw: spec.yaw - Math.PI / 2, underground: null, inside: null } } }
    const step = (input: Partial<FirstPersonInput>, ticks = 1): void => { for (let i = 0; i < ticks; i++) {
      const n = advanceBreach(act, { ...IDLE_INPUT, ...input })
      if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over')
      for (const e of n.events) if (e.kind === 'jeep') said.push(e.what)
      act = n.state
    } }
    step({ use: true })
    step({}, 1.5 * TICK_HZ)
    said.length = 0
    return { step, said, jeep: () => act.breach.jeeps![0]!, act: () => act }
  }
  // "Whether his keys started the jeep or it would have started anyway he does not know" (playtest far-3).
  it.each([['use', { use: true }], ['ahead', { moveZ: 1 }]] as const)('a tap of %s is a turn of the key with its own cough, and the next catches', (_name, key) => {
    const { step, said, jeep } = sat()
    step(key, 3)
    step({}, 3 * TICK_HZ)
    expect(said, 'one turn, one cough, and nothing by itself').toEqual(['turns', 'coughs'])
    expect(jeep().runs).toBe(false)
    step(key, 3)
    step({}, 2 * TICK_HZ)
    expect(said).toEqual(['turns', 'coughs', 'turns', 'catches'])
    expect(jeep().runs).toBe(true)
  })
  it('tapped at without end it runs, and he sits in it', () => {
    const { step, jeep, act } = sat()
    for (let i = 0; i < 4 * TICK_HZ; i++) step({ use: i % 6 < 3 })
    expect([jeep().runs, act().breach.player.jeep?.leaves]).toEqual([true, undefined])
  })
  it('the wheel goes where he leans, standing and rolling, and his hands with it; leant on all the way he gets down', () => {
    const { step, jeep, act } = sat(), wheel = (): number => breachView(act(), []).entities.find((e) => e.key === 'jeep:wheel:0')!.clipTime
    const rest = wheel()
    step({ moveX: 1 }, 15)
    expect(wheel() - rest, 'to the right').toBeGreaterThan(0.25)
    step({}, 30)
    expect(wheel()).toBeCloseTo(rest)
    expect(act().breach.player.jeep?.leaves, 'a lean does not put him out of it').toBeUndefined()
    step({ use: true }, 5 * TICK_HZ)
    step({ moveZ: 1 }, 1)
    const stood = jeep().road!.off
    step({ moveZ: 1 }, 3 * TICK_HZ)
    // R371, 156 (far-5: "whether A and D steer he still could not tell"): the night's first draws to one side, its wheel a little round with it, until he has held it against that; then it goes straight.
    const drawn = jeep().lean!, hand = Math.sign(drawn), off = jeep().road!.off
    expect(Math.abs(drawn)).toBeCloseTo(JEEP.draws.lean)
    expect((off - stood) * hand, 'away from the edge it stood at, over the road').toBeGreaterThan(1)
    step({ moveZ: 1, moveX: -hand }, 10)
    expect(jeep().lean).toBe(-hand)
    expect((jeep().road!.off - off) * hand, 'it answers').toBeLessThan(-0.5)
    step({ moveZ: 1 }, TICK_HZ)
    expect(jeep().lean).toBe(0)
    const again = sat()
    again.step({ moveX: -1 }, 1.5 * TICK_HZ)
    expect(again.act().breach.player.jeep?.leaves).toBeDefined()
  })
})

// far-7, 2026-12-26, 1747: "hide IN the jeep, ducked under the wheel as before ... a dead jeep will not let me in though its door stands wide open. Bitter: the one clever idea I had, refused".
describe('a jeep that has stopped for good', () => {
  const beside = (keys: Partial<FirstPersonInput> = {}): { act: BreachAct; press: () => void; step: (input: Partial<FirstPersonInput>, ticks: number) => void; now: () => BreachAct } => {
    let act = roadNight({ ...specOf(0), seed: 3, late: 0 }, from)
    const n = act.breach.jeeps![0]!, door = onJeep(n, JEEP.door)
    act = { ...act, breach: { ...act.breach, jeeps: act.breach.jeeps!.map((j, i) => (i === 0 ? { ...j, dead: act.breach.tick } : j)), actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...act.breach.player, at: door, feet: topAt(act.level, door), yaw: n.yaw - Math.PI / 2, underground: null, inside: null } } }
    const step = (input: Partial<FirstPersonInput>, ticks: number): void => { for (let i = 0; i < ticks; i++) { const r = advanceBreach(act, { ...IDLE_INPUT, ...keys, ...input }); if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over'); act = r.state } }
    return { act, step, press: () => { step({ use: true }, 1); step({}, 2 * TICK_HZ) }, now: () => act }
  }
  it('lets him in to hide, also with a key of his feet still down, and out again as he asks', () => {
    for (const keys of [{}, { moveZ: 1 }]) {
      const j = beside(keys)
      j.press()
      expect(j.now().breach.player.jeep?.id, JSON.stringify(keys)).toBe(0)
      j.step({ use: true, moveZ: 0 }, 1)
      j.step({ moveZ: 0 }, 2 * TICK_HZ)
      expect(j.now().breach.player.jeep).toBeUndefined()
    }
  })
  it('has its steel between him and their eyes when he ducks, but for one pair in two, one of which puts its head in', () => {
    const j = beside()
    j.press()
    j.step({ crouch: true }, TICK_HZ)
    const { level, breach: b } = j.now(), you = { ...b.player, stance: 'crouch' as const }, up = { ...you, stance: 'walk' as const }, hunter = b.actors.find((a) => a.pack !== null)!
    const at = (metres: number, pack: number) => { const p = { x: you.at.x + metres, z: you.at.z }; return { ...hunter, pack: pack as typeof hunter.pack, at: p, feet: topAt(level, p), facing: Math.PI / 2, mode: 'feeding' as const } }
    expect(eyesOn(level, at(8, 0), up, 60), 'upright in it he is seen').not.toBeNull()
    for (const metres of [3.5, 8, 20]) for (const id of [0, 1]) expect(eyesOn(level, at(metres, id), you, 60), `${metres} m`).toBeNull()
    expect([0, 1].map((id) => eyesOn(level, at(2.4, id), you, 60) !== null).sort()).toEqual([false, true])
  })
})

/** Sat at the wheel of a first road's jeep, with what he holds and has. */
function atTheWheel(seed: number, has: Partial<BreachAct['breach']> = {}) {
  let act = roadNight({ ...specOf(0), seed, late: 0 }, from)
  const n = act.breach.jeeps![0]!, events: GameEvent[] = []
  act = { ...act, breach: { ...act.breach, ...has, player: { ...act.breach.player, at: onJeep(n, JEEP.door), jeep: { id: 0, since: act.breach.tick, door: onJeep(n, JEEP.door) } } } }
  const step = (input: Partial<FirstPersonInput>, ticks = 1): void => {
    for (let i = 0; i < ticks; i++) {
      const r = advanceBreach(act, { ...IDLE_INPUT, ...input })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
      events.push(...r.events)
      act = r.state
    }
  }
  step({}, 2.5 * TICK_HZ)
  return { step, now: () => act.breach, act: () => act, heard: (what: string) => events.filter((e) => e.kind === what || (e.kind === 'jeep' && e.what === what)).length }
}

describe('at its wheel (R375)', () => {
  // far-6, 1485: "I looked for a horn, clicked, and fired my rifle through the windscreen into its side"; 1505: two clicks at speed did nothing, "nothing tells which".
  it('a click is the horn, standing and driven; the gun is up only where he raises it, and the jeep stands', () => {
    const { step, now, heard } = atTheWheel(5)
    const had = now().rounds
    step({ fire: true })
    expect([heard('horn'), heard('shot'), now().rounds]).toEqual([1, 0, had])
    step({ aim: true }, TICK_HZ)
    step({ aim: true, fire: true })
    step({ aim: true }, TICK_HZ)
    expect([heard('horn'), heard('shot'), now().rounds]).toEqual([1, 1, had - 1])
    step({ moveZ: 1 }, 7 * TICK_HZ)
    expect(now().jeeps![0]!.road!.pace).toBeGreaterThan(JEEP.creeps)
    step({ moveZ: 1, aim: true }, TICK_HZ)
    expect(now().hands!.raised, 'both hands are on the wheel').toBe(0)
    step({ moveZ: 1, aim: true, fire: true })
    expect([heard('horn'), heard('shot')]).toEqual([2, 1])
  })
  it('the horn moves what stands across the road', () => {
    const comes = (seed: number) => {
      const wheel = atTheWheel(seed), { step, now } = wheel
      for (let i = 0; i < 90 * TICK_HZ && now().jeeps![0]!.met === undefined; i++) step({ moveZ: 1, moveX: now().jeeps![0]!.sill?.hand ?? 0 })
      return wheel
    }
    // The first road on which its large one is out of his sight as he comes, and so can step out of the dark.
    const seed = Array.from({ length: 12 }, (_, i) => i + 1).find((s) => comes(s).now().jeeps![0]!.met?.actor != null)!
    const stood = (horn: boolean): number => {
      const { step, now } = comes(seed)
      step({ moveZ: 1 }, 3 * TICK_HZ)
      if (horn) step({ moveZ: 1, fire: true })
      let t = 0
      for (; now().jeeps![0]!.met!.gone !== true; t++) step({ moveZ: 1 })
      return t / TICK_HZ
    }
    expect(stood(true)).toBeLessThan(stood(false) - 1.5)
  }, 60_000)
  // far-6, 199: "the bite at 21:10 is still open at 28:12: the voice told him to look for a station with a light on; there was none on the road".
  it('whoever is bitten on the first road finds a dressing on it, driven or on foot, whichever arm he takes', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const { now, act } = atTheWheel(seed), { level } = act(), road = level.road!
      expect(now().hands!.roll, `${seed}: from the seat beside his`).toBe(true)
      expect(level.lie!.some((d) => d.aid === true && offLine(road.lines[0]!, d.at).along < offLine(road.lines[0]!, road.fork!).along), `${seed}: by the road before its arms part`).toBe(true)
      road.lines.forEach((line, arm) => expect(level.stations.some((s) => s.aid === true && offLine(line, cellCentreWorld(s.cell, level.cellWorldMetres)).d < 32), `${seed}: a station with its box by arm ${arm}`).toBe(true))
    }
  }, 60_000)
  it('hurt, he winds on what lay on the seat before he turns the key', () => {
    const { step, now, heard } = atTheWheel(5, { hurt: { at: tickOf(-300), by: 0 as ActorId } })
    step({}, TICK_HZ)
    step({ use: true }, 9 * TICK_HZ)
    expect([now().hurt, heard('turns')], 'and E held on is not the key').toEqual([undefined, 0])
    step({})
    step({ use: true }, 5 * TICK_HZ)
    expect(now().jeeps![0]!.runs).toBe(true)
  })
})

describe('the jeep that runs', () => {
  const drive = (seed: number, hides: boolean, hand: -1 | 0 | 1 = 0): { readonly touched: ReadonlySet<string>; readonly act: BreachAct; readonly hurts: number; readonly seconds: number; readonly off: number; /** Metres his seat was under what the road goes over, and the highest it went over the bare ground. */ readonly under: number; readonly over: number } => {
    let act = roadNight({ ...specOf(2), seed, late: 0 }, from)
    const spec = act.level.road!.jeeps[0]!
    act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: onJeep(spec, { ahead: 0, right: -1.9 }), yaw: spec.yaw - Math.PI / 2, underground: null, inside: null } } }
    let hurts = 0, off = 0, seconds = 0, under = 0, over = 0
    const touched = new Set<string>()
    const step = (input: Partial<FirstPersonInput>): void => {
      const n = advanceBreach(act, { ...IDLE_INPUT, ...input })
      if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over')
      hurts += n.events.filter((e) => e.kind === 'hurt').length
      act = n.state
    }
    step({ use: true })
    for (let i = 0; i < 1.5 * TICK_HZ; i++) step({})
    for (let i = 0; i < 4 * TICK_HZ && !act.breach.jeeps![0]!.runs; i++) step({ moveZ: 1 })
    expect(act.breach.jeeps![0]!.runs, 'he who sits at the wheel and only holds ahead starts it').toBe(true)
    // One key held, and nothing else: nobody has to be quick, and it never leaves its road.
    for (; seconds < 120 && act.breach.jeeps![0]!.dead === undefined; seconds += 1 / TICK_HZ) {
      // One that barks at his window is thrown off by the wheel turned into it (jeepWindow.ts).
      // Held over for longer it would come round (R396): he keeps it to its side as one does, by a push and a push.
      step({ moveZ: 1, moveX: act.breach.jeeps![0]!.sill?.hand ?? (Math.round(seconds * TICK_HZ) % 14 < 11 ? hand : 0) })
      const { at, feet } = act.breach.player
      under = Math.max(under, topAt(act.level, at) - feet!)
      over = Math.max(over, feet! - groundAt(act.level, at))
      // Drawn round him, and not put on the ground under the bridge again.
      const seen = breachView(act, []), drawn = seen.entities.find((e) => e.key === 'jeep:0')!
      expect(Math.abs(drawn.at.y - topAt(act.level, act.breach.jeeps![0]!.at)), 'metres the jeep is drawn off what it stands on').toBeLessThan(0.01)
      // Every frame of the ride has its wheel before his eyes, as low as it is where the jeep stands.
      const wheel = seen.entities.find((e) => e.key === 'jeep:wheel:0')!
      expect(Math.abs(seen.camera.at.y - wheel.at.y - 0.42), 'the wheel under his eyes').toBeLessThan(0.12)
      const box = act.breach.jeeps![0]!
      if (box.road!.along > 60) for (const ahead of [-1.3, 0, 1.3]) {
        const p = onJeep(box, { ahead, right: 0 }), y = topAt(act.level, p)
        for (const c of collidersIn(worldOf(act.level).set, { min: { x: p.x - 1.2, z: p.z - 1.2 }, max: { x: p.x + 1.2, z: p.z + 1.2 } }, (c) => inTheWay(c, y, 1.6))) if (signedDistance(c.shape, p).distance < 1.1) touched.add(c.id)
      }
      const n = act.breach.jeeps![0]!
      off = Math.max(off, offLine(act.level.road!.lines[n.road!.arm]!, n.at).d)
    }
    expect(act.breach.jeeps![0]!.dead, 'the road does not let it through to the end').toBeDefined()
    // One that had come to meet it stood three metres off in the dark, and he ran into its teeth as he got down (2026-12-25, three scripted nights).
    const stopped = act.breach.jeeps![0]!.at
    expect(Math.min(...act.breach.actors.filter((a) => a.pack !== null && a.mode !== 'dead').map((a) => distance(a.at, stopped))), 'metres to the nearest hunter where he gets down').toBeGreaterThan(12)
    expect(hurts, 'nothing lands on him who turns the wheel').toBe(0)
    step({ use: true })
    for (let i = 0; i < 45 * TICK_HZ; i++) {
      const j = act.breach.jeeps![0]!, p = act.breach.player, away = distance(p.at, j.at) < 22
      if (hides) step({ moveZ: away ? 1 : 0, crouch: !away, yawDelta: i < 40 ? wrapAngle(j.yaw + 1.75 - p.yaw) : 0 })
      else step({})
    }
    return { act, hurts, seconds, off, under, over, touched }
  }
  it.each([-1, 1] as const)('turned to one side (%i) the whole way it goes by everything and through nothing', (hand) => {
    const { act: end, touched } = drive(5, true, hand)
    expect([...touched], 'what stood in its body on the way').toEqual([])
    expect(end.breach.jeeps![0]!.dead).toBeDefined()
  }, 60_000)
  it('goes at one key to where the road stops it, and is torn open where it stands; who is off the road by then is let be', () => {
    // Whoever has thrown off all there was on a road (17) has nobody come to it.
    const struck = [17, 5].map((seed) => {
      const { act, hurts, seconds, off, under } = drive(seed, true)
      expect(seconds).toBeGreaterThan(25)
      expect(seconds).toBeLessThan(75)
      expect(off).toBeLessThan(ROAD_LIES.half)
      expect(under, 'on the bridge and not under it').toBeLessThan(0.1)
      expect(hurts).toBe(0)
      return act.breach.jeeps![0]!.struck
    })
    expect(Math.max(...struck)).toBeGreaterThan(5)
  }, 60_000)
  // far-4, 88: "raptors run beside both windows for ten seconds and do nothing: danger never real; steering does almost nothing".
  it('the first at his window shuts its jaws on the frame; it has its teeth in one who goes slowly on, once it has barked again, and never his life; speed leaves it behind, and the wheel throws it off', () => {
    const spec = (a: BreachAct) => a.level.road!.jeeps[0]!
    const rides = (seed: number, steers: boolean, slowly = false) => {
      let act = roadNight({ ...specOf(2), seed, late: 0 }, from), barked: number | null = null, hurts = 0, dark = 0, died = false, snaps = 0
      const n = act.breach.jeeps![0]!
      act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: spec(act).at, jeep: { id: 0, since: act.breach.tick, door: n.at } } } }
      const waits: number[] = [], sides: number[] = []
      for (let t = 0; t < (slowly ? 40 : 100) * TICK_HZ && act.breach.jeeps![0]!.dead === undefined; t++) {
        const w = act.breach.jeeps![0]!.sill, r = advanceBreach(act, { ...IDLE_INPUT, moveZ: slowly && (act.breach.jeeps![0]!.road?.pace ?? 0) > 4 ? 0 : 1, moveX: steers && w !== undefined ? w.hand : 0 })
        if (!r.ok || r.state.act !== 'breach') throw new Error('the night is over')
        if (w === undefined && r.state.breach.jeeps![0]!.sill !== undefined) { barked = t; sides.push(r.state.breach.jeeps![0]!.sill!.hand); expect(r.events.some((e) => e.kind === 'prowl' && e.what === 'bark')).toBe(true) }
        if (w !== undefined && w.snapped !== true && r.state.breach.jeeps![0]!.sill?.snapped === true) { snaps++; barked = t; expect(r.events.some((e) => e.kind === 'jeep' && e.what === 'struck')).toBe(true) }
        const hurt = r.events.some((e) => e.kind === 'hurt')
        if (hurt) { hurts++; waits.push((t - barked!) / TICK_HZ) }
        dark += r.events.filter((e) => e.kind === 'jeep' && e.what === 'dark').length
        died ||= r.state.breach.reloads > act.breach.reloads || r.state.breach.dead.length > act.breach.dead.length
        act = r.state
      }
      return { hurts, dark, died, waits, snaps, windows: sides.length }
    }
    const idle = [17, 5, 9].map((s) => rides(s, false)), steers = [17, 5, 9].map((s) => rides(s, true)), slow = [17, 5, 9].map((s) => rides(s, false, true))
    expect(idle.reduce((n, r) => n + r.windows, 0)).toBeGreaterThan(2)
    expect(idle.reduce((n, r) => n + r.snaps, 0), 'he is shown that it can').toBeGreaterThan(0)
    expect(slow.reduce((n, r) => n + r.hurts, 0)).toBeGreaterThan(0)
    for (const r of [...idle, ...slow]) { expect(r.died).toBe(false); for (const s of r.waits) expect(s, 'seconds from its bark to its bite').toBeGreaterThan(1.4) }
    expect(steers.map((r) => r.hurts)).toEqual([0, 0, 0])
  }, 120_000)
  it('is no place to stay: who stands by it is found', () => {
    expect(drive(17, false).hurts).toBeGreaterThan(0)
  }, 60_000)
})
