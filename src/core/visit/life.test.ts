/** R444, what lives on a calm night: a head that is lifted and laid down again, a keeper's nod, and a coaster that is dark till he takes it. */
import { describe, expect, it } from 'vitest'
import type { Actor } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import type { Seed, Tick } from '../../contract/ids.ts'
import { withOneNight } from '../breach/oneNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { playRunning } from '../running/play.ts'
import { atTheDoor } from '../testing/cut.ts'
import { headed } from '../testing/ownZoo.ts'
import { IDLE_UI, viewOf } from '../view/screen.ts'
import { calmTick, greeting, headUp, keeperNow, keeperTick } from './calm.ts'

const at = (s: number): Tick => Math.round(s * TICK_HZ) as Tick
const sleeper = { id: 0, kind: 'triceratops', at: { x: 100, z: 100 }, facing: 0, mode: 'home', penned: 'lies' } as unknown as Actor

describe('one that sleeps', () => {
  /** How high its head is at each second, with him at this place then. */
  const heads = (seconds: number, him: (s: number) => Vec2): number[] => {
    let all: readonly Actor[] = [sleeper]
    return Array.from({ length: seconds * TICK_HZ }, (_, k) => { all = calmTick(all, him(k / TICK_HZ), at(k / TICK_HZ)); return k % TICK_HZ === 0 ? headUp(all[0]!, k) : -1 }).filter((h) => h >= 0)
  }
  it('lifts its head to him who comes by and lays it down again, though he stays', () => {
    const h = heads(30, () => ({ x: 108, z: 100 }))
    expect(h[3]).toBe(1)
    expect(h.slice(9).every((x) => x === 0)).toBe(true)
  })
  it('does so again when he has been away, and not for one who stays far off', () => {
    expect(heads(20, () => ({ x: 130, z: 100 })).every((x) => x === 0)).toBe(true)
    const h = heads(40, (s) => (s > 12 && s < 20 ? { x: 160, z: 100 } : { x: 106, z: 100 }))
    expect([h[3], h[16], h[24]]).toEqual([1, 0, 1])
  })
})

const zoo = headed(playRunning(14, 'follower', { days: 16, leaves: true, lines: 'good', coasters: 'good' }).run.park)
const night: BreachAct = { ...withOneNight(atTheDoor(nightOf(zoo, 14 as Seed).act)), visit: 'calm' }

it('is seen to lift its head, whatever kind it is', () => {
  const him = night.breach.player.at, seen = (kind: string, heardHim?: Tick) => {
    const actor = { ...sleeper, kind, at: { x: him.x, z: him.z - 6 }, feet: night.breach.player.feet, facing: 0, rounds: -1, timer: 0, pack: null, pen: null, cause: null, ...(heardHim === undefined ? {} : { heardHim }) } as unknown as Actor
    const v = viewOf({ ...night, breach: { ...night.breach, opening: null, tick: at(60), actors: [actor], attention: [] } }, IDLE_UI, [])
    if (v?.screen !== 'firstPerson') throw new Error('no picture')
    const { clip, headUp: up } = v.view.entities.find((e) => e.key === 'actor:0')!
    return { clip, up }
  }
  for (const kind of ['gallimimus', 'triceratops', 'stegosaurus', 'diplodocus', 'velociraptor']) expect(seen(kind, at(57)), kind).not.toEqual(seen(kind))
})

describe('the keeper', () => {
  it('stops for him, bows his head and goes on, and does not do it over and over', () => {
    let k: BreachAct['keeper'], nods = 0, most = 0
    const him = keeperNow(night.level, 20)!.at, from = 10
    const stood: number[] = []
    for (let i = 0; i < 40 * TICK_HZ; i++) {
      const t = at(from + i / TICK_HZ), was = k?.seconds
      k = keeperTick(night.level, k, him, t)
      if (k.greets === t) nods++
      if (greeting(k, t) !== null) { most = Math.max(most, greeting(k, t)!); if (was !== undefined) stood.push(k.seconds - was) }
    }
    expect(nods).toBe(1)
    expect(most).toBeGreaterThan(0.15)
    // While he greets he stands where he is.
    expect(stood.every((d) => d === 0)).toBe(true)
    expect(distance(keeperNow(night.level, k!.seconds)!.at, him)).toBeGreaterThan(5)
  })
})

describe('his coaster', () => {
  const c = night.level.own!.coasters![0]!
  const seen = (act: BreachAct) => { const v = viewOf(act, IDLE_UI, []); if (v?.screen !== 'firstPerson') throw new Error('no picture'); return v.view }
  const with_ = (phase: 'stands' | 'rings' | 'runs', since: number, tick: number): BreachAct => ({
    ...night, breach: { ...night.breach, opening: null, tick: at(tick), player: { ...night.breach.player, at: { x: c.station.at.x, z: c.station.at.z }, feet: c.station.deck, inside: null }, coasters: night.breach.coasters!.map((n, i) => (i === 0 ? { ...n, phase, since: at(since) } : n)) },
  })
  const track = (act: BreachAct): number => seen(act).lamps.filter((l) => l.key.startsWith('lamp:visit:track:0:') && l.on).length
  it('is dark while it stands, its lever too', () => {
    const act = with_('stands', 0, 60)
    expect(track(act)).toBe(0)
    expect(seen(act).lamps.some((l) => l.key === 'lamp:own:brake:0' && l.on)).toBe(false)
    // On the great night the lamp over the brake burns all night.
    const { visit: _visit, ...great } = act
    expect(seen(great).lamps.some((l) => l.key === 'lamp:own:brake:0' && l.on)).toBe(true)
  })
  it('lights from the platform outward once he has pulled it, and all of it as it runs', () => {
    const [soon, later, runs] = [track(with_('rings', 60, 60.3)), track(with_('rings', 60, 61.5)), track(with_('runs', 60, 61))]
    expect(soon).toBeGreaterThan(0)
    expect(later).toBeGreaterThan(soon)
    expect(runs).toBeGreaterThanOrEqual(later)
  })
})
