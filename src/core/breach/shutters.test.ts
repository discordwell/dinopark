/**
 * How the one night begins (R446; the owner, 2026-12-27: "in lore the command center has blast shutters. So the dinosaur has to tear its way through it, really ripping the metal, giving you the player some
 * time to get your bearings and head for the door. There are going to be a couple other people in the command center; they run off ahead of you through the exit into the night and you won't see them again.
 * When you get out let's have a scripted encounter where one of your bigger dinosaurs eats a dude."): played through by people who sit, dawdle, run at once, make a noise, and run outside.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { Seed } from '../../contract/ids.ts'
import type { OutNight } from '../../contract/openingNight.ts'
import type { EntityView } from '../../contract/view.ts'
import { HUNTERS_BY_SIZE, OUT_THERE, SHUTTERS, TEARS } from '../data/openingNight.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { signedDistance } from '../geom/shapes.ts'
import { distance, lerp } from '../geom/vec2.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { referencePark, type ReferenceParkName } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { openingLine } from '../view/opening.ts'
import { endingCard } from './ending.ts'
import { withOneNight } from './oneNight.ts'
import { openingPoint, planPoint } from './opening.ts'
import { outOf } from './outPlace.ts'
import { eaterAt, manAt } from './outThere.ts'
import { oneOfTheTwo } from './shutters.ts'

const cutOf = (name: ReferenceParkName): BreachAct => { const { park, seed } = referencePark(name); return withOneNight(nightOf(park, seed as Seed).act as BreachAct) }
const cut = cutOf('compact'), { level } = cut
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
const toward = (act: BreachAct, sprint: boolean): FirstPersonInput => {
  const { at, yaw } = act.breach.player, here = planPoint(level, at), to = here.v > 23 && Math.abs(here.u) > 0.3 ? openingPoint(level, { u: 0, v: 23.5 }) : level.opening.door
  return { ...IDLE_INPUT, moveZ: 1, sprint, yawDelta: wrap(Math.atan2(-(to.x - at.x), -(to.z - at.z)) - yaw) }
}
const HOLDS: FirstPersonInput = { ...IDLE_INPUT, use: true }

interface Played { readonly act: BreachAct; readonly events: readonly { readonly at: number; readonly e: GameEvent }[]; readonly seconds: number }
/** Plays from the cut till `stop` or the opening is over; `hand` in the room and the tunnel, the door shut by holding E, `outside` after it. */
function play(hand: (act: BreachAct) => FirstPersonInput, { outside = () => IDLE_INPUT, stop = () => false, look = () => {}, most = 130 }: { readonly outside?: (act: BreachAct) => FirstPersonInput; readonly stop?: (act: BreachAct) => boolean; readonly look?: (act: BreachAct) => void; readonly most?: number } = {}): Played {
  let act = cut, i = 0
  const events: { at: number; e: GameEvent }[] = []
  for (; i < most * TICK_HZ && act.breach.opening !== null && !stop(act); i++) {
    const { beat } = act.breach.opening, step = stepNight(act, beat === 'door' ? HOLDS : beat === 'outside' || beat === 'map' ? outside(act) : hand(act))
    act = step.act
    events.push(...step.events.map((e) => ({ at: i / TICK_HZ, e })))
    look(act)
  }
  return { act, events, seconds: i / TICK_HZ }
}
const kinds = (p: Played, kind: GameEvent['kind']): number[] => p.events.filter((x) => x.e.kind === kind).map((x) => x.at)
const through = (act: BreachAct): boolean => act.breach.opening?.shutters?.through !== undefined

