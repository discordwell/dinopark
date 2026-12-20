import { createBlood } from '../../assets/looks/brochure/blood.ts'

// Detached HUD canvas, no WebGL, filters, screen compositing or PNG encoding.
export function measure() {
  const canvas = document.createElement('canvas')
  canvas.width = 320
  canvas.height = 180
  const ctx = canvas.getContext('2d')!
  const start = performance.now()
  const blood = createBlood(canvas.width, canvas.height)
  const image = new ImageData(blood.rgba, canvas.width, canvas.height)
  const build = performance.now() - start
  let writes = 0
  for (let frame = 0; frame <= 600; frame++) {
    if (!blood.step({ seconds: frame / 60 })) continue
    ctx.putImageData(image, 0, 0)
    writes++
  }
  // Every sample changes. Take the median of nine batches of four mends.
  const samples: number[] = []
  for (let batch = 0; batch < 9; batch++) {
    const begin = performance.now()
    for (let i = 0; i < 120; i++) {
      if (blood.step({ seconds: 3, mend: (i % 30 + 1) / 30 })) ctx.putImageData(image, 0, 0)
    }
    samples.push((performance.now() - begin) / 120)
  }
  return { buildMs: build, writesInTenSeconds: writes, medianMsPerChange: samples.sort((a, b) => a - b)[4] }
}
