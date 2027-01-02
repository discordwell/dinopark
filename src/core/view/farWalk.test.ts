/** "Too far to walk" in the Guests window and under the rating was a button that led to nothing that helps (2027-01-01): in zoo 3 it told to move a pen, and from there as many turned back. */
import { expect, it } from 'vitest'
import { LINE as GONDOLA } from '../data/gondola.ts'
import { act } from '../frontback/actions.ts'
import type { FbPark } from '../frontback/park.ts'
import { stationBy } from '../frontback/lineAct.ts'
import { stationsTaken } from '../frontback/lineWay.ts'
import { playRunning } from '../running/play.ts'
import { walkTo } from '../running/sights.ts'
import { firstWith, untilSeen } from '../testing/isleWith.ts'
import { richOf } from './bestTurn.ts'
import { heldThere } from './fbView.ts'
import { farEnds, moveSpot } from './goodSpot.ts'

/** Whether any line at all from the station by a pen spares its guests the walk, all its other ends tried. */
const lineHelps = (park: FbPark, pen: number): boolean => {
  const was = walkTo(park, pen), spot = stationBy(park, pen)
  return spot !== null && stationsTaken(park, [spot.post], false, -1).some((t) => { const out = act(park, { type: 'line', do: 'lay', id: null, posts: [spot.post, ...t.way, t.post], ring: false, set: { open: true } }); return out.ok && walkTo(out.park, pen) > was + 0.05 })
}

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
      const by = farEnds(park, id), at = moveSpot(park, id), there = at && heldThere(park, { kind: 'moving', id, hand: true }, at.corner, at.turn).preview, helps = there?.ok === true && walkTo(there.after, id) > was + 0.05
      const spares = (): boolean => park === played && lineHelps(park, id)
      met[by ?? 'none']++
      if (by === 'gondola') expect(spares(), name).toBe(true)
      else { expect(helps, name).toBe(by === 'move'); expect(spares(), name).toBe(false) }
    }
  }, () => met.gondola > 1 && met.none > 1, 'pens too far to walk to, some a gondola can reach and some nothing helps')
}, 240_000)

// "Too far to walk" led one player to a station by Millie in eight games he kept, for some $10M, and from there no line went nearer to the gate (2027-01-02). Zoos with rides, which take up the ground.
it('leads to a gondola only by a pen from where one goes nearer to the gate', () => {
  const { park, dead } = firstWith(6, (n) => {
    const park = richOf(playRunning(n, 'careful', { days: 9, leaves: true, coasters: 'good' }).run.park), dead = park.pens.filter(({ id }) => walkTo(park, id) < 0.9 && stationBy(park, id) && !lineHelps(park, id))
    return dead.length ? { park, dead } : null
  }, 8, 'a pen too far to walk to, by which a station fits that leads nowhere nearer')
  for (const { id, name } of dead) expect(farEnds(park, id), name).not.toBe('gondola')
}, 240_000)
