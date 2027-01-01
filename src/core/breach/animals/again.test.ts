/** The same ones come again (R431): where he owns too few nobody is made up for him, and whom he left behind he meets again farther on, on its own feet; "I own one Basil: where do the others come from?" (day-6). */
import { beforeAll, describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import type { PairMind } from '../../../contract/prowl.ts'
import { advanceBreach } from '../../acts/breach.ts'
import type { Isle } from '../../areas/state.ts'
import { AGAIN } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { PASSES } from '../../data/stirs.ts'
import { distance, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { clear } from '../../ground/sight.ts'
import { HUNTER, openNear, wayBetween, wayInSteps } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { NOWHERE } from '../../journey/byRoad.ts'
import { hadAfter } from '../../journey/hunters.ts'
import { cutJourney, layLeg, layingOf, legAfter, onToLeg, stepInto } from '../../journey/legs.ts'
import { atTheDoor } from '../../testing/cut.ts'
import { withAnimals } from '../../testing/zonesThere.ts'
import { withOneNight } from '../oneNight.ts'
import { nightLost } from '../hits.ts'
import { inTheLight } from '../wayLamps.ts'
import { sameOnes } from './again.ts'
import { bringsNear, setLooking } from './prowl.ts'
import { roundOf, yawOf } from './prowlRounds.ts'
import { whoIs } from './spawn.ts'

/** The landing of an island's night, he armed and out in the crossing, as from the guard post; nobody large about him. */
function landed(i: Isle): BreachAct {
  const cut = cutJourney(i)!, laid = { ...withOneNight(atTheDoor(cut.act), { built: cut.built, how: layingOf(i, cut.act.journey!) }), journey: cut.act.journey! }
  return onToLeg(i, laid, 0)
}
/**
 * Laid by hand and not looked for among a scripted player's: those had it on one or two of twenty-four, on others each time the players changed, and none in the end (2026-12-29). Six hunters, none of the landing's own: of
 * those that come over to it two crested ones walk alone and so does a raptor, most of its places stay open, and all three walk the road after it as well.
 */
const isle: Isle = withAnimals({
  landing: ['gallimimus', 'gallimimus', 'triceratops', 'gallimimus', 'gallimimus'], stables: ['velociraptor', 'dilophosaurus', 'gallimimus'],
  safari: ['dilophosaurus', 'velociraptor', 'dilophosaurus'], aviary: ['velociraptor', 'gallimimus'],
})
let landing: BreachAct
beforeAll(() => {
  landing = landed(isle)
  expect(landing.level.prowl!.open!.length, 'places that stay open').toBeGreaterThan(3)
  expect(twoAlone(landing), 'two of a kind that walk alone').toBeDefined()
  expect(alone(landing).map(({ a }) => a.kind), 'and a raptor that does').toContain('velociraptor')
}, 300_000)
/** Those of the free ones that walk with nobody, each with its mind; and two of them of one kind. */
const alone = (act: BreachAct): readonly { readonly m: PairMind; readonly a: Actor }[] => freeOnes(act).flatMap((m) => { const own = act.breach.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead'); return own.length === 1 ? [{ m, a: own[0]! }] : [] })
const twoAlone = (act: BreachAct): readonly [ReturnType<typeof alone>[number], ReturnType<typeof alone>[number]] | undefined => alone(act).flatMap((x, i, all) => all.slice(i + 1).filter((y) => y.a.kind === x.a.kind).map((y) => [x, y] as const))[0]

const nameOf = (act: BreachAct, a: Actor): string | undefined => { const h = whoIs(act.level, a); return h == null ? undefined : h.name ?? `${h.area}${h.home}:${a.id}` }
/** The free pairs of a ground: those out of doors, with a round. */
const freeOnes = ({ level, breach }: BreachAct): readonly PairMind[] => breach.prowl!.filter((m) => roundOf(level, m)!.pen === undefined && breach.actors.some((a) => a.pack === m.pack && a.mode !== 'dead'))
/** One second after another with his hands still; what `each` tick shows. Nothing bites him: he stands in a hut. */
function idle(from: BreachAct, seconds: number, each: (act: BreachAct, was: BreachAct) => void, turns: (act: BreachAct) => number = () => 0): BreachAct {
  let act = from
  for (let i = 0; i < seconds * TICK_HZ; i++) {
    const next = advanceBreach(act, { ...IDLE_INPUT, yawDelta: turns(act) })
    if (!next.ok || next.state.act !== 'breach') throw new Error('it ended')
    each(next.state, act)
    act = next.state
  }
  return act
}

describe('a night on an island with too few', () => {
  it('has each of his once, nobody else, and the other places open', () => {
    let act = landing
    for (let leg = 0; ; leg++) {
      const out = act.breach.actors.filter((a) => a.pack !== null && a.kind !== 'compy'), names = out.map((a) => nameOf(act, a))
      expect(names.every((n) => n !== undefined), `leg ${leg}: each is one of his`).toBe(true)
      expect(new Set(names).size, `leg ${leg}: and each is there once`).toBe(names.length)
      expect(act.level.packs.every((p) => p.species === 'compy' || (p.who!.length === p.count && p.count > 0))).toBe(true)
      if (leg === 0) expect(act.level.prowl!.open!.length).toBeGreaterThan(3)
      // A hatch that names who keeps it has it on the ground.
      for (const h of act.level.rooms?.flatMap((r) => r.pens) ?? []) if (h.keeps?.pack != null) expect(act.level.packs.some((p) => p.id === h.keeps!.pack)).toBe(true)
      if (leg === 2) break
      act = onToLeg(isle, act, 1)
    }
  }, 300_000)

  it('has one he left behind go on to a place ahead of him, on its feet, wide of him, and take up the round there', () => {
    const { level, breach: b } = landing, gate = level.way!.town.gate.at
    // It is by him, and he is off from there to where the night goes: it stands as far behind him as it was left.
    const m = freeOnes(landing).find((x) => roundOf(level, x)!.habit === 'rounds')!, home = roundOf(level, m)!.home
    const you = level.prowl!.open!.map((r) => r.home).filter((p) => distance(p, home) > 130).sort((p, q) => distance(p, gate) - distance(q, gate)).at(-1)!
    const start: BreachAct = { ...landing, breach: { ...b, tick: tickOf(600), player: { ...b.player, at: { x: you.x, z: you.z }, feet: you.y, inside: null, underground: null }, actors: b.actors.map((a) => (a.pack === null ? { ...a, mode: 'dead' as const } : a)), headline: { ...b.headline, phase: 'away' } } }
    let sets: { readonly on: number; readonly tick: number; readonly from: Actor; readonly pack: number } | undefined, fastest = 0, arrived = false
    idle(start, 110, ({ breach: now }, { breach: was }) => {
      now.actors.forEach((a, k) => { if (a.pack !== null && a.mode === 'prowl' && was.prowl!.find((x) => x.pack === a.pack)?.visits !== undefined) fastest = Math.max(fastest, distance(a.at, was.actors[k]!.at)) })
      const went = now.prowl!.find((x) => x.on !== undefined)
      if (sets === undefined && went !== undefined) {
        const from = now.actors.find((a) => a.pack === went.pack)!
        expect(distance(from.at, now.player.at)).toBeGreaterThan(AGAIN.hears)
        sets = { on: went.on as number, tick: now.tick as number, from, pack: went.pack as number }
      }
      const it_ = sets === undefined ? undefined : now.prowl!.find((x) => (x.pack as number) === sets!.pack)!
      if (it_ === undefined || arrived || (it_.on as number) !== sets!.on) return
      const round = roundOf(level, it_)!, first = now.actors.find((a) => a.pack === it_.pack)!
      if (distance(round.places[0]!.at, first.at) < 2) {
        arrived = true
        // No sooner than it can be there.
        expect(((now.tick as number) - sets!.tick) / TICK_HZ).toBeGreaterThanOrEqual((distance(sets!.from.at, first.at) - 3) / PASSES.hurryPace)
      }
    })
    expect(sets, 'somebody sets off').toBeDefined()
    expect(arrived, 'and is there').toBe(true)
    expect(fastest, 'on its feet').toBeLessThan((PASSES.hurryPace * 1.5) / TICK_HZ)
  }, 300_000)
})

describe('the same one, that has had him before', () => {
  /** One of his alone, `metres` before him on open ground and looking at him, all else gone; what it has had of him, and what his hands are at. */
  function stage(metres: number, mind: Partial<PairMind> = {}, hands: Partial<NonNullable<BreachState['hands']>> = {}): BreachAct {
    const { level, breach: b } = landing, { m } = alone(landing).find(({ a }) => a.kind === 'velociraptor')!, spot = (p: Vec2): Spot => ({ ...p, y: groundAt(level, p) })
    for (const { home } of [...level.prowl!.open!, ...level.prowl!.rounds]) for (let k = 0; k < 16; k++) {
      const yaw = (k * Math.PI) / 8, p = { x: home.x - Math.sin(yaw) * metres, z: home.z - Math.cos(yaw) * metres }, you = openNear(level, 'person', home, 1), it_ = openNear(level, 'small', spot(p), 1)
      if (you === null || it_ === null || Math.abs(you.y - it_.y) > 0.4 || !clear(level, { ...you, y: you.y + 1.6 }, { ...it_, y: it_.y + 1.2 }) || !clear(level, { ...you, y: you.y + 0.9 }, { ...it_, y: it_.y + 0.9 }) || inTheLight(level, landing.park, b, { ...you, y: you.y + 1.6 }, tickOf(3000))) continue
      const actors = b.actors.map((a): Actor => (a.pack !== m.pack ? { ...a, mode: 'dead', at: NOWHERE } : { ...a, at: { x: it_.x, z: it_.z }, feet: it_.y, facing: yawOf(it_, you), mode: 'prowl', prowl: { does: 'listens', since: tickOf(2990) } }))
      const prowl = b.prowl!.map((x): PairMind => (x.pack !== m.pack ? x : { pack: x.pack, along: x.along, sure: 0, knows: 'unaware', since: tickOf(2990), stands: { place: 0, until: tickOf(9000) }, ...mind }))
      return { ...landing, breach: { ...b, tick: tickOf(3000), actors, prowl, headline: { ...b.headline, phase: 'away' }, trail: [{ seq: 0, at: { x: you.x, z: you.z } }], hands: { ...b.hands!, lamp: { on: false, at: tickOf(0), told: true }, ...hands }, player: { ...b.player, at: { x: you.x, z: you.z }, feet: you.y, yaw: yawOf(you, it_), stance: 'walk', inside: null, underground: null } } }
    }
    throw new Error('no open ground')
  }
  const its = (act: BreachAct): { readonly m: PairMind; readonly a: Actor; readonly d: number } => { const a = act.breach.actors.find((x) => x.pack !== null && x.mode !== 'dead')!; return { a, m: act.breach.prowl!.find((x) => x.pack === a.pack)!, d: distance(a.at, act.breach.player.at) } }

  it('notices him from a third farther off, and no other does', () => {
    const notices = (metres: number, mind?: Partial<PairMind>): boolean => { let seen = false; idle(stage(metres, mind), 0.5, (act) => { seen ||= its(act).m.sure > 0 }); return seen }
    // He stands in the dark: any other sees him no farther than 21 m. In these moments it comes some two metres nearer on its way.
    expect([notices(24.5), notices(24.5, { had: 1 }), notices(31, { had: 1 })]).toEqual([false, true, false])
  }, 300_000)

  it('goes about behind him while he looks round for it, heard, and comes as he has his hands full, or has not looked round for a while', () => {
    const near = { knows: 'searching' as const, sure: 0.9, until: tickOf(9000) }
    let rung = 0, nearest = Infinity, bit = 0
    // Every second and a half he turns to where it is.
    const told = new Set<string>(), after = idle(stage(11, near), 14, (act, was) => { const n = its(act); if (n.m.ends?.how === 'rings') rung++; nearest = Math.min(nearest, n.d); if (act.breach.hurt !== was.breach.hurt) bit++; told.add(n.m.knows) }, (act) => ((act.breach.tick as number) % 45 === 0 ? yawOf(act.breach.player.at, its(act).a.at) - act.breach.player.yaw : 0))
    expect(rung / TICK_HZ).toBeGreaterThan(9)
    expect([told.has('coming'), bit]).toEqual([false, 0])
    expect(nearest).toBeGreaterThan(AGAIN.rings.upon)
    expect(distance(its(after).a.at, its(stage(11, near)).a.at)).toBeGreaterThan(3)
    // Not looked round to it comes, and from behind.
    let behind = -1
    idle(stage(11, near), 25, (act) => { const n = its(act); if (behind < 0 && n.m.knows === 'coming') behind = Math.abs(Math.atan2(Math.sin(act.breach.player.yaw - yawOf(act.breach.player.at, n.a.at)), Math.cos(act.breach.player.yaw - yawOf(act.breach.player.at, n.a.at)))) })
    expect(behind).toBeGreaterThan((AGAIN.rings.picture * Math.PI) / 180)
    // His gun open in his hands: that is its moment.
    let came = -1
    idle(stage(11, near, { open: 1 }), 4, (act) => { if (came < 0 && its(act).m.knows === 'coming') came = act.breach.tick as number })
    expect(came).toBeGreaterThan(0)
  }, 300_000)

  it('breaks off as he turns to it, and is there again', () => {
    const start = stage(11, { knows: 'searching', sure: 0.9, until: tickOf(9000) }), told: string[] = []
    // He walks on and does not look round, until it comes; then he turns to it.
    idle(start, 22, (act) => { const { m } = its(act), what = m.knows === 'ending' ? m.ends!.how : m.knows; if (told.at(-1) !== what) told.push(what); }, (act) => (its(act).m.knows === 'coming' && its(act).d > AGAIN.rings.breaks ? yawOf(act.breach.player.at, its(act).a.at) - act.breach.player.yaw : 0))
    const first = told.indexOf('coming')
    expect(first).toBeGreaterThan(0)
    expect(told[first + 1]).toBe('rings')
  }, 300_000)

  it('has it written down, as a number, that he got away, and it looks for him longer', () => {
    let had = 0, long: readonly number[] = []
    for (const mind of [{}, { had: 1 }]) {
      const s = stage(11, { ...mind, knows: 'searching', sure: 0.5, hadYou: tickOf(2990), until: tickOf(3001), senser: undefined as never })
      const act: BreachAct = { ...s, breach: { ...s.breach, player: { ...s.breach.player, at: { x: s.breach.player.at.x + 400, z: s.breach.player.at.z } } } }
      idle(act, 1, (now) => { had = Math.max(had, its(now).m.had ?? 0) })
      const heard = stage(24, mind), hunts = { ...heard, breach: { ...heard.breach, player: { ...heard.breach.player, stance: 'walk' as const } } }
      let until = 0
      idle({ ...hunts, breach: { ...hunts.breach, prowl: setLooking(landing.level, hunts.breach.prowl!, its(hunts).a.pack!, hunts.breach.player.at, [its(hunts).a], hunts.breach.tick, []) } }, 0.1, (now) => { until = ((its(now).m.until ?? 0) as number) - (now.breach.tick as number) })
      long = [...long, until]
    }
    expect(had).toBe(2)
    expect(long[1]! - long[0]!).toBeGreaterThan((AGAIN.learnt.longer - 1) * 20 * TICK_HZ)
  }, 300_000)
})

it('looks for a way a little each tick and finds the one it would have found at once', () => {
  const { level } = landing, places = level.prowl!.open!.map((r) => r.places[0]!.at), him = places[1]!, near = places.flatMap((from, i) => places.slice(i + 1).flatMap((to) => (distance(from, to) < AGAIN.hop ? [{ from, to }] : []))).slice(0, 10), by = (p: Vec2): number => (distance(p, him) < 37 ? 30 : 0), gait = HUNTER('velociraptor', true)
  let there = 0
  for (const { from, to } of near) {
    const whole = wayBetween(level, gait, from, to, 14000, by), job = wayInSteps(level, gait, from, to, 14000, by)
    let way = job(100), ticks = 1
    // Others are looked for in between.
    for (; way === undefined; ticks++) { wayBetween(level, gait, him, to, 500); way = job(100) }
    expect(way).toEqual(whole)
    expect(job(100)).toEqual(whole)
    if (whole?.there === true && ticks > 3) there++
  }
  expect(there).toBeGreaterThan(0)
}, 300_000)

/** Two nights in one thread are only a tool's (tools/play/leftSame.ts), and there a search was carried on over what the other had written: its steps led round in a ring, and it filled a list till that burst (2027-01-01). */
it('looks for a way beside another that is looked for a little at a time, and each finds its own', () => {
  const { level } = landing, places = level.prowl!.open!.map((r) => r.places[0]!.at), by = (): number => 0, gait = HUNTER('velociraptor', true)
  const pairs = places.flatMap((from, i) => places.slice(i + 1).flatMap((to) => (distance(from, to) < AGAIN.hop ? [{ from, to }] : []))).slice(0, 6)
  const whole = pairs.map(({ from, to }) => wayBetween(level, gait, from, to, 14000, by)), jobs = pairs.map(({ from, to }) => wayInSteps(level, gait, from, to, 14000, by))
  // All were begun before one was over.
  jobs.forEach((job) => job(100))
  expect(jobs.map((job) => job(Infinity))).toEqual(whole)
}, 300_000)

it('has two that are alone find each other, and each is who it was', () => {
  const { level, breach: b } = landing, kinds = twoAlone(landing)!, one = kinds.find((x) => roundOf(level, x.m)!.ring.length > 0)!, two = kinds.find((x) => x !== one)!
  const names = [one, two].map(({ a }) => nameOf(landing, a)), by = roundOf(level, one.m)!.ring[0]!, far = level.prowl!.open!.map((r) => r.home).sort((p, q) => distance(q, by) - distance(p, by))[0]!
  const start: BreachAct = { ...landing, breach: { ...b, tick: tickOf(900), headline: { ...b.headline, phase: 'away' }, player: { ...b.player, at: { x: far.x, z: far.z }, feet: far.y, inside: null, underground: null }, actors: b.actors.map((a): Actor => (a.pack === null ? { ...a, mode: 'dead' } : a.id === two.a.id ? { ...a, kind: one.a.kind, at: { x: by.x + 2, z: by.z }, feet: by.y } : a.id === one.a.id ? { ...a, at: { x: by.x, z: by.z }, feet: by.y } : a)) } }
  // Alone from the first, they stay so.
  expect(idle(start, 6, () => {}).breach.actors.every((a) => a.own === undefined)).toBe(true)
  const widowed: BreachAct = { ...start, level: { ...level, packs: level.packs.map((p) => (p.id === one.a.pack || p.id === two.a.pack ? { ...p, count: 2 } : p)) } }
  const act = { ...idle(widowed, 6, () => {}), level }, both = [one, two].map(({ a }) => act.breach.actors.find((x) => x.id === a.id)!)
  expect(both[0]!.pack).toBe(both[1]!.pack)
  expect(both.map((a) => nameOf(act, a))).toEqual(names)
  // One of them falls: it is that one that fell, and not the one whose pair it was.
  const goes = both.find((a) => a.own !== undefined)!, had = hadAfter(act.journey!.hunters!, level, { ...act.breach, actors: act.breach.actors.map((a) => (a.id === goes.id ? { ...a, mode: 'dead' as const } : a)) }, 0), h = whoIs(level, goes)!
  expect(had.fell).toEqual([{ area: h.area, home: h.home, n: 1 }])
}, 300_000)

it('sends whoever has lost its other to one that has lost its own before it goes round him, and only then', () => {
  const { level, breach: b } = landing, [one, two] = twoAlone(landing)!.map(({ a }) => a), pairs = { ...level, packs: level.packs.map((p) => (p.id === one!.pack || p.id === two!.pack ? { ...p, count: 2 } : p)) }
  const at = (kind: Actor['kind'], far: number): BreachState => ({ ...b, actors: b.actors.map((a): Actor => (a.id === two!.id ? { ...a, kind, at: { x: one!.at.x + far, z: one!.at.z } } : a)) })
  expect([...sameOnes(pairs, at(one!.kind, 40)).seekers].sort()).toEqual([one!.pack, two!.pack].sort())
  // Too far off, of another kind, or alone from the first: there is nobody for it to go to.
  expect(sameOnes(pairs, at(one!.kind, AGAIN.twos.from + 20)).seekers.size).toBe(0)
  expect(sameOnes(pairs, at(one!.kind === 'velociraptor' ? 'dilophosaurus' : 'velociraptor', 40)).seekers.size).toBe(0)
  expect(sameOnes(level, at(one!.kind, 40)).seekers.size).toBe(0)
}, 300_000)

it('lets him by the second time the same one had him on a ground, and not the first', () => {
  const { breach: b, level } = landing, by = b.actors.find((a) => a.pack === freeOnes(landing)[0]!.pack)!, tick = tickOf(5000)
  const died = (lostNights: readonly number[]): BreachState => ({ ...b, tick, lostNights: lostNights.map(tickOf), prowl: b.prowl!.map((m) => ({ ...m, about: tick })), hits: [...b.hits, { tick, takenBy: 'player', died: true, by: by.id, cause: { kind: 'scatter' } } as unknown as BreachState['hits'][number]] })
  const lets = (s: BreachState): readonly number[] => nightLost(s, level).actors.filter((a) => a.pack !== null).map((a) => Math.min(0, a.standoff ?? 0))
  // The first time, and where he had only fallen on the leg before (its ticks are below nothing here), all are as they were.
  expect(Math.min(...lets(died([]))), 'the first time').toBe(0)
  expect(Math.min(...lets(died([-900]))), 'the first time on this ground').toBe(0)
  const again = nightLost(died([2000]), level)
  expect(again.actors.filter((a) => (a.standoff ?? 0) < 0).map((a) => a.pack)).toEqual(b.actors.filter((a) => a.pack === by.pack).map((a) => a.pack))
  expect(again.actors.find((a) => a.id === by.id)!.standoff).toBe(-AGAIN.fillSeconds)
}, 300_000)

it('has none run over him in the tunnel that cannot have come there (R384): not one he had by him just now, far off', () => {
  const { level, breach: b } = landing, tick = tickOf(600 * TICK_HZ), far = level.prowl!.open!.map((r) => r.home).find((p) => freeOnes(landing).every((m) => distance(p, b.actors.find((a) => a.pack === m.pack)!.at) > 90))!
  const over = (about: number) => bringsNear(level, { ...b, tick, prowl: b.prowl!.map((m) => ({ ...m, about: tickOf(about) })) }, far, 40, 30)
  expect(over(tick as number)).toBeNull()
  const came = over(0)!, one = came.state.actors.find((a) => a.pack === came.pack)!
  expect(distance(one.at, far)).toBeLessThan(45)
}, 300_000)

describe('from one leg to the next', () => {
  let laid: BreachAct, both: readonly Actor[]
  beforeAll(() => {
    const { level, breach: b } = landing
    // As the road was laid each of his was alive and well.
    laid = layLeg(isle, legAfter(isle, { ...landing.journey!, done: ['landing'], hunters: hadAfter(landing.journey!.hunters!, level, b, 0) }, 'road'))
    // One of each pair that walks on the landing, has a name and is on that road too.
    both = freeOnes(landing).flatMap((m) => b.actors.filter((a) => a.pack === m.pack && a.mode !== 'dead' && whoIs(level, a)?.name !== undefined && one(laid, nameOf(landing, a)!) !== undefined).slice(0, 1))
    expect(both.length, 'two of his that walk both').toBeGreaterThan(1)
  }, 300_000)
  /** The landing as he goes through its gate, `with` something done to it since the road was laid, and the road as he steps on to it. */
  function on(with_: (b: BreachState) => Partial<BreachState>): { readonly road: BreachAct; readonly left: BreachAct } {
    const { level, breach: b } = landing, gate = level.way!.town.gate.at, tick = tickOf(400 * TICK_HZ)
    const at = { ...b, tick, player: { ...b.player, at: gate, inside: null, underground: null } }, left: BreachAct = { ...landing, breach: { ...at, ...with_(at) } }
    const journey = { ...left.journey!, done: ['landing' as const], hunters: hadAfter(left.journey!.hunters!, level, left.breach, 0), through: { to: 'road' as const, at: tick } }
    return { left, road: stepInto({ ...left, journey }, laid) }
  }
  const one = (act: BreachAct, name: string): Actor | undefined => act.breach.actors.find((a) => a.pack !== null && nameOf(act, a) === name)

  it('has nobody there who fell since that was laid, and whoever was hurt with its hurt and what it knows of him', () => {
    const [falls, bleeds] = both, { road } = on((b) => ({
      actors: b.actors.map((a) => (a.id === falls!.id ? { ...a, mode: 'dead' as const } : a.id === bleeds!.id ? { ...a, grazed: { where: 'left' as const, at: tickOf(200), times: 1, drops: [a.at] } } : a)),
      prowl: b.prowl!.map((m) => (m.pack === bleeds!.pack ? { ...m, his: { times: 2, hurt: true as const }, about: tickOf(100) } : m)),
    }))
    const [fell, hurt] = both.slice(0, 2).map((a) => one(road, nameOf(landing, a)!))
    expect(fell).toMatchObject({ mode: 'dead', at: NOWHERE, gone: {} })
    expect(hurt?.grazed).toMatchObject({ where: 'left', times: 1, drops: [] })
    expect(hurt?.grazed?.away).toBeUndefined()
    expect(road.breach.prowl!.find((m) => m.pack === hurt!.pack)!.his).toMatchObject({ times: 2, hurt: true })
    // And it is not counted twice as fallen, nor as one that was on this road.
    const after = hadAfter(road.journey!.hunters!, road.level, road.breach, 1), h = whoIs(road.level, fell!)!
    expect(after.fell.find((f) => f.area === h.area && f.home === h.home)!.n).toBe(1)
    expect(after.came.find((f) => f.area === h.area && f.home === h.home)!.leg).toBe(0)
  }, 300_000)

  it('has one that was after him at the gate come once it can be there, and never before his eyes', () => {
    const [after] = both, { road } = on((b) => ({ prowl: b.prowl!.map((m) => ({ ...m, about: m.pack === after!.pack ? b.tick : tickOf(10) })), actors: b.actors.map((a) => (a.pack === after!.pack ? { ...a, at: { x: b.player.at.x + 6, z: b.player.at.z } } : a)) }))
    const name = nameOf(landing, both[0]!)!, late = one(road, name)!
    // Some have a round of places, others lie in one.
    const { places, home } = roundOf(road.level, late.pack)!, from = road.level.road!.ends[0]!.at, metres = Math.min(...[home, ...places.map((p) => p.at)].map((p) => distance(p, from)))
    expect(late.gone!.until! / TICK_HZ).toBeGreaterThan((metres - 40) / PASSES.hurryPace)
    // Whoever he had not seen since the first minutes is there.
    expect(road.breach.actors.some((a) => a.pack !== null && a.gone === undefined && nameOf(road, a) !== name)).toBe(true)
    let came: { readonly tick: number; readonly metres: number } | undefined
    idle(road, late.gone!.until! / TICK_HZ + 12, (act) => { const a = one(act, name)!; if (came === undefined && a.gone === undefined) came = { tick: act.breach.tick as number, metres: distance(a.at, act.breach.player.at) } })
    expect(came!.tick).toBeGreaterThanOrEqual(late.gone!.until!)
    expect(came!.metres).toBeGreaterThan(AGAIN.comes - 1)
  }, 300_000)

  it('leaves a night begun before it as it was', () => {
    const { heads: _h, ...before } = landing.journey!.hunters!, { heads: _g, ...had } = (landing.journey!.leg as { had: typeof before & { heads: unknown } }).had, old = { ...landing.journey!, hunters: before, leg: { kind: 'area' as const, area: 'landing' as const, had } }
    const { level } = layLeg(isle, old)
    expect(level.prowl!.open).toBeUndefined()
    expect(level.packs.some((p) => p.who?.includes(null))).toBe(true)
  }, 300_000)
})
