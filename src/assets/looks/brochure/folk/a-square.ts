import { arc, type Cut, gold, ink, mint, paper, PI, red, type V } from '../ink.ts'
import { bone, brass, end, join, oak, petrol, rail, sides, tar } from '../still/a-common.ts'
import { gramophone, hungUp, receiver, record, telephone } from '../still/a-field.ts'
import { steps } from './a-decks.ts'
import { lantern } from './a-walk.ts'

const stage = .83, scale = 1.96
export const spindle: V = [-.62, stage + .56 * scale, .445]
export function disc(m: Cut) {
  m.at([0, 0, 0], 0, () => record(m, gold), scale)
}

// A bent throat, opening into a fluted brass bell. Leave the last ring hollow.
function horn(m: Cut) {
  m.beam(brass, [.04, 1.84, -.71], [.81, 1.94, -.75], .19)
  m.at([.81, 1.94, -.75], .442, () => {
    const ring = (y: number, z: number, r: number, tip: number, flare = 0) =>
      Array.from({ length: 8 }, (_, i): V => {
        const [s, c] = arc(i, 8), w = r + (i % 2 ? flare : 0)
        return [s * w, y + w * c * Math.cos(tip), z - w * c * Math.sin(tip)]
      })
    const throat = ring(.57, .09, .155, .87)
    const waist = ring(.87, .417, .318, .45)
    const mouth = ring(1.13, .743, .798, .38, .094)
    join(m, brass, ring(0, 0, .102, PI / 2), throat, true)
    join(m, '#c77126', throat, waist, true)
    join(m, i => i % 2 ? '#ffb336' : '#ffe16d', waist, mouth, true)
    join(m, bone, mouth, ring(1.17, .802, .748, .38, .104), true)
    for (let i = 0; i < 8; i++) m.tri(end, [0, .57, .09], throat[i]!, throat[(i + 1) % 8]!)
  })
}

function pavilion(m: Cut, col: string) {
  const trim = col === paper ? petrol : paper
  m.at([0, 0, 0], PI / 8, () => {
    m.lathe((_, j) => [ink, col, bone, oak][j]!, [[0, 4.9, 4.9], [.175, 4.9, 4.9],
      [.59, 4.9, 4.9], [.68, 5.06, 5.06], [stage, 5.06, 5.06]], 8)
    m.disc('#e69957', 0, stage + .004, 0, 4.79, 4.79, 8)
    m.lathe((i, j) => !j ? ink : i % 2 ? col : trim, [[4.98, 5.34, 5.34], [5.206, 5.34, 5.34],
      [5.885, 2.351, 2.351], [6.63, .264, .264]], 8, false)
    m.lathe((_, j) => [gold, ink, gold, gold][j]!, [[6.577, .421, .421], [6.773, .303, .303],
      [6.95, .135, .135], [7.15, .251, .251], [7.359, .044, .044]], 6)
  })
  for (let i = 0; i < 8; i++) m.at([0, 0, 0], i * PI / 4, () => {
    const x = 1.767, z = 4.266
    m.lathe((_, j) => j ? ink : trim, [[stage, .251, .251, x, z], [1.591, .174, .174, x, z],
      [5.332, .137, .137, x, z]], 4, false)
    // A pair of cast spandrels under the cornice, then the sagging string of pennants.
    for (const s of sides) {
      m.tri(ink, [s * x, 3.96, z], [s * x, 5.369, z], [s * .68, 5.369, z])
    }
    const point = (u: number, d = 0): V => [u * x, 5.11 - .288 * (1 - u * u) - d, z + .12 + d * .28]
    for (let k = 0; k < 5; k++) {
      const u = -.8 + .4 * k
      m.tri([col, gold, trim, '#29bcbc', col][k]!, point(u - .2), point(u + .2), point(u, .452))
    }
  })
  m.at([0, 0, 4.52], 0, () => steps(m, 3.135, stage, .32, 5))
}

