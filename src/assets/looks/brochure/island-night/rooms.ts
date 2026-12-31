import { Cut, blue, cream, glass, gold, ink, paper, PI, red, sea, tile } from '../ink.ts'
import { control } from '../island/arrival.ts'
import { resort } from '../island/hotel.ts'
import { shelter, restaurant, lodge } from '../island/facilities.ts'
import { flat } from '../terrain.ts'
import { cut, kit, landmark, SetPiece } from './stock.ts'
import { job, type Job } from './job.ts'
import { workPoints } from './workshops.ts'

function lounger(m: Cut) {
  for (const s of [-1, 1]) {
    m.box(cream, 0.36 * s, 0.4, 0.34, 0.064, 0.08, 1.37)
    m.beam(cream, [s * 0.36, 0.42, -0.32], [s * 0.36, 1.03, -0.83], 0.063)
    for (const z of [-0.21, 0.77]) m.box(ink, 0.36 * s, 0.21, z, 0.062, 0.45, 0.062)
  }
  for (let i = -2; i <= 2; i++) {
    const c = i % 2 ? paper : blue
    m.box(c, i * 0.138, 0.41, 0.34, 0.139, 0.043, 1.32)
    m.beam(c, [i * 0.138, 0.42, -0.32], [i * 0.138, 1.03, -0.83], 0.14, 0.051)
  }
}

export function hotel(full: boolean, work?: Job) {
  const set = new SetPiece(),
    wall = cut(),
    m = cut()
  wall.at([0, 0.01, 0], 0, () => resort(wall, full, true), 0.48)
  wall.surface = tile.lens
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 5; j++) {
        const x = s * (5.68 + 2.09 * j)
        wall.panel(
          (i * 3 + j + s) % 4 === 0 ? '#16484a' : (i + j) % 3 ? '#e59546' : '#ffe8a4',
          x,
          1.97 + i * 2.688,
          -0.66,
          1.84,
          1.19,
        )
      }
    for (let i = 0; i < 4; i++) wall.panel('#a3e7de', s * 1.37, 4.8 + i * 2.64, 0.89, 2.25, 0.87)
    wall.panel('#ffc968', s * 0.94, 1.25, 1.34, 1.68, 2.25)
    set.lights.push([s * 6, 3.1, 1.3, 5, undefined, 'sodium'], [s * 7, 0.92, 9, 5])
  }
  m.surface = tile.water
  m.disc('#ffffff', 0, 0.092, 7.2, 9.25, 4.51, 24)
  m.surface = tile.leaflet
  for (const [x, z, r] of [
    [-8.9, 11.23, 0.15],
    [4.62, 12.17, 0.48],
    [9.41, 10, -0.69],
    [-11.71, 6.1, 1.68],
  ] as const)
    m.at([x, 0.46, z], r, () => lounger(m), 1, PI / 2)
  const at = workPoints.resort
  m.at(at, 0, () => {
    m.box(sea, 0, 1.16, -1.41, 1.76, 2.3, 2.39)
    m.box(gold, 0, 2.36, -1.41, 2.03, 0.14, 2.63)
    for (const x of [-1, 1]) m.box(ink, x * 0.74, 1.17, -0.12, 0.08, 2.31, 0.22)
    for (const s of [-1, 1]) {
      m.beam(ink, [s * 0.67, 0.32, 0], [s * 1.38, 0.32, -1.63], 0.119)
      m.box(cream, s * 1.38, 1, -1.88, 0.13, 1.46, 0.52)
    }
  })
  set.add(kit('prop.left', 5), [2.57, 0.08, 12.71], 1)
  set.lights.push([0, 1.43, 12.18, 6])
  set.root.add(landmark(wall), m.finish())
  return job(set, at, work)
}

export function refuge(armoury: boolean, rounds: number, shelf: 'gun' | 'shell' | 'empty') {
  if (!Number.isInteger(rounds) || rounds < 0 || rounds > 16) throw RangeError('Expected 0–16 rounds')
  const offset = armoury ? { gun: 124, shell: 148, empty: 172 }[shelf] : 100
  const a = kit('station.security', offset + rounds, 'staffed')
  if (armoury) {
    const m = cut()
    m.surface = tile.lens
    m.panel(ink, 0, 4.6, 2.63, 2.59, 1.75)
    for (const x of [-0.59, 0, 0.59]) {
      m.panel(gold, x, 4.42, 2.66, 0.38, 0.67)
      m.panel(cream, x, 4.02, 2.66, 0.44, 0.085)
      m.tri('#ee8c49', [x - 0.19, 4.74, 2.67], [x + 0.19, 4.74, 2.67], [x, 5.25, 2.67])
    }
    const sign = landmark(m)
    a.root.add(sign)
    return {
      ...a,
      dispose() {
        sign.geometry.dispose()
        a.dispose()
      },
    }
  }
  return a
}

