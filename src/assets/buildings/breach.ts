import { ExtrudeGeometry, Shape, Vector2 } from 'three'
import { part } from '../kit/forms.ts'
import type { Masonry, Outline } from '../kit/buildings.ts'

// Repeat the broken plan edge through each roof course. The spawn room has a shallower eave.
export function bunkerSlab(
  bay: Masonry,
  width: number,
  rear: number,
  front: number,
  y: number,
  h: number,
  pigment: string,
  torn: boolean,
  bite = 1,
) {
  const side = width / 2, c = 1.55 * bite
  const edge: Outline = [[-side, rear + c], [-side + c, rear], [-4.44, rear]]
  if (torn) {
    edge.push(
      [-3.78, rear + 1.30 * bite],
      [-2.7, rear + 1.07 * bite],
      [-1.94, rear + 2.86 * bite],
      [-.13, rear + 2.47 * bite],
      [1.08, rear + 3.16 * bite],
      [2.36, rear + 1.66 * bite],
      [3.62, rear + 1.48 * bite],
    )
  }
  edge.push(
    [4.3, rear],
    [side - c, rear],
    [side, rear + c],
    [side, front - c],
    [side - c, front],
    [-side + c, front],
    [-side, front - c],
  )
  const shape = new Shape(edge.map(([x, z]) => new Vector2(x, -z)))
  const geo = new ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }).rotateX(-Math.PI / 2)
  part(bay.g, bay.m, geo, pigment, [0, y, 0])
}
