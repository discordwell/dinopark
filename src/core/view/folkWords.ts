/**
 * What the window says beside one with something of his own to do (13 "People", R442, R443): who he is, one line about himself, and what may be built for him. Nobody speaks of the player, the park or the
 * game, nobody asks, and nobody gives thanks; for whom it is built already there is no window. The painter's line is the coordinating session's, and it called the star-gazer's the measure for the rest (2026-12-28).
 */
import { FOLK_WANTS, type Folk } from '../data/folk.ts'
import { SCENERY } from '../data/scenery.ts'
import { small } from './gardenView.ts'

export const FOLK_SAYS: Readonly<Record<Folk, { readonly who: string; readonly line: string; readonly builds: string }>> = {
  painter: { who: 'Painter', line: 'My paper keeps blowing away.', builds: 'An easel' },
  gazer: { who: 'Star-gazer', line: 'I can hardly see the moon.', builds: 'A telescope' },
  flyer: { who: 'Boy with a kite', line: 'No room here to fly my kite.', builds: 'A kite meadow' },
  small: { who: 'Aunt and girl', line: 'My arms ache from swinging her.', builds: 'A swing' },
  camper: { who: 'Camper', line: 'My fire won’t light.', builds: 'A fireplace' },
  bandmaster: { who: 'Bandmaster', line: 'My band has nowhere to play.', builds: 'A bandstand' },
  reporter: { who: 'Reporter', line: 'I need a phone to send my story.', builds: 'A phone booth' },
  gardener: { who: 'Gardener', line: 'My flowers need water.', builds: 'A garden tap' },
  walker: { who: 'Walker', line: 'I need a seat out of the wind.', builds: 'A shelter' },
  postman: { who: 'Postman', line: 'My bicycle keeps falling over.', builds: 'A bike rack' },
}
/** The window's words and price. `cashM`: what there is. */
export function folkView(who: Folk, cashM: number): { readonly who: string; readonly line: string; readonly builds: string; readonly price: string; readonly dear: boolean } {
  const { priceM } = SCENERY[FOLK_WANTS[who]]
  return { ...FOLK_SAYS[who], price: small(priceM), dear: priceM > cashM }
}