export function bandstand(m: Cut, col: string) {
  m.at([0, 0, 0], .466, () => pavilion(m, col))
  m.at([spindle[0], stage, spindle[2]], 0, () => gramophone(m), scale)
  m.at([-.06, 0, .755], 0, () => horn(m))
  // Its lamp, which burns by night (core/data/ownFolk.ts).
  m.beam(tar, [0, 4.9, 0], [0, 6.5, 0], .05)
  m.at([0, 4.9, 0], 0, () => lantern(m, col), 1.4)
}

const floor = .103, phone: V = [-.237, floor, -.564], bell = 1.18
/** Where its cord comes out of the telephone, as on the one by the road (still/seam.ts): off its hook the receiver hangs from there. */
export const hook: V = [phone[0] + .24 * bell, phone[1] + .78 * bell, phone[2] + .12 * bell]
export function handset(m: Cut) { m.at([0, 0, 0], 0, () => receiver(m), bell) }
/** And on it, from the same place. */
export function onHook(m: Cut) { m.at([-.24 * bell, -.78 * bell, -.12 * bell], 0, () => hungUp(m), bell) }

// Negative space for the clear panes. The broken diagonal is the reflection of the sky.
function glazing(m: Cut, col: string, width: number, reflection = true) {
  m.box(col, 0, .439, 0, width, .665, .083)
  m.panel(ink, 0, .427, .044, width - .124, .475)
  m.panel(col, 0, .427, .047, width - .18, .412)
  const w = width / 2
  if (width < 1) rail(m, col, [-w, 3.014, 0], [w, 3.014, 0], .121, .091)
  for (const y of [.798, 1.535, 2.268]) rail(m, col, [-w, y, 0], [w, y, 0], .081, .074)
  if (width > 1) rail(m, col, [0, .775, 0], [0, 3.113, 0], .071)
  if (!reflection) return
  const l = -width / 2 + .039
  for (const [b, w] of [[1.549, .148], [1.443, .047]] as const)
    m.quad(mint, [l, b, 0], [l + .444, b + .444, 0], [l + .444, b + .444 + w, 0], [l, b + w, 0])
}

// A handset silhouette in the transom.
function sign(m: Cut, col: string) {
  m.panel(bone, 0, 2.924, .881, 1.423, .305)
  for (const s of sides) {
    m.quad(ink, [0, 2.989, .886], [s * .292, 2.937, .886], [s * .29, 2.879, .886], [0, 2.923, .886])
    m.at([s * .286, 2.88, .887], 0, () => m.panel(ink, 0, 0, 0, .175, .118), 1, -s * .303)
    m.panel(col, s * .579, 2.923, .885, .135, .044)
  }
}

export function booth(m: Cut, col: string) {
  m.box(tar, 0, floor / 2, 0, 1.837, floor, 1.837)
  // Clear the reporter's hat and press card at the largest park scale.
  m.box(col, 0, 3.314, 0, 1.76, .413, 1.76)
  m.box(ink, 0, 3.545, 0, 1.88, .068, 1.88)
  // The lamp in its ceiling.
  m.box(bone, 0, 3.08, 0, .42, .07, .42)
  m.at([0, 0, 0], PI / 4, () => {
    m.lathe(col, [[3.576, 1.34, 1.34], [3.737, .894, .894], [3.806, .41, .41]], 4)
  })
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
    rail(m, col, [.776, floor, .776], [.776, 3.119, .776], .143)
    m.at([0, .407, 0], 0, () => sign(m, col === paper ? red : col))
    if (i === 2) m.box(petrol, 0, 1.604, .777, 1.51, 3.043, .084)
    else if (i) m.at([0, 0, .776], 0, () => glazing(m, col, 1.46))
  })

  // Two leaves fold out together. Brass grip on the free stile.
  m.at([-.769, 0, .841], -2.135, () => {
    m.at([.348, 0, 0], 0, () => glazing(m, col, .696, false))
    m.box(col, .679, 1.61, 0, .109, 2.926, .102)
    m.at([.696, 0, 0], 2.601, () => {
      m.at([.348, 0, 0], 0, () => glazing(m, col, .696))
      m.box(col, .67, 1.61, 0, .113, 2.926, .116)
      m.box(brass, .581, 1.17, .081, .148, .4, .119)
    })
  })
  m.at(phone, 0, () => telephone(m), bell)
}
