/**
 * The player's gondolas at night (R294, src/core/breach/cableways.ts), but for their cabins, which move and are entities of the frame
 * (src/core/view/cableView.ts): each station and tower one mesh, and the cable in lengths of a square or so, so that what is past the fog is
 * not drawn. In the night's own stock, which lights and prints itself.
 */
import { Group } from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { Cut } from '../../assets/looks/brochure/ink.ts'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { NIGHT_ROPE, nightStation, nightTower } from '../../assets/looks/brochure/gondola/night.ts'
import { hand as lift } from '../../assets/looks/brochure/lift/index.ts'
import type { Cableway, OwnLevel } from '../../contract/ownPark.ts'
import { CABLE } from '../../core/data/ownNight.ts'

/** Metres of cable to a mesh. */
const LENGTH = 24

export interface CablewaysDrawn { readonly pieces: readonly Group[]; dispose(): void }

export function drawCableways(own: OwnLevel | undefined): CablewaysDrawn {
  const stock = lookStock('breach'), pieces: Group[] = []
  const put = (name: string, x: number, y: number, z: number, facing: number, draw: (m: Cut) => void): void => {
    const g = new Group(), m = new Cut(stock)
    draw(m)
    g.name = name
    g.add(m.finish())
    g.position.set(x, y, z)
    g.rotation.y = facing
    pieces.push(g)
  }
  const line = (c: Cableway): void => {
    const inks = { cabins: lineInk[c.line.ink.cabins], towers: lineInk[c.line.ink.towers], lamps: lineInk[c.line.ink.lamps] }
    // Of one from zone to zone the cable ends where the zone does.
    const { within } = c.line, here = (p: { readonly x: number; readonly z: number }): boolean => within === undefined || within.some((b) => p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z)
    for (const s of c.stations) put('line.station', s.at.x, s.y, s.at.z, 0, (m) => nightStation(m, s, inks, c.line.name.toUpperCase().replace(/[^A-Z0-9 ]/g, ''), within === undefined))
    // R402: the house over the shaft of the high land's hall, as that lies.
    if (c.lift !== undefined) {
      const { shaft: s } = c.lift, [sin, cos] = [Math.sin(s.facing), Math.cos(s.facing)], x = s.wheel.x - s.at.x, z = s.wheel.z - s.at.z
      put('line.shaft', s.at.x, s.y, s.at.z, s.facing, (m) => lift.house(m, { wheel: [x * cos - z * sin, x * sin + z * cos], floor: s.floor - s.y, cable: s.floor - s.y + CABLE.hangM, inks }))
    }
    for (const t of c.masts) put('line.tower', t.at.x, t.y, t.at.z, t.way, (m) => nightTower(m, t.head - t.y, t.high, inks))
    for (let from = 0; from < c.path.length; ) {
      const a = c.path[from]!
      let to = from + 1
      while (to < c.path.length && c.path[to]!.m - a.m < LENGTH) to++
      if (within !== undefined && !c.path.slice(from, to + 1).some(here)) { from = to; continue }
      put('line.rope', a.x, a.y, a.z, 0, (m) => {
        // Every few metres is enough where it hangs; round a wheel every point.
        let was = from
        for (let i = from + 1; i <= to; i++) {
          const p = c.path[was]!, q = c.path[i % c.path.length]!, r = c.path[(i + 1) % c.path.length]!
          const bends = Math.abs((q.x - p.x) * (r.z - q.z) - (q.z - p.z) * (r.x - q.x)) > 0.02
          if (i !== to && !bends && q.m - p.m < 3) continue
          if (here(p) && here(q)) m.beam(NIGHT_ROPE.ink, [p.x - a.x, p.y - a.y, p.z - a.z], [q.x - a.x, q.y - a.y, q.z - a.z], NIGHT_ROPE.wide)
          was = i % c.path.length
        }
      })
      from = to
    }
  }
  for (const c of [...(own?.lines ?? []), ...(own?.passing ?? [])]) line(c)
  return { pieces, dispose: () => { for (const g of pieces) { g.removeFromParent(); for (const o of g.children) (o as unknown as { geometry: { dispose(): void } }).geometry.dispose() } } }
}
