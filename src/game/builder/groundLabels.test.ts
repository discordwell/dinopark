/** The day's number stands on its cell at every zoom (round eight: at the console's own zoom it was hidden with the stop names). */
import { describe, expect, it } from 'vitest'
import type { DayReport } from '../../contract/operations.ts'
import { cellAt } from '../../core/ids.ts'
import { dayLabel, labelsShown } from './groundLabels.ts'

const report = (kind: DayReport['kind']) => ({ day: 1, kind, line: '', cell: cellAt(3, 4), moved: { label: 'loved it', value: 12, unit: 'percent' } }) as DayReport

describe('ground labels', () => {
  it("keeps the day's number afar, good day or bad", () => {
    for (const kind of ['loved', 'caught', 'nearMiss', 'hurt'] as const) {
      const labels = dayLabel(report(kind))
      expect(labelsShown(labels, true)).toEqual(labels)
      expect(labels[0]!.text).toBe('12% loved it')
    }
  })

  it("writes a day's share of the takings in millions, as the bars write money", () => {
    const r = { ...report('loved'), moved: { label: 'of the year’s takings', value: 15.24, unit: 'millions' } } as DayReport
    expect(dayLabel(r)[0]!.text).toBe('$15.2M of the year’s takings')
  })

  it('hides pen names and stop numbers afar only', () => {
    const names = [{ x: 0, z: 0, text: 'Pen 01', kind: 'pen' }, { x: 0, z: 0, text: '2', kind: 'stop' }]
    expect(labelsShown(names, true)).toEqual([])
    expect(labelsShown(names, false)).toEqual(names)
  })
})
