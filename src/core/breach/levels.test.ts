/** Round eleven, the built world (src/contract/levels.ts): floors, sight by height, the rounds, and the zone walked from the guard's post to the town's gate. */
import { beforeAll, describe, expect, it } from 'vitest'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import { IDLE_INPUT, type FirstPersonInput } from '../../contract/breach.ts'
import { nightOf } from '../frontback/night.ts'
import { referencePark } from '../testing/referenceParks.ts'
import { atTheDoor } from '../testing/cut.ts'
import { advanceBreach } from '../acts/breach.ts'
import { COMPACT_LEVELS } from '../data/levels/compact.ts'
import { H } from '../data/levels/build.ts'
import { PLANS } from '../data/levels/plans.ts'
import { LEVELS } from '../data/levels/tuning.ts'
import { TICK_HZ } from '../data/scale.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { builtNav, fitsAt, wayBetween, worldOf } from '../../level/built.ts'
import { eyesMeet, lapSeconds, roundHome, roundOf, roundSpot } from './rounds.ts'
import { withLevels } from './levels.ts'
import { withWay } from './mapNight.ts'
import { breachScenery } from '../view/firstPersonView.ts'

let laid: BreachAct
beforeAll(() => {
  const found = referencePark('compact')
  let act = withLevels(withWay(atTheDoor(nightOf(found.park, found.seed as never).act), 'map'))
  for (let i = 0; i < 60 * TICK_HZ && act.breach.opening !== null; i++) act = step(act, {}).act
  expect(act.breach.opening).toBeNull()
  laid = act
})

function step(act: BreachAct, input: Partial<FirstPersonInput>): { readonly act: BreachAct; readonly events: readonly GameEvent[]; readonly ended: boolean } {
  const r = advanceBreach(act, { ...IDLE_INPUT, ...input })
  if (!r.ok) throw new Error('refused')
  return r.state.act === 'breach' ? { act: r.state, events: r.events, ended: false } : { act, events: r.events, ended: r.state.act === 'ending' }
}
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** The act with every hunter of the zone taken out of it, for a walk that is only about the ground. */
const quiet = (act: BreachAct): BreachAct => ({ ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })) } })
const standing = (act: BreachAct, at: Vec2, feet = 0): BreachAct => ({ ...act, breach: { ...act.breach, player: { ...act.breach.player, at, feet, eye: 1.65 } } })

/** Walks to a place by the way the grid knows, crouched where asked; returns the act there, or where the night ended. */
function walkTo(act: BreachAct, x: number, z: number, feet = 0, crouch = false): { readonly act: BreachAct; readonly ended: boolean } {
  const p = act.breach.player
  const w = wayBetween(builtNav(act.level, crouch ? 'person' : 'small'), { at: p.at, feet: p.feet ?? 0 }, { at: { x, z }, feet })
  expect(w.metres, `a way to ${x},${z},${feet}`).toBeLessThan(Infinity)
  let now = act
  for (const q of w.way.slice(1)) {
    for (let i = 0; distance(now.breach.player.at, q.at) > 0.2; i++) {
      const me = now.breach.player
      const yaw = Math.atan2(-(q.at.x - me.at.x), -(q.at.z - me.at.z))
      const r = step(now, { moveZ: 1, yawDelta: wrap(yaw - me.yaw), crouch })
      if (r.ended) return { act: now, ended: true }
      now = r.act
      if (i > 60 * TICK_HZ) throw new Error(`stuck at ${JSON.stringify(now.breach.player.at)} on the way to ${x},${z}`)
    }
  }
  return { act: now, ended: false }
}

describe('what is drawn', () => {
  it('every house that stops you stands in the picture', () => {
    const drawn = breachScenery(laid.level, laid.park, laid.risk).entities.filter((e) => e.asset === 'built.house').map((e) => e.key)
    expect(drawn.sort()).toEqual(laid.level.levels!.houses.map((h) => `built:${h.key}`).sort())
  })
})

