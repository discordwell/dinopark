/**
 * The park as the control screen draws it: pale lines on black glass, from the builder's own angle, so the player knows their own ground at a glance. Drawn once for a frame of ground and kept; what moves is drawn over it
 * (picture.ts). The roads are seen first, for trucks and people keep to them, then the water, then the pens: all of it had been one black (2026-12-31; map.test.ts holds the tones apart). Each kind of house has an outline of its own.
 */
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { runFor } from '../../core/frontback/coaster.ts'
import { postsOf } from '../../core/frontback/coasterAct.ts'
import { headM, postAt, ropeAt, ropeOf } from '../../core/frontback/line.ts'
import { boxesOf, joinsOf, kindOn, middleOf } from '../../core/frontback/pieces.ts'
import { FINE, FH, FW, GROUND, PER_CELL, SITE_X, SITE_Y, cellMiddle, groundOf, type Ground, type Spot } from '../../core/control/ground.ts'
import { penEnds, sideOf, squareCells, xOf, yOf, type FbBuilding, type FbPark } from '../../core/frontback/park.ts'
import { createRng } from '../../core/rng.ts'
import { onGround, onScreen, type Lens } from '../../core/view/controlFrame.ts'
import { LOOK } from './look.ts'

/** The tones of the ground and of what stands on it. The bright colours are the figures' and their orders'. */
export const INK = {
  path: '#435762', kerb: '#687f89', gutter: '#24353e',
  lane: '#31444c', laneEdge: '#526870',
  river: '#164155', shallows: '#24576b', bank: '#417381', ripple: '#3c7084',
  floor: '#182a28', hatch: '#213532', verge: '#122120',
  rail: '#61787d', post: '#4e6466', bark: '#2e403c', leaf: '#334a44',
  wall: '#2c4048', shade: '#22343c', roof: '#374c56', rim: '#698189',
  grid: '#111a1d', seam: '#4c646d', metal: '#5b747e', glass: '#11242d', mark: '#738990',
} as const

type Ctx = CanvasRenderingContext2D
const poly = (c: Ctx, v: Lens, spots: readonly (Spot & { readonly up?: number })[], close = true): void => {
  c.beginPath()
  spots.forEach((s, i) => { const p = onScreen(v, s, s.up ?? 0); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y) })
  if (close) c.closePath()
}
const square = (x: number, y: number, w: number, h = w): Spot[] => [{ x, y }, { x: x + w, y }, { x: x + w, y: y + h }, { x, y: y + h }]

// Roads occupy the middle two squares of a cell. Pull both sides in for keeper lanes.
function grid(n: number, inset: number): number {
  const i = n % PER_CELL
  return n * FINE + (i === 1 ? inset : i === PER_CELL - 1 ? -inset : 0)
}

/** Join runs into strips so the fills have no internal seams. */
function strips(v: Lens, c: Ctx, is: (i: number) => boolean, inset = 0): void {
  c.beginPath()
  for (let y = 0; y < FH; y++) {
    for (let x = 0; x < FW; x++) {
      if (!is(y * FW + x)) continue
      let end = x
      while (end + 1 < FW && is(y * FW + end + 1)) end++
      const left = grid(x, inset), top = grid(y, inset)
      const row = square(left, top, grid(end + 1, inset) - left, grid(y + 1, inset) - top)
      row.forEach((s, i) => { const p = onScreen(v, s); if (i) c.lineTo(p.x, p.y); else c.moveTo(p.x, p.y) })
      c.closePath()
      x = end
    }
  }
}

/** Long strokes keep the kerbs and banks continuous. */
function edges(v: Lens, c: Ctx, is: (i: number) => boolean, inset = 0): void {
  c.beginPath()
  const at = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < FW && y < FH && is(y * FW + x)
  const point = (x: number, y: number): Spot => onScreen(v, { x: grid(x, inset), y: grid(y, inset) })
  for (let y = 0; y <= FH; y++) for (let x = 0; x < FW; x++) {
    if (at(x, y) === at(x, y - 1)) continue
    const a = point(x, y)
    while (x < FW && at(x, y) !== at(x, y - 1)) x++
    const b = point(x, y)
    c.moveTo(a.x, a.y)
    c.lineTo(b.x, b.y)
  }
  for (let x = 0; x <= FW; x++) for (let y = 0; y < FH; y++) {
    if (at(x, y) === at(x - 1, y)) continue
    const a = point(x, y)
    while (y < FH && at(x, y) !== at(x - 1, y)) y++
    const b = point(x, y)
    c.moveTo(a.x, a.y)
    c.lineTo(b.x, b.y)
  }
}

function siteCell(i: number): number {
  return Math.floor(i / (FW * PER_CELL)) * (FW / PER_CELL) + Math.floor((i % FW) / PER_CELL)
}

