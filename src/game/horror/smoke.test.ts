/** 516 (playtest far-10, 2026-12-27: "the far fire at the gate looks like cut paper"): the flames of a far fire are told from its smoke by where they are laid, and burn by the shader. */
import type { Mesh } from 'three'
import { expect, it } from 'vitest'
import { smokes } from './smoke.ts'

it.each([1, 2, 3] as const)('strength %s: its flames stand before the smoke, about as high as the shader has them run, and they are most of its foot', (strength) => {
  const { object } = smokes([{ at: { x: 40, y: 0, z: -200 }, strength }]), at = (object.children[0] as Mesh).geometry.getAttribute('position')
  const all = Array.from({ length: at.count }, (_, i) => ({ y: at.getY(i), z: at.getZ(i) })), flames = all.filter((p) => p.z > 7), smoke = all.filter((p) => p.z <= 7)
  expect(flames.length).toBeGreaterThan(80)
  expect(Math.max(...smoke.map((p) => p.z))).toBeLessThan(5)
  expect(Math.max(...flames.map((p) => p.y))).toBeGreaterThan(14)
  expect(Math.max(...flames.map((p) => p.y))).toBeLessThan(75)
  // Everything of the smoke's higher than the flames stays smoke.
  expect(Math.max(...smoke.map((p) => p.y))).toBeGreaterThan(90)
})
