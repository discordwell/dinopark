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
  reach?: number // paper pixels deep the fan's band runs; omit for the paper's (MARK.reach)
}

// sRGB inks for the map face. The night print takes its linear samples
// straight to RGB555, so a dark navy on this canvas would print black.
const graphite = '#514a62',
  lead = '#334f86',
  chalk = '#fffbed',
  // Edited by look (map night round three, R205): your mark's own blue, a ballpoint's, that prints a clear mid blue
  // (#2050d0, as the night print takes the canvas's samples as linear) where the lead printed a navy near the rings' black.
  ballpoint = '#6398e9'
/**
 * Your mark's ink (pencilBearing's), and a light wash of it that the night prints a clear light blue (#6695ff: the print
 * takes these samples as linear), dark print reading over it: inside a name's plate the paper draws your mark so
 * (map night round five).
 */
export const MARK_INK = ballpoint
export const MARK_TINT = '#a8c8ff'
type Pen = CanvasRenderingContext2D
/** The pencil's two inks: its lead and the paper halo round each stroke. */
export type Inks = { readonly lead: string; readonly chalk: string }
function trace(c: Pen, p: Path2D, colour: string, width: number, border = 1, halo = chalk) {
  c.lineJoin = c.lineCap = 'round'
  if (border > 0) {
    c.strokeStyle = halo
    c.lineWidth = width + 2 * border
    c.stroke(p)
  }
  c.lineWidth = width
  c.strokeStyle = colour
  c.stroke(p)
}

const unit = (x: number) => Math.max(0, Math.min(1, x))

/** How sure the hand is, 0 searching to 1 settled, from the circle's radius (metres) and the fan's half angle (degrees). */
export const bearingSure = (radius: number, halfAngle: number): number => unit(1 - Math.max((radius - 3) / 57, (halfAngle - 8) / 82))

// Edited by look (map night round three, the coordinating session's ruling L, R205; night-step-31 to -33: "For the first
// minute I could not tell which mark was mine", "Old pencil loops stayed on the map. The tail became a lasso or a wedge",
// "The two map marks merged into one shape ... I could not tell which part was me or which way the arrow pointed"): your
// mark is shaded, not a loop, and in its own blue. Its place, the circle, is shaded with strokes across it inside one firm
// edge, the paper's picture between them (no ring on the paper is shaded); its facing, the fan, is a solid band `reach`
// paper pixels deep, a little out from that edge and across the fan's angle, so the two never run together and a fan of
// 90 degrees is a crescent on one side, not a second loop. One pass each: nothing on the paper looks like an older
// stroke. The hand's pressure (`sure`) darkens the shading as the mark tightens. `parts` draws the circle alone or the fan alone (the held paper lays its rings between them), and `inks` the
// two inks, so the lesson's margin draws the paper's own mark (src/game/fp/lesson.ts).
export function pencilBearing(c: Pen, at: Projection, b: Bearing, parts: 'both' | 'circle' | 'fan' = 'both', inks: Inks = { lead: ballpoint, chalk }) {
  const sure = unit(b.sure ?? bearingSure(b.radius, b.halfAngle))
  const { disc, beam } = bearingShapes(at, b)
  const path = (line: readonly Pair[]) => {
    const p = new Path2D()
    for (const [x, y] of line) p.lineTo(x, y)
    p.closePath()
    return p
  }
  c.save()
  c.lineJoin = c.lineCap = 'round'
  if (parts !== 'circle') {
    // A paper halo round the band, so it stands off the busy picture under it.
    const band = path(beam)
    c.strokeStyle = inks.chalk
    c.lineWidth = MARK.halo * 2
    c.stroke(band)
    c.fillStyle = inks.lead
    c.globalAlpha = MARK.band
    c.fill(band)
    c.globalAlpha = 1
  }
  if (parts !== 'fan') {
    // The circle shaded with the lead in strokes across it, the paper's picture between them, inside one firm edge.
    const round = path(disc)
    // Edited by look (map night round four, the coordinating session's ruling Q, R210: on the river the mark was blue on
    // blue, under a ring's cross it all but vanished): the edge's paper halo, as the band's, so it stands off water, lead
    // and print alike.
    c.strokeStyle = inks.chalk
    c.lineWidth = MARK.edge + 2 * MARK.ringHalo
    c.stroke(round)
    c.save()
    c.clip(round)
    const xs = disc.map(([x]) => x), ys = disc.map(([, y]) => y)
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const strokes = new Path2D()
    for (let k = x0 - (y1 - y0); k <= x1; k += MARK.hatch) {
      strokes.moveTo(k, y1 + 1)
      strokes.lineTo(k + (y1 - y0) + 2, y0 - 1)
    }
    c.strokeStyle = inks.lead
    c.globalAlpha = MARK.wash[0] + (MARK.wash[1] - MARK.wash[0]) * sure
    c.lineWidth = MARK.hatchWidth
    c.stroke(strokes)
    c.restore()
    c.strokeStyle = inks.lead
    c.lineWidth = MARK.edge
    c.stroke(round)
  }
  c.restore()
}

