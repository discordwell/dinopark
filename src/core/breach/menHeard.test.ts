/** 361 (playtest far-8, four sittings running): between the roll call and the first of his men who comes, one of them is heard of now and then where it is quiet; nobody who is dead, nobody twice, and three at most. */
import { expect, it } from 'vitest'
import type { BreachState } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Tick } from '../../contract/ids.ts'
import { playIsle } from '../areas/play.ts'
import { landingZoo } from '../areas/zoo.ts'
import { startJourney } from '../journey/areas.ts'
import { layLeg, legAfter, stepInto } from '../journey/legs.ts'
import { lineHeard, secondsOf } from '../data/speech.ts'
import { MEN_HEARD } from '../data/room.ts'
import { TICK_HZ } from '../data/scale.ts'
import { oneNight } from '../testing/oneNight.ts'
import { spoken } from '../view/speech.ts'
import { detailAtDoor } from './party.ts'
import { stepMenHeard } from './menHeard.ts'

const act = oneNight('compact')
/** In the open and nothing near: every hunter far off and minding nothing. */
const open = (men: BreachState['withYou']): BreachState => {
  const b = act.breach
  return { ...b, opening: null, phase: 'crossing', withYou: men, tick: 0 as Tick, player: { ...b.player, underground: null, inside: null }, actors: b.actors.filter((a) => a.pack === null), headline: { ...b.headline, at: { x: 0, z: 0 } } }
}
/** So many minutes of it, a second a step; `change` as it goes. */
function goes(from: BreachState, minutes: number, change: (b: BreachState, second: number) => BreachState = (b) => b): { readonly heard: { readonly by: number; readonly at: number }[]; readonly b: BreachState } {
  let b = from
  const heard: { by: number; at: number }[] = []
  for (let s = 0; s < minutes * 60; s++) {
    const events: GameEvent[] = []
    b = stepMenHeard(act.level, change({ ...b, tick: (s * TICK_HZ) as Tick }, s), 7, events)
    for (const e of events) if (e.kind === 'manHeard') heard.push({ by: e.by, at: s })
  }
  return { heard, b }
}

it('three of them in twenty minutes, each another man who lives, by the line recorded for him', () => {
  const men = [1, 2, 3, 4] as unknown as BreachState['withYou'], { heard } = goes(open(men), 20)
  expect(heard).toHaveLength(3)
  expect(new Set(heard.map((h) => h.by)).size).toBe(3)
  for (const h of heard) expect(men as readonly number[]).toContain(h.by)
  expect(heard[0]!.at).toBeGreaterThan(120)
  expect(heard[0]!.at).toBeLessThan(200)
  const say = spoken({ ...act, breach: open(men) }, [{ kind: 'manHeard', by: 1 }], [])
  expect(say.map((c) => c.sound === 'voice.say' && lineHeard(c.line!))).toEqual(['one of your guards, on your radio: "Reyes. Still here."'])
  expect(secondsOf('still.1')).toBeGreaterThan(0.8)
})

it('never while something hunts him near by, below ground, or once one has come for him', () => {
  const men = [1, 2, 3, 4] as unknown as BreachState['withYou'], b = open(men), hunter = act.breach.actors.find((a) => a.pack !== null)!
  expect(goes(b, 10, (x) => ({ ...x, actors: [{ ...hunter, at: { x: x.player.at.x + 12, z: x.player.at.z } }] })).heard).toEqual([])
  expect(goes(b, 10, (x) => ({ ...x, player: { ...x.player, underground: act.level.rooms![0]!.ways[0]!.id } })).heard).toEqual([])
  const came = { tick: 60 as Tick, cause: { kind: 'scatter' }, takenBy: 2, died: true } as unknown as BreachState['hits'][number]
  expect(goes(b, 20, (x, s) => (s === 200 ? { ...x, hits: [came], withYou: [1, 3, 4] as unknown as BreachState['withYou'] } : x)).heard).toHaveLength(1)
})

/** 387 (far-8 in 198, its ninth sitting without a word): 144 s in one area, a road, the next area. */
it('the time goes on over a whole night of legs, and on the roads they are heard of as well', () => {
  const { isle } = playIsle(5, landingZoo(5), 'sensible', 12), j = startJourney(isle), heard: { readonly by: number; readonly leg: number; readonly road: boolean; readonly s: number }[] = []
  // Each leg so long that no count begun with it comes to its end there.
  const SECONDS = 130
  let a: BreachAct = layLeg(isle, j), night = 0, legs = 0
  for (; legs < 5; legs++) {
    const b0 = a.breach
    a = { ...a, breach: { ...b0, opening: null, phase: 'crossing', actors: b0.actors.filter((x) => x.pack === null), headline: { ...b0.headline, at: { x: 4000, z: 4000 } }, withYou: b0.withYou.length > 0 ? b0.withYou : detailAtDoor(a.level, b0).withYou } }
    for (let s = 0; s < SECONDS; s++, night++) {
      const events: GameEvent[] = [], b = stepMenHeard(a.level, { ...a.breach, tick: ((a.breach.tick as number) + TICK_HZ) as Tick }, a.level.seed, events)
      a = { ...a, breach: b }
      for (const e of events) if (e.kind === 'manHeard') heard.push({ by: e.by, leg: legs, road: a.level.road !== undefined, s: night })
    }
    const here = a.journey!, area = here.leg.kind === 'area' ? here.leg.area : null, to = area === null ? (here.areas.find((x) => !here.seen.includes(x)) ?? 'town') : 'road'
    if (to === 'town') break
    a = stepInto({ ...a, journey: { ...here, ...(area === null ? {} : { done: [...here.done, area] }) } }, layLeg(isle, legAfter(isle, { ...here, ...(area === null ? {} : { done: [...here.done, area] }) }, to)))
  }
  expect(legs, 'area, road, area, road, area').toBe(5)
  const due = MEN_HEARD.after.map((_, i) => MEN_HEARD.after.slice(0, i + 1).reduce((a, b) => a + b, 0)).filter((s) => s < night - 5)
  expect(heard.map((h) => h.s)).toEqual(due.map((s) => expect.closeTo(s, -1)))
  expect(heard.length).toBeGreaterThan(1)
  expect(new Set(heard.map((h) => h.by)).size).toBe(heard.length)
  expect(heard.some((h) => h.road)).toBe(true)
}, 180_000)

it('the last one left is heard of once', () => {
  expect(goes(open([4] as unknown as BreachState['withYou']), 20).heard.map((h) => h.by)).toEqual([4])
  expect(goes(open([]), 20).heard).toEqual([])
})
