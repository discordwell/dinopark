/**
 * The zoo's garden on the island (R420): it lies there to be set out again for nothing, wherever he likes. What came is written down once, at the landing, and
 * never changes; what of it is still to be set out is that, less what stands. So whatever is taken up, or built over, or goes with its ground, lies there again by itself.
 */
import type { Brought, FbPark, FbPiece } from '../frontback/park.ts'
import type { Isle } from './state.ts'

type Laid = readonly (readonly FbPiece[] | undefined)[]
/** By what came: what is left of it, for as long as the same pieces stand. Whoever keeps a reading by it has the same one till then. */
const known = new WeakMap<readonly Brought[], { readonly laid: Laid; readonly left: readonly Brought[] }>()
const NONE: readonly Brought[] = []
/** What is still to be set out: every line that came, with how many of it are left. */
export function broughtLeft({ brought, areas }: Pick<Isle, 'brought' | 'areas'>): readonly Brought[] {
  if (!brought?.length) return NONE
  const laid: Laid = areas.flatMap(({ site }) => [site.decor, site.crated]), was = known.get(brought)
  if (was && was.laid.length === laid.length && was.laid.every((of, i) => of === laid[i])) return was.left
  const stand = new Map<number, number>()
  for (const { from } of laid.flatMap((of) => of ?? [])) if (from !== undefined) stand.set(from, (stand.get(from) ?? 0) + 1)
  const left = brought.map((b) => (stand.has(b.key) ? { ...b, n: Math.max(0, b.n - stand.get(b.key)!) } : b))
  known.set(brought, { laid, left })
  return left
}
/** An area's ground with what of it is left lying by, for an act or a reading. */
export const withBrought = <P extends Pick<FbPark, 'brought'>>(isle: Pick<Isle, 'brought' | 'areas'>, site: P): P => (isle.brought?.length ? { ...site, brought: broughtLeft(isle) } : site)
