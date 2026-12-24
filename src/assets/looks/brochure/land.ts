import { random } from './ink.ts'
import type { EntityView } from '../../../contract/view.ts'

// Dimensions are cell counts, as for vergeTiles. The two survey axes
// and the hall's centre column fit in six bits each. No hall means no bridge.
export function coastPiece(
  width: number,
  depth: number,
  gate = -1,
  terrain: readonly EntityView[] = [],
): EntityView {
  if (
    ![width, depth].every((n) => Number.isInteger(n) && n > 0 && n < 64) ||
    !Number.isInteger(gate) ||
    gate < -1 ||
    gate + 1 >= width
  )
    throw RangeError('Invalid coastal site or entrance')
  const base = (width << 12) | (depth << 6) | (gate + 1)
  // The river is immutable and already comes from the map seed. Use
  // its plan as the seed for the three coastal sites. No dependence
  // on removable trees, traversal order, clock or player construction.
  const variant = base + 2 ** 18 * headlands(width, depth, terrain) + 2 ** 44 * riverSeed(terrain)
  return {
    key: 'coast:' + variant,
    asset: 'ground.coast',
    variant,
    at: { x: 12 * width, y: -1, z: 12 * depth },
    facing: 0,
    scale: 1,
    length: null,
    clip: null,
    clipTime: 0,
    tint: 'none',
  }
}

function riverSeed(terrain: readonly EntityView[]) {
  let h = 0
  for (const { asset, at } of terrain)
    if (asset === 'ground.water') {
      const place = Math.floor(at.x / 24) + 64 * Math.floor(at.z / 24)
      const hash = Math.imul(place + 1, 0x9e3779b1)
      h ^= hash ^ (hash >>> 15)
    }
  return h & 511
}

export type Landmark = { kind: 'arch' | 'almond' | 'falls'; x: number; z: number }

/** Local metres on the shelf. Each footprint fits a 33 m circle, entirely
 * outside the survey. The causeway curves up to 18 m east of the gate. */
export function landmarkPieces(variant: number): Landmark[] {
  const { w, d, x } = survey(variant)
  if (w < 120 || d < 80) return []
  const word = Math.floor(variant / 2 ** 44)
  const r = random(Math.imul(word + 7, 0x7f4a7c15))
  const tree = (x !== null && x > 0 ? -1 : 1) * Math.max(77, w * (0.05 + 0.29 * r()))
  const stream = (r() - 0.64) * w
  const west = (r() + 0.08) * d * 0.89
  return [
    { kind: 'almond', x: tree, z: d + 37 },
    { kind: 'arch', x: -w - 40, z: west },
    { kind: 'falls', x: stream, z: -d - 39 },
  ]
}

// The site generator lays two straight ridges of at most seven cells.
// Walk clockwise, counting a corner on both sides. Each contact is a
// contiguous run, even at a corner. Store two starts and lengths above
// the original survey. Use arithmetic above bit 31 to keep both runs.
const runBase = 8192
function headlands(w: number, d: number, terrain: readonly EntityView[]) {
  const edge = new Set<number>()
  const n = 2 * (w + d)
  for (const { asset, at } of terrain)
    if (asset === 'ground.ridge') {
      const i = Math.floor(at.x / 24),
        j = Math.floor(at.z / 24)
      if (!j) edge.add(i)
      if (i === w - 1) edge.add(w + j)
      if (j === d - 1) edge.add(2 * w + d - 1 - i)
      if (!i) edge.add(n - 1 - j)
    }
  let code = 0
  for (let start = 0; start < n; start++) {
    if (!edge.has(start) || edge.has((start + n - 1) % n)) continue
    // The live survey has at most two runs. Bound hand-authored scenery
    // too, so a third contact cannot round away the entrance bits.
    if (code >= runBase) break
    let length = 1
    while (edge.has((start + length) % n)) length++
    code = code * runBase + start + 256 * Math.min(31, length)
  }
  return code
}

