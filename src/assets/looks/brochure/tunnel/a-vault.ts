import { BufferGeometry, Float32BufferAttribute, Color } from 'three'
import type { V } from '../ink.ts'
import { TUNNEL_ART, type Side, type TunnelHand, type TunnelSpot } from './seam.ts'

export const sides = [-1, 1] as const
const { halfM, topM } = TUNNEL_ART
// Half section, from the rebate in the sill to the ridge. The last pair is
// the outward direction at a mitre, shared by ironwork and broken glass.
export const section = [
  [halfM, 0.81, 1, 0], [halfM, 6.1, 1, 0.22], [5.16, 7.9, 0.76, 0.73],
  [3.04, 9.04, 0.31, 0.96], [0, topM, 0, 1],
] as const

export function point(p: TunnelSpot, x: number, y: number, along = 0): V {
  return [p.at[0] + p.right[0] * x + p.ahead[0] * along, p.at[1] + y, p.at[2] + p.right[2] * x + p.ahead[2] * along]
}

export function mix(a: V, b: V, t: number): V {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
}

export function rim(p: TunnelSpot, s: Side, j: number, out = 0, along = 0): V {
  const [x, y, dx, dy] = section[j]!
  return point(p, s * (x + dx * out), y + (j ? p.rise : 0) + dy * out, along)
}

// A coordinate on one of the four flats of the glass. The joints are
// straight from rib to rib, including where the roof starts to dive.
export function sheet(a: TunnelSpot, b: TunnelSpot, s: Side, j: number, out = 0) {
  const lo = rim(a, s, j, out), hi = rim(a, s, j + 1, out)
  const endLo = rim(b, s, j, out), endHi = rim(b, s, j + 1, out)
  return (u: number, v: number) => mix(mix(lo, hi, v), mix(endLo, endHi, v), u)
}

// The foot picks up the grass, the turn of the roof the brightest band of sky.
// Split colours at the folds so the two streaks of sky hold even at park scale.
const shades = [
  ['#087b99', '#8cefeb', '#1288aa', '#c8fff4'],
  ['#079cb8', '#79f5fa', '#0588ae', '#3bdef6'],
  ['#75f4ff', '#f0fff9', '#36d5ee', '#d1fffe'],
  ['#16afd1', '#6ee5f3', '#1198c2', '#40daed'],
].map((row) => row.map((c) => new Color(c)))

export const panes: TunnelHand['panes'] = (ribs, gone) => {
  const positions: number[] = [], colors: number[] = []
  for (let i = 0; i + 1 < ribs.length; i++) for (const s of sides) {
    if (gone?.(i, s)) continue
    const a = ribs[i]!, b = ribs[i + 1]!
    for (const [j, palette] of shades.entries()) {
      const at = sheet(a, b, s, j)
      const t = (4 + Math.sin(i * 1.32 + s * 2 + j) * 3) / 9
      const low = palette[0]!.clone().lerp(palette[2]!, t), high = palette[1]!.clone().lerp(palette[3]!, t)
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) {
        positions.push(...at(u, v))
        const c = v ? high : low
        const light = u ? 0.84 : 1
        colors.push(c.r * light, c.g * light, c.b * light)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return g
}
