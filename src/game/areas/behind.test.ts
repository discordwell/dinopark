/** day-7, 2026-12-27 (D378): "Robin and later Rusty stand behind or inside the feed store, only the name shows." */
import { expect, it } from 'vitest'
import { isBehind, type House } from './behind.ts'

it('knows what a house hides from the view, which comes from the south-east', () => {
  // A keepers' yard, two squares by two, with its low corner at 240, 240.
  const store: House = { x0: 240, z0: 240, x1: 288, z1: 288, high: 24 }, hides = (x: number, z: number, tall = 3): boolean => isBehind([store], x, z, tall)
  expect(hides(264, 264)).toBe(true)
  // Up the screen from it, close by; not farther off, where it is seen over the roof.
  expect(hides(236, 236)).toBe(true)
  expect(hides(225, 250)).toBe(true)
  expect(hides(205, 205)).toBe(false)
  // Beside it and before it nothing is in the way.
  expect(hides(200, 264)).toBe(false)
  expect(hides(300, 300)).toBe(false)
  expect(hides(300, 230)).toBe(false)
  // The taller the animal the nearer it may stand.
  expect(hides(216, 216, 3)).toBe(true)
  expect(hides(216, 216, 14)).toBe(false)
})