export function rockContacts(variant: number) {
  const { w, d } = survey(variant)
  const width = w / 12,
    depth = d / 12
  const n = 2 * (width + depth)
  const contacts: { x: number; z: number }[] = []
  for (let code = Math.floor((variant % 2 ** 44) / 2 ** 18); code > 0; code = Math.floor(code / runBase)) {
    const start = code % 256,
      length = Math.floor((code % runBase) / 256)
    for (let j = 0; j < length; j++) {
      const i = (start + j) % n
      if (i < width) contacts.push({ x: (i + 0.5) * 24 - w, z: -d })
      else if (i < width + depth) contacts.push({ x: w, z: (i - width + 0.5) * 24 - d })
      else if (i < n - depth) contacts.push({ x: w - (i - width - depth + 0.5) * 24, z: d })
      else contacts.push({ x: -w, z: d - (i - n + depth + 0.5) * 24 })
    }
  }
  return contacts
}

export function survey(variant: number) {
  const w = (variant >> 12) & 63,
    d = (variant >> 6) & 63
  const hall = variant & 63
  if (variant < 0 || !w || !d || hall >= w) return { w: 144, d: 96, x: -72 }
  return { w: 12 * w, d: 12 * d, x: hall ? hall * 24 - 12 * w : null }
}

/** Reuse the same occupancy test by day and night. All pieces stay in
 * their own 24 m cell even after turning. Removed cells never re-seed others. */
export function meadowPieces(
  width: number,
  depth: number,
  seed: number,
  clear: (column: number, row: number) => boolean,
): EntityView[] {
  const out: EntityView[] = []
  for (let j = 0; j < depth; j++)
    for (let i = 0; i < width; i++) {
      if (!clear(i, j)) continue
      const r = random(seed ^ Math.imul(i + 1, 0x85ebca6b) ^ Math.imul(j + 1, 0xc2b2ae35))
      const drift = Math.sin(0.74 * i + 1.1 * j + 0.79 * Math.sin(j)) + 0.56 * Math.cos(0.93 * j - 0.7 * i)
      if (r() > 0.27 + 0.27 * drift) continue
      const variant = r() < 0.12 ? 3 : Math.floor(r() * 3)
      out.push({
        key: 'meadow:drift:' + i + ':' + j + ':' + variant,
        asset: 'plant.meadow',
        variant,
        at: { x: 12 + 24 * i + 3 * (r() - 0.5), z: 12 + 24 * j + 3 * (r() - 0.5), y: 0 },
        facing: r() * Math.PI * 2,
        scale: 1,
        length: null,
        clip: null,
        clipTime: 0,
        tint: 'none',
      })
    }
  return out
}

// Group by the surviving floor. The seeded bearing of the oldest tree
// gives each stand a different sheltered side. Preserve surveyed trunks,
// and choose size and species by role in the group. Keep the short forms
// above three metres and the field layer below one.
function grove(e: EntityView, index: number, forest: boolean, opening: boolean): EntityView {
  const form = (e.variant ?? 0) % 3
  const sun = 0.5 + 0.5 * Math.sin(2.31 * e.facing)
  if (e.asset === 'plant.heliconia') return { ...e, variant: 0, scale: 0.86 + 0.14 * sun }
  const scale = index === 0 ? (opening ? 0.72 : 1) : 0.64 + 0.36 * sun
  if (e.asset === 'plant.areca') return { ...e, variant: 1, scale }
  const copper = form === 2 && index === 0
  const species = copper ? 2 : forest && index === 0 ? 0 : sun < 0.52 ? 1 : 0
  return { ...e, scale, variant: 3 + species }
}

/** Pass the plan after removing penned floors. The builder names a forest
 * tree with its floor's key plus :tree:n. Preserve the first at every edge,
 * along with the exposed edge. Only standing woodland grows new saplings. */
