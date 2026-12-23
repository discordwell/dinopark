/** The brochure sheet's ground (brochure.ts): grass in faint facets, woods, rock, water, the ways and the park's wall. */
import type { PaperLine, PaperRun } from '../../../contract/paper.ts'
import type { Vec2 } from '../../../core/geom/vec2.ts'
import { scatter, type SheetContext } from '../sheet.ts'
import { INK, type Ctx } from './ink.ts'

type Point = readonly [number, number]

/** The closed edges of a set of square cells, each a ring of sheet points (an island in a lake is a ring of its own). */
export function ringsOf(cells: readonly Vec2[], side: number, at: SheetContext['at']): Point[][] {
  const own = new Set(cells.map((c) => `${Math.round(c.x / side)},${Math.round(c.z / side)}`))
  const has = (x: number, y: number): boolean => own.has(`${x},${y}`)
  const next = new Map<string, Point[]>()
  const edge = (ax: number, ay: number, bx: number, by: number): void => void next.set(`${ax},${ay}`, [...(next.get(`${ax},${ay}`) ?? []), [bx, by]])
  for (const c of cells) {
    const [x, y] = [Math.round(c.x / side), Math.round(c.z / side)]
    if (!has(x, y - 1)) edge(x, y, x + 1, y)
    if (!has(x + 1, y)) edge(x + 1, y, x + 1, y + 1)
    if (!has(x, y + 1)) edge(x + 1, y + 1, x, y + 1)
    if (!has(x - 1, y)) edge(x, y + 1, x, y)
  }
  const rings: Point[][] = []
  while (next.size > 0) {
    const [first] = next.keys()
    const start = first!.split(',').map(Number) as unknown as Point
    const ring: Point[] = []
    let here: Point = start
    let from: Point = [0, 0]
    do {
      const key = `${here[0]},${here[1]}`
      const ways = next.get(key)!
      const pick = ways.length === 1 ? 0 : Math.max(0, ways.findIndex(([x, y]) => from[0] * (y - here[1]) - from[1] * (x - here[0]) > 0))
      const to = ways[pick]!
      ways.splice(pick, 1)
      if (ways.length === 0) next.delete(key)
      ring.push(here)
      from = [to[0] - here[0], to[1] - here[1]]
      here = to
    } while (here[0] !== start[0] || here[1] !== start[1])
    rings.push(ring.map(([x, y]) => at({ x: x * side, z: y * side })))
  }
  return rings
}

/** A shape's outline as nature leaves it: its corners cut round and its long sides a little uneven, never outside by more than `give`. */
function natural(rings: readonly Point[][], give: number, seed: number): Path2D {
  const next = scatter(seed)
  const path = new Path2D()
  for (const ring of rings) {
    // Middles of the cells' sides, each pushed a little either way; the curve through them rounds every corner.
    const mids = ring.map((p, i): Point => {
      const q = ring[(i + 1) % ring.length]!
      const push = (next() - 0.62) * give
      const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
      const l = Math.hypot(dx, dy)
      return [(p[0] + q[0]) / 2 + (dy / l) * push, (p[1] + q[1]) / 2 - (dx / l) * push]
    })
    path.moveTo(...mids[mids.length - 1]!)
    ring.forEach((corner, i) => path.quadraticCurveTo(...corner, ...mids[i]!))
    path.closePath()
  }
  return path
}

const strokeRuns = (ctx: Ctx, runs: readonly PaperRun[], at: SheetContext['at'], width: number, ink: string, dash: readonly number[] = []): void => {
  ctx.beginPath()
  for (const r of runs) {
    ctx.moveTo(...at(r.a))
    ctx.lineTo(...at(r.b))
  }
  ctx.strokeStyle = ink
  ctx.lineWidth = width
  ctx.setLineDash([...dash])
  ctx.stroke()
  ctx.setLineDash([])
}

export const WAY = { path: 9.4, lane: 5.2 } as const

