/**
 * R75, the first-timer's finding 15: a closed walk could not reach a new pen ("Must join the walk"
 * on every cell beside it), so adding an animal to a finished park meant undoing the loop cell by
 * cell. A viewing point placed off a finished walk now brings its own spur, out and back: adding an
 * animal is two clicks, the pen and its platform.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct, GameState } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import { PARTS, WALK_SPUR } from '../data/parts.ts'
import { advanceGame, newGame } from '../game.ts'
import { SITE } from '../data/scale.ts'
import { cellX, cellY, seedOf } from '../ids.ts'
import { ratePark } from '../ratings/rate.ts'
import { advisorLine, penCorner } from '../scripted/followerBot.ts'
import { personaInput } from '../scripted/run.ts'
import { applyCommand, checkCommand, eachCost, spurTo } from './commands.ts'
import { builderView } from '../view/builderView.ts'
import { walkCheck } from './facts.ts'
import { cashOf, neighbours, penCells } from './footprint.ts'

/** The linear follower's Series A on seed 1, up to the advisor's "open" line: a finished walk. */
function finishedPark(): BuildAct {
  let state: GameState = newGame(seedOf(1))
  for (let i = 0; i < 10_000; i++) {
    if (state.act === 'build' && advisorLine(state).key === 'open') return state
    const input = personaInput(state, 'followerLinear')
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) break
    state = next.state
  }
  throw new Error('the follower never finished its walk')
}

const path = PARTS.path.cost.per === 'cell' ? PARTS.path.cost.costM : 0

describe('R75: a viewing point off a finished walk brings its own spur', () => {
  it('a new pen beside a finished walk is seen after two commands, the walk still whole', () => {
    const act = finishedPark()
    const corner = penCorner(act, 'stegosaurus')
    expect(corner).not.toBeNull()
    const placed = applyCommand(act.park, act.risk, { kind: 'placePen', species: 'stegosaurus', corner: corner as SiteCell, errand: null }, 'seriesA')
    if (!('park' in placed)) throw new Error('pen refused')
    const park = placed.park
    const pen = park.pens[park.pens.length - 1]
    if (!pen) throw new Error('no pen')
    const inside = new Set(penCells(pen))
    const offWalk = [...new Set(penCells(pen).flatMap(neighbours))].filter((c) => !inside.has(c) && !park.walk.includes(c) && spurTo(park, c) !== null)
    const cell = offWalk[0]
    expect(cell).toBeDefined()
    const spur = spurTo(park, cell as SiteCell)
    if (spur === null) throw new Error('no spur')
    expect(spur.cells.length).toBeLessThanOrEqual(WALK_SPUR.maxCells)
    const command = { kind: 'placeView', view: 'platform', pen: pen.id, cell: cell as SiteCell } as const
    const check = checkCommand(park, placed.risk, command, 'seriesA')
    expect(check.ok).toBe(true)
    if (check.ok) expect(check.costM).toBeCloseTo(eachCost('platform') + spur.cells.length * path, 9)
    const seen = applyCommand(park, placed.risk, command, 'seriesA')
    if (!('park' in seen)) throw new Error('platform refused')
    expect(walkCheck(seen.park).ok).toBe(true)
    expect(ratePark(seen.park, seen.risk).moments.some((m) => m.pen === pen.id)).toBe(true)
    // Out and back: every cell of the spur is walked twice but the view's own once, and paid once.
    expect(seen.park.walk.length).toBe(park.walk.length + 2 * spur.cells.length)
    // Taken back, the platform takes its spur with it: the walk is as it was, half the path refunded.
    const view = seen.park.views[seen.park.views.length - 1]
    if (!view) throw new Error('no view')
    const back = applyCommand(seen.park, seen.risk, { kind: 'remove', target: { kind: 'view', view: view.id } }, 'seriesA')
    if (!('park' in back)) throw new Error('remove refused')
    expect(back.park.walk).toEqual(park.walk)
    expect(cashOf(back.park) - cashOf(seen.park)).toBeCloseTo((eachCost('platform') + spur.cells.length * path) / 2, 9)
    // The builder's ghost carries the spur it would lay, so the screen draws it before the click.
    const shown = builderView({ ...act, park, risk: placed.risk }, { tool: { tool: 'view', kind: 'platform' }, hover: cell as SiteCell, drag: [], showRegulation: false, selected: null }, [])
    expect(shown.ghost?.ok).toBe(true)
    expect(shown.ghost?.spur).toEqual(spur.cells)
  })

  it('a cell farther from the walk than a spur reaches, or a walk not yet finished, still says the walk must reach it', () => {
    const act = finishedPark()
    const far = Array.from({ length: SITE.width * SITE.height }, (_, i) => i as SiteCell).find((c) =>
      act.park.walk.every((w) => Math.abs(cellX(w) - cellX(c)) + Math.abs(cellY(w) - cellY(c)) > WALK_SPUR.maxCells + 1),
    )
    expect(far).toBeDefined()
    expect(spurTo(act.park, far as SiteCell)).toBeNull()
    expect(spurTo({ ...act.park, walk: act.park.walk.slice(0, -1) }, act.park.walk[0] as SiteCell)).toBeNull()
  })
})
