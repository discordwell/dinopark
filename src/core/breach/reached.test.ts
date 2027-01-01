/**
 * R436. Playtest far-11, 2026-12-27, sixty minutes into the night and killed on a road for the first time: "I am back at the HATCHERY's W gate: everything since then (raptors, the ring, the hut, the easel, the west road, about 6 min) is to be walked
 * again ... That a death costs six minutes of walking and not the place I died: hard."
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type BreachState, type Hit } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { RoadSpec } from '../../contract/journey.ts'
import { advanceBreach } from '../acts/breach.ts'
import { REACHED } from '../data/breach.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { openBetween } from '../ground/sight.ts'
import { openNear } from '../ground/ways.ts'
import { fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { HEIGHTS } from '../data/ground.ts'
import { PLAYER } from '../data/breach.ts'
import { metresOf, pointAlong } from '../journey/roadLine.ts'
import { roadNight } from '../journey/road.ts'
import { encodeNight, openNight } from '../keep/nightKeep.ts'
import { oneNight } from '../testing/oneNight.ts'
import { AT, ZONES } from '../testing/zonesThere.ts'
import { nightNow } from './begunAgain.ts'
import { nightLost } from './hits.ts'
import { gunRounds } from './ownHands.ts'

const from = oneNight('compact')
const specOf = (seed: number): RoadSpec => ({ seed, zones: ZONES, from: AT.stables, to: seed % 3 === 0 ? ['town'] : [AT.high, AT.hatchery], late: seed % 3, bad: [1, 1], hunters: ['velociraptor', 'dilophosaurus'], wild: 'triceratops', strays: [] })
/** Him on a road, come in at its gate. */
function road(seed: number): BreachAct {
  const laid = roadNight(specOf(seed), from), at = pointAlong(laid.level.road!.lines[0]!, 14).at
  const b: BreachState = { ...laid.breach, player: { ...laid.breach.player, at, feet: groundAt(laid.level, at), underground: null, inside: null } }
  return { ...laid, breach: { ...b, arrived: nightNow(b) } }
}
const step = (act: BreachAct): BreachAct => { const next = advanceBreach(act, IDLE_INPUT); if (!next.ok || next.state.act !== 'breach') throw new Error('no step'); return next.state }
/** Put down as near to a place as one can stand. */
function goTo(act: BreachAct, to: Vec2, metres = 4): BreachAct {
  const at = openNear(act.level, 'person', { ...to, y: groundAt(act.level, to) }, metres)!
  return { ...act, breach: { ...act.breach, player: { ...act.breach.player, at: { x: at.x, z: at.z }, feet: at.y } } }
}
/** Whoever hunts is far off meanwhile, so that nothing but what the test does happens to him. */
const calm = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => (a.mode === 'dead' ? a : { ...a, mode: 'home' as const })) } })
const visits = (act: BreachAct, to: Vec2, metres?: number): BreachAct => step(calm(goTo(act, to, metres)))
/** Killed there by the first hunter that lives. */
function dies(act: BreachAct, at: Vec2): BreachAct {
  const b = goTo(act, at, 8).breach, by = b.actors.find((a) => a.pack !== null && a.mode !== 'dead')!
  const hit = { tick: b.tick, by: by.id, cause: by.cause, takenBy: 'player', died: true } as unknown as Hit
  return { ...act, breach: nightLost({ ...b, hits: [...b.hits, hit] }, act.level) }
}
const along = (act: BreachAct, metres: number): Vec2 => pointAlong(act.level.road!.lines[0]!, metres).at
const camp = (act: BreachAct): Vec2 => act.level.finds![0]!.at

/** The seeds of roads with a camp a good way in, and room to fall beyond it. */
const seeds = Array.from({ length: 12 }, (_, i) => i + 1).filter((s) => (road(s).level.finds?.length ?? 0) > 0)

