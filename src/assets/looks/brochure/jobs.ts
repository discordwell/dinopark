import type { PlaceShape } from '../../../contract/view.ts'
import type { SpeciesId } from '../../../contract/park.ts'
import { relayInk } from './wayout.ts'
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

/** Place portraits for notes and the historical proof. Use relayInk for a live job. */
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
  relayInk(c, x + size/2, y + size/2, size * .8, !!shape)
}

// Most boards are already supplied by shelterVariant in the view. Preserve
// every base-11 number. The extra two place silhouettes use a disjoint range.
const places: PlaceShape[] = [...jobShapes, 'lever', 'compy']
const extended = 4_000_000
// Base 11, leading 1 and no place digits. Outside the legacy door masks.
export const mapShelter = 1024 + 1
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

// The old saved variants preserve the place IDs. Only their on/off
// state is drawn. The same K lamps repeat beside the closed or open door.
export function socketPanel(m: Cut, ids: number[]) {
  const n = Math.ceil(ids.length / 2)
  m.surface = tile.leaflet
  m.box('#738b89', -3.77, 2.52, 9.73, 1.78, .82*n + .16, .49)
  m.surface = tile.lens
  m.panel('#081d25', -3.77, 2.52, 9.98, 1.71, .82*n + .1)
  m.surface = tile.socket
  for (const [i, id] of ids.entries()) {
    const x = -3.77 + (i+1 === ids.length && i%2 === 0 ? 0 : i%2 ? .41 : -.41)
    const top = 2.52 + .41*(n-1) - .82*Math.floor(i/2) + .36
    for (const [j,v] of [418,674,1008].entries()) {
      const a = top - j * .27, b = a - (j === 2 ? .18 : .27)
      m.quad(ivory, [x-.36,b,9.997], [x+.36,b,9.997], [x+.36,a,9.997], [x-.36,a,9.997],
        [id ? 80 : 48, v, 32, j === 2 ? 8 : 12])
    }
  }
  m.surface = tile.enamel
}
