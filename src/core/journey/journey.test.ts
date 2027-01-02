/** The night across the island (R339 to R343): which areas it goes through, how one leg goes on from another, and that it comes back out of a save. */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Goal } from '../../contract/journey.ts'
import type { MemberId } from '../../contract/ids.ts'
import { playIsle } from '../areas/play.ts'
import { areaAct, landIsle } from '../areas/acts.ts'
import { areaName, areaOf, firstOf, waysOn, type Isle } from '../areas/state.ts'
import type { HeartId } from '../data/areas.ts'
import { startIsle } from '../areas/run.ts'
import { landingZoo } from '../areas/zoo.ts'
import { advanceBreach } from '../acts/breach.ts'
import { detailAtDoor } from '../breach/party.ts'
import { fromGateFrame } from '../breach/gateLeave.ts'
import { gateFrame } from '../breach/gateWay.ts'
import { inTheRoom, tunnelLegs } from '../breach/roomPlace.ts'
import { endingCard } from '../breach/ending.ts'
import { nothingAfterHim } from '../breach/mapNight.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { encodeIsle, openIsle } from '../keep/isleKeep.ts'
import { encodeNight, journeyIn, openNight } from '../keep/nightKeep.ts'
import { nightLost } from '../breach/hits.ts'
import { LEG_GATE, gateName } from '../data/journey.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, forward } from '../geom/vec2.ts'
import { cellCentreWorld } from '../ids.ts'
import { buildingCells } from '../park/footprint.ts'
import { breachView } from '../view/firstPersonView.ts'
import { HALL_IDS } from '../data/halls.ts'
import { metresOf } from './roadLine.ts'
import { gateHeld, gateVariant } from '../data/hubs.ts'
import { squareAt } from '../data/squares.ts'
import { placeSign, placeVariant } from '../view/placeName.ts'
import { alongRoads } from '../paper/isle.ts'
import { areasHeld } from '../view/hubView.ts'
import { atTheDoor } from '../testing/cut.ts'
import { TOWN_WALL } from '../breach/townWall.ts'
import { shutOff } from '../breach/wayThrough.ts'
import { ROAD_GROUND } from './roadLies.ts'
import { goalsOf, roadFrom, startJourney } from './areas.ts'
import { legOver, veilOf } from './clock.ts'
import { layLooseRounds, looseNow } from '../breach/looseRounds.ts'
import { cutJourney, headedFor, layingOf, layLeg, legAfter, nextLeg, onToLeg } from './legs.ts'
import { morningsOf } from './morning.ts'
import { findsOf, metFor } from './finds.ts'
import { FINDS, JOURNEY } from '../data/journey.ts'

const step = (act: BreachAct, input = IDLE_INPUT): BreachAct => {
  const n = advanceBreach(act, input)
  if (!n.ok || n.state.act !== 'breach') throw new Error('the night is over')
  return n.state
}
/** The hall's sensor torn out, and he out by the gate; or off a road by the end that goes to `to`. */
function goneOut(given: BreachAct, to?: Goal): BreachAct {
  let act = given
  const { road } = act.level, gate = road === undefined ? act.level.way!.town.gate : road.ends.find((e) => e.to === to)!
  if (road === undefined) act = { ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map(() => true) } }
  const out = forward(gate.yaw), stand = { x: gate.at.x + out.x * 2, z: gate.at.z + out.z * 2 }
  act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: stand, yaw: gate.yaw + Math.PI, pitch: 0, underground: null, inside: null } } }
  // It opens as he stands before it, and he walks through.
  for (let i = 0; i < 40 * TICK_HZ && act.journey!.through === undefined; i++) act = step(act, { ...IDLE_INPUT, moveZ: i > 8 * TICK_HZ || road !== undefined ? 1 : 0 })
  expect(act.journey!.through?.to, 'he is through the gate').toBe(to ?? 'road')
  // Playtest far-5, 1487 to 1492: M did nothing until the road had begun.
  expect(step(act, { ...IDLE_INPUT, map: true }).breach.map!.raisedSeconds, 'the paper comes up outside the gate').toBeGreaterThan(0)
  // Whoever stands there and looks about, or turns back, is not taken on at once: "he went out by the great gate by accident" (playtest far-3, 889 to 912); nor does he get back between the leaves.
  const line = act.breach.player.at, calm = (LEG_GATE.shutSeconds + LEG_GATE.stays - 0.5) * TICK_HZ
  for (let i = 0; i < calm; i++) act = step(act, { ...IDLE_INPUT, yawDelta: 0.05 })
  expect([legOver(act), veilOf(act)], 'standing there he stays, and it is light').toEqual([false, 0])
  const stood = act
  // Whoever goes on along the road is on it soon.
  act = { ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw: gate.yaw + Math.PI } } }
  let waited = 0
  for (; waited < 12 * TICK_HZ && !legOver(act); waited++) act = step(act, { ...IDLE_INPUT, moveZ: 1 })
  expect([legOver(act), waited / TICK_HZ < 4], 'he goes on along the road, and it is the next leg').toEqual([true, true])
  // 386 (playtest far-8, 2706): it waited for him to go on along the road, and he stood ten seconds before a shut gate: "I thought I had come out on the wrong side". Now it begins by itself, wherever he stands.
  act = { ...stood, breach: { ...stood.breach, player: { ...stood.breach.player, yaw: gate.yaw } } }
  for (waited = 0; waited < 12 * TICK_HZ && !legOver(act); waited++) act = step(act, waited % 60 < 30 ? { ...IDLE_INPUT, moveZ: 1 } : IDLE_INPUT)
  expect([legOver(act), waited / TICK_HZ < 5], 'it is the next leg for him as well, and soon').toEqual([true, true])
  expect(distance(act.breach.player.at, line), 'nor did he get back through the leaves').toBeLessThan(3)
  return act
}

