// Work on the final 192 × 122 paper. The caller supplies its affine crop,
// in paper pixels for world metres. Neither north nor screen yaw is assumed.
type Pair = readonly [number, number]
export type Projection = (x: number, z: number) => Pair
export type Bearing = {
  x: number
  z: number
  yaw: number // estimated heading, radians in the game's +Y convention
  radius: number // metres
  halfAngle: number // degrees
  sure?: number // 0 searching, 1 settled. Omit to read pressure from the estimates.
  reach?: number // paper pixels the fan runs past the ring; omit for the paper's 26
}

// sRGB inks for the map face. The night print takes its linear samples
// straight to RGB555, so a dark navy on this canvas would print black.
const graphite = '#514a62',
  lead = '#334f86',
  chalk = '#fffbed'
type Pen = CanvasRenderingContext2D
/** The pencil's two inks: its lead and the paper halo round each stroke. */
export type Inks = { readonly lead: string; readonly chalk: string }
function trace(c: Pen, p: Path2D, colour: string, width: number, border = 1, halo = chalk) {
  c.lineJoin = c.lineCap = 'round'
  c.strokeStyle = halo
  c.lineWidth = width + 2 * border
  c.stroke(p)
  c.lineWidth = width
  c.strokeStyle = colour
  c.stroke(p)
}

export function bearingLines(at: Projection, b: Bearing) {
  const { x, z, yaw, radius, halfAngle } = b
  const [u, v] = at(x, z),
    [e, f] = at(x + 1, z),
    [g, h] = at(x, z + 1)
  const scale = Math.hypot(e - u, g - u)
  // Extend the sector by the same distance in every direction on the
  // ground. No centre tick, no spoke along the true or estimated heading.
  const outer = radius + (b.reach ?? 26) / scale
  const point = (r: number, a: number) => at(x - r * Math.sin(a), z - r * Math.cos(a))
  const arc = (r: number, angle: number, n: number) => {
    const alpha = (angle * Math.PI) / 180
    return Array.from({ length: n + 1 }, (_, i) => point(r, yaw + alpha * ((2 * i) / n - 1)))
  }
  return {
    centre: [u, v] as Pair,
    ring: arc(radius, 180, 64),
    fan: arc(outer, halfAngle, 48),
    foot: arc(radius, halfAngle, 48),
    width: radius * scale,
    height: radius * Math.hypot(f - v, h - v),
  }
}

const unit = (x: number) => Math.max(0, Math.min(1, x))

/** How sure the hand is, 0 searching to 1 settled, from the circle's radius (metres) and the fan's half angle (degrees). */
export const bearingSure = (radius: number, halfAngle: number): number => unit(1 - Math.max((radius - 3) / 57, (halfAngle - 8) / 82))

// Both passes follow the same ground trace. Keep the skips in the lead
// fixed on a still sheet. A new random wobble each frame looks like static.
function sketch(c: Pen, line: Pair[], sure: number, closed = false, inks: Inks = { lead, chalk }) {
  const loose = 1 - sure
  c.save()
  for (const second of [true, false]) {
    if (second && !loose) continue
    const path = new Path2D()
    const pressure = second ? .57 * loose : .87 + .13 * sure
    const drift = second ? 1.68 : .39 * loose
    for (const [i, [x, y]] of line.entries()) {
      const a = i * Math.PI * 2 / (line.length - 1)
      path.lineTo(x + drift * Math.sin(3 * a + .4), y + drift * Math.cos(2 * a + .9))
    }
    if (closed) path.closePath()
    c.globalAlpha = pressure
    c.setLineDash(second ? [5, 7, 10, 10] : loose ? [14, 4.2 * loose, 9, 3.6 * loose] : [])
    trace(c, path, inks.lead, second ? .93 : 1.52 + .56 * sure, second ? .3 : 1.27, inks.chalk)
  }
  c.restore()
}

// Edited by look (round thirty-two, R194's round: a step-mode player's "the 'about here' sticker shows a plain circle,
// but no plain circle was drawn on the map"): `fan` false draws the ring alone, and `inks` the strokes' two inks, so the
// lesson's margin draws the paper's own mark (src/game/fp/lesson.ts).
export function pencilBearing(c: Pen, at: Projection, b: Bearing, fan = true, inks: Inks = { lead, chalk }) {
  const sure = unit(b.sure ?? bearingSure(b.radius, b.halfAngle))
  const strokes = bearingStrokes(at, b)
  if (fan) sketch(c, strokes.fan, sure, false, inks)
  sketch(c, strokes.ring, sure, true, inks)
}

