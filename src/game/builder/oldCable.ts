/**
 * The old service cable of the high land by day (the coordinating session, 2026-12-27: "something the land comes with ... seen by whoever looks (no word about it)"): the line that by night is the way to
 * the keepers' hall there (core/breach/liftLine.ts), at its own posts, with nothing hung on it. Where he has hung a gondola of his that goes on to the hall there is none.
 */
import { Mesh } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { GONDOLA, gondola, lineInk, span, wayPast, type HungAt, type LineInks } from '../../assets/looks/brochure/gondola/index.ts'
import { Cut } from '../../assets/looks/brochure/ink.ts'
import type { OwnPost } from '../../contract/ownPark.ts'
import { LINE } from '../../core/data/gondola.ts'

/** Weathered: the towers grey, the cable dark. */
const OLD: LineInks = { cabins: lineInk.cream, towers: '#8b979a', lamps: '#c9c0a5' }

/** `up`: how high the ground lies at a place. */
export function oldCable(posts: readonly OwnPost[], up: (x: number, z: number) => number): Mesh {
  const m = new Cut(lookStock('builder')), high = (p: OwnPost): number => up(p.x, p.z) + (p.what === 'high' ? GONDOLA.headM.low : GONDOLA.headM.station)
  const hung = posts.map((p): HungAt => ({ x: p.x, z: p.z, y: high(p) })), gauge = GONDOLA.gaugeM
  hung.forEach((h, i) => {
    const way = wayPast(hung[i - 1] ?? null, h, hung[i + 1] ?? null), head = posts[i]!.what === 'high' ? GONDOLA.headM.low : GONDOLA.headM.station
    // At its ends a low frame with the wheel the cable goes round; between them its towers.
    if (posts[i]!.what === 'high') m.at([h.x, h.y - head, h.z], way, () => gondola.tower(m, false, OLD))
    else m.at([h.x, h.y - head, h.z], i === 0 ? way + Math.PI : way, () => { gondola.wheel(m, OLD); for (const s of [-1, 1]) m.box(OLD.towers, s * gauge * 0.8, head / 2, 0, 1.1, head, 1.1); m.box('#a99f86', 0, 0.5, 0, gauge * 2.6, 1, gauge * 2) })
    const to = hung[i + 1]
    if (to === undefined) return
    const long = Math.hypot(to.x - h.x, to.z - h.z), side = { x: ((to.z - h.z) / long) * gauge, z: (-(to.x - h.x) / long) * gauge }, sag = LINE.sagM * 0.6
    for (const s of [-1, 1]) span(m, gondola.cable.ink, 0.42, [h.x + side.x * s, h.y, h.z + side.z * s], [to.x + side.x * s, to.y, to.z + side.z * s], (t) => h.y + (to.y - h.y) * t - 4 * sag * t * (1 - t))
  })
  m.shadowShape((c) => { for (const h of hung) c.box('#000000', h.x, h.y / 2, h.z, 1.4, h.y, 1.4) })
  const mesh = m.finish()
  mesh.name = 'the old cable'
  return mesh
}
