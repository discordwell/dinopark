// Usage: node tools/look/lie-frames.ts OUT [--only=eats,sniffs,sleeps,sleepsby,fence,cut] [--at=0.1,0.35,0.8] [--size=640x360]
// Hunters where they used to be in things (2026-12-27, tools/play/clips.ts), by his own eyes on the built page: one that eats and one on a scent, whose snouts were in the earth; and one shot down a metre before a fence and at the foot
// of a cut's wall (animals/lieDown.ts), so many seconds after the shot; and one asleep, before it and from its side (src/game/horror/sleeper.ts). OUT/WHAT-SECONDS.jpg. DRIVE_NO_BUILD=1 skips the build.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Actor } from '../../src/contract/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { add, distance, forward, scale, type Vec2 } from '../../src/core/geom/vec2.ts'
import { signedDistance } from '../../src/core/geom/shapes.ts'
import { groundAt, worldOf } from '../../src/core/ground/world.ts'
import { oneNight, stepNight } from '../../src/core/testing/oneNight.ts'
import { driveBuild, root } from '../drive.ts'

const flag = (name: string, or: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const out = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? join(root, '.audit', 'lie-frames'), at = flag('at', '0.1,0.35,0.8').split(',').map(Number), [width, height] = flag('size', '640x360').split('x').map(Number) as [number, number]
let act = oneNight('compact')
while (act.breach.opening !== null) act = stepNight(act).act
// Asleep is only one whose night it is to sleep, at its own place: any other gets up in the first tick.
while (!act.breach.actors.some((a) => a.kind === 'velociraptor' && a.prowl?.does === 'sleeps')) act = stepNight(act).act
const { level, breach: b } = act, solids = worldOf(level).set.colliders.filter((c) => c.blocksMove), raptor = b.actors.find((a) => a.kind === 'velociraptor' && a.pack !== null)!, sleeper = b.actors.find((a) => a.kind === 'velociraptor' && a.prowl?.does === 'sleeps')!
const yawTo = (from: Vec2, to: Vec2): number => Math.atan2(-(to.x - from.x), -(to.z - from.z)), clear = (p: Vec2, by: number, but?: string): boolean => solids.every((c) => c.id === but || signedDistance(c.shape, p).distance > by)

/** Where it stands, where he does, and how it faces. */
function placed(what: string): { readonly its: Vec2; readonly his: Vec2; readonly facing: number } {
  if (what.startsWith('sleeps')) {
    const his = [0.5, -0.5, 1.6, -1.6, 2.6, -2.6].map((off) => add(sleeper.at, scale(forward(sleeper.facing + off + (what === 'sleeps' ? 0 : 1)), 3))).find((p) => clear(p, 0.5) && Math.abs(groundAt(level, p) - groundAt(level, sleeper.at)) < 0.2)
    if (his !== undefined) return { its: sleeper.at, his, facing: sleeper.facing }
  }
  if (what === 'eats' || what === 'sniffs') {
    const { min, max } = level.geometry.bounds
    for (let i = 0; i < 6000; i++) {
      const p = { x: min.x + 20 + ((i * 7) % (max.x - min.x - 40)), z: min.z + 20 + ((i * 3.7) % (max.z - min.z - 40)) }
      if (clear(p, 5) && [-3, 3].every((x) => [-3, 3].every((z) => Math.abs(groundAt(level, add(p, { x, z })) - groundAt(level, p)) < 0.1))) return { its: p, his: add(p, { x: 0, z: 3.4 }), facing: Math.PI / 2 }
    }
  }
  const ours = what === 'cut' ? /^edge:/ : /^fence:/
  for (const c of solids) {
    if (!ours.test(c.id) || c.shape.kind !== 'wall' || (what === 'cut' && (c.band === undefined || c.band.to - c.band.from < 1.6))) continue
    const { a, b: to } = c.shape, long = distance(a, to), mid = scale(add(a, to), 0.5)
    for (const side of [1, -1]) {
      const n = { x: ((to.z - a.z) / long) * side, z: ((a.x - to.x) / long) * side }, off = (m: number): Vec2 => add(mid, scale(n, m)), low = what === 'cut' ? c.band!.from : groundAt(level, off(1))
      if ([1, 2.5, 4.4].every((m) => clear(off(m), 0.7, c.id) && Math.abs(groundAt(level, off(m)) - low) < 0.2)) return { its: off(1), his: off(4.4), facing: yawTo(off(1), off(4.4)) + 0.4 }
    }
  }
  throw new Error(`no place for ${what}`)
}
function state(what: string): object {
  const { its, his, facing } = placed(what), tick = b.tick, does = what === 'eats' ? 'eats' : what === 'sniffs' ? 'sniffs' : 'looks'
  return { ...act, breach: { ...b, doorSince: null, armed: true, rounds: 6, mapNight: { ...b.mapNight!, holstered: undefined }, player: { ...b.player, at: his, feet: groundAt(level, his), underground: null, inside: null, yaw: yawTo(his, its), pitch: what.startsWith('sleeps') ? -0.42 : -0.2, ...(what.startsWith('sleeps') ? { stance: 'crouch' as const } : {}) },
    actors: b.actors.map((a): Actor => (what.startsWith('sleeps') && a.id === sleeper.id ? a : !what.startsWith('sleeps') && a.id === raptor.id ? { ...a, at: its, feet: groundAt(level, its), facing, mode: 'prowl', prowl: { does, since: tick } } : { ...a, at: { x: 5, z: 5 }, mode: 'dead' })) } }
}

mkdirSync(out, { recursive: true })
await driveBuild(3831, async (page, url) => {
  await page.setViewportSize({ width, height })
  page.on('pageerror', (e) => console.log(`PAGE ERROR ${e.message}`))
  mkdirSync(join(root, 'dist', 'look-states'), { recursive: true })
  const step = (keys: object, seconds: number): Promise<void> => page.evaluate(([k, s]) => {
    window.__dino!.act({ hold: { moveX: 0, moveZ: 0, use: false, yawDelta: 0, fire: false, ...(k as object) } } as never)
    for (let t = 0; t < (s as number) - 1e-6; t += 1 / 30) window.__dino!.step(1 / 30)
  }, [keys, seconds] as const)
  for (const what of flag('only', 'eats,sniffs,sleeps,sleepsby,fence,cut').split(',')) {
    writeFileSync(join(root, 'dist', 'look-states', `lie-${what}.json`), JSON.stringify(state(what)))
    await page.goto('about:blank')
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/lie-${what}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    await page.addStyleTag({ content: '.bare-hud{display:none!important}' })
    const shoots = what === 'fence' || what === 'cut'
    const sleeps = what.startsWith('sleeps')
    await step({}, shoots ? 0.2 : 0.4)
    if (shoots) await step({ fire: true }, 0.1)
    let t = 0
    for (const until of shoots ? at : [sleeps ? 0 : 0.1]) {
      await step({}, until - t)
      t = until
      await page.screenshot({ path: join(out, `${what}-${until}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
    }
    console.log(`${what}: done, ${TICK_HZ} ticks a second`)
  }
})