export function drawGround(c: SheetContext): void {
  const { ctx, paper, at, k } = c
  const side = paper.site.cell
  const cell = side * k
  const [x0, y0] = at({ x: 0, z: 0 })
  const [x1, y1] = at({ x: paper.site.width, z: paper.site.height })
  const next = scatter(4021)

  // Grass, cut in facets as the park's own ground is.
  ctx.fillStyle = INK.grass
  ctx.fillRect(x0, y0, x1 - x0, y1 - y0)
  const step = cell * 1.5
  const knots: Point[][] = []
  for (let r = 0; r <= Math.ceil((y1 - y0) / step); r++) knots.push(Array.from({ length: Math.ceil((x1 - x0) / step) + 1 }, (_, i): Point => [x0 + i * step + (next() - 0.5) * step * 0.6, y0 + r * step + (next() - 0.5) * step * 0.6]))
  for (let r = 0; r + 1 < knots.length; r++)
    for (let i = 0; i + 1 < knots[r]!.length; i++) {
      const [a, b, d, e] = [knots[r]![i]!, knots[r]![i + 1]!, knots[r + 1]![i]!, knots[r + 1]![i + 1]!]
      for (const t of [[a, b, d], [b, e, d]] as const) {
        const pick = next()
        ctx.fillStyle = pick < 0.34 ? INK.grassLight : pick < 0.62 ? INK.grassDark : INK.grass
        ctx.beginPath()
        t.forEach((p, n) => (n === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p)))
        ctx.closePath()
        ctx.fill()
      }
    }

  if (paper.trees.length > 0) {
    const wood = natural(ringsOf(paper.trees, side, at), 6, 77)
    ctx.fillStyle = INK.wood
    ctx.fill(wood)
    ctx.strokeStyle = INK.woodEdge
    ctx.lineWidth = 1
    ctx.setLineDash([2.4, 1.8])
    ctx.stroke(wood)
    ctx.setLineDash([])
  }

  if (paper.water.length > 0) {
    const lake = natural(ringsOf(paper.water, side, at), 5, 12)
    ctx.fillStyle = INK.water
    ctx.fill(lake)
    ctx.save()
    ctx.clip(lake)
    ctx.strokeStyle = INK.waterLight
    ctx.lineWidth = 6.4
    ctx.stroke(lake)
    ctx.strokeStyle = INK.water
    ctx.lineWidth = 3.6
    ctx.stroke(lake)
    // A few ripples, never in rows.
    ctx.strokeStyle = INK.waterLine
    ctx.lineWidth = 0.7
    ctx.lineCap = 'round'
    for (const w of paper.water) {
      const [wx, wy] = at({ x: w.x + side * (0.2 + 0.5 * next()), z: w.z + side * (0.3 + 0.4 * next()) })
      ctx.beginPath()
      ctx.moveTo(wx - 4, wy)
      ctx.quadraticCurveTo(wx - 2, wy - 1.8, wx, wy)
      ctx.quadraticCurveTo(wx + 2, wy + 1.8, wx + 4, wy)
      ctx.stroke()
    }
    ctx.restore()
    ctx.strokeStyle = INK.waterLine
    ctx.lineWidth = 1.5
    ctx.stroke(lake)
  }

  drawLand(c)
  for (const r of paper.rock) rock(ctx, at({ x: r.x, z: r.z }), cell, scatter(Math.round(r.x * 7 + r.z * 13)))

  drawWays(c)
  for (const line of paper.lines) if (line.kind !== 'parkWall') drawLine(c, line)
}

/** An outcrop filling its cell: four boulders in three tones, lit from the north-west. */
function rock(ctx: Ctx, [x, y]: Point, cell: number, next: () => number): void {
  for (const [cx, cy, r] of [[0.3, 0.3, 0.3], [0.72, 0.34, 0.27], [0.36, 0.72, 0.28], [0.74, 0.74, 0.27]] as const) {
    const n = 7
    const [mx, my] = [x + (cx + (next() - 0.5) * 0.1) * cell, y + (cy + (next() - 0.5) * 0.1) * cell]
    const ring = Array.from({ length: n }, (_, i): Point => {
      const a = (i / n) * Math.PI * 2 + next() * 0.4
      const d = r * cell * (0.86 + next() * 0.34)
      return [mx + Math.cos(a) * d, my + Math.sin(a) * d * 0.82]
    })
    const top: Point = [mx - cell * 0.04, my - cell * 0.08]
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % n]!
      const light = -((p[0] + q[0]) / 2 - mx) * 0.7 - ((p[1] + q[1]) / 2 - my)
      ctx.fillStyle = light > cell * 0.09 ? INK.rock[0] : light > -cell * 0.1 ? INK.rock[1] : INK.rock[2]
      ctx.beginPath()
      ctx.moveTo(...top)
      ctx.lineTo(...p)
      ctx.lineTo(...q)
      ctx.closePath()
      ctx.fill()
    })
    ctx.beginPath()
    ring.forEach((p, i) => (i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p)))
    ctx.closePath()
    ctx.strokeStyle = INK.navy
    ctx.lineWidth = 0.8
    ctx.stroke()
  }
}

