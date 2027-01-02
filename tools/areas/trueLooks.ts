/** Where the four of 2027-01-02 were misled: how each place is come to in the kept game, and what is read there (trueShots.ts). By the number of the report. */
import type { Look } from './trueShots.ts'

export const LOOKS: Readonly<Record<string, Look>> = {
  '1a': { game: 'D407', does: async (h) => { await h.stops(); await h.book('guests') }, reads: '.b-guests, .b-win .figure, .b-win .figure ~ p', part: '.b-bar, .b-win' },
  '1b': { game: 'C762', does: async (h) => { await h.stops(); await h.book('goals') }, reads: '.b-guests, .b-win .b-goalrow', part: '.b-bar, .b-win' },
}
