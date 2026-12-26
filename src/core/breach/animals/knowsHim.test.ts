/** 266, 2026-12-26: what one who fires at nothing has of it: a pair that has been by him before comes up to him, looks at him, and goes; and what ends that. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput } from '../../../contract/breach.ts'
import type { BreachAct } from '../../../contract/game.ts'
import type { PairMind } from '../../../contract/prowl.ts'
import { KNOWS_HIM } from '../../data/prowl.ts'
import { TICK_HZ } from '../../data/scale.ts'
import { add, distance, type Spot, type Vec2 } from '../../geom/vec2.ts'
import { openNear } from '../../ground/ways.ts'
import { groundAt } from '../../ground/world.ts'
import { tickOf } from '../../ids.ts'
import { oneNight, stepNight } from '../../testing/oneNight.ts'
import { kept, knowsHim, needs } from './knowsHim.ts'
import { yawOf } from './prowlRounds.ts'

const begun = ((): BreachAct => {
  let act = oneNight('compact')
  while (act.breach.opening !== null) act = stepNight(act).act
  return { ...act, breach: { ...act.breach, doorSince: null } }
})()
const { level } = begun
const spot = (p: Vec2): Spot => ({ x: p.x, z: p.z, y: groundAt(level, p) })
const pack = level.prowl!.rounds.find((r) => r.pen === undefined && r.habit === 'rounds' && begun.breach.actors.filter((a) => a.pack === r.pack).length === 2)!.pack
const mind = (a: BreachAct): PairMind => a.breach.prowl!.find((m) => m.pack === pack)!
const nearest = (a: BreachAct): number => Math.min(...a.breach.actors.filter((x) => x.pack === pack && x.mode !== 'dead').map((x) => distance(x.at, a.breach.player.at)))

/** He stands in the open, the pair ten metres before him and looking at him, all else gone; `his`: what it has had of him. */
function before(his?: PairMind['his']): BreachAct {
  const b = begun.breach, at = openNear(level, 'person', spot(add(level.prowl!.rounds.find((r) => r.pack === pack)!.home, { x: 0, z: 16 })), 12)!
  let i = 0
  const actors = b.actors.map((a): Actor => {
    if (a.pack !== pack) return { ...a, at: { x: 5, z: 5 }, mode: 'dead' }
    const p = openNear(level, 'small', spot({ x: at.x + 9 + i, z: at.z + 2 * i++ }), 3) ?? at, { prowl: _p, standoff: _s, ...rest } = a
    return { ...rest, at: { x: p.x, z: p.z }, feet: p.y, facing: yawOf(p, at), mode: 'prowl', prowl: { does: 'listens', since: tickOf((b.tick as number) - 5) } }
  })
  const prowl = b.prowl!.map((m): PairMind => (m.pack !== pack ? m : { pack: m.pack, along: m.along, sure: 0, knows: 'unaware', since: b.tick, ...(his === undefined ? {} : { his }) }))
  return { ...begun, breach: { ...b, actors, prowl, trail: [{ seq: 0, at: { x: at.x, z: at.z } }], player: { ...b.player, at: { x: at.x, z: at.z }, feet: at.y, stance: 'walk', yaw: yawOf(at, { x: at.x + 9, z: at.z }), underground: null, inside: null } } as BreachState }
}
interface Played { readonly act: BreachAct; readonly near: number; readonly came: boolean; readonly bitten: boolean; readonly said: readonly string[]; readonly stood: number }
function play(from: BreachAct, seconds: number, how: (i: number, a: BreachAct) => Partial<FirstPersonInput> = () => ({})): Played {
  let act = from, near = Infinity, came = false, bitten = false, stood = 0
  const said: string[] = []
  for (let i = 0; i < seconds * TICK_HZ && !bitten; i++) {
    const s = stepNight(act, { ...IDLE_INPUT, ...how(i, act) })
    act = s.act
    near = Math.min(near, nearest(act))
    came ||= mind(act).knows === 'coming'
    bitten ||= s.events.some((e) => e.kind === 'hurt' || e.kind === 'guardSaves')
    if (nearest(act) < KNOWS_HIM.comesMetres + 1.7) stood++
    for (const e of s.events) if (e.kind === 'prowl' && e.pack === pack) said.push(e.what)
  }
  return { act, near, came, bitten, said, stood: stood / TICK_HZ }
}
const OFTEN = { times: KNOWS_HIM.times }
/** Some steps to and fro, so that he is seen; then he stands. */
const STEPS = (i: number): Partial<FirstPersonInput> => (i < 3 * TICK_HZ ? { moveX: i % 30 < 15 ? 1 : -1 } : {})