function river(c: Ctx, v: Lens, park: FbPark): void {
  // Keep the water continuous under bridges.
  const water = (i: number): boolean => park.terrain[siteCell(i)] === 'water'
  const ripple = createRng(park.mapSeed).fork('ripples')
  c.save()
  strips(v, c, water)
  c.fillStyle = INK.river
  c.fill()
  c.clip()
  c.lineCap = 'round'
  c.strokeStyle = INK.ripple
  c.lineWidth = Math.max(0.8, v.k * 0.56)
  c.beginPath()
  for (let y = 0; y < FH; y += 2) for (let x = 0; x < FW; x += 2) {
    if (!water(y * FW + x) || ripple.next() > 0.6) continue
    const p = onScreen(v, { x: (x + 0.5 + ripple.next()) * FINE, y: (y + 0.5 + ripple.next()) * FINE })
    const r = (3.2 + ripple.next() * 3.5) * v.k
    c.moveTo(p.x - r, p.y)
    c.quadraticCurveTo(p.x, p.y + v.k, p.x + r, p.y)
    c.moveTo(p.x - r * 0.25, p.y + 2 * v.k)
    c.lineTo(p.x + r * 0.65, p.y + 2 * v.k)
  }
  c.stroke()
  edges(v, c, water)
  c.lineWidth = v.k * 4
  c.strokeStyle = INK.shallows
  c.stroke()
  c.lineWidth = v.k * 2.5
  c.strokeStyle = LOOK.water
  c.stroke()
  c.restore()
  c.strokeStyle = INK.bank
  c.lineWidth = Math.max(1, v.k * 0.58)
  c.stroke()
}

function roads(c: Ctx, v: Lens, g: Ground): void {
  const path = (i: number): boolean => g.path[i] === 1
  const lane = (i: number): boolean => g.kind[i] === GROUND.road && !g.path[i]
  c.save()
  c.lineCap = 'round'
  strips(v, c, path)
  c.fillStyle = INK.path
  c.fill()
  edges(v, c, path)
  c.strokeStyle = INK.gutter
  c.lineWidth = 2 * v.k
  c.stroke()
  c.strokeStyle = INK.kerb
  c.lineWidth = Math.max(1, v.k * 0.8)
  c.stroke()

  // Extend the lanes through the kerb at junctions.
  const inset = FINE * 0.38
  strips(v, c, lane, inset)
  c.fillStyle = INK.lane
  c.fill()
  // Keep dashed lines for orders.
  edges(v, c, lane, inset)
  c.strokeStyle = INK.laneEdge
  c.lineWidth = Math.max(0.85, v.k * 0.48)
  c.stroke()
  c.restore()
}

function penFloor(c: Ctx, v: Lens, x: number, y: number, side: number): void {
  poly(c, v, square(x, y, side))
  c.fillStyle = INK.verge
  c.fill()
  const margin = 3
  poly(c, v, square(x + margin, y + margin, side - margin * 2))
  c.fillStyle = INK.floor
  c.fill()
  // The hatch follows the ground, leaving a quiet border below the rails.
  c.beginPath()
  for (let dx = 6; dx < side - margin; dx += 6) {
    const a = onScreen(v, { x: x + dx, y: y + margin }), b = onScreen(v, { x: x + dx, y: y + side - margin })
    c.moveTo(a.x, a.y)
    c.lineTo(b.x, b.y)
  }
  c.lineWidth = Math.max(0.75, v.k * 0.4)
  c.strokeStyle = INK.hatch
  c.stroke()
}

export interface MapPicture {
  readonly canvas: HTMLCanvasElement
}

function tree(c: Ctx, v: Lens, s: Spot, size: number): void {
  const p = onScreen(v, s), r = size * v.k
  c.beginPath()
  c.moveTo(p.x, p.y)
  c.lineTo(p.x, p.y - r * 1.5)
  c.strokeStyle = INK.bark
  c.stroke()
  c.beginPath()
  c.ellipse(p.x, p.y - r * 1.9, r, r * 0.86, 0, 0, Math.PI * 2)
  c.fillStyle = LOOK.tree
  c.strokeStyle = INK.leaf
  c.fill()
  c.stroke()
}

function block(c: Ctx, v: Lens, x: number, y: number, w: number, h: number, tall: number, lit = false): void {
  const a = { x, y: y + h }, b = { x: x + w, y: y + h }, d = { x: x + w, y }, o = { x, y }
  c.lineWidth = Math.max(1, v.k * 0.5)
  c.strokeStyle = lit ? INK.rim : INK.seam
  c.fillStyle = INK.wall
  poly(c, v, [a, b, { ...b, up: tall }, { ...a, up: tall }]); c.fill(); c.stroke()
  c.fillStyle = INK.shade
  poly(c, v, [b, d, { ...d, up: tall }, { ...b, up: tall }]); c.fill(); c.stroke()
  c.fillStyle = INK.roof
  poly(c, v, [{ ...o, up: tall }, { ...a, up: tall }, { ...b, up: tall }, { ...d, up: tall }]); c.fill(); c.stroke()
}

