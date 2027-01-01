/** "Too far to walk" in the Guests window and under the rating was a button that led to nothing that helps (2027-01-01): in zoo 3 it told to move a pen, and from there as many turned back. */
import { expect, it } from 'vitest'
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
    const park = richOf(playRunning(seed, 'careful', { days: 9 }).run.park)
    for (const { id, name } of park.pens) {
      const was = walkTo(park, id)
      if (was > 0.9) continue
      const by = farEnds(park, id), spot = stationBy(park, id), at = moveSpot(park, id), there = at && heldThere(park, { kind: 'moving', id, hand: true }, at.corner, at.turn).preview
      met[by ?? 'none']++
      if (by === 'gondola') expect(stationsTaken(park, [spot!.post], false, -1).some((t) => { const out = act(park, { type: 'line', do: 'lay', id: null, posts: [spot!.post, ...t.way, t.post], ring: false, set: { open: true } }); return out.ok && walkTo(out.park, id) > was })).toBe(true)
      else if (by === 'move') expect(there?.ok === true && walkTo(there.after, id) > was, name).toBe(true)
      else expect(spot === null && !(there?.ok === true && walkTo(there.after, id) > was + 0.05), name).toBe(true)
    }
  }, () => met.gondola > 1 && met.none > 1, 'pens too far to walk to, some a gondola can reach and some nothing helps')
}, 240_000)