describe('a pair that finds one who has never fired', () => {
  it('hunts him the first time, as ever', () => {
    const p = play(before(), 25, STEPS)
    expect(p.came).toBe(true)
  })
  it('having been by him before comes up to him, stands before him, clicks, has its nose at him, and goes', () => {
    const p = play(before(OFTEN), 45, STEPS)
    expect([p.came, p.bitten]).toEqual([false, false])
    expect(p.near).toBeLessThan(KNOWS_HIM.comesMetres + 1)
    expect(p.stood).toBeGreaterThan(KNOWS_HIM.looksSeconds + KNOWS_HIM.sniffsSeconds - 1)
    expect(p.said.join(' ')).toMatch(/contact.*sniff.*contact/)
    expect(p.said).not.toContain('bark')
    expect(nearest(p.act)).toBeGreaterThan(p.near + 3)
  })
  it('and lets him be from then on, also with him walking about before it', () => {
    const p = play(play(before(OFTEN), 45, STEPS).act, 60, (i) => ({ moveZ: i % 120 < 60 ? 1 : -1 }))
    expect([p.came, p.bitten]).toEqual([false, false])
  })
  it('is after him where he runs from it', () => {
    const p = play(before(OFTEN), 25, (_i, a) => (mind(a).ends?.how === 'greets' && nearest(a) < 6 ? { moveZ: 1, sprint: true, yawDelta: _i % 30 === 0 ? Math.PI / 2 : 0 } : STEPS(_i)))
    expect(p.came).toBe(true)
  })
  // R401 (playtest far-9): what they know of him is whether he has hurt one of them, not whether his gun has spoken.
  it('knows no one who has hurt one within its hearing, or whose shot went close by its head; a bang that hits nobody has it begin its count again', () => {
    expect(knowsHim({ his: { times: 9, hurt: true } })).toBe(false)
    const { breach: b } = before(OFTEN), m = b.prowl!.find((x) => x.pack === pack)!, two = b.actors.filter((a) => a.pack === pack), at = two[0]!.at
    const shot = (metres: number, hits: boolean, you: Partial<BreachState['player']>) => kept(m, m, two, { ...b.player, ...you }, { kind: 'shot', at: b.player.at, metres }, b.tick, hits).his, past = { yaw: yawOf(b.player.at, at), pitch: 0 }, sky = { ...past, pitch: 1.2 }, away = { yaw: past.yaw + Math.PI, pitch: 0 }
    expect(shot(60, true, sky)?.hurt).toBe(true)
    expect(shot(60, false, past)?.hurt, 'meant for it').toBe(true)
    for (const you of [sky, away]) expect(shot(60, false, you)).toEqual({ times: 0, bangs: { n: 1, at: b.tick } })
    expect(shot(4, true, sky)?.hurt, 'out of its hearing').toBeUndefined()
    // Later the same night it may know him all the same.
    expect(knowsHim({ his: { ...shot(60, false, sky)!, times: KNOWS_HIM.times } })).toBe(true)
  })
  it('a shot at the sky sends off a pair that comes for him; the next one soon after not so far; and the third it is used to', () => {
    /** Bangs so far of late, and the pair on its way to him: how far off it is six seconds after he fires up. */
    const fires = (n: number): { readonly far: number; readonly ends: string | undefined } => {
      const from = before(), b = from.breach, coming: BreachAct = { ...from, breach: { ...b, armed: true, prowl: b.prowl!.map((m): PairMind => (m.pack !== pack ? m : { ...m, knows: 'coming', since: b.tick, sure: 1, hadYou: b.tick, sensed: spot(b.player.at), senser: b.actors.find((a) => a.pack === pack)!.id, ...(n === 0 ? {} : { his: { times: 0, bangs: { n, at: b.tick } } }) })) } }
      let act = play(coming, 0.1, () => ({ pitchDelta: 0.5 })).act, fired = false
      for (let i = 0; i < 40 && !fired; i++) { const s = stepNight(act, { ...IDLE_INPUT, fire: i % 4 < 2 }); act = s.act; fired = s.events.some((e) => e.kind === 'shot') }
      expect(fired).toBe(true)
      const how = mind(act).ends?.how
      let far = 0
      for (let i = 0; i < 6 * TICK_HZ; i++) { act = stepNight(act, IDLE_INPUT).act; far = Math.max(far, nearest(act)) }
      expect(act.breach.hands!.hurtOne).toBeUndefined()
      return { far, ends: how }
    }
    const [first, second, third] = [0, 1, 2].map(fires) as [ReturnType<typeof fires>, ReturnType<typeof fires>, ReturnType<typeof fires>]
    expect([first.ends, second.ends, third.ends]).toEqual(['flees', 'flees', undefined])
    expect(first.far, `${first.far.toFixed(1)}, ${second.far.toFixed(1)}, ${third.far.toFixed(1)} m off`).toBeGreaterThan(second.far + 2)
    expect(second.far).toBeGreaterThan(third.far)
  })
  it('is told of him all over the island where he has let his gun be all night: twice by it, then once, and then every second pair needs no more', () => {
    const [even, odd] = [2, 3].map((p) => ({ pack: p as PairMind['pack'] })) as [Pick<PairMind, 'pack'>, Pick<PairMind, 'pack'>], quiet = (m: Pick<PairMind, 'pack'>): number[] => [1, 2, 3, 4].map((area) => needs(m, { area, quiet: true }))
    expect(quiet(even)).toEqual([2, 1, 1, 1])
    expect(quiet(odd)).toEqual([2, 1, 0, 0])
    expect([1, 2, 3, 4].map((area) => needs(odd, { area })), 'he has fired').toEqual([2, 2, 2, 2])
  })
  it('counts it when it goes by him and away again with nothing of him on its mind', () => {
    const from = before(), b = from.breach, away = (m: number): BreachAct => ({ ...from, breach: { ...b, player: { ...b.player, stance: 'crouch', at: { x: b.player.at.x - m, z: b.player.at.z }, feet: groundAt(level, { x: b.player.at.x - m, z: b.player.at.z }) }, actors: b.actors.map((a) => (a.pack === pack ? { ...a, facing: a.facing + Math.PI } : a)) } })
    const near = play(away(3), 0.2, () => ({ crouch: true })).act
    expect(mind(near).his?.by).toBe(true)
    const gone = play({ ...near, breach: { ...near.breach, player: away(30).breach.player } }, 0.2, () => ({ crouch: true })).act
    expect(mind(gone).his).toEqual({ times: 1 })
  })
})
