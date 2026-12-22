// The night's own bodies (src/game/horror) one by one, evenly lit in their bare colours, to look a shape and a pose over:
//
//   node tools/look/night-bodies.ts <out dir> [--only stegosaurus,gallimimus] [--clips idle,walk,eat,warn] [--turns 90,30,0]
//     [--does walks,goes,listens,looks,sniffs,guards,calls,eats,sleeps]: in place of --clips, what a prowling pair does (R267)
//
// Writes <kind>-<clip>-<turn>.png, `turn` the degrees you stand round from its front; `watch` is idle with you ten metres off.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { PROWL_LOOK } from '../../src/core/data/prowl.ts'
import type { Shot } from './night-bodies-page.ts'

const args = process.argv.slice(2)
const opt = (name: string, or: string): string => (args.includes(name) ? args[args.indexOf(name) + 1]! : or)
const out = resolve(args[0] ?? '.audit/bodies')
mkdirSync(out, { recursive: true })
const root = resolve(import.meta.dirname, '../..')
const server = await createServer({ root, configFile: false, logLevel: 'error', server: { port: 0, host: '127.0.0.1' }, optimizeDeps: { include: ['three'] } })
await server.listen()
const address = server.httpServer!.address()
if (!address || typeof address === 'string') throw new Error('no port')
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const page = await browser.newPage()
page.setDefaultTimeout(300_000)
page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
await page.goto(`http://127.0.0.1:${address.port}/tools/look/night-bodies.html`)
await page.waitForFunction(() => (window as unknown as { __bodies?: unknown }).__bodies !== undefined)
const speeds: Record<string, number> = { walk: 1.1, run: 6, walks: 1.7, goes: 3 }
const clips = PROWL_LOOK.clips as Readonly<Record<string, string>>
const does = opt('--does', '')
for (const kind of opt('--only', 'stegosaurus,triceratops,diplodocus,gallimimus,compy').split(','))
  for (const clip of (does === '' ? opt('--clips', 'idle,walk,eat,watch') : does).split(','))
    for (const degrees of opt('--turns', '90,35').split(',').map(Number)) {
      const small = kind === 'compy' ? 0.12 : 1
      const shot: Shot = { asset: `animal.${kind}` as Shot['asset'], clip: clip === 'watch' ? 'idle' : does === '' ? clip : clips[clip]!, ...(does === '' ? {} : { does: clip }), at: Number(opt('--at', '0.6')), turn: (degrees * Math.PI) / 180, speed: (speeds[clip] ?? 0) * small, size: 640, ...(clip === 'watch' ? { you: kind === 'diplodocus' ? 12 : 8 } : {}) }
      const [url, triangles] = await page.evaluate((s) => [(window as unknown as { __bodies: { shoot(s: unknown): string } }).__bodies.shoot(s), (window as unknown as { __triangles: number }).__triangles] as const, shot)
      writeFileSync(join(out, `${kind}-${clip}-${degrees}.png`), Buffer.from(url.slice(url.indexOf(',') + 1), 'base64'))
      console.log(`${kind} ${clip} ${degrees}: ${triangles} triangles`)
    }
await browser.close()
await server.close()
