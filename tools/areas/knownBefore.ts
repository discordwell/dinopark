// Four more rules of the page by day, asked of every place they cover (2026-12-31): what a click does is known before it, and nothing of his is lost.
//   node tools/areas/knownBefore.ts waits isles 1-24 | zoos 1-12     with each thing in his hand, half laid ones among them: something breaks out, is brought home, and he has it again as it was; and the line about one at its fence is pressed, and does what it says
//   node tools/areas/knownBefore.ts known isles 1-24 | zoos 1-12     what goes with a click was named before it (`gone`); and one Undo gives back all that one press bought (`undo`): each thing at its best place and anywhere, a trail over the old one, every button with a price on a card and in a window
//   The same flags as tools/areas/twoRules.ts. The page is the built one.
import { runRules } from './twoRules/harness.ts'
import { isleKnown, zooKnown } from './twoRules/known.ts'
import { isleWaits, zooWaits } from './twoRules/waits.ts'

await runRules(import.meta.filename, {
  known: { isles: isleKnown, zoos: zooKnown, parts: { isles: ['all hand', 'all trail', 'all card', 'all window'], zoos: ['all hand', 'all card', 'all window'] } },
  waits: { escapes: true, isles: isleWaits, zoos: zooWaits, parts: { isles: ['alarm tray', 'alarm card', 'alarm half', 'line tray', 'line card', 'line half'], zoos: ['alarm tray', 'alarm card', 'alarm half', 'line tray', 'line card'] } },
})