export function landForms(entities: readonly EntityView[]): EntityView[] {
  const woods = new Set(entities.filter((e) => e.asset === 'ground.forest').map((e) => e.at.x + ',' + e.at.z))
  const pens = entities.filter((e) => e.asset === 'ground.pen')
  const floors = new Set(entities.filter((e) => e.asset === 'ground.forest').map((e) => e.key))
  const paving = new Set(
    entities
      .filter((e) => e.asset === 'ground.path' || e.asset === 'ground.service-road')
      .map((e) => e.at.x + ',' + e.at.z),
  )
  const rivers = new Set(entities.filter((e) => e.asset === 'ground.water').map((e) => e.at.x + ',' + e.at.z))
  const edges = new Map<string, EntityView>()
  const forms = entities
    .filter((e) => !e.key.startsWith('sapling:'))
    .map((e) => {
      const { x, z } = e.at
      const col = Math.floor(x / 24),
        row = Math.floor(z / 24)
      if (e.asset === 'plant.sea-almond' && (e.variant ?? 0) < 3) {
        // A remaining forest tree without its floor belongs to a paddock.
        const floor = e.key.split(':tree:')[0]!
        if (floor.startsWith('terrain:') && !floors.has(floor)) return e
        if (pens.some((p) => Math.max(Math.abs(x - p.at.x), Math.abs(z - p.at.z)) < (p.length ?? 0) / 2)) return e
        return { ...e, variant: 3 + (e.variant ?? 0) }
      }
      if (e.asset === 'ground.forest') {
        const mask =
          Number(woods.has(x + ',' + (z - 24))) +
          2 * Number(woods.has(x + 24 + ',' + z)) +
          4 * Number(woods.has(x + ',' + (z + 24))) +
          8 * Number(woods.has(x - 24 + ',' + z))
        const floor = { ...e, variant: mask }
        if (mask !== 15) edges.set(e.key, floor)
        return floor
      }
      if (e.asset !== 'ground.ridge' && e.asset !== 'ground.water') return e
      const form =
        e.asset === 'ground.water' ? (col * 3 + row) & 7 : Math.abs(Math.floor(col * 0.43 + row * 1.47)) % 3
      let mask = (e.variant ?? 0) & 15
      const cut = e.asset === 'ground.ridge' && paving.has(x + ',' + z)
      // Consecutive cut cells share a level opening, never two end walls.
      if (cut) {
        if (paving.has(x + ',' + (z - 24))) mask &= ~1
        if (paving.has(x + 24 + ',' + z)) mask &= ~2
        if (paving.has(x + ',' + (z + 24))) mask &= ~4
        if (paving.has(x - 24 + ',' + z)) mask &= ~8
      }
      // Four squares of water that meet are water in the middle too. Each drawn as a bend, they left a ring of sand there
      // that three players took for a thing (day-1, 2026-12-23: "the round thing in the river").
      let full = 0
      if (e.asset === 'ground.water')
        [[24, -24], [24, 24], [-24, 24], [-24, -24]].forEach(([dx, dz], i) => {
          if (mask & (1 << i) && mask & (1 << ((i + 1) % 4)) && rivers.has(x + dx! + ',' + (z + dz!))) full |= 1 << i
        })
      return { ...e, variant: mask + 16 * form + (cut ? 64 : 0) + 128 * full }
    })
  const anchors = new Map(
    forms.filter((e) => e.key.endsWith(':tree:0')).map((e) => [e.key.split(':tree:')[0]!, e]),
  )
  const open = (e: EntityView) =>
    Math.sin(0.068 * e.at.x - 0.042 * e.at.z) + 0.67 * Math.cos(0.076 * e.at.z) > 0.79
  const stands = new Map<string, EntityView[]>()
  const grown: EntityView[] = []
  for (const e of forms) {
    const [key, suffix] = e.key.split(':tree:')
    const anchor = anchors.get(key!)
    const forest = floors.has(key!)
    const index = Number(suffix)
    if (!anchor || !Number.isInteger(index) || (!forest && !key!.startsWith('meadow:'))) {
      grown.push(e)
      continue
    }
    const floor = edges.get(key!)
    if (index && floor) {
      const dx = e.at.x - floor.at.x,
        dz = e.at.z - floor.at.z
      const mask = floor.variant!
      const margin = Math.min(
        mask & 1 ? 24 : 12 + dz,
        mask & 2 ? 24 : 12 - dx,
        mask & 4 ? 24 : 12 - dz,
        mask & 8 ? 24 : 12 + dx,
      )
      if (margin < 7 + 3 * Math.sin(0.53 * e.at.x - 0.49 * e.at.z)) continue
    }
    // A hand-authored stand can start with a palm rather than an almond.
    if (forest && anchor.asset !== 'plant.sea-almond') {
      grown.push(e)
      continue
    }
    const opening = forest && open(anchor)
    if (
      index &&
      e.asset !== 'plant.heliconia' &&
      (opening || Math.hypot(e.at.x - anchor.at.x, e.at.z - anchor.at.z) < 4.5)
    )
      continue
    const plant = grove(e, index, forest, opening)
    grown.push(plant)
    if (forest) {
      const stand = stands.get(key!) ?? []
      stand.push(plant)
      stands.set(key!, stand)
    }
  }
  // Little groups of suckers grow from the shelter of a mature stem.
  // Leave entire neighbouring stands open, and no overhang into a cell
  // a player can clear. The silhouettes share the existing tree batches.
  for (const floor of forms) {
    const stem = anchors.get(floor.key),
      stand = stands.get(floor.key)
    if (!stem || !stand || open(stem)) continue
    const r = random(Math.floor(stem.facing * 1e6))
    const count = 3 + Math.floor(4 * r())
    for (let n = 0; n < 24 && stand.length < count + 3; n++) {
      const a = stem.facing + 2.4 * n
      const reach = 4 + 8 * r()
      const x = stem.at.x + reach * Math.sin(a),
        z = stem.at.z + reach * Math.cos(a)
      const scale = 0.62 + 0.38 * r()
      if (Math.max(Math.abs(x - floor.at.x), Math.abs(z - floor.at.z)) + 4.25 * scale > 12) continue
      if (stand.some((p) => Math.hypot(p.at.x - x, p.at.z - z) < 4.1)) continue
      const tree = {
        ...stem,
        key: 'sapling:' + floor.key + ':' + n,
        at: { x, z, y: stem.at.y },
        facing: a,
        scale,
        variant: r() > 0.69 ? 4 : 3,
      }
      stand.push(tree)
      grown.push(tree)
    }
  }
  return grown
}

