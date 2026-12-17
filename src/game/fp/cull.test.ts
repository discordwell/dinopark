/**
 * Found by playing seed 1 in the browser (2026-12-17): the first strike stalled the frame for about
 * a minute. Culling scenery by distance hid the bunker interior's point lights, the scene's light
 * count changed, and three.js recompiled every material. Lit scenery is never culled.
 */
import * as T from 'three'
import { describe, expect, it } from 'vitest'
import { cullSpheres } from './fpScreen.ts'

describe('cullSpheres', () => {
  it('leaves scenery that carries a light out of distance culling, so the light count never changes', () => {
    const group = new T.Group()
    const plain = new T.Mesh(new T.BoxGeometry(1, 1, 1))
    const lit = new T.Group()
    lit.add(new T.Mesh(new T.BoxGeometry(2, 2, 2)), new T.PointLight(0xffffff, 1, 10))
    group.add(plain, lit)
    const culled = cullSpheres(group).map((c) => c.object)
    expect(culled).toContain(plain)
    expect(culled).not.toContain(lit)
  })
})
