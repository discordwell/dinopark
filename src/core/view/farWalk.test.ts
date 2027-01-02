/** "Too far to walk" in the Guests window and under the rating was a button that led to nothing that helps (2027-01-01): in zoo 3 it told to move a pen, and from there as many turned back. */
import { expect, it } from 'vitest'
import { LINE as GONDOLA } from '../data/gondola.ts'
import { act } from '../frontback/actions.ts'
import { stationBy } from '../frontback/lineAct.ts'
import { stationsTaken } from '../frontback/lineWay.ts'
import { playRunning } from '../running/play.ts'
import { walkTo } from '../running/sights.ts'
import { untilSeen } from '../testing/isleWith.ts'
import { richOf } from './bestTurn.ts'
import { heldThere } from './fbView.ts'
import { farEnds, moveSpot } from './goodSpot.ts'

it('what is offered against a walk that is too far spares it, by a gondola or from other ground; and where nothing does, nothing is offered', () => {
  const met = { gondola: 0, move: 0, none: 0 }
  untilSeen(1, (seed) => {
    const played = richOf(playRunning(seed, 'careful', { days: 9 }).run.park)
    // As it is, and as it was before there were gondolas.
    for (const park of [played, { ...played, round: GONDOLA.round - 1, opened: 0 }]) for (const { id, name } of park.pens) {
      const was = walkTo(park, id)
      // To a pen that everybody can walk to a gondola brings nobody nearer: those who turn back there were sent on round it (2027-01-02, $12.5M).
      if (was > 0.99) expect(farEnds(park, id), name).not.toBe('gondola')
      if (was > 0.9) continue
      const by = farEnds(park, id), spot = stationBy(park, id), at = moveSpot(park, id), there = at && heldThere(park, { kind: 'moving', id, hand: true }, at.corner, at.turn).preview, helps = there?.ok === true && walkTo(there.after, id) > was + 0.05
      met[by ?? 'none']++
      if (by === 'gondola') expect(park === played && stationsTaken(park, [spot!.post], false, -1).some((t) => { const out = act(park, { type: 'line', do: 'lay', id: null, posts: [spot!.post, ...t.way, t.post], ring: false, set: { open: true } }); return out.ok && walkTo(out.park, id) > was }), name).toBe(true)
      else if (by === 'move') expect(helps, name).toBe(true)
      else expect(helps || (park === played && spot !== null), name).toBe(false)
    }
  }, () => met.gondola > 1 && met.none > 1, 'pens too far to walk to, some a gondola can reach and some nothing helps')
}, 240_000)
