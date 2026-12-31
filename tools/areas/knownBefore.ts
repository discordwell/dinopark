// Four more rules of the page by day, asked of every place they cover (2026-12-31): what a click does is known before it, and nothing of his is lost.
//   node tools/areas/knownBefore.ts waits isles 1-24 | zoos 1-12     with each thing in his hand, half laid ones among them: something breaks out, is brought home, and he has it again as it was; and the line about one at its fence is pressed, and does what it says
//   node tools/areas/knownBefore.ts known isles 1-24 | zoos 1-12     what goes with a click was named before it (`gone`); and one Undo gives back all that one press bought (`undo`): each thing at its best place and anywhere, a trail over the old one, every button with a price on a card and in a window; and a sale has a word and its sum (`all sale`)
//   The same flags as tools/areas/twoRules.ts; --no-card: no graphics card is worked out, which halves the time; --days=N: this age for all of them; --every: all there is to ask on each, and not a third of it, another for each seed. The page is the built one.
import { runRules } from './twoRules/harness.ts'
import { isleKnown, zooKnown } from './twoRules/known.ts'
import { isleWaits, zooWaits } from './twoRules/waits.ts'

/** All that is asked of one island on one page: to play it to its age takes the page longer than the questions. --only="alarm half", "line card", "undo window": one of them. */
const ONE = { isles: [''], zoos: [''] } as const
await runRules(import.meta.filename, {
  known: { isles: isleKnown, zoos: zooKnown, parts: ONE },
  waits: { escapes: true, isles: isleWaits, zoos: zooWaits, parts: ONE },
})
