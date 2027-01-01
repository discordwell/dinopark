/**
 * lane/no-screen, 2026-12-22 (R237, R238): the night with no screen as a player meets it: six and no more, a click on a fired chamber,
 * loading one at a time that can be stopped, the sights as the sight, the hand that never lies, and every other night left as it was.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type Actor, type BreachState, type FirstPersonInput, type Hit } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { MemberId, Seed, SiteCell, Tick } from '../../contract/ids.ts'
import { advanceBreach } from '../acts/breach.ts'
import { AIM, ARM, BINDING, LOOK_IN, LOOSE, REVOLVER, SWAP } from '../data/ownHands.ts'
import { JOB } from '../data/breach.ts'
import { TRUCE } from '../data/animals.ts'
import { TICK_HZ } from '../data/scale.ts'
import { nightOf } from '../frontback/night.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { levelColliders } from '../../level/geometry.ts'
import { collidersIn } from '../geom/colliders.ts'
import { signedDistance } from '../geom/shapes.ts'
import { leverStand } from '../scripted/ownHandsBot.ts'
import { atTheDoor } from '../testing/cut.ts'
import { oneNight } from '../testing/oneNight.ts'
import { groundAt } from '../ground/world.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { breachView } from '../view/firstPersonView.ts'
import { withWay } from './mapNight.ts'
import { letDown } from './cylinder.ts'
import { aimOf, lineOf, withNoScreen } from './ownHands.ts'
import { doorRelaysOf, rackAt, rackPoint, refugeDark } from './power.ts'
import { atTheDoorAgain } from './hits.ts'
import { shutThings } from './shutThings.ts'
import { usableOf } from './usable.ts'
import { looseNow } from './looseRounds.ts'
import { clearBelow } from './roomPlace.ts'
import { lostRounds } from '../testing/roundsFound.ts'
import * as exact from '../geom/exactMath.ts'

type Hold = Partial<FirstPersonInput>
function step(act: BreachAct, input: Hold) {
  const next = advanceBreach(act, { ...IDLE_INPUT, ...input })
  if (!next.ok || next.state.act !== 'breach') throw new Error('left the breach')
  return { act: next.state, events: next.events }
}
/** `ticks` of `hold`, every event met. */
function run(act: BreachAct, hold: Hold, ticks: number, until: (a: BreachAct, e: readonly GameEvent[]) => boolean = () => false) {
  const events: GameEvent[] = []
  let now = act
  let n = 0
  for (; n < ticks; n++) {
    const s = step(now, hold)
    now = s.act
    events.push(...s.events)
    if (until(now, s.events)) { n++; break }
  }
  return { act: now, events, ticks: n }
}
const night = (park: Parameters<typeof referencePark>[0]): BreachAct => {
  const found = referencePark(park)
  return withWay(atTheDoor(nightOf(found.park, found.seed as Seed).act), 'map')
}
/** Out of the guard post's scene, with nothing alive near enough to matter. */
const out = ((): BreachAct => {
  let act = withNoScreen(night('compact'))
  while (act.breach.opening !== null) act = step(act, {}).act
  // The paper the scene put in the hands is down.
  act = run(act, {}, 2 * TICK_HZ).act
  return { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } }
})()
const withHands = (act: BreachAct, hands: Partial<NonNullable<BreachState['hands']>>, more: Partial<BreachState> = {}): BreachAct => ({ ...act, breach: { ...act.breach, ...more, hands: { ...act.breach.hands!, ...hands } } })
const kinds = (events: readonly GameEvent[], ...of: string[]) => events.filter((e) => of.includes(e.kind))
const ticks = (seconds: number): number => Math.round(seconds * TICK_HZ)
/** The player stood at `at` looking at `to`. */
const stood = (act: BreachAct, at: Vec2, to: Vec2): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at, yaw: exact.atan2(-(to.x - at.x), -(to.z - at.z)), pitch: 0, cooldown: 0 } } })

