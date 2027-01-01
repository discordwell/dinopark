/** day-6, 2026-12-26 (D262): "The gold square and the gold frame play the game for me if I let them." For whoever does as well without them they step back (R407). */
import { describe, expect, it } from 'vitest'
import { act } from '../../core/frontback/actions.ts'
import { penOptions } from '../../core/frontback/players.ts'
import { playRunning } from '../../core/running/play.ts'
import { untilSeen } from '../../core/testing/isleWith.ts'
import { richOf } from '../../core/view/bestTurn.ts'
import { goodSpot, judged } from '../../core/view/goodSpot.ts'
import { OWN_WAY } from '../../core/view/runWords.ts'
import { OWN_TIMES, createOwnWay, type OwnWayKept } from './ownWay.ts'

const fresh = (from: OwnWayKept = 0) => { let now = from; return { way: createOwnWay({ read: () => now, write: (n) => { now = n } }), kept: () => now } }

describe('the gold', () => {
  it('stays for whoever goes by it, however often he does otherwise now and then', () => {
    const { way } = fresh()
    for (let i = 0; i < 12; i++) expect(way.sets(i % 2 ? 'own' : 'gold')).toBe(false)
    expect(way.shows()).toBe(true)
    expect(way.button()).toBeNull()
  })

  it('stays for whoever does worse without it', () => {
    const { way } = fresh()
    for (let i = 0; i < 9; i++) expect(way.sets('worse')).toBe(false)
    expect(way.shows()).toBe(true)
  })

  it('steps back after three set down as well elsewhere, is told of once, and is there while his key is held', () => {
    const { way, kept } = fresh(), told = Array.from({ length: 6 }, () => way.sets('own'))
    expect(told).toEqual([false, false, true, false, false, false])
    expect(kept()).toBe(OWN_TIMES)
    way.hand('a triceratops', false)
    expect(way.shows()).toBe(false)
    way.hand('a triceratops', true)
    expect(way.shows()).toBe(true)
    way.hand('a triceratops', false)
    expect(way.shows()).toBe(false)
    // The next game of his opens so, too.
    expect(fresh(kept()).way.shows()).toBe(false)
  })

  it('comes back with his button for what is in hand, and pressed once more for good', () => {
    const { way, kept } = fresh(OWN_TIMES)
    way.hand('a triceratops', false)
    expect(way.button()).toBe(OWN_WAY.where)
    way.ask()
    expect(way.shows()).toBe(true)
    way.hand(null, false)
    expect(way.shows()).toBe(false)
    expect(way.button()).toBe(OWN_WAY.which)
    way.ask()
    expect(way.shows()).toBe(true)
    expect(way.button()).toBe(OWN_WAY.always)
    way.ask()
    expect(kept()).toBe('always')
    way.hand('a gallimimus', false)
    expect(way.shows()).toBe(true)
    expect(way.button()).toBeNull()
    for (let i = 0; i < 9; i++) expect(way.sets('own')).toBe(false)
    expect(way.shows()).toBe(true)
  })
})

it('is judged by the zoo: on the gold, elsewhere and no worse, elsewhere and worse', () => {
  const seen = { gold: 0, own: 0, worse: 0 }
  untilSeen(2, (seed) => {
    const { run } = playRunning(seed, 'optimiser', { days: 4 }), rich = richOf(run.park)
    for (const species of ['stegosaurus', 'gallimimus', 'diplodocus'] as const) {
      const gold = goodSpot(run.park, species)
      if (!gold) continue
      expect(judged(run.park, { type: 'pen', species, fence: 'wire', corner: gold.corner, turn: gold.turn })).toBe('gold')
      for (const a of penOptions(rich, [species], () => 'wire', 40, false, false)) if (a.type === 'pen' && act(rich, a).ok) { const how = judged(run.park, a); if (how) seen[how]++ }
    }
  }, () => Object.values(seen).every((n) => n > 0), 'a place on the gold, one beside it that is no worse, and one that is worse')
}, 240_000)
