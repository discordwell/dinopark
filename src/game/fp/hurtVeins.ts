/**
 * R265: his blood at the edges in the night with its face on. The owner, 2026-12-19: "Red rim should look like blood when you're hurt. It should be
 * like Call of Duty, sort of little blood, like bloodshot eyes, all around the screen." The kit's drawing of it (art/blood) is a red branch
 * with a white shine on it, and stays the other nights'; in this dark it was an ornament. Here the eye itself fills: a dark red comes in at the edges, uneven, near
 * black in the corners; out of it run fine vessels, a pixel wide, forked and lost before they are far in; and it comes and goes with the heart.
 * Drawn in the print's own pixels, once, and only its strength and its reach change.
 */

/** Two of the hurt heart's beats to a swell, as it is heard (art/blood's `bloodPeriod`). */
const PERIOD = 120 / 104
/** Seconds it takes to be gone once you are mended. */
const MEND = 1
/** So long the blow itself stands well into the picture, and so long it takes to settle from there. */
const STRONG = 2.5
const SETTLES = 3.5
/**
 * What it settles to, and stays at till he is dressed: how far in from the edge its haze is, in shares of its depth, and how much its reach and its strength have gone back. It is the one sign that he is wounded and goes with the
 * wound alone (the owner: "You can make it very clear that it's a health indicator"). 2027-01-01: it used to stand ten seconds, draw back, thin out again after half a minute, and come back while something was near him;
 * three players of four wrote "waiting heals", and one lay still for it 106 seconds. So it settles once, with the blow, while he still runs from it, and from then on nothing about it changes but his heart.
 * It is a narrow edge, for a wound may last minutes ("dramatic for ten seconds, then in the way", R371; "too much for me as a picture, but clear", 479).
 */
const REST = { edge: [0.04, 0.27], reach: 0.72, strength: 0.16 } as const

export interface HurtVeins {
  readonly rgba: Uint8ClampedArray<ArrayBuffer>
  /** Draws the frame: `seconds` since the blow, `mend` seconds into its going. True when it is another picture than the last. */
  step(frame: { readonly seconds: number; readonly mend?: number; readonly reducedMotion: boolean }): boolean
}

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

