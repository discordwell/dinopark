import { type V, type Cut, PI } from './ink.ts'

export function flat(m: Cut, color: string, x: number, y: number, z: number, w: number, d: number) {
  const a = w / 2,
    b = d / 2
  m.quad(color, [x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b])
}

// One quadrant at a time, from the north radius to the east. At a join,
// the cross section always lands at 10.6 - inset along the shared edge.
// Joined corners turn in towards the land, exposed corners turn out.
export function contour(
  m: Cut,
  mask: number,
  draw: (section: (inset: number, y: number) => V[], side: number) => void,
  form = 0,
) {
  for (let i = 0; i < 4; i++) {
    const north = mask & (1 << i),
      east = mask & (1 << (i + 1) % 4)
    m.at([0, 0, 0], (-i * PI) / 2, () =>
      draw((d, y) => {
        const end = 10.6 - d
        const fan: V[] = []
        const p = (x: number, n: number) => fan.push([x, y, -n])
        const offset = i % 2 ? 0.62 : -0.18
        if (north && east) {
          p(end, 12)
          p(12 - (12 - end) * 0.77, 12 - (12 - end) * 0.77)
          p(12, end)
        } else if (north || east) {
          const profile: [number, number][] = [
            [0, end + (east ? offset : 0.44 - offset)],
            [3.8, end + 0.34],
            [7.2, end - 0.58],
            [10, end - 0.29],
            [12, end],
          ]
          for (const [a, b] of profile) east ? p(a, b) : p(b, a)
          if (north) fan.reverse()
        } else {
          const pond = !mask
          p(0, end + offset)
          p(4 - d * 0.17, end - (pond ? 0.45 : 0.12))
          p(7.7 - d * 0.57, end - (pond ? 2.51 : 0.83))
          p(end - (pond ? 0.91 : 0.25), 6.1 - d * 0.31)
          p(end + (i % 2 ? -0.18 : 0.62), 0)
        }
        // The broad bluff, recessed saddle and fluted rock keep the
        // boundary profile and their six-metre grade at every join.
        if (form && !(north && east)) {
          for (const point of fan) {
            const x = point[0], z = -point[2]
            const edge = north ? z : east ? x : 0
            if (edge === 12) continue
            const pinch = form === 1 ? 1 - .5 * (1 - Math.cos(edge * PI / 12))
              : Math.sin(edge * PI / 12) ** 2
            const k = 1 - (form === 1 ? .35 : .24) * pinch
            if (!east) point[0] *= k
            if (!north) point[2] *= k
          }
        }
        return fan
      }, i),
    )
  }
}

export function fill(m: Cut, edge: V[], color: string) {
  const center: V = [0, edge[0]![1], 0]
  for (let i = 1; i < edge.length; i++) m.tri(color, center, edge[i]!, edge[i - 1]!)
  const a = edge[0]!,
    b = edge.at(-1)!
  if (a[2] === -12) m.tri(color, center, a, [0, a[1], -12])
  if (b[0] === 12) m.tri(color, center, [12, b[1], 0], b)
}

// Outside ring in cell coordinates. gate is the column of the left
// (western) half of the visitor centre on the south edge.
export function vergeTiles(width: number, depth: number, gate: number) {
  const tiles: { i: number; j: number; yaw: number; variant: number }[] = []
  function put(i: number, j: number, quarter: number, variant = 0) {
    tiles.push({ i, j, yaw: quarter * PI / 2, variant })
  }
  for (let i = 0; i < width; i++) {
    put(i, -1, 0)
    put(i, depth, 2, gate < 0 ? 0 : i === gate ? 2 : i === gate + 1 ? 3 : 0)
  }
  for (let j = 0; j < depth; j++) {
    put(-1, j, 1)
    put(width, j, -1)
  }
  put(-1, -1, 0, 1)
  put(width, -1, -1, 1)
  put(width, depth, 2, 1)
  put(-1, depth, 1, 1)
  return tiles
}
