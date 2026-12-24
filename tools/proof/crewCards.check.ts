// Whether the crews' cards on the control screen have their pictures, as a person's browser draws them (real time, no step clock) and as a
// play-test's does (--step). Since the screen is made ready a piece a frame they were empty in play-tests (2026-12-24).
//
//   pnpm build && node tools/proof/crewCards.check.ts [port=4173] [times=3] [--step]
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { keepPointerInPage } from './pagePointer.ts'
import { installStepClock } from './stepClock.ts'

const step = process.argv.includes('--step'), [port = '4173', times = '3'] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', port, '--strictPort'], { stdio: 'ignore', detached: true })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
let bad = 0
try {
  for (let i = 0; i < Number(times); i++) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    await page.addInitScript(keepPointerInPage)
    if (step) await page.addInitScript(installStepClock, 1000 / 30)
    await page.goto(`http://127.0.0.1:${port}/?day=run&played=careful&days=6&seed=${4 + i}&escape=hunter`)
    /** The crews' cards, each with the share of its picture that is painted; null before the room is there. */
    const cards = (): Promise<{ name: string; painted: number }[] | null> => page.evaluate(() => {
      const all = [...document.querySelectorAll<HTMLElement>('.ctl-card')].filter((c) => c.querySelector('canvas'))
      return all.length === 0 ? null : all.map((c) => {
        const k = c.querySelector('canvas')!, d = k.getContext('2d')!.getImageData(0, 0, k.width, k.height).data
        let n = 0
        for (let p = 3; p < d.length; p += 4) if (d[p]! > 0) n++
        return { name: (c.textContent ?? '').trim().slice(0, 12), painted: n / (d.length / 4) }
      })
    })
    let got: Awaited<ReturnType<typeof cards>> = null
    for (let k = 0; k < 240 && !got; k++) {
      if (step) await page.evaluate(() => (window as unknown as { __handClock: { run(n: number, unseen: number): Promise<void> } }).__handClock.run(15, 14))
      else await page.waitForTimeout(500)
      got = await cards()
    }
    const empty = got?.filter((c) => c.painted < 0.02) ?? []
    if (!got || empty.length) bad++
    console.log(`${step ? 'step clock' : 'real time'}, zoo ${4 + i}: ${got ? got.map((c) => `${c.name} ${(100 * c.painted).toFixed(0)}% painted`).join(', ') : 'the room never came'}`)
    await page.close()
  }
} finally {
  await browser.close()
  try { process.kill(-server.pid!) } catch { /* gone already */ }
}
process.exit(bad ? 1 : 0)