describe('six rounds, counted by whoever fires them', () => {
  it('fires six, each a pull of the trigger, and then clicks; nothing changes the gun when there is no other', () => {
    let act = run(out, { aim: true }, ticks(1)).act
    const events: GameEvent[] = []
    for (let i = 0; i < 8; i++) {
      const pulled = step(act, { fire: true, aim: true })
      const after = run(pulled.act, { aim: true }, ticks(1))
      events.push(...pulled.events, ...after.events)
      act = after.act
    }
    expect(kinds(events, 'shot')).toHaveLength(REVOLVER.chambers)
    expect(kinds(events, 'dryFire').length).toBeGreaterThanOrEqual(2)
    expect(act.breach.rounds).toBe(0)
    expect(act.breach.hands!.chambers.every((c) => c === 'spent')).toBe(true)
  })

  // Playtest one-2, 136: a click while the gun still came down from the last shot fired it over half a second later, at nothing.
  it('never goes off long after the press: one too early is lost, one in the last moment goes with the next', () => {
    const fired = run(step(out, { fire: true }).act, {}, ticks(1), (_, e) => kinds(e, 'shot').length > 0).act
    const early = run(step(run(fired, {}, ticks(0.2)).act, { fire: true }).act, {}, ticks(2))
    expect(kinds(early.events, 'shot'), 'a press long before').toHaveLength(0)
    const soon = run(step(run(fired, {}, fired.breach.player.cooldown - 2).act, { fire: true }).act, {}, ticks(0.4))
    expect(kinds(soon.events, 'shot'), 'a press in the last moment').toHaveLength(1)
  })

  // far-4, 1121 to 1126: "a click given while the sights come up goes off later and where the gun then points", one of his last two rounds into a stone; "a second click in the meantime is a second round".
  it('pressed as it comes up to the eye it waits for the sights, once however often it is pressed, and not at all once it is let down', () => {
    const aims = { aim: true }, first = step(out, aims).act
    let act = run(first, aims, 2).act
    const events: GameEvent[] = []
    for (let i = 0; i < 2 * TICK_HZ; i++) {
      const s = step(act, { ...aims, fire: i === 0 || i === 4 })
      if (kinds(s.events, 'shot').length > 0) expect(act.breach.hands!.raised, 'the sights stand').toBe(1)
      act = s.act
      events.push(...s.events)
    }
    expect(kinds(events, 'shot')).toHaveLength(1)
    const let_ = run(step(run(first, aims, 2).act, { ...aims, fire: true }).act, {}, 2 * TICK_HZ)
    expect(kinds(let_.events, 'shot', 'dryFire')).toHaveLength(0)
    // From the hip it is as it was: at once.
    expect(kinds(run(step(out, { fire: true }).act, {}, ticks(REVOLVER.pullSeconds) + 1).events, 'shot')).toHaveLength(1)
  })
  // far-10, 2026-12-27 (887): "Pressed again, gun not ready; the shot went off 0.6 s LATER when it had already turned its head away; it died. I did not want that one any more."
  it('a press that waits is forgotten in a fifth of a second, and at once where the gun is taken off what it was on', () => {
    const aims = { aim: true }, up = (left: number): BreachAct => { let act = out; while (1 - act.breach.hands!.raised > left / AIM.raiseSeconds.pistol) act = step(act, aims).act; return act }
    const shots = (left: number, turn = 0): number => {
      const pressed = step(up(left), { ...aims, fire: true })
      return kinds([...pressed.events, ...run(step(pressed.act, { ...aims, yawDelta: turn }).act, aims, 2 * TICK_HZ).events], 'shot').length
    }
    expect(shots(0.15)).toBe(1)
    expect(shots(0.36)).toBe(0)
    expect(shots(0.15, 0.03)).toBe(1)
    expect(shots(0.15, 0.2)).toBe(0)
    // And so with the press that waits for the gun to come down from a shot.
    const fired = run(step(out, { fire: true }).act, {}, ticks(1), (_, e) => kinds(e, 'shot').length > 0).act, last = run(fired, {}, fired.breach.player.cooldown - 3).act
    expect(kinds(run(step(last, { fire: true }).act, {}, ticks(0.5)).events, 'shot')).toHaveLength(1)
    expect(kinds(run(step(step(last, { fire: true }).act, { yawDelta: 0.3 }).act, {}, ticks(0.5)).events, 'shot')).toHaveLength(0)
  })
  it('is heard farther than the rifle, and wakes no more than one shot does', () => {
    const { events } = run(step(out, { fire: true }).act, {}, ticks(0.5))
    const noise = kinds(events, 'noise').map((e) => (e.kind === 'noise' ? e.noise : null)).find((n) => n?.kind === 'shot')
    expect(noise?.cells).toBeGreaterThan(TRUCE.noise.shot.cells)
  })

  it('at the click, with rounds in the rifle, the hands go to the rifle; before it they do not', () => {
    const slung = withHands(out, { chambers: Array.from({ length: 6 }, (_, i) => (i === 0 ? 'live' : 'spent') as 'live' | 'spent') }, { rounds: 1, mapNight: { ...out.breach.mapNight!, holstered: { gun: 'rifle', rounds: 3 } } })
    const last = run(step(slung, { fire: true }).act, {}, ticks(2))
    expect(kinds(last.events, 'shot')).toHaveLength(1)
    expect(last.act.breach.mapNight!.gun, 'nothing told you it was empty').toBe('pistol')
    const click = run(step(last.act, { fire: true }).act, {}, ticks(2))
    expect(kinds(click.events, 'dryFire')).toHaveLength(1)
    expect(click.act.breach.mapNight!.gun).toBe('rifle')
    expect(click.act.breach.rounds).toBe(3)
  })
})