type Vertex = [x: number, y: number, height?: number]

/** Build the paths once. Figures can pass behind the same house many times. */
function house(v: Lens, b: FbBuilding, x: number, y: number): Standing['draw'] {
  const layers: { path: Path2D; fill: string; stroke: string; width: number }[] = []
  const mirror = b.turn === 'south' || b.turn === 'west'
  const rear = b.turn === 'north' || b.turn === 'west'
  const k = v.k
  const point = ([u, w, up]: Vertex): Spot => onScreen(v, { x: x + (mirror ? w : u), y: y + (mirror ? u : w) }, up)
  function layer(path: Path2D, fill: string, stroke = '', width = 0.5): void {
    layers.push({ path, fill, stroke, width: Math.max(0.8, k * width) })
  }
  function pathOf(vertices: Vertex[]): Path2D {
    const path = new Path2D()
    vertices.forEach((vertex, i) => {
      const p = point(vertex)
      if (i) path.lineTo(p.x, p.y)
      else path.moveTo(p.x, p.y)
    })
    return path
  }
  function face(fill: string, vertices: Vertex[], edge: string = INK.rim, width = 0.5): void {
    const path = pathOf(vertices)
    path.closePath()
    layer(path, fill, edge, width)
  }
  function line(colour: string, width: number, ...vertices: Vertex[]): void {
    layer(pathOf(vertices), '', colour, width)
  }
  function slab(left: number, back: number, right: number, near: number, bottom: number, top: number): void {
    face(INK.wall, [[left, near, bottom], [right, near, bottom], [right, near, top], [left, near, top]])
    face(INK.shade, [[right, near, bottom], [right, back, bottom], [right, back, top], [right, near, top]])
    face(INK.roof, [[left, back, top], [right, back, top], [right, near, top], [left, near, top]])
  }

  // A short forecourt wraps around the corner for doors on the hidden sides.
  const front = rear ? 24 : 31
  const entry = b.kind === 'visitorCenter' ? 18 : rear ? 10 : 26
  const wide = b.kind === 'visitorCenter' || b.kind === 'station' || b.kind === 'yard'
  const end = entry + (wide ? 9 : 6)
  const start = entry - (wide ? 9 : 6)
  if (rear) face(INK.gutter, [[front, 0], [36, 0], [36, end - 4], [32, end], [front, end]], INK.seam)
  else face(INK.gutter, [[front, start], [36, start + 3], [36, 36], [front, 36]], INK.seam)

  function door(w: number, height: number, garage = false): void {
    const a = entry - w / 2, d = entry + w / 2
    face(INK.seam, [[front, a], [front + 3, a], [front + 3, d], [front, d]], INK.rim)
    face(LOOK.glass, [[front, a], [front, a, height], [front, d, height], [front, d]], INK.mark, 0.75)
    if (garage) {
      for (let z = 3; z < height; z += 2) line(INK.metal, 0.8, [front, a + 1, z], [front, d - 1, z])
    } else {
      line(INK.rim, 0.5, [front, entry], [front, entry, height])
      line(INK.metal, 0.7, [front, a, height - 2], [front, d, height - 2])
    }
  }
  function windows(bottom: number, top: number, count: number): void {
    const a = 3, d = front - 3
    face(INK.glass, [[a, 36, bottom], [a, 36, top], [d, 36, top], [d, 36, bottom]], INK.metal)
    for (let i = 1; i < count; i++) {
      const u = a + (d - a) * i / count
      line(INK.rim, 0.6, [u, 36, bottom], [u, 36, top])
    }
  }

  function station(): void {
    slab(0, 0, front, 36, 0, 14)
    windows(5, 10, 3)
    door(16, 11, true)
    const bay = rear ? 26 : 10
    face(INK.glass, [[front, bay - 4, 5], [front, bay - 4, 9], [front, bay + 4, 9], [front, bay + 4, 5]], INK.seam)
    line(INK.metal, 1, [0, 36, 12], [front, 36, 12], [front, 0, 12])

    const p = point([front * 0.7, 15, 14]), r = k * 5.6
    const shield = new Path2D()
    shield.moveTo(p.x, p.y - r * 0.68)
    shield.lineTo(p.x + r, p.y - r * 0.34)
    shield.quadraticCurveTo(p.x + r, p.y + r * 0.36, p.x, p.y + r * 0.74)
    shield.quadraticCurveTo(p.x - r, p.y + r * 0.36, p.x - r, p.y - r * 0.34)
    shield.closePath()
    layer(shield, INK.shade, INK.mark, 0.85)

    // Raise the beacon above a parked truck.
    slab(2, 16, 9, 23, 14, 17)
    line(INK.rim, 0.8, [3, 22, 17], [5, 19, 32], [8, 17, 17])
    line(INK.metal, 0.55, [4, 21, 22], [6.5, 18, 25], [4.5, 20, 27])
    line(INK.mark, 0.9, [2, 22, 29], [8, 16, 29])
    const lamp = point([5, 19, 33]), beacon = new Path2D()
    beacon.arc(lamp.x, lamp.y, 1.4 * k, 0, Math.PI * 2)
    layer(beacon, LOOK.crew, INK.shade)
  }

  function shed(): void {
    face(LOOK.wallDark, [[0, 0], [front, 0], [front, 36], [0, 36]], INK.seam)
    slab(3, 18, 10, 25, 0, 5)
    slab(3, 26, 10, 33, 0, 5)
    for (const u of [1, front - 1]) {
      const height = u === 1 ? 10 : 16
      for (const w of [2, 18, 34]) {
        line(INK.rim, 1.3, [u, w], [u, w, height])
        if (w > 2) line(INK.metal, 0.85, [u, w, height - 6], [u, w - 5, height - 1])
        if (w < 34) line(INK.metal, 0.85, [u, w, height - 6], [u, w + 5, height - 1])
      }
    }
    line(INK.seam, 1.8, [0, 36, 9], [front, 36, 15], [front, 0, 15])
    face(INK.roof, [[0, 0, 10], [front, 0, 16], [front, 36, 16], [0, 36, 10]])
    for (const w of [4, 32]) line(INK.metal, 0.55, [0, w, 10], [front, w, 16])

    const p = point([front / 2, 18, 13]), paw = new Path2D()
    for (const [dx, dy, r] of [[0, 1.2, 3], [-4.5, -0.8, 1.5], [-1.7, -2.5, 1.5], [1.7, -2.5, 1.5], [4.5, -0.8, 1.5]] as const) {
      paw.moveTo(p.x + (dx + r) * k, p.y + dy * k)
      paw.ellipse(p.x + dx * k, p.y + dy * k, r * k, r * k * 0.72, 0, 0, Math.PI * 2)
    }
    layer(paw, INK.mark)
  }

  function entrance(): void {
    face(INK.wall, [[0, 36], [0, 36, 11], [front, 36, 11], [front, 36]])
    windows(2, 9, 4)
    face(INK.shade, [[front, 0], [front, 0, 11], [front, 18, 25], [front, 36, 11], [front, 36]])
    face(INK.glass, [[front, 4, 11], [front, 18, 22], [front, 32, 11]], INK.metal)
    for (const w of [12, 18, 24]) line(INK.metal, 0.7, [front, w, 11], [front, w, 22 - Math.abs(18 - w) * 0.8])
    door(13, 10)
    for (const w of [6, 30]) line(INK.rim, 1.4, [front, w], [front, w, 11])
    line(INK.rim, 0.9, [front, 0, 11], [front, 36, 11])
    face(INK.roof, [[-1, 18, 25], [front + 2, 18, 25], [front + 2, 37, 10], [-1, 37, 10]])
    for (let u = 4; u < front; u += 6) line(INK.seam, 0.6, [u, 18, 25], [u, 37, 10])
    line(INK.mark, 1, [front + 2, 37, 10], [front + 2, 18, 25], [front + 2, -1, 10])
  }

  function lab(): void {
    slab(0, 0, front, 36, 0, 10)
    windows(3, 8, 4)
    door(8, 8)
    const w = rear ? 26 : 10
    line(INK.mark, 0.75, [front, w - 1.5, 8], [front, w - 1.5, 6], [front, w - 4, 2],
      [front, w + 4, 2], [front, w + 1.5, 6], [front, w + 1.5, 8])

    const p = point([front / 2, 17, 12]), r = 11 * k
    const rim = new Path2D()
    rim.ellipse(p.x, p.y + k, r + k, r * 0.52, 0, 0, 2 * Math.PI)
    layer(rim, INK.glass, INK.rim)
    const dome = new Path2D()
    dome.ellipse(p.x, p.y, r, r, 0, Math.PI, Math.PI * 2)
    dome.ellipse(p.x, p.y, r, r * 0.46, 0, 0, Math.PI)
    layer(dome, INK.roof, INK.mark, 0.7)
    const ribs = new Path2D()
    for (const side of [-1, 1]) {
      ribs.moveTo(p.x, p.y - r)
      ribs.bezierCurveTo(p.x + side * r * 0.45, p.y - r * 0.98, p.x + side * r * 0.65, p.y - r * 0.1, p.x + side * r * 0.55, p.y + r * 0.38)
    }
    ribs.moveTo(p.x, p.y - r)
    ribs.lineTo(p.x, p.y + r * 0.46)
    ribs.moveTo(p.x + r * 0.95, p.y - r * 0.3)
    ribs.ellipse(p.x, p.y - r * 0.3, r * 0.95, r * 0.4, 0, 0, Math.PI)
    layer(ribs, '', INK.rim)
  }

  function command(): void {
    slab(0, 0, front, 36, 0, 9)
    door(8, 8)
    windows(3, 6, 2)
    slab(4, 7, front - 4, 29, 9, 11)
    face(INK.glass, [[4, 29, 11], [front - 4, 29, 11], [front - 4, 7, 11], [front - 2, 5, 18],
      [front - 2, 31, 18], [2, 31, 18]])
    for (const w of [14, 21, 29]) line(INK.rim, 0.7, [front - 4, w, 11], [front - 2, w + (w - 18) / 5.5, 18])
    line(INK.rim, 0.7, [front / 2, 29, 11], [front / 2, 31, 18])
    slab(1, 4, front - 1, 32, 18, 20)
    line(INK.metal, 1.8, [front / 2 - 3, 21, 20], [front / 2, 18, 28], [front / 2 + 3, 15, 20])

    const p = point([front / 2, 18, 31]), r = 10 * k
    const dish = new Path2D()
    dish.moveTo(p.x - 0.8 * r, p.y + 0.6 * r)
    dish.bezierCurveTo(p.x + 0.12 * r, p.y + 1.2 * r, p.x + 1.15 * r, p.y + 0.36 * r, p.x + 0.8 * r, p.y - 0.6 * r)
    layer(dish, INK.metal, INK.rim)
    const bowl = new Path2D()
    bowl.ellipse(p.x, p.y, r, r * 0.29, -Math.atan(0.75), 0, 2 * Math.PI)
    layer(bowl, INK.shade, INK.mark, 0.7)
    const feed = new Path2D()
    feed.moveTo(p.x, p.y)
    feed.lineTo(p.x - 0.48 * r, p.y - 0.64 * r)
    feed.arc(p.x - 0.48 * r, p.y - 0.64 * r, k, 0, Math.PI * 2)
    layer(feed, INK.mark, INK.mark, 0.8)
  }

  function shelter(): void {
    slab(0, 0, front, 36, 0, 7)
    windows(3, 5, 1)
    door(10, 6)
    slab(-1, -1, front + 1, 37, 7, 9)
    face(INK.wall, [[-1, 37, 9], [front + 1, 37, 9], [front - 3, 33, 11], [3, 33, 11]], INK.metal)
    face(INK.shade, [[front + 1, 37, 9], [front + 1, -1, 9], [front - 3, 3, 11], [front - 3, 33, 11]], INK.metal)
    face(INK.roof, [[3, 3, 11], [front - 3, 3, 11], [front - 3, 33, 11], [3, 33, 11]])
    const p = point([front / 2, 18, 11]), r = k * 8
    const cross = new Path2D()
    cross.ellipse(p.x, p.y, r, r / 2, 0, 0, Math.PI * 2)
    cross.moveTo(p.x - r * 0.6, p.y)
    cross.lineTo(p.x + r * 0.6, p.y)
    cross.moveTo(p.x, p.y - r * 0.32)
    cross.lineTo(p.x, p.y + r * 0.32)
    layer(cross, INK.shade, INK.mark, 0.8)
  }

  const designs = { visitorCenter: entrance, lab, yard: shed, station, control: command, shelter }
  designs[b.kind]()
  return (c: Ctx): void => {
    c.save()
    c.lineJoin = 'round'
    for (const { path, fill, stroke, width } of layers) {
      if (fill) {
        c.fillStyle = fill
        c.fill(path)
      }
      if (stroke) {
        c.strokeStyle = stroke
        c.lineWidth = width
        c.stroke(path)
      }
    }
    c.restore()
  }
}

