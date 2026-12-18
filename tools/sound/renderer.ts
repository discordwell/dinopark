// The sound tools' renderer: the game's own engine through an OfflineAudioContext in headless Chromium
// (test/sounds.html's `window.__render`), served by vite from the working tree.
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import type { Rendered, RenderSpec } from '../../src/soundpage/main.ts'

export const root = resolve(import.meta.dirname, '../..')
/** Where the page that renders lives, behind the test door. */
export const PAGE = 'test/sounds.html'

export interface Render {
  readonly floats: Float32Array[]
  readonly ints: Int16Array[]
  readonly rendered: Rendered
}

/** Starts the page once and hands `use` a function that renders any spec; closes everything after. */
export async function withRenderer<T>(use: (render: (spec: RenderSpec) => Promise<Render>) => Promise<T>): Promise<T> {
  const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } }) // the tool writes into what the page imports (its own pictures): no reload mid-run
  await server.listen()
  const address = server.httpServer?.address()
  if (!address || typeof address === 'string') throw new Error('the server has no port')
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(600_000)
    page.on('pageerror', (e) => console.error('page error:', e.message))
    await page.goto(`http://127.0.0.1:${address.port}/${PAGE}`)
    await page.waitForFunction(() => window.__soundReady === true)
    return await use(async (spec) => {
      const rendered: Rendered = await page.evaluate((s) => window.__render!(s), spec)
      const ints = rendered.channels.map((b64) => {
        const bytes = Buffer.from(b64, 'base64')
        return new Int16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2)
      })
      return { ints, floats: ints.map((ch) => Float32Array.from(ch, (x) => x / 32767)), rendered }
    })
  } finally {
    await browser.close()
    await server.close()
  }
}
