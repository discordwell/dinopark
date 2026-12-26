/** The town's last day as its card and the page read it (running/lastDay.ts, R382), pure: who could go round, over what rockets could go up, which rides could go last, which months there are; what it comes to; and every word that is said of it. */
import type { LastDay } from '../running/state.ts'

const people = (n: number): string => n.toLocaleString('en-US')
/** Names one after another: "A, B and C". */
const names = (of: readonly string[]): string => (of.length < 2 ? of.join('') : `${of.slice(0, -1).join(', ')} and ${of.at(-1)}`)

export const LAST_DAY_WORDS = {
  title: 'The town’s last day',
  /** The page while they go round. */
  along: 'Go along',
  pause: 'Pause',
  goOn: 'Go on',
  panels: 'Show the panels',
} as const

/** The assistant's: on its morning, as they set out, and what it came to. */
export const LAST_DAY_SAYS = {
  today: (d: LastDay): string => (d.walk.length ? `Today is the town’s last day with us. At a quarter past six ${d.walk.length === 1 ? `${d.walk[0]!.name} goes` : 'they go'} round. We take the platforms by the way down for that, so that everybody sees.` : 'Today is the town’s last day with us. Everybody is coming.'),
  over: (d: LastDay, best: boolean): string => `${people(d.guests ?? 0)} came to say goodbye${d.walk.length ? ` to ${names(d.walk.map((w) => w.name))}` : ''}.${best ? ' We have never had so many.' : ''}`,
} as const
