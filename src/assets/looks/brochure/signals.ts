// Local light[4] names one complete mark. Untagged spill never gets a far point.
// Work in fractional print pixels. Preserve coverage until the final RGB555 step.
export const rhythms = {
  walk: 'steady', fence: 'breath', fault: 'blink', holding: 'blink', live: 'steady',
  staffed: 'steady', shelter: 'steady', command: 'steady', visitor: 'steady', rescue: 'sweep',
  // 2026-12-23, the one night's small lamps: the one on a hatch's block, and the battery lamp by steps up out of a cut.
  hatch: 'steady', stairs: 'steady',
} as const
export type Signal = keyof typeof rhythms
type Strike = (right: number, up: number, width: number, height: number, value: number, red: boolean) => void

/** Offsets from the projected lens, positive Y up. Range is on the ground.
 * Sample depth at the lens once for the whole mark. The searchlight in the
 * cloud is sky, so test its strokes individually against the foreground. */
export function signalPrint(kind: Signal, metres: number, time: number, strike: Strike) {
  const sky = kind === 'rescue'
  if (!sky && metres > (kind === 'shelter' ? 18 : 120)) return
  const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
  const value = sky ? 1 : smooth((metres - 11) / 11) * (1 - .36 * smooth((metres - 45) / 75))
  // A perspective curve through the three print sizes. At 40 m both
  // terms are 80 * 29. The near end is where the mesh takes over.
  const far = (120 - metres) * (40 - 11)
  const near = (metres - 11) * (120 - 40)
  const n = metres <= 11 ? 3 : metres >= 120 ? 1 : 1 + 2 * far / (far + near)
  const bar = (x: number, y: number, w: number, h: number, red = false, scale = 1) =>
    strike(x, y, w, h, value * scale, red)
  if (kind === 'shelter') {
    strike(0, 0, 3, 1, .56 * smooth((metres - 7) / 4) * smooth((18 - metres) / 4), false)
    return
  }
  if (kind === 'hatch' || kind === 'stairs') {
    // A small lamp: lost in the rain well before a walk's is, from the far side of its own pen or yard.
    strike(0, 0, metres < 30 ? 2 : 1, metres < 30 ? 2 : 1, smooth((metres - 9) / 8) * (1 - smooth((metres - 34) / 26)), false)
    return
  }
  if (!value) return
  switch (kind) {
    case 'walk':
      bar(0, 0, n, n)
      break
    case 'fence':
      bar(0, 0, 2 * n + 1, n, true, .78 + .22 * Math.cos(4 * time + 1.8))
      break
    case 'fault':
    case 'holding':
    case 'live': {
      // Same broken diamond as the four mast faces. Print the two
      // existing fault lenses first. Keep the lower one through the blink.
      if (kind !== 'live') {
        bar(0, -n - 1, n + 1, n + 1, true)
        bar(0, n + 1, n + 1, n + 1, true, time % 1.25 < .625 ? 1 : .35)
        if (kind === 'holding') bar(0, 0, 2*n, 1)
      } else bar(0, 0, 3*n + 1, n)
      for (const s of [-1, 1]) for (const v of [-1, 1]) {
        const red = kind === 'fault' || (kind === 'holding' && v === 1)
        for (let i = 0; i < 5; i++)
          bar(s * (4-i) * .74*n, v * i*n, n, n+.6, red, .84)
      }
      break
    }
    case 'staffed':
      // Leave the upper shelf of brass clear at 20 m. Allow one extra
      // pixel at handover so rounding the pair cannot bridge the mullion.
      for (const s of [-1, 1])
        bar(s * (n + 1 + .5*smooth((40-metres)/10)), 0, 2*n + 1, n + 1, false, smooth((metres-16)/14)**2)
      break
    case 'command':
      for (const s of [-1, 1]) {
        bar(s * (n + 3), 0, n + 1, 2 * n + 3, true)
        bar(s * (n + 1), n + 1, 3, n, true)
      }
      break
    case 'visitor':
      for (const s of [-1, 1]) bar(s * (3 * n + 3), 0, 4 * n + 1, n)
      bar(0, n, n + 2, n + 2, true)
      break
    case 'rescue': {
      // The tight foot of the beam stays over the windsock as the head moves.
      const sweep = Math.sin(time * Math.PI / 3)
      const rows = Math.round(19 + 17 * smooth((140 - metres) / 120))
      for (let i = 1; i <= rows; i++) {
        const u = i / rows
        bar(Math.round(i * .47 * sweep), i, 1 + 2 * Math.floor(u * 4), 1, false, .69 - .55 * u)
      }
      const tip = Math.round(rows * .47 * sweep)
      bar(tip, rows, 15, 1, false, .31)
      bar(tip, rows + 1, 9, 1, false, .22)
      bar(0, 0, 9, 2)
      bar(0, -3, 5, 1)
      break
    }
  }
}
