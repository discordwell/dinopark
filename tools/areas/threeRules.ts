// Three rules of the page by day, asked of every place they cover (2026-12-31): what he moved himself stays; one thing has one number; where a thing may stand is seen on the ground, and a refused place says what is in its way.
//   node tools/areas/threeRules.ts moves isles 1-12 | zoos 1-12     whatever can be taken up is taken up, he zooms or slides, and puts it away: the view is where he left it. And lists, windows and cards he has scrolled, over a week and over an alarm
//   node tools/areas/threeRules.ts numbers isles 1-12 | zoos 1-12   every promise with a number, pressed: the number at its place, and what came of it
//   node tools/areas/threeRules.ts stands isles 1-12 | zoos 1-12    every piece of the garden and every house at ten places of a game, 240 of twelve zoos and twelve islands: what the ground shows from beside it, what the hand says, what the click does
//   node tools/areas/threeRules.ts helps isles 1-24 | zoos 1-12     every trouble the page names, its press pressed and what it offers done with money enough: is it gone, or smaller by what was said? (twoRules/helps.ts says how it can be wrong)
//   node tools/areas/threeRules.ts still isles 1-12 | zoos 1-6      every card, window and tray opened with the clock standing: what of it moves in its first five seconds, and nobody pressed (twoRules/still.ts)
//   node tools/areas/threeRules.ts so isles 1-12 | zoos 1-12        what the page says is so, held against the rules, and what it offers does what its line names: the goal, the crowds, the threat, a wish, the walls, a field, rooms and sums (twoRules/so.ts)
//   Each of them asks games that players have kept as well: `games all` or `games C236,B247`, with --games=DIR (boat-in/games). --rides: with a coaster and gondolas in the zoo and animals bred on the island, which the scripted player else leaves out.
//   The same flags as tools/areas/twoRules.ts. The page is the built one.
import { isleMoved, zooMoved } from './twoRules/back.ts'
import { runRules, type Asked } from './twoRules/harness.ts'
import { isleHelps, zooHelps } from './twoRules/helps.ts'
import { isleLists, zooLists } from './twoRules/lists.ts'
import { isleNumbers, zooNumbers } from './twoRules/numbers.ts'
import { isleSo, zooSo } from './twoRules/so.ts'
import { isleStands, zooStands } from './twoRules/stands.ts'
import { isleStill, zooStill } from './twoRules/still.ts'

const both = (a: (x: Asked) => Promise<void>, b: (x: Asked) => Promise<void>) => async (x: Asked): Promise<void> => { if (!['list', 'alarm'].includes(x.only)) await a(x); if (!x.only || ['list', 'alarm'].includes(x.only)) await b(x) }
const MOVES = ['tray', 'card', 'list', 'alarm'], NUMBERS = ['guests', 'card', 'money'], STANDS = ['garden 1', 'garden 2', 'house'], HELPS = ['card', 'threat+guests+sign'], STILL = ['animals', 'others']
await runRules(import.meta.filename, {
  moves: { isles: both(isleMoved, isleLists), zoos: both(zooMoved, zooLists), parts: { isles: MOVES, zoos: MOVES } },
  numbers: { isles: isleNumbers, zoos: zooNumbers, parts: { isles: NUMBERS, zoos: NUMBERS } },
  helps: { isles: isleHelps, zoos: zooHelps, parts: { isles: [...HELPS, 'line+house', 'best'], zoos: [...HELPS, 'line'] } },
  still: { isles: isleStill, zoos: zooStill, parts: { isles: STILL, zoos: STILL } },
  so: { isles: isleSo, zoos: zooSo, parts: { isles: ['threat+rooms+field+walls', 'room', 'wish', 'crowd+goal'], zoos: ['threat', 'crowd+sums'] } },
  stands: { isles: isleStands, zoos: zooStands, parts: { isles: STANDS, zoos: STANDS } },
})
