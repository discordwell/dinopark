/** 348 (playtest far-8, 552 to 575: "I wanted to climb it and look over the pens: the rail pushed me along and under it instead, three tries"): the stair of the feeding deck by every pen is climbed. */
import { describe, expect, it } from 'vitest'
import { IDLE_INPUT, type PlayerState } from '../../contract/breach.ts'
import { TICK_SECONDS } from '../data/scale.ts'
import { penSquare } from './roomPlace.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { clear, yourEye } from '../ground/sight.ts'
import { HUNTER, openNear, wayBetween } from '../ground/ways.ts'
import { groundAt } from '../ground/world.ts'
import { oneNight } from '../testing/oneNight.ts'
import { breachScenery } from '../view/firstPersonView.ts'
import { DECK } from './decks.ts'
import { movePlayer } from './player.ts'

const act = oneNight('compact'), { level, park } = act
const decks = breachScenery(level, park).entities.filter((e) => e.asset === 'platform.deck').map((e) => {
  const c = Math.cos(e.facing), s = Math.sin(e.facing)
  return { key: e.key, pen: park.views.find((v) => `view:${v.id}` === e.key)!.pen, to: ([x, z]: readonly [number, number]): Vec2 => ({ x: e.at.x + x * c + z * s, z: e.at.z - x * s + z * c }), y: groundAt(level, e.at) }
})
const walks = (p: PlayerState, to: Vec2, seconds: number): PlayerState => {
  let you = p
  for (let t = 0; t < seconds / TICK_SECONDS && distance(you.at, to) > 0.3; t++) you = movePlayer(level, { ...you, yaw: Math.atan2(-(to.x - you.at.x), -(to.z - you.at.z)) }, { ...IDLE_INPUT, moveZ: 1 }, TICK_SECONDS).player
  return you
}
const at = (p: Vec2): PlayerState => ({ ...act.breach.player, at: p, feet: groundAt(level, p), underground: null, inside: null, stance: 'walk' })

describe('the feeding deck by a pen', () => {
  it('is climbed by its stair, on nine in ten of them, and one walks about on it', () => {
    const up = decks.filter((d) => {
      const on = walks(at(d.to([6.8, -1.56])), d.to([0, -1.56]), 8)
      return (on.feet ?? 0) > d.y + DECK.high - 0.2
    })
    expect(decks.length).toBeGreaterThan(4)
    expect(up.length).toBeGreaterThanOrEqual(Math.floor(decks.length * 0.9))
  })

  it('its rails hold, and from its open edge one sees over the fence', () => {
    let over = 0
    for (const d of decks) {
      const top = { ...at(d.to([-4, 0])), feet: d.y + DECK.high }
      // Against the back rail and the end one.
      for (const to of [[-4, -8], [-12, 0]] as const) expect(walks(top, d.to(to), 3).feet).toBeCloseTo(d.y + DECK.high, 1)
      const edge = { ...at(d.to([0, 2.2])), feet: d.y + DECK.high }, below = at(d.to([0, 4.5])), sq = penSquare(level.animals.find((a) => a.pen === d.pen)!.cells, level.cellWorldMetres), mid = { x: (sq.min.x + sq.max.x) / 2, z: (sq.min.z + sq.max.z) / 2 }, spot = { ...mid, y: groundAt(level, mid) + 2 }
      if (clear(level, yourEye(level, edge), spot) || !clear(level, yourEye(level, below), spot)) over++
    }
    expect(over).toBeGreaterThanOrEqual(decks.length - 1)
  })

  it('a raptor comes up it too: nobody is safe up there', () => {
    const ways = decks.map((d) => {
      const from = openNear(level, 'small', { ...d.to([10, -1.56]), y: groundAt(level, d.to([10, -1.56])) }, 5), top = d.to([-3, 0])
      return from !== null && wayBetween(level, HUNTER('velociraptor'), from, { ...top, y: d.y + DECK.high }, 4000)?.there === true
    })
    expect(ways.filter(Boolean).length).toBeGreaterThanOrEqual(Math.floor(decks.length * 0.8))
  })
})