describe('floors', () => {
  it('a person climbs the guests\' stairs to the terrace, crosses the overwalk and comes down by its far stair', () => {
    let act = standing(quiet(laid), { x: 170, z: 200 })
    act = walkTo(act, 162, 187, H.floor).act
    expect(act.breach.player.feet).toBeCloseTo(H.floor)
    act = walkTo(act, 181.5, 298, H.floor).act
    expect(act.breach.player.feet).toBeCloseTo(H.floor)
    act = walkTo(act, 181.5, 309).act
    expect(act.breach.player.feet).toBeCloseTo(0)
  })

  it('under the feeding walk only a crouching person goes, and he cannot stand up there', () => {
    const w = worldOf(laid.level)
    const under = { x: 188.8, z: 190 }
    expect(fitsAt(w, under, 0, 0.35, LEVELS.standing)).toBe(false)
    expect(fitsAt(w, under, 0, 0.35, LEVELS.crouched)).toBe(true)
    // A raptor does not fit: its grid has no place there.
    expect(wayBetween(builtNav(laid.level, 'small'), { at: { x: 182, z: 190 }, feet: 0 }, { at: under, feet: 0 }).metres).toBe(Infinity)
    const r = step(standing(quiet(laid), under), { crouch: false })
    expect(r.act.breach.player.stance).toBe('crouch')
  })

  it('off the deck\'s broken rail one falls into the pen, and is heard landing', () => {
    let act = standing(quiet(laid), { x: 195.4, z: 347.5 }, H.floor)
    const heard: GameEvent[] = []
    for (let i = 0; i < 2 * TICK_HZ; i++) {
      const r = step(act, { moveZ: 1, yawDelta: wrap(0 - act.breach.player.yaw) })
      act = r.act
      heard.push(...r.events)
    }
    expect(act.breach.player.feet).toBe(0)
    expect(act.breach.player.at.x).toBeGreaterThan(192)
    expect(heard.some((e) => e.kind === 'noise' && e.noise.kind === 'sprint')).toBe(true)
  })
})

describe('sight goes by height', () => {
  const hunter = (at: Vec2, feet = 0) => ({ kind: 'velociraptor' as const, at, feet })
  const you = (act: BreachAct, at: Vec2, crouched: boolean, feet = 0) => ({ ...act.breach.player, at, feet, eye: crouched ? LEVELS.crouchedEye : 1.65 })

  it('a counter hides a crouching person and not a standing one', () => {
    // Either side of the river house's middle case (world z 138.4 to 139.8).
    const at = { x: 217, z: 140.4 }
    expect(eyesMeet(laid.level, hunter({ x: 217, z: 134.6 }), you(laid, at, false))).toBe(true)
    expect(eyesMeet(laid.level, hunter({ x: 217, z: 134.6 }), you(laid, at, true))).toBe(false)
  })

  it('a floor hides what is on it from what is under it', () => {
    expect(eyesMeet(laid.level, hunter({ x: 150, z: 192 }), you(laid, { x: 152, z: 196 }, false, H.floor))).toBe(false)
    expect(eyesMeet(laid.level, hunter({ x: 150, z: 192 }, H.floor), you(laid, { x: 152, z: 193 }, false, H.floor))).toBe(true)
  })
})

describe('the rounds', () => {
  it('each pair is on its round all night when nobody is seen', () => {
    // You down the river house's far corner, below: nothing sees you.
    let act = standing(laid, { x: 194.95, z: 104.34 })
    for (let i = 0; i < 40 * TICK_HZ; i++) act = step(act, { crouch: true }).act
    for (const r of act.level.levels!.rounds) {
      const pair = act.breach.actors.filter((a) => a.pack === r.pack)
      expect(pair).toHaveLength(2)
      expect(distance(pair[0]!.at, roundSpot(r, 0, act.breach.tick, pair[0]!.roundLag ?? 0).at)).toBeLessThan(0.6)
      expect(lapSeconds(r)).toBeLessThan(150)
    }
  })

  it('a pair that lost you goes back to its round and walks on from the place it came back to', () => {
    const pack = COMPACT_LEVELS.rounds[0].pack
    const away = { x: 200, z: 164 }
    let act: BreachAct = { ...laid, breach: { ...laid.breach, actors: laid.breach.actors.map((a) => (a.pack === pack ? { ...a, at: away, feet: 0 } : a)) } }
    for (let i = 0; i < 20 * TICK_HZ; i++) act = step(act, { crouch: true }).act
    const round = roundOf(act.level, act.breach.actors.find((a) => a.pack === pack)!.pack)!
    for (const [i, a] of act.breach.actors.filter((x) => x.pack === pack).entries()) expect(distance(a.at, roundSpot(round, i, act.breach.tick, a.roundLag ?? 0).at)).toBeLessThan(0.6)
  })
})