/** Small understorey on empty day cells only. Its taller, salt-tolerant
 * shrubs follow broken fingers of the coast two or three cells inland.
 * Test the same mask as the flowers, including the pen and road setbacks. */
export function scrubPieces(
  width: number,
  depth: number,
  seed: number,
  clear: (i: number, j: number) => boolean,
): EntityView[] {
  const pieces: EntityView[] = []
  for (let j = 0; j < depth; j++)
    for (let i = 0; i < width; i++) {
      if (!clear(i, j)) continue
      const r = random(seed ^ Math.imul(i + 79, 0xb5297a4d) ^ Math.imul(j + 17, 0x68e31da4))
      const reach = Math.min(i, j, width - 1 - i, depth - 1 - j)
      const head = Math.sin(0.58 * i + 0.9 * j) + 0.63 * Math.cos(0.89 * i - 0.57 * j)
      const edge = reach < 1.6 + 1.35 * head
      if (r() > (edge ? 0.73 : 0.19 + 0.18 * head)) continue
      const variant = edge && r() < 0.53 ? 5 : 4
      pieces.push({
        key: 'meadow:scrub:' + i + ':' + j + ':' + variant,
        asset: 'plant.meadow',
        variant,
        at: { x: 12 + 24 * i + 3.6 * (r() - 0.5), z: 12 + 24 * j + 3.6 * (r() - 0.5), y: 0 },
        scale: 1,
        facing: r() * 2 * Math.PI,
        length: null,
        clip: null,
        clipTime: 0,
        tint: 'none',
      })
    }
  return pieces
}