describe('the cylinder looked into and loaded', () => {
  const two = withHands(out, { chambers: ['live', 'live', 'spent', 'spent', 'spent', 'spent'], loose: 5 }, { rounds: 2 })

  it('a look alone loads nothing', () => {
    const looked = run(two, { open: true }, ticks(LOOK_IN.openSeconds + LOOK_IN.lookSeconds) - 1)
    const shut = run(looked.act, {}, ticks(1))
    expect(shut.act.breach.hands!.open).toBe(0)
    expect(shut.act.breach.rounds).toBe(2)
    expect(shut.act.breach.hands!.loose).toBe(5)
  })

  it('held on, the cases fall out and rounds go in one at a time; let go after two, there are four in it and three in the coat', () => {
    const loading = run(two, { open: true }, ticks(20), (a) => a.breach.rounds === 4)
    expect(kinds(loading.events, 'hands').map((e) => (e.kind === 'hands' ? e.did : ''))).toEqual(['open', 'cases', 'turn', 'turn', 'round', 'turn', 'round'])
    const shut = run(loading.act, {}, ticks(1)).act.breach
    expect(shut.rounds).toBe(4)
    expect(shut.hands!.loose).toBe(3)
    // Shut with two chambers empty, a live one still comes up next: four shots, then the click.
    let act = run(loading.act, {}, ticks(1)).act
    const events: GameEvent[] = []
    for (let i = 0; i < 5; i++) {
      const r = run(step(act, { fire: true }).act, {}, ticks(1))
      act = r.act
      events.push(...r.events)
    }
    expect(kinds(events, 'shot')).toHaveLength(4)
    expect(kinds(events, 'dryFire')).toHaveLength(1)
  })

  // Playtest one-1, 146: a third of a second on the key, and "the magazine shows for a blink and its lower end is off the picture".
  it('a tap is a whole look: it comes all the way out, stays to be counted, and shuts by itself; a run or a shot wanted shuts it at once', () => {
    const none = withHands(two, { loose: 0 }, {}), tapped = run(none, { open: true }, 4).act
    const wide = run(tapped, {}, ticks(2), (a) => a.breach.hands!.open === 1)
    expect(wide.act.breach.hands!.open).toBe(1)
    const seen = run(wide.act, {}, ticks(3), (a) => a.breach.hands!.open < 1)
    expect(seen.ticks / TICK_HZ).toBeGreaterThan(LOOK_IN.lookSeconds - 0.1)
    const shut = run(seen.act, {}, ticks(1)).act.breach
    expect([shut.hands!.open, shut.rounds, shut.hands!.loose]).toEqual([0, 2, 0])
    for (const wanted of [{ sprint: true, moveZ: 1 }, { aim: true }]) expect(run(wide.act, wanted, ticks(LOOK_IN.shutSeconds) + 1).act.breach.hands!.open).toBe(0)
  })

  // 2027-01-01 (the night played by hand, C 790, D 1283: "saw brass in the rifle, took it for loaded: two dry clicks"; the clap of an empty cylinder taken for a reload by three of four).
  it('with nothing to put in, what is spent falls out, he sees six empty chambers and lets it slowly to, and it is not heard as a gun that was loaded', () => {
    const empty = withHands(out, { chambers: Array(6).fill('spent') as 'spent'[], loose: 0 }, { rounds: 0 })
    for (const press of [4, ticks(4)]) {
      const r = run(run(empty, { open: true }, press).act, {}, ticks(6)), all = [...run(empty, { open: true }, press).events, ...r.events]
      expect(kinds(all, 'hands').map((e) => (e.kind === 'hands' ? e.did : ''))).toEqual(['open', 'cases', 'eased'])
      expect(r.act.breach.hands!.chambers).toEqual(Array(6).fill('empty'))
    }
    const shuts = (act: BreachAct): number => { const wide = run(act, { open: true }, ticks(LOOK_IN.openSeconds + LOOK_IN.none.lookSeconds + LOOK_IN.casesSeconds)).act; return run(wide, {}, ticks(3), (a) => a.breach.hands!.open === 0).ticks }
    expect(shuts(empty)).toBeGreaterThan(1.5 * ticks(LOOK_IN.shutSeconds))
  })
  it('an empty rifle shows no brass, in his hands or looked into', () => {
    const rifle = (rounds: number): BreachAct => ({ ...out, breach: { ...out.breach, rounds, mapNight: { ...out.breach.mapNight!, gun: 'rifle' as const, holstered: { gun: 'pistol' as const, rounds: 0 } } } })
    for (const rounds of [0, 4]) for (const open of [0, 1]) expect(breachView(withHands(rifle(rounds), { open }), []).hands!.magazine).toMatchObject({ rounds, out: open })
  })

  // Playtest far-4, 107 and 184: it took the two rounds by the guard post, pressed the key to see what they were, saw a cylinder with nothing put in, and never learned.
  it('a tap with rounds in the coat loads them, and shuts by itself; the sights asked for shut it before', () => {
    const tapped = run(two, { open: true }, 4).act, done = run(tapped, {}, ticks(12), (a) => a.breach.hands!.open === 0).act.breach
    expect([done.rounds, done.hands!.loose, done.hands!.pressed]).toEqual([6, 1, undefined])
    const one = run(tapped, {}, ticks(12), (a) => a.breach.rounds === 3).act, shut = run(one, { aim: true }, ticks(1)).act.breach
    expect([shut.hands!.open, shut.rounds]).toEqual([0, 3])
  })

  it('takes both hands: no run and no lever while it is open', () => {
    const open = run(two, { open: true }, ticks(1)).act
    expect(run(open, { open: true, sprint: true, moveZ: 1 }, ticks(1)).act.breach.player.stance).toBe('walk')
  })

  // The owner, 2026-12-27: "loading bullets into the revolver being off". Until then the trigger did nothing with the cylinder out.
  it('a shot in need shuts it at once, wherever he is with it, and goes with that one press; R held on does not open it again till it is let go of', () => {
    for (const at of [0.3, 1, 1.4, 2.2, 2.7, 3]) {
      const open = run(two, { open: true }, ticks(at)).act, live = open.breach.rounds
      const shot = run(step(open, { open: true, fire: true }).act, { open: true }, ticks(1), (_, e) => kinds(e, 'shot').length > 0)
      expect([at, shot.act.breach.rounds]).toEqual([at, live - 1])
      expect(shot.ticks / TICK_HZ).toBeLessThan(LOOK_IN.snapSeconds + REVOLVER.pullSeconds + 0.1)
      const held = run(shot.act, { open: true }, ticks(1)).act
      expect(held.breach.hands!.open).toBe(0)
      expect(run(run(held, {}, 2).act, { open: true }, ticks(LOOK_IN.openSeconds) + 1).act.breach.hands!.open).toBe(1)
    }
  })

  it('each round goes into the chamber before his thumb, the cylinder is turned on a click for each, and stopped after any of them a live one comes up next', () => {
    for (const left of [0, 1, 2]) for (let goes = 1; goes + left <= 6; goes++) {
      let act = withHands(out, { chambers: Array.from({ length: 6 }, (_, i) => (i < left ? 'live' : 'spent') as 'live' | 'spent'), loose: 6 }, { rounds: left })
      for (let n = 0; n < ticks(20) && act.breach.rounds < left + goes; n++) {
        const was = act.breach, now = step(act, { open: true })
        if (now.act.breach.rounds > was.rounds) expect(was.hands!.chambers[0]).toBe('empty')
        act = now.act
      }
      const { act: shut, events } = run(act, {}, ticks(1)), h = shut.breach.hands!
      expect([left, goes, h.chambers[0], h.chambers.filter((c) => c === 'live').length, h.loose, h.turn, h.palm]).toEqual([left, goes, 'live', left + goes, 6 - goes, undefined, undefined])
      expect(kinds(events, 'hands').at(-1)).toMatchObject({ did: 'shut' })
      // As many shots as rounds, and not a click between them.
      expect(h.chambers.lastIndexOf('live')).toBe(left + goes - 1)
    }
  })

  it('the first round takes him longer and the last two he hurries, and six take him as long as ever', () => {
    let act = withHands(out, { chambers: Array(6).fill('spent') as 'spent'[], loose: 6 }, { rounds: 0 })
    const home: number[] = []
    for (let t = 0; act.breach.rounds < 6; t++) { const was = act.breach.rounds; act = step(act, { open: true }).act; if (act.breach.rounds > was) home.push(t) }
    const apart = home.slice(1).map((t, i) => t - home[i]!)
    expect(apart[0]!).toBeGreaterThan(apart[2]!)
    expect(Math.max(apart[3]!, apart[4]!)).toBeLessThan(apart[2]!)
    const whole = (run(act, {}, ticks(1), (a) => a.breach.hands!.open === 0).ticks + home[5]!) / TICK_HZ
    expect(whole).toBeGreaterThan(6.5)
    expect(whole).toBeLessThan(7.2)
  })
  it('his hands shake with a hunter near that he knows of, and not for one he cannot know of', () => {
    const open = run(two, { open: true }, ticks(1)).act, near = open.breach.actors.findIndex((a) => a.pack !== null), at = { x: open.breach.player.at.x + 6, z: open.breach.player.at.z }
    const with_ = (knows: 'coming' | 'unaware'): BreachAct => ({ ...open, breach: { ...open.breach, actors: open.breach.actors.map((a, i) => (i === near ? { ...a, mode: 'rest' as const, at } : a)), prowl: [{ pack: open.breach.actors[near]!.pack!, knows }] as unknown as NonNullable<BreachState['prowl']> } })
    expect(breachView(open, []).hands!.shakes).toBeUndefined()
    expect(breachView(with_('coming'), []).hands!.shakes).toBe(true)
    expect(breachView(with_('unaware'), []).hands!.shakes).toBeUndefined()
  })

  it('from the first round to the last his hands are never at nothing', () => {
    let act = run(withHands(out, { chambers: ['live', 'spent', 'live', 'spent', 'spent', 'spent'], loose: 4 }, { rounds: 2 }), { open: true }, ticks(LOOK_IN.openSeconds + LOOK_IN.lookSeconds) + 2).act
    while (act.breach.rounds < 6) {
      expect(act.breach.hands!.loading !== undefined || act.breach.hands!.turn !== undefined, JSON.stringify(act.breach.hands!.chambers)).toBe(true)
      act = step(act, { open: true }).act
    }
  })

  it('only the spent cases fall, once, and lie where he stood', () => {
    const fell = run(two, { open: true }, ticks(3)), lots = fell.act.breach.hands!.dropped!
    expect(kinds(fell.events, 'hands').filter((e) => e.kind === 'hands' && e.did === 'cases')).toMatchObject([{ count: 4 }])
    expect(lots.map((d) => [d.at, d.from])).toEqual([[two.breach.player.at, [2, 3, 4, 5]]])
    const seen = breachView(fell.act, []).hands!.cases!
    expect(seen).toHaveLength(1)
    expect(seen[0]!.at.y).toBeCloseTo(groundAt(two.level, two.breach.player.at), 2)
  })

  it('puts the map down for it, and for the sights', () => {
    const up = run(out, { map: true }, ticks(1)).act
    expect(up.breach.map!.raisedSeconds).toBeGreaterThan(0)
    expect(step(up, { map: true, open: true }).act.breach.map!.raisedSeconds).toBe(0)
    expect(step(up, { map: true, aim: true }).act.breach.map!.raisedSeconds).toBe(0)
  })
})

