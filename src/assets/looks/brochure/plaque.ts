import { ShapeUtils, Vector2 } from 'three'
import { type Cut, type V, gold, ink, paper, red, sea, tile } from './ink.ts'
import { lettering } from './lettering.ts'
import { penNumber } from './number.ts'
import { plaqueResident, type Resident } from './exhibits.ts'

// Animal profiles on the little enamel roundels. Draw them as single
// silhouettes so legs, neck and tail separate at map distance.
// prettier-ignore
const profiles: Record<Resident | 'mammoth', number[]> = {
  gallimimus: [-13,3,-3,1,2,2,4,8,7,10,11,8,8,7,6,7,5,0,1,-3,5,-9,2,-9,-1,-5,-4,-9,-7,-9,-4,-3,-5,-1],
  stegosaurus: [-14,1,-9,2,-9,5,-6,4,-6,8,-3,6,0,10,2,6,6,7,6,3,9,3,9,0,13,-2,12,-4,7,-3,6,-8,3,-8,3,-4,-3,-4,-4,-8,-7,-8,-6,-2],
  triceratops: [-13,0,-6,4,1,4,3,8,6,9,8,5,13,7,10,3,13,-1,11,-3,6,-2,5,-7,2,-7,1,-3,-4,-3,-5,-7,-8,-7,-7,-1],
  diplodocus: [-14,-4,-6,2,0,3,3,5,5,10,9,11,12,8,8,8,6,3,4,-1,5,-8,2,-8,1,-3,-3,-3,-4,-8,-7,-8,-6,-2],
  dilophosaurus: [-14,2,-4,2,2,4,3,8,4,11,6,9,8,11,9,8,13,6,12,4,8,4,6,2,8,-1,5,-2,3,0,0,-3,3,-9,-1,-9,-3,-5,-7,-8,-10,-7,-6,-2],
  velociraptor: [-14,4,-4,2,4,5,4,9,8,7,13,5,12,3,7,3,6,1,9,-2,6,-2,4,0,0,-3,4,-7,1,-8,-3,-4,-8,-7,-11,-6,-6,-2],
  tyrannosaurus: [-14,3,-5,3,3,6,5,10,10,9,13,6,13,4,7,5,12,2,6,2,4,0,6,-2,3,-2,2,-1,-1,-4,2,-9,-3,-9,-4,-5,-8,-8,-10,-7,-6,-3],
  mammoth: [-12,1,-9,6,-2,8,2,11,6,10,8,6,8,1,11,2,13,6,13,0,8,-2,8,-6,12,-4,10,-8,6,-8,5,-1,3,-9,-1,-9,-2,-4,-6,-4,-7,-8,-10,-8],
  compy: [-14,6,-6,2,1,3,5,9,10,8,13,6,8,5,5,1,8,-1,7,-2,3,0,0,-3,4,-7,2,-8,-3,-4,-7,-8,-10,-8,-6,-2],
}

export function plaque(m: Cut, variant: number) {
  const animal = plaqueResident(variant)
  const id = penNumber(variant)
  m.surface = tile.gateSign
  // A dark lower edge, a brass frame and two painted screw heads.
  m.panel(ink, 0.12, 4.39, 0, 7.6, 2.91)
  m.panel(gold, 0.16, 4.45, 0.02, 7.26, 2.71)
  m.panel(paper, 1.4, 4.45, 0.04, 4.35, 2.38)
  for (const s of [-1, 1]) m.panel(ink, 3.33, 4.45 + s * 0.89, 0.07, 0.18, 0.18)
  lettering(m, String(id).padStart(2, '0'), 1.3, 4.45, 0.09, 3.45, 1.97, ink)
  for (const [k, color] of [ink, gold, paper].entries()) {
    m.at(
      [-2.14, 4.34, 0.1 + k * 0.015],
      0,
      () => m.disc(color, 0, 0, 0, 1.57 - 0.15 * k, 1.57 - 0.15 * k, 8),
      1,
      0,
      Math.PI / 2,
    )
  }
  profile(m, animal, -2.14, 4.29, .17, .088, .091)
  if (variant < 1000) return
  // The closed eyelid hangs from the right-hand half of the frame.
  for (const s of [-1, 1]) m.panel(gold, 1.76 + s * 1.07, 2.83, 0, 0.17, 0.46)
  m.panel(red, 1.76, 2.63, 0.01, 3.57, 0.14)
  m.panel(sea, 1.76, 1.65, 0.02, 3.18, 1.96)
  m.panel(gold, 1.76, 1.66, 0.03, 2.9, 1.73)
  for (const s of [-1, 1]) {
    const tip = 1.76 + s * 1.59
    m.tri(sea, [tip, 0.68, 0.02], [1.76, 0.68, 0.02], [tip, 0.15, 0.02])
    m.quad(
      ink,
      [1.76, 1.41, 0.05],
      [1.76, 1.73, 0.05],
      [1.76 + s * 1.07, 2.28, 0.05],
      [1.76 + s * 0.89, 1.81, 0.05],
    )
    m.tri(ink, [1.76 + s * 0.45, 1.64, 0.06], [1.76 + s * 0.69, 1.82, 0.06], [1.76 + s * 0.88, 1.17, 0.06])
  }
  m.panel(ink, 1.76, 1.29, 0.06, 0.22, 0.55)
}

export function profile(m: Cut, animal: Resident | 'mammoth', x: number, y: number, z: number, sx: number, sy = sx, color = ink) {
  silhouette(m, profiles[animal], x, y, z, sx, sy, color)
}

export function silhouette(m: Cut, points: number[], x: number, y: number, z: number, sx: number, sy: number, color: string) {
  const outline: Vector2[] = []
  for (let i = 0; i < points.length; i += 2) outline.push(new Vector2(points[i]!, points[i + 1]!))
  const xy = (i: number): V => [x + outline[i]!.x * sx, y + outline[i]!.y * sy, z]
  for (const t of ShapeUtils.triangulateShape(outline, [])) m.tri(color, xy(t[0]!), xy(t[1]!), xy(t[2]!))
}
