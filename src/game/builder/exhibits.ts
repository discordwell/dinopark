/** art/exhibits: every pen's floor is its animal's habitat. The plan's plain pen tile and the meadow's trees inside the fence give way to the kit's exhibit. */
import type { EntityView, ExhibitRecord } from '../../contract/view.ts'
import { exhibitPieces } from '../../assets/looks/brochure/index.ts'

const MEADOW_TREE = /^terrain:\d+:tree:/

/** The still scenery with each pen's exhibit in place of its plain floor. Laid again for a pen only when it or the scenery around it changes. */
export function penExhibits(): (still: readonly EntityView[], pens: readonly ExhibitRecord[], all: readonly EntityView[]) => readonly EntityView[] {
  const laid = new Map<string, readonly EntityView[]>()
  return (still, pens, all) => {
    if (pens.length === 0) return still
    const inside = (x: number, z: number) => pens.some((p) => x >= p.x && x < p.x + p.span && z >= p.z && z < p.z + p.span)
    const out = still.filter((e) => e.asset !== 'ground.pen' && !(MEADOW_TREE.test(e.key) && inside(e.at.x, e.at.z)))
    const seen = new Set<string>()
    for (const p of pens) {
      const tint = all.find((e) => e.key === `pen:${p.pen}:ground`)?.tint ?? 'none'
      const key = `${p.pen}:${p.species}:${p.x}:${p.z}:${p.span}:${p.feeding?.x},${p.feeding?.z}:${tint}:${all.length}:${p.look?.ground},${p.look?.plants}`
      seen.add(key)
      let floor = laid.get(key)
      if (!floor) {
        floor = exhibitPieces(p.species, p, p.pen, all, p.look).map((e) => ({ ...e, tint }))
        laid.set(key, floor)
      }
      out.push(...floor)
    }
    for (const key of laid.keys()) if (!seen.has(key)) laid.delete(key)
    return out
  }
}
