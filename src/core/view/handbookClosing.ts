/** What the handbook has from the notice on that the zoo has to close (handbookSays.ts Stage), and nothing of where he goes: that is handbookFound.ts's, once it is found. */
import { LAND } from '../data/frontBack.ts'
import { LAST_DAY, RUN_CLOSING, RUN_EVENING } from '../data/running.ts'
import { article, inWords, lines, percent, points, type Stage } from './handbookSays.ts'

const last = (of: readonly number[]): number => of.indexOf(Math.max(...of))

const CLOSING = [
  article('the-zoos-last-year', "The zoo's last year",
    points(
      `Land bought in the ${LAND.backDays} months before the news is paid back, and you keep it.`,
      `The farewell brings ${percent(RUN_CLOSING.goodbye)} more guests, then ${percent(RUN_CLOSING.afterGoodbye)} fewer each month.`,
      `A farewell parade (${percent(LAST_DAY.perM)} more guests for each $M) and a late opening bring the most if planned ${inWords(Math.max(last(LAST_DAY.told), last(RUN_EVENING.posters)))} months ahead.`)),
] as const
export type ClosingArticle = (typeof CLOSING)[number]['id']

export const CLOSING_STAGE: Stage = {
  parts: [{ title: 'The zoo', articles: CLOSING }],
  more: { 'when-animals-escape': lines(points('Nothing escapes in the month of a farewell parade.')) },
}
