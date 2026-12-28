/** Tests and tools that still build on whole areas, whose ids are their kinds: for them alone the kinds are ids (data/areas.ts HeartId). The game is read without this file (tsconfig.game.json). It goes when the last of them plays squares. */
import type { Kind } from '../data/areas.ts'

type Whole = { readonly [K in Exclude<Kind, 'landing'>]: true }
declare module '../data/areas.ts' {
  interface WholeAreas extends Whole {}
}
