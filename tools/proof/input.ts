/**
 * Unit `proof`. A person's paths through the built game with real mouse and keyboard events:
 * placing pens and buildings by clicking the palette and the map, laying the guest walk by clicks,
 * dispatching a team on the console, and walking and shooting in the breach. Anything a person would do with a button is done with that button;
 * window.__dino only moves the clock (`step`) and reads the state to aim the next click.
 */
import type { Page } from 'playwright'
import type { BuilderCommand } from '../../src/contract/builder.ts'
import type { GameState } from '../../src/contract/game.ts'
import type { SiteCell } from '../../src/contract/ids.ts'
import type { ScreenView } from '../../src/contract/view.ts'
import type { ParkState } from '../../src/contract/park.ts'
import { cellX, cellY, penId } from '../../src/core/ids.ts'
import { distance, type Vec2 } from '../../src/core/geom/vec2.ts'

export const state = (page: Page): Promise<GameState> => page.evaluate(() => window.__dino!.state().game)
export const view = (page: Page): Promise<ScreenView> => page.evaluate(() => window.__dino!.view())
export const step = (page: Page, seconds: number): Promise<void> => page.evaluate((s) => window.__dino!.step(s), seconds)

interface Box {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

/** The part of the canvas no builder panel covers. */
function freeMap(page: Page): Promise<Box> {
  return page.evaluate(() => {
    const rect = (sel: string) => document.querySelector(sel)?.getBoundingClientRect() ?? null
    const left = rect('.dp-left')
    const right = rect('.dp-right')
    const top = rect('.dp-top')
    const bottom = rect('.dp-bottom')
    // The help line is empty (no box) wherever the advisor speaks (R35, R36).
    const help = rect('.help:not(:empty)')
    return {
      left: (left?.right ?? 0) + 12,
      right: (right?.left ?? innerWidth) - 12,
      top: (top?.bottom ?? 0) + 12,
      // The bottom panel grows with the ghost's sentences: keep well clear of where it may reach.
      bottom: Math.min(bottom?.top ?? innerHeight, help?.top ?? innerHeight, innerHeight - 170) - 12,
    }
  })
}

/** The cell the held tool's ghost stands on: what the pointer hovers, as the builder reads it. */
function hoverOf(command: BuilderCommand | undefined): SiteCell | null {
  if (!command) return null
  switch (command.kind) {
    case 'placeBuilding':
    case 'placePen':
      return command.corner
    case 'placeView':
    case 'placeStation':
      return command.cell
    case 'setTier':
    case 'inspect':
      return null
    case 'extendWalk':
    case 'placeGlass':
      return command.cells.at(-1) ?? null
    default:
      return null
  }
}

async function hovered(page: Page, x: number, y: number): Promise<Hover | null> {
  // A move to where the pointer already is sends no event; nudge it so the builder sees a hover.
  for (const dx of [0, 1, -1]) {
    await page.mouse.move(x + dx, y)
    await step(page, 0)
    const v = await view(page)
    if (v.screen !== 'builder' || !v.view.ghost) continue
    const command = (v.view.ghost as { command?: BuilderCommand }).command
    const cell = hoverOf(command)
    if (cell !== null && command) return { cell, command }
  }
  return null
}

type Hover = { cell: SiteCell; command: BuilderCommand }
type Frame = { cx: number; cy: number; a: Hover; b: Hover; c: Hover; bx: number; cy2: number }

/**
 * A point on the site with a sample 40 px to its side and 40 px above or below it, trying the
 * middle of the free map first and then a grid over it. Near the site's edge one side of a point
 * is off the map, so the sample goes to the other side. When the view is close enough that 40 px
 * stays on one cell, the samples go 90 px out instead (found in play: Series A opens closer).
 */
async function sampleFrom(page: Page, free: Box): Promise<Frame | null> {
  const mid = { x: (free.left + free.right) / 2, y: (free.top + free.bottom) / 2 }
  const points = [mid]
  for (let i = 1; i <= 4; i++) for (let k = 1; k <= 3; k++) {
    points.push({ x: free.left + ((free.right - free.left) * i) / 5, y: free.top + ((free.bottom - free.top) * k) / 4 })
  }
  for (const { x: cx, y: cy } of points) {
    const a = await hovered(page, cx, cy)
    if (!a) continue
    for (const d of [40, 90]) {
      const right = await hovered(page, cx + d, cy)
      const bx = right ? d : -d
      const b = right ?? (await hovered(page, cx - d, cy))
      const down = await hovered(page, cx, cy + d)
      const cy2 = down ? d : -d
      const c = down ?? (await hovered(page, cx, cy - d))
      if (!b || !c) break
      const det = (cellX(b.cell) - cellX(a.cell)) * (cellY(c.cell) - cellY(a.cell)) - (cellX(c.cell) - cellX(a.cell)) * (cellY(b.cell) - cellY(a.cell))
      if (det !== 0) return { cx, cy, a, b, c, bx, cy2 }
    }
  }
  return null
}

type Jacobian = readonly [readonly [number, number], readonly [number, number]]

/** The last reading of the map: a point, the cell under it and screen pixels to cells there. */
let lastFrame: { x0: number; y0: number; cell: SiteCell; j: Jacobian; det: number } | null = null

/** Steps the pointer from `at` toward the target cell; the point and command on it, or null if it leaves the free map. */
async function walkTo(page: Page, free: Box, x0: number, y0: number, start: Hover, j: Jacobian, det: number, tx: number, ty: number): Promise<{ x: number; y: number; command: BuilderCommand } | null> {
  let x = x0
  let y = y0
  let at = start
  for (let k = 0; k < 8; k++) {
    const dx = tx - cellX(at.cell)
    const dy = ty - cellY(at.cell)
    if (dx === 0 && dy === 0) return { x, y, command: at.command }
    x += (j[1][1] * dx - j[0][1] * dy) / det
    y += (-j[1][0] * dx + j[0][0] * dy) / det
    if (x < free.left || x > free.right || y < free.top || y > free.bottom) return null
    const next = await hovered(page, x, y)
    if (!next) return null
    at = next
  }
  return null
}

/** Which way a drag pans the map, learnt the first time a drag moves the target away. */
let panSign = 1

/**
 * Moves the pointer until the held tool's ghost stands on `cell`, zooming out or dragging the map
 * when the cell is under a panel. Returns the point and the ghost's command there.
 */
export async function aim(page: Page, cell: SiteCell): Promise<{ x: number; y: number; command: BuilderCommand }> {
  const tx = cellX(cell)
  const ty = cellY(cell)
  // The builder's camera is fixed (R38): the last aim's reading of the map holds until a pan, a zoom
  // or the game moves the camera. Try it first; a frame costs seconds when drawn in software.
  if (lastFrame) {
    const free = await freeMap(page)
    const { x0, y0, cell: c0, j, det } = lastFrame
    const x = x0 + (j[1][1] * (tx - cellX(c0)) - j[0][1] * (ty - cellY(c0))) / det
    const y = y0 + (-j[1][0] * (tx - cellX(c0)) + j[0][0] * (ty - cellY(c0))) / det
    const at = x >= free.left && x <= free.right && y >= free.top && y <= free.bottom ? await hovered(page, x, y) : null
    const hit = at && (await walkTo(page, free, x, y, at, j, det, tx, ty))
    if (hit) return hit
    lastFrame = null
  }
  for (let zoom = 0; zoom < 10; zoom++) {
    const free = await freeMap(page)
    // Three samples give the local map from screen to cells; then step toward the target. The
    // middle of the free map may be off the site after a pan: then start from a point that is on it.
    const found = await sampleFrom(page, free)
    if (!found) throw new Error('the map shows no ghost under the pointer; is a tool held?')
    const { cx, cy, a, b, c, bx, cy2 } = found
    const j: Jacobian = [
      [(cellX(b.cell) - cellX(a.cell)) / bx, (cellX(c.cell) - cellX(a.cell)) / cy2],
      [(cellY(b.cell) - cellY(a.cell)) / bx, (cellY(c.cell) - cellY(a.cell)) / cy2],
    ]
    const det = j[0][0] * j[1][1] - j[0][1] * j[1][0]
    if (Math.abs(det) < 1e-6) throw new Error('cannot read the map scale from the pointer')
    lastFrame = { x0: cx, y0: cy, cell: a.cell, j, det }
    const hit = await walkTo(page, free, cx, cy, a, j, det, tx, ty)
    if (hit) return hit
    lastFrame = null
    // Where the target would be on screen: off the free map, under a panel or past the window.
    const x = cx + (j[1][1] * (tx - cellX(a.cell)) - j[0][1] * (ty - cellY(a.cell))) / det
    const y = cy + (-j[1][0] * (tx - cellX(a.cell)) + j[0][0] * (ty - cellY(a.cell))) / det
    // Under a panel: zoom out with the wheel at the middle of the free map, so more of the site fits;
    // once zoomed out, drag the ground toward the middle (and the other way if that moved it away).
    if (zoom < 2) {
      await page.mouse.move(cx, cy)
      await page.mouse.wheel(0, 400)
    } else {
      const before = Math.hypot(tx - cellX(a.cell), ty - cellY(a.cell))
      const sx = Math.max(-150, Math.min(150, cx - x)) * panSign
      const sy = Math.max(-120, Math.min(120, cy - y)) * panSign
      await page.mouse.move(cx, cy)
      await page.mouse.down()
      for (let k = 1; k <= 6; k++) await page.mouse.move(cx + (sx * k) / 6, cy + (sy * k) / 6)
      await page.mouse.up()
      await step(page, 0)
      const after = await hovered(page, cx, cy)
      if (!after || Math.hypot(tx - cellX(after.cell), ty - cellY(after.cell)) > before) panSign = -panSign
    }
    await step(page, 0)
  }
  throw new Error(`could not point at cell (${tx}, ${ty})`)
}

/** Clicks the first visible button whose text starts with `text`. */
export async function button(page: Page, text: string, within = 'body'): Promise<void> {
  const target = page.locator(`${within} button:not([disabled])`, { hasText: text }).first()
  await target.click({ timeout: 300_000 })
  await step(page, 0)
}

/**
 * Picks the palette entry for a command, and the escort when the command has one. Returns the
 * command the screen will send, or null when the palette has no entry for it. The game picks who
 * escorts and who covers an inspection (R37), so the returned command names the member the screen
 * sends, which may not be the plan's.
 */
export async function pickTool(page: Page, command: BuilderCommand): Promise<BuilderCommand | null> {
  const key = paletteKey(command)
  if (key === null) return null
  // The palette is a drawer on a small window and shows one group at a time: open both as a person would.
  if (await page.locator('.dp-left.folded').count()) {
    await page.locator('.dp-left button[data-fold="left"]').click()
    await step(page, 0)
  }
  const tile = page.locator(`.dp-left button[data-key="${key}"]`)
  if ((await tile.count()) === 0) {
    await page.locator(`.dp-left button[data-group="${GROUP_OF[key.split(':')[0]!]}"]`).click()
    await step(page, 0)
  }
  await tile.first().click()
  await step(page, 0)
  if (command.kind === 'inspect') {
    const v = await view(page)
    const tool = v.screen === 'builder' ? v.view.palette.find((e) => e.tool.tool === 'inspectPen')?.tool : undefined
    return tool?.tool === 'inspectPen' ? { ...command, cover: tool.cover } : command
  }
  if (command.kind === 'placePen' && command.errand !== null) {
    // The escort is a toggle that sends the first member not yet named (the builder names nobody, R37).
    const toggle = page.locator('.dp-left button[data-action="escort"]')
    const v = await view(page)
    const free = v.screen === 'builder' ? v.view.escort : null
    if ((await toggle.count()) === 0 || free === null) return { ...command, errand: null }
    await toggle.click()
    await step(page, 0)
    return { ...command, errand: free }
  }
  return command
}

/**
 * A tool whose ghost stands on the hovered cell itself, for aiming at a cell another tool cannot
 * name: the security station, or the viewing platform where the round has not shown the station yet (R35).
 */
export async function cellTool(page: Page, cell: SiteCell): Promise<BuilderCommand> {
  const v = await view(page)
  const shown = v.screen === 'builder' ? v.view.palette.filter((e) => e.shown).map((e) => e.tool.tool === 'view' ? `view:${e.tool.kind}` : e.tool.tool) : []
  if (shown.includes('station')) return { kind: 'placeStation', cell }
  // The pen is not read: the tile is picked by its kind, and the ghost faces the nearest pen.
  if (shown.includes('view:platform')) return { kind: 'placeView', view: 'platform', pen: penId(0), cell }
  throw new Error(`no tool in the palette aims at a single cell (shown: ${shown.join(', ')})`)
}

/** The palette group each tile kind sits in (src/game/builder/builderScreen.ts, PaletteEntry.group). */
const GROUP_OF: Record<string, string> = { building: 'buildings', pen: 'pens', tier: 'fences', walk: 'walk', view: 'walk', glass: 'walk', station: 'security', tunnel: 'security', inspectPen: 'tools', remove: 'tools' }

/** The palette tile's data-key for a command (entryKey in src/game/builder/builderScreen.ts). */
function paletteKey(command: BuilderCommand): string | null {
  switch (command.kind) {
    case 'placeBuilding':
      return `building:${command.building}`
    case 'placePen':
      return `pen:${command.species}`
    case 'placeView':
      return `view:${command.view}`
    case 'placeStation':
      return 'station'
    case 'extendWalk':
      return 'walk'
    case 'setTier':
      return `tier:${command.tier}`
    case 'inspect':
      return 'inspectPen'
    default:
      return null
  }
}

/** The cells a click lands on to make `command`: one per command, or a walk's corners and end. */
export function clickCells(command: BuilderCommand, park: ParkState): SiteCell[] {
  switch (command.kind) {
    case 'setTier':
    case 'inspect': {
      // Any cell of the pen: its corner.
      const pen = park.pens.find((p) => p.id === command.pen)
      return pen ? [pen.corner] : []
    }
    case 'placeBuilding':
    case 'placePen':
      return [command.corner]
    case 'placeView':
    case 'placeStation':
      return [command.cell]
    case 'extendWalk': {
      const cells = command.cells
      return cells.filter((c, i) => {
        const prev = cells[i - 1]
        const next = cells[i + 1]
        if (prev === undefined || next === undefined) return next === undefined || i === 0
        return next - c !== c - prev
      })
    }
    default:
      return []
  }
}

/** The yaw that faces from `a` to `b`, as forward(yaw) does. */
export const yawTo = (a: Vec2, b: Vec2): number => Math.atan2(-(b.x - a.x), -(b.z - a.z))
export const wrapAngle = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
export { distance }

// ---------------------------------------------------------------- first person: the mouse and the keys

const LOOK_RADIANS_PER_PIXEL = 0.0025

let lookX = 480

/** Turns the view by `radians` (positive turns left) with the mouse: pointer-locked movement, or a drag. */
export async function turn(page: Page, radians: number): Promise<void> {
  const pixels = Math.round(-radians / LOOK_RADIANS_PER_PIXEL)
  if (pixels === 0) return
  const locked = await page.evaluate(() => document.pointerLockElement !== null)
  const parts = Math.max(1, Math.ceil(Math.abs(pixels) / 100))
  if (!locked) {
    lookX = 480
    await page.mouse.move(lookX, 300)
    await page.mouse.down()
  }
  for (let k = 0; k < parts; k++) {
    lookX += Math.round(pixels / parts)
    await page.mouse.move(lookX, 300)
  }
  if (!locked) await page.mouse.up()
}

/** Which keys are down, so a move presses and releases only what changes. */
export function keyboard(page: Page) {
  const down = new Set<string>()
  return {
    async set(codes: readonly string[]): Promise<void> {
      for (const code of [...down]) if (!codes.includes(code)) {
        await page.keyboard.up(code)
        down.delete(code)
      }
      for (const code of codes) if (!down.has(code)) {
        await page.keyboard.down(code)
        down.add(code)
      }
    },
    async press(code: string): Promise<void> {
      await page.keyboard.press(code)
    },
  }
}