function drawWays({ ctx, paper, at }: SheetContext): void {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  strokeRuns(ctx, paper.lanes, at, WAY.lane + 1.8, INK.laneEdge)
  strokeRuns(ctx, paper.lanes, at, WAY.lane, INK.lane)
  ctx.lineCap = 'butt'
  strokeRuns(ctx, paper.lanes, at, 0.9, INK.laneEdge, [4, 3])
  ctx.lineCap = 'round'
  strokeRuns(ctx, paper.paths, at, WAY.path + 2.4, INK.pathEdge)
  strokeRuns(ctx, paper.paths, at, WAY.path, INK.path)
  // A bridge: planks between two rails.
  ctx.lineCap = 'butt'
  for (const [runs, width] of [[paper.lanes, WAY.lane + 1.6], [paper.paths, WAY.path + 1]] as const)
    for (const r of runs) {
      if (!r.bridge) continue
      const [a, b] = [at(r.a), at(r.b)]
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
      const l = Math.hypot(dx, dy)
      const [nx, ny] = [(-dy / l) * (width / 2 + 0.9), (dx / l) * (width / 2 + 0.9)]
      ctx.strokeStyle = INK.laneEdge
      ctx.lineWidth = 0.7
      ctx.beginPath()
      for (let d = 1.4; d < l; d += 2.8) {
        const [px, py] = [a[0] + (dx * d) / l, a[1] + (dy * d) / l]
        ctx.moveTo(px - nx * 0.86, py - ny * 0.86)
        ctx.lineTo(px + nx * 0.86, py + ny * 0.86)
      }
      ctx.stroke()
      ctx.strokeStyle = INK.navy
      ctx.lineWidth = 1.5
      ctx.beginPath()
      for (const s of [1, -1]) {
        ctx.moveTo(a[0] + s * nx, a[1] + s * ny)
        ctx.lineTo(b[0] + s * nx, b[1] + s * ny)
      }
      ctx.stroke()
    }
  ctx.restore()
}

/** What gives the ground its shape (src/contract/paper.ts PaperGround): under the ways and everything that stands. */
function drawLand({ ctx, paper, at, k }: SheetContext): void {
  const { banks, streams, cuts, yards, houses, courts } = paper.ground
  const path = (rings: readonly (readonly Vec2[])[], round: boolean): Path2D => {
    const p = new Path2D()
    for (const ring of rings) {
      const q = ring.map(at)
      const mid = (i: number): Point => [(q[i % q.length]![0] + q[(i + 1) % q.length]![0]) / 2, (q[i % q.length]![1] + q[(i + 1) % q.length]![1]) / 2]
      p.moveTo(...(round ? mid(0) : q[0]!))
      for (let i = 1; i <= q.length; i++) round ? p.quadraticCurveTo(...q[i % q.length]!, ...mid(i)) : p.lineTo(...q[i % q.length]!)
      p.closePath()
    }
    return p
  }
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (banks.length > 0) {
    drawBanks(ctx, path(banks, true), banks.map((ring) => ring.map(at)))
  }
  for (const s of streams) {
    const line = new Path2D()
    s.at.map(at).forEach((p, i) => (i === 0 ? line.moveTo(...p) : line.lineTo(...p)))
    const w = Math.max(4, s.width * k)
    for (const [ink, width] of [[INK.waterLine, w + 2.4], [INK.water, w], [INK.waterLight, w * 0.34]] as const) {
      ctx.strokeStyle = ink
      ctx.lineWidth = width
      ctx.stroke(line)
    }
  }
  // A cut: its two walls, dark, with the road's gravel to come between them (drawWays).
  ctx.strokeStyle = INK.navy
  for (const c of cuts) {
    const line = new Path2D()
    c.at.map(at).forEach((p, i) => (i === 0 ? line.moveTo(...p) : line.lineTo(...p)))
    ctx.lineWidth = Math.max(WAY.lane + 4, c.width * k + 2.6)
    ctx.stroke(line)
  }
  const yard = path(yards, false)
  ctx.fillStyle = INK.lane
  ctx.fill(yard)
  ctx.lineWidth = 2
  ctx.stroke(yard)
  // The houses: their floors, and over them the roofs, one shape.
  const floors = path(courts, false)
  ctx.lineWidth = 2.4
  ctx.stroke(floors)
  ctx.fillStyle = INK.path
  ctx.fill(floors)
  const roofs = path(houses, false)
  ctx.lineWidth = 3
  ctx.stroke(roofs)
  ctx.fillStyle = INK.roof
  ctx.fill(roofs)
  ctx.restore()
}

