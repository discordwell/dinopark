/**
 * What grows and lies on ground nobody has built on: a thicket, a group of boulders or a great fallen trunk in the middle of one open
 * square in six or seven, by the map's seed and the shape of its land alone. The day draws these (assets/looks/brochure/assets/growth.clump.ts)
 * and the night has these and no others to hide behind (land/lay.ts), so what he creeps into at night is what he saw from above.
 * Whatever is built on a square takes its clump away, by day and by night.
 */
import type { Growth } from '../../contract/park.ts'
import { CLUMPS, GROWTH, LOOKS, type ClumpPart, type GrowthKind } from '../data/growth.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { cos, sin } from '../geom/exactMath.ts'
import { hash, noise } from '../land/ground.ts'
import { H, KIND, N, W, onSquares, xOf, yOf, type FbPark } from './park.ts'
import { spotsOf, sxOf, syOf } from './pieces.ts'
import { SCENERY, SPOT } from '../data/scenery.ts'

type Ground = Pick<FbPark, 'mapSeed' | 'terrain' | 'kind' | 'decor' | 'coasters' | 'owner' | 'squares' | 'below'>

/** What grows on the bare land, before anything is built. */
const wild = new WeakMap<FbPark['terrain'], { readonly seed: number; readonly all: readonly Growth[] }>()
function wildOf({ terrain, mapSeed }: Pick<Ground, 'terrain' | 'mapSeed'>): readonly Growth[] {
  const known = wild.get(terrain)
  if (known?.seed === mapSeed) return known.all
  // Two areas of one island have one seed: the land itself tells them apart.
  let salt = mapSeed | 0
  for (let c = 0; c < N; c++) if (terrain[c] !== 'open') salt = Math.imul(salt ^ (c + 1), 0x01000193)
  const { every, gather, second, stray, about, ridge, wet, plain } = GROWTH, begun = new Map<number, GrowthKind>(), roll = (k: number, c: number): number => hash(salt + k, c)
  const kindAt = (c: number): GrowthKind => {
    const weight = { rock: 0.2, thicket: 0.2, wood: plain }, [x, y] = [xOf(c), yOf(c)]
    for (let j = Math.max(0, y - about); j <= Math.min(H - 1, y + about); j++) for (let i = Math.max(0, x - about); i <= Math.min(W - 1, x + about); i++) {
      const t = terrain[j * W + i], near = 1 / Math.max(1, Math.abs(i - x) + Math.abs(j - y) - 1)
      if (t === 'ridge') weight.rock += ridge * near
      if (t === 'water' || t === 'forest') weight.thicket += wet * near
    }
    let left = roll(6, c) * (weight.rock + weight.thicket + weight.wood)
    for (const k of ['rock', 'thicket'] as const) if ((left -= weight[k]) < 0) return k
    return 'wood'
  }
  for (let c = 0; c < N; c++) {
    if (terrain[c] !== 'open' || begun.has(c)) continue
    const [x, y] = [xOf(c), yOf(c)]
    // It gathers: here some of it, there a long stretch with nothing.
    if (roll(1, c) > every * (1 - gather + 2 * gather * noise((x + (salt & 255)) / 4.3, (y + ((salt >> 8) & 255)) / 4.3))) continue
    const kind = kindAt(c)
    begun.set(c, kind)
    // And now and then a second one beside it, of its own kind, to go to from the first.
    const beside = x + 1 < W && roll(7, c) < 0.5 ? c + 1 : y + 1 < H ? c + W : c
    if (roll(8, c) < second && beside !== c && terrain[beside] === 'open') begun.set(beside, kind)
  }
  const all = [...begun].sort((a, b) => a[0] - b[0]).map(([c, kind]): Growth => {
    const of = LOOKS[kind]
    return { cell: c, at: { x: (xOf(c) + 0.5) * M + stray * (2 * roll(2, c) - 1), z: (yOf(c) + 0.5) * M + stray * (2 * roll(3, c) - 1) }, yaw: roll(4, c) * 6.283, look: of[Math.floor(roll(5, c) * of.length)]! }
  })
  wild.set(terrain, { seed: mapSeed, all })
  return all
}

/** What of it stands on the squares that are `free`, for a park that says no more of itself. */
export const growsOn = (park: Pick<Ground, 'terrain' | 'mapSeed'>, free: (cell: number) => boolean): readonly Growth[] => wildOf(park).filter((g) => free(g.cell))

/** What of it still stands: on squares with nothing on them, nor on `also` (the riders' way), and clear of his garden. */
export function growthOf(park: Ground, also: readonly number[] = []): readonly Growth[] {
  const all = wildOf(park), taken = new Set(also), { kind, owner, decor, coasters } = park
  const rails = new Set(coasters?.map((c) => c.id))
  const railed = (c: number): boolean => rails.size > 0 && ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const).some(([dx, dy]) => {
    const [x, y] = [xOf(c) + dx, yOf(c) + dy], n = y * W + x
    return x >= 0 && y >= 0 && x < W && y < H && kind[n] === KIND.building && rails.has(owner[n]!)
  })
  // The squares his pieces lie on, of the finer ones they are laid by.
  const laid = new Set<number>()
  for (const p of decor ?? []) if (SCENERY[p.kind].place !== 'works') for (const s of spotsOf(p) ?? []) laid.add(syOf(s) * 4096 + sxOf(s))
  const clear = ({ at }: Growth): boolean => {
    const r = GROWTH.reach + 0.5, [x0, x1, z0, z1] = [at.x - r, at.x + r, at.z - r, at.z + r].map((v) => Math.floor(v / SPOT.metres)) as [number, number, number, number]
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (laid.has(z * 4096 + x)) return false
    return true
  }
  // Whoever digs a tunnel there takes it away, as he does for a road: it lies open to the sky, under glass.
  return all.filter((g) => kind[g.cell] === KIND.free && (park.below?.[g.cell] ?? -2) === -2 && onSquares(park, g.cell) && !taken.has(g.cell) && !railed(g.cell) && (laid.size === 0 || clear(g)))
}

/** The parts of one, where they stand on the ground. */
export function partsOfGrowth(g: Pick<Growth, 'at' | 'yaw' | 'look'>): readonly ClumpPart[] {
  const [s, c] = [sin(g.yaw), cos(g.yaw)]
  return CLUMPS[g.look]!.map((p) => ({ ...p, x: g.at.x + p.x * c + p.z * s, z: g.at.z - p.x * s + p.z * c, yaw: p.yaw + g.yaw }))
}