describe('the shutters', () => {
  it('hold for 25 to 40 seconds for one who dawdles, and give sooner to one who makes a noise', () => {
    const sits = play(() => IDLE_INPUT, { stop: through }).seconds
    expect(sits).toBeGreaterThan(25)
    expect(sits).toBeLessThan(40)
    // Up and down before the desk, running.
    let k = 0
    const runs = play(() => ({ ...IDLE_INPUT, sprint: true, moveX: (k++ >> 3) % 2 === 0 ? 1 : -1 }), { stop: through }).seconds
    expect(runs).toBeLessThan(sits - 6)
  })
  it('and are through a few seconds after a slow man has gone', () => {
    let left = 0, i = 0
    const p = play((a) => (i++ < 16 * TICK_HZ ? IDLE_INPUT : toward(a, false)), { stop: through, look: (a) => { if (left === 0 && a.breach.opening?.beat === 'tunnel') left = i / TICK_HZ } })
    expect(left).toBeGreaterThan(16)
    expect(p.seconds - left).toBeLessThan(6)
    expect(p.act.breach.opening!.beat).toBe('tunnel')
  })
  it('who stays is killed by it, once, and it begins again at the first blow; the second time it knocks him out of the room', () => {
    const again: number[] = []
    const p = play(() => IDLE_INPUT, { most: 85, look: (a) => { const n = a.breach.opening?.deaths ?? 0; if (n > again.length) again.push(a.breach.opening!.sinceCut) } })
    expect(kinds(p, 'openingTakes')).toHaveLength(1)
    // His death takes WAKE's seconds to be seen, and then the first blow falls.
    expect(again).toHaveLength(1)
    expect(TEARS.blows[0] - again[0]!).toBeCloseTo(2.7, 1)
    expect(kinds(p, 'domeBlow')).toHaveLength(1)
    const o = p.act.breach.opening!
    expect(o.beat).toBe('tunnel')
    expect(planPoint(level, p.act.breach.player.at).v).toBeLessThan(SHUTTERS.blow.to)
    // It costs nobody else, and it is not on the card.
    expect(p.act.breach.dead).toEqual([])
    expect(p.act.breach.hits).toEqual([])
  })
  it('says nothing till the two have run and he sits there yet, and then how he runs; and nothing while he runs', () => {
    let first = 0, i = 0, wrong = 0
    play(() => IDLE_INPUT, { stop: (a) => a.breach.opening!.deaths > 0, look: (a) => { i++; const o = a.breach.opening!, says = openingLine(a, 'keys'); if (first === 0 && says !== '') first = i / TICK_HZ - o.shutters!.ran!.at } })
    expect(first).toBeCloseTo(SHUTTERS.tellsAfter, 1)
    play((a) => toward(a, true), { look: (a) => { const b = a.breach.opening?.beat; if ((b === 'dome' || b === 'tunnel') && openingLine(a, 'keys') !== '') wrong++ } })
    expect(wrong).toBe(0)
  })
  it('is the player’s own animal: the night’s big one, in its own coat', () => {
    const v = breachView(cut, []), its = v.entities.find((e) => e.key === 'opening:breaker')!
    expect(level.bigOne!.species).toBe(level.opening.pair.large)
    expect(its.over).toBeDefined()
  })
})

describe('the two others', () => {
  const ways: readonly (readonly [string, (a: BreachAct, i: number) => FirstPersonInput])[] = [
    ['he runs at the first moment he can', (a) => toward(a, true)],
    ['he waits, and walks', (a, i) => (i < 13 * TICK_HZ ? IDLE_INPUT : toward(a, false))],
    ['he waits till they run, and runs after them', (a) => (a.breach.opening?.shutters?.ran === undefined ? IDLE_INPUT : toward(a, true))],
  ]
  it.each(ways)('are out of the door before him: %s', (_name, hand) => {
    let i = 0, behind = 0
    play((a) => hand(a, i++), {
      stop: (a) => a.breach.opening?.beat === 'door',
      look: (a) => { const o = a.breach.opening!, his = planPoint(level, a.breach.player.at).v; if (o.beat === 'tunnel') for (const w of [0, 1]) { const x = oneOfTheTwo(level, o, w); if (x !== null && x.at.v > his - 0.4) behind++ } },
    })
    expect(behind).toBe(0)
  })
  it('and he does not see them again', () => {
    const seen = new Set<string>()
    const p = play((a) => toward(a, true), { look: (a) => { const o = a.breach.opening; if (o === null || o.beat === 'outside' || o.beat === 'map') for (const e of breachView(a, []).entities) if (e.key.startsWith('opening:desk:')) seen.add(e.key) } })
    expect([...seen]).toEqual([])
    expect(p.act.breach.opening).toBeNull()
  })
})

