// Prints a park's map (src/game/paper) as the hands would hold it, to look at and to check:
//
//   node tools/paper/print.ts [--parks=compact,isle-4-landing,...] [--out=DIR] [--near=X,Y_X,Y] [--isle] [--card] [--played] [--check]
//
// The parks are parks.ts's names; `his-N` and `kept-...` read the save SAVE names. For each it writes, under DIR (default $OUT or .audit/paper):
//   <park>-whole.png    the sheet 2048 pixels across
//   <park>-near-<x>-<y>.png  a 1280 by 720 window held to the face, its middle at the site cell x,y
//   <park>.json         what was printed where (words, things), how long it took, and the longest the page stood still
// `--isle`: the island on the back of the sheet as well, from the same save or player (`his-`, `isle-`, `leg-`).
// `--card`: with the machine's own graphics card, to measure; without it Chromium draws by itself, some ten times as slowly.
// `--played`: printed in small steps, as while somebody plays (press.ts).
// `--check`: exits 1 when a word lies over another or off the sheet, or an animal has no name (R240: "Labels never lie over what they name or over each other").
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import type { ParkPaper } from '../../src/contract/paper.ts'
import { SITE, CELL_WORLD_METRES as M } from '../../src/core/data/scale.ts'
import { overlap } from '../../src/game/paper/labels.ts'
import type { PictureOf } from '../../src/game/paper/pictures.ts'
import type { Printed } from '../../src/game/paper/sheet.ts'
import { slantBox, slanted } from '../../src/core/paper/slant.ts'
import { isleNamed, paperNamed } from './parks.ts'

const flag = (name: string, otherwise: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? otherwise
const has = (name: string): boolean => process.argv.includes(`--${name}`)
const parks = flag('parks', 'compact,sprawling,exposed').split(',')
const out = resolve(flag('out', process.env.OUT ?? '.audit/paper'))
const near = flag('near', '').split('_').filter(Boolean).map((p) => p.split(',').map(Number) as [number, number])
mkdirSync(out, { recursive: true })

/** What typed arrays there are go over to the page as lists. */
const plain = <T>(v: T): T => JSON.parse(JSON.stringify(v, (_, x: unknown) => (ArrayBuffer.isView(x) ? Array.from(x as Uint8Array) : x))) as T

const root = resolve(import.meta.dirname, '../..')
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 0, host: '127.0.0.1' }, optimizeDeps: { include: ['three'] } })
await server.listen()
const address = server.httpServer!.address()
if (!address || typeof address === 'string') throw new Error('no port')
const browser = await chromium.launch(has('card') ? { channel: 'chromium', args: ['--use-angle=metal', '--ignore-gpu-blocklist'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(900_000)
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && !m.text().includes('willReadFrequently') && console.log(`page: ${m.text()}`))
page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
await page.goto(`http://127.0.0.1:${address.port}/tools/paper/sheet.html${has('played') ? '?played' : ''}`)
await page.waitForFunction(() => window.__paper !== undefined)
const save = (name: string, url: string): void => writeFileSync(join(out, name), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
// --pictures=asset:turn:pitch:scale[:clip[:time[:variant]]],...  the kit's pictures alone, to choose from.
for (const one of flag('pictures', '').split(',').filter(Boolean)) {
  const [asset, turn, pitch, scale, clip, time, variant] = one.split(':')
  const of = { asset: asset as PictureOf['asset'], turn: Number(turn ?? 0), pitch: Number(pitch ?? 0), scale: Number(scale ?? 12), ...(clip ? { clip: clip as NonNullable<PictureOf['clip']>, clipTime: Number(time ?? 0) } : {}), ...(variant ? { variant: Number(variant) } : {}) }
  save(`pic-${asset}-${turn ?? 0}-${pitch ?? 0}${variant ? `-v${variant}` : ''}.png`, await page.evaluate((o) => window.__paper!.picture(o), of))
}

const { width: W, height: H } = await page.evaluate(() => window.__paper!.size)
function faults(paper: ParkPaper | null, { words }: Printed): string[] {
  const found = words.flatMap((w, i) => [
    ...words.slice(i + 1).filter((o) => overlap(w.box, o.box) > 0.05).map((o) => `"${w.text}" (${w.of}) over "${o.text}" (${o.of})`),
    ...(w.box.x < 0 || w.box.y < 0 || w.box.x + w.box.w > W || w.box.y + w.box.h > H ? [`"${w.text}" (${w.of}) off the sheet`] : []),
  ])
  for (const p of paper?.pens ?? []) if (p.name !== null && !words.some((w) => w.of === `pen:${p.id}` && p.name!.toLowerCase().includes(w.text.toLowerCase()))) found.push(`no name on ${p.kind} ${p.id} (${p.name})`)
  return found
}
let bad = 0
for (const park of flag('pictures', '') === '' ? parks : []) {
  const paper = paperNamed(park)
  for (const back of has('isle') ? [false, true] : [false]) {
    const name = `${park}${back ? '-isle' : ''}`, isle = back ? isleNamed(park) : null
    if (back && isle === null) continue
    const made = isle === null ? await page.evaluate((p) => window.__paper!.print(p), plain(paper)) : await page.evaluate((p) => window.__paper!.isle(p), plain(isle)), wrong = faults(back ? null : paper, made.printed)
    bad += wrong.length
    writeFileSync(join(out, `${name}.json`), JSON.stringify({ ...made, wrong }, null, 1))
    save(`${name}-whole.png`, await page.evaluate(() => window.__paper!.part(0, 0, 1, 1, 2048)))
    for (const [cx, cy] of back ? [] : near) {
      // Held to the face: 72 pixels of a 1280 by 720 window to a site cell (src/game/paper/held.ts HOLD.near).
      const box = slantBox(SITE.width * M, SITE.height * M), k = (W - 20) / (box.right - box.left), q = slanted({ x: cx * M, z: cy * M }), [vw, vh] = [(1280 / 72) * M * k, (720 / 72) * M * k]
      const left = Math.max(0, Math.min(W - vw, 10 + (q.x - box.left) * k - vw / 2)), top = Math.max(0, Math.min(H - vh, H - 10 + (q.z - box.foot) * k - vh / 2))
      save(`${name}-near-${cx}-${cy}.png`, await page.evaluate((v) => window.__paper!.part(...v, 1280), [left / W, top / H, vw / W, vh / H] as const))
    }
    console.log(`${name}: ${made.width} by ${made.height} in ${made.ms.toFixed(0)} ms, the page still for ${made.still.join(', ') || 'no 30'} ms (${made.card}); ${made.printed.words.length} words${wrong.length ? `; WRONG: ${wrong.join('; ')}` : ''}`)
  }
}
await browser.close()
await server.close()
if (has('check') && bad > 0) process.exit(1)
