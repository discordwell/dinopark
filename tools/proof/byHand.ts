/**
 * Unit `proof`. The run a person plays first, with real mouse and keyboard events (input.ts): the
 * seed by clicks, the demo walk by keys and mouse, Series A's pens, walk, views, stations and
 * buildings by clicks, the console by its buttons, the cards by Enter, and the breach by keys and
 * mouse following the proof player's route. Commands no palette click makes yet (setTier,
 * orderStops, placeGlass, inspect) go through window.__dino and are logged, so the gap shows.
 */
import type { Page } from 'playwright'
import type { BuilderCommand } from '../../src/contract/builder.ts'
import type { GameState } from '../../src/contract/game.ts'
import { PEN_WALK } from '../../src/core/data/risk.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { penWalkAutopilot } from '../../src/core/park/penWalk.ts'
import { cellX, cellY } from '../../src/core/ids.ts'
import { THRILL_SEEKER } from '../../src/testing/parks.ts'
import { aim, button, clickCells, distance, keyboard, pickTool, state, step, turn, view, wrapAngle, yawTo } from './input.ts'
import { idsOf, seedSteps, seriesASteps } from './plan.ts'
import { proofPlayer } from './player.ts'

export interface HandLog {
  (line: string): void
}

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)
const walkLength = (s: GameState): number => ('park' in s ? s.park.walk.length : 0)

/** Places one command by palette and map clicks; false when the palette has no entry for it. */
async function place(page: Page, plannedCommand: BuilderCommand, log: HandLog): Promise<void> {
  let command = plannedCommand
  const before = await state(page)
  const planned = command
  const picked = await pickTool(page, command)
  if (picked) {
    if (!same(picked, planned)) log(`  GAP: the escort picker does not offer member ${planned.kind === 'placePen' ? planned.errand : ''} again; escort ${picked.kind === 'placePen' ? picked.errand : ''} goes instead`)
    command = picked
    const cells = clickCells(command, 'park' in before ? before.park : (null as never))
    for (const [i, cell] of cells.entries()) {
      // The walk tool's ghost is the straight run to the pointer, which does not say which cell the
      // pointer is on; aim with the station tool, whose ghost is the cell itself, then take the walk tool.
      const byStation = command.kind === 'extendWalk' || command.kind === 'setTier' || command.kind === 'inspect'
      if (byStation) await pickTool(page, { kind: 'placeStation', cell })
      let at = await aim(page, cell)
      if (byStation) {
        await pickTool(page, command)
        await page.mouse.move(at.x, at.y)
        await step(page, 0)
        const v = await view(page)
        const ghost = v.screen === 'builder' ? (v.view.ghost as { command?: BuilderCommand } | null) : null
        if (!ghost?.command) throw new Error(`the ${command.kind} tool shows no ghost at the aimed cell`)
        at = { ...at, command: ghost.command }
      }
      if (i === cells.length - 1 && command.kind === 'placeView' && !same(at.command, command)) {
        // The view tool faces the nearest pen; between two pens a person cannot pick the other one.
        await page.keyboard.press('Escape')
        log(`  GAP: the view tool at this cell faces ${JSON.stringify(at.command)}; the plan's view faces pen ${command.pen}, so it goes by command`)
        break
      }
      if (i === cells.length - 1 && command.kind !== 'extendWalk' && !same(at.command, command)) {
        throw new Error(`the ghost under the pointer would send ${JSON.stringify(at.command)}, not ${JSON.stringify(command)}`)
      }
      const walkBefore = command.kind === 'extendWalk' ? walkLength(await state(page)) : 0
      const hit = await page.evaluate(([x, y]) => document.elementFromPoint(x as number, y as number)?.tagName ?? '', [at.x, at.y])
      if (hit !== 'CANVAS') throw new Error(`a panel (${hit}) covers the map where ${command.kind} must be clicked`)
      await page.mouse.click(at.x, at.y)
      await step(page, 0)
      await step(page, 0)
      if (command.kind === 'extendWalk') {
        const grew = walkLength(await state(page)) - walkBefore
        const want = at.command.kind === 'extendWalk' ? at.command.cells.length : -1
        if (grew !== want) log(`  walk click at (${cellX(cell)}, ${cellY(cell)}): ghost run ${want} cells, walk grew ${grew}`)
      }
    }
    await page.keyboard.press('Escape')
    let after = await state(page)
    if (same(after, before) && command.kind === 'placeView') {
      await page.evaluate((i) => window.__dino!.act(i), { act: before.act === 'seed' ? 'seed' : 'build', input: { kind: 'command', command } } as const)
      after = await state(page)
    }
    if (same(after, before)) throw new Error(`clicking ${command.kind} changed nothing`)
    if ('park' in after && 'park' in before && command.kind === 'extendWalk' && after.park.walk.length !== before.park.walk.length + command.cells.length) {
      throw new Error(`the walk clicks laid ${after.park.walk.length - before.park.walk.length} cells, the plan ${command.cells.length}`)
    }
    log(`  clicked ${command.kind}`)
    return
  }
  const act = before.act === 'seed' ? 'seed' : 'build'
  const result = await page.evaluate((i) => window.__dino!.act(i), { act, input: { kind: 'command', command } } as const)
  if (!result?.ok) throw new Error(`${command.kind} refused: ${JSON.stringify(result)}`)
  log(`  by command (no click path): ${command.kind}`)
}

