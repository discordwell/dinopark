// A piece of the kit photographed with no browser and no graphics card: its facets drawn flat in Node, in seconds, for whoever is cutting it.
// What the night's own light and grain do to it is not here: that is the game's (tools/look/own-ride.ts and the like).
//
//   import { shoot } from '../tools/look/cut-view.ts'
//   shoot('out.png', [mesh, ...], { eye: [4, 2, 6], at: [0, 1, 0], fov: 55, light: 'day' | 'night', width: 960, height: 600, lamps: [[x, y, z, power], ...] })
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { deflateSync } from 'node:zlib'
import { InstancedMesh, Matrix4, Mesh, Object3D, PerspectiveCamera, Vector3, type BufferAttribute } from 'three'

export interface View {
  readonly eye: readonly [number, number, number]
  readonly at: readonly [number, number, number]
  readonly fov?: number
  readonly light?: 'day' | 'night'
  readonly width?: number
  readonly height?: number
  /** Lamps in the night's picture: where, and how strong (1 lights a wall three metres off). */
  readonly lamps?: readonly (readonly [number, number, number, number])[]
  /** Light and ink run from corner to corner, by the corners' own normals and paint, as the game's shader has them; else every facet is flat and one ink. */
  readonly round?: boolean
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
  const { width = 960, height = 600, fov = 55, light = 'night', lamps = [], round = false } = view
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
  type Three = readonly [number, number, number]
  /** What falls on a place of a face that looks along `n`. */
  const lightOn = (n: Vector3, at: Vector3, glows: boolean): Three => {
    if (glows) return [1.15, 1.1, 0.95]
    if (light === 'day') { const s = 0.5 + 0.6 * Math.max(0, n.dot(sun)); return [s, s, s * 0.97] }
    const s = 0.1 + 0.16 * Math.max(0, n.dot(moon))
    let warm = 0
    for (const [x, y, z, power] of lamps) { const to = new Vector3(x, y, z).sub(at), d = to.length(); warm += (power * 3 * Math.max(0, n.dot(to.normalize()))) / (1 + d * d * 0.35) }
    return [s * 0.86 + warm, s * 1.02 + warm * 0.8, s * 1.12 + warm * 0.55]
  }
  /** `inks` and, `round`, `normals` a corner. */
  const facet = (p: readonly Vector3[], inks: readonly Three[], normals: readonly Vector3[] | null, glows: boolean): void => {
    n.copy(p[1]!).sub(p[0]!).cross(m.copy(p[2]!).sub(p[0]!)).normalize()
    const mid = new Vector3().add(p[0]!).add(p[1]!).add(p[2]!).divideScalar(3)
    // Every facet is seen from both sides: its normal is the one toward the eye.
    const faces = n.dot(new Vector3(...view.eye).sub(mid)) < 0 ? -1 : 1
    n.multiplyScalar(faces)
    const flat = lightOn(n, mid, glows), shown = p.map((q, i): Three => { const l = normals === null ? flat : lightOn(m.copy(normals[i]!).multiplyScalar(faces), q, glows), ink = normals === null ? inks[0]! : inks[i]!; return [ink[0] * l[0], ink[1] * l[1], ink[2] * l[2]] })
    // Into the eye's own space, cut at the near plane, and on to the picture.
    const e = p.map((q) => q.clone().applyMatrix4(toEye)), poly: { readonly at: Vector3; readonly c: Three }[] = []
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3, [q, r] = [e[i]!, e[j]!], [qi, ri] = [q.z < -0.05, r.z < -0.05]
      if (qi) poly.push({ at: q, c: shown[i]! })
      if (qi !== ri) { const k = (-0.05 - q.z) / (r.z - q.z); poly.push({ at: q.clone().lerp(r, k), c: [0, 1, 2].map((h) => shown[i]![h]! + (shown[j]![h]! - shown[i]![h]!) * k) as unknown as Three }) }
    }
    if (poly.length < 3) return
    const s = poly.map(({ at: q, c }) => { const w = -q.z, v = q.clone().applyMatrix4(clip); return { x: (v.x * 0.5 + 0.5) * W, y: (0.5 - v.y * 0.5) * H, k: 1 / w, c } })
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
        if (z >= depth[at]!) continue
        depth[at] = z
        const fog = light === 'night' ? Math.min(1, Math.max(0, (z - 6) / 26)) : 0
        for (let k = 0; k < 3; k++) colour[at * 3 + k] = Math.min(1.2, (u * t0.k * t0.c[k]! + v * t1.k * t1.c[k]! + w * t2.k * t2.c[k]!) * z) * (1 - fog) + sky[k]! * fog
      }
    }
  }
  for (const thing of things) {
    thing.updateMatrixWorld(true)
    thing.traverseVisible((o) => {
      if (!(o instanceof Mesh)) return
      const at = o.geometry.getAttribute('position') as BufferAttribute, paint = o.geometry.getAttribute('paint') as BufferAttribute | undefined, normal = round ? (o.geometry.getAttribute('normal') as BufferAttribute | undefined) : undefined
      const inkAt = (i: number): Three => (paint === undefined ? [0.7, 0.7, 0.7] : [Math.abs(paint.getX(i)), paint.getY(i), paint.getZ(i)])
      // Arms and legs are one mesh laid twice.
      const laid = o instanceof InstancedMesh ? Array.from({ length: o.count }, (_, k) => { const m = new Matrix4(); o.getMatrixAt(k, m); return m.premultiply(o.matrixWorld) }) : [o.matrixWorld]
      for (const world of laid) for (let i = 0; i + 2 < at.count; i += 3) {
        a.fromBufferAttribute(at, i).applyMatrix4(world); b.fromBufferAttribute(at, i + 1).applyMatrix4(world); c.fromBufferAttribute(at, i + 2).applyMatrix4(world)
        const surface = paint?.getW(i) ?? 0
        facet([a, b, c], normal === undefined ? [inkAt(i)] : [inkAt(i), inkAt(i + 1), inkAt(i + 2)], normal === undefined ? null : [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(normal, i + k).transformDirection(world)), surface === 5 || surface === 29 || surface === 60)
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