describe('a pair that warns you', () => {
  it('holds off from you wherever on its round you stand, so its bodies never shut a doorway on you', () => {
    for (const round of laid.level.levels!.rounds) {
      for (let i = 0; i < 24; i++) {
        const you = roundSpot(round, 0, Math.round((i / 24) * lapSeconds(round) * TICK_HZ), 0).at
        expect(distance(roundHome(round, you, you), you)).toBeGreaterThanOrEqual(LEVELS.round.holdsMetres)
      }
    }
  })
})

describe('the zone', () => {
  it('every plan says what the player places by day that brings it', () => {
    for (const [name, plan] of Object.entries(PLANS)) expect(plan.day.length, name).toBeGreaterThan(10)
  })

  it('each pen\'s hatch is reached by its own way in, and the night ends at the town\'s gate', () => {
    for (const [pen, inside] of [[2, false], [18, true]] as const) {
      let act = quiet(laid)
      const i = act.level.room!.hatches.findIndex((h) => (h.pen as number) === pen)
      const h = act.level.room!.hatches[i]!
      act = walkTo(act, pen === 2 ? 170.4 : 190.6, h.gate.at.z).act
      if (!inside) act = step(act, { use: true }).act
      const press = (seconds: number): void => {
        for (let k = 0; k < seconds * TICK_HZ; k++) act = step(act, { use: true }).act
        act = step(act, {}).act
      }
      const straight = (x: number, z: number): void => {
        for (let k = 0; distance(act.breach.player.at, { x, z }) > 0.2; k++) {
          const me = act.breach.player
          act = step(act, { moveZ: 1, yawDelta: wrap(Math.atan2(-(x - me.at.x), -(z - me.at.z)) - me.yaw) }).act
          if (k > 60 * TICK_HZ) throw new Error(`stuck at ${JSON.stringify(act.breach.player.at)}`)
        }
      }
      straight(h.gate.inside.x, h.gate.inside.z)
      straight(h.at.x, h.at.z + 0.8)
      press(6)
      expect(act.breach.player.underground, `down pen ${pen}'s hatch`).toBe(h.pen)
      const toward = (from: Vec2, to: Vec2, metres: number): Vec2 => ({ x: from.x + ((to.x - from.x) * metres) / distance(from, to), z: from.z + ((to.z - from.z) * metres) / distance(from, to) })
      const inRoom = toward(h.mouth, act.level.room!.room.at, 3)
      straight(h.mouth.x, h.mouth.z)
      straight(inRoom.x, inRoom.z)
      straight(act.level.room!.lever.at.x, act.level.room!.lever.at.z)
      press(4)
      expect(act.breach.room!.thrownAt).toBeDefined()
      straight(inRoom.x, inRoom.z)
      straight(h.mouth.x, h.mouth.z)
      straight(h.at.x, h.at.z)
      press(2)
      expect(act.breach.player.underground).toBeNull()
      straight(h.gate.inside.x, h.gate.inside.z)
      if (!inside) act = step(act, { use: true }).act
      else straight(h.gate.outside.x, h.gate.outside.z)
      const out = walkTo(walkTo(act, 126, 409).act, 108, 418)
      let ended = out.ended
      for (let k = 0, now = out.act; k < 10 * TICK_HZ && !ended; k++) {
        const r = step(now, {})
        now = r.act
        ended = r.ended
      }
      expect(ended).toBe(true)
    }
  })

  it('the zone is closed: no way leads out of it but the town\'s gate', () => {
    const nav = builtNav(laid.level, 'person')
    const from = { at: { x: 200, z: 106 }, feet: 0 }
    for (const out of [{ x: 250, z: 100 }, { x: 250, z: 156 }, { x: 110, z: 200 }, { x: 60, z: 360 }, { x: 160, z: 430 }]) expect(wayBetween(nav, from, { at: out, feet: 0 }).metres).toBe(Infinity)
  })
})
