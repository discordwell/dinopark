// Usage: pnpm tech:check
// Drives tech.html headless. Walks into a wall for three seconds and checks that the walker stopped
// at it, then points at known builder cells (also at another canvas size and a device pixel ratio
// of 2) and checks the cell picked. Saves shots/tech/walk.png and shots/tech/build.png.
import { mkdir, writeFile } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { PerspectiveCamera, Vector3 } from 'three'
import type { Page } from 'playwright'
import { applyTopDown } from '../src/gfx/rigs/topDown.ts'
import { BUILD_CELL, BUILD_FOV, BUILD_VIEW, CORRIDOR_SOUTH, PLAYER_RADIUS, START, YARD_BOUNDS } from '../src/techdemo/yard.ts'
import { driveBuild, isFlat, root } from './drive.ts'

const dir = join(root, 'shots', 'tech')

await driveBuild(240, async (page, url) => {
  await mkdir(dir, { recursive: true })
  const open = async (query: string) => {
    await page.goto(url(`tech.html?${query}&headless=1`))
    await page.waitForFunction(() => window.__tech?.ready === true)
  }
  const step = (seconds: number) => page.evaluate((s) => window.__tech?.step(s), seconds)
  const state = () => page.evaluate(() => window.__tech?.state())

  // Walk north into the corridor's south wall for three seconds.
  await open('mode=walk')
  await page.evaluate(() => window.__tech?.act({ moveZ: 1 }))
  for (let k = 0; k < 20; k++) await step(0.1)
  const at2 = walkState(await state())
  for (let k = 0; k < 10; k++) await step(0.1)
  const at3 = walkState(await state())
  if (CORRIDOR_SOUTH.shape.kind !== 'wall') throw new Error('the corridor wall is not a wall')
  const face = CORRIDOR_SOUTH.shape.a.z + CORRIDOR_SOUTH.shape.thickness / 2
  const stop = face + PLAYER_RADIUS
  expect(Math.abs(at3.z - stop) < 0.01, `walker at z = ${at3.z} after 3 s; it should rest against the wall at z = ${stop}`)
  expect(Math.abs(at3.x - START.position.x) < 1e-9, `walker drifted sideways to x = ${at3.x}`)
  expect(at2.z === at3.z && at2.x === at3.x, `walker still moving between 2 s (${at2.z}) and 3 s (${at3.z})`)
  expect(at3.touched, 'walker against the wall does not report touching it')
  console.log(`walk: stopped at z = ${at3.z.toFixed(4)} against the wall face at z = ${face}`)
  await page.evaluate(() => window.__tech?.act({ moveZ: 0, yawDelta: 1.2, pitchDelta: -0.05 }))
  await step(1 / 30)
  await shoot(page, 'walk.png')

  // Point at a cell inside pen B, then click it for a path from the walker's start.
  await open('mode=build')
  await step(0)
  await pickCell(page, step, state, { i: 13, j: 6 })
  await page.mouse.down()
  await page.mouse.up()
  await step(1 / 30)
  const picked = buildState(await state())
  expect(sameCell(picked.picked, { i: 13, j: 6 }), `click picked ${JSON.stringify(picked.picked)}`)
  expect((picked.pathLength ?? 0) > 2, `no path to the picked cell: ${JSON.stringify(picked)}`)
  await shoot(page, 'build.png')

  // The same at another canvas size and a device pixel ratio of 2.
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 700, height: 900, deviceScaleFactor: 2, mobile: false })
  await open('mode=build')
  await step(0)
  const buffer = await page.evaluate(() => document.querySelector('canvas')?.width)
  expect(buffer === 1400, `canvas drawing buffer is ${buffer} px wide at a device pixel ratio of 2; expected 1400`)
  await pickCell(page, step, state, { i: 4, j: 4 })
  await cdp.send('Emulation.clearDeviceMetricsOverride')
})

/** Moves the mouse to where `cell`'s centre is drawn, found by projecting it, and checks the page picks that cell. */
async function pickCell(
  page: Page,
  step: (seconds: number) => Promise<void>,
  state: () => Promise<unknown>,
  cell: { i: number; j: number },
): Promise<void> {
  const size = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }))
  const camera = new PerspectiveCamera(BUILD_FOV, size.width / size.height, 0.05, 2000)
  applyTopDown(camera, BUILD_VIEW)
  const center = new Vector3(
    YARD_BOUNDS.min.x + (cell.i + 0.5) * BUILD_CELL,
    0,
    YARD_BOUNDS.min.z + (cell.j + 0.5) * BUILD_CELL,
  ).project(camera)
  const x = ((center.x + 1) / 2) * size.width
  const y = ((1 - center.y) / 2) * size.height
  await page.mouse.move(x, y)
  await step(1 / 30)
  const { hover } = buildState(await state())
  expect(sameCell(hover, cell), `pointer at (${x.toFixed(1)}, ${y.toFixed(1)}) on ${size.width}x${size.height} hovers ${JSON.stringify(hover)}, expected ${JSON.stringify(cell)}`)
  console.log(`build: ${size.width}x${size.height} pointer at (${x.toFixed(1)}, ${y.toFixed(1)}) picks cell (${cell.i}, ${cell.j})`)
}

async function shoot(page: Page, name: string): Promise<void> {
  const png = await page.screenshot()
  const file = join(dir, name)
  expect(!(await isFlat(page, png)), `${name} is one flat colour`)
  await writeFile(file, png)
  console.log(relative(root, file))
}

function expect(ok: boolean, problem: string): asserts ok {
  if (!ok) throw new Error(problem)
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null
}

function sameCell(v: unknown, cell: { i: number; j: number }): boolean {
  return isRecord(v) && v.i === cell.i && v.j === cell.j
}

function walkState(raw: unknown): { x: number; z: number; touched: boolean } {
  const player = isRecord(raw) ? raw.player : undefined
  if (!isRecord(raw) || !isRecord(player) || typeof player.x !== 'number' || typeof player.z !== 'number' || typeof raw.touched !== 'boolean') {
    throw new Error(`not a walk state: ${JSON.stringify(raw)}`)
  }
  return { x: player.x, z: player.z, touched: raw.touched }
}

function buildState(raw: unknown): { hover: unknown; picked: unknown; pathLength: number | null } {
  if (!isRecord(raw) || raw.mode !== 'build') throw new Error(`not a build state: ${JSON.stringify(raw)}`)
  return {
    hover: isRecord(raw.hover) ? raw.hover.cell : null,
    picked: isRecord(raw.picked) ? raw.picked.cell : null,
    pathLength: Array.isArray(raw.path) ? raw.path.length : null,
  }
}
