// A piece of the kit photographed with no browser and no graphics card: its facets drawn flat in Node, in seconds, for whoever is cutting it.
// What the night's own light and grain do to it is not here: that is the game's (tools/look/own-ride.ts and the like).
//
//   import { shoot } from '../tools/look/cut-view.ts'
//   shoot('out.png', [mesh, ...], { eye: [4, 2, 6], at: [0, 1, 0], fov: 55, light: 'day' | 'night', width: 960, height: 600, lamps: [[x, y, z, power], ...] })
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { deflateSync } from 'node:zlib'
import { THROUGH } from '../../src/assets/looks/brochure/ink.ts'
import { InstancedMesh, Matrix4, Mesh, Object3D, PerspectiveCamera, Vector3, type BufferAttribute } from 'three'

export interface View {
  readonly eye: readonly [number, number, number]
  readonly at: readonly [number, number, number]
  readonly fov?: number
  readonly light?: 'day' | 'night'
  readonly width?: number
  readonly height?: number
  /** As the day's plan prints: from so far off that nothing gets smaller, its flat inks in their three values, every surface of ground in the colour given here by its number. `evening`: 0 by day, 1 when it is dark and what shines shines. */
  readonly plan?: { readonly half: number; readonly ground: ReadonlyMap<number, readonly [number, number, number]>; readonly evening: number }
  /** Lamps in the night's picture: where, and how strong (1 lights a wall three metres off). */
  readonly lamps?: readonly (readonly [number, number, number, number])[]
}

/** A PNG of `rgb`, three bytes a pixel. */
export function png(rgb: Uint8Array, width: number, height: number): Buffer {
  const table = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = (b: Buffer): number => { let c = 0xffffffff; for (const x of b) c = table[(c ^ x) & 255]! ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (kind: string, data: Buffer): Buffer => {
    const body = Buffer.concat([Buffer.from(kind, 'ascii'), data]), out = Buffer.alloc(body.length + 8)
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc(body), body.length + 4)
    return out
  }
  const head = Buffer.alloc(13)
  head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head[8] = 8; head[9] = 2
  const rows = Buffer.alloc((width * 3 + 1) * height)
  for (let y = 0; y < height; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * width * 3, width * 3).copy(rows, y * (width * 3 + 1) + 1)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0))])
}

export function shoot(file: string, things: readonly Object3D[], view: View): void {
  const { width = 960, height = 600 } = view, rgb = picture(things, view)
  mkdirSync(dirname(file) || '.', { recursive: true })
  writeFileSync(file, png(rgb, width, height))
}

/** Several pictures of one size on one sheet, `columns` to a row, a line between them. */
export function sheet(file: string, pictures: readonly Uint8Array[], width: number, height: number, columns: number): void {
  const [cols, rows] = [Math.min(columns, pictures.length), Math.ceil(pictures.length / columns)], [w, h] = [cols * (width + 2) - 2, rows * (height + 2) - 2]
  const all = new Uint8Array(w * h * 3).fill(120)
  pictures.forEach((rgb, i) => {
    const [x, y] = [(i % columns) * (width + 2), Math.floor(i / columns) * (height + 2)]
    for (let row = 0; row < height; row++) all.set(rgb.subarray(row * width * 3, (row + 1) * width * 3), ((y + row) * w + x) * 3)
  })
  mkdirSync(dirname(file) || '.', { recursive: true })
  writeFileSync(file, png(all, w, h))
}

