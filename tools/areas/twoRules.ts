// The two rules of the page by day, asked of every place they cover (2026-12-30): the price said first is the price paid; and Escape is one step back, and costs nothing.
//   node tools/areas/twoRules.ts prices isles 1-12      every tile of every tray, every button with a price on every card, and what is drawn over the ground
//   node tools/areas/twoRules.ts prices zoos 1-12       the same of the zoo by the gate
//   node tools/areas/twoRules.ts back isles 1-12 | zoos 1-12     what can be taken up is taken up, Escape (or the right button) is pressed, and the park, the money, the view and the card are held against before
//   --dist=DIR   a build that lies there already (default dist/, which has to be built first); --jobs=N pages at once (3); --list each fault; --json=FILE every row; --only=WORD the kinds with that word in them; --kept=DIR games that lie there are opened as they are, others are played and put there;
//   games C236,D407 | games all   in place of `isles 1-12`: those of --games=DIR (boat-in/games), each at the picture it has; --rides: the script builds a coaster and gondolas and breeds, which it else does not. Both as well for threeRules.ts and knownBefore.ts.
// Each seed is another age and another purse (`AGE`, `PURSE`). A price is `short` where more was paid than was said first, `dear` where less, `mute` where he cannot pay it and what he has is not said there,
// `unsaid` where money went and no sum had stood there, and `kept` where what was just bought cannot be had back by one press that is offered.
// The page is the built one, driven by its own buttons, pointer and keys; only what is painted is left out (no draw call reaches the graphics driver), which nothing asked here looks at.
import { isleBack, zooBack } from './twoRules/back.ts'
import { runRules } from './twoRules/harness.ts'
import { islePrices, zooPrices } from './twoRules/prices.ts'

await runRules(import.meta.filename, {
  prices: { isles: islePrices, zoos: zooPrices, parts: { isles: ['tile', 'hand', 'card', 'drawn', 'others'], zoos: ['tile', 'hand', 'card'] } },
  back: { isles: isleBack, zoos: zooBack, parts: { isles: ['tray', 'card'], zoos: ['tray', 'card'] } },
})