describe('the man outside', () => {
  const quiet = play((a) => toward(a, true))
  it('is eaten by one of the player’s own, by his lamp, once, and it always plays', () => {
    const { out } = level.opening
    expect(level.animals.find((a) => a.pen === out!.eater.pen)!.species).toBe(out!.eater.species)
    expect(kinds(quiet, 'eaten')).toHaveLength(1)
    expect(kinds(quiet, 'openingTakes')).toHaveLength(0)
    // The guard post's scene comes after it, as it always did, and he has the revolver and the map.
    expect(quiet.act.breach.armed).toBe(true)
    expect(quiet.act.breach.map).not.toBeNull()
  })
  it('is he who was taken in the room until 2026-12-27: his own radio asks for him, he is the opening’s death, and the card says where', () => {
    const asks = quiet.events.find((x) => x.e.kind === 'deskAsks')!.e as Extract<GameEvent, { kind: 'deskAsks' }>
    expect(asks.member).toBe(level.detail.inRoom)
    expect(quiet.act.breach.grabSeen).toBe(true)
    expect(quiet.act.breach.withYou).not.toContain(level.detail.inRoom)
    expect(endingCard(quiet.act).outside).toBe(level.opening.out!.eater.species)
    expect(level.rollCall.join(' ')).not.toMatch(/command center/)
  })
  it('comes to him: he has seen him, and is taken on the way, nearer than he stood', () => {
    const { out } = level.opening, n = (t: number): OutNight => ({ seconds: OUT_THERE.has + t, has: OUT_THERE.has, sure: 0, deaths: 0 }), you = openingPoint(level, { u: 0, v: -2 })
    let was = Infinity
    for (let t = -OUT_THERE.has; t < 0; t += 0.1) { const m = manAt(out!, n(t)), d = distance(m.at, you); expect(d).toBeLessThanOrEqual(was + 1e-9); was = d }
    expect(distance(out!.stands, you) - was).toBeGreaterThan(6)
    // His lamp goes up before he calls, and he faces him.
    const calls = manAt(out!, n(OUT_THERE.man.calls - OUT_THERE.has))
    expect(calls.lamp).toBeGreaterThan(0.9)
    expect(Math.abs(wrap(calls.yaw - Math.atan2(-(you.x - calls.at.x), -(you.z - calls.at.z))))).toBeLessThan(0.3)
  })
  it('it does not mind him who stands or walks', () => {
    let k = 0
    const walks = play((a) => toward(a, true), { outside: () => ({ ...IDLE_INPUT, moveZ: (k++ >> 5) % 2 === 0 ? 1 : -1 }) })
    expect(kinds(walks, 'openingTakes')).toHaveLength(0)
    expect(walks.seconds).toBeCloseTo(quiet.seconds, 1)
  })
  it('but it hears him run: its head comes up at him, and if he runs on it comes; standing still he is let go', () => {
    let k = 0, looked = 0
    const runs = (a: BreachAct): FirstPersonInput => (a.breach.opening!.out !== undefined && a.breach.opening!.out.seconds > OUT_THERE.has - 1 ? { ...IDLE_INPUT, sprint: true, moveZ: (k++ >> 3) % 2 === 0 ? 1 : -1 } : IDLE_INPUT)
    const p = play((a) => toward(a, true), { outside: runs, most: 200 })
    expect(kinds(p, 'openingTakes').length).toBeGreaterThan(0)
    expect(kinds(p, 'openingTakes').length).toBeLessThanOrEqual(OUT_THERE.hears.most)
    expect(p.act.breach.opening).toBeNull()
    // Eight tenths of a second of it, and then not a step.
    let ran = 0
    const stops = play((a) => toward(a, true), { outside: (a) => { const n = a.breach.opening!.out; if (n !== undefined && n.seconds > n.has + 3.4 && ran < 0.6 * TICK_HZ) { ran++; return { ...IDLE_INPUT, sprint: true, moveZ: (ran >> 3) % 2 === 0 ? 1 : -1 } } return IDLE_INPUT }, look: (a) => { if (a.breach.opening?.out?.still !== undefined) looked++ } })
    expect(looked).toBeGreaterThan(TICK_HZ)
    expect(kinds(stops, 'openingTakes')).toHaveLength(0)
  })
  it('the big one is off by the time he has the map: the way on is open', () => {
    expect(distance(quiet.act.breach.headline.at, quiet.act.breach.player.at)).toBeGreaterThan(24)
  })
  it.each(['compact', 'sprawling', 'exposed'] as const)('stands on open ground eleven to thirteen metres out in the line of the door, in the open to him: %s', (name) => {
    const on = name === 'compact' ? level : cutOf(name).level, out = on.opening.out!, you = openingPoint(on, { u: 0, v: -2 })
    expect(distance(you, out.mark)).toBeGreaterThan(10.9)
    expect(distance(you, out.mark)).toBeLessThan(13.1)
    // Whoever just walks out has it before him.
    const here = planPoint(on, out.mark)
    expect(Math.abs(Math.atan2(here.u, -2 - here.v))).toBeLessThan(0.36)
    const solids = on.geometry.colliders.filter((c) => (c.blocksMove || c.blocksSight) && !c.id.startsWith('land:lamp:')), near = (p: { readonly x: number; readonly z: number }): number => Math.min(...solids.map((c) => signedDistance(c.shape, p).distance))
    for (const k of [0.3, 0.45, 0.6, 0.75, 0.9]) { const p = lerp(you, out.mark, k); expect(solids.filter((c) => signedDistance(c.shape, p).distance <= 0).map((c) => c.id), `on the way ${k}`).toEqual([]) }
    expect(near(out.mark)).toBeGreaterThan(2.5)
    expect(near(out.stands)).toBeGreaterThan(0.6)
  })
})

