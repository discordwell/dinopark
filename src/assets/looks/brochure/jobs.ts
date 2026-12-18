import type { SpeciesId } from '../../../contract/park.ts'
import { type Cut, tile } from './ink.ts'

export type JobShape = SpeciesId | 'station' | 'lab' | 'yard'
type Pen = CanvasRenderingContext2D

// Cut on a sixteen-unit square. Keep the long neck, plates, high horns,
// running legs, frill, raised claw and open jaw clear of the paper edge.
const ink: Record<JobShape, string> = {
  gallimimus: 'M0 5L5 7Q9 5 10 8L11 3L13 1L16 2V4H13L12 9L10 10L13 12L10 15H8L10 12L8 11L5 15H2L5 13L6 10Z',
  stegosaurus: 'M0 11L4 8L1 5L5 6L5 2L8 5L10 1L11 6L14 4L13 9L16 11V13H13L11 11V14H9V11H6V14H4V11Z',
  triceratops: 'M0 12L3 8L1 5L2 1L8 2L9 6L15 1L12 8L16 7L14 13L9 12L5 15L6 11ZM7 7L9 10L11 7Z',
  diplodocus: 'M0 10Q4 6 8 8Q10 8 10 4Q10 0 14 1L16 2V4H13L12 9L11 14H9L8 12H6L5 14H3L4 10Z',
  dilophosaurus: 'M2 14L4 10L0 8L3 6L1 3L6 4L6 0L9 3L13 1L12 5L16 7V9H10L14 11L12 13L8 11L7 15ZM7 6L9 8L10 6Z',
  velociraptor: 'M0 4L6 6L10 5L12 2L16 3V5L13 5L12 7L15 8L14 10L11 8L8 10L11 12L14 10L13 14H9L6 10L4 14L0 13L3 12L4 8Z',
  tyrannosaurus: 'M1 14L3 6L7 1L14 2L16 5V8H13L12 7L11 9L9 7L7 8L11 11L15 10L14 13L9 14L6 12L5 15ZM6 4L8 6L10 4Z',
  station: 'M1 3L8 0L15 3L14 11L8 16L2 11ZM8 3L6.6 6L3 6L6 8.4L5 12L8 10L11 12L10 8.4L13 6L9.4 6Z',
  lab: 'M4 1H12V3H10V7L15 13L14 15H2L1 13L6 7V3H4ZM7.4 5V8L5 11H11L8.6 8V5Z',
  yard: 'M0 2H3V4H13V2H16V14H13V12H3V14H0ZM3 6V9L10 6ZM13 7L6 10H13Z',
}
export const jobShapes = Object.keys(ink) as JobShape[]
const blue = '#163eaa',
  ivory = '#fff5d5'

/** Centre in paper pixels, width before the paper keyline. */
export function jobInk(c: Pen, shape: JobShape, x: number, y: number, size: number, done = false) {
  c.save()
  c.translate(x, y)
  c.scale(size / 16, size / 16)
  c.translate(-8, -8)
  const path = new Path2D(ink[shape])
  c.strokeStyle = ivory
  c.lineJoin = 'round'
  c.lineWidth = 3.4
  c.stroke(path)
  c.fillStyle = blue
  c.fill(path, 'evenodd')
  if (done) {
    const cross = new Path2D('M0 1L16 15M16 0L0 16')
    c.lineWidth = 4
    c.stroke(cross)
    c.lineWidth = 2
    c.strokeStyle = blue
    c.stroke(cross)
  }
  c.restore()
}

/** A single HUD socket, top left origin. Also printed on the door. */
export function socket(c: Pen, shape: JobShape | null, x: number, y: number, size = 18) {
  c.save()
  c.translate(x, y)
  c.scale(size / 18, size / 18)
  c.fillStyle = '#070d10'
  c.fillRect(0, 0, 18, 18)
  const bezel = new Path2D('M4 1H14L17 4V14L14 17H4L1 14V4Z')
  c.fillStyle = shape ? ivory : '#ff180c'
  c.fill(bezel)
  if (shape) jobInk(c, shape, 9, 9, 13)
  else {
    c.fillStyle = '#290d14'
    c.fill(new Path2D('M6 5H12L13 6V12L12 13H6L5 12V6Z'))
  }
  c.restore()
}

// 0 empty, 1–10 in jobShapes order. A leading one retains empty
// sockets on the left. The bias separates these variants from bit masks.
export function socketVariant(slots: readonly (JobShape | null)[]) {
  if (slots.length < 1 || slots.length > 6) throw RangeError('Expected 1–6 shelter sockets')
  return 1024 + slots.reduce<number>((v, s) => v * 11 + (s ? jobShapes.indexOf(s) + 1 : 0), 1)
}
export function socketIds(variant: number) {
  const ids: number[] = []
  let digits = variant - 1024
  while (digits > 1 && ids.length < 6) {
    ids.unshift(digits % 11)
    digits = Math.floor(digits / 11)
  }
  return digits === 1 ? ids : []
}

// The night atlas has three narrow gutters. Place consecutive thirds
// of each socket in them at native scale, clear of the type and portraits.
const strips = [418, 674, 1008]
export function printSockets(c: Pen) {
  for (const [id, shape] of [null, ...jobShapes].entries()) {
    for (const [j, y] of strips.entries()) {
      const x = 4 + id * 40
      c.save()
      c.beginPath()
      c.rect(x, y, 36, 12)
      c.clip()
      socket(c, shape, x, y - j * 12, 36)
      c.restore()
    }
  }
}

export function socketPanel(m: Cut, ids: number[]) {
  const pitch = Math.min(0.92, 4.7 / ids.length),
    w = pitch * ids.length + 0.14
  m.surface = tile.leaflet
  m.box('#738b89', 2.63 + w / 2, 1.8, 9.73, w, 1.28, 0.49)
  m.surface = tile.lens
  m.panel('#070d10', 2.63 + w / 2, 1.8, 9.982, w - 0.06, 1.16)
  m.surface = tile.socket
  for (const [i, id] of ids.entries()) {
    const x = 2.7 + pitch * i
    for (const [j, v] of strips.entries()) {
      const y = 1.8 + pitch * (0.5 - j / 3)
      m.quad(
        ivory,
        [x, y - pitch / 3, 9.997],
        [x + pitch, y - pitch / 3, 9.997],
        [x + pitch, y, 9.997],
        [x, y, 9.997],
        [4 + id * 40, v + 0.3, 36, 11.4],
      )
    }
  }
  m.surface = tile.enamel
}
