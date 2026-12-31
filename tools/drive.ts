import { readFile } from 'node:fs/promises'
import { createServer, type Server } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { chromium, type Page } from 'playwright'
import { build } from 'vite'
import { keepPointerInPage } from './proof/pagePointer.ts'

export const root = resolve(import.meta.dirname, '..')
const dist = join(root, 'dist')
// Serving away from the site root makes every run prove the build works from any subpath.
const SUBPATH = '/some/sub/path/'
const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
}

/**
 * For `addInitScript`: nothing is drawn while the page's `__still` is set. A machine without a graphics card takes up to a second for a picture of the island, and whoever only reads the page needs none: ten times
 * as fast (2026-12-30).
 */
export function stillPage(still: boolean): void {
  const w = window as unknown as { __still: boolean }, gl = WebGL2RenderingContext.prototype as unknown as Record<string, (...a: unknown[]) => void>
  w.__still = still
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) { const draws = gl[k]!; gl[k] = function (...a) { if (!w.__still) draws.apply(this, a) } }
}

/**
 * Builds dist/, serves it under a subpath and runs `task` on one headless page at 960x540.
 * Sets a non-zero exit code on a page error, a console error, a thrown error or the timeout.
 */
export async function driveBuild(
  timeoutSeconds: number,
  task: (page: Page, url: (file: string) => string) => Promise<void>,
): Promise<void> {
  const timer = setTimeout(() => {
    console.error(`timed out after ${timeoutSeconds} s`)
    process.exit(1)
  }, timeoutSeconds * 1000)
  let server: Server | undefined
  // HAND_CHANNEL=chromium runs the full browser in its new headless mode, as tools/proof/hand.ts does. On macOS the
  // default headless shell will not hold the pointer, so a check that clicks into the night fails there without it.
  const channel = process.env.HAND_CHANNEL || undefined
  const browser = await chromium.launch({ channel, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    // DRIVE_NO_BUILD=1 serves the dist/ already built (a check run again on the same build).
    if (process.env.DRIVE_NO_BUILD !== '1') await build({ root, logLevel: 'warn' })
    server = await serve()
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('server has no port')
    const base = `http://127.0.0.1:${address.port}${SUBPATH}`

    const page = await browser.newPage({ viewport: { width: 960, height: 540 } })
    // A software-rendered frame on a busy machine can take long; only the outer timeout is in real time.
    page.setDefaultTimeout(300_000)
    // Before anything that wraps these calls: a real lock would move the pointer of whoever is at this Mac.
    await page.addInitScript(keepPointerInPage)
    // DRIVE_STILL=1: a check of the words and the clicks alone; the pictures it takes show no ground.
    if (process.env.DRIVE_STILL === '1') await page.addInitScript(stillPage, true)
    let failed: (error: Error) => void = () => {}
    const pageFailure = new Promise<never>((_, reject) => (failed = reject))
    page.on('pageerror', (error) => failed(new Error(`page error: ${error.message}`)))
    page.on('console', (message) => {
      if (message.type() === 'error') failed(new Error(`console error: ${message.text()} ${message.location().url}`))
    })
    await Promise.race([task(page, (file) => base + file), pageFailure])
  } catch (error) {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  } finally {
    await browser.close()
    server?.close()
    clearTimeout(timer)
  }
}

function serve(): Promise<Server> {
  const server = createServer(async (request, response) => {
    const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
    const file = join(dist, path.slice(SUBPATH.length) || 'index.html')
    if (!path.startsWith(SUBPATH) || !file.startsWith(dist + sep)) return response.writeHead(404).end()
    try {
      const body = await readFile(file)
      response.writeHead(200, { 'content-type': CONTENT_TYPES[extname(file)] ?? 'application/octet-stream' })
      response.end(body)
    } catch {
      response.writeHead(404).end()
    }
  })
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)))
}

/** Whether a PNG is one flat colour, decoded by the browser that made it. */
export function isFlat(page: Page, png: Buffer): Promise<boolean> {
  return page.evaluate(async (dataUrl) => {
    const image = new Image()
    image.src = dataUrl
    await image.decode()
    const canvas = new OffscreenCanvas(image.width, image.height)
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('2D canvas is not available')
    ctx.drawImage(image, 0, 0)
    const pixels = new Uint32Array(ctx.getImageData(0, 0, image.width, image.height).data.buffer)
    return pixels.every((pixel) => pixel === pixels[0])
  }, `data:image/png;base64,${png.toString('base64')}`)
}
