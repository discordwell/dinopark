/**
 * 2026-12-23 (playtests one-1, one-3 and one-4): "Did not work, with no sound and no word: the STAFF door by the guard post, with a wheel on it; the radio
 * in the security hut; the bar on the staff shelter; the door with the cross". What looks as if it could be used answers, on every test park.
 */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT } from '../../contract/breach.ts'
import type { BreachAct, GameEvent } from '../../contract/game.ts'
import type { LockedThing } from '../../contract/ownHands.ts'
import { TICK_HZ } from '../data/scale.ts'
import { fitsAt, groundAt, worldOf } from '../ground/world.ts'
import { oneNight, stepNight } from '../testing/oneNight.ts'
import { ownHandsOf } from '../view/ownHands.ts'
import { breachView } from '../view/firstPersonView.ts'
import { PLAYER } from '../data/breach.ts'
import { HEIGHTS } from '../data/ground.ts'
import { lockedOf } from './locked.ts'
import { usableOf } from './usable.ts'
import { yawOf } from './animals/prowlRounds.ts'

/** Before `t`, an arm off on whichever side it can be stood at, looking at it. */
function before(act: BreachAct, t: LockedThing): BreachAct | null {
  const pen = t.zone === undefined ? null : act.level.rooms![t.zone]!.hatches[0]!.pen
  for (let k = 0; k < 16; k++) {
    const a = (Math.PI * k) / 8
    const at = { x: t.at.x + Math.sin(a) * 1.2, z: t.at.z + Math.cos(a) * 1.2 }
    // Where there is room for you, and not in the wall it hangs on.
    if (pen === null && t.station === undefined && !fitsAt(worldOf(act.level), at, groundAt(act.level, at), PLAYER.radius, HEIGHTS.you.stand)) continue
    const { feet: _f, fell: _g, ...player } = act.breach.player
    const s: BreachAct = { ...act, breach: { ...act.breach, player: { ...player, at, yaw: yawOf(at, t.at), pitch: 0, underground: pen, inside: t.station ?? null, ...(pen === null ? { feet: groundAt(act.level, at) } : {}) } } }
    const u = usableOf(s.level, s.breach)
    if (u?.kind === 'locked' && u.thing.id === t.id) return s
  }
  return null
}

describe.each(['compact', 'sprawling', 'exposed'] as const)('%s', (park) => {
  let act = oneNight(park)
  while (act.breach.opening !== null) act = stepNight(act).act
  // The paper and the gun the scene put in the hands are down.
  for (let i = 0; i < 3 * TICK_HZ; i++) act = stepNight(act).act
  act = { ...act, breach: { ...act.breach, actors: act.breach.actors.map((a) => ({ ...a, mode: 'dead' as const })), map: act.breach.map === null ? null : { ...act.breach.map, raisedSeconds: 0 } } }
  const things = lockedOf(act.level)
  it('has the door, the bar, a radio and a bay to try', () => {
    expect(new Set(things.map((t) => t.what))).toEqual(new Set(['door', 'bar', 'bay', 'radio', 'aid']))
  })
  // Playtest new-1, 2026-12-24 (361 to 368, compact): E did nothing at the shelter's striped bar, for the shelter was drawn with its front to the south whatever side its door was on.
  it('the bar one sees is the bar that answers', () => {
    const shelter = breachView(act, []).entities.find((e) => e.asset === 'building.strongpoint')!
    const bar = things.find((t) => t.what === 'bar')!
    const [dx, dz] = [bar.at.x - shelter.at.x, bar.at.z - shelter.at.z]
    expect((dx * Math.sin(shelter.facing) + dz * Math.cos(shelter.facing)) / Math.hypot(dx, dz)).toBeGreaterThan(0.99)
  })
  it.each(things.map((t) => [t.id, t] as const))('%s: the hand goes to it, E rattles it, and the hand leaves it be after', (_, t) => {
    // A box answers so to whoever is whole and has its dressing in his coat already (aid.ts).
    const s = before(t.what === 'aid' ? { ...act, breach: { ...act.breach, hands: { ...act.breach.hands!, roll: true } } } : act, t)
    expect(s, 'nowhere to stand and reach it').not.toBeNull()
    expect(ownHandsOf(s!, breachView(s!, []))!.reach).not.toBeNull()
    const one = stepNight(s!, { ...IDLE_INPUT, use: true })
    expect(one.events.filter((e) => e.kind === 'tried')).toHaveLength(1)
    const heard = breachView(one.act, one.events as GameEvent[]).sounds.map((c) => c.sound)
    expect(heard).toContain(t.what === 'radio' ? 'radio.static' : t.what === 'aid' ? 'aid.lid' : 'door.barred')
    const after = stepNight(one.act).act
    expect(ownHandsOf(after, breachView(after, []))!.reach).toBeNull()
  })
})
