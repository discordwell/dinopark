/**
 * The zoo's garden on the island (R420): it lies there to be set out again for nothing, wherever he likes. What came is written down once, at the landing, and
 * never changes; what of it is still to be set out is that, less what stands. So whatever is taken up, or built over, or goes with its ground, lies there again by itself.
 */
import type { Brought, FbPark } from '../frontback/park.ts'
import type { Isle } from './state.ts'

const left = new WeakMap<Isle['areas'], { readonly of: readonly Brought[]; readonly left: readonly Brought[] }>()
const NONE: readonly Brought[] = []
/** What is still to be set out: every line that came, with how many of it are left. */
export function broughtLeft({ brought, areas }: Pick<Isle, 'brought' | 'areas'>): readonly Brought[] {
  if (!brought?.length) return NONE
  let out = left.get(areas)
  if (out?.of !== brought) {
    const stand = new Map<number, number>()
    for (const { site } of areas) for (const p of [...(site.decor ?? []), ...(site.crated ?? [])]) if (p.brought !== undefined) stand.set(p.brought, (stand.get(p.brought) ?? 0) + 1)
    left.set(areas, (out = { of: brought, left: brought.map((b) => (stand.has(b.key) ? { ...b, n: Math.max(0, b.n - stand.get(b.key)!) } : b)) }))
  }
  return out.left
}
/** An area's ground with what of it is left lying by, for an act or a reading. */
export const withBrought = <P extends Pick<FbPark, 'brought'>>(isle: Pick<Isle, 'brought' | 'areas'>, site: P): P => (isle.brought?.length ? { ...site, brought: broughtLeft(isle) } : site)
