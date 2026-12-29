/**
 * A gondola from zone to zone on a printed map, as a hiking map has one (the coordinator, 2026-12-29): a dark line with small strokes across it, and a mark at each station. As a small picture of its
 * cable, which it was first, nobody found it on the sheet of the whole island, and by the light at night on none.
 */
import type { IslePaper, PaperDay } from '../../contract/paper.ts'
import { linesOnIsland } from '../../core/areas/farGround.ts'
import { SITE, CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { postAt, ropeAt, ropeOf } from '../../core/frontback/line.ts'
import type { Vec2 } from '../../core/geom/vec2.ts'
import { siteOf } from '../../core/paper/dayThings.ts'
import { INK, type Ctx } from './brochure/ink.ts'

type Point = readonly [number, number]
export interface CablewaySign { readonly ways: readonly (readonly Point[])[]; readonly stations: readonly Point[] }

/** Of the sheet's units: the line and the paper left bare beside it, the strokes across it, and a station's mark. */
const SIGN = { line: 1.7, bare: 4.6, every: 10, stroke: 3.4, strokeWide: 1.4, station: 4.4 } as const
/** Metres past the edge of a zone's own sheet that a line goes on there. */
const PAST = 14

export function printCableways(ctx: Ctx, signs: readonly CablewaySign[]): void {
  const along = (way: readonly Point[], ink: string, wide: number): void => { ctx.beginPath(); way.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.strokeStyle = ink; ctx.lineWidth = wide; ctx.stroke() }
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  // All that is bare first, so that no line cuts another in two.
  for (const { ways } of signs) for (const way of ways) along(way, INK.cream, SIGN.bare)
  for (const { ways } of signs) for (const way of ways) {
    along(way, INK.navy, SIGN.line)
    let left = SIGN.every / 2
    for (let i = 1; i < way.length; i++) {
      const [[x0, y0], [x1, y1]] = [way[i - 1]!, way[i]!], long = Math.hypot(x1 - x0, y1 - y0)
      if (long === 0) continue
      const [ux, uy] = [(x1 - x0) / long, (y1 - y0) / long]
      let on = left
      for (; on < long; on += SIGN.every) { const [x, y] = [x0 + ux * on, y0 + uy * on]; along([[x - uy * SIGN.stroke, y + ux * SIGN.stroke], [x + uy * SIGN.stroke, y - ux * SIGN.stroke]], INK.navy, SIGN.strokeWide) }
      left = on - long
    }
  }
  for (const { stations } of signs) for (const [x, y] of stations) for (const [ink, r] of [[INK.cream, SIGN.station + 1.4], [INK.navy, SIGN.station], [INK.cream, SIGN.station * 0.42]] as const) { ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fillStyle = ink; ctx.fill() }
  ctx.restore()
}

/** All of them on the sheet of the island, on the ground from post to post. */
export const signsOnIsle = (isle: IslePaper, at: (p: Vec2) => Point): readonly CablewaySign[] => linesOnIsland({ areas: (isle.asLeft ?? []).map((a) => a.area) }).map(({ posts }) => {
  const on = posts.map((p) => { const q = postAt(p); return at({ x: q.x * M, z: q.y * M }) })
  return { ways: [on], stations: on.filter((_, i) => posts[i]!.what === 'station') }
})
/** On a zone's own sheet what of them is there, at the height its cable hangs, to a little past the edge. */
export const signsOnZone = (left: PaperDay, at: (p: Vec2, up?: number) => Point): readonly CablewaySign[] => {
  const site = siteOf(left), here = (x: number, z: number): boolean => x >= -PAST && z >= -PAST && x <= SITE.width * M + PAST && z <= SITE.height * M + PAST
  return (site.farLines ?? []).map((line) => {
    const rope = ropeOf(site, line), ways: Point[][] = [[]], n = Math.ceil(rope.long * 3)
    for (let i = 0; i <= n; i++) { const p = ropeAt(rope, (rope.long * i) / n), [x, z] = [p.x * M, p.y * M]; if (here(x, z)) ways.at(-1)!.push(at({ x, z }, p.h)); else if (ways.at(-1)!.length) ways.push([]) }
    return { ways: ways.filter((w) => w.length > 1), stations: line.posts.flatMap((p) => { const q = postAt(p); return p.what === 'station' && !p.at ? [at({ x: q.x * M, z: q.y * M }, 10)] : [] }) }
  })
}
