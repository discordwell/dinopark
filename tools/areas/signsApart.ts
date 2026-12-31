// Do the signs over the park keep clear of each other and of what they speak of, and does every box end where a line of words ends? Counted over many moments of islands and zoos (2026-12-31).
//   node tools/areas/signsApart.ts apart isles 1-12 | zoos 1-12     each sign on the page at each moment: on another sign, on the ride, hotel or animal it is about, under a panel, over the window's edge
//   node tools/areas/signsApart.ts cut isles 1-12 | zoos 1-12       each line of words in a tray, a window or a card: is it cut through by an edge, wherever the list is scrolled to; and are the tiles of a tray of one size
//   The same flags as tools/areas/twoRules.ts; --dist=DIR: another build than the one in dist/, to hold two against each other. The page is the built one.
import { isleCuts, isleSigns, zooCuts, zooSigns } from './twoRules/apart.ts'
import { runRules } from './twoRules/harness.ts'

const PARTS = ['view', 'hand', 'half', 'card', 'alarm']
await runRules(import.meta.filename, {
  cut: { isles: isleCuts, zoos: zooCuts, parts: { isles: ['trays', 'windows'], zoos: ['trays', 'windows'] } },
  apart: { escapes: true, isles: isleSigns, zoos: zooSigns, parts: { isles: PARTS, zoos: PARTS } },
})
