/**
 * What grows and lies on ground nobody has built on: a clump of ferns, rocks or a fallen trunk in the middle of one open
 * square in a few, by the map's seed and the shape of its land alone. The day draws these (assets/looks/brochure/assets/growth.clump.ts)
 * and the night has these and no others to hide behind (land/lay.ts), so what he creeps into at night is what he saw from above.
 * Whatever is built on a square takes its clump away, by day and by night.
 */
import type { Growth } from '../../contract/park.ts'
import { CLUMPS, GROWTH, type ClumpPart } from '../data/growth.ts'
import { CELL_WORLD_METRES as M } from '../data/scale.ts'
import { cos, sin } from '../geom/exactMath.ts'
import { hash, noise } from '../land/ground.ts'
import { H, KIND, N, W, xOf, yOf, type FbPark } from './park.ts'
import { spotsOf, sxOf, syOf } from './pieces.ts'
import { SCENERY, SPOT } from '../data/scenery.ts'

type Ground = Pick<FbPark, 'mapSeed' | 'terrain' | 'kind' | 'decor' | 'coasters' | 'owner'>

/** What grows on the bare land, before anything is built. */
const wild = new WeakMap<FbPark['terrain'], { readonly seed: number; readonly all: readonly Growth[] }>()
function wildOf({ terrain, mapSeed }: Pick<Ground, 'terrain' | 'mapSeed'>): readonly Growth[] {
  const known = wild.get(terrain)
  if (known?.seed === mapSeed) return known.all
  // Two areas of one island have one seed: the land itself tells them apart.
  let salt = mapSeed | 0
  for (let c = 0; c < N; c++) if (terrain[c] !== 'open') salt = Math.imul(salt ^ (c + 1), 0x01000193)
  const all: Growth[] = [], { every, gather, stray } = GROWTH
  for (let c = 0; c < N; c++) {
    if (terrain[c] !== 'open') continue
    const [x, y] = [xOf(c), yOf(c)], roll = (k: number): number => hash(salt + k, c)
    // It gathers: here a few squares of it together, there a clearing.
    if (roll(1) > every * (1 - gather + 2 * gather * noise((x + (salt & 255)) / 3.1, (y + ((salt >> 8) & 255)) / 3.1))) continue
    all.push({ cell: c, at: { x: (x + 0.5) * M + stray * (2 * roll(2) - 1), z: (y + 0.5) * M + stray * (2 * roll(3) - 1) }, yaw: roll(4) * 6.283, look: Math.floor(roll(5) * CLUMPS.length) })
  }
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
  return all.filter((g) => kind[g.cell] === KIND.free && !taken.has(g.cell) && !railed(g.cell) && (laid.size === 0 || clear(g)))
}

/** The parts of one, where they stand on the ground. */
export function partsOfGrowth(g: Pick<Growth, 'at' | 'yaw' | 'look'>): readonly ClumpPart[] {
  const [s, c] = [sin(g.yaw), cos(g.yaw)]
  return CLUMPS[g.look]!.map((p) => ({ ...p, x: g.at.x + p.x * c + p.z * s, z: g.at.z - p.x * s + p.z * c, yaw: p.yaw + g.yaw }))
}
