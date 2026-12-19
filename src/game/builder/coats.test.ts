import { describe, expect, it } from 'vitest'
import { BufferGeometry, Float32BufferAttribute, Group, Mesh } from 'three'
import { tile } from '../../assets/looks/brochure/ink.ts'
import { paintCoat } from './coats.ts'

/** Two hide vertices (head at z 1, tail at z -1) and one eye that is not hide. */
function animal() {
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute([0, 0, 1, 0, 0, -1, 0, 1, 1], 3))
  geo.setAttribute('paint', new Float32BufferAttribute([0.5, 0.5, 0.5, tile.hide, 0.5, 0.5, 0.5, tile.hide, 0.1, 0.1, 0.1, tile.enamel], 4))
  const root = new Group().add(new Mesh(geo))
  return { root, paint: () => Array.from(geo.getAttribute('paint').array) }
}

describe('a painted coat (R150, round twenty)', () => {
  it('is laid on the hide only, head first while it is being painted, and whole when done', () => {
    const a = animal()
    paintCoat(a.root, { colour: '#ff0000', over: null, done: 0 })
    expect(a.paint().slice(0, 3)).toEqual([0.5, 0.5, 0.5])
    paintCoat(a.root, { colour: '#ff0000', over: null, done: 0.5 })
    const half = a.paint()
    expect(half[0]).toBeGreaterThan(half[4]!)
    paintCoat(a.root, { colour: '#ff0000', over: null, done: 1 })
    const done = a.paint()
    expect(done.slice(0, 3)).toEqual([1, 0, 0])
    expect(done.slice(4, 7)).toEqual([1, 0, 0])
    expect(done.slice(8, 11).map((x) => Math.round(x * 10) / 10)).toEqual([0.1, 0.1, 0.1])
  })
  it('goes over the coat before it, and back to how it came without one', () => {
    const a = animal()
    paintCoat(a.root, { colour: '#00ff00', over: '#ff0000', done: 0 })
    expect(a.paint().slice(0, 3)).toEqual([1, 0, 0])
    paintCoat(a.root, null)
    expect(a.paint().slice(0, 3)).toEqual([0.5, 0.5, 0.5])
  })
})