describe('the night across the island', () => {
  let isle: Isle, landing: BreachAct, road: BreachAct, fell: MemberId
  beforeAll(() => {
    isle = playIsle(1, landingZoo(1), 'sensible', 8, { desk: 'good' }).isle
    const cut = cutJourney(isle)!
    const laid = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(isle, cut.act.journey!) }), journey: cut.act.journey! }
    // Of his men one whom the opening has not taken: by the number 2 it was one it had, on the version before R468, and the card said so (2027-01-01).
    fell = laid.park.detail.map((m) => m.id).find((id) => ![...laid.level.detail.culled, ...laid.level.detail.injured].includes(id))!
    // Past the guard post with his men, hurt, two rounds fired, one man gone.
    landing = { ...laid, breach: { ...laid.breach, armed: true, opening: null, phase: 'crossing', rounds: 4, map: { raisedSeconds: 0, circle: null, notes: [] }, ...detailAtDoor(laid.level, { waiting: laid.breach.waiting, dead: [fell] }), dead: [fell], hits: [{ tick: laid.breach.tick, cause: { kind: 'scatter' }, takenBy: fell, died: true, downAt: laid.breach.tick, seenAt: laid.breach.tick, fell: { at: laid.breach.player.at, yaw: 0 } }], mapNight: { ...laid.breach.mapNight!, armedAt: laid.breach.tick, gateFound: laid.breach.tick, wrecksFound: laid.breach.tick, lockdown: { at: 'town', tick: laid.breach.tick } } } }
    // He took two rounds, and turned the wheel, long before he goes out by the gate.
    landing = { ...landing, breach: { ...landing.breach, hands: { ...landing.breach.hands!, took: { tick: landing.breach.tick, what: 'rounds', rounds: 2 }, shotAt: landing.breach.tick } } }
    road = nextLeg(isle, goneOut(landing))
  }, 240_000)

  it('begins on the landing and goes through the areas he built in, and then the town', () => {
    const j = startJourney(isle)
    expect(j.areas[0]).toBe('landing')
    expect(j.areas.length).toBeGreaterThanOrEqual(2)
    for (const id of j.areas) expect(isle.areas.find((a) => a.id === id)!.site.pens.length, id).toBeGreaterThan(0)
    expect(goalsOf(j), 'only where a hall has still to sound').toEqual(j.areas)
    expect(goalsOf({ ...j, done: j.areas })).toEqual(['town'])
    // What an area earned is not what he cared for.
    expect(startJourney({ ...isle, areas: isle.areas.map((a) => ({ ...a, guests: 0 })) as unknown as Isle['areas'] }).areas).toEqual(j.areas)
  })

  // far-7, 2026-12-26 (2147 to 2169): he came to the gate from its outer side, was taken for out four metres before it, and it shut in his face: "No idea what
  // happened. 12 s lost." On one area in eight the way from below comes to that side.
  it('an area\'s gate leads to the road from whichever side he goes under it, wherever between its piers', () => {
    const area = onToLeg(isle, landing, 2), { yaw } = area.level.way!.town.gate
    expect(area.level.road, 'an area').toBeUndefined()
    for (const inward of [true, false]) for (const across of [-3.5, 0, 3.5]) {
      const from = fromGateFrame(area.level.way!, across, inward ? -9 : 9), why = `${inward ? 'from outside' : 'from inside'}, ${across} m from its middle`
      let act: BreachAct = { ...area, breach: { ...area.breach, trail: [], relaysOn: area.breach.relaysOn.map(() => true), actors: area.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...area.breach.player, at: from, yaw: yaw + (inward ? 0 : Math.PI), pitch: 0, underground: null, inside: null } } }
      const out = (): number => gateFrame(area.level.way!, act.breach.player.at).out
      // It opens as he stands there; then he walks, and is through only once it is behind him.
      for (let i = 0; i < 20 * TICK_HZ && act.journey!.through === undefined; i++) act = step(act, { ...IDLE_INPUT, moveZ: i > 7 * TICK_HZ ? 1 : 0 })
      expect(act.journey!.through?.to, why).toBe('road')
      expect(inward ? out() : -out(), `${why}: metres past it`).toBeGreaterThan(1.4)
      for (let i = 0; i < 8 * TICK_HZ && !legOver(act); i++) act = step(act, { ...IDLE_INPUT, moveZ: 1 })
      expect(legOver(act), `${why}: and he only has to walk on`).toBe(true)
    }
  }, 120_000)

  // 507 (playtest far-10, 2026-12-27, 3661, its fourth gate): "a round VISITOR CENTER with a glass dome before me, and the black takes it away before I can look in at the window. MINDED: cut 5 s too early."
  it('past an area\'s gate it stays light while he goes up to the visitor center, for eight seconds and no more; whoever goes on along the road goes on at once', () => {
    const area = onToLeg(isle, landing, 2), way = area.level.way!, cells = buildingCells('visitorCenter', area.park.visitorCenter!).map((c) => cellCentreWorld(c, area.level.cellWorldMetres))
    const center = { x: cells.reduce((s, c) => s + c.x, 0) / cells.length, z: cells.reduce((s, c) => s + c.z, 0) / cells.length }
    /** Seconds from when the leaves are together till it grows dark, he going on with his eyes on it or on the road. */
    const light = (to: 'center' | 'road'): number => {
      const { yaw } = way.town.gate, from = fromGateFrame(way, 0, 9)
      let act: BreachAct = { ...area, breach: { ...area.breach, trail: [], relaysOn: area.breach.relaysOn.map(() => true), actors: area.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...area.breach.player, at: from, yaw: yaw + Math.PI, pitch: 0 } } }
      for (let i = 0; i < 20 * TICK_HZ && act.journey!.through === undefined; i++) act = step(act, { ...IDLE_INPUT, moveZ: i > 7 * TICK_HZ ? 1 : 0 })
      let ticks = 0
      for (; ticks < 20 * TICK_HZ && act.journey!.through!.goes === undefined; ticks++) {
        const { at } = act.breach.player, looks = to === 'road' ? yaw + Math.PI : Math.atan2(-(center.x - at.x), -(center.z - at.z))
        act = step({ ...act, breach: { ...act.breach, player: { ...act.breach.player, yaw: looks } } }, { ...IDLE_INPUT, moveZ: distance(at, center) > 12 ? 1 : 0 })
      }
      // Where the large one came after him it strikes the leaves first.
      return ticks / TICK_HZ - (act.journey!.through!.after === undefined ? LEG_GATE.shutSeconds : LEG_GATE.hitSeconds + 0.5)
    }
    expect(light('road')).toBeLessThan(1.5)
    expect(light('center')).toBeCloseTo(LEG_GATE.looks, 0)
  }, 120_000)

  it('has whoever fell in one area on the card at the end of the whole night', () => {
    // The road's own clock stands at nothing yet, long before the tick he went down at on the landing's.
    expect(endingCard(road).fates.find((f) => f.member === fell)).toMatchObject({ fate: 'died', shown: true })
    expect(breachView(road, []).entities.map((e) => e.key), 'and he lies where he fell, not at the same place on the road').not.toContain(`member:${fell}`)
  })

  // day-4, 2026-12-26 (7885): the guard who had died for him on the landing answered on the radio in the stables, "Marsh. Still here."
  it('nobody who died for him comes back in a later area, nor in a night kept there before that was mended', () => {
    const area = onToLeg(isle, landing, 2), { breach: b, level } = area, dead = fell, others = b.withYou
    expect(b.dead).toEqual([dead])
    expect(b.waiting.flatMap((w) => w.members), 'nobody waits at a hut further on').toEqual([])
    for (const { cell } of level.stations) {
      const at = cellCentreWorld(cell, level.cellWorldMetres), inside = step({ ...area, breach: { ...b, player: { ...b.player, at, inside: null, underground: null } } })
      expect(inside.breach.withYou, 'and nobody joins him there').toEqual(others)
    }
    const waiting = [{ station: level.stations[0]?.cell ?? level.door, members: [1, 2, 3] as never[] }], back = <T extends object>(s: T): T => ({ ...s, withYou: [...others, dead, others[0]!], waiting })
    const kept = encodeNight({ ...area, breach: back({ ...b, save: { ...b.save, snapshot: back(b.save.snapshot) }, arrived: { ...b.arrived!, snapshot: back(b.arrived!.snapshot) } }) }, 0)
    const again = openNight(kept, area)!.breach
    for (const s of [again, again.save.snapshot, again.arrived!.snapshot]) expect([...s.withYou, ...s.waiting.flatMap((w) => w.members)]).not.toContain(dead)
    expect(again.withYou, 'and each of them once').toEqual(others)
  }, 60_000)

  it('tells on the little gate by each terminal which zones still hold the town\'s, each by the name its arch says by day, his own among them till he leaves it', () => {
    let day: Isle = { ...landIsle(3, { cashM: 0, crates: [] }), cashM: 900 }
    for (const [use, x, name] of [['zoo', 3, 'Raptor Hill'], ['hatchery', 6, undefined], ['zoo', 8, undefined]] as const) {
      const out = areaAct(day, { do: 'zone', use, squares: [squareAt(x, 1), squareAt(x + 1, 1)], ...(name === undefined ? {} : { name }) })
      if (!out.ok) throw new Error(JSON.stringify(out.refusal))
      day = out.isle
    }
    const areas = day.areas.map((a) => a.id), arch = areas.map((id) => areaName(day, id)), names = Object.fromEntries(day.areas.flatMap((a) => (a.name === undefined ? [] : [[a.id, a.name]])))
    expect(arch).toEqual(['The landing', 'Raptor Hill', 'Breeding', 'Zoo 2'])
    expect(areasHeld({ areas, done: [], seen: [areas[0]!], names })).toEqual({ held: arch, own: 0 })
    expect(areasHeld({ areas, done: areas, seen: areas, names })).toEqual({ held: ['Zoo 2'], own: 0 })
    // Over the gates and on their plates the same, however long, and told in one number read back whole.
    expect(areas.map((id) => placeSign(placeVariant(gateName(id, names)))!.name)).toEqual(arch.map((n) => n.toUpperCase()))
    const many = { held: [...arch, 'Fourteen lette'], own: 3, wet: true }
    expect(gateHeld(gateVariant(many))).toEqual(many)
  })

  it('has his pen follow the roads from one area to the next, and not cross what lies between', () => {
    const ways = waysOn(isle), roads = ways.roads.map((r) => r.line)
    // From the landing's halt to that of every zone of his, those that lie beyond another too: as the roads themselves have it.
    expect(isle.areas.length).toBeGreaterThan(3)
    for (const { id: to } of isle.areas.slice(1)) {
      const way = alongRoads(roads, ways.halt('landing'), ways.halt(to))
      expect(way[0]).toEqual(ways.halt('landing'))
      expect(way.at(-1)).toEqual(ways.halt(to))
      expect(metresOf(way)).toBeCloseTo(metresOf(ways.between('landing', to)), 0)
    }
  })

  it('has one hall in an area, and a road to the nearest three of those he has still to see to', () => {
    expect(landing.level.rooms).toHaveLength(1)
    expect(landing.level.rooms![0]!.pens.length).toBeGreaterThanOrEqual(2)
    expect(road.journey!.done).toEqual(['landing'])
    const left = startJourney(isle).areas.slice(1), to = road.level.road!.ends.slice(1).map((e) => e.to), ways = waysOn(isle), far = (a: (typeof left)[number]): number => metresOf(ways.between('landing', a))
    expect(road.level.road!.ends[0]!.to).toBeNull()
    expect(to).toHaveLength(Math.min(JOURNEY.arms, left.length))
    expect(Math.max(...to.map((a) => far(a as (typeof left)[number])))).toBeLessThanOrEqual(Math.min(Infinity, ...left.filter((a) => !to.includes(a)).map(far)))
  })

  it('takes him on to the next leg as he was, by its gate', () => {
    const { breach: b } = road
    expect([b.rounds, b.dead, b.armed, b.hands!.loose]).toEqual([landing.breach.rounds, landing.breach.dead, true, landing.breach.hands!.loose])
    expect(distance(b.player.at, road.level.road!.ends[0]!.at)).toBeLessThan(4)
    expect(b.tick).toBe(0)
    expect(road.journey!.before).toBeGreaterThan(0)
    expect(b.mapNight!.rings, 'no ring of the area he left is on this paper').toEqual([])
    expect(road.journey!.past.map((p) => p.area)).toEqual(['landing'])
  })

  it('has near him in an area whoever looks after its animals by day', () => {
    // The one of those the road leads to where most of his animals live.
    const pens = (id: HeartId): number => areaOf(isle, id)!.site.pens.length, to = road.level.road!.ends.flatMap((e) => (e.to === null || e.to === 'town' || e.to === 'landing' ? [] : [e.to])).sort((a, b) => pens(b) - pens(a))[0]!, men = [1, 3, 4, 5].map((m) => m as (typeof road.breach.withYou)[number])
    const out = goneOut({ ...road, breach: { ...road.breach, withYou: men } }, to), into = (carers: readonly (number | undefined)[]): BreachAct => nextLeg({ ...isle, areas: isle.areas.map((a) => (a.id !== to ? a : {
      ...a, site: { ...a.site, pens: a.site.pens.map(({ carer: _, ...p }, i) => { const carer = carers[Math.min(i, carers.length - 1)]; return { ...p, ...(carer === undefined ? {} : { carer }) } }) },
    })) }, out)
    const his = into([4, 5])
    expect(his.level.kept!.length, 'one of them has one, the other the rest').toBeGreaterThan(2)
    expect(his.breach.withYou, 'who has most of them there comes first, the others keep their places').toEqual([5, 4, 1, 3])
    expect(into([2]).breach.withYou, 'one who is dead is not brought back by it').toEqual(men)
    expect(into([undefined]).breach.withYou, 'and where nobody has any, they are as they were').toEqual(men)
    // Three legs are laid for it: beside other tests that took more than the usual 30 seconds.
  }, 120_000)

  it('leaves him his hands beyond a gate: he binds his arm there, looks into the gun and changes it, and no shot is fired', () => {
    // Playtest far-9, 2026-12-27, bitten a moment before the stables' gate: "my hand came up but e (held 5 s, 7.5 s), q and r did nothing at all".
    const out = goneOut(landing), { goes: _goes, ...stands } = out.journey!.through!, b = out.breach
    const night = { ...b.mapNight!, gun: 'pistol' as const, holstered: { gun: 'rifle' as const, rounds: 2 } }
    const from: BreachAct = { ...out, journey: { ...out.journey!, through: stands }, breach: { ...b, rounds: 2, mapNight: night, hurt: { at: (b.tick - 60 * TICK_HZ) as typeof b.tick, by: 'headline' }, hands: { ...b.hands!, roll: true } } }
    const held = (act: BreachAct, input: Partial<typeof IDLE_INPUT>, seconds: number): BreachAct => { for (let i = 0; i < seconds * TICK_HZ; i++) act = step(act, { ...IDLE_INPUT, ...input }); return act }
    const bound = held(from, { use: true }, 7)
    expect([bound.breach.hurt, bound.breach.hands!.roll], 'the arm is bound with what he carries').toEqual([undefined, undefined])
    // 386 has the road begin by itself: not from under his hands, and at once when they are done.
    const mid = held(from, { use: true }, 3)
    expect([mid.breach.hurt === undefined, mid.journey!.through?.goes], 'it waits for his hands').toEqual([false, undefined])
    expect(bound.journey!.through?.goes, 'and goes on once the arm is bound').toBeDefined()
    expect(held(from, { open: true }, 1).breach.hands!.open, 'the cylinder swings out').toBeGreaterThan(0)
    expect(held(step(from, { ...IDLE_INPUT, swap: true }), {}, 3).breach.mapNight!.gun, 'Switch gun').toBe('rifle')
    expect(held(from, { fire: true }, 2).breach.rounds, 'nothing is fired there').toBe(2)
  })

  // far-7, 2026-12-26, 1549: "one black picture ... A cut without a word: for a moment I did not know if I had been moved".
  it('has his steps go on through the dark between two legs, whatever he holds, and no farther', () => {
    let act = goneOut(landing)
    const goes = act.journey!.through!.goes!, heard = (n: ReturnType<typeof advanceBreach>): number => (n.ok ? n.events.filter((e) => e.kind === 'footstep').length : 0)
    act = { ...act, breach: { ...act.breach, tick: goes } }
    let before = 0, after = 0, late = 0
    for (let i = 0; i < Math.round(1.2 * TICK_HZ); i++) { const n = advanceBreach(act, IDLE_INPUT); before += heard(n); act = n.state as BreachAct }
    expect(before).toBeGreaterThanOrEqual(2)
    act = nextLeg(isle, act)
    for (let i = 0; i < 6 * TICK_HZ; i++) { const n = advanceBreach(act, IDLE_INPUT); if (i <= 1.8 * TICK_HZ) after += heard(n); else late += heard(n); act = n.state as BreachAct }
    expect([after >= 2, late]).toEqual([true, 0])
  })

  // The clock begins anew on every leg, and a moment that kept the old one's time lay in the future: his hand stood in the picture with two rounds in it from the first gate to
  // the end of the night, over his sights and the jeep's wheel (playtest far-4, 2026-12-24).
  it('remembers nothing on the next leg as if it were still to come', () => {
    const { breach: b } = road, ahead: string[] = []
    const look = (of: unknown, at: string): void => {
      if (of === null || typeof of !== 'object') return
      for (const [k, v] of Object.entries(of)) {
        if (typeof v === 'number' && /^(tick|at|since|.*(At|Since|Told))$/.test(k) && v > (b.tick as number)) ahead.push(`${at}.${k}: ${v}`)
        look(v, `${at}.${k}`)
      }
    }
    for (const k of ['hands', 'hurt', 'hits', 'hurtTold', 'player', 'lostNights', 'mapNight'] as const) { look({ [k]: b[k] }, 'breach') }
    expect(ahead).toEqual([])
    const { hands } = breachView(road, [])
    expect([hands?.took, hands?.shot]).toEqual([null, null])
  })

  it('goes on after a save on any leg, the same to the last bit', () => {
    let act = road
    for (let i = 0; i < 90; i++) act = step(act, { ...IDLE_INPUT, moveZ: 1 })
    const text = encodeNight(act, 0), journey = journeyIn(text, isle)!
    const back = openNight(text, layLeg(isle, journey))!
    expect(back.ground, 'the ground laid again from the island and the journey').toBe(act.ground)
    expect(back.journey).toEqual(act.journey)
    expect(back.level.geometry).toEqual(act.level.geometry)
    let [a, c] = [act, back]
    for (let i = 0; i < 90; i++) [a, c] = [step(a, { ...IDLE_INPUT, moveZ: 1 }), step(c, { ...IDLE_INPUT, moveZ: 1 })]
    expect(c.breach).toEqual(a.breach)
  }, 120_000)

  it('a night left on a road before roads turned as the paper has them goes on on that road, and the next is laid the new way (R437)', () => {
    const j = road.journey!, leg = j.leg as Extract<typeof j.leg, { kind: 'road' }>, was = layLeg(isle, { ...j, leg: { ...leg, road: { ...leg.road, byChance: true } } })
    // As that version wrote it: its number, and no word of how the road was laid.
    const text = JSON.stringify({ ...JSON.parse(encodeNight(was, 0)) as object, night: 1, journey: j }), journey = journeyIn(text, isle)!, back = openNight(text, layLeg(isle, journey))!
    expect(back.ground).toBe(was.ground)
    expect(back.ground).not.toBe(road.ground)
    expect(back.breach.player.at).toEqual(was.breach.player.at)
    // Kept again by today's it is the same road still.
    expect(layLeg(isle, journeyIn(encodeNight(back, 0), isle)!).ground).toBe(was.ground)
    const { leg: _, ...rest } = back.journey!
    expect(roadFrom(isle, { ...rest, leg: { kind: 'area', area: j.areas[1]! } }).byChance).toBeUndefined()
  }, 120_000)

  // 2026-12-23: an animal's genes come back from a save in another order, and the night was taken for one on another ground, its animals sent home.
  it('lays an area again on the same ground from an island that was saved and opened', () => {
    const there = openIsle(encodeIsle({ run: startIsle(isle) }, 0))!.run.isle, j = startJourney(isle)
    expect(isle.areas.some((a) => a.site.pens.some((p) => Object.keys(p.genes ?? {}).length > 1)), 'an animal here has two traits').toBe(true)
    for (const area of j.areas.slice(1)) {
      const at = { ...j, seen: [j.areas[0]!, area], done: [j.areas[0]!], leg: { kind: 'area' as const, area } }
      const { ground, level } = layLeg(isle, at)
      expect(layLeg(there, at).ground, area).toBe(ground)
      // 2026-12-24: whether it can be walked was asked from the room he wakes in, which is not there: all of it was shut off, and every pen was brought up level with the ground.
      expect(shutOff(level).lost.map((g) => g.name), area).toEqual([])
      expect(level.land!.pits.some((p) => p.pen !== undefined && p.y < 0), `${area} has a sunk pen`).toBe(true)
    }
  }, 240_000)

  // Four walks of over a minute "with nothing in them" (playtest far-3). Few, placed, and none twice in a night.
  it('sets something where an area\'s ways are emptiest, each kind once in the whole night, and it does its one thing as he comes', () => {
    const { areas } = startJourney(isle), kinds = areas.flatMap((_, i) => findsOf(isle, { areas, seen: areas.slice(0, i + 1) }))
    expect([...kinds].sort()).toEqual([...FINDS.kinds].sort())
    // Every area has one, or, where they are more than there are kinds, one in so many has, over the whole of the night.
    const none = areas.map((_, i) => findsOf(isle, { areas, seen: areas.slice(0, i + 1) }).length === 0), apart = Math.ceil(areas.length / FINDS.kinds.length)
    for (let i = 0; i + apart <= areas.length; i++) expect(none.slice(i, i + apart), `areas ${i} to ${i + apart}`).toContain(false)
    const { finds } = landing.level, lit = landing.level.land!.lamps.filter((l) => l.on)
    expect(finds!.length).toBeGreaterThan(0)
    finds!.forEach((f, i) => {
      expect(Math.min(...lit.map((l) => distance(l.at, f.at)), ...landing.level.rooms!.flatMap((r) => r.pens.map((h) => distance(h.gate.inside, f.at)))), f.kind).toBeGreaterThan(FINDS.clear * 0.75)
      const at = { x: f.at.x + 2.5, z: f.at.z }, { feet: _f, ...you } = landing.breach.player
      let act: BreachAct = { ...landing, breach: { ...landing.breach, actors: landing.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), player: { ...you, at: { x: f.at.x + 30, z: f.at.z }, underground: null, inside: null } } }
      act = step(act)
      const burns = (a: BreachAct): boolean => breachView(a, []).lamps.some((l) => l.key.startsWith(`lamp:find:${i}:`) && l.on)
      expect([metFor(act.breach, i), burns(act), breachView(act, []).entities.some((e) => e.key.startsWith(`find:${i}:`))], `${f.kind}, from thirty metres off`).toEqual([null, true, true])
      const { feet: _g, ...near } = act.breach.player
      act = { ...act, breach: { ...act.breach, player: { ...near, at } } }
      const heard = new Set<string>()
      for (let k = 0; k < (FINDS.over[f.kind] + 1.5) * TICK_HZ; k++) { act = step(act); for (const m of breachView(act, []).moments) if (m.key.startsWith(`find:${i}:`)) heard.add(m.cue.sound) }
      expect(metFor(act.breach, i)).toBeGreaterThan(FINDS.over[f.kind])
      expect(heard.size, `${f.kind} is heard`).toBeGreaterThan(0)
      expect(burns(act), 'and it is over').toBe(f.kind === 'balloon')
    })
  }, 120_000)

  // Day-3: "what are the medicine shelves for if nothing in them can be taken while I bleed?" Half the areas had no roll at all.
  it('has a roll of dressing in the keepers\' hall of every area, and in some of them one above as well, by that area\'s own chance', () => {
    const where = Array.from({ length: 12 }, (_, seed) => { const level = { ...landing.level, seed }; return looseNow({ ...level, loose: layLooseRounds(level) }, landing.breach).filter((r) => r.what === 'roll').map((r) => (r.zone === undefined ? 'above' : 'below')) })
    expect(where.every((w) => w.includes('below'))).toBe(true)
    expect(where.some((w) => w.includes('above'))).toBe(true)
  })

  // By hand, 2026-12-26: outside the gate of the last area, the one that had looked for him inside trod on one spot, two steps a second, for as long as he stood there.
  it('hears nobody tread on the spot behind a gate he has gone out by', () => {
    const { level, breach: b } = landing, gate = level.way!.town.gate, out = forward(gate.yaw), mind = b.prowl!.find((m) => b.actors.some((a) => a.pack === m.pack && a.mode !== 'dead'))!, it = b.actors.find((a) => a.pack === mind.pack && a.mode !== 'dead')!
    const at = { x: gate.at.x - out.x * 9, z: gate.at.z - out.z * 9 }, walks = (x: number) => b.actors.map((a) => (a.id !== it.id ? a : { ...a, mode: 'prowl' as const, at: { x: at.x + x, z: at.z }, prowl: { does: 'goes' as const, since: b.tick } }))
    const { feet: _f, ...you } = b.player
    let act: BreachAct = { ...landing, journey: { ...landing.journey!, through: { to: 'road', at: b.tick } }, breach: { ...b, prowl: b.prowl!.map((m) => (m === mind ? { ...m, knows: 'searching' as const } : m)), actors: walks(0), shotTrail: Array.from({ length: 8 }, (_, i) => walks(-0.1 * (i + 1))), player: { ...you, at: { x: gate.at.x + out.x * 2, z: gate.at.z + out.z * 2 }, underground: null, inside: null } } }
    const steps = (seconds: number): number => {
      const heard = new Set<string>()
      for (let k = 0; k < seconds * TICK_HZ; k++) { act = step(act); for (const m of breachView(act, []).moments) if (m.key.startsWith(`step:actor:${it.id}:`)) heard.add(m.key) }
      return heard.size
    }
    steps(1)
    expect(steps(5)).toBe(0)
  })

  it('begins a road lost on it again at its gate, with what he had there', () => {
    let act = road
    for (let i = 0; i < 90; i++) act = step(act, { ...IDLE_INPUT, moveZ: 1 })
    const again = nightLost({ ...act.breach, rounds: 0 }, act.level)
    expect(distance(again.player.at, road.breach.player.at)).toBeLessThan(0.01)
    expect(again.rounds).toBe(road.breach.rounds)
    expect(again.dead).toEqual(road.breach.dead)
  })

  // Ten of fourteen scripted nights that stuck (2026-12-25) stood on the middle of a hall, inside a net or a rack: whoever died in an area after he had been in its hall was put there and could not move.
  it('begins a night lost in any area again in its hall, where he can walk', () => {
    const his = firstOf(isle, 'stables')!.id, at = layLeg(isle, { ...landing.journey!, seen: ['landing', his], done: ['landing'], leg: { kind: 'area', area: his } })
    for (const area of HALL_IDS) {
      const room = { ...at.level.rooms![0]!, hall: area }, h = room.ways[0]!
      const inside = { ...at, level: { ...at.level, rooms: [room] } }, way = tunnelLegs(h)[0]!, off = distance(way[0], way[1]), from = { x: way[0].x + ((way[1].x - way[0].x) / off) * 2, z: way[0].z + ((way[1].z - way[0].z) / off) * 2 }
      let act: BreachAct = { ...inside, breach: { ...inside.breach, armed: true, opening: null, phase: 'crossing', player: { ...inside.breach.player, at: from, yaw: Math.atan2(from.x - way[0].x, from.z - way[0].z), underground: h.id, inside: null } } }
      for (let i = 0; i < 6 * TICK_HZ && act.breach.rooms!.last === undefined; i++) act = step(act, { ...IDLE_INPUT, moveZ: 1 })
      expect(act.breach.rooms!.last?.zone, `${area}: he is in its hall`).toBe(0)
      act = { ...act, breach: nightLost(act.breach, act.level) }
      const woke = act.breach.player.at
      expect(inTheRoom(room, woke) || distance(woke, way[0]) < 1, `${area}: in it again`).toBe(true)
      const goes = (from: BreachAct): number => Math.max(...[0, 1, 2, 3].map((k) => { let a: BreachAct = { ...from, breach: { ...from.breach, player: { ...from.breach.player, yaw: (k * Math.PI) / 2 } } }; for (let i = 0; i < 4 * TICK_HZ; i++) a = step(a, { ...IDLE_INPUT, moveZ: 1 }); return distance(a.breach.player.at, from.breach.player.at) }))
      expect(goes(act), `${area}: metres he gets from where he woke`).toBeGreaterThan(1.5)
      const inIt = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: act.breach.rooms!.last!.snapshot.player.at } } }
      expect(goes({ ...act, breach: openNight(encodeNight(inIt, 0), inside)!.breach }), `${area}: and out of a night left in that doorway`).toBeGreaterThan(1.5)
      // And a night that was left while he stood in there lets him out as it is opened.
      const left = { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: room.room.at } } }
      expect(goes({ ...act, breach: openNight(encodeNight(left, 0), inside)!.breach }), `${area}: and out of a night left in it`).toBeGreaterThan(1.5)
    }
  }, 120_000)

  // R377: marked as gone and back at their places, they stood about there like statues, whoever had begun again or opened a night kept by an older version.
  it('leaves nobody in the last area after its sensor but the one by the gate, also begun again and opened on other ground', () => {
    const { areas } = landing.journey!, area = areas.at(-1)!, at = layLeg(isle, { ...landing.journey!, seen: areas, done: areas.slice(0, -1), leg: { kind: 'area', area } })
    const h = at.level.rooms![0]!.ways[0]!, way = tunnelLegs(h)[0]!, off = distance(way[0], way[1]), from = { x: way[0].x + ((way[1].x - way[0].x) / off) * 2, z: way[0].z + ((way[1].z - way[0].z) / off) * 2 }
    let act: BreachAct = { ...at, breach: { ...at.breach, armed: true, opening: null, phase: 'crossing', player: { ...at.breach.player, at: from, yaw: Math.atan2(from.x - way[0].x, from.z - way[0].z), underground: h.id, inside: null } } }
    for (let i = 0; i < 6 * TICK_HZ && act.breach.rooms!.last === undefined; i++) act = step(act, { ...IDLE_INPUT, moveZ: 1 })
    act = step({ ...act, breach: { ...act.breach, relaysOn: act.breach.relaysOn.map(() => true), rooms: { ...act.breach.rooms!, zones: act.breach.rooms!.zones.map((z) => ({ ...z, thrownAt: act.breach.tick })) } } })
    const about = (a: BreachAct): number => a.breach.actors.filter((x) => x.pack !== null && x.mode !== 'dead' && x.id !== a.breach.tide?.one?.id && at.level.prowl!.rounds.some((r) => r.pack === x.pack && r.pen === undefined) && distance(x.at, h.door.at) < 700).length
    expect([about(at) > 0, about(act)], 'as its note stands').toEqual([true, 0])
    expect(about(step({ ...act, breach: nightLost(act.breach, act.level) })), 'begun again').toBe(0)
    expect(about(openNight(encodeNight(act, 0), { ...at, ground: 'another' })!), 'opened on other ground').toBe(0)
  }, 60_000)

  // A scripted night of the one who hides, seed 2: the pair he had shot as it came was "coming" for the rest of the leg, and all that waits for quiet waited for ever.
  it('has nobody after him once the pair that came is shot: he hears those that went to the town again', () => {
    const { areas } = landing.journey!, at = layLeg(isle, legAfter(isle, { ...landing.journey!, seen: areas, done: areas, leg: { kind: 'area', area: areas.at(-1)! } }, 'road'))
    const pair = at.breach.prowl![0]!.pack, shot = (dead: boolean): BreachAct => ({ ...at, breach: { ...at.breach, prowl: at.breach.prowl!.map((m) => (m.pack === pair ? { ...m, knows: 'coming' as const } : m)), actors: at.breach.actors.map((a) => (a.pack === pair && dead ? { ...a, mode: 'dead' as const } : a)) } })
    const heard = (act: BreachAct): boolean => { for (let i = 0; i < 30 * TICK_HZ; i++) { act = step(act); if (breachView(act, []).moments!.some((m) => m.key.startsWith('tide:call'))) return true } return false }
    expect(nothingAfterHim(shot(false).breach), 'while it lives and comes').toBe(false)
    expect(heard(shot(true))).toBe(true)
  }, 60_000)

  it('leads into the area he chose, later and worse, and from the last of them to the town with the opening\'s animal', () => {
    const to = road.level.road!.ends[2]!.to as Goal
    let act = nextLeg(isle, goneOut(road, to))
    expect(act.journey!.seen).toEqual(['landing', to])
    expect(act.level.rooms).toHaveLength(1)
    expect(act.level.lie!.length, 'some did not get away').toBeGreaterThan(0)
    const open = (a: BreachAct): number => a.level.animals.filter((x) => x.state === 'loose').length / Math.max(1, a.level.animals.length)
    expect(open(act)).toBeGreaterThan(0)
    expect(headedFor(act)).toBeNull()
    act = { ...act, journey: { ...act.journey!, done: act.journey!.areas.filter((a) => a !== to) } }
    const last = nextLeg(isle, goneOut(act))
    expect(last.level.road!.ends.map((e) => e.to)).toEqual([null, 'town'])
    expect(last.level.bigOne?.species).toBe(landing.level.bigOne?.species)
    // The town's wall runs from its gate to both ends of the ground (R339); and since 597 every gate before it stands in one.
    const wall = (a: BreachAct): number => a.level.geometry.colliders.filter((c) => c.id.startsWith('way:wall:')).length
    expect(Math.min(...[landing, road, act].map(wall))).toBeGreaterThan(8)
    expect(wall(last) * TOWN_WALL.bay + 2 * TOWN_WALL.gate).toBeGreaterThanOrEqual(ROAD_GROUND.max.z - ROAD_GROUND.min.z - TOWN_WALL.bay * 2)
    // R335 on this road alone: there it comes to meet him; in an area whose hall has sounded it goes on about its ground.
    const legs = (from: BreachAct): Set<string> => { let a = from; const seen = new Set<string>(); for (let i = 0; i < 40 * TICK_HZ; i++) { a = step(a); seen.add(a.breach.headline.hunt?.leg ?? a.breach.headline.phase) } return seen }
    expect([...legs(last)].some((l) => ['stands', 'comes'].includes(l)), 'on the last road it waits for him').toBe(true)
    const sounded = { ...landing, breach: { ...landing.breach, relaysOn: landing.breach.relaysOn.map(() => true) } }
    expect([...legs(sounded)].filter((l) => ['cuts', 'stands', 'comes', 'looks'].includes(l)), 'in an area it does not').toEqual([])
    // The morning is told of every area he was in.
    const card = { ending: 'escape', fates: [], hits: [], reloads: 0 } as unknown as Parameters<typeof morningsOf>[2]
    expect(morningsOf(isle, last.journey!, card).map((m) => m.area)).toEqual(['landing', to])
  }, 240_000)
})
