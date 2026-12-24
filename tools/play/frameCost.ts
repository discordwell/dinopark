/**
 * What a frame of the running zoo costs: node tools/play/frameCost.ts '<query>' ['<query>' ...]   on a machine with a browser and a build
 *
 * Each query is a zoo of the test page ('day=run&seed=5&played=careful&days=12&escape=none&coasters=good'), run to about noon:
 * the draw calls and triangles of one frame, and the page's own milliseconds a frame with nothing drawn, the least and the median
 * of twenty-four stretches; and the same with its coasters sold. A graphics card's work is not in them.
 * A query with `&lamplight=1` is a zoo of the closing year: it puts on a night by lamplight that day, and is measured at noon, at seven
 * in the evening and at one at night, with how many people are drawn.
 */
import type { RunHooks } from '../../src/game/running/runGame.ts'
import { driveBuild } from '../drive.ts'

type Counted = Window & { __run?: RunHooks; __drawn?: { calls: number; tris: number; mute: boolean } }
await driveBuild(3400 + (process.pid % 300), async (page, url) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.addInitScript(() => {
    const n = ((window as Counted).__drawn = { calls: 0, tris: 0, mute: false })
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced'] as const) {
      const was = WebGL2RenderingContext.prototype[name] as (...a: number[]) => void
      ;(WebGL2RenderingContext.prototype as unknown as Record<string, unknown>)[name] = function (this: WebGL2RenderingContext, ...a: number[]) {
        n.calls++
        n.tris += ((name.startsWith('drawE') ? a[1]! : a[2]!) * (name.endsWith('Instanced') ? a.at(-1)! : 1)) / 3
        if (!n.mute) was.apply(this, a)
      }
    }
  })
  for (const query of process.argv.slice(2)) {
    await page.goto(url(`index.html?${query}&headless=1`))
    await page.waitForFunction(() => (window as Counted).__run !== undefined, undefined, { timeout: 300_000 })
    console.log(query, await page.evaluate(() => {
      const w = window as Counted, run = w.__run!, n = w.__drawn!
      n.mute = true
      const lamplight = new URLSearchParams(location.search).get('lamplight') !== null
      if (lamplight) {
        const { park } = run.run()
        if (!run.enter({ kind: 'evening', pen: park.pens[0]!.id, ride: park.lines?.find((l) => l.open)?.id ?? null, ahead: 0 } as never)) return 'no night by lamplight can be put on in this zoo today'
      }
      run.skip(380)
      for (let i = 0; i < 20; i++) run.step(0.1)
      const measure = () => {
        n.mute = true
        for (let i = 0; i < 10; i++) run.step(1 / 60)
        // A shared machine only ever adds: the least of many short stretches is the page's own.
        const stretches = Array.from({ length: 24 }, () => { const from = performance.now(); for (let i = 0; i < 20; i++) run.step(1 / 60); return (performance.now() - from) / 20 }).sort((a, b) => a - b)
        const own = { least: +stretches[0]!.toFixed(2), median: +stretches[12]!.toFixed(2) }
        return { ...count(), ownMs: own }
      }
      /** One frame, drawn. */
      const count = () => {
        n.mute = false
        n.calls = n.tris = 0
        run.step(1 / 60)
        const { park, parties } = run.run()
        return { calls: n.calls, triangles: Math.round(n.tris), pens: park.pens.length, parties: parties.length, coasters: park.coasters?.map((c) => [c.track.length, c.trains]) ?? [] }
      }
      // With its coasters, and the same zoo a moment later with them sold.
      const out: unknown[] = [measure()]
      if (lamplight) {
        // Ticks of the day: the clock's own (running/clock.ts), 70 an hour from seven, the night in a hundred.
        for (const [hour, tick] of [['19:00', 840], ['01:00', 1020]] as const) {
          run.skip(Math.max(0, tick - (run.run().tick % 1080)))
          for (let i = 0; i < 10; i++) run.step(0.05)
          // Counted before it is timed: the night is ten seconds long, and the timing alone would run it into the next morning.
          out.push({ hour, tick: run.run().tick % 1080, inside: run.run().parties.reduce((k, p) => k + p.size, 0), ...count(), ...(hour === '01:00' ? {} : { ownMs: measure().ownMs }) })
        }
        return JSON.stringify(out)
      }
      if (run.run().park.coasters?.length) {
        for (const c of run.run().park.coasters!) run.act({ type: 'sell', id: c.id })
        out.push(measure())
      }
      return JSON.stringify(out)
    }))
  }
})