/**
 * Your mark's sizes in paper pixels: the circle's edge `edge` wide with a paper halo `ringHalo` each side (R210), the
 * band's paper halo `halo` each side; its wash's
 * strength from loose to sure; the circle never less than `least` across its half height (so a tight circle is still a
 * shape, not a dot); the fan's band `gap` out from the edge, `reach` deep from its widest (90 degrees each side) to its
 * narrowest, at least `tip` across its far end, and `band` strong.
 */
const MARK = { edge: 1.25, halo: 0.75, ringHalo: 1, wash: [0.7, 1], hatch: 2.5, hatchWidth: 0.9, least: 3, gap: 1.5, reach: [4, 6], tip: 4, band: 0.9 } as const
const minus = ([ax, ay]: Pair, [bx, by]: Pair): Pair => [ax - bx, ay - by]

// Edited by look (map night round three, R205): the circle's and the fan's outlines on the paper, worked out once, as
// ground distances through the caller's crop: the circle (`disc`) at its radius, the fan's band (`beam`) on the ground's
// rays across the fan's angle, and its two side `edges`, each from its inner corner to its outer.
export function bearingShapes(at: Projection, b: Bearing): { readonly centre: Pair; readonly disc: Pair[]; readonly beam: Pair[]; readonly edges: readonly [readonly [Pair, Pair], readonly [Pair, Pair]] } {
  const { x, z, yaw } = b
  const centre = at(x, z)
  const [u, v] = centre
  const [, f] = at(x + 1, z), [, h] = at(x, z + 1)
  // The circle's half height on the paper is its smallest reach: no less than MARK.least, so the truth stays inside.
  const tall = Math.hypot(f - v, h - v)
  const radius = Math.max(b.radius, MARK.least / Math.max(tall, 1e-9))
  const point = (r: number, a: number): Pair => at(x - r * Math.sin(a), z - r * Math.cos(a))
  const disc = Array.from({ length: 65 }, (_, i) => point(radius, (i * Math.PI) / 32))
  // A narrow fan reaches further and a wide one less, so a sure facing points and a loose one hugs the circle; never so
  // narrow that its far end is under MARK.tip across (vaguer than the rules, never wrong).
  const narrow = 1 - Math.min(90, b.halfAngle) / 90
  const deep = b.reach ?? MARK.reach[0] + (MARK.reach[1] - MARK.reach[0]) * narrow
  const across = Math.hypot(...minus(point(radius, yaw), centre)) + MARK.gap + deep
  const half = Math.max((Math.min(180, b.halfAngle) * Math.PI) / 180, Math.asin(Math.min(1, MARK.tip / 2 / across)))
  const n = Math.max(2, Math.ceil((half * 180) / Math.PI / 4))
  // Out from the circle's edge along the line from its middle, which on the paper is the same ground ray.
  const band = Array.from({ length: n + 1 }, (_, i) => {
    const [px, py] = point(radius, yaw + half * ((2 * i) / n - 1))
    const d = Math.hypot(px - u, py - v) || 1
    const [dx, dy] = [(px - u) / d, (py - v) / d]
    return [[px + dx * MARK.gap, py + dy * MARK.gap], [px + dx * (MARK.gap + deep), py + dy * (MARK.gap + deep)]] as const
  })
  const beam: Pair[] = [...band.map(([inner]) => inner), ...band.map(([, outer]) => outer).reverse()]
  return { centre, disc, beam, edges: [band[0]!, band.at(-1)!] }
}