// Playtest far-11, 2026-12-27 (656), wounded, a raptor round him, the revolver just fired: "my Q came through only the second time"; "in a fight one forgives it hardly".
describe('a key pressed for his hands is kept till they are free', () => {
  const both = withHands(out, { chambers: Array(6).fill('live') as 'live'[], loose: 3 }, { rounds: 6, mapNight: { ...out.breach.mapNight!, gun: 'pistol', holstered: { gun: 'rifle', rounds: 3 } } })
  const gun = (a: BreachAct) => a.breach.mapNight!.gun, changed = ticks(SWAP.seconds) + 1
  /** Q for one tick, then `hold`. */
  const q = (act: BreachAct, hold: Hold = {}, n = changed) => run(step(act, { ...hold, swap: true }).act, hold, n)

  it('Q at any tick from the trigger on changes the gun, and a shot does not hold it up', () => {
    for (let after = 0; after <= ticks(REVOLVER.pullSeconds + REVOLVER.againSeconds) + 1; after++) {
      const { act, events } = q(run(step(both, { fire: true }).act, {}, after).act, {}, changed + ticks(REVOLVER.pullSeconds))
      expect([after, gun(act), act.breach.hands!.swap]).toEqual([after, 'rifle', undefined])
      expect(kinds(events, 'drawn'), `${after} ticks after`).toHaveLength(1)
    }
  })
  it('with the cylinder out it is shut at once for it, R held or not, and no round is lost', () => {
    const some = withHands(both, { chambers: ['live', 'spent', 'spent', 'spent', 'spent', 'spent'] }, { rounds: 1 })
    for (const at of [0.2, 0.6, 1.5, 2.6, 3.1]) for (const hold of [{}, { open: true }]) {
      const opened = run(some, { open: true }, ticks(at)).act, { act } = q(opened, hold, changed + ticks(LOOK_IN.snapSeconds) + 1), h = act.breach.hands!
      expect([at, gun(act), h.open, act.breach.mapNight!.holstered!.rounds + h.loose]).toEqual([at, 'rifle', 0, 4])
    }
  })
  it('with the paper up it goes down for it; at a lever, or with a dressing half on, it comes when he has done', () => {
    expect(gun(q(run(both, { map: true }, ticks(1)).act, { map: true }).act)).toBe('rifle')
    const relay = both.level.relays.find((r) => r.id === doorRelaysOf(both.level)[0])!, pulls = q(run(stood(both, leverStand(relay), relay.box), { use: true }, 10).act, { use: true }, 20).act
    expect(gun(pulls)).toBe('pistol')
    expect(gun(run(pulls, {}, changed).act)).toBe('rifle')
    const binds = q(withHands(both, { binding: 10 }), {}, 20).act
    expect(gun(binds)).toBe('pistol')
    expect(gun(run(binds, {}, ticks(BINDING.seconds) + changed).act)).toBe('rifle')
  })
  it('while they change already he is asking for the one he had; but never back to an empty one, which he changed from', () => {
    expect(gun(q(run(step(both, { swap: true }).act, {}, 5).act, {}, 2 * changed).act)).toBe('pistol')
    const dry = withHands(both, { chambers: Array(6).fill('spent') as 'spent'[] }, { rounds: 0 }), clicked = run(step(dry, { fire: true }).act, {}, ticks(REVOLVER.pullSeconds) + 4).act
    expect(clicked.breach.hands!.swap?.to).toBe('rifle')
    expect(gun(q(clicked, {}, 2 * changed).act)).toBe('rifle')
  })
  // Playtest day-6, 2026-12-27 (658), an open mouth over him: "a click on the trigger while the gun is changing is lost without a sound".
  it('the trigger clicked while they change goes off with the gun that comes, once, as soon as that is in his hands, from the hip or at the sights', () => {
    for (const aim of [false, true]) for (let at = 1; at < ticks(SWAP.seconds); at += 3) for (const turn of [0, 0.3]) {
      const hold: Hold = aim ? { aim: true } : {}, changing = run(step(both, { ...hold, swap: true }).act, hold, at).act
      const { act, events } = run(step(changing, { ...hold, fire: true, yawDelta: turn }).act, hold, 3 * changed), again = run(step(changing, { ...hold, fire: true }).act, hold, 2)
      expect([aim, at, kinds(events, 'shot').length, act.breach.rounds, act.breach.mapNight!.holstered!.rounds]).toEqual([aim, at, 1, 2, 6])
      const soon = run(step(changing, { ...hold, fire: true }).act, hold, 3 * changed, (_, e) => kinds(e, 'shot').length > 0)
      expect(soon.ticks / TICK_HZ, `${aim} ${at}`).toBeLessThan(SWAP.seconds - at / TICK_HZ + (aim ? AIM.raiseSeconds.rifle : 0) + 0.12)
      if (again.act.breach.hands!.swap === undefined) continue
      const twice = step(again.act, { ...hold, fire: true })
      expect(kinds([...twice.events, ...run(twice.act, hold, 3 * changed).events], 'shot'), 'two clicks, one shot').toHaveLength(1)
    }
  })
  it('a click as Q is pressed waits for the gun that comes; with a dressing going on it waits for that; at the gate he has gone through it is no shot on the next ground', () => {
    expect(kinds(run(step(both, { swap: true, fire: true }).act, {}, 2 * changed).events, 'shot', 'drawn').map((e) => e.kind)).toEqual(['drawn', 'shot'])
    const binds = step(withHands(both, { binding: 20 }), { fire: true }), after = run(binds.act, {}, ticks(BINDING.seconds) + 10)
    expect(kinds(after.events, 'shot')).toHaveLength(1)
    expect(letDown(run(step(both, { swap: true }).act, { fire: true }, 2).act.breach.hands!)).not.toHaveProperty('shoots')
  })
  it('R tapped while they change, or as he pulls, opens what he then has; Q with one gun is not kept for the day he finds another', () => {
    expect(kinds(run(step(run(step(both, { swap: true }).act, {}, 5).act, { open: true }).act, {}, 2 * changed).events, 'hands')[0]).toMatchObject({ did: 'open', gun: 'rifle' })
    expect(kinds(run(step(step(both, { fire: true }).act, { open: true }).act, {}, ticks(1)).events, 'hands')[0]).toMatchObject({ did: 'open', gun: 'pistol' })
    const { holstered, ...one } = both.breach.mapNight!, alone = q({ ...both, breach: { ...both.breach, mapNight: one } }, {}, 3).act
    expect(gun(run({ ...alone, breach: { ...alone.breach, mapNight: { ...alone.breach.mapNight!, holstered: holstered! } } }, {}, changed).act)).toBe('pistol')
  })
})

