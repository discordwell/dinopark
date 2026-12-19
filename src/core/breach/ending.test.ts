/**
 * Addendum 21 (g), night-local-7: "Okafor and Marsh 'died at the control room'. I saw nothing of this." The card names
 * only the dead whose fall the night showed: the member the claw took in the room, and a man whose scene played to
 * his fall; the cull's others, gone off screen, are counted, not named.
 */
import { describe, expect, it } from 'vitest'
import type { Hit } from '../../contract/breach.ts'
import type { BreachAct } from '../../contract/game.ts'
import { tickOf } from '../ids.ts'
import { cutAt } from '../testing/cut.ts'
import { buildReferencePark } from '../../../tools/test-door/parks.ts'
import { endingCard } from './ending.ts'

describe('the card names the dead the night showed', () => {
  const act = cutAt(buildReferencePark('compact')).act
  it('the cull: the member in the room is shown, the others are not', () => {
    const card = endingCard(act)
    const culled = card.fates.filter((f) => f.fate === 'culled')
    expect(culled.length).toBeGreaterThan(1)
    for (const f of culled) expect(f.shown, f.name).toBe(f.member === act.level.detail.inRoom)
  })
  it("a man's scene is shown once he is down, not before", () => {
    const member = act.park.detail.find((m) => !act.level.detail.culled.includes(m.id) && !act.level.detail.injured.includes(m.id))!
    const hit = { tick: tickOf(100), cause: { kind: 'scatter' }, takenBy: member.id, died: true, downAt: tickOf(166) } as Hit
    const at = (tick: number): BreachAct => ({ ...act, breach: { ...act.breach, tick: tickOf(tick), dead: [member.id], hits: [hit] } })
    expect(endingCard(at(120)).fates.find((f) => f.member === member.id)?.shown).toBe(false)
    expect(endingCard(at(200)).fates.find((f) => f.member === member.id)?.shown).toBe(true)
  })
})
