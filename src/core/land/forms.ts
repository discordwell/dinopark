/**
 * Which tree stands where (532, playtest far-11, 2026-12-27: "the same big tree with its stones and a double lamp stood three times along one path: minded a little"). Every tree of the night was drawn in the first of its
 * kind's forms. Now each has one that no other of its kind has within a look of it, as far as there are so many; where there are not, the one whose like is farthest off. Its kind goes by its place, as it did. The same
 * land always has the same.
 */
import type { LandLevel, LandStand } from '../../contract/land.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundOf, noise, surfaceAt } from './ground.ts'
import { rockMake } from './bodies.ts'

/** What of a stand is known again: its kind and form, and how large it is. */
export interface Form { readonly key: string; readonly scale: number }
export interface TreeForm extends Form { readonly asset: 'plant.sea-almond' | 'plant.areca'; readonly variant: number }

/** So many forms each tree has (src/assets/looks/brochure/assets/plant.*.ts). */
const FORMS = 3
/** As far as one tree is told from another by night, metres. */
const LOOK = 40

/**
 * 642 (playtest day-6, 13257, 2026-12-27: "a trunk ... fills the picture half transparent"): on a bank, over the foot of a broad tree, his head went into its crown. Nobody is stopped by leaves, so where that would hang at a head there stands a palm,
 * whose own is five metres up. `low`: the lowest of a broad tree's crown, metres over its foot, `out` that far from its trunk; `head`: clear over the ground there; its foot goes down to the lowest ground `foot` round it (rests.ts).
 */
export const CROWN = { low: 2.8, out: [0.9, 1.7, 2.4], head: 1.9, foot: 0.45 } as const
export function atHead(land: LandLevel, at: Vec2, scale: number): boolean {
  const g = groundOf(land), round = (r: number): number[] => ROUND.map(([x, z]) => surfaceAt(g, at.x + r * x, at.z + r * z))
  const under = Math.min(...round(CROWN.foot)) + CROWN.low * scale - CROWN.head
  return CROWN.out.some((r) => round(r * scale).some((y) => y > under))
}
const ROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]] as const

const known = new WeakMap<LandLevel, ReadonlyMap<string, TreeForm>>()
export function treesOf(land: LandLevel): ReadonlyMap<string, TreeForm> {
  let all = known.get(land)
  if (all !== undefined) return all
  const out = new Map<string, TreeForm>(), stood: { readonly s: LandStand; readonly form: TreeForm }[] = []
  for (const s of land.stands) {
    if (s.kind !== 'tree') continue
    const scale = 0.85 + 0.3 * noise(s.at.z, s.at.x), asset = noise(s.at.x, s.at.z) > 0.45 && !atHead(land, s.at, scale) ? 'plant.sea-almond' : 'plant.areca', first = Math.floor(noise(s.at.x + 31, s.at.z + 7) * FORMS)
    // How near the nearest of each form is, as far as a look goes.
    const near = Array.from({ length: FORMS }, () => LOOK)
    for (const o of stood) if (o.form.asset === asset) near[o.form.variant] = Math.min(near[o.form.variant]!, distance(o.s.at, s.at))
    let variant = first
    for (let k = 1; k < FORMS; k++) { const v = (first + k) % FORMS; if (near[v]! > near[variant]!) variant = v }
    const form: TreeForm = { key: `${asset}:${variant}`, asset, variant, scale }
    out.set(s.id, form)
    stood.push({ s, form })
  }
  known.set(land, (all = out))
  return all
}

/** The form of a tree or a rock. */
export const formOf = (land: LandLevel, s: LandStand): Form => treesOf(land).get(s.id) ?? { key: `${s.kind}:${rockMake(s.at)}`, scale: s.radius }
