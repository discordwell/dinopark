/**
 * Sheets from look-bodies.html without a build: `node src/lookspage/bodies/shots.ts OUT 'name|query' ...` writes OUT/name.png
 * and prints what each square cost. Run it on a rented machine: a headless browser draws in software.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const [out, ...views] = process.argv.slice(2)
if (!out || !views.length) throw Error('OUT and views')
await mkdir(out, { recursive: true })
const server = await createServer({ root: resolve(import.meta.dirname, '../../..'), logLevel: 'error', server: { host: '127.0.0.1', port: 0, watch: null, hmr: false } })
await server.listen()
const at = server.resolvedUrls!.local[0]!
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
try {
  // One after another: side by side on a busy machine they starve one another.
  for (const view of views) {
    const cut = view.indexOf('|'), name = view.slice(0, cut), query = view.slice(cut + 1)
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const said: string[] = []
    const broke = new Promise<void>((done) => page.on('pageerror', (e) => { said.push(e.stack ?? e.message); done() }))
    page.on('console', (m) => { if (m.type() === 'error') said.push(m.text()) })
    await page.goto(`${at}look-bodies.html?${query}`, { timeout: 300_000 })
    await Promise.race([broke, page.waitForFunction(() => (window as unknown as { __viewerReady?: boolean }).__viewerReady === true, undefined, { timeout: 300_000 }).catch(() => said.push('never ready'))])
    const size = await page.evaluate(() => { const c = document.querySelector('canvas'); return c && { width: Math.max(320, c.width), height: Math.max(200, c.height) } })
    if (size) await page.setViewportSize(size)
    await writeFile(join(out, `${name}.png`), await page.screenshot({ timeout: 300_000 }))
    const stats = await page.evaluate(() => (window as unknown as { __stats?: unknown }).__stats)
    await writeFile(join(out, `${name}.json`), JSON.stringify(stats ?? null))
    console.log(name, said.length ? said.slice(0, 4).join(' / ').slice(0, 900) : 'ok')
    await page.close()
  }
} finally {
  await browser.close()
  await server.close()
}
