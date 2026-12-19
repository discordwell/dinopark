// Usage: node tools/look/map-read.ts <out dir> [--parks compact,sprawling,exposed] [--places 12] [--every 20]
// Look round twenty-nine, step 3 (read the held map as a stranger): the instrument. On each test park under the map's
// night, the bot walks from the checkpoint with the map down and stops at `--places` places, one every `--every` seconds
// of its walk (so the bearings have loosened by a real walk). At each place, from the built game: the world with the map
// down, the map's first frame up (0.6 s) and the map after ten seconds held, side by side in one picture
// `<park>-<nn>.png`, with the sheet as drawn (sheet-<park>-<nn>-0.png and -10.png, 4x, for reading the pencil). The
// truth goes to `truth.json` apart (where you stand and face, on the sheet in its pixels, the nearest place to go and
// which way it lies from your facing), for scoring a blind pass made on the pictures alone: tools/look/map-score.ts.
import { mkdir, writeFile } from 'node:fs/promises'
import { isAbsolute, join } from 'node:path'
import type { BreachAct, GameState } from '../../src/contract/game.ts'
import { withWay } from '../../src/core/breach/mapNight.ts'
import { wrapAngle } from '../../src/core/breach/player.ts'
import { advanceGame } from '../../src/core/game.ts'
import { nextBreachInput, nextOpeningInput } from '../../src/core/scripted/breachBot.ts'
import { atTheDoor, cutAt } from '../../src/core/testing/cut.ts'
import { mapNightViewOf } from '../../src/core/view/wayView.ts'
import { buildReferencePark } from '../test-door/parks.ts'
import { driveBuild, root } from '../drive.ts'

/**
 * The act as the bot decides from it: today's bot, which walks knowing where it is (the way lane's map reader stands
 * and reads with the map up); one level object per level, as the bot keeps its fields per level object.
 */
const plain = new WeakMap<BreachAct['level'], BreachAct['level']>()
function knowing(act: BreachAct): BreachAct {
  const level = plain.get(act.level) ?? { ...act.level, way: undefined }
  plain.set(act.level, level)
  return { ...act, level, breach: { ...act.breach, mapNight: undefined } }
}

const args = process.argv.slice(2)
const opt = (name: string, or: string) => (args.includes(name) ? (args[args.indexOf(name) + 1] ?? or) : or)
const parks = opt('--parks', 'compact,sprawling,exposed').split(',')
const places = Number(opt('--places', '12'))
const every = Number(opt('--every', '20'))
const outArg = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!outArg) throw new Error('usage: node tools/look/map-read.ts <out dir>')
const out = isAbsolute(outArg) ? outArg : join(root, outArg)
await mkdir(out, { recursive: true })

function outOfTheTunnel(name: string): BreachAct {
  let state: GameState = withWay(atTheDoor(cutAt(buildReferencePark(name as never)).act), 'map')
  for (let i = 0; state.act === 'breach' && state.breach.opening !== null; i++) {
    if (i > 3000) throw new Error(`${name}: the opening did not end`)
    const next = advanceGame(state, { act: 'breach', input: nextOpeningInput(state) })
    if (!next.ok) throw new Error(`${name}: ${JSON.stringify(next.refusal)}`)
    state = next.state
  }
  if (state.act !== 'breach') throw new Error(`${name}: the night ended at the door`)
  return state
}

const stops: { name: string; park: string; act: BreachAct }[] = []
for (const park of parks) {
  let act = outOfTheTunnel(park)
  for (let i = 0; i < places; i++) {
    for (let t = 0; t < every * 30; t++) {
      const next = advanceGame(act, { act: 'breach', input: { ...nextBreachInput(knowing(act), 1), map: false } })
      if (!next.ok || next.state.act !== 'breach') break
      act = next.state
    }
    stops.push({ name: `${park}-${String(i + 1).padStart(2, '0')}`, park, act })
  }
}

