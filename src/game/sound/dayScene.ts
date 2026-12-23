/**
 * Unit `shell`. Round five: the builder's park as the day's bed hears it (FB_SOUND): its pens and their
 * animals, the guests (more as the park draws more, most while a day runs), the river where it runs, the
 * pens mending on the morning after, how grown the park is for the tune, and what the screen shows. Pure.
 */
import type { Vec2 } from '../../core/geom/vec2.ts'
import { CELL_WORLD_METRES } from '../../core/data/scale.ts'
import { HUNTER_SIGHT } from '../../core/data/animals.ts'
import { DAY_BED, FB_SOUND } from '../../core/data/sound.ts'
import { reading } from '../../core/frontback/hand.ts'
import { H, W, cellOf, xOf, yOf, type FbPark } from '../../core/frontback/park.ts'
import { penMiddle } from '../../core/view/daySounds.ts'
import type { SoundScene } from './scene.ts'

/** What the screen frames, in metres on the site: its middle and its width. */
export interface Framed {
  readonly centre: Vec2
  readonly span: number
}

/** Where the builder stands, as the sound hears it. */
export interface FbMoment {
  readonly park: FbPark
  /** A day running, 0 to 1 of it; null between days. */
  readonly dayShare: number | null
  /** A card is up (a letter, a verdict, the last card): the park goes on behind it. */
  readonly card: boolean
  /** The morning after, nothing done yet since the night. */
  readonly morning: boolean
  readonly framed: Framed | null
}

const M = CELL_WORLD_METRES
const HUNTERS: ReadonlySet<string> = new Set(HUNTER_SIGHT.hunters)
const middleOf = (cell: number): Vec2 => ({ x: (xOf(cell) + 0.5) * M, z: (yOf(cell) + 0.5) * M })

/** The whole site, for a moment with no screen (the sound tools). */
export const WHOLE_SITE: Framed = { centre: { x: (W * M) / 2, z: (H * M) / 2 }, span: Math.max(W, H) * M }

/** The river's cells nearest `centre`, `FB_SOUND.waterPoints` of them, spread along it. */
function waterNear(park: FbPark, centre: Vec2): Vec2[] {
  const water: Vec2[] = []
  for (let c = 0; c < W * H; c++) if (park.terrain[c] === 'water') water.push(middleOf(c))
  water.sort((a, b) => Math.hypot(a.x - centre.x, a.z - centre.z) - Math.hypot(b.x - centre.x, b.z - centre.z))
  // Every other one of the nearest, so the points spread along the river and not round one bend.
  return water.filter((_, i) => i % 3 === 0).slice(0, FB_SOUND.waterPoints)
}

/** How near the frame comes to the site's edge, where the shore begins: 0 deep inland to 1 at the sea. */
function coastOf(framed: Framed): number {
  const half = framed.span / 2
  const gap = Math.max(0, Math.min(framed.centre.x - half, framed.centre.z - half, W * M - (framed.centre.x + half), H * M - (framed.centre.z + half)))
  return Math.max(DAY_BED.shore.nearest, Math.min(1, 1 - gap / framed.span))
}

export function fbSceneOf(m: FbMoment): Extract<SoundScene, { kind: 'day' }> {
  const { park } = m
  const framed = m.framed ?? WHOLE_SITE
  const r = reading(park)
  // Guests a day, as walkers: a murmur between days, arriving through the turnstiles as a day begins.
  const walkers = r.guests / FB_SOUND.perWalker
  const arriving = m.dayShare === null ? 0 : Math.min(1, m.dayShare / FB_SOUND.arriveShare)
  const guests = m.morning ? 0 : m.dayShare === null ? walkers * FB_SOUND.buildShare : walkers * (FB_SOUND.buildShare + (1 - FB_SOUND.buildShare) * arriving)
  const G = FB_SOUND.growth
  return {
    kind: 'day',
    growth: Math.min(1, G.base + G.perRound * park.round + G.perPen * park.pens.length),
    guests: Math.round(guests),
    pens: park.pens.map((p) => {
      const at = penMiddle(p)
      return { at: { x: at.x, z: at.z }, kind: p.species, hunts: HUNTERS.has(p.species) }
    }),
    centre: framed.centre,
    span: framed.span,
    coast: coastOf(framed),
    // Nothing before the first pen but the wind, the sea and the birds; no tune on the morning after until the player acts.
    tune: park.pens.length > 0 && !m.morning,
    water: waterNear(park, framed.centre),
    turnstiles: m.dayShare !== null && arriving < 1 && walkers > 0 ? 1 - arriving : 0,
    mending: park.broken.flatMap((id) => {
      const pen = park.pens.find((p) => p.id === id)
      if (!pen) return []
      const at = penMiddle(pen)
      return [{ x: at.x, z: at.z }]
    }),
    morning: m.morning,
  }
}

/** The cells of the site on a lattice of every `stride`, for reading what the screen shows. */
export const latticeCells = (stride: number): number[] => {
  const cells: number[] = []
  for (let y = 0; y < H; y += stride) for (let x = 0; x < W; x += stride) cells.push(cellOf(x, y))
  return cells
}

/** What the screen frames, from where the lattice's cells fall on it (`screenAt`): the box round those in view. */
export function framedBy(cells: readonly number[], screenAt: (cell: number) => { x: number; y: number } | null, width: number, height: number): Framed | null {
  let [minX, minZ, maxX, maxZ] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const c of cells) {
    const p = screenAt(c)
    if (!p || p.x < 0 || p.y < 0 || p.x > width || p.y > height) continue
    const w = middleOf(c)
    ;[minX, minZ, maxX, maxZ] = [Math.min(minX, w.x), Math.min(minZ, w.z), Math.max(maxX, w.x), Math.max(maxZ, w.z)]
  }
  if (minX === Infinity) return null
  return { centre: { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 }, span: Math.max(M * 4, maxX - minX, maxZ - minZ) }
}
