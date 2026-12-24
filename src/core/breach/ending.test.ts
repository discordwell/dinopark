/**
 * Addendum 21 (g), night-local-7: "Okafor and Marsh 'died at the control room'. I saw nothing of this." The card names
 * only the dead whose fall the night showed: the member the claw took in the room, and a man whose scene played to
 * his fall; the cull's others, gone off screen, are counted, not named.
 */
import { describe, expect, it } from 'vitest'
import type { Hit } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { tickOf } from '../ids.ts'
import { atTheDoor, cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { endingCard } from './ending.ts'

describe('the card names the dead the night showed', () => {
  const act = cutAt(buildReferencePark('compact')).act
  // R160 (stranger T, at the door: "Okafor died at the control room. Reyes died at the station. One more died out of
  // view.", with Okafor and Abara crossed before T's first frame): `shown` was not backwards for the man T watched die
  // (Reyes, shown and named); the card read the claw's man as shown on a night whose first frame came after the claw.
  it('the cull: the claw\'s man is shown only if the claw took him in your frame; the others never', () => {
    const room = act.level.detail.inRoom
    const shownOf = (a: BreachAct) => endingCard(a).fates.filter((f) => f.fate === 'culled' && f.shown).map((f) => f.member)
    expect(act.level.detail.culled.length).toBeGreaterThan(1)
    expect(shownOf({ ...act, breach: { ...act.breach, grabSeen: true } })).toEqual([room])
    expect(shownOf({ ...act, breach: { ...act.breach, grabSeen: false } })).toEqual([])
    expect(shownOf(atTheDoor(act))).toEqual([])
  })
  it("a man's scene is shown once he is down, not before", () => {
    const member = act.park.detail.find((m) => !act.level.detail.culled.includes(m.id) && !act.level.detail.injured.includes(m.id))!
    const hit = { tick: tickOf(100), cause: { kind: 'scatter' }, takenBy: member.id, died: true, downAt: tickOf(166) } as Hit
    const at = (tick: number): BreachAct => ({ ...act, breach: { ...act.breach, tick: tickOf(tick), dead: [member.id], hits: [hit] } })
    expect(endingCard(at(120)).fates.find((f) => f.member === member.id)?.shown).toBe(false)
    expect(endingCard(at(200)).fates.find((f) => f.member === member.id)?.shown).toBe(true)
    // In the one night one who ran in is named though he was never looked at lying (by hand, 2026-12-23: "Dana. Dana!", and no Dana on the card).
    const unseen = { ...hit, fell: { at: { x: 0, z: 0 }, yaw: 0 } } as Hit, night = (hands: boolean): BreachAct => ({ ...act, breach: { ...at(200).breach, hits: [unseen], ...(hands ? { hands: {} as never } : {}) } })
    expect([true, false].map((h) => endingCard(night(h)).fates.find((f) => f.member === member.id)?.shown)).toEqual([true, false])
  })
})
