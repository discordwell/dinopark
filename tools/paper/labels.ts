// What the printed map's words lie over, on the built parks (R240: "Labels never lie over what they name or over each other").
//
//   node tools/paper/labels.ts [--parks=compact,...] [--hands=a,b] [--players=N] [--detail]
//
// Prints each sheet (src/game/paper) small and reads back where it put every word and thing on the map's field. For each it
// counts: words over a word, words over a thing (an animal, a building, a gate, a front, a hatch, a place), words off the
// field, pens and buildings with no name, and names whose nearest pen or building is not their own (but for a name a line ties to its thing). `--players=N` adds the
// parks of the first N seeds of two scripted players at their cuts. Exits 1 when anything is found.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { resolve } from 'node:path'
import type { PaperHandId, ParkPaper } from '../../src/contract/paper.ts'
import type { Box, Printed, SheetShape } from '../../src/game/paper/sheet.ts'
import { between as gap, overlap } from '../../src/game/paper/labels.ts'
import { onSheet } from '../../src/game/paper/sheet.ts'
import { paperNamed, paperOf } from './parks.ts'
import { parkAtTheCut } from '../../src/core/testing/referenceParks.ts'

const flag = (name: string, otherwise: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? otherwise
const hands = flag('hands', 'a').split(',') as PaperHandId[]
const detail = process.argv.includes('--detail')
const parks: { readonly name: string; paper(hand: PaperHandId): ParkPaper }[] = flag('parks', 'compact,sprawling,exposed,compact+room,sprawling+room,exposed+room').split(',').filter(Boolean).map((name) => ({ name, paper: (hand) => paperNamed(name, hand) }))
for (let seed = 1; seed <= Number(flag('players', '0')); seed++)
  for (const player of ['optimiser', 'careful'] as const) parks.push({ name: `${player} ${seed}`, paper: (hand) => paperOf(parkAtTheCut(seed, player), seed, hand, true) })

const root = resolve(import.meta.dirname, '../..')
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 0, host: '127.0.0.1' }, optimizeDeps: { include: ['three'] } })
await server.listen()
const address = server.httpServer!.address()
if (!address || typeof address === 'string') throw new Error('no port')
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage()
page.setDefaultTimeout(600_000)
page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
await page.goto(`http://127.0.0.1:${address.port}/tools/paper/sheet.html`)
await page.waitForFunction(() => window.__paper !== undefined)
const shapes = await page.evaluate(() => window.__paperShape!)

/** Sheet units by which another thing must be nearer to a name before a reader could take the name for its own: under 2 pixels at arm's length. */
const CLOSER = 2

function faults(paper: ParkPaper, printed: Printed, shape: SheetShape): string[] {
  const out: string[] = []
  const at = onSheet(shape, paper.site)
  const k = shape.map.w / paper.site.width
  const { words, things } = printed
  words.forEach((w, i) => {
    for (const o of words.slice(i + 1)) if (overlap(w.box, o.box) > 0.05) out.push(`"${w.text}" (${w.of}) over "${o.text}" (${o.of})`)
    for (const t of things) if (overlap(w.box, t.box) > 0.05) out.push(`"${w.text}" (${w.of}) over the ${t.what} of ${t.key}`)
    if (overlap(w.box, shape.map) < w.box.w * w.box.h - 0.05) out.push(`"${w.text}" (${w.of}) off the field`)
  })
  const cells = (p: ParkPaper['pens'][number]): Box[] => p.cells.map((c) => ({ x: at(c)[0], y: at(c)[1], w: paper.site.cell * k, h: paper.site.cell * k }))
  for (const p of paper.pens) {
    const own = words.filter((w) => w.of === `pen:${p.id}`)
    if (p.name !== null && !own.some((w) => p.name!.toLowerCase().includes(w.text.toLowerCase()))) out.push(`no name on ${p.kind} ${p.id} (${p.name})`)
    for (const w of own) {
      const near = paper.pens.map((q) => ({ q, d: Math.min(...cells(q).map((c) => gap(w.box, c))) })).sort((a, b) => a.d - b.d)
      if (near[0]!.q.id !== p.id && near[0]!.d < near.find((n) => n.q.id === p.id)!.d) out.push(`"${w.text}" of pen ${p.id} is nearer to pen ${near[0]!.q.id}`)
    }
    if (!things.some((t) => t.key === `pen:${p.id}` && t.what === 'animal')) out.push(`no animal in ${p.kind} ${p.id} (${p.name})`)
  }
  const named = [...paper.buildings.map((b) => b.key), ...paper.places.map((p) => p.kind as string)]
  for (const key of named) {
    const w = words.find((x) => x.of === key)
    const own = things.find((t) => t.key === key)
    if (!w || !own) {
      out.push(`no name or no picture for ${key}`)
      continue
    }
    const nearer = things.filter((t) => named.includes(t.key) && t.key !== key && gap(w.box, t.box) + CLOSER < gap(w.box, own.box))
    if (nearer.length > 0 && !w.tied) out.push(`"${w.text}" of ${key} is nearer to ${nearer.map((t) => t.key).join(', ')}`)
  }
  return out
}

let found = 0
for (const hand of hands) {
  let clean = 0
  let words = 0
  for (const park of parks) {
    const paper = park.paper(hand)
    const { printed } = await page.evaluate(([p, h]) => window.__paper!.print(p, h, 1024), [paper, hand] as const)
    const bad = faults(paper, printed, shapes[hand])
    words += printed.words.length
    found += bad.length
    if (bad.length === 0) clean++
    else console.log(`${hand} ${park.name}: ${bad.length}${detail ? `\n  ${bad.join('\n  ')}` : ` (${bad[0]})`}`)
  }
  console.log(`sheet ${hand}: ${clean} of ${parks.length} parks with no fault, ${words} words`)
}
await browser.close()
await server.close()
process.exit(found > 0 ? 1 : 0)
