import { PLACE_HEIGHT, PLACE_WIDTH, placeRuns } from '../../firstperson/places.ts'
import type { PlaceShape } from '../../../contract/view.ts'
import { SOCKETS } from '../../../core/data/look.ts'
import { JOB } from '../../../core/data/breach.ts'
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

// Most boards are already supplied by shelterVariant in the view. Preserve
// every base-11 number. The extra two place silhouettes use a disjoint range.
const places: PlaceShape[] = [...jobShapes, 'lever', 'compy']
const extended = 4_000_000
export function socketVariant(slots: readonly (PlaceShape | null)[]) {
  if (slots.length < 1 || slots.length > 6) throw RangeError('Expected 1–6 shelter sockets')
  const extra = slots.some(s => s === 'lever' || s === 'compy')
  const base = extra ? 13 : 11
  return (extra ? extended : 1024) + slots.reduce<number>((v, s) => v * base + (s ? places.indexOf(s) + 1 : 0), 1)
}
export function socketIds(variant: number) {
  const ids: number[] = []
  const extra = variant >= extended
  const base = extra ? 13 : 11
  let digits = variant - (extra ? extended : 1024)
  while (digits > 1 && ids.length < 6) {
    ids.unshift(digits % base)
    digits = Math.floor(digits / base)
  }
  return digits === 1 ? ids : []
}

// Use the corner's own 11 × 9 silhouettes, centred in its 13 × 13 sockets.
// Five rows, five rows, three rows in the gutters of the halved night sheet.
const strips = [418, 674, 1008]
const { socket: size, frame, gap, header } = SOCKETS
export function printSockets(c: Pen) {
  for (const [id, shape] of [null, ...places].entries()) {
    for (const [j, y] of strips.entries()) {
      c.save()
      c.translate(4 + id * 32, y)
      c.scale(2, 2)
      c.beginPath()
      c.rect(0, 0, size, 5)
      c.clip()
      c.translate(0, -5*j)
      c.fillStyle = shape ? SOCKETS.lit : SOCKETS.emptyGlow
      c.fillRect(0, 0, size, size)
      if (shape) {
        c.fillStyle = SOCKETS.shape
        for (const run of placeRuns(shape))
          c.fillRect((size - PLACE_WIDTH)/2 + run.x, (size - PLACE_HEIGHT)/2 + run.y, run.w, 1)
      } else {
        c.fillStyle = SOCKETS.empty
        c.fillRect(1, 1, size - 2, size - 2)
      }
      c.restore()
    }
  }
}

// Keep the socket picture on the stationary right jamb, within the old
// footprint. Two grey blanks follow the paid and unpaid jobs in pull order.
export function socketPanel(m: Cut, ids: number[]) {
  const count = ids.length + JOB.leftOver
  const pitch = size + gap
  const width = 2*frame + 2*size + gap
  const height = 2*frame + header + Math.ceil(count/2)*pitch - gap
  const unit = Math.min(.057, 3.06/height)
  const x0 = 2.88, top = 2.02 + height*unit/2
  const box = (colour: string, x: number, y: number, w: number, h: number, z: number) =>
    m.panel(colour, x0 + (x + w/2)*unit, top - (y + h/2)*unit, z, w*unit, h*unit)
  m.surface = tile.leaflet
  m.box('#738b89', x0 + width*unit/2, 2.02, 9.73, width*unit, height*unit, .49)
  m.surface = tile.lens
  box(SOCKETS.edge, 0, 0, width, height, 9.98)
  box(SOCKETS.door, 1, 1, width - 2, height - 2, 9.985)
  const hx = Math.round(width/2) - 3
  for (const x of [hx, hx + 5]) box(SOCKETS.h, x, frame + 1, 1, header - 3, 9.99)
  box(SOCKETS.h, hx, frame + 4, 6, 1, 9.99)
  const lit = ids.every(Boolean)
  const bx = (width - SOCKETS.beacon)/2
  box(lit ? SOCKETS.siren : SOCKETS.beaconDark, bx, -SOCKETS.beaconTall, SOCKETS.beacon, SOCKETS.beaconTall, 9.99)
  if (lit) box(SOCKETS.sirenHot, bx + 2, -3, SOCKETS.beacon - 4, 1, 9.997)
  for (let i = 0; i < count; i++) {
    const x = frame + (i%2)*pitch + (i === count - 1 && count%2 ? pitch/2 : 0)
    const y = frame + header + Math.floor(i/2)*pitch
    if (i >= ids.length) {
      m.surface = tile.lens
      box(SOCKETS.spare, x + 2, y + 2, size - 4, size - 4, 9.99)
      box(SOCKETS.door, x + 3, y + 3, size - 6, size - 6, 9.997)
      continue
    }
    m.surface = tile.socket
    for (const [j, v] of strips.entries()) {
      const l = x0 + x*unit, r = l + size*unit
      const h = Math.min(5, size - j*5)
      const a = top - (y + j*5)*unit, b = a - h*unit
      m.quad(ivory, [l,b,9.997], [r,b,9.997], [r,a,9.997], [l,a,9.997],
        [4 + ids[i]!*32 + .1, v + .1, size*2 - .2, 2*h - .2])
    }
  }
  m.surface = tile.enamel
}
