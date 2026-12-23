// The one night (`&night=one`) photographed on the real screen from places you name, as a standing or a crouched player sees it.
//
//   node tools/look/night-places.ts --park compact --out DIR [--size 1280x800] [--states] NAME=X,Z,TOX,TOZ[,c][,y=FEET][,t=SECONDS][,p=PITCH][,pen=ID] ...
//     c: crouched; y: which floor (its height near this, else the ground); t: the night let run this long first with you
//     where you are, so its pairs are elsewhere on their rounds; pen: below ground, under that pen's hatch
//     used: every hut's rounds and dressings gone (R333); hurt: with a bite on you
//     near=SPECIES,FROM,TO as X,Z,TOX,TOZ: `NAME=near:velociraptor:12` stands 12 m before the first pair of it on a round
//     --played sneak|firstTimer [--every 15] [--from 0] [--to 2400] in place of names: a scripted night, a picture of what it
//     has before it every so many seconds, named by the minute and second (sneak: tools/play/one-night.ts tells who that is)
//     --states writes the states to dist/look-states for step mode and photographs nothing
//     --time N: also the milliseconds a frame of N, with its draws and triangles
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { IDLE_INPUT, type FirstPersonInput } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { advanceBreach } from '../../src/core/acts/breach.ts'
import { TICK_HZ } from '../../src/core/data/scale.ts'
import { advanceGame } from '../../src/core/game.ts'
import { floorAt, groundAt, worldOf } from '../../src/core/ground/world.ts'
import { FRESH_MIND, nextBreachStep } from '../../src/core/scripted/breachBot.ts'
import { fromCheckpoint } from '../../src/core/scripted/roomBot.ts'
import { FRESH_SNEAK, nextSneakStep } from '../../src/core/scripted/sneakBot.ts'
import { NIGHT_PLAYERS } from '../../src/core/testing/night.ts'
import { nightAtTheDoor } from '../play/night.ts'
import { driveBuild, root } from '../drive.ts'

const args = process.argv.slice(2)
const flag = (name: string): string | null => (args.includes(name) ? (args[args.indexOf(name) + 1] ?? null) : null)
const park = flag('--park') ?? 'compact'
const begun = fromCheckpoint(nightAtTheDoor(park, flag('--seed') === null ? undefined : Number(flag('--seed')), { way: 'map', night: 'one' }).act).act

function stood(spec: string): BreachAct {
  const [first, ...more] = spec.split(',')
  const opt = (k: string): number | null => {
    const found = more.find((m) => m.startsWith(`${k}=`))
    return found === undefined ? null : Number(found.slice(k.length + 1))
  }
  const crouch = more.includes('c')
  const on = (act: BreachAct, at: { x: number; z: number }, to: { x: number; z: number }): BreachAct => {
    const { feet: _f, fell: _d, ...player } = act.breach.player
    const near = opt('y')
    const feet = near === null ? groundAt(act.level, at) : floorAt(worldOf(act.level), at, near)
    const pen = opt('pen')
    const cells = act.level.stations.map((s) => s.cell)
    return { ...act, breach: { ...act.breach, ...(more.includes('used') ? { racksTaken: cells, aidUsed: cells } : {}), ...(more.includes('hurt') ? { hurt: { at: act.breach.tick, by: 'fall' as const } } : {}), doorSince: null, map: act.breach.map && { ...act.breach.map, raisedSeconds: 0 }, player: { ...player, at, yaw: Math.atan2(-(to.x - at.x), -(to.z - at.z)), pitch: opt('p') ?? 0, stance: crouch ? 'crouch' : 'walk', stoop: crouch ? 1 : 0, inside: null, underground: pen === null ? null : (pen as never), ...(pen === null ? { feet } : {}) }, ...(act.breach.mapNight ? { mapNight: { ...act.breach.mapNight, lessonAt: (act.breach.tick - 60 * TICK_HZ) as never } } : {}) } }
  }
  let act = begun
  const wait = (seconds: number): void => {
    for (let i = 0; i < seconds * TICK_HZ; i++) {
      const r = advanceBreach(act, { ...IDLE_INPUT, crouch })
      if (r.ok && r.state.act === 'breach') act = r.state
    }
  }
  if (first!.startsWith('near:')) {
    const [, kind, metres] = first!.split(':')
    wait(opt('t') ?? 0)
    const pack = act.level.prowl!.rounds.find((r) => r.habit === 'rounds' && r.pen === undefined && act.level.packs.find((p) => p.id === r.pack)!.species === kind)!.pack
    const a = act.breach.actors.find((x) => x.pack === pack && x.mode !== 'dead')!
    return on(act, { x: a.at.x - Math.sin(a.facing) * Number(metres), z: a.at.z - Math.cos(a.facing) * Number(metres) }, a.at)
  }
  const [x, z, tx, tz] = [first, ...more].slice(0, 4).map(Number) as [number, number, number, number]
  act = on(act, { x, z }, { x: tx, z: tz })
  wait(opt('t') ?? 0)
  return on(act, { x, z }, { x: tx, z: tz })
}

