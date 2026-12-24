/** The colours an animal's crate can be painted (data/theMove.ts CRATE_WOODS), the first as crates come: its boards, and its lighter panels. */
import type { CRATE_WOODS } from '../../../core/data/theMove.ts'

export interface CrateInk { readonly board: string; readonly panel: string }
export const CRATE_INKS: Readonly<Record<(typeof CRATE_WOODS)[number], CrateInk>> = {
  plain: { board: '#ac5b2b', panel: '#cf8132' }, red: { board: '#a9352b', panel: '#e2594a' }, gold: { board: '#c98a1b', panel: '#ffc23d' }, green: { board: '#2f7a45', panel: '#57ad63' },
  sky: { board: '#1d7fa6', panel: '#4fc0e0' }, violet: { board: '#5f4596', panel: '#9576cf' }, white: { board: '#cfc7ae', panel: '#fff5d5' },
}
