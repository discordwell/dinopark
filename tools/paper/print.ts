// Prints a park's map (src/game/paper) as the hands would hold it, to look at and to check:
//
//   node tools/paper/print.ts [--parks=compact,sprawling,exposed] [--hands=a,b] [--out=DIR] [--parts=whole,far,near:X,Y]
//
// For each park and hand it writes, under DIR (default $OUT or .audit/paper):
//   <park>-<hand>-whole.png    the sheet 2048 pixels across
//   <park>-<hand>-far720.png   as large as it is at arm's length on a 1280 by 720 window (816 pixels across)
//   <park>-<hand>-near-<x>-<y>.png  a 1280 by 720 window held to the face, its middle at the site cell x,y
//   <park>-<hand>.json         what was printed where (words, things), and how long it took
// `compact+room` prints the park with the prototype's room and its hatches.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import type { PaperHandId } from '../../src/contract/paper.ts'
import type { PictureOf } from '../../src/game/paper/pictures.ts'
import { paperNamed } from './parks.ts'

const flag = (name: string, otherwise: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? otherwise
const parks = flag('parks', 'compact,sprawling,exposed').split(',')
const hands = flag('hands', 'a,b').split(',') as PaperHandId[]
const out = resolve(flag('out', process.env.OUT ?? '.audit/paper'))
const near = flag('near', '8,5;20,11').split(';').filter(Boolean).map((p) => p.split(',').map(Number) as [number, number])
const pixels = Number(flag('pixels', '4096'))
mkdirSync(out, { recursive: true })

const root = resolve(import.meta.dirname, '../..')
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 0, host: '127.0.0.1' }, optimizeDeps: { include: ['three'] } })
await server.listen()
const address = server.httpServer!.address()
if (!address || typeof address === 'string') throw new Error('no port')
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
page.setDefaultTimeout(300_000)
page.on('console', (m) => (m.type() === 'error' || m.type() === 'warning') && console.log(`page: ${m.text()}`))
page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
await page.goto(`http://127.0.0.1:${address.port}/tools/paper/sheet.html`)
await page.waitForFunction(() => window.__paper !== undefined)
const save = (name: string, url: string): void => writeFileSync(join(out, name), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
// --pictures=asset:turn:pitch:scale[:clip[:time[:variant]]],...  the kit's pictures alone, to choose from.
for (const one of flag('pictures', '').split(',').filter(Boolean)) {
  const [asset, turn, pitch, scale, clip, time, variant] = one.split(':')
  const of = { asset: asset as PictureOf['asset'], turn: Number(turn ?? 0), pitch: Number(pitch ?? 0), scale: Number(scale ?? 12), ...(clip ? { clip: clip as NonNullable<PictureOf['clip']>, clipTime: Number(time ?? 0) } : {}), ...(variant ? { variant: Number(variant) } : {}) }
  save(`pic-${asset}-${turn ?? 0}-${pitch ?? 0}${variant ? `-v${variant}` : ''}.png`, await page.evaluate((o) => window.__paper!.picture(o), of))
}
for (const park of flag('pictures', '') === '' ? parks : [])
  for (const hand of hands) {
    const paper = paperNamed(park, hand)
    const { printed, ms, width, height } = await page.evaluate(([p, h, px]) => window.__paper!.print(p, h, px), [paper, hand, pixels] as const)
    const name = `${park.replace('+', '-')}-${hand}`
    writeFileSync(join(out, `${name}.json`), JSON.stringify({ ms, width, height, printed }, null, 1))
    save(`${name}-whole.png`, await page.evaluate(() => window.__paper!.part(0, 0, 1, 1, 2048)))
    save(`${name}-far720.png`, await page.evaluate(() => window.__paper!.part(0, 0, 1, 1, 816)))
    for (const [cx, cy] of near) {
      // Held to the face: 72 pixels of a 1280 by 720 window to a site cell (src/game/paper/held.ts LEAN.near).
      const url = await page.evaluate(([x, y, w, h, p]) => {
        const s = window.__paperShape![h as 'a' | 'b']
        const cell = s.map.w / 30
        const [vw, vh] = [(1280 / 72) * cell, (720 / 72) * cell]
        const left = Math.max(0, Math.min(s.width - vw, s.map.x + (x as number) * cell - vw / 2))
        const top = Math.max(0, Math.min(s.height - vh, s.map.y + (y as number) * cell - vh / 2))
        return window.__paper!.part(left / s.width, top / s.height, vw / s.width, vh / s.height, 1280)
      }, [cx, cy, width, hand, park] as const)
      save(`${name}-near-${cx}-${cy}.png`, url)
    }
    console.log(`${name}: ${width} by ${height} in ${ms.toFixed(0)} ms, ${printed.words.length} words, ${printed.things.length} things`)
  }
await browser.close()
await server.close()
