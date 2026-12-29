// 530 (playtest far-11, 2026-12-27: "Pressed EVACUATE at once: first press refused, it did not say why"): whether the first press on the button that clears (CLEAR, in EVACUATE's place since 2026-12-27) is taken, whenever it comes from the moment the wire map can be seen.
// The chair turns, the glass comes up, and at so many ticks after the bar is there he presses once where the button stands on the map that fills the window. One zoo a press, a play-test's clock.
//
//   pnpm build && node tools/proof/firstPress.check.ts [port=4173] [--at=0,4,8,...]     a line a press; exit 1 where one was swallowed that fell on the button as it was seen
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'
import { keepPointerInPage } from './pagePointer.ts'
import { installStepClock } from './stepClock.ts'

const args = process.argv.slice(2), port = args.find((a) => !a.startsWith('--')) ?? '4173'
const at = (args.find((a) => a.startsWith('--at='))?.slice(5) ?? '0,6,12,18,24,30,36,42,48,54,60,70,90').split(',').map(Number)
const server = spawn('pnpm', ['exec', 'vite', 'preview', '--host', '127.0.0.1', '--port', port, '--strictPort'], { stdio: 'ignore', detached: true })
await new Promise((r) => setTimeout(r, 2500))
const browser = await chromium.launch({ channel: process.env.HAND_CHANNEL, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
let bad = 0, round = false
try {
  for (const ticks of at) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    await page.addInitScript(keepPointerInPage)
    await page.addInitScript(installStepClock, 1000 / 30)
    await page.goto(`http://127.0.0.1:${port}/?day=run&played=careful&days=6&seed=4&escape=hunter`)
    const run = (n: number): Promise<void> => page.evaluate((k) => (window as unknown as { __handClock: { run(n: number, unseen: number): Promise<void> } }).__handClock.run(k, 0), n)
    /** Where the button is on the page now, and what it says; null before it is there. */
    const button = () => page.evaluate(() => {
      const el = document.querySelector<HTMLElement>('.ctl-clear')
      if (!el) return null
      const b = el.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2
      return { x, y, wide: b.width, says: el.classList.contains('waits') ? 'waits' : 'ready', under: document.elementFromPoint(x, y)?.className ?? '' }
    })
    let first = await button()
    for (let k = 0; k < 900 && !first; k++) { await run(2); first = await button() }
    if (!first) { bad++; console.log('the room never came'); await page.close(); continue }
    if (ticks > 0) await run(ticks)
    const seen = (await button())!, inWindow = seen.x > 0 && seen.x < 1280 && seen.y > 0 && seen.y < 800
    if (inWindow) await page.mouse.click(seen.x, seen.y)
    await run(20)
    const after = (await button())!, taken = after.says !== seen.says
    // While his chair turns the glass goes by him and out of the window, and a press is answered with a no: what counts is every one after that.
    if (!inWindow) round = true
    else if (round && !taken) bad++
    console.log(`${String(ticks).padStart(3)} ticks: button ${seen.wide.toFixed(0)} wide at ${seen.x.toFixed(0)},${seen.y.toFixed(0)}${inWindow ? '' : ' (not in the window)'}, under the pointer "${String(seen.under).slice(0, 24)}": "${seen.says}" -> "${after.says}" ${taken ? 'TAKEN' : 'not taken'}`)
    await page.close()
  }
} finally {
  await browser.close()
  try { process.kill(-server.pid!) } catch { /* gone already */ }
}
process.exit(bad ? 1 : 0)