describe('R436: he wakes at the last thing he came to', () => {
  it('has roads to try it on', () => expect(seeds.length).toBeGreaterThan(3))

  it.each(seeds.slice(0, 6))('a camp by road %i: he stands before it and sees it, whole, and nothing that hunts is near', (seed) => {
    const start = road(seed), at = camp(start), there = visits(start, at)
    expect(there.breach.reached?.at(-1)?.what).toBe('camp')
    const line = start.level.road!.lines[0]!, far = Array.from({ length: Math.floor(metresOf(line) / 5) }, (_, i) => pointAlong(line, i * 5).at).filter((p) => distance(p, at) > 40 && distance(p, start.breach.player.at) > 40)[0]!
    const woke = dies({ ...there, breach: { ...there.breach, hurt: { at: there.breach.tick, by: 'fall' } } }, far), { player } = woke.breach, { level } = woke
    expect(distance(player.at, at)).toBeLessThan(9)
    expect(openBetween(level, player.at, at, 1)).toBe(true)
    // At walking height, in the middle of what he looks at.
    expect(Math.hypot(at.x - player.at.x, at.z - player.at.z) - (-(at.x - player.at.x) * Math.sin(player.yaw) - (at.z - player.at.z) * Math.cos(player.yaw))).toBeLessThan(0.01)
    expect(fitsAt(worldOf(level), player.at, player.feet!, PLAYER.radius, HEIGHTS.you.stand)).toBe(true)
    expect(woke.breach.hurt).toBeUndefined()
    const near = woke.breach.actors.filter((a) => a.pack !== null && a.mode !== 'dead').map((a) => distance(a.at, player.at))
    expect(Math.min(...near)).toBeGreaterThanOrEqual(REACHED.tooNear)
    // Those that killed him look for him, and not where he wakes.
    const looks = woke.breach.prowl!.filter((m) => m.knows === 'searching')
    for (const m of looks) for (const a of woke.breach.actors.filter((x) => x.pack === m.pack && x.mode !== 'dead')) expect(distance(a.at, player.at)).toBeGreaterThan(REACHED.off - 9)
  })

  it('with nothing new for a while a camp he only sees counts too, and he wakes where he saw it from', () => {
    const start = road(seeds[0]!), at = camp(start), { level } = start, metres = REACHED.near.camp * 1.6
    const from = Array.from({ length: 24 }, (_, i): Vec2 => ({ x: at.x + Math.cos((i * Math.PI) / 12) * metres, z: at.z + Math.sin((i * Math.PI) / 12) * metres })).find((p) => {
      const o = openNear(level, 'person', { ...p, y: groundAt(level, p) }, 1)
      return o !== null && openBetween(level, o, at, 1) && level.finds!.every((f) => distance(f.at, o) > REACHED.near.camp + 1)
    })!
    const sees = (tick: number): BreachAct => { const there = goTo(start, from, 1); return step(calm({ ...there, breach: { ...there.breach, tick: (tick - 1) as BreachState['tick'] } })) }
    const soon = sees(30 * 20), late = sees(30 * (REACHED.wide.at(-1)!.after + 15))
    expect(soon.breach.reached?.some((r) => r.what === 'camp') ?? false).toBe(false)
    const it = late.breach.reached?.at(-1)
    if (it?.what === 'camp') expect(distance(it.came, late.breach.player.at)).toBeLessThan(1)
    expect(it, 'something he sees from there').toBeDefined()
    const far = along(start, metresOf(level.road!.lines[0]!) * 0.9)
    expect(distance(dies(late, far).breach.player.at, it!.came)).toBeLessThan(9)
  })

  it('what he took there he has, what he took after it lies there again, and the one he shot before it stays where it fell', () => {
    const seed = seeds.find((s) => road(s).level.stations.length > 0)!
    const start = road(seed), shot = start.breach.actors.find((a) => a.pack !== null)!
    const had: BreachAct = { ...start, breach: { ...start.breach, actors: start.breach.actors.map((a) => (a.id === shot.id ? { ...a, mode: 'dead' as const } : a)), hands: { ...start.breach.hands!, loose: 3, taken: [0] } } }
    const there = visits(had, camp(had))
    const after: BreachAct = { ...there, breach: { ...there.breach, hands: { ...there.breach.hands!, loose: 9, taken: [0, 1] } } }
    const woke = dies(after, along(after, metresOf(after.level.road!.lines[0]!) * 0.9)).breach
    expect(woke.reached?.at(-1)?.what).toBe('camp')
    expect(woke.hands!.loose).toBe(3)
    expect(woke.hands!.taken).toEqual([0])
    expect(woke.actors[shot.id]!.mode).toBe('dead')
  })

  it('has six rounds at the least where his gate gave him so many, and no more than it did', () => {
    const start = road(seeds[0]!), dry = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, rounds: 0, hands: { ...act.breach.hands!, loose: 0, chambers: act.breach.hands!.chambers.map(() => 'empty' as const) } } })
    const line = metresOf(start.level.road!.lines[0]!), again = (act: BreachAct): BreachState => dies(visits(act, camp(act)), along(act, line * 0.9)).breach
    const armed = again(dry(start))
    expect(gunRounds(armed).revolver).toBe(6)
    expect(armed.hands!.chambers.filter((c) => c === 'live').length).toBe(6)
    const poor = dry(start)
    expect(gunRounds(again({ ...poor, breach: { ...poor.breach, arrived: nightNow(poor.breach) } })).revolver).toBe(0)
  })

  it('the gun in his hand is the one that has rounds, if either has (2027-01-01: the empty rifle in it and six in the revolver, and 484 seconds as one without a round)', () => {
    const start = road(seeds[0]!), line = start.level.road!.lines[0]!, far = pointAlong(line, 60).at
    const arms = (gun: 'rifle' | 'pistol', rounds: number, other: number | undefined): BreachAct => {
      const act = { ...start, breach: { ...start.breach, armed: true, rounds, hands: { ...start.breach.hands!, loose: 0 }, mapNight: { ...start.breach.mapNight!, gun, ...(other === undefined ? {} : { holstered: { gun: gun === 'rifle' ? 'pistol' as const : 'rifle' as const, rounds: other } }) } } }
      return { ...act, breach: { ...act.breach, arrived: nightNow(act.breach) } }
    }
    for (const [gun, rounds, other, has] of [['rifle', 0, 6, 'pistol'], ['pistol', 0, 3, 'rifle'], ['rifle', 2, 6, 'rifle'], ['pistol', 4, 0, 'pistol']] as const) {
      const woke = dies(arms(gun, rounds, other), far).breach
      expect(woke.mapNight!.gun, `${gun} with ${rounds}, the other with ${other}`).toBe(has)
      expect(woke.rounds).toBeGreaterThan(0)
      expect(gunRounds(woke).revolver + gunRounds(woke).rifle!).toBe(rounds + other)
    }
  })

  it('fallen within a few steps of it, or twice at one place, he wakes one thing further back, and in the end at the gate', () => {
    const seed = seeds.find((s) => { const f = road(s).level.finds!; return f.length > 1 && distance(f[0]!.at, f[1]!.at) > 70 })!, start = road(seed), [first, second] = start.level.finds!
    const both = visits(visits(start, first!.at), second!.at), fell = second!.at
    const near = dies(both, fell)
    expect(distance(near.breach.player.at, first!.at), 'killed at the second').toBeLessThan(9)
    // On from the first to where he fell, and there again.
    const twice = dies(near, fell)
    expect(distance(twice.breach.player.at, start.breach.player.at), 'and there again').toBeLessThan(1)
    expect(twice.breach.reached).toBeUndefined()
    // Another place: at the first as before.
    const line = start.level.road!.lines[0]!, other = Array.from({ length: Math.floor(metresOf(line) / 5) }, (_, i) => pointAlong(line, i * 5).at).find((p) => distance(p, fell) > REACHED.same + 15 && distance(p, first!.at) > 45)!
    expect(distance(dies(near, other).breach.player.at, first!.at)).toBeLessThan(9)
  })

  it('goes with a night that is left and opened again, on the ground it was left on and on new; one from before it wakes at its gate', () => {
    const start = road(seeds[0]!), there = visits(start, camp(start)), far = along(start, metresOf(start.level.road!.lines[0]!) * 0.9)
    const left = goTo(there, far, 8), text = encodeNight({ ...left, ground: start.ground! }, 0), old = encodeNight({ ...left, ground: 'as it was' }, 0)
    for (const opened of [openNight(text, start)!, openNight(old, start)!]) expect(distance(dies(opened, far).breach.player.at, camp(start))).toBeLessThan(9)
    const { reached: _r, ...before } = left.breach
    const opened = openNight(encodeNight({ ...left, breach: before, ground: start.ground! }, 0), start)!
    expect(distance(dies(opened, far).breach.player.at, start.breach.player.at)).toBeLessThan(1)
  })
})