/** A pen walk with W, E and the mouse: to the sweet spot, back to the gate, hold E there. */
async function penWalk(page: Page, log: HandLog): Promise<void> {
  const keys = keyboard(page)
  await page.mouse.click(480, 300)
  for (let i = 0; i < 400; i++) {
    const s = await state(page)
    const walk = 'walk' in s ? s.walk : null
    if (!walk) break
    const goal = walk.sweetSpot.found ? walk.gate : walk.sweetSpot.at
    const p = walk.player
    const off = wrapAngle(yawTo(p.at, goal) - p.yaw)
    if (Math.abs(off) > 0.08) await turn(page, off)
    const far = distance(p.at, goal) > PEN_WALK.findRadius / 2
    await keys.set(far ? ['KeyW'] : walk.sweetSpot.found ? ['KeyE'] : [])
    await step(page, far ? 0.5 : 0.2)
  }
  await keys.set([])
  log('  walked the pen by keys and mouse')
}

/**
 * Plays from wherever the page's run stands (the seed, or a state opened with `?state=`) to the
 * ending. `save` keeps the GameState at each act a person reaches, so a later run can start there.
 */
export async function playByHand(page: Page, log: HandLog, shot: (what: string) => Promise<void>, save: (what: string, game: GameState) => Promise<void>): Promise<GameState> {
  const plan = THRILL_SEEKER
  if ((await state(page)).act === 'seed') {
    for (const s of seedSteps(plan)) await place(page, s(idsOf((await state(page) as Extract<GameState, { act: 'seed' }>).park, plan)), log)
    await shot('hand-seed')
    await button(page, 'Walk into the demo pen')
    await penWalk(page, log)
    await button(page, 'Present the demo')
    await page.keyboard.press('Enter')
    await step(page, 0)
    if ((await state(page)).act !== 'build') throw new Error('Enter on the demo day card did not start Series A')
    await save('build', await state(page))
    // Series A.
    for (const s of seriesASteps(plan)) {
      const st = await state(page)
      if (st.act !== 'build') throw new Error(`left the build act early: ${st.act}`)
      const command = s(idsOf(st.park, plan))
      await place(page, command, log)
      // An inspection is a pen walk; walk it by hand too.
      if ((await state(page) as { walk?: unknown }).walk) await penWalk(page, log)
    }
    await shot('hand-build')
    await button(page, 'Open the park')
    if ((await state(page)).act !== 'operations') throw new Error('Open the park did not open it')
    await save('operations', await state(page))
  }
  // The console, by its buttons.
  let dispatched = 0
  for (let i = 0; i < 2000; i++) {
    const s = await state(page)
    if (s.act !== 'operations') break
    const v = await view(page)
    if (v.screen !== 'console') throw new Error(`the console is not up: ${v.screen}`)
    if (s.ops.alarms.some((a) => a.state.phase === 'loose')) {
      // A console button queues its command for the next tick (one per tick), as the loop would run it.
      await button(page, 'Dispatch from')
      await step(page, 1 / TICK_HZ)
      if (dispatched++ === 0) await shot('hand-dispatch')
      continue
    }
    if (s.ops.phase.phase === 'betweenDays') {
      log(`  day ${s.ops.day} of ${s.ops.lastDay} over after ${i} console steps`)
      await button(page, s.ops.day < s.ops.lastDay ? 'Start day' : 'Ring the IPO bell')
      await step(page, 1 / TICK_HZ)
      continue
    }
    await step(page, 1)
  }
  log(`  dispatched ${dispatched} teams by the console's buttons`)
  const after = await state(page)
  if (after.act !== 'ipo') throw new Error(`the bell did not lead to the IPO card: ${after.act}${after.act === 'operations' ? ` on day ${after.ops.day} of ${after.ops.lastDay}, ${after.ops.phase.phase}` : ''}`)
  await save('ipo', after)
  await page.keyboard.press('Enter')
  await step(page, 0)
  // The breach, by keys and mouse along the proof player's route.
  const player = proofPlayer(plan)
  const keys = keyboard(page)
  let fired = 0
  await page.mouse.click(480, 300)
  for (let i = 0; i < 6000; i++) {
    const s = await state(page)
    if (s.act !== 'breach') break
    if (i % 100 === 0) log(`  breach move ${i}: ${s.breach.phase}, relays ${s.breach.relaysOn.filter(Boolean).length} of ${s.level.relays.length}, ${s.breach.rounds} rounds`)
    const move = player.next(s)
    const input = move.act && 'hold' in move.act ? move.act.hold : null
    if (input) {
      if (input.yawDelta) await turn(page, input.yawDelta)
      const codes = [input.moveZ && input.moveZ > 0 ? 'KeyW' : '', input.sprint ? 'ShiftLeft' : '', input.use ? 'KeyE' : ''].filter(Boolean)
      await keys.set(codes)
      if (input.fire) {
        await page.mouse.down()
        await page.mouse.up()
        fired++
      }
      if (input.choose === 'escape') await keys.press('Digit2')
      if (input.choose === 'contain') await keys.press('Digit1')
    }
    await step(page, move.step ?? 0)
  }
  await keys.set([])
  log(`  breach by keys and mouse, ${fired} shots fired by click`)
  return state(page)
}