// Edited by way (the map's night's fix round, R201, ruling H: the paper's printed names never cover the player's facing
// mark): the strokes pencilBearing draws are worked out once (`bearingStrokes`), so `bearingInk` says where its lead lies.
function bearingStrokes(at: Projection, b: Bearing): { readonly fan: Pair[]; readonly ring: Pair[] } {
  const { x, z } = b
  const [u, v] = at(x, z)
  const [e, f] = at(x + 1, z), [g, h] = at(x, z + 1)
  const scale = Math.min(Math.hypot(e - u, g - u), Math.hypot(f - v, h - v))
  // Widen the whole inner boundary before tracing either stroke. A second
  // tiny ellipse inside it would locate a centre the player doesn't know.
  const { ring, fan: wedge, foot } = bearingLines(at, { ...b, radius: Math.max(b.radius, 4 / scale) })
  // Lift the pencil at the rim. No radius through the open ring, even
  // when the two edges are only a couple of print pixels apart.
  const start = (i: number): Pair => {
    const [a, b] = foot.at(i)!, [x, y] = wedge.at(i)!
    const t = Math.min(.3, 3.4 / Math.hypot(x - a, y - b))
    return [a + (x - a) * t, b + (y - b) * t]
  }
  return { fan: [start(0), ...wedge, start(-1)], ring }
}

/** Where pencilBearing's lead lies on the paper, the fan and the ring: points along each stroke at most a pixel apart. */
export function bearingInk(at: Projection, b: Bearing): Pair[] {
  const { fan, ring } = bearingStrokes(at, b)
  const along = (line: readonly Pair[]): Pair[] => line.flatMap(([x, y], i) => {
    const [px, py] = i === 0 ? [x, y] : line[i - 1]!
    const n = Math.max(1, Math.ceil(Math.hypot(x - px, y - py)))
    return Array.from({ length: i === 0 ? 1 : n }, (_, k): Pair => (i === 0 ? [x, y] : [px + ((x - px) * (k + 1)) / n, py + ((y - py) * (k + 1)) / n]))
  })
  return [...along(fan), ...along([...ring, ring[0]!])]
}

// Draw from the upper right, crossing the first stroke on the way
// back. Seek a partial lap directly, keeping the finished ink still.
function lap(path: Path2D, drawn: number) {
  const end = 64 * drawn
  for (let i = 0; i <= Math.ceil(end); i++) {
    const a = -.82 - 7.68 * Math.min(i, end) / 64
    const x = 7.34 * Math.cos(a) + .38 * Math.sin(2.8 * a)
    path.lineTo(x, 6.68 * Math.sin(a) - .21 * x + .82 * Math.sin(a * .57))
  }
}

export function pencilPlace(c: Pen, x: number, y: number, mark: 'go' | 'done' | 'ammo', size = 16, drawn = 1) {
  const t = unit(drawn)
  if (!t) return
  c.save()
  c.translate(x, y)
  c.scale(size / 16, size / 16)
  const path = new Path2D()
  if (mark === 'ammo') {
    c.rotate(-0.18)
    for (const i of [-2.8, 2.8]) {
      path.moveTo(i - 1.35, 4.3)
      path.lineTo(i - 1.35, -2.3)
      path.lineTo(i, i > 0 ? -4.55 : -5.95)
      path.lineTo(i + 1.4, -2.3)
      path.lineTo(i + 1.4, 4.3)
      path.closePath()
      path.moveTo(i - 1.35, -1.32)
      path.lineTo(i + 1.35, -1.32)
      path.moveTo(i - 1.9, 4.4)
      path.lineTo(i + 1.95, 4.4)
    }
    c.fillStyle = chalk
    c.fill(path)
    trace(c, path, graphite, 1.36, 1.4)
  } else if (mark === 'done') {
    path.moveTo(-6, -5)
    const down = unit(2 * t), across = unit(2 * t - 1)
    path.lineTo(-6 + 12 * down, -5 + 11.5 * down)
    if (across) {
      path.moveTo(6.1, -6.5)
      path.lineTo(6.1 - 12.6 * across, -6.5 + 12 * across)
    }
    trace(c, path, graphite, 2.35, 1.35)
  } else {
    lap(path, t)
    trace(c, path, graphite, 2.1, 1.3)
  }
  c.restore()
}