/** The picture itself, three bytes a pixel. */
export function picture(things: readonly Object3D[], view: View): Uint8Array {
  const { width = 960, height = 600, light = 'night', lamps = [], plan } = view
  const off = Math.hypot(...view.eye.map((v, i) => v - view.at[i]!)), fov = plan ? (Math.atan(plan.half / off) * 360) / Math.PI : view.fov ?? 55
  const S = 2, W = width * S, H = height * S
  const camera = new PerspectiveCamera(fov, width / height, 0.05, 400)
  camera.position.set(...view.eye)
  camera.lookAt(...view.at)
  camera.updateMatrixWorld()
  const toEye = camera.matrixWorldInverse.clone(), clip = new Matrix4().copy(camera.projectionMatrix)
  const depth = new Float32Array(W * H).fill(Infinity), colour = new Float32Array(W * H * 3)
  const sky = light === 'day' ? [0.62, 0.76, 0.78] : [0.035, 0.05, 0.062]
  for (let i = 0; i < W * H; i++) colour.set(sky, i * 3)
  const sun = new Vector3(0.45, 0.8, 0.4).normalize(), moon = new Vector3(-0.5, 0.75, -0.45).normalize()
  const [a, b, c, n, m] = [new Vector3(), new Vector3(), new Vector3(), new Vector3(), new Vector3()]
  const PLAN_SUN = new Vector3(-0.49, 0.55, 0.71).normalize(), DUSK = [0.45, 0.52, 0.76] as const
  /** What is drawn now lies over all that was, whatever stands before it. */
  let over = false
  /** How much of its own ink what is drawn now has over what is behind it. */
  let much = 1
  const facet = (p: readonly Vector3[], ink: readonly [number, number, number], glows: boolean, lamp = false, mound = false): void => {
    n.copy(p[1]!).sub(p[0]!).cross(m.copy(p[2]!).sub(p[0]!)).normalize()
    const mid = new Vector3().add(p[0]!).add(p[1]!).add(p[2]!).divideScalar(3)
    // Every facet is seen from both sides: its normal is the one toward the eye.
    if (n.dot(new Vector3(...view.eye).sub(mid)) < 0) n.negate()
    let lit: readonly [number, number, number]
    if (plan) {
      const s = n.dot(PLAN_SUN) - 0.538, [r, g, b] = mound ? (s > 0 ? [1.21, 1.16, 1.03] : [0.5, 0.62, 0.68]).map((v) => 1 + (v - 1) * Math.min(1, s > 0 ? s / 0.4 : -s / 0.84)) as [number, number, number] : lamp || n.y > 0.77 ? [1, 1, 1] as const : n.dot(PLAN_SUN) > 0.24 ? [0.99, 0.98, 0.95] as const : [0.77, 0.84, 0.89] as const, w = DUSK.map((d) => 1 + (d - 1) * plan.evening)
      lit = [r * w[0]!, g * w[1]!, b * w[2]!]
    } else if (glows) lit = [1.15, 1.1, 0.95]
    else if (light === 'day') { const s = 0.5 + 0.6 * Math.max(0, n.dot(sun)); lit = [s, s, s * 0.97] }
    else {
      const s = 0.1 + 0.16 * Math.max(0, n.dot(moon))
      let warm = 0
      for (const [x, y, z, power] of lamps) { const to = new Vector3(x, y, z).sub(mid), d = to.length(); warm += (power * 3 * Math.max(0, n.dot(to.normalize()))) / (1 + d * d * 0.35) }
      lit = [s * 0.86 + warm, s * 1.02 + warm * 0.8, s * 1.12 + warm * 0.55]
    }
    // Into the eye's own space, cut at the near plane, and on to the picture.
    const e = p.map((q) => q.clone().applyMatrix4(toEye)), poly: Vector3[] = []
    for (let i = 0; i < 3; i++) {
      const [q, r] = [e[i]!, e[(i + 1) % 3]!], [qi, ri] = [q.z < -0.05, r.z < -0.05]
      if (qi) poly.push(q)
      if (qi !== ri) poly.push(q.clone().lerp(r, (-0.05 - q.z) / (r.z - q.z)))
    }
    if (poly.length < 3) return
    const s = poly.map((q) => { const w = -q.z, v = q.clone().applyMatrix4(clip); return { x: (v.x * 0.5 + 0.5) * W, y: (0.5 - v.y * 0.5) * H, k: 1 / w } })
    for (let i = 1; i + 1 < s.length; i++) {
      const [t0, t1, t2] = [s[0]!, s[i]!, s[i + 1]!], area = (t1.x - t0.x) * (t2.y - t0.y) - (t1.y - t0.y) * (t2.x - t0.x)
      if (Math.abs(area) < 1e-9) continue
      const [x0, x1] = [Math.max(0, Math.floor(Math.min(t0.x, t1.x, t2.x))), Math.min(W - 1, Math.ceil(Math.max(t0.x, t1.x, t2.x)))]
      const [y0, y1] = [Math.max(0, Math.floor(Math.min(t0.y, t1.y, t2.y))), Math.min(H - 1, Math.ceil(Math.max(t0.y, t1.y, t2.y)))]
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const [px, py] = [x + 0.5, y + 0.5]
        const u = ((t1.x - px) * (t2.y - py) - (t1.y - py) * (t2.x - px)) / area, v = ((t2.x - px) * (t0.y - py) - (t2.y - py) * (t0.x - px)) / area, w = 1 - u - v
        if (u < 0 || v < 0 || w < 0) continue
        const z = 1 / (u * t0.k + v * t1.k + w * t2.k), at = y * W + x
        if (!over && z >= depth[at]!) continue
        if (much === 1) depth[at] = over ? 0 : z
        const fog = light === 'night' ? Math.min(1, Math.max(0, (z - 6) / 26)) : 0
        for (let k = 0; k < 3; k++) colour[at * 3 + k] = colour[at * 3 + k]! * (1 - much) + much * (Math.min(1.2, ink[k]! * lit[k]!) * (1 - fog) + sky[k]! * fog)
      }
    }
  }
  const passOf = (o: Mesh): number => { const m = o.material as { depthTest?: boolean; depthWrite?: boolean; transparent?: boolean } | undefined; return m?.depthTest === false ? 2 : m?.transparent && m.depthWrite === false ? 1 : 0 }
  for (const pass of [0, 1, 2]) for (const thing of things) {
    over = pass === 2
    thing.updateMatrixWorld(true)
    thing.traverseVisible((o) => {
      if (!(o instanceof Mesh) || passOf(o) !== pass) return
      const at = o.geometry.getAttribute('position') as BufferAttribute, paint = o.geometry.getAttribute('paint') as BufferAttribute | undefined
      // Arms and legs are one mesh laid twice.
      const laid = o instanceof InstancedMesh ? Array.from({ length: o.count }, (_, k) => { const m = new Matrix4(); o.getMatrixAt(k, m); return m.premultiply(o.matrixWorld) }) : [o.matrixWorld]
      for (const world of laid) for (let i = 0; i + 2 < at.count; i += 3) {
        a.fromBufferAttribute(at, i).applyMatrix4(world); b.fromBufferAttribute(at, i + 1).applyMatrix4(world); c.fromBufferAttribute(at, i + 2).applyMatrix4(world)
        const ink = paint === undefined ? [0.7, 0.7, 0.7] as const : [Math.abs(paint.getX(i)), paint.getY(i), paint.getZ(i)] as const
        const surface = paint?.getW(i) ?? 0
        much = pass === 1 ? THROUGH[surface] ?? 1 : 1
        if (plan) {
          // A print is a picture's: not here.
          if (surface === 1 || surface === 7 || surface === 12) continue
          const lamp = surface === 57
          facet([a, b, c], lamp && plan.evening > 0.5 ? [2.2, 1.6, 0.6] : plan.ground.get(surface) ?? ink, false, lamp, surface === 96)
        } else facet([a, b, c], ink, surface === 5 || surface === 29 || surface === 60)
      }
    })
  }
  const rgb = new Uint8Array(width * height * 3)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) for (let k = 0; k < 3; k++) {
    let sum = 0
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) sum += colour[((y * S + j) * W + x * S + i) * 3 + k]!
    rgb[(y * width + x) * 3 + k] = Math.round(255 * Math.min(1, sum / (S * S)) ** (light === 'night' ? 0.72 : 0.95))
  }
  return rgb
}
