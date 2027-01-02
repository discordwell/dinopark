/**
 * R430 (playtest day-6, 2026-12-27, in a jeep whose battery was flat, two heads in at its door: "I took my hands off everything and sat still. It pulled me out ... I had no way to know what to do in a dead car"):
 * in a car that does not go he can pull the door to, and who sits still behind it is looked for and not found, by whatever lives there; who does what gives him away is.
 */
import { describe, expect, it } from 'vitest'
import type { FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { JeepEvent } from '../../contract/journey.ts'
import { SHUT_CAR as S } from '../data/shutCar.ts'
import { JEEP } from '../data/journey.ts'
import { onJeep } from './jeep.ts'
import { doorShare } from './shutCar.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, sub } from '../geom/vec2.ts'
import { usableOf } from '../breach/usable.ts'
import { atItsWheel, deadCarOf, inDeadCar, sitting, type DeadCar } from '../testing/deadCar.ts'

const heard = (events: readonly GameEvent[]): readonly JeepEvent['what'][] => events.flatMap((e) => (e.kind === 'jeep' ? [e.what] : []))
const bitten = (events: readonly GameEvent[]): number => events.filter((e) => e.kind === 'hurt' || e.kind === 'hit').length
/** He draws the door to from the first third of a second on. */
const draws = (t: number): Partial<FirstPersonInput> => (t > 9 && t < 60 ? { use: true } : {})
const atGlass = (a: BreachAct): number => deadCarOf(a).looks?.gone ?? -1
/** Plays till `ok`, or for so many seconds. */
function till(act: BreachAct, seconds: number, does: (t: number, a: BreachAct) => Partial<FirstPersonInput>, ok: (a: BreachAct) => boolean): ReturnType<typeof sitting> {
  const events: GameEvent[] = []
  for (let t = 0; t < seconds * TICK_HZ; t++) {
    const r = sitting(act, 1, () => does(t, act))
    events.push(...r.events)
    act = r.act
    if (r.ended || ok(act)) return { act, events, ended: r.ended }
  }
  return { act, events, ended: false }
}
/** Up to the moment one of them is at his window with its nose on it. */
const looked = (of: DeadCar, seconds = 5): BreachAct => { const r = till(inDeadCar(of), 40, draws, (a) => atGlass(a) >= seconds); expect(atGlass(r.act), 'one is at the glass').toBeGreaterThanOrEqual(seconds); return r.act }
const two = { seed: 1, pair: { knows: 'coming', metres: 18 } } as const satisfies DeadCar

describe('behind the shut door of a car that does not go (R430)', () => {
  // Both kinds, a flat battery and one that has stopped for good, one of them or two, after him already or only looking about; and the large one of that road close by.
  it.each(Array.from({ length: 20 }, (_, i) => i + 1))('who sits still is looked for and not found: night %i', (seed) => {
    // Twenty nights on four roads: the night's own chance goes by the tick. (On twenty roads of their own as well, 2026-12-27.)
    const of: DeadCar = {
      seed: 1 + (seed >> 1) % 4, tick: 6000 + 37 * seed, hunters: seed % 2 === 0 ? 'dilophosaurus' : 'velociraptor', how: seed % 4 < 2 ? 'flat' : 'stopped', large: seed % 3 === 0 ? 17 : undefined,
      pair: { knows: seed % 5 === 0 ? 'searching' : 'coming', metres: seed % 5 === 0 ? 11 : 16 + (seed % 4) * 4, n: seed % 6 === 0 ? 1 : 2 },
    }
    let came = false
    const r = till(inDeadCar(of), 60, draws, (a) => { came ||= atGlass(a) >= 0; return came && deadCarOf(a).looks === undefined })
    expect(came, 'they came up to it').toBe(true)
    expect(deadCarOf(r.act).looks, 'and have had enough').toBeUndefined()
    expect([bitten(r.events), r.ended, r.act.breach.hurt]).toEqual([0, false, undefined])
    expect(heard(r.events)).toEqual(expect.arrayContaining(['clicks', 'fogs', 'claws', ...(of.pair!.n === 1 ? [] : ['mounts', 'dismounts'] as const)]))
    expect(heard(r.events)).not.toContain('cracks')
  }, 120_000)

  // The first car of a night, with what ran beside it: they are at it after fourteen seconds, three pairs of them, and strike its lamps out.
  it.each([3, 4, 5])('who stays sitting still where his drive ends is not found either: road %i', (seed) => {
    const driven = atItsWheel(seed), end = till(driven, 120, (t, a) => (deadCarOf(a).runs || t % 40 < 20 ? { moveZ: 1 } : {}), (a) => deadCarOf(a).dead !== undefined).act
    expect(deadCarOf(end).dead).toBeDefined()
    let came = false
    const r = till(end, 130, () => ({}), (a) => { came ||= atGlass(a) >= 0; return false })
    expect([came, bitten(r.events), r.ended, deadCarOf(r.act).broken]).toEqual([true, 0, false, undefined])
  }, 240_000)

  // Newcomer C, 2027-01-02: one on his right, and less than a second later it was at the window on his left: straight through the shut car he sat in.
  it.each(['velociraptor', 'dilophosaurus'] as const)('one that has found him goes round the car to his window and not through it: %s', (hunters) => {
    let worst = Infinity
    for (const [ahead, right] of [[0, 5], [-1, 4], [1.5, 6]] as const) {
      const from = inDeadCar({ seed: 1, hunters, door: 'shut', pair: { knows: 'coming', metres: 9 } }), n = deadCarOf(from), pack = from.breach.prowl!.find((m) => m.knows === 'coming')!.pack
      const beside: BreachAct = { ...from, breach: { ...from.breach, actors: from.breach.actors.map((a, i) => (a.pack === pack && a.mode !== 'dead' ? { ...a, at: onJeep(n, { ahead: ahead + (i % 2) * 1.5, right }) } : a)) } }
      // His gun comes up as they look: they have him.
      let found = false
      till(beside, 6, (_, a) => (deadCarOf(a).looks === undefined ? {} : { aim: true, fire: true }), ({ breach: b }) => {
        found ||= b.jeeps![0]!.looks?.found !== undefined
        for (const a of b.actors) if (a.pack === pack && a.mode !== 'dead' && (a.feet ?? 0) < (from.breach.player.feet ?? 0) + 0.5) { const d = sub(a.at, n.at), f = { x: -Math.sin(n.yaw), z: -Math.cos(n.yaw) }; worst = Math.min(worst, Math.max(Math.abs(d.x * f.x + d.z * f.z) - JEEP.half.long, Math.abs(d.z * f.x - d.x * f.z) - JEEP.half.wide)) }
        return false
      })
      expect(found, 'they have him').toBe(true)
    }
    expect(worst, 'metres off its steel').toBeGreaterThan(-0.1)
  }, 60_000)

  it('the large one that is after him means him behind an open door, and not behind a shut one', () => {
    const tells = (door: 'open' | 'shut'): readonly number[] => { const r = sitting(inDeadCar({ seed: 1, large: 9, door }), 25 * TICK_HZ, () => ({})); return [r.events.filter((e) => e.kind === 'tell').length, bitten(r.events)] }
    expect(tells('open')[0]).toBeGreaterThan(0)
    expect(tells('shut')).toEqual([0, 0])
  }, 60_000)

  it('the key held on gives him away; a tap at it has them stop and look, and no more', () => {
    const act = looked(two)
    const tap = sitting(act, 6 * TICK_HZ, (t) => (t < 4 ? { moveZ: 1 } : {}))
    expect(heard(tap.events)).toContain('dead')
    expect([deadCarOf(tap.act).looks?.found, bitten(tap.events)]).toEqual([undefined, 0])
    const held = sitting(act, 6 * TICK_HZ, (t) => (t < 30 ? { moveZ: 1 } : {}))
    expect(heard(held.events)).toEqual(expect.arrayContaining(['dead', 'groans', 'cracks', 'breaks']))
    expect([bitten(held.events), held.ended], 'a bite, and not the end of a man who was whole').toEqual([1, false])
  }, 60_000)

  it('his head may go round slowly; turned at once it gives him away, as his gun does', () => {
    const act = looked(two), after = (does: (t: number) => Partial<FirstPersonInput>): readonly unknown[] => { const r = sitting(act, 5 * TICK_HZ, does); return [heard(r.events).includes('cracks'), bitten(r.events)] }
    expect(after((t) => (t < 60 ? { yawDelta: 0.8 * S.stir.free / TICK_HZ } : {}))).toEqual([false, 0])
    expect(after((t) => (t === 3 ? { yawDelta: 0.45 } : {})), 'they look, and he does nothing more').toEqual([false, 0])
    expect(after((t) => (t === 3 || t === 30 ? { yawDelta: 0.45 } : {})), 'and again while they look').toEqual([true, 1])
    expect(after((t) => (t === 3 ? { yawDelta: 1.4 } : {}))).toEqual([true, 1])
    expect(after(() => ({ aim: true }))[0]).toBe(true)
  }, 60_000)

  it('it is at the glass before the glass gives', () => {
    // He moves while they are still on their way up to it.
    const act = till(inDeadCar(two), 40, draws, (a) => deadCarOf(a).looks !== undefined && deadCarOf(a).looks!.gone === undefined && Math.min(...deadCarOf(a).looks!.who.map((id) => distance(a.breach.actors[id as number]!.at, deadCarOf(a).at))) < 7).act
    let at = Infinity
    const r = sitting(act, 8 * TICK_HZ, (t) => (t === 2 ? { yawDelta: 1.4 } : {}), (_t, a, events) => { if (at === Infinity && heard(events).includes('cracks')) at = distance(a.breach.actors[deadCarOf(a).looks!.who[0] as number]!.at, a.breach.player.at) })
    expect(heard(r.events)).toContain('breaks')
    expect(at, 'metres from his seat as it cracks').toBeLessThan(2.6)
  }, 60_000)

  it('shut before a nose three metres off it hides nobody, and there is still the other door', () => {
    const act = till(inDeadCar({ ...two, pair: { knows: 'coming', metres: 14 } }), 10, () => ({}), (a) => a.breach.actors.some((x) => x.pack !== null && x.mode !== 'dead' && distance(x.at, a.breach.player.at) < 3.4)).act
    const shuts = (does: (t: number, a: BreachAct) => Partial<FirstPersonInput>) => sitting(act, 5 * TICK_HZ, does)
    // Let go of at once it swings to by itself: a bang.
    const stays = shuts((t) => (t < 4 ? { use: true } : {}))
    expect(heard(stays.events)).toEqual(expect.arrayContaining(['shuts', 'cracks', 'breaks']))
    expect(bitten(stays.events)).toBe(1)
    const goes = shuts((t, a) => (t < 4 || deadCarOf(a).broken !== undefined ? { use: true } : {}))
    expect([goes.act.breach.player.jeep, bitten(goes.events)], 'he is out of it before the head is in').toEqual([undefined, 0])
  }, 60_000)

  it('the same pair does not fall for it twice', () => {
    const { act } = till(inDeadCar(two), 60, draws, (a) => a.breach.prowl!.some((m) => m.looked !== undefined))
    const m = act.breach.prowl!.find((x) => x.looked !== undefined)!, { player } = act.breach
    const again: BreachAct = { ...act, breach: { ...act.breach, prowl: act.breach.prowl!.map((x) => (x.pack !== m.pack ? x : { pack: x.pack, along: x.along, looked: x.looked!, knows: 'coming', since: act.breach.tick, sure: 1, sensed: { ...player.at, y: player.feet ?? 0 }, hadYou: act.breach.tick })) } }
    expect(heard(sitting(again, 25 * TICK_HZ, () => ({})).events)).toEqual(expect.arrayContaining(['cracks', 'breaks']))
  }, 60_000)

  it('left open it hides nobody: a bite, and time to be out by the other side, with four of them about', () => {
    const r = till(inDeadCar({ ...two, pairs: 2 }), 30, () => ({}), (a) => a.breach.hurt !== undefined)
    expect([bitten(r.events), r.ended]).toEqual([1, false])
    const stays = sitting(r.act, 5 * TICK_HZ, () => ({}))
    expect([bitten(stays.events), stays.ended], 'five seconds in which nothing has him again').toEqual([0, false])
  }, 60_000)

  it('his hand goes to the door as something comes, and there E is the door; with nobody about it gets him down', () => {
    const does = (a: BreachAct): string | undefined => { const u = usableOf(a.level, a.breach); return u?.kind === 'jeep' ? u.use.does : undefined }
    expect(does(sitting(inDeadCar({ seed: 1 }), 3, () => ({})).act)).toBe('out')
    expect(does(sitting(inDeadCar({ seed: 1 }), 3, () => ({ crouch: true })).act), 'down in the seat he hides').toBe('shut')
    const comes = sitting(inDeadCar(two), 3, () => ({})).act
    expect(does(comes)).toBe('shut')
    // Hurt and with a dressing on him, one going by who knows nothing of him: the door first, and then his arm.
    const bleeds = inDeadCar({ seed: 1, hurt: true, pair: { knows: 'unaware', metres: 20 } }), roll = (a: BreachAct): BreachAct => ({ ...a, breach: { ...a.breach, hands: { ...a.breach.hands!, roll: true } } })
    expect(does(sitting(roll(bleeds), 3, () => ({})).act)).toBe('shut')
    expect(usableOf(bleeds.level, sitting(roll(inDeadCar({ seed: 1, hurt: true })), 3, () => ({})).act.breach)?.kind).toBe('arm')
    expect(does(sitting(comes, 50, () => ({ use: true })).act)).toBe('out')
  }, 30_000)

  // 2027-01-01 (the night played by hand, C 742 and 849: the E that got him in held on, its door stood open behind him; a bite, and a death 1.2 s after getting in).
  it('the E that gets him in, held on, pulls the door after him, at once; and held on after that it does not open it again', () => {
    const at = inDeadCar({ ...two, pair: { knows: 'coming', metres: 40 } }), { jeep: seat, ...you } = at.breach.player
    const before: BreachAct = { ...at, breach: { ...at.breach, player: { ...you, at: seat!.door, yaw: Math.atan2(-(deadCarOf(at).at.x - seat!.door.x), -(deadCarOf(at).at.z - seat!.door.z)) } } }
    const shut = (held: number): number => { let t = -1; sitting(before, 4 * TICK_HZ, (k) => (k < held ? { use: true } : {}), (k, a) => { if (t < 0 && doorShare(deadCarOf(a)) >= 1) t = k / TICK_HZ }); return t }
    expect(shut(4), 'let go of, it stands open').toBe(-1)
    const t = shut(4 * TICK_HZ)
    expect(t).toBeGreaterThan(0)
    expect(t).toBeLessThan(2.2)
    const on = sitting(before, 9 * TICK_HZ, () => ({ use: true }))
    expect([on.act.breach.player.jeep !== undefined, heard(on.events).includes('out')]).toEqual([true, false])
  })
  it('a night kept while they are at the glass and opened again has nobody stand there for ever', () => {
    // He is on the road then, and the road's car as it was found (keep/nightKeep.ts).
    const act = looked(two), { jeep: _in, ...you } = act.breach.player, opened: BreachAct = { ...act, breach: { ...act.breach, player: you, jeeps: act.breach.jeeps!.map(({ looks: _l, ...n }) => n) } }
    expect(sitting(opened, 2, () => ({ crouch: true })).act.breach.prowl!.map((m) => m.knows)).not.toContain('atGlass')
  }, 30_000)

  it('a large one at his window already, a door is nothing to it: E gets him down by the other side (468)', () => {
    const r = sitting(inDeadCar({ seed: 1, large: 6 }), 40, (t) => (t > 2 && t < 6 ? { use: true } : {}))
    expect([r.act.breach.player.jeep, bitten(r.events)]).toEqual([undefined, 0])
  }, 30_000)

  it('with one at the glass a tap of E is his hand on the handle; held, it opens', () => {
    const act = looked(two)
    const tap = sitting(act, 3 * TICK_HZ, (t) => (t > 2 && t < 7 ? { use: true } : {}))
    expect([tap.act.breach.player.jeep !== undefined, heard(tap.events).includes('grips'), bitten(tap.events)]).toEqual([true, true, 0])
    expect(sitting(act, 2 * TICK_HZ, (t) => (t > 2 ? { use: true } : {})).act.breach.player.jeep).toBeUndefined()
  }, 30_000)

  it('who lives near comes to look at it, once, some fifteen seconds after its lamps have gone out', () => {
    let flat = -1, near = -1
    const r = till(inDeadCar({ seed: 1, turns: true }), 40, (t) => (t > 3 && t < 14 ? { moveZ: 1 } : {}), (a) => {
      const n = deadCarOf(a), t = a.breach.tick as number
      if (flat < 0 && n.flat !== undefined) flat = t
      if (near < 0 && a.breach.actors.some((x) => x.pack !== null && x.mode !== 'dead' && distance(x.at, n.at) < 24)) near = t
      return near >= 0
    })
    expect(deadCarOf(r.act).called).toBe(true)
    expect((near - flat) / TICK_HZ).toBeGreaterThan(11)
    expect((near - flat) / TICK_HZ).toBeLessThan(22)
  }, 60_000)
})
