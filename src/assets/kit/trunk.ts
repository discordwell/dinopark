import * as T from 'three'
import type { AnimalRig, Ring, Weight } from './animal.ts'

type Pigment = string | ((p: T.Vector3) => T.Color)
export interface Socket {
  side: number
  span: [number, number]
  /** Descending transverse muscle sections, starting below the body centre. */
  rings: Ring[]
  centerX: (height: number) => number
  pigment: Pigment
  weight: Weight
}

/** Cut paired sockets into the rib loft. Each socket perimeter is also the first
 * ring of its limb, so deformation, pigment and averaged normals meet at shared vertices. */
export function trunk(rig: AnimalRig, ribs: Ring[], spine: Weight, hide: Pigment, sides: number, steps: number) {
  const sockets: Socket[] = []
  function build() {
    const positions: number[] = [],
      uv: number[] = [],
      indices: number[] = []
    const weights: ReturnType<Weight>[] = [],
      colors: T.Color[] = []
    function vertex(x: number, y: number, z: number, weight: Weight, pigment: Pigment, u: number, v: number) {
      const p = new T.Vector3(x, y, z)
      positions.push(x, y, z)
      uv.push(u, v)
      weights.push(weight(p))
      colors.push(typeof pigment === 'string' ? new T.Color(pigment) : pigment(p))
      return weights.length - 1
    }
    const curve = (offset: 0 | 2) =>
      new T.CatmullRomCurve3(
        ribs.map((r) => new T.Vector3(r[offset], r[offset + 1], 0)),
        false,
        'catmullrom',
        0.38,
      )
    const center = curve(0),
      radii = curve(2)
    const rows = (ribs.length - 1) * steps
    const sections = Array.from({ length: rows + 1 }, (_, j) => center.getPoint(j / rows))
    const nearest = (z: number) =>
      sections.reduce((best, v, j) => (Math.abs(v.x - z) < Math.abs(sections[best]!.x - z) ? j : best), 0)
    const wrap = (i: number) => (i + sides) % sides
    const id = (j: number, i: number) => j * sides + wrap(i)
    const holes = sockets.map((socket) => {
      const low = -Math.round(sides * 0.151),
        high = Math.round(sides * 0.118)
      const a = socket.side > 0 ? low : sides / 2 - high
      const b = socket.side > 0 ? high : sides / 2 - low
      return { socket, a, b, start: nearest(socket.span[0]), end: nearest(socket.span[1]) }
    })
    for (let j = 0; j <= rows; j++) {
      const { x: z, y } = sections[j]!,
        radius = radii.getPoint(j / rows)
      for (let i = 0; i < sides; i++) {
        const angle = (2 * Math.PI * i) / sides
        vertex(Math.cos(angle) * radius.x, y + Math.sin(angle) * radius.y, z, spine, hide, i / sides, j / steps / 4)
        const open = holes.some((h) => j >= h.start && j < h.end && wrap(i - h.a) < h.b - h.a)
        if (j < rows && !open)
          indices.push(id(j, i), id(j, i + 1), id(j + 1, i), id(j, i + 1), id(j + 1, i + 1), id(j + 1, i))
      }
    }
    const fair = new Set<number>()
    for (const { socket, a, b, start, end } of holes) {
      const perimeter: [number, number][] = []
      for (let i = a; i < b; i++) perimeter.push([start, i])
      for (let j = start; j < end; j++) perimeter.push([j, b])
      for (let i = b; i > a; i--) perimeter.push([end, i])
      for (let j = end; j > start; j--) perimeter.push([j, a])
      let previous = perimeter.map(([j, i]) => id(j, i))
      previous.forEach((i) => fair.add(i))
      // Traversal on either side goes from medial to lateral at the tailward end.
      const angles = perimeter.map(([j, i]) =>
        Math.atan2((2 * (j - start)) / (end - start) - 1, (2 * (i - a)) / (b - a) - 1),
      )
      for (const [k, [y, z, rx, rz]] of socket.rings.entries()) {
        // Turn each ellipse across the muscle axis. Horizontal slices alone form
        // a sharp shelf where the shin folds back across the thigh.
        const above = socket.rings[Math.max(0, k - 1)]!
        const below = socket.rings[Math.min(k + 1, socket.rings.length - 1)]!
        const inclination =
          (k === socket.rings.length - 1 ? 0 : 0.83) * Math.atan2(below[1] - above[1], above[0] - below[0])
        const ring = angles.map((angle, i) => {
          const depth = Math.sin(angle) * rz
          return vertex(
            socket.centerX(y) + Math.cos(angle) * rx,
            y + depth * Math.sin(inclination),
            z + depth * Math.cos(inclination),
            socket.weight,
            socket.pigment,
            i / angles.length,
            k / 5,
          )
        })
        // A fleshy transition keeps the outer haunch convex while the inner groin folds.
        if (k === 0) {
          const bridge = ring.map((next, i) => {
            const from = previous[i]!,
              v = new T.Vector3().fromArray(positions, 3 * from)
            const to = new T.Vector3().fromArray(positions, 3 * next)
            const outward = Math.max(0, socket.side * Math.cos(angles[i]!))
            v.lerp(to, 0.46)
            v.x += socket.side * outward * rx * 0.46
            const [limb] = socket.weight(to)
            const [body] = spine(v)
            return vertex(v.x, v.y, v.z, () => [body, limb, 0.43], hide, i / ring.length, 0)
          })
          for (let i = 0; i < ring.length; i++) {
            const n = (i + 1) % ring.length
            indices.push(previous[i]!, previous[n]!, bridge[i]!, previous[n]!, bridge[n]!, bridge[i]!)
          }
          bridge.forEach((i) => fair.add(i))
          ring.forEach((i) => fair.add(i))
          previous = bridge
        }
        for (let i = 0; i < ring.length; i++) {
          const n = (i + 1) % ring.length
          indices.push(previous[i]!, previous[n]!, ring[i]!, previous[n]!, ring[n]!, ring[i]!)
        }
        previous = ring
      }
    }
    // Fair the rectangular corners of the socket and the first two transverse
    // rings together. The knee, heel and toe landmarks stay at their authored height.
    const adjacent = new Map<number, Set<number>>()
    for (const index of fair) adjacent.set(index, new Set())
    for (let i = 0; i < indices.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const neighbors = adjacent.get(indices[i + j]!)
        neighbors?.add(indices[i + ((j + 1) % 3)]!)
        neighbors?.add(indices[i + ((j + 2) % 3)]!)
      }
    }
    for (let pass = 0; pass < 3; pass++) {
      const original = positions.slice()
      for (const [index, neighbors] of adjacent) {
        const center = new T.Vector3()
        for (const n of neighbors) center.add(new T.Vector3().fromArray(original, n * 3))
        center.divideScalar(neighbors.size)
        const v = new T.Vector3().fromArray(original, index * 3).lerp(center, 0.44)
        v.toArray(positions, index * 3)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    let c = 0,
      w = 0
    rig.add(
      geo,
      () => colors[c++]!,
      () => weights[w++]!,
      0,
      true,
    )
  }
  function arm(
    side: number,
    span: [number, number],
    chest: number,
    humerus: number,
    sections: [number, number, number, number, number][],
    pigment: Pigment,
  ) {
    sockets.push({
      side,
      span,
      rings: sections.map(([y, z, , rx, rz]) => [y, z, rx, rz]),
      centerX: (y) => side * sections.find((section) => section[0] === y)![2],
      weight: (p) => [humerus, chest, 0.18 * T.MathUtils.smoothstep(p.y, sections.at(-1)![0], sections[0]![0])],
      pigment,
    })
  }
  return { socket: (s: Socket) => sockets.push(s), arm, build }
}
export type Trunk = ReturnType<typeof trunk>