describe('the sights are the sight', () => {
  it('at the eye a round goes exactly where the picture has the sights; from the hip it is a guess within its bounds', () => {
    const eye = run(out, { aim: true, moveZ: 1 }, ticks(1)).act.breach
    expect(eye.hands!.raised).toBe(1)
    const at = aimOf(eye)
    const line = lineOf(7, eye)
    expect(line).toEqual({ yaw: eye.player.yaw + at.yaw, pitch: eye.player.pitch + at.pitch, atEye: true })
    expect(breachView({ ...out, breach: eye }, []).hands!.aim).toEqual(at)
    const off = Array.from({ length: 200 }, (_, i) => lineOf(7, { ...out.breach, tick: (out.breach.tick + i) as never }).yaw - out.breach.player.yaw)
    expect(Math.max(...off.map(Math.abs))).toBeLessThanOrEqual(AIM.hip.pistol.across)
    expect(Math.max(...off.map(Math.abs))).toBeGreaterThan(AIM.hip.pistol.across / 2)
  })
})

describe('the hand never lies: it goes to what use does, and use does nothing else', () => {
  const relay = out.level.relays.find((r) => r.id === doorRelaysOf(out.level)[0])!
  const before = stood(out, leverStand(relay), relay.box)

  it('goes to a lever before you and not from behind it, nor with your back to it', () => {
    expect(usableOf(before.level, before.breach)?.kind).toBe('lever')
    expect(breachView(before, []).hands!.reach?.grip).toBe('lever')
    const away = stood(out, leverStand(relay), { x: 2 * leverStand(relay).x - relay.box.x, z: 2 * leverStand(relay).z - relay.box.z })
    expect(breachView(away, []).hands!.reach).toBeNull()
    expect(run(away, { use: true }, ticks(JOB.pullSeconds * 2)).act.breach.relaysOn[relay.id]).toBe(false)
  })

  it('the bar sticks, gives and comes home; let go half way it springs back, but not to the top', () => {
    const half = run(before, { use: true }, ticks(20), (a) => (a.breach.relayProgress[relay.id] ?? 0) > 0.5 * JOB.pullSeconds)
    const let1 = run(half.act, {}, ticks(2)).act.breach.relayProgress[relay.id]! / JOB.pullSeconds
    expect(let1).toBeGreaterThan(0.2)
    expect(let1).toBeLessThan(0.5)
    const home = run(before, { use: true }, ticks(20), (a) => a.breach.relaysOn[relay.id] === true)
    expect(home.ticks / TICK_HZ).toBeGreaterThan(JOB.pullSeconds)
    expect(home.ticks / TICK_HZ).toBeLessThan(JOB.pullSeconds + 1.5)
    expect(kinds(home.events, 'hands').map((e) => (e.kind === 'hands' ? e.did : ''))).toEqual(['stick', 'give', 'stick', 'give'])
  })

  it('a locker with rounds in it gives them from any side, and never says it is empty', () => {
    const cell = out.level.stations.map((s) => s.cell).find((c) => rackAt(out.level, out.breach, c) > 0 && !refugeDark(out.level, out.breach.relaysOn, c))!
    const p = rackPoint(out.level, cell)
    for (const [dx, dz] of [[0, 1.4], [0, 0.6], [0.2, 0.1], [0, -0.3], [1.2, 0], [-1.2, 0.2]] as const) {
      const near = stood(out, { x: p.x + dx, z: p.z + dz }, p)
      expect(breachView(near, []).hands!.reach?.grip, `from ${dx}, ${dz}`).toBeDefined()
      const events = step({ ...near, breach: { ...near.breach, player: { ...near.breach.player, inside: cell } } }, { use: true }).events
      expect(kinds(events, 'refilled'), `from ${dx}, ${dz}`).toHaveLength(1)
      expect(kinds(events, 'rackEmpty')).toHaveLength(0)
    }
  })

  // Found playing it (2026-12-22): inside a station the hand went to the locker that stands outside, through the wall.
  it('nor through a wall: from the room of a station its locker outside is not in reach', () => {
    const act = oneNight('exposed')
    const { level } = act
    const cell = level.stations.find((s) => s.rounds > 0)!.cell
    const p = rackPoint(level, cell)
    const from = (dz: number) => usableOf(level, { ...act.breach, player: { ...act.breach.player, at: { x: p.x, z: p.z + dz }, feet: groundAt(level, p), yaw: dz < 0 ? Math.PI : 0 } })
    expect(from(-1.75)).toBeNull()
    expect(from(1)?.kind).toBe('rack')
  }, 120_000)
  it('rounds on the ground go in the coat with one press, once', () => {
    const lying = out.level.loose![0]!
    const near = stood(out, { x: lying.at.x + 0.8, z: lying.at.z }, lying.at)
    expect(breachView(near, []).hands!.reach?.grip).toBe('take')
    const took = run(near, { use: true }, 2)
    expect(took.act.breach.hands!.loose).toBe(lying.rounds)
    expect(kinds(run(took.act, {}, 2).events, 'roundsTaken')).toHaveLength(0)
    expect(breachView(took.act, []).hands!.reach).toBeNull()
  })
})

