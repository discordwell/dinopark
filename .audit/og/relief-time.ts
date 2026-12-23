import { playIsle } from '../../src/core/areas/play.ts'
import { landingZoo } from '../../src/core/areas/zoo.ts'
import { cutArea, areaNight } from '../../src/core/areas/night.ts'
import { landUnder } from '../../src/core/breach/oneNight.ts'
import { reliefOf } from '../../src/core/view/dayRelief.ts'
for (const [seed, days] of [[5, 16], [2, 36]] as const) {
  const isle = playIsle(seed, landingZoo(seed), 'sensible', days).isle
  for (const a of isle.areas) for (let k = 0; k < 2; k++) {
    const t0 = performance.now()
    const one = { seed: isle.seed, areas: [a] } as never
    const cut = cutArea(one, a.id)!, t1 = performance.now(), land = landUnder(cut.act)!, t2 = performance.now()
    const r = reliefOf(land, a.site, areaNight(one, a.id)!.state.stands?.flatMap((s) => s.cells)), t3 = performance.now()
    if (k) console.log(seed, a.id, 'cut', (t1 - t0).toFixed(0), 'land', (t2 - t1).toFixed(0), 'relief', (t3 - t2).toFixed(0), 'ms; raised', [...r.height].filter((h) => h > 0.3).length, 'drops', r.drops.length, 'max', Math.max(...r.height).toFixed(1))
  }
}