type Truth = Record<string, unknown>
const truth: Record<string, Truth> = {}
await driveBuild(7200, async (page, url) => {
  const served = join(root, 'dist', 'look-states')
  await mkdir(served, { recursive: true })
  for (const { name, act } of stops) {
    await writeFile(join(served, `map-read-${name}.json`), JSON.stringify(act))
    await page.goto(url(`index.html?headless=1&seed=1&state=look-states/map-read-${name}.json`))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0 })
    const step = async (seconds: number) => {
      for (let i = 0; i < Math.round(seconds / 0.1); i++) await page.evaluate(() => window.__dino!.step(0.1))
    }
    await step(0.3)
    const world = await page.screenshot()
    await page.evaluate(() => window.__dino!.act({ hold: { map: true } }))
    await step(0.6)
    const up0 = await page.screenshot()
    const sheet = async () => page.evaluate(() => (window as unknown as { __fpMapFace?: () => string }).__fpMapFace?.() ?? '')
    const sheet0 = await sheet()
    await step(9.4)
    const up10 = await page.screenshot()
    const sheet10 = await sheet()
    const now = (await page.evaluate(() => window.__dino!.state().game)) as BreachAct
    const b = now.breach
    const onSheet = (x: number, z: number) => page.evaluate(([x, z]) => (window as unknown as { __fpMapOnSheet: (x: number, z: number) => [number, number] }).__fpMapOnSheet(x!, z!), [x, z])
    const night = mapNightViewOf(now)
    const m = now.level.cellWorldMetres
    // The nearest ring still to go (not crossed), and which way it lies from the way you face, degrees clockwise.
    const rings = (night?.rings ?? []).filter((r) => !r.crossed).map((r) => ({ ...r, metres: Math.hypot(r.x * m - b.player.at.x, r.y * m - b.player.at.z) })).sort((p, q) => p.metres - q.metres)
    const ring = rings[0]
    const bearing = ring ? (wrapAngle(b.player.yaw - Math.atan2(-(ring.x * m - b.player.at.x), -(ring.y * m - b.player.at.z))) * 180) / Math.PI : null
    const [ux, uy] = await onSheet(b.player.at.x, b.player.at.z)
    const [ex, ey] = await onSheet(b.player.at.x + 1, b.player.at.z)
    const [nx, ny] = await onSheet(b.player.at.x, b.player.at.z + 1)
    truth[name] = {
      at: { x: b.player.at.x, z: b.player.at.z }, yaw: b.player.yaw,
      onSheet: [ux, uy], sheetPerMetre: { east: [ex - ux, ey - uy], south: [nx - ux, ny - uy] },
      bearings: b.mapNight?.bearings,
      nearestRing: ring ? { kind: ring.kind, metres: ring.metres, onSheet: await onSheet(ring.x * m, ring.y * m), turnDegrees: bearing } : null,
    }
    // One picture: the world, the first frame up, ten seconds held.
    const shots = [world, up0, up10].map((p) => `data:image/png;base64,${p.toString('base64')}`)
    const joined = await page.evaluate(async (srcs) => {
      const imgs = await Promise.all(srcs.map((src) => new Promise<HTMLImageElement>((done) => {
        const img = new Image()
        img.onload = () => done(img)
        img.src = src
      })))
      const c = document.createElement('canvas')
      c.width = imgs.reduce((w, i) => w + i.width / 2, 0)
      c.height = imgs[0]!.height / 2
      const g = c.getContext('2d')!
      let x = 0
      for (const i of imgs) {
        g.drawImage(i, x, 0, i.width / 2, i.height / 2)
        x += i.width / 2
      }
      return c.toDataURL('image/png')
    }, shots)
    await writeFile(join(out, `${name}.png`), Buffer.from(joined.split(',')[1]!, 'base64'))
    for (const [k, data] of [['0', sheet0], ['10', sheet10]] as const) {
      if (!data) continue
      const big = await page.evaluate(async (src) => {
        const img = await new Promise<HTMLImageElement>((done) => {
          const i = new Image()
          i.onload = () => done(i)
          i.src = src
        })
        const c = document.createElement('canvas')
        c.width = img.width * 4
        c.height = img.height * 4
        const g = c.getContext('2d')!
        g.imageSmoothingEnabled = false
        g.drawImage(img, 0, 0, c.width, c.height)
        return c.toDataURL('image/png')
      }, data)
      await writeFile(join(out, `sheet-${name}-${k}.png`), Buffer.from(big.split(',')[1]!, 'base64'))
    }
    console.log(name)
  }
})
await writeFile(join(out, 'truth.json'), JSON.stringify(truth, null, 1))
