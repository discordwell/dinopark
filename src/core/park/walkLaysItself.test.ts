/**
 * R78, the walk lays itself: a stranger who did what the advisor said spent 37 of 44 minutes on the
 * guest walk and never opened the park. A viewing point at a pen's fence brings its own path, from
 * the visitor center when there is no walk yet, otherwise from the nearest walk cell, round water,
 * ridges and buildings, paid by the cell; guests go out and back, so the walk is always finished.
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct, GameState } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { PenState } from '../../contract/park.ts'
import { PARTS } from '../data/parts.ts'
import { advanceGame, newGame } from '../game.ts'
import { seedOf } from '../ids.ts'
import { ratePark } from '../ratings/rate.ts'
import { advisorLine } from '../scripted/followerBot.ts'
import { personaInput } from '../scripted/run.ts'
import { builderView } from '../view/builderView.ts'
import { applyCommand, checkCommand, eachCost, spurTo } from './commands.ts'
import { visitorCenterCells, walkCheck } from './facts.ts'
import { cashOf, neighbours, penCells } from './footprint.ts'

const path = PARTS.path.cost.per === 'cell' ? PARTS.path.cost.costM : 0

/** Series A's first moment on `seed`, the seed round's demo pen and platform standing, no walk. */
function seriesA(seed: number): BuildAct {
  let state: GameState = newGame(seedOf(seed))
  for (let i = 0; i < 10_000; i++) {
    if (state.act === 'build') return state
    const input = personaInput(state, 'followerLinear')
    if (input === null) break
    const next = advanceGame(state, input)
    if (!next.ok) break
    state = next.state
  }
  throw new Error('no Series A')
}

const ringOf = (pen: Pick<PenState, 'species' | 'corner'>): SiteCell[] => {
  const inside = new Set(penCells(pen))
  return [...new Set(penCells(pen).flatMap(neighbours))].filter((c) => !inside.has(c))
}

describe('R78: the walk lays itself', () => {
  it('Series A opens with the demo platform\'s path laid, and a second platform keeps the walk finished', () => {
    for (const seed of [1, 2, 3, 4]) {
      const act = seriesA(seed)
      expect(walkCheck(act.park).ok).toBe(true)
      const pen = act.park.pens[0]
      if (!pen) throw new Error('no demo pen')
      const taken = act.park.views.flatMap((v) => v.cells)
      const cell = ringOf(pen).find((c) => !taken.includes(c) && checkCommand(act.park, act.risk, { kind: 'placeView', view: 'platform', pen: pen.id, cell: c }, 'seriesA').ok)
      if (cell === undefined) throw new Error(`seed ${seed}: nowhere for a second platform`)
      const laid = applyCommand(act.park, act.risk, { kind: 'placeView', view: 'platform', pen: pen.id, cell }, 'seriesA')
      if (!('park' in laid)) throw new Error('refused')
      expect(walkCheck(laid.park).ok).toBe(true)
      expect(laid.park.stops).toHaveLength(2)
    }
  }, 60_000)

  it('with no walk yet, a platform at the fence lays the way out from the visitor center and back: the walk is finished', () => {
    const opened = seriesA(1)
    // The demo platform taken away with its path: a park with a pen and no walk.
    const act: BuildAct = { ...opened, park: { ...opened.park, walk: [], stops: [], views: [] } }
    const pen = act.park.pens[0]
    if (!pen) throw new Error('no demo pen')
    const free = act.park.views.flatMap((v) => v.cells)
    const cell = ringOf(pen).find((c) => !free.includes(c) && spurTo(act.park, c) !== null)
    expect(cell).toBeDefined()
    const spur = spurTo(act.park, cell as SiteCell)
    if (spur === null) throw new Error('no path')
    const command = { kind: 'placeView', view: 'platform', pen: pen.id, cell: cell as SiteCell } as const
    const check = checkCommand(act.park, act.risk, command, 'seriesA')
    expect(check.ok).toBe(true)
    if (check.ok) expect(check.costM).toBeCloseTo(eachCost('platform') + spur.cells.length * path, 9)
    const laid = applyCommand(act.park, act.risk, command, 'seriesA')
    if (!('park' in laid)) throw new Error('refused')
    const walk = laid.park.walk
    expect(walkCheck(laid.park).ok).toBe(true)
    const vc = new Set(visitorCenterCells(laid.park).flatMap(neighbours))
    expect(vc.has(walk[0] as SiteCell) && vc.has(walk[walk.length - 1] as SiteCell)).toBe(true)
    // Out and back: the far end once, every other cell twice.
    expect(walk.length).toBe(2 * spur.cells.length - 1)
    expect(ratePark(laid.park, laid.risk).moments.some((m) => m.view === laid.park.views[laid.park.views.length - 1]?.id)).toBe(true)
    // A pen nobody sees is named as unseen on the map until its platform stands.
    const cursor = { tool: { tool: 'inspect' }, hover: null, drag: [], showRegulation: false, selected: null } as const
    expect(builderView(act, cursor, []).pens.find((p) => p.pen === pen.id)?.unseen).toBe(true)
    expect(builderView({ ...act, park: laid.park, risk: laid.risk }, cursor, []).pens.find((p) => p.pen === pen.id)?.unseen).toBe(false)
    // The ghost draws the path before the click.
    const shown = builderView(act, { tool: { tool: 'view', kind: 'platform' }, hover: cell as SiteCell, drag: [], showRegulation: false, selected: null }, [])
    expect(shown.ghost?.spur).toEqual(spur.cells)
    // Taken back, the platform takes its walk with it, half of what it cost refunded.
    const view = laid.park.views[laid.park.views.length - 1]
    if (!view) throw new Error('no view')
    const back = applyCommand(laid.park, laid.risk, { kind: 'remove', target: { kind: 'view', view: view.id } }, 'seriesA')
    if (!('park' in back)) throw new Error('remove refused')
    expect(back.park.walk).toEqual([])
    expect(cashOf(back.park) - cashOf(laid.park)).toBeCloseTo((eachCost('platform') + spur.cells.length * path) / 2, 9)
  })

  it('a pen far across the site is reached too: no cap on the path', () => {
    const act = seriesA(1)
    const pen = act.park.pens[0]
    if (!pen) throw new Error('no demo pen')
    const reached = ringOf(pen).map((c) => spurTo(act.park, c)).filter((s) => s !== null)
    expect(reached.length).toBeGreaterThan(0)
    const lengths = reached.map((s) => s.cells.length)
    expect(Math.min(...lengths)).toBeGreaterThan(0)
  })

  it('the advisor asks for the view at the fence, never for a walk', () => {
    for (const seed of [1, 2, 3]) {
      let state: GameState = seriesA(seed)
      for (let i = 0; i < 200 && state.act === 'build'; i++) {
        const line = advisorLine(state)
        expect(['walk', 'walkOn', 'walkLoop']).not.toContain(line.key.split(':')[0])
        const input = personaInput(state, 'followerLinear')
        if (input === null) break
        const next = advanceGame(state, input)
        if (!next.ok) break
        state = next.state
      }
      expect(state.act).toBe('operations')
    }
  }, 120_000)
})
