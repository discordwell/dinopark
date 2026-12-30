/**
 * The sunk pens as one on his feet sees them (R444): their ground as deep as the night has it, walls of stone round it, a low wall where guests look in over it, and the
 * keepers' ramp. From above the day paints that drop on level ground (dayRelief.ts); beside it that was a pale strip in the grass and nothing that held an animal.
 */
import type { Mesh } from 'three'
import { Cut, lookStock, tile, type V } from '../../assets/looks/brochure/index.ts'
import type { LandSide } from '../../contract/land.ts'
import { CELL_WORLD_METRES as M } from '../../core/data/scale.ts'
import { TURNS, sideOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { tunnelsOf } from '../../core/frontback/tunnel.ts'
import type { Relief } from '../../core/view/dayRelief.ts'
import { backGate } from './backGate.ts'
import { fbPenEnds } from './fbScene.ts'
import { fromBelow } from './staffway.ts'

export interface SunkPen {
  readonly pen: number
  /** Its keepers come up from below, at a door on its own floor. */
  readonly below?: true
  readonly x0: number
  readonly z0: number
  readonly x1: number
  readonly z1: number
  /** Metres its ground lies under the lawn. */
  readonly deep: number
  /** Where guests look in, with no fence between. */
  readonly looks: readonly LandSide[]
  /** The keepers' gate, and the way in from it; null where none stands (backGate.ts). */
  readonly back: { readonly x: number; readonly z: number; readonly in: readonly [number, number] } | null
}
/** Metres of lawn left inside its fence, to its wall's edge. */
export const LIP = 0.3
/** The low wall: as high as his knees and over them, so that he stops at it, and sees down behind it. */
const LOW = { high: 0.62, thick: 0.5 } as const
const RAMP = { wide: 5, long: 9 } as const
const STONE = { face: '#9c8f7a', dark: '#877a66', foot: '#6f6552', coping: '#e6dabf', earth: '#b98f5c' } as const

/** Those guests look in to over a drop, but for one a ride goes through in glass: that stands on the lawn's level. */
export function sunkPens(r: Relief, site: FbPark): readonly SunkPen[] {
  if (!r.drops.length) return []
  const glass = tunnelsOf(site)
  return site.pens.flatMap((p): SunkPen[] => {
    const drops = r.drops.filter((d) => d.pen === p.id), side = sideOf(p) * M, x0 = xOf(p.corner) * M, z0 = yOf(p.corner) * M
    if (!drops.length || glass.some((t) => t.place.cells.has(p.corner))) return []
    const { gate } = fbPenEnds(p).back, moved = backGate(site, p), by = (moved?.by ?? 0) * M, inward = { north: [0, 1], south: [0, -1], west: [1, 0], east: [-1, 0] } as const
    // Its back faces the other way from its front.
    return [{ pen: p.id, ...(fromBelow(p) ? { below: true as const } : {}), x0, z0, x1: x0 + side, z1: z0 + side, deep: drops[0]!.deep, looks: drops.map((d) => d.side), back: moved && { x: gate.x + (p.turn === 'north' || p.turn === 'south' ? by : 0), z: gate.z + (p.turn === 'north' || p.turn === 'south' ? 0 : by), in: inward[TURNS[(TURNS.indexOf(p.turn) + 2) % 4]!] } }]
  })
}
/** Metres the ground of a sunk pen lies under the lawn at a place; nothing elsewhere. */
export function sunkAt(pens: readonly SunkPen[], x: number, z: number): number {
  for (const p of pens) if (x > p.x0 + LIP && x < p.x1 - LIP && z > p.z0 + LIP && z < p.z1 - LIP) return p.deep
  return 0
}

export function sunkMesh(pens: readonly SunkPen[]): Mesh {
  const m = new Cut(lookStock('builder'))
  m.surface = tile.outcrop
  for (const p of pens) {
    const [x0, z0, x1, z1] = [p.x0 + LIP, p.z0 + LIP, p.x1 - LIP, p.z1 - LIP], y = -p.deep
    const corners = { north: [x0, z0, x1, z0], south: [x1, z1, x0, z1], west: [x0, z1, x0, z0], east: [x1, z0, x1, z1] } as const
    for (const side of ['north', 'south', 'west', 'east'] as const) {
      const [ax, az, bx, bz] = corners[side], n = Math.round(Math.hypot(bx - ax, bz - az) / 3), at = (k: number, h: number): V => [ax + ((bx - ax) * k) / n, h, az + ((bz - az) * k) / n]
      for (let k = 0; k < n; k++) for (const [h0, h1, ink] of [[y, y + 0.34, STONE.foot], [y + 0.34, y * 0.45, k % 2 ? STONE.face : STONE.dark], [y * 0.45, 0, k % 2 ? STONE.dark : STONE.face]] as const) m.quad(ink, at(k, h0), at(k + 1, h0), at(k + 1, h1), at(k, h1))
      const [cx, cz, along, across] = [(ax + bx) / 2, (az + bz) / 2, Math.hypot(bx - ax, bz - az) + LIP * 2, LOW.thick], over = side === 'north' || side === 'south', out = LIP * (side === 'north' || side === 'west' ? -1 : 1)
      if (p.looks.includes(side)) {
        const [w, d, px, pz] = over ? [along, across, cx, cz + out] : [across, along, cx + out, cz]
        m.box(STONE.face, px, (LOW.high - 0.1) / 2, pz, w, LOW.high - 0.1, d)
        m.box(STONE.coping, px, LOW.high - 0.05, pz, w + 0.14, 0.1, d + 0.14)
      }
    }
    // From below its keepers come out on its own floor.
    if (p.below || !p.back) continue
    // Down to it from the keepers' gate.
    const { x, z, in: [ix, iz] } = p.back, h = RAMP.wide / 2, bx = x + ix * LIP, bz = z + iz * LIP, ex = bx + ix * RAMP.long, ez = bz + iz * RAMP.long, sx = -iz * h, sz = ix * h
    m.quad(STONE.earth, [bx + sx, 0, bz + sz], [bx - sx, 0, bz - sz], [ex - sx, y, ez - sz], [ex + sx, y, ez + sz])
    for (const s of [-1, 1]) m.tri(STONE.dark, [bx + sx * s, 0, bz + sz * s], [bx + sx * s, y, bz + sz * s], [ex + sx * s, y, ez + sz * s])
  }
  const mesh = m.finish(false)
  mesh.name = 'the drops'
  return mesh
}
