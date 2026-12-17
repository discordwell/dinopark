/**
 * R66: the value on screen while you build. The top bar's one figure is the value against what the
 * next round needs, and the part in the hand says, before the click, what it would do to the value
 * at the pointed cell and why in a word or two. The first-timer placed a tyrannosaurus and saw
 * "Value -$44.8M" with no reason (docs/design/economy-account.md).
 */
import { describe, expect, it } from 'vitest'
import type { BuildAct } from '../../contract/game.ts'
import type { SiteCell } from '../../contract/ids.ts'
import type { ParkState } from '../../contract/park.ts'
import type { BuilderCursor, BuilderTool } from '../../contract/view.ts'
import { FUNDING, VALUE_CAUSES } from '../data/economy.ts'
import { seedOf } from '../ids.ts'
import { checkCommand } from '../park/commands.ts'
import { gapBetween } from '../park/facts.ts'
import { penCells } from '../park/footprint.ts'
import { ipoValueM } from '../ratings/funding.ts'
import { ratePark } from '../ratings/rate.ts'
import { buildPark, PLANS, riskOf } from '../../testing/parks.ts'
import { builderView, commandAt } from './builderView.ts'

const careful = buildPark(PLANS.CAREFUL)
const risk = riskOf(PLANS.CAREFUL)
const rich: ParkState = { ...careful, operations: null, rounds: [...careful.rounds, { kind: 'bridge', amountM: 100, demoThrill: null }] }
const act: BuildAct = { version: 1, act: 'build', seed: seedOf(1), park: rich, risk, round: 'seriesA' }
const CELLS = Array.from({ length: rich.terrain.length }, (_, i) => i as SiteCell)
const cursorAt = (tool: BuilderTool, hover: SiteCell): BuilderCursor => ({ tool, hover, drag: [], showRegulation: false, selected: null })

/** The first cell where `tool` would be accepted, by `ok` on the command it makes there. */
function firstCell(tool: BuilderTool, ok: (cell: SiteCell) => boolean = () => true): SiteCell {
  for (const cell of CELLS) {
    const at = commandAt(rich, cursorAt(tool, cell))
    if (at && checkCommand(rich, risk, at.command, 'seriesA').ok && ok(cell)) return cell
  }
  throw new Error(`nowhere for ${JSON.stringify(tool)}`)
}

describe('R66: the value on screen while you build', () => {
  it('the top bar has one figure: the value against what the IPO needs', () => {
    const view = builderView(act, cursorAt({ tool: 'walk' }, CELLS[0] as SiteCell), [])
    expect(view.gauge.gate).toBe('ipo')
    expect(view.gauge.targetM).toBe(FUNDING.ipoGateM)
    // R76: as the bell would value it, the drill and the seat by the headline included, open or not.
    expect(view.gauge.valueM).toBeCloseTo(ipoValueM(rich, risk), 6)
    expect(view.gauge.share).toBeCloseTo(view.gauge.valueM / FUNDING.ipoGateM, 9)
  })

  // R76 (2026-12-17): an unseen pen is counted at what was paid, so the shown value does not fall when it is bought.
  it('a pen guests cannot see yet says so: no loss now, and what it is worth once seen', () => {
    const tool: BuilderTool = { tool: 'pen', species: 'tyrannosaurus' }
    const hover = firstCell(tool)
    const value = builderView(act, cursorAt(tool, hover), []).ghost?.value
    expect(value?.cause).toBe('outOfSight')
    expect(VALUE_CAUSES[value?.cause ?? 'price']).toBe('out of sight')
    expect(Math.abs(value?.deltaM ?? 1)).toBeLessThan(0.5)
    expect(value?.seenDeltaM).toBeGreaterThan(0)
  })

  it('a platform at a fence on the walk shows what it adds, and why', () => {
    const tool: BuilderTool = { tool: 'view', kind: 'platform' }
    const taken = new Set(rich.views.flatMap((v) => v.cells))
    const hover = firstCell(tool, (cell) => !taken.has(cell) && rich.walk.includes(cell) && rich.pens.some((p) => gapBetween([cell], penCells(p)) === 1))
    const value = builderView(act, cursorAt(tool, hover), []).ghost?.value
    expect(value).toBeTruthy()
    expect(['closer', 'seenBefore', 'scarier', 'turnedAway']).toContain(value?.cause)
  })

  it('a lighter fence on the raptors says "lighter fence" and what it is worth', () => {
    const raptors = rich.pens.find((p) => p.species === 'velociraptor')
    expect(raptors?.tier).toBe(3)
    const tool: BuilderTool = { tool: 'tier', tier: 2 }
    const hover = penCells(raptors ?? rich.pens[0]!)[0] as SiteCell
    const value = builderView(act, cursorAt(tool, hover), []).ghost?.value
    expect(value?.cause).toBe('lighterFence')
    expect(value?.deltaM).toBeGreaterThan(0)
  })
})