// Draw from the upper right, crossing the first stroke on the way
// back. Seek a partial lap directly, keeping the finished ink still.
function lap(path: Path2D, drawn: number, place = (x: number, y: number): Pair => [x, y]) {
  const end = 64 * drawn
  for (let i = 0; i <= Math.ceil(end); i++) {
    const a = -.82 - 7.68 * Math.min(i, end) / 64
    const x = 7.34 * Math.cos(a) + .38 * Math.sin(2.8 * a)
    path.lineTo(...place(x, 6.68 * Math.sin(a) - .21 * x + .82 * Math.sin(a * .57)))
  }
}

// Edited by look (map night round three, the coordinating session's ruling J, R203: a ring no wider on the ground than
// sight reaches): the same ring and cross as pencilPlace's, the hand's lap stretched to `oval`, the ring's half width and
// half height in paper pixels as the ground's circle lies on the paper, in a lead `RING.lead` wide with its paper halo
// `RING.halo` each side, finer than pencilPlace's, since the ring is smaller than its 16 pixels. Edited by look (map night
// round five): `halo` 0 draws the lead alone, as the paper does again over your mark.
export const RING = { lead: 1.35, halo: 1 } as const
export function pencilRing(c: Pen, x: number, y: number, oval: Pair, mark: 'go' | 'done', drawn = 1, halo: number = RING.halo) {
  const t = unit(drawn)
  if (!t) return
  const place = (px: number, py: number): Pair => [x + (px * oval[0]) / 7.34, y + (py * oval[1]) / 6.68]
  const path = new Path2D()
  if (mark === 'done') {
    const down = unit(2 * t), across = unit(2 * t - 1)
    path.moveTo(...place(-7.4, -6.2))
    path.lineTo(...place(-7.4 + 14.8 * down, -6.2 + 13.6 * down))
    if (across) {
      path.moveTo(...place(7.6, -7.4))
      path.lineTo(...place(7.6 - 15.4 * across, -7.4 + 14.2 * across))
    }
  } else lap(path, t, place)
  trace(c, path, graphite, RING.lead, halo)
}

/**
 * home/rooms, 2026-12-22 (R234): the same hand going once round a place whose shape it follows: a closed loop through the middles of
 * `points`' sides, rounded at the points, begun at its upper right and run a little past where it began; `drawn` of it.
 */
export function pencilLoop(c: Pen, points: readonly Pair[], drawn = 1, halo: number = RING.halo) {
  const t = unit(drawn)
  if (!t || points.length < 3) return
  const from = points.reduce((best, p, i) => (p[0] - p[1] > points[best]![0] - points[best]![1] ? i : best), 0)
  const n = points.length
  const mid = (i: number): Pair => {
    const [a, b] = [points[(from + i) % n]!, points[(from + i + 1) % n]!]
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  }
  const way: Pair[] = []
  const steps = 8
  for (let i = 0; i <= n; i++) {
    const [p, q, r] = [mid(i), points[(from + i + 1) % n]!, mid(i + 1)]
    for (let k = 0; k < steps; k++) {
      const u = k / steps
      // The hand wavers a third of a pixel, and closes a little outside where it began.
      const off = 0.35 * Math.sin(1.7 * (i * steps + k)) + (i === n ? 1.1 : 0)
      way.push([(1 - u) ** 2 * p[0] + 2 * u * (1 - u) * q[0] + u * u * r[0] + off * 0.7, (1 - u) ** 2 * p[1] + 2 * u * (1 - u) * q[1] + u * u * r[1] - off])
    }
  }
  const path = new Path2D()
  const end = t * (way.length - steps / 2)
  for (let k = 0; k <= end; k++) path.lineTo(...way[Math.min(way.length - 1, k)]!)
  trace(c, path, graphite, RING.lead, halo)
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
