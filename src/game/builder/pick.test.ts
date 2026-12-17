import { describe, expect, test } from 'vitest'
import type { SiteCell } from '../../contract/ids.ts'
import type { BuilderTool } from '../../contract/view.ts'
import { createPick } from './pick.ts'

const at = 552 as SiteCell
const visitorCenter: BuilderTool = { tool: 'building', building: 'visitorCenter' }
const lab: BuilderTool = { tool: 'building', building: 'lab' }

describe('a click on the site', () => {
  test('is sent with the view built for its cell and tool', () => {
    const pick = createPick()
    pick.click(at, visitorCenter)
    expect(pick.take(null, visitorCenter)).toBeNull()
    expect(pick.waiting()).toBe(at)
    expect(pick.take(at, { ...visitorCenter })).toBe(at)
    expect(pick.waiting()).toBeNull()
  })

  // Played by hand at 3 frames a second: a click with the visitor center, then a click on the
  // research lab in the palette before the next frame, placed the lab where the center was meant to go.
  test('is dropped when the tool changes before a view for it is drawn', () => {
    const pick = createPick()
    pick.click(at, visitorCenter)
    expect(pick.take(at, lab)).toBeNull()
    expect(pick.waiting()).toBeNull()
    expect(pick.take(at, visitorCenter)).toBeNull()
  })
})
