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
}

// sRGB inks for the map face. The night print takes its linear samples
// straight to RGB555, so a dark navy on this canvas would print black.
const graphite = '#514a62',
  lead = '#4368b3',
  chalk = '#fffbed'
type Pen = CanvasRenderingContext2D
function trace(c: Pen, p: Path2D, colour: string, width: number, border = 1) {
  c.lineJoin = c.lineCap = 'round'
  c.strokeStyle = chalk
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
  const outer = radius + 26 / scale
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

export function pencilBearing(c: Pen, at: Projection, b: Bearing) {
  const { ring, fan, foot, centre, width, height } = bearingLines(at, b)
  c.save()
  const shade = new Path2D()
  for (const p of [...foot, ...fan.slice().reverse()]) shade.lineTo(...p)
  shade.closePath()
  c.fillStyle = '#5972a45c'
  c.fill(shade)
  c.save()
  c.clip(shade)
  // One run of short diagonal pencil strokes, stationary on the paper.
  c.beginPath()
  for (let i = -128; i < 192; i += 3) {
    c.moveTo(i, 122)
    c.lineTo(i + 88, 0)
  }
  c.lineWidth = 1.45
  c.strokeStyle = '#455c95aa'
  c.stroke()
  c.restore()
  const rays = new Path2D()
  rays.moveTo(...foot[0]!)
  for (const p of fan) rays.lineTo(...p)
  rays.lineTo(...foot.at(-1)!)
  trace(c, rays, lead, 1.9, 1.35)
  // A scuffed return stroke on the curved edge, as on the place rings.
  c.beginPath()
  for (const [x, y] of fan.slice(6, 39)) c.lineTo(x + 0.5, y + 0.7)
  c.strokeStyle = '#514a6297'
  c.lineWidth = 1
  c.stroke()
  const here = new Path2D()
  for (const p of ring) here.lineTo(...p)
  here.closePath()
  c.fillStyle = '#fff6d654'
  c.fill(here)
  trace(c, here, lead, 1.95, 1.2)
  if (height < 3.25) {
    // Keep the centre open under a blunt nib. Feather the allowance
    // down to zero where the actual projected ellipse is wide enough.
    const nib = new Path2D()
    const allowance = 1 - height / 3.25
    nib.ellipse(...centre, width + 3.4 * allowance, height + 1.94 * allowance, 0, 0, 2 * Math.PI)
    c.fillStyle = chalk
    c.fill(nib)
    trace(c, nib, lead, 2.18, 1.23)
  }
  c.restore()
}

export function pencilPlace(c: Pen, x: number, y: number, mark: 'go' | 'done' | 'ammo', size = 16) {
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
    path.quadraticCurveTo(1.2, -0.5, 6, 6.5)
    path.moveTo(6.1, -6.5)
    path.lineTo(-6.5, 5.5)
    trace(c, path, graphite, 2.35, 1.35)
  } else {
    path.moveTo(4.7, -6.3)
    path.bezierCurveTo(-4, -10, -11, -1, -6.4, 5)
    path.bezierCurveTo(-2, 10, 9, 5.4, 7, -2.5)
    path.quadraticCurveTo(4, -10, -4.4, -6.8)
    trace(c, path, graphite, 2.1, 1.3)
  }
  c.restore()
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
