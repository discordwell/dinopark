/**
 * Round seven, art/crowd and art/left: the day's life beside the public walks, one layout for both
 * looks. On the parks the scripted players build by the end of Series A the walk carries benches with
 * their belongings and its flower beds, flags, kiosks and bins; nothing stands on a pen, a stop or a
 * building, nothing at a junction, nothing on another, and the night finds the day's benches.
 */
import { describe, expect, it } from 'vitest'
import { guestOutfits } from '../../assets/looks/brochure/guests.ts'
import { walkRadius } from '../../assets/looks/brochure/walk.ts'
import type { GameState } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES as M, SITE } from '../../core/data/scale.ts'
import { advanceGame, newGame } from '../../core/game.ts'
import { cellAt, seedOf } from '../../core/ids.ts'
import type { Persona } from '../../core/scripted/personas.ts'
import { scriptedInput } from '../../core/scripted/run.ts'
import { meadowOf } from '../../core/view/parkPlan.ts'
import { makesWay, walkLife } from './walkLife.ts'

function seriesAEnd(persona: Persona) {
  let state: GameState = newGame(seedOf(1))
  let last = state
  for (let n = 0; n < 100000 && state.act !== 'operations'; n++) {
    const r = advanceGame(state, scriptedInput(state, persona))
    if (!r.ok) throw new Error(`${persona} stuck in ${state.act}`)
    last = state
    state = r.state
  }
  return last.park
}

const site = { width: SITE.width, height: SITE.height, cellWorldMetres: M }
const cellOf = (p: { x: number; z: number }) => cellAt(Math.floor(p.x / M), Math.floor(p.z / M))

describe('the life beside the walk', () => {
  for (const persona of ['careful', 'thrillSeeker', 'followerLinear'] as const) {
    it(`lays it clear of what is built on ${persona}'s park`, () => {
      const park = seriesAEnd(persona)
      const meadow = meadowOf(park)
      const { day, night } = walkLife(site, meadow)
      const kinds = new Set(day.map((e) => e.asset))
      expect(kinds.has('prop.bench') && kinds.has('prop.left'), 'benches with belongings').toBe(true)
      expect([...kinds].filter((k) => k !== 'prop.bench' && k !== 'prop.left').length, 'walk stops of more than one kind').toBeGreaterThan(1)

      const walk = new Set<SiteCell>(park.walk)
      const open = new Set<SiteCell>([...meadow.clear, ...walk])
      const stands = day.filter((e) => e.asset !== 'prop.left' || e.variant === 0)
      for (const e of stands) {
        const c = cellOf(e.at)
        expect(c !== null && open.has(c), `${e.key} stands on the walk or the open meadow`).toBe(true)
        for (const d of meadow.keepFree) expect(Math.hypot(e.at.x - d.x, e.at.z - d.z), `${e.key} clear of a junction or lamp`).toBeGreaterThanOrEqual(d.r)
      }
      // Nothing stands on another, a belonging on its bench aside.
      const free = stands.filter((e) => e.asset !== 'prop.left')
      free.forEach((a, i) => {
        for (const b of free.slice(i + 1)) expect(Math.hypot(a.at.x - b.at.x, a.at.z - b.at.z), `${a.key} and ${b.key}`).toBeGreaterThan(Math.min(walkRadius(a.asset), walkRadius(b.asset)))
      })
      // The night keeps the day's benches and its belongings, fallen.
      const benches = (list: typeof day) => list.filter((e) => e.asset === 'prop.bench').map((e) => `${e.at.x},${e.at.z}`).sort()
      expect(benches(night)).toEqual(benches(day))
      expect(night.filter((e) => e.asset === 'prop.left').length).toBe(day.filter((e) => e.asset === 'prop.left').length)
    })
  }

  // day-5, 2026-12-26 (D194): a bed and a lamp swallowed a sunshade and a banner that stood there, without a word.
  it('says what of its own makes way for what is laid over it, once each and only as it goes', () => {
    const { day } = walkLife(site, meadowOf(seriesAEnd('careful')))
    const its = day.find((e) => e.asset !== 'prop.left' && e.asset !== 'prop.bench')!, over = [{ ...its.at, r: 3 }]
    expect(makesWay(day, [], over)).toContain(its.asset)
    expect(makesWay(day, over, over)).toEqual([])
    expect(makesWay(day, over, [])).toEqual([])
  })

  it('dresses the walk\'s guests in every outfit the kit has', () => {
    expect(PLAN_LOOK.guestOutfits).toBe(guestOutfits)
  })

  it('walks each edge of the walk once', () => {
    const meadow = meadowOf(seriesAEnd('careful'))
    const edges = meadow.walks.flatMap((w) => w.points.slice(1).map((p, i) => [cellOf(w.points[i]!), cellOf(p)].sort().join('-')))
    expect(new Set(edges).size).toBe(edges.length)
    expect(meadow.walks.every((w) => w.points.every((p, i) => i === 0 || Math.hypot(p.x - w.points[i - 1]!.x, p.z - w.points[i - 1]!.z) === M))).toBe(true)
    expect(PLAN_LOOK.walkLife.junctionFree).toBeGreaterThan(0)
  })
})