export function guests() {
  const set = new SetPiece(),
    wall = cut(),
    m = cut()
  wall.at([0, 0, 0], 0, () => shelter(wall), 0.36)
  wall.surface = tile.lens
  for (const s of [-1, 1]) {
    // A second, lower set of windows in front of the dome. The visitors
    // are silhouettes caught against interior light, never live actors.
    wall.at([s * 3.65, 1.69, 5.99], s * 0.52, () => {
      wall.box(ink, 0, 0, 0, 3.68, 1.58, 0.8)
      wall.panel('#ffce75', 0, 0, 0.404, 3.38, 1.36)
      for (let i = -1; i <= 1; i++) {
        const x = i * 1.04,
          y = i === s ? -0.14 : i === 0 ? 0.21 : 0.06
        wall.at([x, y, 0.43], 0, () => {
          const hair = i === 0 ? '#251d23' : i === s ? '#5f3927' : '#2e1819'
          const skin = i === 0 ? '#af6040' : i === s ? '#ea9958' : '#6a3930'
          wall.quad(
            i === s ? '#355e63' : '#402335',
            [-0.43, -0.66 - y, 0],
            [0.43, -0.66 - y, 0],
            [0.27, -0.34, 0],
            [-0.26, -0.34, 0],
          )
          wall.panel(skin, 0, -0.31, 0.02, 0.172, 0.23)
          wall.panel(hair, 0, 0.04, 0.04, 0.46, 0.48)
          wall.panel(skin, 0, -0.043, 0.061, 0.37, 0.32)
          wall.quad(skin, [-0.11, -0.26, 0.061], [0.096, -0.26, 0.061], [0.185, -0.199, 0.061], [-0.185, -0.199, 0.061])
          wall.tri(hair, [-0.21, 0.198, 0.066], [0.19, 0.132, 0.066], [-0.16, 0.042, 0.066])
          if (i === 0) wall.panel(hair, 0.19, -0.08, 0.069, 0.08, 0.41)
          for (const t of [-1, 1]) {
            wall.panel('#efba7c', t * 0.083, 0.002, 0.069, 0.079, 0.041)
            wall.panel(ink, t * 0.083 - 0.012, 0.004, 0.084, 0.039, 0.053)
          }
          wall.panel('#391421', 0.016, -0.16, 0.069, 0.081, i === s ? 0.067 : 0.022)
          if (i === s) {
            wall.panel(skin, -0.326, -0.14, 0.062, 0.143, 0.41)
            for (let t = 0; t < 4; t++) wall.panel(skin, -0.404 + t * 0.048, 0.109, 0.064, 0.035, 0.23 - 0.028 * t)
          }
        })
      }
      for (const x of [-0.51, 0.51]) wall.box(sea, x, 0, 0.52, 0.076, 1.41, 0.08)
    })
    m.box(sea, 0.69 * s, 1.39, 7.3, 1.32, 2.7, 0.24)
    m.box(ink, 0.69 * s, 1.52, 7.45, 1.32, 0.57, 0.16)
    m.box(gold, 0.69 * s, 1.51, 7.55, 1.32, 0.14, 0.06)
    set.lights.push([s * 3.4, 2.1, 7.24, 4, undefined, 'sodium'])
  }
  m.surface = tile.lens
  m.box('#cf4424', 0, 1.52, 7.62, 0.48, 0.34, 0.079)
  wall.box('#c8ffff', 0, 3.39, 7.94, 4.51, 0.143, 0.17)
  set.lights.push([0, 3.27, 8.31, 5])
  set.root.add(landmark(wall), m.finish())
  return set.finish()
}

export function stand(boat: boolean) {
  const set = new SetPiece(),
    m = cut()
  // The striped day canopy without the vessel or car.
  flat(m, boat ? '#b18363' : '#888283', 0, 0.05, 0, 10.12, 13.57)
  for (let j = -3; j <= 3; j++) {
    m.box(j % 2 ? blue : paper, j * 1.38, 3.45, -2.53, 1.38, 0.46, 6.67)
    if (boat) flat(m, ink, 0, 0.057, j * 1.72, 10, 0.061)
  }
  for (const s of [-1, 1]) {
    for (const z of [-3, 0.92]) m.box(cream, s * 4.37, 1.61, z, 0.69, 3.22, 0.69)
    if (boat) {
      m.box(ink, s * 2.76, 0.34, 5.14, 0.46, 0.68, 0.46)
      m.box(cream, s * 2.76, 0.68, 5.14, 0.83, 0.15, 0.33)
      m.beam(ink, [0, 0.16, 2.72], [s * 1.56, 1.18, 2.72], 0.17)
      m.beam(ink, [0, 0.16, 4.77], [s * 1.56, 1.18, 4.77], 0.17)
    } else {
      flat(m, cream, s * 1.84, 0.061, 3, 0.18, 6.61)
      for (const j of [-1, 1]) flat(m, ink, s * 0.96 + j * 0.112, 0.066, 3.45, 0.15, 6.33)
      m.box(gold, s * 0.97, 0.16, 0.61, 0.95, 0.27, 0.46)
    }
  }
  if (boat) {
    m.surface = tile.water
    flat(m, glass, 0, 0.028, 15.1, 24, 16.58)
  }
  m.surface = tile.lens
  m.box('#96cbb9', 0, 3.22, 0.81, 4.76, 0.17, 0.18)
  set.lights.push([0, 3, 1.31, 8], [3.57, 2.25, 5.4, 4, undefined, 'torch'])
  set.root.add(m.finish())
  return set.finish()
}

export function other(name: 'control' | 'restaurant' | 'lodge') {
  const set = new SetPiece(),
    m = cut()
  m.at([0, 0, 0], 0, () => ({ control, restaurant, lodge })[name](m), 0.37)
  if (name === 'control') {
    m.box(sea, 0, 1.53, 4.23, 3.6, 3.06, 0.52)
    m.surface = tile.lens
    m.panel('#071923', 0, 1.36, 4.52, 2.4, 2.72)
    m.box('#e6f8db', 0, 2.88, 4.56, 3.05, 0.27, 0.17)
    m.box('#852e29', 0, 1.32, 4.54, 2.22, 2.51, 0.06)
    m.panel(ink, 0, 1.98, 4.6, 1.52, 0.62)
    m.box(cream, 0, 1, 4.63, 1.98, 0.15, 0.13)
    set.lights.push([0, 2.8, 5.6, 7])
  }
  set.root.add(landmark(m))
  return set.finish()
}