// Edited by look (round thirty-one, step 5; way's hand, .audit/w2/hand2 frames 003 and 006: "nothing on the two rings
// tells the airfield from the town except the tiny drawing inside each"): a wordless pencil sign beside a ring, drawn as
// the ring is, `size` sheet pixels across: an aeroplane for the airfield, a house for the town.
export function pencilSign(c: Pen, x: number, y: number, kind: 'air' | 'town', size = 12, drawn = 1) {
  if (unit(drawn) < 1) return
  c.save()
  c.translate(x, y)
  c.scale(size / 16, size / 16)
  const path = new Path2D()
  if (kind === 'air') {
    path.moveTo(0, -7)
    path.lineTo(0, 6.5)
    path.moveTo(-7.5, 1.2)
    path.lineTo(0, -1.6)
    path.lineTo(7.5, 1.2)
    path.moveTo(-3, 6.5)
    path.lineTo(3, 6.5)
  } else {
    path.moveTo(-6, 6.5)
    path.lineTo(-6, -0.5)
    path.lineTo(0, -6.5)
    path.lineTo(6, -0.5)
    path.lineTo(6, 6.5)
    path.closePath()
    path.moveTo(-1.6, 6.5)
    path.lineTo(-1.6, 2)
    path.lineTo(1.6, 2)
    path.lineTo(1.6, 6.5)
  }
  trace(c, path, graphite, 2.2, 1.3)
  c.restore()
}

/** Wordless margin scraps for the lesson HUD, side in display pixels. */
export function pencilMargin(kind: 'circle' | 'fan', size = 22) {
  const marks = kind === 'circle'
    ? 'M15 5 C10 2 2 6 2 11 S15 17 17 11 Q20 4 10 5'
    : 'M7 9 Q9 6 11 2 Q17 3 18 10 L12 12 M8 13 C4 11 1 13 2 16 S10 18 10 15 Q10 13 6 13'
  const twice = kind === 'circle' ? 'M3 14 Q6 18 13 15 M8 4 Q16 1 18 8' : 'M9 8 L12 2 M14 3 Q19 5 18 10'
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 20 20">
    <path fill="${chalk}" d="M0 1 L19 0 L20 19 L1 20 Z"/>
    <g fill="none" stroke="${lead}" stroke-linecap="round" stroke-linejoin="round">
      <path d="${twice}" opacity=".55" stroke-width=".85"/>
      <path d="${marks}" stroke-width="1.6"/>
    </g></svg>`
}

/** Folded leaflet and M key. Native pixels, top left, 37 × 20. */
export function foldedMap(c: Pen, x: number, y: number) {
  c.save()
  c.translate(x, y)
  const dark = '#0a191f'
  for (const outline of [true, false])
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 7; j++) {
        const u = 1 + i * 7 + j,
          v = 1 + Math.round((i % 2 ? 6 - j : j) * 0.5)
        if (outline) {
          c.fillStyle = dark
          c.fillRect(u - 1, v - 1, 3, 17)
          continue
        }
        c.fillStyle = [chalk, '#cebb89', chalk][i]!
        c.fillRect(u, v, 1, 15)
        c.fillStyle = i === 1 ? '#579a70' : '#86cc73'
        c.fillRect(u, v + 3, 1, 9)
        c.fillStyle = '#16748b'
        c.fillRect(u, v + Math.round(7 + 2 * Math.cos(u * 0.4)), 1, 2)
      }
    }
  c.fillStyle = dark
  c.fillRect(23, 3, 14, 15)
  c.fillStyle = chalk
  c.fillRect(24, 4, 12, 11)
  c.fillStyle = dark
  for (const s of [-1, 1]) {
    c.fillRect(29 + s * 3, 6, 2, 7)
    c.fillRect(29 + s, 7, 2, 2)
  }
  c.fillRect(29, 9, 2, 2)
  c.restore()
}
