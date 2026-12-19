// Usage: node tools/feel/tracer.ts [park] [out dir, default .audit/f2/tracer]
// The feel lane, round two, step 1 ("the tracer of a hit and of a miss at 5, 20 and 40 m, level and looking down and
// up: does a miss still read as aiming high?"). The built page on a reference park's night, armed, one raptor feeding
// `metres` straight ahead (tools/feel/night.ts), the sight held at a height; the mouse held with a real click and
// one real press. The page's clock is Playwright's, paused and moved on by hand a sixtieth of a second at a time, so
// the page draws 60 frames per game second however slowly the machine draws them (this machine draws 10 to 14 a
// second). Saves the frames from the press to a tenth of a second after it (1280x800), and prints for each whether
// the round hit. Run it on a worker (on-worker.sh).
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ActorAttention } from '../../src/contract/breach.ts'
import type { BreachAct } from '../../src/contract/game.ts'
import { PLAYER } from '../../src/core/data/breach.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { driveBuild, root } from '../drive.ts'
import { armedNight } from './night.ts'

const [parkArg = 'compact', outArg = '.audit/f2/tracer'] = process.argv.slice(2)
const park = parkArg as ReferenceParkName
const out = join(root, outArg)
await mkdir(out, { recursive: true })
const IGNORING: ActorAttention = { state: 'ignoring', seconds: 0, by: null, noticed: 0 }
const FRAME_MS = 1000 / 60
const RAPTOR_MIDDLE = 0.76

/** Name, metres to the raptor (null: nothing ahead), and the height the sight is held at there (or degrees, with nothing ahead). */
const CASES: [string, number | null, number][] = [
  ['hit-5m-on-body', 5, RAPTOR_MIDDLE],
  ['hit-20m-on-body', 20, RAPTOR_MIDDLE],
  ['hit-40m-on-body', 40, RAPTOR_MIDDLE],
  ['miss-5m-level', 5, PLAYER.eyeHeight],
  ['miss-20m-level', 20, PLAYER.eyeHeight],
  ['miss-40m-over-back', 40, 2.5],
  ['miss-20m-over-back', 20, 2.1],
  ['none-level', null, 0],
  ['none-down-5deg', null, -5],
  ['none-up-5deg', null, 5],
]

await driveBuild(40 * 60, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.clock.install()
  for (const [name, metres, height] of CASES) {
    const placed = armedNight(park, 10, metres === null ? { alone: true } : { alone: true, target: { kind: 'velociraptor', metres } })
    // Feeding and not yet aware of you, so it stays where it was put through the seconds the map takes to go down (a
    // hunting one comes on): 05 rule 2's sure first shot then also counts the sight within 2 degrees of its middle.
    const act: BreachAct = { ...placed, breach: { ...placed.breach, attention: placed.breach.attention.map(() => IGNORING) } }
    await writeFile(join(root, 'dist', 'feel-tracer.json'), JSON.stringify(act))
    await page.goto(url('index.html?state=feel-tracer.json'))
    await page.waitForFunction(() => window.__dino?.ready === true, undefined, { timeout: 0, polling: 200 })
    await page.waitForFunction(() => window.__dino?.state().screen === 'firstPerson', undefined, { timeout: 0, polling: 200 })
    // From here the page's time moves only as this tool moves it.
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 100)
    const box = await page.locator('canvas').first().boundingBox()
    if (!box) throw new Error('no canvas')
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
    // The map, up in the hands as the night is loaded, goes down in the first seconds.
    await page.clock.runFor(3000)
    const locked = await page.evaluate(() => document.pointerLockElement !== null)
    if (!locked) throw new Error('the view did not hold the mouse')
    // Where the raptor and the eye are now; the hand turns the sight onto it at the height asked (one held look).
    const aimed = await page.evaluate(({ metres, height, eye }) => {
      const g = window.__dino!.state().game
      if (g.act !== 'breach') throw new Error('not the breach')
      const p = g.breach.player
      const r = metres === null ? undefined : g.breach.actors[0]
      const d = r ? Math.hypot(r.at.x - p.at.x, r.at.z - p.at.z) : 0
      const yaw = r ? Math.atan2(-(r.at.x - p.at.x), -(r.at.z - p.at.z)) : p.yaw
      const pitch = r ? Math.atan2(height - eye, d) : (height * Math.PI) / 180
      const turn = Math.atan2(Math.sin(yaw - p.yaw), Math.cos(yaw - p.yaw))
      window.__dino!.act({ hold: { yawDelta: turn, pitchDelta: pitch - p.pitch } })
      return { metres: d, mode: r?.mode ?? null }
    }, { metres, height, eye: PLAYER.eyeHeight })
    await page.clock.runFor(4 * FRAME_MS)
    await page.evaluate(() => void ((window as unknown as { __window?: unknown; __dino: { act(i: unknown): unknown } }).__dino.act({ hold: { yawDelta: 0, pitchDelta: 0 } })))
    await page.evaluate(() => void ((window as unknown as { __heard: unknown[] }).__heard = []))
    const rounds = () => page.evaluate(() => {
      const g = window.__dino!.state().game
      return g.act === 'breach' ? g.breach.rounds : -1
    })
    const before = await rounds()
    const wall = Date.now()
    await page.mouse.down()
    const shots: string[] = []
    for (let f = 1; f <= 6; f++) {
      await page.clock.runFor(FRAME_MS)
      if (f === 2) await page.mouse.up()
      const file = join(out, `${name}-f${f}.jpg`)
      await page.screenshot({ path: file, type: 'jpeg', quality: 85 })
      shots.push(file)
    }
    const after = await rounds()
    const heard = await page.evaluate(() => ((window as unknown as { __heard?: { key: string }[] }).__heard ?? []).map((h) => h.key))
    const hit = await page.evaluate(() => {
      const g = window.__dino!.state().game
      return g.act === 'breach' ? g.breach.actors.filter((a) => a.mode === 'dead').length : -1
    })
    console.log(`${name} (the raptor ${aimed.metres.toFixed(1)} m off, ${aimed.mode ?? 'none'}): ${before - after} round(s) spent, raptors down ${hit}; sounds ${heard.join(' ') || 'none'}; 6 frames at 60 per game second in ${((Date.now() - wall) / 1000).toFixed(1)} s of the machine's time; ${shots[0]} ...`)
  }
})
