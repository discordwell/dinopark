// Usage: node tools/feel/mark.ts [park] [out dir, default .audit/feel/mark]
// The feel lane, round one, step 3 ("a mark a person can see": the crosshair is "a tiny white dot at the centre and
// nothing else"): frames at 1280x800 of the built page on a reference park's night, armed, with the eye stood
// (window.__fpEye) over the night's darkest and brightest grounds: the dark meadow and sky, a lit lamp's pool and its
// head, a lit station's front, a burning flare, the map held up. Each is drawn with the mark as the game draws it and
// with candidate marks put in its place by a style over `.fp-hud .cross` (nothing of the game changes), and a 96x96
// crop round the centre of each is saved beside the frame, for look to choose from. Run it on a worker.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BreachAct } from '../../src/contract/game.ts'
import { cellCentreWorld } from '../../src/core/ids.ts'
import { breachView } from '../../src/core/view/firstPersonView.ts'
import type { ReferenceParkName } from '../../src/core/testing/referenceParks.ts'
import { driveBuild, root } from '../drive.ts'
import { armedNight } from './night.ts'

const [parkArg = 'compact', outArg = '.audit/feel/mark'] = process.argv.slice(2)
const park = parkArg as ReferenceParkName
const out = join(root, outArg)
await mkdir(out, { recursive: true })

/** The game's mark, and the candidates drawn in its place. */
const MARKS: Record<string, string> = {
  game: '',
  'dot5-outline': '.fp-hud .cross{width:5px!important;height:5px!important;margin:-2px 0 0 -2px!important;opacity:1!important;box-shadow:0 0 0 1px #000!important}',
  'cross-outline':
    // Four ticks 6 px long, 2 px wide, a 4 px gap round the middle, each outlined in black (drop shadows of the ticks).
    '.fp-hud .cross{width:2px!important;height:2px!important;margin:-1px 0 0 -1px!important;opacity:1!important;background:transparent!important;box-shadow:none!important}' +
    '.fp-hud .cross::before,.fp-hud .cross::after{content:"";position:absolute;background:var(--copy);outline:1px solid #000}' +
    '.fp-hud .cross::before{left:0;top:-10px;width:2px;height:22px;background:linear-gradient(var(--copy) 0 6px,transparent 6px 16px,var(--copy) 16px);outline:none;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 0 #000)}' +
    '.fp-hud .cross::after{top:0;left:-10px;height:2px;width:22px;background:linear-gradient(90deg,var(--copy) 0 6px,transparent 6px 16px,var(--copy) 16px);outline:none;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 0 #000)}',
  'ring-outline': '.fp-hud .cross{width:9px!important;height:9px!important;margin:-6px 0 0 -6px!important;opacity:1!important;background:transparent!important;border:2px solid var(--copy);border-radius:50%;box-shadow:0 0 0 1px #000,inset 0 0 0 1px #000!important}',
}

const yawTo = (from: { x: number; z: number }, to: { x: number; z: number }): number => Math.atan2(-(to.x - from.x), -(to.z - from.z))

