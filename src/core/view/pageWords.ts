/** The words of the town's paper and its first page (R411). The Ministry's letter keeps its own to the letter: they are the owner's, and nothing here touches them. */
import { dateOf } from '../running/clock.ts'
import type { FirstPage } from '../running/firstPage.ts'

export const PAGE = {
  /** The assistant, that morning; a click on it lays the page open. */
  asks: 'Choose an animal for the town paper’s front page.',
  /** The same once it is said, till it is printed. */
  goes: (name: string): string => `${name} will be on the front page.`,
  /** Once it is out. */
  out: (name: string): string => `${name} is on the town paper’s front page.`,
  /** The head of the paper, and what stands small beside it. */
  head: 'The Town Paper',
  small: (month: number): string => dateOf(month - 1),
  /** Under the picture where he writes nothing, and where the paper had to choose for itself. */
  plain: (name: string): string => `${name}`,
  own: (name: string): string => `Most visited: ${name}`,
  /** In the field, and the button. */
  yours: 'Your caption (optional)',
  print: 'Publish',
  close: 'Later',
} as const

/** What stands under the picture. */
export const underIt = (page: Pick<FirstPage, 'of' | 'own'>): string => (page.of ? page.of.line || (page.own ? PAGE.own : PAGE.plain)(page.of.name) : '')