// Playtest day-3, 2026-12-26 (257): two cartridges from a flare lay half a night in his coat; the revolver clicked six times in two fights.
describe('rounds taken up go into an empty revolver by themselves', () => {
  // The opening's large one has gone from the guard post by then.
  const lying = out.level.loose![0]!, near = stood(run(out, {}, ticks(4)).act, { x: lying.at.x + 0.8, z: lying.at.z }, lying.at)
  const spent = Array(6).fill('spent') as 'spent'[]
  const slung = withHands(near, { chambers: spent }, { rounds: 4, mapNight: { ...near.breach.mapNight!, gun: 'rifle', holstered: { gun: 'pistol', rounds: 0 } } })
  const taken = (act: BreachAct): BreachAct => run(act, { use: true }, 4).act
  /** What is in the revolver, in the coat, in the hand and in the gun in the hand. */
  const has = ({ breach: b }: BreachAct) => ({ in: b.hands!.chambers.filter((c) => c === 'live').length, coat: b.hands!.loose, gun: b.mapNight!.gun, rounds: b.rounds, open: b.hands!.open })
  const filled = { in: lying.rounds, coat: 0, gun: 'rifle', rounds: 4, open: 0 }

  it('with the long gun in hand: the revolver comes out, is opened, filled and shut, and the long gun is back', () => {
    const { act, events } = run(taken(slung), {}, ticks(12))
    expect(has(act)).toEqual(filled)
    expect(kinds(events, 'hands', 'drawn').map((e) => (e.kind === 'hands' ? e.did : e.kind === 'drawn' ? e.gun : '')).filter((did) => did !== 'turn')).toEqual(['pistol', 'open', 'cases', ...Array(lying.rounds).fill('round'), 'shut', 'rifle'])
    expect(run(act, {}, ticks(5)).events.filter((e) => e.kind === 'hands' || e.kind === 'drawn')).toEqual([])
  })
  it('a dry long gun is not taken back up', () => {
    expect(has(run(taken({ ...slung, breach: { ...slung.breach, rounds: 0 } }), {}, ticks(12)).act)).toEqual({ ...filled, gun: 'pistol', rounds: lying.rounds })
  })
  it('one that has a round in it is his own business, and so is the coat he had before', () => {
    const one = withHands(near, { chambers: ['live', 'spent', 'spent', 'spent', 'spent', 'spent'] }, { rounds: 1 })
    expect(has(run(taken(one), {}, ticks(12)).act)).toMatchObject({ in: 1, coat: lying.rounds })
  })
  // Playtest far-7, 2026-12-26 (311): he turned a jeep's key as the second went in, it stayed in his coat, and the gun clicked twice with a raptor in his sights and the round in his pocket.
  it('broken off with one in, it goes on when he is quiet again, till nothing is left to put in', () => {
    const two = lying.rounds > 1 ? slung : withHands(slung, { loose: 1 }, {})
    const broken = run(taken(two), {}, ticks(14), (a) => has(a).in === 1).act
    expect(has(broken)).toMatchObject({ in: 1 })
    expect(has(broken).coat).toBeGreaterThan(0)
    // His hands are wanted for something else for a while: the cylinder is shut and the other gun is back in them.
    const busy = run(broken, { sprint: true, moveZ: 1 }, ticks(6)).act
    expect(has(run(busy, {}, ticks(16)).act)).toMatchObject({ coat: 0, open: 0 })
  })
  it('not with one of them near; and whatever he wants comes first, till he wants nothing', () => {
    const pack = slung.breach.actors.find((a) => a.pack !== null)!, by: BreachAct = { ...slung, breach: { ...slung.breach, actors: slung.breach.actors.map((a): Actor => (a.id === pack.id ? { ...a, mode: 'stalk', at: { x: slung.breach.player.at.x + 8, z: slung.breach.player.at.z }, prowl: { ...a.prowl!, does: 'walks' } } : a)) } }
    expect(taken(by).breach.hands!.fills).toBeUndefined()
    const opened = run(taken(slung), {}, ticks(12), (a) => a.breach.hands!.open === 1).act
    const aims = run(opened, { aim: true }, ticks(3)).act
    expect(has(aims)).toMatchObject({ in: 0, coat: lying.rounds, gun: 'rifle', open: 0 })
    expect(has(run(aims, {}, ticks(12)).act)).toEqual(filled)
    // Asked for by its key either gun is his again.
    expect(has(run(run(opened, { swap: true }, 2).act, {}, ticks(12)).act)).toMatchObject({ in: 0, coat: lying.rounds })
  })
})

// day-4, 2026-12-26 (2927 to 2930): E went down a step before the rifle was in reach, "holding E down did nothing, letting go and pressing again did":
// four seconds, with raptors coming.
it('E held as he comes to a thing takes it when it comes to hand, once; a press that has taken something takes nothing more', () => {
  const lying = out.level.loose![0]!, side = ([[3, 0], [-3, 0], [0, 3], [0, -3]] as const).find(([x, z]) => {
    const act = stood(out, { x: lying.at.x + x, z: lying.at.z + z }, lying.at)
    return usableOf(act.level, act.breach) === null && run(act, { moveZ: 1 }, ticks(4), (a) => usableOf(a.level, a.breach)?.kind === 'rounds').ticks < ticks(4)
  })!
  const far = stood(out, { x: lying.at.x + side[0], z: lying.at.z + side[1] }, lying.at)
  expect(kinds(step(far, { use: true }).events, 'roundsTaken')).toEqual([])
  const came = run(far, { use: true, moveZ: 1 }, ticks(4))
  expect(kinds(came.events, 'roundsTaken')).toHaveLength(1)
  expect(came.act.breach.useEarly).toBeUndefined()
  // Still held, and stood at another: that wants a press of its own.
  const next = came.act.level.loose!.find((r) => !came.act.breach.hands!.taken.includes(r.id))!
  const at = stood(came.act, { x: next.at.x + 0.8, z: next.at.z }, next.at)
  expect(usableOf(at.level, at.breach)?.kind).toBe('rounds')
  expect(kinds(run(at, { use: true }, 10).events, 'roundsTaken')).toEqual([])
  expect(kinds(run(step(at, {}).act, { use: true }, 1).events, 'roundsTaken')).toHaveLength(1)
})

