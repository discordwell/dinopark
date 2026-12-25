/**
 * R374: the kiosks along an area's walks (KIOSKS). A third of them are lit, each with something small on its counter; the others are shut and dark. Of the night across the
 * island alone: a park's own night has its kiosks as they were.
 */
import type { LandThing } from '../../contract/land.ts'
import type { BreachLevel } from '../../contract/level.ts'
import type { LooseRounds } from '../../contract/ownHands.ts'
import { KIOSKS, LOOSE } from '../data/ownHands.ts'
import * as exact from '../geom/exactMath.ts'
import { distance, type Vec2 } from '../geom/vec2.ts'
import { groundAt } from '../ground/world.ts'
import { thingLies } from '../land/rests.ts'
import { createRng } from '../rng.ts'

/** Whether this night's kiosks say by their light which of them holds something. */
const tells = (level: Pick<BreachLevel, 'rooms'>): boolean => level.rooms?.some((r) => r.hall !== undefined) === true

const kiosksOf = ({ land }: Pick<BreachLevel, 'land'>): readonly LandThing[] => (land?.things ?? []).filter((t) => t.asset === 'prop.ices' && land!.gone?.includes(`land:thing:${t.id}`) !== true)

/** The kiosks that stand dark and shut, by their ids. */
export function darkKiosks(level: Pick<BreachLevel, 'land' | 'loose' | 'rooms'>): ReadonlySet<string> {
  if (!tells(level) || level.loose === undefined) return new Set()
  const lit = new Set(level.loose.map((r) => r.kiosk))
  return new Set(kiosksOf(level).map((t) => t.id).filter((id) => !lit.has(id)))
}

/** The loose rounds of an area with some of them on its kiosks' counters: as many in all as before. */
export function withKiosks(level: BreachLevel, laid: readonly LooseRounds[], stands: (p: Vec2) => boolean): readonly LooseRounds[] {
  if (!tells(level)) return laid
  const place = (t: LandThing, x: number, z: number): Vec2 => ({ x: t.at.x + x * exact.cos(t.facing) + z * exact.sin(t.facing), z: t.at.z - x * exact.sin(t.facing) + z * exact.cos(t.facing) })
  const all = kiosksOf(level), rng = createRng(level.seed).fork(`kiosks:${level.rooms!.find((r) => r.hall !== undefined)!.hall!}`), open = all.filter((t) => stands(place(t, KIOSKS.on.x, KIOSKS.before))), chosen: LandThing[] = []
  // Far from one another, so that from one the next is a way off.
  for (let most = Math.min(open.length, Math.round(all.length * KIOSKS.share)); chosen.length < most; ) {
    const far = (t: LandThing): number => Math.min(...chosen.map((c) => distance(c.at, t.at)))
    chosen.push(chosen.length === 0 ? open[rng.int(open.length)]! : open.filter((t) => !chosen.includes(t)).reduce((a, t) => (far(t) > far(a) ? t : a)))
  }
  const out = [...laid]
  const at = (t: LandThing): Pick<LooseRounds, 'at' | 'on' | 'kiosk' | 'before' | 'facing'> => {
    const p = place(t, KIOSKS.on.x, KIOSKS.on.z)
    return { at: p, on: thingLies((x, z) => groundAt(level, { x, z }), 'prop.ices', t.at, t.facing)(p.x, p.z) + KIOSKS.on.y, kiosk: t.id, before: place(t, KIOSKS.on.x, KIOSKS.before), facing: t.facing + 0.4 + rng.next() }
  }
  // The area's roll, and one of the two heaps on what stands in its houses, go out to a kiosk whole.
  const goes = [out.findIndex((r) => r.what === 'roll'), out.findIndex((r) => r.what === 'rounds' && r.on !== undefined)].filter((i) => i >= 0)
  for (const t of chosen) {
    const i = goes.shift()
    if (i !== undefined) { out[i] = { ...out[i]!, ...at(t) }; continue }
    const from = out.reduce((a, r, n) => (r.kiosk === undefined && r.rounds > (out[a]?.rounds ?? KIOSKS.leaves) ? n : a), -1)
    if (from < 0) break
    const left = out[from]!.rounds - 1
    out[from] = { ...out[from]!, rounds: left, what: left >= LOOSE.box ? 'box' : 'rounds' }
    out.push({ id: out.length, ...at(t), what: 'rounds', rounds: 1 })
  }
  return out
}
