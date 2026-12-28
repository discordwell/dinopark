/**
 * What he built for the ten under his own hand by night (12, "What he built for the ten"), on the built page:
 *   node tools/look/folk-hand.ts OUT [--only=phone,tap,bandstand,telescope] [--size=960x540]
 * He stands before each, everything that hunts is dead; E held; a picture before it, as his hand is there, and after. Says what is under his hand and which pieces still go. `DRIVE_NO_BUILD=1` where dist/ is built. On a rented machine.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import type { Seed } from '../../src/contract/ids.ts'
import { withOneNight } from '../../src/core/breach/oneNight.ts'
import { onPiece } from '../../src/core/breach/ownFolk.ts'
import { usableOf } from '../../src/core/breach/usable.ts'
import type { FolkThing } from '../../src/core/data/folk.ts'
import { nightOf } from '../../src/core/frontback/night.ts'
import { groundAt } from '../../src/core/ground/world.ts'
import { playRunning } from '../../src/core/running/play.ts'
import { withFolkThings } from '../../src/core/testing/ownZoo.ts'
import { goesOn } from '../../src/core/view/findsView.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2), out = args.find((a) => !a.startsWith('--')) ?? 'shots/folk-hand', flag = (n: string): string | undefined => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3)
const only = flag('only')?.split(',') ?? ['phone', 'tap', 'bandstand', 'telescope'], [width, height] = (flag('size') ?? '960x540').split('x').map(Number) as [number, number]
const night = withOneNight(nightOf(withFolkThings(playRunning(8, 'careful', { days: 9, leaves: true }).run.park), 8 as Seed).act), { level, breach: b } = night, TICK = 6000
/** Where he stands in each one's own frame, how high, how he looks, and at which seconds of E a picture is taken. */
const SCENES: Readonly<Partial<Record<FolkThing, { readonly at: readonly [number, number]; readonly up: number; readonly pitch: number; readonly seconds: readonly number[] }>>> = {
  phone: { at: [0, 0.3], up: 0.1, pitch: -0.25, seconds: [0, 0.3, 1.2] },
  tap: { at: [0, 0.85], up: 0, pitch: -0.2, seconds: [0, 0.3, 1.5] },
  bandstand: { at: [0, 1.65], up: 0.83, pitch: -0.55, seconds: [0, 1, 1.5, 4.5] },
  telescope: { at: [-2, -0.4], up: 1.1, pitch: 0, seconds: [0, 0.2, 2] },
}
function stands(kind: FolkThing): BreachAct {
  const s = SCENES[kind]!, p = level.own!.pieces.find((x) => x.kind === kind)!, at = onPiece(p, s.at), to = level.finds!.find((f) => f.on?.piece === p.id)!.at, { fell: _f, jeep: _j, up: _u, ...you } = b.player
  return { ...night, breach: { ...b, tick: TICK, opening: null, phase: 'crossing', armed: true, actors: b.actors.map((a) => ({ ...a, mode: 'dead' })), player: { ...you, at, feet: groundAt(level, p) + s.up, yaw: Math.atan2(at.x - to.x, at.z - to.z), pitch: s.pitch, underground: null, inside: null } } } as never
}
mkdirSync(out, { recursive: true })
await driveBuild(3700, async (page, url) => {
  page.on('pageerror', (e) => console.log('PAGE ERROR', e.message))
  await page.setViewportSize({ width, height })
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  const step = (use: boolean, seconds: number): Promise<void> => page.evaluate(([u, s]) => { window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: u, yawDelta: 0, pitchDelta: 0 } } as never); for (let t = 0; t < (s as number) - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30) }, [use, seconds] as const)
  for (const kind of only as FolkThing[]) {
    writeFileSync(join(root, 'dist', 'look-states', 'folk-hand.json'), JSON.stringify(stands(kind)))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/folk-hand.json&n=${kind}`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await step(false, 0.6)
    let t = 0
    for (const until of SCENES[kind]!.seconds) {
      if (until > t) await step(true, until - t)
      t = until
      const now = await page.evaluate(() => window.__dino!.state().game) as unknown as BreachAct, id = level.own!.pieces.find((x) => x.kind === kind)!.id
      console.log(kind, until, 'under his hand:', JSON.stringify(usableOf(now.level, now.breach)?.kind ?? null), 'goes on:', goesOn(now.level, now.breach).includes(id), 'eye at it:', now.breach.scope?.since !== undefined, 'feet', now.breach.player.feet?.toFixed(2))
      await page.screenshot({ path: join(out, `${kind}-${String(Math.round(until * 10)).padStart(2, '0')}.png`), timeout: 300_000 })
    }
  }
})