/** A scripted night's own view, every so often. */
function played(who: string): [string, BreachAct][] {
  const [every, from, to] = [Number(flag('--every') ?? 15), Number(flag('--from') ?? 0), Number(flag('--to') ?? 2400)]
  const out: [string, BreachAct][] = []
  let act = nightAtTheDoor(park, flag('--seed') === null ? undefined : Number(flag('--seed')), { way: 'map', night: 'one' }).act
  let sneak = FRESH_SNEAK
  let mind = FRESH_MIND
  for (let t = 0; t < to * TICK_HZ; t++) {
    if (t >= from * TICK_HZ && t % Math.round(every * TICK_HZ) === 0) out.push([`${String(Math.floor(t / TICK_HZ / 60)).padStart(2, '0')}-${String(Math.floor(t / TICK_HZ) % 60).padStart(2, '0')}`, act])
    let input: FirstPersonInput
    if (who === 'sneak') {
      const step = nextSneakStep(act, NIGHT_PLAYERS.firstTimer, sneak)
      sneak = step.mind
      input = step.input
    } else {
      const step = nextBreachStep(act, NIGHT_PLAYERS.firstTimer, 'escape', 'firstTimer', mind)
      mind = step.mind
      input = step.input
    }
    const r = advanceGame(act, { act: 'breach', input })
    if (!r.ok || r.state.act !== 'breach') break
    act = r.state
  }
  return out
}

const shots = flag('--played') !== null ? played(flag('--played')!) : args.filter((a) => /^[\w-]+=/.test(a)).map((a): [string, BreachAct] => [a.slice(0, a.indexOf('=')), stood(a.slice(a.indexOf('=') + 1))])
const served = join(root, 'dist', 'look-states')
const write = async (): Promise<void> => {
  await mkdir(served, { recursive: true })
  for (const [name, state] of shots) await writeFile(join(served, `night-${park}-${name}.json`), JSON.stringify(state))
}
if (args.includes('--states')) {
  await write()
  for (const [name] of shots) console.log(`night-${park}-${name}`)
} else {
  const out = flag('--out') ?? join(root, '.audit', 'night-places')
  await mkdir(out, { recursive: true })
  const [width, height] = (flag('--size') ?? '1280x800').split('x').map(Number) as [number, number]
  const timed = Number(flag('--time') ?? 0)
  await driveBuild(3600, async (page, url) => {
    await write()
    await page.setViewportSize({ width, height })
    for (const [i, [name, state]] of shots.entries()) {
      // The browser keeps the last few pages' scenes: let them go before they fill the machine.
      if (i % 6 === 5) await page.goto('about:blank').then(() => page.waitForTimeout(1500))
      await page.goto(url(`index.html?headless=1&seed=1&state=look-states/night-${park}-${name}.json`))
      await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
      // The map in the hands is printed a moment after the page is ready.
      await page.waitForFunction(() => (window as unknown as { __paperLook?: unknown }).__paperLook !== undefined, undefined, { timeout: 0 })
      // Half a second for what comes into the picture by itself; whoever crouches holds no key here, and would stand up in it.
      await page.evaluate((s) => window.__dino!.step(s), state.breach.player.stance === 'crouch' ? 0 : 0.5)
      await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 88, timeout: 300_000 })
      const cost = await page.evaluate(() => (window as unknown as { __fpCost?: () => { calls: number; triangles: number } }).__fpCost?.() ?? null)
      const ms = timed === 0 ? null : await page.evaluate((n) => {
        const gl = document.querySelector<HTMLCanvasElement>('body > canvas')!.getContext('webgl2')!
        const pixel = new Uint8Array(4)
        const one = () => {
          window.__dino!.step(0)
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        }
        one()
        const t0 = performance.now()
        for (let k = 0; k < n; k++) one()
        return (performance.now() - t0) / n
      }, timed)
      console.log(`${name}${cost ? `  calls ${cost.calls}  triangles ${cost.triangles}` : ''}${ms === null ? '' : `  frame ${ms.toFixed(0)} ms`}`)
    }
  })
}