/** A bank by itself: darker grass on the high ground, its foot a line with short strokes that run up from it, as a survey has it. */
export function drawBanks(ctx: Ctx, shape: Path2D, rings: readonly (readonly Point[])[]): void {
  ctx.fillStyle = INK.bank
  ctx.fill(shape, 'evenodd')
  ctx.strokeStyle = INK.bankEdge
  ctx.lineWidth = 0.8
  ctx.stroke(shape)
  ctx.lineWidth = 0.7
  ctx.beginPath()
  for (const q of rings) {
    let due = 1.4
    let gone = 0
    q.forEach((p, i) => {
      const n = q[(i + 1) % q.length]!
      const l = Math.hypot(n[0] - p[0], n[1] - p[1])
      if (l < 1e-6) return
      const d: Point = [(n[0] - p[0]) / l, (n[1] - p[1]) / l]
      for (; due <= gone + l; due += 2.8) {
        const s: Point = [p[0] + d[0] * (due - gone), p[1] + d[1] * (due - gone)]
        ctx.moveTo(...s)
        // The high side is on the left, walking the ring with z down the sheet.
        ctx.lineTo(s[0] + d[1] * 2.7, s[1] - d[0] * 2.7)
      }
      gone += l
    })
  }
  ctx.stroke()
}

/** What stands or runs along a line (src/contract/paper.ts PaperLine). */
export function drawLine({ ctx, at, k }: Pick<SheetContext, 'ctx' | 'at' | 'k'>, line: PaperLine): void {
  const points = line.at.map(at)
  const trace = (): void => {
    ctx.beginPath()
    points.forEach((p, i) => (i === 0 ? ctx.moveTo(...p) : ctx.lineTo(...p)))
  }
  const along = (every: number, each: (p: Point, dir: Point, share: number) => void): void => {
    const total = points.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]), 0)
    let gone = 0
    let due = every / 2
    points.slice(1).forEach((q, i) => {
      const p = points[i]!
      const l = Math.hypot(q[0] - p[0], q[1] - p[1])
      const dir: Point = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]
      for (; due <= gone + l; due += every) each([p[0] + dir[0] * (due - gone), p[1] + dir[1] * (due - gone)], dir, due / total)
      gone += l
    })
  }
  const width = Math.max(2, line.width * k)
  ctx.save()
  ctx.lineJoin = 'round'
  switch (line.kind) {
    case 'parkWall':
      break
    case 'track':
      // Trodden, not laid: a broken line of bare earth.
      trace()
      ctx.lineCap = 'round'
      ctx.setLineDash([3.4, 3])
      ctx.strokeStyle = INK.track
      ctx.lineWidth = 1.7
      ctx.stroke()
      ctx.setLineDash([])
      break
    case 'hedge':
      along(3.2, (p) => {
        ctx.beginPath()
        ctx.arc(...p, Math.max(2, width / 2), 0, Math.PI * 2)
        ctx.fillStyle = '#4d8f4f'
        ctx.strokeStyle = INK.navy
        ctx.lineWidth = 0.6
        ctx.stroke()
        ctx.fill()
      })
      break
    case 'steps':
      trace()
      ctx.strokeStyle = INK.navy
      ctx.lineWidth = Math.max(5, width) + 1.4
      ctx.stroke()
      ctx.strokeStyle = INK.path
      ctx.lineWidth = Math.max(5, width)
      ctx.stroke()
      along(1.9, (p, d) => {
        const w = Math.max(5, width) / 2
        ctx.beginPath()
        ctx.moveTo(p[0] - d[1] * w, p[1] + d[0] * w)
        ctx.lineTo(p[0] + d[1] * w, p[1] - d[0] * w)
        ctx.strokeStyle = INK.navy
        ctx.lineWidth = 0.7
        ctx.stroke()
      })
      break
    case 'footbridge':
    case 'culvert':
      trace()
      ctx.strokeStyle = INK.navy
      ctx.lineWidth = Math.max(6, width) + 1.8
      ctx.stroke()
      ctx.strokeStyle = line.kind === 'culvert' ? INK.water : INK.path
      ctx.lineWidth = Math.max(6, width)
      ctx.stroke()
      if (line.kind === 'culvert') {
        trace()
        ctx.setLineDash([2, 2])
        ctx.strokeStyle = INK.waterLine
        ctx.lineWidth = 1
        ctx.stroke()
      }
      break
  }
  ctx.restore()
}