// far-3, 2026-12-24 (1180 to 1187): he crawled over the man who had died for him and did not learn whether he carries rounds.
it('a man who has died for him leaves the rounds he had in his hand beside him, once he is down', () => {
  const lying = out.level.loose![0]!, tick = out.breach.tick
  const open: Vec2 = { x: lying.at.x, z: lying.at.z }
  const hit: Hit = { tick, cause: { kind: 'scatter' }, takenBy: 0 as MemberId, died: true, fell: { at: open, yaw: 0 }, downAt: (tick + 30) as Tick }
  const after = (ticks: number): BreachAct => ({ ...out, level: { ...out.level, loose: [] }, breach: { ...out.breach, tick: (tick + ticks) as Tick, hits: [hit] } })
  expect(looseNow(after(0).level, after(0).breach)).toEqual([])
  const [left] = looseNow(after(40).level, after(40).breach)
  const took = run(stood(after(40), { x: left!.at.x + 0.8, z: left!.at.z }, left!.at), { use: true }, 2)
  expect(took.act.breach.hands!.loose).toBe(LOOSE.byTheFallen)
  expect(kinds(run(took.act, { use: true }, 2).events, 'roundsTaken')).toHaveLength(0)
  // 500 (far-10, 2026-12-27: "HIS GUN LIES UNDER MY HAND AND I CANNOT TAKE IT ... minded, with 0 rounds, more than any other fault"): stood over him from any side and looking at him or at his gun, his hand goes there, once.
  for (const [dx, dz] of [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9]] as const) for (const looks of [{ x: 0, z: 0 }, { x: -0.633, z: 0 }, { x: 0.633, z: 0 }]) {
    const by = stood(after(40), { x: open.x + dx, z: open.z + dz }, { x: open.x + looks.x, z: open.z + looks.z }), name = `${dx},${dz} at ${looks.x}`
    expect(usableOf(by.level, by.breach)?.kind, name).toBe('rounds')
    const had = run(by, { use: true }, 2)
    expect(had.act.breach.hands!.loose, name).toBe(LOOSE.byTheFallen)
    expect(looseNow(had.act.level, had.act.breach).filter((r) => !had.act.breach.hands!.taken.includes(r.id)), name).toEqual([])
  }
  // And whether the player stood on a bank over him as he fell or in a ditch.
  for (const by of [-1.2, 0, 1.2]) expect(looseNow(after(40).level, { ...after(40).breach, hits: [{ ...hit, feet: groundAt(out.level, open) + by }] }), `${by}`).toHaveLength(1)
})

// Playtest new-2, 2026-12-24 (145, 193, 197): "a hand on an empty rack" at each of four presses, one of them at the jeep beside it.
it('no hand goes out to an empty case; asked of all the same it answers once, looked at, and one he has emptied himself never', () => {
  const p = (cell: SiteCell) => rackPoint(out.level, cell)
  const at = (cell: SiteCell, to: { x: number; z: number }) => {
    const near = stood(out, { x: p(cell).x, z: p(cell).z + 1.4 }, to)
    return { ...near, breach: { ...near.breach, player: { ...near.breach.player, inside: cell } } }
  }
  const press = (act: BreachAct): { act: BreachAct; said: number } => {
    const down = step(act, { use: true })
    return { act: step(down.act, {}).act, said: kinds(down.events, 'rackEmpty').length }
  }
  const bare = out.level.stations.find((s) => s.rounds === 0 && !refugeDark(out.level, out.breach.relaysOn, s.cell))!.cell
  expect(press(at(bare, { x: p(bare).x, z: p(bare).z + 9 })).said).toBe(0)
  const looks = at(bare, p(bare))
  expect(breachView(looks, []).hands!.reach).toBeNull()
  const once = press(looks)
  expect(once.said).toBe(1)
  expect(breachView(once.act, []).hands!.reach).toBeNull()
  expect(press(once.act).said).toBe(0)
  const full = out.level.stations.find((s) => s.rounds > 0)!.cell
  const took = press(at(full, p(full)))
  expect(rackAt(out.level, took.act.breach, full)).toBe(0)
  expect(press(took.act).said).toBe(0)
})

describe('what lies in the night', () => {
  it.each(['compact', 'sprawling', 'exposed'] as const)('%s: rounds lie on open ground, a night of them no more than the coat holds', (name) => {
    const act = withNoScreen(night(name))
    const loose = act.level.loose!
    expect(loose.length).toBeGreaterThanOrEqual(4)
    expect(loose.reduce((n, r) => n + r.rounds, 0)).toBeLessThanOrEqual(LOOSE.coat)
    const set = levelColliders(act.level)
    for (const r of loose.filter((x) => x.zone === undefined)) {
      const near = collidersIn(set, { min: { x: r.at.x - 1, z: r.at.z - 1 }, max: { x: r.at.x + 1, z: r.at.z + 1 } }, (c) => c.blocksMove)
      expect(near.every((c) => signedDistance(c.shape, r.at).distance > 0.4), `rounds ${r.id}`).toBe(true)
    }
  })
})

// 2027-01-01 (C 790: on the platform of the Mounting Steps he knelt 0.2 m from two rounds and pressed E five times; no hand ever went to them).
it('rounds come to hand wherever they lie, high over the ground as on it, and not from under them or over them', () => {
  const act = oneNight('compact'), { level } = act, b = act.breach, lying = level.loose!.find((r) => r.zone === undefined && r.on === undefined)!, ground = groundAt(level, lying.at)
  for (const high of [0, 1.2, 3.1, 3.4, 5, 9]) {
    const up: BreachAct['level'] = { ...level, loose: [{ ...lying, on: ground + high }] }
    const from = (feet: number) => { const at = { x: lying.at.x + 0.6, z: lying.at.z }; return usableOf(up, { ...b, opening: null, player: { ...b.player, at, yaw: Math.PI / 2, pitch: 0, inside: null, underground: null, feet: ground + feet } } as BreachState)?.kind }
    expect([from(high), from(high + 4), ...(high > 2 ? [from(high - 2.5)] : [])], `${high} m up, from over them and from under them`).toEqual(['rounds', expect.not.stringMatching('rounds'), ...(high > 2 ? [expect.not.stringMatching('rounds')] : [])].map((x) => (x === 'rounds' ? x : undefined)))
  }
})

// "I found no loose rounds all night" (playtest far-3, 2026-12-24): those by a terminal lay on the ground over its room, and a house's under its floor.
it('rounds by a terminal are in its room, seen there and nowhere else, and come to hand; in a house they lie on its floor', () => {
  const act = oneNight('compact'), { level } = act, b = act.breach
  const inRooms = level.loose!.filter((r) => r.zone !== undefined)
  expect(inRooms.length).toBeGreaterThan(0)
  for (const r of inRooms) {
    const room = level.rooms![r.zone!]!, spot = [0, 1, 2, 3, 4, 5, 6, 7].map((k) => ({ x: r.at.x + 0.9 * Math.sin((k * Math.PI) / 4), z: r.at.z + 0.9 * Math.cos((k * Math.PI) / 4) })).find((p) => clearBelow(room, p))!
    const yaw = Math.atan2(-(r.at.x - spot.x), -(r.at.z - spot.z)), below: BreachAct = { ...act, breach: { ...b, opening: null, armed: true, player: { ...b.player, at: spot, yaw, pitch: -0.9, inside: null, underground: room.ways[0]!.id } } }
    const seen = breachView(below, []).entities, it = seen.find((e) => e.key === `loose:${r.id}`)!, floor = seen.find((e) => e.key === `zone${r.zone}:room:floor`)!
    expect(it.at.y, 'on the floor of the room').toBeCloseTo(floor.at.y, 1)
    expect(usableOf(level, below.breach)).toMatchObject({ kind: 'rounds', rounds: { id: r.id } })
    const over: BreachAct = { ...below, breach: { ...below.breach, player: { ...below.breach.player, underground: null } } }
    expect(breachView(over, []).entities.some((e) => e.key === `loose:${r.id}`), 'not from over it').toBe(false)
  }
  for (const park of ['compact', 'sprawling', 'exposed'] as const) expect(lostRounds(oneNight(park)), park).toEqual([])
}, 120_000)