/** What stands up from the ground, back to front, so nearer things cover farther ones. */
export interface Standing {
  readonly depth: number
  /** One can stand behind it; a tree one stands among. */
  readonly house?: boolean
  draw(c: Ctx): void
  /** The part of the screen it may cover. */
  box(v: Lens): { readonly x0: number; readonly y0: number; readonly x1: number; readonly y1: number }
}

/** The still ground, and the standing things apart, to be drawn among what moves. */
export function drawMap(park: FbPark, v: Lens, width: number, height: number, ratio: number, out: ReadonlySet<number>): { readonly canvas: HTMLCanvasElement; readonly standing: readonly Standing[] } {
  const g = groundOf(park)
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  const c = canvas.getContext('2d')!
  c.scale(ratio, ratio)
  c.fillStyle = LOOK.glass
  c.fillRect(0, 0, width, height)
  // Beyond the site the board goes on as an empty board: two sets of faint lines, on the ground's own slant.
  c.beginPath()
  const far = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: 0, y: height }, { x: width, y: height }].map((p) => onGround(v, p)), step = 2 * CELL_WORLD_METRES
  const [x0, x1, y0, y1] = [Math.min(...far.map((s) => s.x)), Math.max(...far.map((s) => s.x)), Math.min(...far.map((s) => s.y)), Math.max(...far.map((s) => s.y))]
  for (let x = Math.ceil(x0 / step) * step; x <= x1; x += step) { const a = onScreen(v, { x, y: y0 }), b = onScreen(v, { x, y: y1 }); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y) }
  for (let y = Math.ceil(y0 / step) * step; y <= y1; y += step) { const a = onScreen(v, { x: x0, y }), b = onScreen(v, { x: x1, y }); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y) }
  c.strokeStyle = INK.grid
  c.lineWidth = 1
  c.stroke()
  poly(c, v, square(0, 0, SITE_X, SITE_Y))
  c.fillStyle = LOOK.ground
  c.fill()
  c.save()
  c.clip()
  // Cell corners give a sense of distance.
  c.fillStyle = LOOK.speck
  for (let y = 1; y < SITE_Y / CELL_WORLD_METRES; y++) for (let x = 1; x < SITE_X / CELL_WORLD_METRES; x++) {
    const p = onScreen(v, { x: x * CELL_WORLD_METRES, y: y * CELL_WORLD_METRES })
    c.fillRect(p.x - 2, p.y, 4, 1)
    c.fillRect(p.x, p.y - 1, 1, 3)
  }
  river(c, v, park)
  for (const p of park.pens) {
    penFloor(c, v, xOf(p.corner) * CELL_WORLD_METRES, yOf(p.corner) * CELL_WORLD_METRES, sideOf(p) * CELL_WORLD_METRES)
  }
  for (const gr of [...park.grounds.map((q) => q.cells), ...park.plots.map((q) => squareCells(q.corner, q.side) ?? [])]) {
    const cells = new Set(gr)
    const inside = (i: number): boolean => cells.has(siteCell(i))
    strips(v, c, inside)
    c.fillStyle = INK.floor
    c.fill()
    edges(v, c, inside)
    c.strokeStyle = LOOK.dim
    c.lineWidth = 1
    c.stroke()
  }
  const standing: Standing[] = []
  const deep = (s: Spot): number => s.x + s.y
  /** `ground`: the square of ground it stands on, `tall` metres high. */
  const add = (s: Spot, ground: readonly Spot[], tall: number, draw: (c: Ctx) => void, house_ = false): void => {
    const low = ground.map((q) => onScreen(v, q)), high = ground.map((q) => onScreen(v, q, tall))
    const xs = low.map((q) => q.x), box = { x0: Math.min(...xs) - 1, x1: Math.max(...xs) + 1, y0: Math.min(...high.map((q) => q.y)) - 1, y1: Math.max(...low.map((q) => q.y)) + 1 }
    standing.push({ depth: deep(s), draw, box: () => box, house: house_ })
  }
  // Leave a gap at the keeper gate when the animal is out.
  for (const p of park.pens) {
    const s = sideOf(p) * CELL_WORLD_METRES, x = xOf(p.corner) * CELL_WORLD_METRES, y = yOf(p.corner) * CELL_WORLD_METRES
    const gate = penEnds(p).back
    const back = out.has(p.id) && gate >= 0 ? cellMiddle(gate) : null
    const corners = square(x, y, s)
    const tall = 5, n = Math.round(s / 8)
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % 4]!
      const top = new Path2D(), posts = new Path2D()
      let joined = false
      for (let j = 0; j <= n; j++) {
        const q = { x: a.x + (b.x - a.x) * j / n, y: a.y + (b.y - a.y) * j / n }
        if (back && Math.hypot(q.x - back.x, q.y - back.y) < CELL_WORLD_METRES * 0.72) {
          joined = false
          continue
        }
        const foot = onScreen(v, q), head = onScreen(v, q, tall), mid = (head.y + foot.y) / 2
        if (joined) {
          top.lineTo(head.x, head.y)
          posts.lineTo(head.x, mid)
        } else top.moveTo(head.x, head.y)
        posts.moveTo(foot.x, foot.y)
        posts.lineTo(head.x, head.y)
        posts.moveTo(head.x, mid)
        joined = true
      }
      const depth = i === 0 || i === 3 ? { x, y } : { x: x + s - 0.1, y: y + s - 0.1 }
      add(depth, [a, b], tall, (k) => {
        k.lineWidth = Math.max(0.85, v.k * 0.42)
        k.strokeStyle = INK.post
        k.stroke(posts)
        k.lineWidth = Math.max(1, v.k * 0.57)
        k.strokeStyle = INK.rail
        k.stroke(top)
      })
    })
  }
  const tall = { visitorCenter: 25, lab: 26, control: 42, station: 35, shelter: 11, yard: 16 }
  for (const b of park.buildings) {
    const x = xOf(b.corner) * CELL_WORLD_METRES + FINE, y = yOf(b.corner) * CELL_WORLD_METRES + FINE, s = 2 * CELL_WORLD_METRES - 2 * FINE
    add({ x: x + s * 0.72, y: y + s * 0.72 }, square(x - 2, y - 2, s + 4), tall[b.kind], house(v, b, x, y), true)
  }
  // The gondolas: a deck for each station, a stroke for each tower, and the cable over them, by itself, so that figures can pass beneath it.
  for (const l of park.lines ?? []) {
    const M = CELL_WORLD_METRES, rope = ropeOf(park, l)
    for (const p of l.posts) {
      const at = postAt(p), s = { x: at.x * M, y: at.y * M }, head = headM(park, p)
      if (p.what === 'station') { const x = s.x - M + FINE, y = s.y - M + FINE, side = 2 * M - 2 * FINE; add({ x: x + side * 0.72, y: y + side * 0.72 }, square(x, y, side), 9, (k) => block(k, v, x, y, side, side, 9)); continue }
      add(s, [s], head, (k) => {
        const a = onScreen(v, s), b = onScreen(v, s, head)
        k.strokeStyle = INK.rail
        k.lineWidth = Math.max(1, v.k * 0.9)
        k.beginPath(); k.moveTo(a.x, a.y); k.lineTo(b.x, b.y); k.moveTo(b.x - 4 * v.k, b.y); k.lineTo(b.x + 4 * v.k, b.y); k.stroke()
      })
    }
    for (const q of rope.spans) {
      const points = Array.from({ length: 9 }, (_, i) => ropeAt(rope, q.s + (q.long * i) / 8)), mid = points[4]!
      add({ x: mid.x * M, y: mid.y * M }, points.map((p) => ({ x: p.x * M, y: p.y * M })), Math.max(q.ha, q.hb), (k) => {
        k.strokeStyle = LOOK.dim
        k.lineWidth = Math.max(1, v.k * 0.3)
        k.beginPath()
        points.forEach((p, i) => { const o = onScreen(v, { x: p.x * M, y: p.y * M }, p.h); if (i) k.lineTo(o.x, o.y); else k.moveTo(o.x, o.y) })
        k.stroke()
      })
    }
  }
  // His coasters: the track over its posts, a mark at each, and the station; what a whole side of his zoo is made of, and what he knows his ground by. In pieces, for each has its own depth.
  for (const t of park.coasters ?? []) {
    const M = CELL_WORLD_METRES, run = runFor(t)
    if (!run) continue
    const side = 2 * M - 2 * FINE, sx = xOf(t.station.corner) * M + FINE, sy = yOf(t.station.corner) * M + FINE
    add({ x: sx + side * 0.72, y: sy + side * 0.72 }, square(sx, sy, side), 11, (k) => block(k, v, sx, sy, side, side, 11))
    for (const cell of postsOf(park, t)) {
      const s = cellMiddle(cell), near = run.points.reduce((a, p) => (Math.hypot(p.x * M - s.x, p.y * M - s.y) < Math.hypot(a.x * M - s.x, a.y * M - s.y) ? p : a), run.points[0]!), foot = { x: near.x * M, y: near.y * M }
      add(foot, [foot], near.h, (k) => {
        const a = onScreen(v, foot), b = onScreen(v, foot, near.h)
        k.strokeStyle = LOOK.dim
        k.lineWidth = Math.max(0.8, v.k * 0.4)
        k.beginPath(); k.moveTo(a.x - 1.6 * v.k, a.y); k.lineTo(b.x, b.y); k.lineTo(a.x + 1.6 * v.k, a.y); k.stroke()
      })
    }
    for (const q of run.pieces) {
      const points = run.points.slice(q.a, q.b + 1).filter((_, i, all) => i % 3 === 0 || i === all.length - 1), mid = points[points.length >> 1]!
      add({ x: mid.x * M, y: mid.y * M }, points.map((p) => ({ x: p.x * M, y: p.y * M })), Math.max(...points.map((p) => p.h)), (k) => {
        k.strokeStyle = INK.rail
        k.lineWidth = Math.max(1, v.k * 0.9)
        k.beginPath()
        points.forEach((p, i) => { const o = onScreen(v, { x: p.x * M, y: p.y * M }, p.h); if (i) k.lineTo(o.x, o.y); else k.moveTo(o.x, o.y) })
        k.stroke()
      })
    }
  }
  // His garden: beds as dots on the ground; what stands in it by its own shape, as low as it is.
  const kinds = kindOn(park.decor)
  c.fillStyle = LOOK.treeLine
  for (const p of park.decor ?? []) {
    const at = middleOf(p), s = { x: at.x, y: at.z }
    if (p.kind === 'flowers') { for (const [dx, dy] of [[-1.7, -1.7], [1.7, -1.5], [0, 0], [-1.6, 1.7], [1.7, 1.7]] as const) { const o = onScreen(v, { x: s.x + dx, y: s.y + dy }); c.fillRect(o.x - 0.7 * v.k, o.y - 0.45 * v.k, 1.4 * v.k, 0.9 * v.k) } continue }
    if (p.kind === 'trees' || p.kind === 'shade') { const size = p.kind === 'shade' ? 3 : 2.4; add(s, square(s.x - size, s.y - size, size * 2), size * 3.4, (k) => { k.lineWidth = Math.max(0.8, v.k * 0.35); tree(k, v, s, size) }); continue }
    for (const b of boxesOf(p, joinsOf(p, kinds))) {
      const box = [{ x: b.x0, y: b.z0 }, { x: b.x1, y: b.z0 }, { x: b.x1, y: b.z1 }, { x: b.x0, y: b.z1 }]
      add({ x: (b.x0 + b.x1) / 2, y: (b.z0 + b.z1) / 2 }, box, b.to, (k) => {
        k.lineWidth = Math.max(0.8, v.k * 0.35)
        k.strokeStyle = p.kind === 'hedge' || p.kind === 'topiary' ? LOOK.treeLine : LOOK.dim
        k.fillStyle = p.kind === 'hedge' || p.kind === 'topiary' ? LOOK.tree : LOOK.wall
        // The two sides that are seen, and the top.
        for (const [i, j] of [[3, 2], [2, 1]] as const) { poly(k, v, [{ ...box[i]!, up: b.from }, { ...box[j]!, up: b.from }, { ...box[j]!, up: b.to }, { ...box[i]!, up: b.to }]); k.fill(); k.stroke() }
        poly(k, v, box.map((q) => ({ ...q, up: b.to }))); k.fill(); k.stroke()
      })
    }
  }
  // The island's own: a heart's houses and the resorts stand up, a yard has its rail, a runway lies; the roads go over both.
  for (const p of park.stands ?? []) {
    const x = p.x * CELL_WORLD_METRES + FINE, y = p.y * CELL_WORLD_METRES + FINE, w = p.w * CELL_WORLD_METRES - 2 * FINE, h = p.d * CELL_WORLD_METRES - 2 * FINE
    if (p.highM < 0 || p.walls === 'open' || p.walls === 'rail') {
      poly(c, v, square(x, y, w, h))
      c.fillStyle = p.highM < 0 ? LOOK.glass : LOOK.path
      c.fill()
      c.strokeStyle = LOOK.dim
      c.lineWidth = 1
      c.stroke()
      continue
    }
    const tall = 9 + p.storeys * 3.5
    add({ x: x + w * 0.72, y: y + h * 0.72 }, square(x, y, w, h), tall, (k) => block(k, v, x, y, w, h, tall, true), true)
  }
  roads(c, v, g)
  c.restore()
  poly(c, v, square(0, 0, SITE_X, SITE_Y))
  c.strokeStyle = LOOK.edge
  c.lineWidth = 1.5
  c.stroke()

  // Rock and trees by their squares.
  const roll = createRng(park.mapSeed).fork('control:trees')
  for (let y = 0; y < FH; y++) for (let x = 0; x < FW; x++) {
    const i = y * FW + x
    if (g.kind[i] === GROUND.trees) {
      const s = { x: (x + 0.25 + roll.next() * 0.5) * FINE, y: (y + 0.25 + roll.next() * 0.5) * FINE }, size = 2.7 + roll.next() * 1.3
      add(s, square(s.x - size, s.y - size, size * 2), size * 3.4, (k) => { k.lineWidth = Math.max(0.8, v.k * 0.35); tree(k, v, s, size) })
    } else if (g.kind[i] === GROUND.rock && x % 2 === 0 && y % 2 === 0) {
      const s = { x: x * FINE, y: y * FINE }, tall = 4 + roll.next() * 9
      add({ x: s.x + FINE * 1.7, y: s.y + FINE * 1.7 }, square(s.x, s.y, FINE * 2), tall, (k) => {
        k.lineWidth = 1
        k.strokeStyle = LOOK.rockLine
        k.fillStyle = LOOK.rock
        const o = square(s.x, s.y, FINE * 2), m = { x: s.x + FINE * (0.6 + 0.8 * ((x * 7) % 5) / 5), y: s.y + FINE, up: tall }
        for (const [a, b] of [[3, 2], [2, 1]] as const) { poly(k, v, [o[a]!, o[b]!, m]); k.fill(); k.stroke() }
      })
    }
  }
  standing.sort((a, b) => a.depth - b.depth)
  for (const s of standing) {
    const b = s.box(v)
    if (b.x1 >= 0 && b.x0 < width && b.y1 >= 0 && b.y0 < height) s.draw(c)
  }
  return { canvas, standing }
}
