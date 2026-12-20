// Usage: node tools/island-cut-frame.ts [--seed=6]
// Round five, step 5: round four saw the first frame after the island's cut take 14.9 s on w2. This finds whose it is.
// The page is the test page's `?day=island` (src/game/app/islandDay.ts), where the night takes the screen at the cut,
// opened as a player reopens it: the zoo's run saved at the move (core's playFollower, fbSaving's ZOO_KEY) and the
// follower's island saved one act before its cut (ISLAND_KEY), then Continue. The cutting act goes through the island
// screen's own click path (hooks.act). From that act to the night's first drawn frame this prints the wall time, the
// longest gaps between the browser's frames, and a CPU profile of the window with its self time summed by source file,
// so each slow part is named by the file, and so the lane, that spends it. Served by vite's dev server, so a profile's
// frames carry source paths; the night's modules are fetched before the act, so no module compiles inside the window.
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { ISLAND_STYLE, PLAYER_RULES } from '../src/core/data/islandPlayers.ts'
import { endMonth } from '../src/core/island/month.ts'
import { planMonth } from '../src/core/island/players.ts'
import { encodeIsland } from '../src/core/island/save.ts'
import type { Island, IslandAct } from '../src/core/island/state.ts'
import { islandClick } from '../src/core/island/view.ts'
import { playFollower } from '../src/core/testing/fbPlay.ts'
import { islandGameAtTheCut } from '../src/core/testing/islands.ts'
import { atTheMove } from '../src/core/view/fbFlow.ts'
import { ISLAND_KEY } from '../src/game/app/saving.ts'
import { encodeFbRun, ZOO_KEY } from '../src/game/app/fbSaving.ts'
import { root } from './drive.ts'

const arg = (name: string, fallback: string): string => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback
const seed = Number(arg('seed', '6'))
/** --alone: the test page with nothing after the cut (`?island=1&nonight=1`), the island loaded by its hook; the window is the act and 10 s after it. */
const alone = process.argv.includes('--alone')

/** The follower's island one act before its cut, and that act. */
function beforeTheCut(): { island: Island; act: IslandAct } {
  let isl = islandGameAtTheCut(seed, 'follower').landed
  while (isl.month < PLAYER_RULES.monthsMost) {
    for (const a of planMonth('follower', isl)) {
      const r = islandClick(isl, a)
      if (!r.ok) {
        if (ISLAND_STYLE.follower.waits && r.refusal.code === 'cash') break
        continue
      }
      if (r.island.cut) return { island: isl, act: a }
      isl = r.island
    }
    isl = endMonth(isl).island
  }
  throw new Error(`the follower on seed ${seed} never reached a cut`)
}

