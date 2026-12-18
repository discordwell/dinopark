/**
 * Unit `park-screens`. Which ground labels a frame shows: from afar a pen's name and the walk's stop
 * numbers pile on one another in the middle (round four, 960x540), so only they wait for a closer view;
 * the day's report and a loose animal's tag show at every zoom.
 */
import type { DayReport } from '../../contract/operations.ts'
import { cellX, cellY } from '../../core/ids.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { money } from './panels.ts'
import type { GroundLabel } from './topDownScene.ts'

/** The label kinds that are names, shown only close in. */
const NAMES = ['pen', 'stop']

export function labelsShown(labels: readonly GroundLabel[], afar: boolean): readonly GroundLabel[] {
  return afar ? labels.filter((l) => !l.kind.split(' ').some((k) => NAMES.includes(k))) : labels
}

/** R68: the day's one number, on the cell it happened at, until the next report replaces it. */
export function dayLabel(r: DayReport | null): GroundLabel[] {
  if (!r) return []
  const n = Math.round(r.moved.value)
  // Millions as the bars write money ($15.2M): "$15 of the year's takings" read as fifteen dollars.
  const value = r.moved.unit === 'percent' ? `${n}%` : r.moved.unit === 'seconds' ? `${n}` : money(r.moved.value)
  return [{ x: (cellX(r.cell) + 0.5) * CELL_WORLD_METRES, z: (cellY(r.cell) + 0.5) * CELL_WORLD_METRES, text: `${value} ${r.moved.label}`, kind: r.kind === 'hurt' ? 'alarm' : 'day' }]
}
