// Local light[4] names one complete mark. Untagged spill never gets a far point.
// Work in fractional print pixels. Preserve coverage until the final RGB555 step.
export const rhythms = {
  walk: 'steady', fence: 'breath', fault: 'blink', holding: 'blink', live: 'steady',
  staffed: 'steady', shelter: 'steady', command: 'steady', visitor: 'steady', rescue: 'sweep',
  // 2026-12-23, the one night's small lamps: the one on a hatch's block, and the battery lamp by steps up out of a cut.
  hatch: 'steady', stairs: 'steady',
  // R370: the lamps left burning on a road's tall marks (ROAD_LAMPS), each known from afar by its own shape and beat.
  'by.landing': 'blink', 'by.stables': 'steady', 'by.safari': 'steady', 'by.aviary': 'sweep', 'by.hatchery': 'breath', 'by.high': 'steady', 'by.woods': 'steady', 'by.townroad': 'steady', 'by.garden': 'steady', 'by.works': 'steady', 'by.water': 'steady', 'by.heaps': 'steady', 'by.wood': 'breath', 'by.quarry': 'steady',
  // R386: and on the places of the open land (data/wild.ts).
  'by.head': 'breath', 'by.truck': 'steady', 'by.camp': 'breath', 'by.mast': 'blink', 'by.boat': 'sweep',
} as const
export type Signal = keyof typeof rhythms
/** How far off a lamp on a road's tall mark is seen, metres. */
export const BY_REACH = 250
type Strike = (right: number, up: number, width: number, height: number, value: number, red: boolean) => void

/** Offsets from the projected lens, positive Y up. Range is on the ground.
 * Sample depth at the lens once for the whole mark. The searchlight in the
 * cloud is sky, so test its strokes individually against the foreground. */
export function signalPrint(kind: Signal, metres: number, time: number, strike: Strike) {
  // R370: a road's own lamps are few and seen as far as a lit hut is, or half the open country had none to walk to.
  const sky = kind === 'rescue', reach = kind.startsWith('by.') ? BY_REACH : kind === 'shelter' ? 18 : 120
  if (!sky && metres > reach) return
  const smooth = (t: number) => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)
  const value = sky ? 1 : smooth((metres - 11) / 11) * (1 - .36 * smooth((metres - 45) / 75)) * (reach > 120 ? 1 - .3 * smooth((metres - 130) / 110) : 1)
  // A perspective curve through the three print sizes. At 40 m both
  // terms are 80 * 29. The near end is where the mesh takes over.
  // One on a road's tall mark is as large as another at little over half its distance: its shape is what it is known by.
  const size = reach > 120 ? metres * .55 : metres
  const far = (120 - size) * (40 - 11)
  const near = (size - 11) * (120 - 40)
  const n = size <= 11 ? 3 : size >= 120 ? 1 : 1 + 2 * far / (far + near)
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
    // A sock's lamp goes dim and bright; a stair has two; a hide's window is broad; a mast's lamp sways; a flue breathes; the weather's two stand level; bulbs hang in a bow; a hoarding is lit along its top.
    case 'by.landing': bar(0, 0, n, n, false, time % 2.6 < 1.7 ? 1 : .3); break
    case 'by.stables': bar(0, 0, n, n); bar(n + 2, -(2 * n + 1), n, n, false, .75); break
    case 'by.safari': bar(0, 0, 2 * n + 2, n); break
    case 'by.aviary': bar(Math.round(1.6 * Math.sin(time * 1.25)), 0, n, n); break
    case 'by.hatchery': bar(0, 0, n + 1, n + 1, false, .6 + .28 * Math.sin(time * .9)); break
    case 'by.high': for (const s of [-1, 1]) bar(s * (n + 1), 0, n, n, false, s < 0 ? 1 : .7); break
    case 'by.woods': for (let i = -2; i <= 2; i++) bar(i * (n + 1), Math.abs(i) - 2, 1, 1, false, .9); break
    case 'by.townroad': bar(0, 0, 4 * n + 3, 1, false, .85); bar(0, -n, 4 * n + 1, n, false, .4); break
    case 'by.garden': for (const s of [-1, 0, 1]) bar(s * (n + 2), -Math.abs(s) * n, n, n, false, s === 0 ? 1 : .8); break
    case 'by.works': bar(0, 0, n, n); bar(0, -(3 * n + 2), 1, 1, false, .8); break
    case 'by.water': bar(0, 0, n, n, false, .8); break
    case 'by.heaps': for (const s of [-1, 1]) bar(s * n, 0, n, n); break
    case 'by.wood': bar(0, 0, n, n, false, .62 + .2 * Math.sin(time * 2.3) * Math.sin(time * 5.1)); break
    case 'by.quarry': bar(0, 0, n, n); bar(0, n + 1, 1, 1, false, .8); break
    // A lorry's lamp lies flat along the mud; the survey's lantern gutters; the fallen mast's winks red, two and a pause; the launch's rocks in the wind.
    // An eye: broad, with the dark of its pupil in it, and it fails and catches.
    case 'by.head': { const on = Math.sin(time * 1.7) * Math.sin(time * 4.3) > .82 ? .25 : 1; for (const s of [-1, 1]) bar(s * (n + 1), 0, n, n + 2, false, on); break }
    case 'by.truck': bar(0, 0, n, n); bar(2 * n + 1, -n, 3 * n, 1, false, .5); break
    case 'by.camp': bar(0, 0, n, n + 1, false, .72 + .16 * Math.sin(time * 3.1) * Math.sin(time * 1.3)); break
    case 'by.mast': { const t = time % 3.2; bar(0, 0, n + 1, n + 1, true, t < .3 || (t > .7 && t < 1) ? 1 : .22); break }
    case 'by.boat': bar(Math.round(1.2 * Math.sin(time * .8)), Math.round(.8 * Math.abs(Math.sin(time * .8))), n, n); break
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
