// Checks that a page driven by a tool never asks the browser for the real pointer, and still sees a pointer lock: a real
// one moves the pointer of whoever is at this Mac (2026-12-21, reported by the owner). The browser's own calls are counted
// and not made, so a failing run moves nothing either.
//
//   node tools/proof/pagePointer.check.ts
import { chromium } from 'playwright'
import { keepPointerInPage } from './pagePointer.ts'

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 800, height: 600 } })
await page.addInitScript(() => {
  const w = window as unknown as { real: number }
  w.real = 0
  Element.prototype.requestPointerLock = () => (w.real++, Promise.resolve())
  Document.prototype.exitPointerLock = () => void w.real++
})
await page.addInitScript(keepPointerInPage)
await page.goto('data:text/html,<canvas id=view width=800 height=600 style="position:fixed;left:0;top:0"></canvas>')
await page.evaluate(() => {
  const view = document.getElementById('view')!, seen = { real: 0, changes: 0, dx: 0, dy: 0 }
  Object.assign(window, { seen })
  document.addEventListener('pointerlockchange', () => seen.changes++)
  view.addEventListener('mousedown', () => void view.requestPointerLock())
  document.addEventListener('mousemove', (e) => { if (document.pointerLockElement === view) { seen.dx += e.movementX; seen.dy += e.movementY } })
})
for (let turn = 0; turn < 2; turn++) {
  await page.evaluate(() => document.exitPointerLock())
  await page.mouse.move(400, 300)
  await page.mouse.down()
  await page.mouse.move(500, 280, { steps: 5 })
  await page.mouse.up()
}
const got = await page.evaluate(() => {
  const w = window as unknown as { real: number; seen: object }
  return JSON.stringify({ ...w.seen, real: w.real, held: document.pointerLockElement?.id })
})
await browser.close()
const want = JSON.stringify({ real: 0, changes: 3, dx: 200, dy: -40, held: 'view' })
if (got !== want) {
  console.error(`pagePointer: the page saw ${got}, wanted ${want}`)
  process.exit(1)
}
console.log('pagePointer: the page holds the pointer, the browser never does')
