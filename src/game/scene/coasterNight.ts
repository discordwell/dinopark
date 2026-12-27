/**
 * The player's coasters at night (R326, src/core/breach/coasters.ts), but for their trains, which move and are entities of the frame
 * (src/core/view/trainView.ts): the station one mesh, the stair beside the climb another, and the rails with what holds them up in lengths of a square or so,
 * so that what is past the fog is not drawn. In the night's own stock, which lights and prints itself.
 */
import { Group, Vector3 } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { Cut, type V } from '../../assets/looks/brochure/ink.ts'
import { nightBent, nightGirder, nightRails, nightStop, nightWalk } from '../../assets/looks/brochure/coaster/night.ts'
import type { TrackSpot } from '../../assets/looks/brochure/coaster/index.ts'
import { statueVariant } from '../../assets/looks/brochure/garden/index.ts'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import type { CoasterWay, OwnLevel } from '../../contract/ownPark.ts'
import type { EntityView } from '../../contract/view.ts'
import { onRails } from '../../core/breach/coasters.ts'
import { lookOf } from '../../core/data/genes.ts'

/** Metres of rail to a mesh, and between two places of it (a sleeper lies every half of that). */
const LENGTH = 24, STEP = 1.5
/** Metres of the walk to a mesh, by its points. */
const WALK = 8

const UP = new Vector3(0, 1, 0)
/** The rails `m` metres along as the art wants a place of them. */
function spotOn(c: CoasterWay, m: number): TrackSpot {
  const p = onRails(c, m), ahead = new Vector3(p.way.x, p.climbs, p.way.z).normalize(), right = new Vector3().crossVectors(ahead, UP).normalize(), up = new Vector3().crossVectors(right, ahead)
  const [k, s] = [Math.cos(p.lean), Math.sin(p.lean)], r = right.clone().multiplyScalar(k).addScaledVector(up, -s), u = up.multiplyScalar(k).addScaledVector(right, s)
  return { at: [p.x, p.y, p.z], ahead: ahead.toArray() as V, right: r.toArray() as V, up: u.toArray() as V }
}

/** The head each of his coasters' front cars wears, on the frame's entity for it (trainView.ts): whose it is, its coat, and how it was born. */
export function headsOf(own: OwnLevel | undefined): (e: EntityView) => EntityView {
  // R402: after them the one the high land's cabin wears (core/view/liftView.ts).
  const worn = [...(own?.coasters ?? []).map((c) => c.of.head), own?.lines?.find((c) => c.lift !== undefined)?.lift?.head].map((head) => (head === undefined ? {} : { variant: statueVariant(0, { pen: -1, ...head }), ...(head.genes === undefined ? {} : { traits: lookOf(head.species, head.genes) }) }))
  return (e) => ({ ...e, ...worn[e.variant ?? 0] })
}

export interface CoastersDrawn { readonly pieces: readonly Group[]; dispose(): void }

export function drawCoasters(own: OwnLevel | undefined): CoastersDrawn {
  const stock = lookStock('breach'), pieces: Group[] = []
  const put = (name: string, [x, y, z]: V, draw: (m: Cut) => void): void => {
    const g = new Group(), m = new Cut(stock)
    draw(m)
    g.name = name
    g.add(m.finish())
    g.position.set(x, y, z)
    pieces.push(g)
  }
  for (const c of own?.coasters ?? []) {
    const { look, ink: i, name, chains } = c.of, s = c.station, ink = { train: lineInk[i.train], rails: lineInk[i.rails], posts: lineInk[i.posts] }
    put('coaster.station', [s.at.x, s.y, s.at.z], (m) => nightStop(m, s, ink, name.toUpperCase().replace(/[^A-Z0-9 ]/g, ''), c.ladders[0]!))
    const n = Math.max(1, Math.round(c.long / LENGTH)), long = c.long / n
    for (let k = 0; k < n; k++) {
      const from = k * long, steps = Math.round(long / STEP), spots = Array.from({ length: steps + 1 }, (_, j) => spotOn(c, from + (long * j) / steps)), o = spots[0]!.at
      const chained = chains.flatMap(([a, b]): (readonly [number, number])[] => { const [p, q] = [a, b].map((m) => Math.max(0, Math.min(steps, Math.round(((m - from) / long) * steps)))) as [number, number]; return q > p ? [[p, q]] : [] })
      put('coaster.rails', o, (m) => {
        nightRails(m, look, spots, chained, ink, o)
        for (const b of c.bents) if (b.m >= from && b.m < from + long) nightBent(m, look, spotOn(c, b.m), b, ink, o)
        for (const g of c.girders) for (let i = 0, n = g.deep.length - 1; i < n; i++) {
          const at = (j: number): number => g.from + ((g.to - g.from) * j) / n
          if (at(i) >= from && at(i) < from + long) nightGirder(m, [spotOn(c, at(i)), spotOn(c, at(i + 1))], [g.deep[i]!, g.deep[i + 1]!], i % 2 === 1, ink, o)
        }
      })
    }
    // The stair beside the climb, in lengths too; its head and the ladder down go with the last.
    const { at } = c.walk
    for (let k = 0; k + 1 < at.length; k += WALK) {
      const part = at.slice(k, k + WALK + 1), last = k + WALK + 1 >= at.length, o: V = [part[0]!.x, part[0]!.y, part[0]!.z]
      put('coaster.walk', o, (m) => nightWalk(m, c, ink, o, [k, Math.min(at.length - 1, k + WALK)], last))
    }
  }
  return { pieces, dispose: () => { for (const g of pieces) { g.removeFromParent(); for (const o of g.children) (o as unknown as { geometry: { dispose(): void } }).geometry.dispose() } } }
}
