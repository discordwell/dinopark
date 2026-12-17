import { describe, expect, test } from 'vitest'
import type { SiteCell } from '../../contract/ids.ts'
import type { BuilderTool } from '../../contract/view.ts'
import { createPick } from './pick.ts'

const at = 552 as SiteCell
// R34: the game places the visitor center and the lab, so the bunker and the strongpoint stand in.
const bunker: BuilderTool = { tool: 'building', building: 'bunker' }
const strongpoint: BuilderTool = { tool: 'building', building: 'strongpoint' }

describe('a click on the site', () => {
  test('is sent with the view built for its cell and tool', () => {
    const pick = createPick()
    pick.click(at, bunker)
    expect(pick.take(null, bunker)).toBeNull()
    expect(pick.waiting()).toBe(at)
    expect(pick.take(at, { ...bunker })).toBe(at)
    expect(pick.waiting()).toBeNull()
  })

  // Played by hand at 3 frames a second: a click with the visitor center, then a click on the
  // research lab in the palette before the next frame, placed the lab where the center was meant to go.
  test('is dropped when the tool changes before a view for it is drawn', () => {
    const pick = createPick()
    pick.click(at, bunker)
    expect(pick.take(at, strongpoint)).toBeNull()
    expect(pick.waiting()).toBeNull()
    expect(pick.take(at, bunker)).toBeNull()
  })
})
