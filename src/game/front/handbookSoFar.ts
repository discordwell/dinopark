/**
 * How far somebody has come in the handbook (the coordinating session, 2026-12-28): that the zoo must close and that an island comes is a turn of the owner's own story, and a list with "The
 * island" in it would tell it on the first evening. So each stage of it (core/view/handbookSays.ts Stage) is fetched once he is there, and before that nothing of it is anywhere on the page.
 */
import type { Stage } from '../../core/view/handbookSays.ts'
import { hasBeen } from './settings.ts'

/** `closes`: he has the notice that the zoo has to close; `found`: he has been told where to; `there`: he is there, or has been in any game of this browser, which is what the page of the keys goes by as well. */
export function handbookSoFar({ closes, found, there = hasBeen('island') }: { readonly closes: boolean; readonly found: boolean; readonly there?: boolean }): Promise<readonly Stage[]> {
  return Promise.all([
    ...(closes || there ? [import('../../core/view/handbookClosing.ts').then((m) => m.CLOSING_STAGE)] : []),
    ...(found || there ? [import('../../core/view/handbookFound.ts').then((m) => m.FOUND_STAGE)] : []),
    ...(there ? [Promise.all([import('../../core/view/handbookIsland.ts'), import('../../assets/looks/brochure/areas/cliffs/icons.ts')]).then(([m, { flyerHead }]) => ({ ...m.ISLAND_STAGE, pictures: { pteranodon: flyerHead() } }))] : []),
  ])
}
