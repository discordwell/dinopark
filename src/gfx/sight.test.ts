import { OrthographicCamera, PerspectiveCamera } from 'three'
import { describe, expect, it } from 'vitest'
import { createSight } from './sight.ts'

describe('createSight', () => {
  // He stands at the origin, his eyes 1.7 m up, and looks along -z.
  const eyes = (): PerspectiveCamera => { const c = new PerspectiveCamera(70, 1.76, 0.05, 2000); c.position.set(0, 1.7, 0); return c }
  it('sees who is before him and not who is behind', () => {
    const s = createSight()
    s.look(eyes())
    expect(s.sees(0, -20, 1)).toBe(true)
    expect(s.sees(0, 20, 1)).toBe(false)
    expect(s.sees(-200, -20, 1)).toBe(false)
  })
  it('sees whose shadow or crown still reaches into the picture', () => {
    const s = createSight()
    s.look(eyes())
    expect(s.sees(0, 4, 1)).toBe(false)
    expect(s.sees(0, 4, 6)).toBe(true)
  })
  it('sees a zone he stands in whichever way he looks, and one behind him not', () => {
    const s = createSight()
    s.look(eyes())
    expect(s.seesOver(-120, -120, 120, 120)).toBe(true)
    expect(s.seesOver(-120, 60, 120, 300)).toBe(false)
  })
  it('sees round a place a card looks at, far off the page', () => {
    const s = createSight(), page = new OrthographicCamera(-50, 50, 30, -30, 1, 24000)
    page.position.set(0, 5000, 0)
    page.up.set(0, 0, -1)
    page.lookAt(0, 0, 0)
    s.look(page)
    expect(s.sees(400, 0, 2)).toBe(false)
    s.look(page, [{ x: 405, z: 0, r: 20 }])
    expect(s.sees(400, 0, 2)).toBe(true)
    expect(s.seesOver(390, -10, 600, 10)).toBe(true)
  })
})
