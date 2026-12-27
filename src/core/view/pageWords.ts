/** The words of the town's paper and its first page (R411). The Ministry's letter keeps its own to the letter: they are the owner's, and nothing here touches them. */
import type { FirstPage } from '../running/firstPage.ts'

export const PAGE = {
  /** The assistant, that morning; a click on it lays the page open. */
  asks: 'The town’s paper wants one of ours on its first page tomorrow. Which one?',
  /** The same once it is said, till it is printed. */
  goes: (name: string): string => `${name} is on the first page tomorrow. It can still be changed.`,
  /** The morning it is out. */
  out: (name: string): string => `${name} is on the first page. It hangs at our gate.`,
  /** The head of the paper, and what stands small beside it. */
  head: 'The Town Paper',
  small: (day: number): string => `Day ${day}. Free to whoever can read`,
  /** Under the picture where he writes nothing, and where the paper had to choose for itself. */
  plain: (name: string): string => `${name}, at home`,
  own: (name: string): string => `Most of us went to see ${name}`,
  /** In the field, and the button. */
  yours: 'A line of your own, if you like',
  print: 'Print it',
  close: 'Later',
} as const

/** What stands under the picture. */
export const underIt = (page: Pick<FirstPage, 'of' | 'own'>): string => (page.of ? page.of.line || (page.own ? PAGE.own : PAGE.plain)(page.of.name) : '')
