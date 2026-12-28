/**
 * The hearts of the island's areas on the one night (R279, R280; docs/design/round-13/heart-houses.md): each laid from the pieces its
 * player saw by day, gone through in ways that differ, with a hatch of its own and a room under its mast.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { advanceBreach } from '../acts/breach.ts'
import { cutArea } from '../areas/night.ts'
import { playIsle } from '../areas/play.ts'
import { HEART, kindOf, type Kind } from '../data/areas.ts'
import { HEART_PLANS } from '../data/heartPlans.ts'
import { nightOfPiece } from '../data/houses/hearts/index.ts'
import { KEEPER_GATE } from '../data/room.ts'
import { SPECIES } from '../data/species.ts'
import { distance, lerp, type Vec2 } from '../geom/vec2.ts'
import { HEIGHTS } from '../data/ground.ts'
import { isReached, netOf, nodeCentre, openNear, PERSON, reached } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { withKind } from '../testing/isleWith.ts'
import { goalsOf, reachOf, unreached } from '../testing/landReach.ts'
import { lostRounds } from '../testing/roundsFound.ts'
import { fromCheckpoint } from '../scripted/roomBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { inArea, placed, planOf } from '../../level/built.ts'
import { landingZoo } from '../areas/zoo.ts'
import { heartOf } from './houses.ts'
import { withWay } from './mapNight.ts'
import { withOneNight } from './oneNight.ts'
import { openingPoint } from './opening.ts'
import { yawTo } from './room.ts'
import { usableOf } from './usable.ts'
import { surveyOf } from '../paper/survey.ts'
import { houseMovers, houseNames } from '../view/builtView.ts'
import { breachView } from '../view/firstPersonView.ts'
import { houseLampsOf, inTheLight, onTheBeat } from './wayLamps.ts'

/** The hearts whose nights are written: every one that has pieces. */
const HEARTS = ['landing', 'stables', 'safari', 'aviary', 'hatchery'] as const
const door: Partial<Record<Kind, BreachAct>> = {}
const night: Partial<Record<Kind, BreachAct>> = {}
/** The two that stand about most of what their player placed, on another island too: other rocks, masts and lookouts, other pens; and another's landing. */
const other: Partial<Record<Kind, BreachAct>> = {}
/** Stables with somebody asleep in the stall, and some that two pairs walk through: a third of all have a single round (measured on 24 islands, 2026-12-24, and as many before). */
let nest: BreachAct | undefined, spare: BreachAct, walked: { readonly door: BreachAct; readonly night: BreachAct }
const throughOf = ({ level }: BreachAct) => level.prowl!.rounds.filter((r) => r.pen === undefined && r.ring.some((p) => inArea(level, p)))
function islandOf(seed: number, hearts: readonly Kind[], days: number): Partial<Record<Kind, BreachAct>> {
  const played = playIsle(seed, landingZoo(seed), 'sensible', days).isle
  return Object.fromEntries(hearts.map((h) => { const { isle, id } = h === 'landing' ? { isle: played, id: h } : withKind(played, h); return [h, atTheDoor(cutArea(isle, id)!.act)] }))
}
beforeAll(() => {
  // Island 10: on two or three in fifty one heart has a single round, by which animals its player bought (island 5's hatchery since the letters come in the morning).
  Object.assign(door, islandOf(10, HEARTS, 16))
  for (const h of HEARTS) night[h] = withOneNight(door[h]!)
  // The stables of an island with a large plant-eater to spare for the stall: on half of them its only one leads the night, or is its big one, and the stall stands empty, as it may.
  const sleeps = (act: BreachAct): boolean => act.level.rooms![0]!.hatches.find((x) => x.stall !== undefined)!.hold === 'asleep'
  const stables = [door.stables!], laid = [night.stables!], busy = (i: number): boolean => throughOf(laid[i]!).length >= 2
  for (const seed of [2, 3, 5, 8, 4]) if (!laid.some(sleeps) || !laid.some((_, i) => busy(i))) { stables.push(islandOf(seed, ['stables'], 16).stables!); laid.push(withOneNight(stables.at(-1)!)) }
  const i = laid.findIndex((_, k) => busy(k)), asleep = laid.find(sleeps)
  if (i < 0 || !asleep) throw new Error('none of these islands has a large animal to spare for the stables, or two pairs that walk through them: take others')
  spare = asleep
  // And a hatchery with one by its nest, which an island whose player keeps none to spare has not.
  for (const seed of [10, 2, 3, 5, 8, 4]) if (nest === undefined) { const it = seed === 10 ? night.hatchery! : withOneNight(islandOf(seed, ['hatchery'], 16).hatchery!); if (sleeps(it)) nest = it }
  walked = { door: stables[i]!, night: laid[i]! }
  // Island 11's player filled the ground by the middle of his strip: the helicopters had stood 130 metres from it (2026-12-24).
  for (const [h, d] of Object.entries({ ...islandOf(3, ['aviary', 'hatchery'], 24), ...islandOf(11, ['landing'], 16) })) other[h as Kind] = withOneNight(d!)
}, 240_000)

