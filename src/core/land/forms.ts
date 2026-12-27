/**
 * Which tree stands where (532, playtest far-11, 2026-12-27: "the same big tree with its stones and a double lamp stood three times along one path: minded a little"). Every tree of the night was drawn in the first of its
 * kind's forms. Now each has one that no other of its kind has within a look of it, as far as there are so many; where there are not, the one whose like is farthest off. Its kind goes by its place, as it did. The same
 * land always has the same.
 */
import type { LandLevel, LandStand } from '../../contract/land.ts'
import { distance } from '../geom/vec2.ts'
import { noise } from './ground.ts'
import { rockMake } from './bodies.ts'

/** What of a stand is known again: its kind and form, and how large it is. */
export interface Form { readonly key: string; readonly scale: number }
export interface TreeForm extends Form { readonly asset: 'plant.sea-almond' | 'plant.areca'; readonly variant: number }

/** So many forms each tree has (src/assets/looks/brochure/assets/plant.*.ts). */
const FORMS = 3
/** As far as one tree is told from another by night, metres. */
const LOOK = 40

const known = new WeakMap<LandLevel, ReadonlyMap<string, TreeForm>>()
export function treesOf(land: LandLevel): ReadonlyMap<string, TreeForm> {
  let all = known.get(land)
  if (all !== undefined) return all
  const out = new Map<string, TreeForm>(), stood: { readonly s: LandStand; readonly form: TreeForm }[] = []
  for (const s of land.stands) {
    if (s.kind !== 'tree') continue
    const asset = noise(s.at.x, s.at.z) > 0.45 ? 'plant.sea-almond' : 'plant.areca', scale = 0.85 + 0.3 * noise(s.at.z, s.at.x), first = Math.floor(noise(s.at.x + 31, s.at.z + 7) * FORMS)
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
