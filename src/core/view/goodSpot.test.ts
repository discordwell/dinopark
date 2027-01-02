/**
 * "Best place" is no worse than any other free place, whichever way its food comes (two newcomers of 2027-01-01: +190 guests for $12.2M was marked and +241 for as much was free; and with a gallimimus in the hand nothing was,
 * where there were 23 places it is fed at): it had tried the likeliest forty, and only over a staff path at the back.
 */
import { expect, it } from 'vitest'
import { act } from '../frontback/actions.ts'
import { isStirred } from '../frontback/coasterRead.ts'
import { reading } from '../frontback/hand.ts'
import { H, TURNS, W } from '../frontback/park.ts'
import { unlockedSpecies } from '../frontback/players.ts'
import { playRunning } from '../running/play.ts'
import { drawsOf } from '../running/sights.ts'
import { untilSeen } from '../testing/isleWith.ts'
import { richOf } from './bestTurn.ts'
import { heldThere, type Held } from './fbView.ts'
import { goodSpot, moveSpot } from './goodSpot.ts'

it('is fed wherever some place is, a tunnel counted with its price, and no other brings more for less', () => {
  let asked = 0, below = 0
  for (const [seed, days] of [[1, 6], [6, 6], [7, 6]] as const) {
    const { park } = playRunning(seed, 'careful', { days, post: 'opens' }).run, rich = richOf(park), species = unlockedSpecies(park).at(-1)!, held: Held = { kind: 'part', part: { type: 'pen', species, fence: 'wire' }, hand: true }
    const all = Array.from({ length: W * H }, (_, c) => c).flatMap((corner) => TURNS.flatMap((turn) => {
      const { preview: p, held: as } = heldThere(rich, held, corner, turn)
      return p.ok && p.reading.pens.find((x) => x.pen.id === rich.nextId)!.kept ? [{ guests: Math.round(drawsOf(p.after) - drawsOf(rich)), priceM: p.priceM, tunnel: as.kind !== 'stake' && as.way === 'tunnel', whole: p.after.decor === rich.decor }] : []
    }))
    const spot = goodSpot(park, species), out = spot && act(rich, spot.act)
    if (!all.length) { expect(spot?.fed ?? false).toBe(false); continue }
    asked++
    if (all.every((p) => p.tunnel)) below++
    if (!spot || !out?.ok) throw new Error(`zoo ${seed}: no best place, and ${all.length} where it is fed`)
    expect(reading(out.park).pens.find((p) => p.pen.id === rich.nextId)!.kept).toBe(true)
    expect(spot.priceM).toBeCloseTo(out.priceM, 9)
    const guests = Math.round(drawsOf(out.park) - drawsOf(rich))
    expect(all.filter((p) => p.whole && p.guests >= guests && p.priceM <= out.priceM + 0.05 && (p.guests > guests || p.priceM < out.priceM - 0.05)), `zoo ${seed}`).toEqual([])
  }
  // In one of them nothing but a tunnel feeds it.
  expect([asked > 2, below > 0]).toEqual([true, true])
}, 60_000)

// 2027-01-02: the gold lay in the loop of a coaster, and who was set down there was at his fence two months later.
it('is no ground where a ride drives it to its fence, while there is any other where it is fed', () => {
  // One that stands by the coaster is sold, and its ground is free again, with other ground for its kind.
  let calm = 0
  untilSeen(5, (seed) => {
    const park = richOf(playRunning(seed, 'careful', { days: 9, leaves: true, coasters: 'good' }).run.park)
    for (const p of park.pens) {
      if (!isStirred(park, p.id) || !moveSpot(park, p.id)) continue
      const sold = act(park, { type: 'sell', id: p.id }), free = sold.ok ? richOf(sold.park) : null, spot = free && goodSpot(free, p.species), out = spot && act(free, spot.act)
      if (!spot?.fed || !out?.ok) continue
      calm++
      expect(isStirred(out.park, free!.nextId), `zoo ${seed}, a ${p.species}`).toBe(false)
    }
  }, () => calm > 2, 'animals by a coaster that could stand elsewhere', 8)
}, 120_000)