describe('a heart by night', () => {
  it('has a night written for every piece that stands in it by day', () => {
    for (const p of [...HEART.landing.pieces, ...Object.values(HEART_PLANS).flatMap((h) => [...h.pieces, ...h.more.map((m) => m.piece)])]) expect(nightOfPiece(p), p.key).toBeDefined()
  })

  it('stands on the cells its pieces stood on by day, and nowhere else', () => {
    for (const h of HEARTS) {
      const { level, park } = night[h]!
      const m = level.cellWorldMetres
      // The cliffs' net hangs over the ground and takes none of it.
      const cells = park.stands!.filter((s) => s.what !== 'net').flatMap((s) => s.cells)
      for (const c of cells) expect(inArea(level, { x: ((c % 30) + 0.5) * m, z: (Math.floor(c / 30) + 0.5) * m }), `${h} cell ${c}`).toBe(true)
      expect(level.houses!.area.reduce((t, b) => t + (b.max.x - b.min.x) * (b.max.z - b.min.z), 0)).toBeCloseTo(cells.length * m * m, 3)
    }
  })

  it('leaves nobody stuck in it, and everything in it one goes to can be reached', () => {
    for (const [h, { level }] of [...Object.entries(night), ...Object.entries(other)] as [Kind, BreachAct][]) {
      const reach = reachOf(level)
      expect(reach.held.filter((p) => inArea(level, p)), h).toEqual([])
      const inside = goalsOf(level).filter((g) => inArea(level, g.at)).map((g) => g.name)
      expect(unreached(level, reach).filter((n) => inside.includes(n)), h).toEqual([])
    }
  }, 60_000)

  it('has the first zone: its room under its mast, a stall with a hatch of its own, and a hatch in a pen round it where he has one', () => {
    for (const h of HEARTS) {
      const { level } = night[h]!
      const room = level.rooms![0]!
      expect(inArea(level, room.mast.at), h).toBe(true)
      expect(room.hatches.filter((x) => x.stall !== undefined), h).toHaveLength(1)
      // Of his cliffs he may have made a net and no pen: the way down by the house is the only one then.
      expect(room.hatches.some((x) => x.stall === undefined), h).toBe(level.animals.length > 0)
    }
  })

  it('puts the hand on the wheel and not on the gate behind you, where both are in reach', () => {
    const { level, breach } = night.landing!
    const stall = level.rooms![0]!.hatches.find((h) => h.stall !== undefined)!
    // The landing's cage is three steps across: from the wheel the gate is in reach too, and E went to it.
    const to = (from: Vec2, p: Vec2) => usableOf(level, { ...breach, player: { ...breach.player, at: from, yaw: yawTo(from, p), underground: null, inside: null } })?.kind
    const at = lerp(stall.at, stall.gate.inside, 0.7)
    expect(distance(at, stall.gate.at)).toBeLessThan(KEEPER_GATE.reachMetres)
    expect(to(at, stall.at)).toBe('wheel')
    expect(to(at, stall.gate.at)).toBe('gate')
  })

  it('keeps one of the player\'s own large animals in the stables\' stall and by the nest of the hatchery, asleep, and that animal\'s pen is no way in tonight', () => {
    for (const { level, breach } of [spare, nest!]) {
      const stall = level.rooms![0]!.hatches.find((x) => x.stall !== undefined)!
      expect(stall.hold).toBe('asleep')
      expect(level.rooms!.flatMap((r) => r.hatches).filter((x) => x.pen === stall.pen)).toHaveLength(1)
      const sleeper = breach.actors.find((a) => a.pack === null && a.pen === stall.pen)!
      expect(['stegosaurus', 'triceratops']).toContain(sleeper.kind)
      expect(distance(sleeper.at, stall.bed!)).toBeLessThan(0.01)
    }
  })

  it('and where he has but one of them in a zone, it is that one, and not out as the night\'s big one', () => {
    // 2026-12-28: a stables of three squares has often one. On 30 nights of 36 it was out, and straw lay in the stall.
    let one = 0
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const { isle } = playIsle(seed, landingZoo(seed), 'squares', 16)
      for (const a of isle.areas.filter((x) => kindOf(x.id) === 'stables' || kindOf(x.id) === 'hatchery')) {
        const large = a.site.pens.filter((p) => { const { role } = SPECIES[p.species].breach; return role.kind === 'large' && role.attack !== 'hunt' })
        if (large.length === 0) continue
        const { level } = withOneNight(atTheDoor(cutArea(isle, a.id)!.act)), stall = level.rooms![0]!.hatches.find((x) => x.stall !== undefined)!
        expect(stall.hold, `${a.id}, island ${seed}: ${large.map((p) => p.name).join(', ')}`).toBe('asleep')
        expect(level.bigOne?.pen).not.toBe(stall.pen)
        if (large.length === 1) one++
      }
    }
    expect(one).toBeGreaterThan(1)
  }, 240_000)

  it('leaves the stall shut and empty where the player has no large animal to put in it', () => {
    // Hatchery, seed 4: every one of them was out or had broken in, and the night could not be laid.
    const { level } = door.hatchery!
    const none = level.animals.filter((a) => SPECIES[a.species].breach.role.kind !== 'large' || level.bigOne?.pen === a.pen)
    const laid = withOneNight({ ...door.hatchery!, level: { ...level, animals: none } }).level.rooms![0]!
    expect(laid.hatches.find((x) => x.stall !== undefined)!.hold).toBe('kept')
  }, 30_000)

  it('wakes that sleeper when you run about it, and its kick at the boards brings hunters to look', () => {
    const start = fromCheckpoint(spare).act
    const stall = start.level.rooms![0]!.hatches.find((x) => x.stall !== undefined)!
    const nearest = (r: { readonly ring: readonly Vec2[] }): number => Math.min(...r.ring.map((p) => distance(p, stall.gate.outside)))
    const pair = start.level.prowl!.rounds.filter((r) => r.pen === undefined).sort((a, b) => nearest(a) - nearest(b))[0]!
    // That pair stands about the end of the aisle; you go round inside the stall.
    const by = { x: stall.gate.outside.x - 14, z: stall.gate.outside.z }
    const actors = start.breach.actors.map((a) => (a.pack === pair.pack ? { ...a, at: { x: by.x, z: by.z + a.id % 2 }, feet: 0, facing: Math.PI / 2 } : a))
    const { feet: _f, ...player } = start.breach.player
    let act: BreachAct = { ...start, breach: { ...start.breach, doorSince: null, map: null, actors, player: { ...player, at: stall.gate.inside, yaw: -Math.PI / 2 } } }
    let kicked = false
    for (let t = 0; t < 240 && !kicked; t++) {
      const r = advanceBreach(act, { ...IDLE_INPUT, moveZ: t % 60 < 30 ? 1 : -1, sprint: true })
      if (!r.ok || r.state.act !== 'breach') throw new Error('the night went on')
      act = r.state
      kicked = r.events.some((e) => e.kind === 'wakes' && e.kicks === true)
    }
    expect(kicked).toBe(true)
    expect(act.breach.prowl!.find((m) => m.pack === pair.pack)!.knows).not.toBe('unaware')
  }, 30_000)

  it('has ground a crouching person goes over and no hunter does', () => {
    for (const h of HEARTS) {
      const { level, breach } = night[h]!
      const from = { ...breach.player.at, y: 0 }
      const you = reached(level, PERSON, from)
      const it_ = reached(level, { fit: 'small', bounds: true }, from)
      const net = netOf(level)
      let own = 0
      for (let n = 0; n < you.length; n++) if (you[n] === 1 && it_[n] === 0 && inArea(level, nodeCentre(net, n))) own++
      // Four nodes a square metre.
      expect(own / 4, h).toBeGreaterThan(300)
    }
  }, 60_000)

  it('has rounds through it walked by the area\'s own pairs', () => {
    for (const h of HEARTS) {
      const act = h === 'stables' ? walked.night : night[h]!, { level } = act, through = throughOf(act)
      // Two at the least: the open range of a player with three pens has few pairs, and none is added.
      expect(through.length, h).toBeGreaterThanOrEqual(2)
      const kinds = new Set((h === 'stables' ? walked.door : door[h]!).level.packs.map((p) => p.species))
      for (const r of through) expect(kinds.has(level.packs.find((p) => p.id === r.pack)!.species)).toBe(true)
    }
  })

  it('gives a resort the player built the hotel\'s rooms, and no hatch', () => {
    const { level, park } = night.landing!
    const resorts = park.stands!.filter((s) => s.what === 'resort')
    expect(resorts.length).toBeGreaterThan(0)
    for (const r of resorts) expect(level.houses!.houses.some((h) => h.key.startsWith(`${r.key}:`) && h.plan === 'hotel')).toBe(true)
    expect(level.houses!.stalls!.every((s) => s.key.startsWith('hotel:'))).toBe(true)
  })

  it('has the name he gave a resort by day over its door and on the paper (day-7, D363)', () => {
    const { level, park } = night.landing!, r = park.stands!.find((s) => s.what === 'resort')!
    expect(r.name).toBeTruthy()
    const board = houseNames(level).filter((b) => b.door!.name === r.name)
    expect(board).toHaveLength(1)
    // Before the wall its door is in, looking out, over a man's head.
    const door = level.houses!.doors.filter((d) => d.at.x > r.x * 24 - 1 && d.at.x < (r.x + r.w) * 24 + 1 && d.at.z > r.y * 24 - 1 && d.at.z < (r.y + r.d) * 24 + 1), out = { x: Math.sin(board[0]!.facing), z: Math.cos(board[0]!.facing) }
    expect(door.some((d) => d.out.x * out.x + d.out.z * out.z > 0.99)).toBe(true)
    expect(board[0]!.at.y - board[0]!.height / 2).toBeGreaterThan(2.7)
    expect(surveyOf(level, park).houses.find((b) => b.key === `stand:${r.key}`)!.name).toBe(r.name)
    // The hotel, which he has given none, is the hotel.
    expect(surveyOf(level, park).houses.find((b) => b.key === 'stand:hotel')!.name).toBe('Hotel')
  })

  it('puts the gorge two floors down, walked into by its slopes and its boards, and no hunter takes its edge in a bound', () => {
    const { level } = night.aviary!
    const [pit] = level.houses!.pits!
    const floor = { x: pit!.box.min.x + 30, z: (pit!.box.min.z + pit!.box.max.z) / 2 }
    expect(groundAt(level, floor)).toBeCloseTo(pit!.y, 2)
    expect(-pit!.y).toBeGreaterThan(HEIGHTS.bound.most)
    // From the guard's post to its floor and back, on your feet and dropping off nothing.
    const post = openNear(level, 'person', { ...openingPoint(level, { u: 0, v: -4 }), y: 0 }, 2)!
    const down = openNear(level, 'person', { ...floor, y: pit!.y }, 4)!
    expect(isReached(level, reached(level, PERSON, post), down, 1)).toBe(true)
    expect(isReached(level, reached(level, PERSON, down), post, 1)).toBe(true)
  }, 30_000)

  it('turns what hangs asleep on the boards, and what is in the hut, to look at whoever comes close', () => {
    for (const [h, what] of [['aviary', 'flyer'], ['hatchery', 'young']] as const) {
      const { level, breach } = night[h]!
      const house = level.houses!.houses.find((x) => planOf(x).movers?.some((m) => m.what === what))!
      const i = planOf(house).movers!.findIndex((m) => m.what === what)
      const looks = (at: Vec2): number => houseMovers(level, { ...breach, player: { ...breach.player, at } }).find((e) => e.key === `mover:${house.key}:${i}`)!.facing
      const it_ = placed(house, planOf(house).movers![i]!.at)
      const toward = (dx: number, dz: number): Vec2 => ({ x: it_.x + dx, z: it_.z + dz })
      expect(looks(toward(20, 0))).toBeCloseTo(looks(toward(-20, 0)), 6)
      expect(Math.sin(looks(toward(2, 0)))).toBeCloseTo(1, 3)
      expect(Math.sin(looks(toward(-2, 0)))).toBeCloseTo(-1, 3)
    }
  })

  it('draws what moves in a piece at its own height, down in the gorge too', () => {
    // The land lifted it by the floor under it, five metres into the ground: the wall where it hung stood bare.
    const { level, breach } = night.aviary!
    const house = level.houses!.houses.find((x) => x.plan === 'gorge')!
    const i = planOf(house).movers!.findIndex((m) => m.what === 'flyer')
    const { at, base } = planOf(house).movers![i]!
    const near = placed(house, { x: at.x, z: at.z + 2.4 })
    const { feet: _f, ...player } = breach.player
    const frame = breachView({ ...night.aviary!, breach: { ...breach, doorSince: null, player: { ...player, at: near, feet: -2.7 } } }, [])
    expect(frame.entities.find((e) => e.key === `mover:${house.key}:${i}`)!.at.y).toBeCloseTo(base!, 6)
  })

  it('puts the landing\'s way off by air beside its own strip, wherever along it the player left room', () => {
    for (const { level, park } of [night.landing!, other.landing!]) {
      const strip = park.stands!.find((s) => s.what === 'strip')!, m = level.cellWorldMetres, { radio } = level.way!.airfield
      const off = (at: number, from: number, long: number): number => Math.max(from * m - at, 0, at - (from + long) * m)
      expect(Math.max(off(radio.x, strip.x, strip.w), off(radio.z, strip.y, strip.d))).toBeLessThan(66)
    }
  })

  it('leaves rounds where a person comes to them and has to look', () => {
    for (const h of HEARTS) {
      const { level } = night[h]!
      const reach = reachOf(level)
      expect(level.houses!.cartridges!.length, h).toBeGreaterThan(0)
      for (const c of level.houses!.cartridges!) expect(reach.reaches(c.at, 0.8), `${h} ${c.at.x},${c.at.z}`).toBe(true)
      // On its floor, whatever that stands on, and a sensor's in its room.
      expect(lostRounds(night[h]!), h).toEqual([])
      expect(level.loose!.some((r) => r.zone !== undefined), `${h}: some by a terminal`).toBe(true)
    }
    for (const [h, act] of Object.entries(other)) expect(lostRounds(act!), `${h}, another island's`).toEqual([])
  }, 240_000)

  it('stands on no other night', () => {
    const today = withWay(door.stables!, 'map')
    expect(today.level.houses).toBeUndefined()
    expect(today.level.rooms).toBeUndefined()
    expect(heartOf(today.level, { stands: [] })).toBeNull()
  })
})

