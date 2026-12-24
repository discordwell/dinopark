/**
 * His glass tunnels at night (R351, src/core/breach/tunnels.ts): the day's own pieces at half their size, in the night's stock. Each is laid in lengths, so that what is past the fog
 * is not drawn: its frame one mesh, its panes one see-through one, and what is broken of them a third, made again when a blow changes it.
 */
import { DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial } from 'three'
import { lineInk } from '../../assets/looks/brochure/gondola/index.ts'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { Cut, type V } from '../../assets/looks/brochure/ink.ts'
import { tunnel, type Broken, type TunnelInks, type TunnelSpot } from '../../assets/looks/brochure/tunnel/index.ts'
import type { GlassNight, GlassWay, OwnLevel } from '../../contract/ownPark.ts'
import { brokenBy } from '../../core/breach/tunnels.ts'

/** Ribs to a length. */
const RIBS = 8
/** The art is the plan's, twice as large as a person's. */
const HALF = 0.5
/** What of the panes is seen: enough to know that there is something between him and it. */
const SEEN = 0.13

const spotOf = (g: GlassWay, i: number, o: V): TunnelSpot => { const r = g.ribs[i]!; return { at: [(r.at.x - o[0]) / HALF, (r.y - o[1]) / HALF, (r.at.z - o[2]) / HALF], ahead: [r.ahead.x, 0, r.ahead.z], right: [r.right.x, 0, r.right.z], rise: r.rise / HALF } }
const back = (s: TunnelSpot): TunnelSpot => ({ ...s, ahead: s.ahead.map((x) => -x) as V, right: s.right.map((x) => -x) as V })

export interface TunnelsDrawn { readonly pieces: readonly Group[]; /** The glass as it is now: asked every frame, and made again only where a blow changed it. */ show(glass: readonly GlassNight[] | undefined): void; dispose(): void }

export function drawTunnels(own: OwnLevel | undefined): TunnelsDrawn {
  const stock = lookStock('breach'), pieces: Group[] = [], lengths: { readonly k: number; readonly from: number; readonly to: number; readonly o: V; readonly group: Group; panes: Mesh | null; cracks: Group | null; was: string }[] = []
  const ways = own?.glass ?? []
  const skin = ways.length === 0 ? null : new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: SEEN, depthWrite: false, side: DoubleSide, forceSinglePass: true })
  const drop = (g: Group | null): void => { g?.removeFromParent(); for (const c of g?.children ?? []) (c as Mesh).geometry?.dispose() }
  ways.forEach((g, k) => {
    const ink: TunnelInks = { frame: lineInk[g.of.ink.frame], trim: lineInk[g.of.ink.trim] }, last = g.ribs.length - 1
    for (let from = 0; from < last; from += RIBS) {
      const to = last - from - RIBS < 3 ? last : from + RIBS, o: V = [g.ribs[from]!.at.x, g.ribs[from]!.y, g.ribs[from]!.at.z], m = new Cut(stock), group = new Group()
      const ribs = Array.from({ length: to - from + 1 }, (_, i) => spotOf(g, from + i, o))
      m.at([0, 0, 0], 0, () => {
        tunnel.frame(m, ribs, ribs, ink)
        if (from === 0) tunnel.gate(m, ribs[0]!, ink)
        if (to === last) tunnel.gate(m, back(ribs.at(-1)!), ink)
      }, HALF)
      group.name = 'tunnel.glass'
      group.add(m.finish())
      group.position.set(...o)
      pieces.push(group)
      lengths.push({ k, from, to, o, group, panes: null, cracks: null, was: '' })
      if (to === last) break
    }
  })
  const show = (glass: readonly GlassNight[] | undefined): void => {
    for (const l of lengths) {
      const g = ways[l.k]!, broken = Array.from({ length: (l.to - l.from) * 2 }, (_, p): Broken => brokenBy(glass?.[l.k]?.hurt[l.from * 2 + p] ?? 0)), now = broken.join('')
      if (now === l.was) continue
      l.was = now
      const ribs = Array.from({ length: l.to - l.from + 1 }, (_, i) => spotOf(g, l.from + i, l.o)), paneOf = (i: number, side: number): Broken => broken[i * 2 + (side > 0 ? 0 : 1)]!
      const skinned = tunnel.panes(ribs, (i, side) => paneOf(i, side) === 3)
      skinned.applyMatrix4(new Matrix4().makeScale(HALF, HALF, HALF))
      if (l.panes === null) { l.panes = new Mesh(skinned, skin!); l.panes.renderOrder = 3; l.group.add(l.panes) } else { l.panes.geometry.dispose(); l.panes.geometry = skinned }
      drop(l.cracks)
      l.cracks = null
      if (!broken.some(Boolean)) continue
      const m = new Cut(stock)
      m.at([0, 0, 0], 0, () => { for (let i = 0; i < l.to - l.from; i++) for (const side of [1, -1] as const) if (paneOf(i, side)) tunnel.cracks(m, ribs[i]!, ribs[i + 1]!, side, paneOf(i, side), l.k * 997 + (l.from + i) * 2 + (side > 0 ? 0 : 1)) }, HALF)
      l.cracks = new Group()
      l.cracks.add(m.finish())
      l.group.add(l.cracks)
    }
  }
  show(undefined)
  return { pieces, show, dispose: () => { for (const g of pieces) { g.removeFromParent(); g.traverse((x) => { if (x instanceof Mesh) (x.geometry as { dispose(): void }).dispose() }) } skin?.dispose() } }
}