export function createHurtVeins(width: number, height: number): HurtVeins {
  let seed = 0x5eed
  const dice = (): number => {
    seed = (Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0
    return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296
  }
  const n = width * height
  /** The haze: how thick at its fullest, and how far from the edge the place is (0 to 1 of the haze's depth). */
  const haze = new Float32Array(n)
  const deep = new Float32Array(n)
  /** How far in from the edge it is, 1 at the haze's whole depth. */
  const edge = new Float32Array(n)
  /** A vessel: how dark, and how far along it the place is. */
  const vein = new Float32Array(n)
  const along = new Float32Array(n)

  // Value noise, a few cells across the frame.
  const grid = Array.from({ length: 40 * 24 }, dice)
  const noise = (x: number, y: number): number => {
    const [i, j] = [Math.floor(x), Math.floor(y)]
    const [u, v] = [x - i, y - j]
    const at = (a: number, b: number): number => grid[(((b % 24) + 24) % 24) * 40 + (((a % 40) + 40) % 40)]!
    const [s, t] = [u * u * (3 - 2 * u), v * v * (3 - 2 * v)]
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t
  }
  const depth = 0.3 * height
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x
    const [dx, dy] = [Math.min(x, width - 1 - x), Math.min(y, height - 1 - y)]
    // Corners fill first: the two edges add.
    const near = Math.min(dx, dy) - 0.35 * depth * smooth(depth, 0, Math.max(dx, dy))
    edge[i] = near / depth
    const ragged = noise(x / 9, y / 9) * 0.42 + noise(x / 23 + 7, y / 23 + 3) * 0.58
    deep[i] = Math.max(0, near / depth + 0.62 * (ragged - 0.5))
    haze[i] = 0.93 * (1 - smooth(0, 1, deep[i]!)) ** 1.35 * (0.86 + 0.28 * (noise(x / 3, y / 3) - 0.5))
  }

  const dab = (x: number, y: number, ink: number, far: number): void => {
    const [i, j] = [Math.round(x), Math.round(y)]
    if (i < 0 || j < 0 || i >= width || j >= height) return
    const k = j * width + i
    if (ink > vein[k]!) {
      vein[k] = ink
      along[k] = far
    }
  }
  const run = (x: number, y: number, way: number, long: number, thick: number, from: number): void => {
    let turn = (dice() - 0.5) * 0.1
    const set = way
    for (let s = 0; s < long; s += 0.7) {
      const t = s / long
      const far = from + (1 - from) * t
      const ink = (1 - t) ** 0.8 * thick
      dab(x, y, ink, far)
      if (thick > 0.8 && t < 0.3) dab(x + Math.abs(Math.sin(way)), y + Math.abs(Math.cos(way)), ink * 0.8, far)
      // It wanders, and comes back to the way it set out: a vessel, not a curl.
      turn = turn * 0.88 + (dice() - 0.5) * 0.2 + (set - way) * 0.02
      way += turn
      x += Math.cos(way) * 0.7
      y += Math.sin(way) * 0.7
      if (long > 7 && dice() < 0.045) run(x, y, way + (dice() < 0.5 ? 1 : -1) * (0.45 + dice() * 0.6), (long - s) * (0.45 + 0.4 * dice()), thick * 0.78, far)
    }
  }
  const round = 2 * (width + height)
  for (let at = 0; at < round; at += (4 + 9 * dice()) * (height / 180)) {
    // Each from its edge, inward, toward nothing in particular.
    const [x, y, way] = at < width ? [at, 0, Math.PI / 2] : at < width + height ? [width - 1, at - width, Math.PI] : at < 2 * width + height ? [2 * width + height - at, height - 1, -Math.PI / 2] : [0, round - at, 0]
    const big = dice()
    run(x, y, way + (dice() - 0.5) * 1.3, (10 + 34 * big * big) * (height / 180), 0.5 + 0.5 * dice(), 0)
  }

  const rgba = new Uint8ClampedArray(new ArrayBuffer(n * 4))
  let drawn = ''
  return {
    rgba,
    step({ seconds, mend, reducedMotion }) {
      const going = mend === undefined ? 1 : 1 - smooth(0, MEND, mend)
      const phase = (seconds / PERIOD) % 1
      // Lub, and a smaller dub; stopped half full for whoever asks for less motion.
      const beat = reducedMotion ? 0.5 : Math.max(Math.exp(-phase * 5), 0.62 * Math.exp(-Math.max(0, phase - 0.28) * 6) * Number(phase > 0.28))
      const blow = Math.exp(-seconds * 2.2)
      const back = smooth(STRONG, STRONG + SETTLES, seconds)
      const reach = (0.74 + 0.2 * beat + 0.4 * blow) * going * (1 - REST.reach * back)
      const strength = (0.78 + 0.16 * beat + 0.1 * blow) * going * (1 - REST.strength * back)
      const key = `${Math.round(reach * 40)}|${Math.round(strength * 40)}|${Math.round(back * 30)}`
      if (key === drawn) return false
      drawn = key
      for (let i = 0; i < n; i++) {
        const h = haze[i]! * strength * (1 - smooth(0.72, 1.12, deep[i]! / Math.max(reach, 1e-3))) * (1 - back * smooth(REST.edge[0], REST.edge[1], edge[i]!))
        const v = vein[i]! * strength * (1 - smooth(0.7, 1.02, along[i]! / Math.max(reach, 1e-3)))
        const a = 1 - (1 - h) * (1 - 0.92 * v)
        const o = i * 4
        if (a <= 0.01) {
          rgba[o + 3] = 0
          continue
        }
        // The haze is old blood, near black; a vessel fresh in it.
        const f = v / Math.max(1e-3, v + 0.6 * h)
        rgba[o] = 30 + 84 * f
        rgba[o + 1] = 2 + 8 * f
        rgba[o + 2] = 3 + 8 * f
        rgba[o + 3] = 255 * a
      }
      return true
    },
  }
}