describe('a lamp that comes and goes', () => {
  it('lights whoever stands in it only while it burns', () => {
    const { level, park, breach } = night.landing!
    const house = level.houses!.houses.find((h) => h.key === 'hotel:house')!
    const lamp = planOf(house).lamps!.find((l) => l.beat !== undefined)!
    const at = { x: house.at.x + lamp.at.z, z: house.at.z - lamp.at.x, y: 1.7 }
    const seen = new Set<boolean>()
    for (let t = 0; t < lamp.beat!.every * 30; t += 15) {
      const lit = inTheLight(level, park, breach, at, t)
      expect(lit).toBe(onTheBeat(lamp.beat, t))
      seen.add(lit)
    }
    expect(seen.size).toBe(2)
  })

  it('shows glass with light in it on a lamp that comes and goes while it burns, and dead glass between', () => {
    const { level, breach } = night.safari!
    const { lamp, i } = planOf(level.houses!.houses.find((h) => h.key === 'lodge:house')!).lamps!.map((lamp, i) => ({ lamp, i })).find(({ lamp }) => lamp.beat !== undefined)!
    const { at } = houseLampsOf(level).find((l) => l.key === `lodge:house:${i}`)!
    for (let t = 0; t < lamp.beat!.every * 30; t += 15) {
      const glass = houseMovers(level, { ...breach, tick: t as never, player: { ...breach.player, at } }).filter((e) => e.key === `mover:lamp:lodge:house:${i}`)
      expect(glass.length, `${t}`).toBe(onTheBeat(lamp.beat, t) ? 1 : 0)
    }
  })
})