describe('with no hunter out on his island', () => {
  it('the one from the shutters runs him down, and through nothing: the lamp stands off its way', () => {
    const bare = { ...level, animals: level.animals.filter((a) => !HUNTERS_BY_SIZE.includes(a.species)), bigOne: { ...level.bigOne!, species: 'triceratops' as const } }, out = outOf(bare)
    expect(out.eater.species).toBe('triceratops')
    for (let t = -OUT_THERE.comes; t < OUT_THERE.over; t += 0.1) {
      const it = eaterAt(out, { seconds: OUT_THERE.has + t, has: OUT_THERE.has, sure: 0, deaths: 0 })
      if (it === null) continue
      // Its body, from its nose to its tail, four metres each way.
      const f = { x: -Math.sin(it.facing), z: -Math.cos(it.facing) }
      for (let k = -4; k <= 4; k++) expect(distance({ x: it.at.x + f.x * k, z: it.at.z + f.z * k }, out.lamp.at), t.toFixed(1)).toBeGreaterThan(1.3)
    }
  })
})

describe('a night that begins at the door', () => {
  it('does not begin at the desk: he stands outside, the man is dead, and the guard post’s scene has him armed in a few seconds', () => {
    let act = oneNight('compact'), i = 0
    expect(act.breach.opening?.beat).toBe('map')
    expect(planPoint(level, act.breach.player.at).v).toBeLessThan(0)
    const kindsSeen = new Set<string>()
    for (; i < 30 * TICK_HZ && act.breach.opening !== null; i++) { const step = stepNight(act); act = step.act; for (const e of step.events) kindsSeen.add(e.kind) }
    expect(act.breach.opening).toBeNull()
    expect(act.breach.armed).toBe(true)
    expect(i / TICK_HZ).toBeLessThan(12)
    expect(kindsSeen.has('eaten')).toBe(false)
  })
})

describe('its pictures', () => {
  it('make nothing new after the first: whatever has a turn in it is there from the cut, so none is held up', () => {
    const key = (e: EntityView): string => `${e.key}|${e.asset}|${e.variant ?? 0}`, first = new Set(breachView(cut, []).entities.filter((e) => e.key.startsWith('opening:')).map(key)), late = new Set<string>()
    let i = 0
    play((a) => (i++ < 34 * TICK_HZ ? IDLE_INPUT : toward(a, true)), { stop: (a) => a.breach.opening?.out !== undefined && a.breach.opening.out.seconds > a.breach.opening.out.has + OUT_THERE.over, look: (a) => { for (const e of breachView(a, []).entities) if (e.key.startsWith('opening:') && !first.has(key(e))) late.add(key(e)) } })
    expect([...late]).toEqual([])
  })
  it('and leave there what he saw: the lamp over it, the man’s own, burning, and his radio', () => {
    const { act } = play((a) => toward(a, true)), v = breachView(act, [])
    for (const k of ['opening:post', 'opening:lamp', 'opening:radio']) expect(v.entities.some((e) => e.key === k), k).toBe(true)
    expect(v.lamps.find((l) => l.key === 'lamp:his')?.on).toBe(true)
    expect(v.entities.some((e) => e.key === 'opening:eater')).toBe(false)
  })
})