const { island, act } = beforeTheCut()
const zoo = encodeFbRun({ seed, steps: playFollower(seed, atTheMove).steps }, Date.now())
const server = await createServer({ root, logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } })
await server.listen()
const address = server.httpServer?.address()
if (!address || typeof address === 'string') throw new Error('the server has no port')
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
type Win = Window & { __island?: { act(a: unknown): void }; __dino?: { ready: boolean }; __frames: number[] }
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.setDefaultTimeout(600_000)
  page.on('pageerror', (e) => console.log(`page error: ${e.message}`))
  await page.addInitScript(([zk, z, ik, i]) => {
    if (!window.sessionStorage.getItem('saved')) {
      window.localStorage.clear()
      window.localStorage.setItem(zk!, z!)
      window.localStorage.setItem(ik!, i!)
      window.sessionStorage.setItem('saved', '1')
    }
    const w = window as unknown as Win
    w.__frames = []
    const tick = (t: number): void => {
      w.__frames.push(t)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [ZOO_KEY, zoo, ISLAND_KEY, encodeIsland(island, Date.now())])
  if (alone) {
    await page.goto(`http://127.0.0.1:${address.port}/?island=1&nonight=1&seed=${seed}`)
    await page.waitForFunction(() => (window as unknown as Win).__island !== undefined, undefined, { polling: 200 })
    await page.evaluate((t) => (window as unknown as { __island: { load(t: string): void } }).__island.load(t), encodeIsland(island, 0))
  } else {
    await page.goto(`http://127.0.0.1:${address.port}/?day=island&seed=${seed}`)
    await page.getByRole('button', { name: 'Continue' }).click()
    await page.waitForFunction(() => (window as unknown as Win).__island !== undefined, undefined, { polling: 200 })
    // The night's modules fetched (and compiled by vite) before the act, as a built page holds them in its chunks.
    await page.evaluate(() => Promise.all([import('/src/game/app/islandNightOf.ts' as string), import('/src/game/app/hooks.ts' as string)]))
  }
  await page.waitForTimeout(5000)
  console.log(`seed ${seed}: the follower's island at month ${island.month + 1}, the cutting act ${JSON.stringify(act)}`)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 1000 })
  await cdp.send('Profiler.start')
  const t0 = await page.evaluate((a) => {
    const at = performance.now()
    ;(window as unknown as Win).__island!.act(a)
    return at
  }, act)
  if (alone) await page.waitForTimeout(2000)
  else await page.waitForFunction(() => (window as unknown as Win).__dino?.ready === true, undefined, { polling: 100 })
  const ready = await page.evaluate(() => performance.now())
  await page.waitForTimeout(8000)
  const { profile } = await cdp.send('Profiler.stop')
  const frames = await page.evaluate((from) => (window as unknown as Win).__frames.filter((t) => t >= from), t0)
  const firstAfterReady = frames.find((t) => t >= ready)
  const gaps = frames.map((t, i) => ({ at: (i === 0 ? t0 : frames[i - 1]!) - t0, ms: t - (i === 0 ? t0 : frames[i - 1]!) })).sort((x, y) => y.ms - x.ms).slice(0, 3)
  console.log(`the act to ${alone ? '2 s on (nothing follows)' : 'the night ready'}: ${(ready - t0).toFixed(0)} ms; to the first frame after it: ${firstAfterReady === undefined ? 'none' : (firstAfterReady - t0).toFixed(0)} ms`)
  console.log(`longest gaps between frames in the window: ${gaps.map((g) => `${g.ms.toFixed(0)} ms (from ${g.at.toFixed(0)} ms)`).join(', ')}`)
  // Self time by source file: each sample's leaf frame, times the sampling interval.
  const byId = new Map(profile.nodes.map((n) => [n.id, n]))
  const dt = new Map<number, number>()
  profile.samples!.forEach((id, i) => dt.set(id, (dt.get(id) ?? 0) + (profile.timeDeltas![i] ?? 0) / 1000))
  const byFile = new Map<string, number>()
  for (const [id, ms] of dt) {
    const f = byId.get(id)!.callFrame
    const where = f.url ? f.url.replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '') : `(${f.functionName || 'program'})`
    byFile.set(where, (byFile.get(where) ?? 0) + ms)
  }
  const total = [...byFile.values()].reduce((a, b) => a + b, 0)
  console.log(`profile: ${total.toFixed(0)} ms sampled; self time by file, most first:`)
  for (const [f, ms] of [...byFile].sort((x, y) => y[1] - x[1]).slice(0, 18)) console.log(`  ${ms.toFixed(0).padStart(7)} ms  ${f}`)
  // The same by folder, so the island screen's share is one number (src/game/island is the island lane's).
  const byFolder = new Map<string, number>()
  for (const [f, ms] of byFile) {
    const folder = f.startsWith('/src/') ? f.split('/').slice(0, f.startsWith('/src/game/') || f.startsWith('/src/core/') ? 4 : 3).join('/') : f.startsWith('/node_modules/') ? 'node_modules' : f
    byFolder.set(folder, (byFolder.get(folder) ?? 0) + ms)
  }
  console.log('self time by folder:')
  for (const [f, ms] of [...byFolder].sort((x, y) => y[1] - x[1]).slice(0, 14)) console.log(`  ${ms.toFixed(0).padStart(7)} ms  ${f}`)
  console.log(`  the island screen's own (src/game/island): ${(byFolder.get('/src/game/island') ?? 0).toFixed(0)} ms`)
} finally {
  await browser.close()
  await server.close()
}