function views(act: BreachAct): { name: string; eye: { x: number; z: number; y: number; yaw: number; pitch: number } | null; keys?: string[] }[] {
  const p = act.breach.player
  const m = act.level.cellWorldMetres
  // The nearest lamp the night has lit.
  const lamps = breachView(act, []).lamps.filter((l) => l.on && !l.key.startsWith('flare:') && !l.key.startsWith('handlamp:'))
  const lamp = lamps.sort((a, b) => Math.hypot(a.at.x - p.at.x, a.at.z - p.at.z) - Math.hypot(b.at.x - p.at.x, b.at.z - p.at.z))[0] ?? { at: { x: p.at.x, y: 6.2, z: p.at.z - 10 } }
  const station = act.level.stations.find((s) => !s.dark && s.poweredBy === undefined) ?? act.level.stations[0]!
  const sAt = cellCentreWorld(station.cell, m)
  const from = (to: { x: number; z: number }, metres: number) => ({ x: to.x + metres * Math.SQRT1_2, z: to.z + metres * Math.SQRT1_2 })
  const lampFrom = from(lamp.at, 6)
  const stationFrom = from(sAt, 12)
  return [
    // Out over the park the way the night starts you facing, down at the ground and up at the dark above the trees.
    { name: 'dark-ground', eye: { x: p.at.x, z: p.at.z, y: 1.65, yaw: p.yaw, pitch: -0.12 } },
    { name: 'dark-sky', eye: { x: p.at.x, z: p.at.z, y: 1.65, yaw: p.yaw, pitch: 0.25 } },
    { name: 'lamp-pool', eye: { ...lampFrom, y: 1.65, yaw: yawTo(lampFrom, lamp.at), pitch: Math.atan2(-1.65, 6) } },
    { name: 'lamp-head', eye: { ...lampFrom, y: 1.65, yaw: yawTo(lampFrom, lamp.at), pitch: Math.atan2(lamp.at.y - 1.65, 6) } },
    { name: 'station-front', eye: { ...stationFrom, y: 1.65, yaw: yawTo(stationFrom, sAt), pitch: 0 } },
    { name: 'flare', eye: null, keys: ['KeyF'] },
    { name: 'map-up', eye: null, keys: ['KeyM'] },
  ]
}

await driveBuild(40 * 60, async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  for (const lit of [false, true]) {
    const armed = armedNight(park, 24)
    const act: BreachAct = lit ? { ...armed, breach: { ...armed.breach, relaysOn: armed.breach.relaysOn.map(() => true), flares: 1 } } : { ...armed, breach: { ...armed.breach, flares: 1 } }
    const file = `feel-mark-${lit ? 'lit' : 'dark'}.json`
    await writeFile(join(root, 'dist', file), JSON.stringify(act))
    await page.goto(url(`index.html?state=${file}`))
    await page.waitForFunction(() => window.__dino?.ready === true && window.__dino.state().screen === 'firstPerson', undefined, { timeout: 0, polling: 200 })
    await page.mouse.click(640, 400)
    await page.waitForTimeout(1500)
    for (const v of views(act)) {
      if (!lit && (v.name.startsWith('lamp') || v.name.startsWith('station'))) continue
      if (lit && v.name.startsWith('dark')) continue
      await page.evaluate((eye) => ((window as unknown as { __fpEye?: unknown }).__fpEye = eye ?? undefined), v.eye)
      if (v.name === 'flare') {
        // Thrown where you look, down at the ground ahead: then look at where it burns.
        await page.keyboard.press('KeyF')
        await page.waitForTimeout(2500)
      }
      if (v.name === 'map-up') await page.keyboard.down('KeyM')
      await page.waitForTimeout(1500)
      // Round two: FEEL_MARKS=game draws only the game's own sight (look's, round sixteen).
      for (const [mark, css] of Object.entries(MARKS).filter(([m]) => !process.env.FEEL_MARKS || process.env.FEEL_MARKS.split(',').includes(m))) {
        await page.evaluate((css) => {
          let s = document.getElementById('feel-mark')
          if (!s) {
            s = document.createElement('style')
            s.id = 'feel-mark'
            document.head.append(s)
          }
          s.textContent = css
        }, css)
        await page.waitForTimeout(300)
        const name = `${park}-${lit ? 'lit' : 'dark'}-${v.name}-${mark}`
        await page.screenshot({ path: join(out, `${name}.jpg`), type: 'jpeg', quality: 85 })
        await page.screenshot({ path: join(out, `${name}-crop.png`), clip: { x: 640 - 48, y: 400 - 48, width: 96, height: 96 } })
      }
      if (v.name === 'map-up') await page.keyboard.up('KeyM')
      const fps = await page.evaluate(
        () =>
          new Promise<number>((done) => {
            let n = 0
            const t0 = performance.now()
            const count = () => (performance.now() - t0 < 2000 ? (n++, requestAnimationFrame(count)) : done((n * 1000) / (performance.now() - t0)))
            requestAnimationFrame(count)
          }),
      )
      console.log(`${lit ? 'lit' : 'dark'} ${v.name}: ${Object.keys(MARKS).length} frames; ${fps.toFixed(1)} frames a second`)
    }
  }
})