describe('the frame has nothing over the world', () => {
  it('no key, no prompt, no mark, no old hands; and a night begun again has six and the ground as it was', () => {
    const view = breachView(out, [])
    expect(view.keycaps).toBeUndefined()
    expect(view.foldedMap).toBeUndefined()
    expect(view.mends).toBeUndefined()
    expect(view.entities.filter((e) => e.key.startsWith('held:') && !e.key.startsWith('held:map'))).toEqual([])
    const spent = withHands(out, { chambers: Array(6).fill('spent'), loose: 4, taken: [0, 1] }, { rounds: 0 })
    const again = atTheDoorAgain(spent.breach, out.level)
    expect(again.rounds).toBe(REVOLVER.chambers)
    expect(again.hands!.taken).toEqual([])
  })

  it('a case looks as it is: its rounds in it, bare once he has emptied it, or its plate wrenched up where it never had any; never shut with rounds painted on its door', () => {
    const lockers = breachView(out, []).entities.filter((e) => e.asset === 'station.ammo')
    for (const s of out.level.stations) {
      const drawn = lockers.find((e) => e.key === `station:${s.cell}:ammo`)
      if (drawn === undefined) continue
      const holds = rackAt(out.level, out.breach, s.cell)
      // R371 (far-5, 128): while he has no carbine yet one lies across it.
      expect([drawn.clip, drawn.variant]).toEqual(['open', holds > 0 ? 140 + holds : 120])
    }
    expect(lockers.some((e) => e.variant === 120) && lockers.some((e) => e.variant !== 120)).toBe(true)
    const emptied = out.level.stations.find((s) => s.rounds > 0)!.cell
    const after = breachView({ ...out, breach: { ...out.breach, racksTaken: [emptied] } }, []).entities.find((e) => e.key === `station:${emptied}:ammo`)!
    expect([after.clip, after.variant]).toEqual(['open', 100])
  })

  it('without the switch no night has hands of its own, and withNoScreen does nothing off the map\'s night', () => {
    const plain = night('compact')
    expect(plain.breach.hands).toBeUndefined()
    expect(breachView(plain, []).hands).toBeUndefined()
    const found = referencePark('compact')
    const today = atTheDoor(nightOf(found.park, found.seed as Seed).act)
    expect(withNoScreen(today)).toBe(today)
  })
})

it('an arm is an arm: nothing is reached from farther off than ARM says', () => {
  for (const r of out.level.loose!) {
    const far = stood(out, { x: r.at.x + ARM.metres.rounds + 0.2, z: r.at.z }, r.at)
    const u = usableOf(far.level, far.breach)
    expect(u === null || distance(far.breach.player.at, u.at) <= ARM.metres.rounds).toBe(true)
  }
})

// 2027-01-01: E held on the way to a dressing in a hall did not take it, for a shut gun rack he passed had used the press up, and a crate gave him no sound for eight seconds, two hunters on him.
it('E held as he comes to what is shut rattles it once, and goes on for what he comes to after it', () => {
  const { level } = out, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const
  const [thing, by] = shutThings(level).filter((t) => t.zone === undefined).flatMap((t) => SIDES.map((d) => [t, d] as const)).find(([t, [x, z]]) => { const a = stood(out, { x: t.at.x + 0.9 * x, z: t.at.z + 0.9 * z }, t.at); return usableOf(level, a.breach)?.kind === 'locked' })!
  const open = stood(out, { x: thing.at.x + 6 * by[0], z: thing.at.z + 6 * by[1] }, { x: thing.at.x + 20 * by[0], z: thing.at.z + 20 * by[1] })
  const pressed = step(open, { use: true })
  expect(kinds(pressed.events, 'tried')).toEqual([])
  const there = run(stood(pressed.act, { x: thing.at.x + 0.9 * by[0], z: thing.at.z + 0.9 * by[1] }, thing.at), { use: true }, 20)
  expect(kinds(there.events, 'tried')).toHaveLength(1)
  const lying = level.loose!.find((r) => r.zone === undefined)!, at = stood(there.act, { x: lying.at.x + 0.8, z: lying.at.z }, lying.at)
  expect(usableOf(level, at.breach)?.kind).toBe('rounds')
  expect(kinds(run(at, { use: true }, 10).events, 'roundsTaken')).toHaveLength(1)
})

// 2027-01-01: four players went by sixty-seven rounds within three metres and wrote of hardly any; of thirty looks from there, by lamp, none said what it was.
it('rounds on the ground are bright in the light of his hand lamp and gleam now and then; out of it, and with the lamp out, they are as they were', () => {
  const lying = out.level.loose!.find((r) => r.zone === undefined && r.what !== 'roll')!, lamp = (on: boolean): BreachAct => ({ ...out, breach: { ...out.breach, hands: { ...out.breach.hands!, lamp: { on, at: 0 as never, told: true as const } } } })
  const seen = (act: BreachAct, yaw: number, tick: number) => { const at = { x: lying.at.x + 3, z: lying.at.z }, a = stood(act, at, lying.at), all = breachView({ ...a, breach: { ...a.breach, tick: tick as never, player: { ...a.breach.player, feet: groundAt(a.level, at), yaw: a.breach.player.yaw + yaw, pitch: -0.5 } } }, []).entities; return { it: all.find((e) => e.key === `loose:${lying.id}`)!, gleams: all.find((e) => e.key === `glint:${lying.id}`)?.scale ?? 0 } }
  const plain = seen(lamp(false), 0, 100)
  expect(seen(lamp(true), 0, 100).it.variant).toBeGreaterThan(plain.it.variant!)
  expect(seen(lamp(true), 1.2, 100).it.variant).toBe(plain.it.variant)
  const over = Array.from({ length: 60 }, (_, i) => seen(lamp(true), 0, 100 + i).gleams)
  expect(Math.max(...over)).toBeGreaterThan(0.9)
  expect(over.filter((g) => g < 0.01).length).toBeGreaterThan(20)
  expect(seen(lamp(false), 0, 110).gleams).toBe(0)
})
