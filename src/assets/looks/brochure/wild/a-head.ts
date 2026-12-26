import { type Cut, PI, tile, type V } from '../ink.ts'
import { black, edge, held, join, oval, type Rand, sides, sky, white } from './a-common.ts'

const jade = '#639e70', light = '#9abf79', green = '#367963', jaw = '#edd694'
const gum = '#5a2825', mouth = '#231720', glass = '#835d3e', resin = '#5c3d2e'

// Stations from the sawn neck to the end of the muzzle. The two lips take a
// different curve. The dark back of the smile is part of the solid cheek.
type Station = [x: number, z: number, lower: number, upper: number, temple: number, ridge: number]
const profile: Station[] = [
  [-3.02, 1.5, .68, .68, 1.96, 2.32],
  [-2.37, 1.54, .89, .89, 2.28, 2.78],
  [-1.78, 1.54, 1.26, 1.26, 2.72, 3.09],
  [-.22, 1.54, .63, 1.38, 2.72, 3.13],
  [.46, 1.54, .48, 1.25, 1.98, 2.36],
  [1.22, 1.54, .43, 1.27, 1.89, 2.16],
  [1.96, 1.54, .46, 1.38, 2.02, 2.34],
  [2.83, 1, .51, 1.5, 2.1, 2.46],
  [3.27, .62, .52, 1.52, 1.91, 2.19],
]

function cheek([x, z, lo, hi, brow, top]: Station, inside: boolean): V[] {
  const u = x - Math.max(0, x - 1.78) * .24, w = z - .35 + Math.max(0, x - 1.96) * .21
  if (inside) return [
    [u, -.06, w], [u, lo, w], [u, hi, w], [u, brow, w],
    [u, top - .24, w * .67], [u, top - .18, 0],
  ]
  return [
    [x - Math.max(x, 0) * .077, -.06, z - .145], [x, lo * .61, z + .04],
    [x, lo, z], [x, hi, z], [x, brow, z], [x, top - .09, z * .68], [x, top, 0],
  ]
}

// Leave the pupil itself out of one eye. The other retains its painted catchlight.
function eye(m: Cut, open: boolean) {
  const cx = -.93, cy = 2.12
  const loop = (x: number, y: number, z: number, w: number, h: number, square = false) =>
    Array.from({ length: 8 }, (_, i): V => {
      const a = PI * (i + 1) / 4, s = Math.sin(a), c = Math.cos(a)
      const k = square ? 1 / Math.max(Math.abs(s), Math.abs(c)) : 1
      return [x + w * s * k, y + h * c * k, z]
    })
  const rim = (z: number) => loop(-1, 2.05, z, .78, .67, true)
  const pupil = (z: number) => loop(cx + .145, cy - .018, z, .227, .32)
  join(m, jade, rim(1.54), loop(cx, cy, 1.667, .5, .512), true)
  join(m, white, loop(cx, cy, 1.667, .5, .512), pupil(1.683), true)
  if (open) {
    const eyeRim = rim(1.19), hole = pupil(1.19)
    for (let i = 0; i < hole.length; i++) {
      const j = (i + 1) % hole.length
      m.wash(glass, '#d4ad76', eyeRim[i]!, eyeRim[j]!, hole[j]!, hole[i]!)
    }
    join(m, black, pupil(1.19), pupil(1.683), true)
  } else {
    // Its tube still burns behind the glass, round the painted pupil.
    m.surface = tile.interlock
    oval(m, '#ffd890', cx + .1, cy - .01, 1.688, .4, .42)
    m.surface = tile.enamel
    oval(m, black, cx + .145, cy - .018, 1.7, .2, .29)
  }
  // The moulded arch over the eye continues above the flatter crown.
  const ridge: V[] = [[-1.87, 2.57, 1.45], [-1.47, 3, 1.52], [-.93, 3.12, 1.51], [-.42, 2.98, 1.48], [.03, 2.46, 1.4]]
  join(m, light, ridge, ridge.map(([x, y, z]) => [x, y - .22, z + .085]))
  join(m, green, ridge, ridge.map(([x, y]) => [x, y - .144, 1.208]))
}

// The end of each tooth is broad and flat. Bury its
// root in the lip. Give the two front pairs a real underside from inside.
function tooth(m: Cut, x: number, y: number, z: number, w: number, h: number, depth: number) {
  const a: V[] = [[x - w, y, z], [x - w * .65, y + h, z], [x + .62 * w, y + h, z], [x + w, y, z]]
  m.quad(white, a[0]!, a[1]!, a[2]!, a[3]!)
  if (depth < .15) {
    if (h < 0) m.quad('#d9c395', a[1]!, a[2]!, [x + w * .54, y + h - .042, z - .042], [x - w * .52, y + h - .042, z - .042])
    return
  }
  const b: V[] = a.map(([u, v]) => [u, v, z - depth])
  m.quad(white, b[0]!, b[1]!, b[2]!, b[3]!)
  join(m, '#c8b788', a, b)
}

export function head(m: Cut, r: Rand) {
  for (const side of sides) m.at([0, 0, 0], 0, () => {
    // The one that burns looks to the road, on +Z (data/wild.ts); the sky comes in at the other.
    const open = side === -1
    m.surface = held
    for (let i = 1; i < profile.length; i++) {
      const a = profile[i - 1]!, b = profile[i]!
      for (const inner of [false, true]) {
        m.surface = held
        const left = cheek(a, inner), right = cheek(b, inner)
        const colours = inner ? [resin, glass, glass, resin, glass] : [green, jaw, mouth, jade, light, green]
        for (const [k, col] of colours.entries()) {
          if (inner && i !== 3 && i < 8 && k <= 2) {
            if (!k) m.wash('#493329', glass, left[0]!, right[0]!, right[3]!, left[3]!)
            continue
          }
          if (k === (inner ? 1 : 2) && i <= 2) continue
          if (i === 3 && k === (inner ? 2 : 3) && (!inner || open)) {
            const p = left[k]!
            m.tri(col, p, [p[0], 1.38, p[2]], right[k]!)
            continue
          }
          m.surface = !inner && k === 5 ? tile.wicket : held
          m.quad(m.surface === tile.wicket ? edge : col, left[k]!, right[k]!, right[k + 1]!, left[k + 1]!)
        }
      }
      if (i < 3) continue
      m.surface = held
      // A painted red return under the two rows of ivory.
      for (const top of [true, false]) {
        const lip = ([x, z, lo, hi]: Station, off: number): V => [x, top ? hi + off : lo - off, z + .033]
        if (!top) m.quad('#b7503d', lip(a, 0), lip(b, 0), lip(b, .095), lip(a, .095))
        const n = i === 3 ? 3 : i === 8 ? 1 : 2
        for (let j = 0; j < n; j++) {
          if (i === 3 && j < (top ? 1 : 2)) continue
          const t = (j + .5) / n
          const [x, y, z] = lip(a, .045), [u, v, w] = lip(b, .045)
          const h = (top ? -.344 : .245) * (.82 + r() * .27)
          m.at([x + t * (u - x), y + t * (v - y), z + t * (w - z)], Math.atan2(z - w, u - x),
            () => tooth(m, 0, 0, .028, .46 * Math.hypot(u - x, z - w) / n, h, .11))
        }
      }
    }
    m.surface = held
    eye(m, open)
    oval(m, green, -1.76, 1.25, 1.561, .26, .134, 6)
    oval(m, mouth, -1.66, 1.27, 1.574, .206, .084, 5)
    for (const [x, y, w] of [[-2.64, 1.41, .17], [-2.32, 1.81, .21]] as const)
      oval(m, light, x, y, 1.56, w, w * .85, 5)
    m.at([2.48, 1.845, 1.225], .556, () => {
      oval(m, green, 0, 0, .026, .27, .168, 6)
      oval(m, black, .02, .02, .046, .165, .091, 6)
    }, 1, .24)

    const end = profile[8]!, a = cheek(end, false), b = cheek(end, true)
    for (const face of [a, b]) {
      const inside = face === b, path = inside ? face : [face[0]!, ...face.slice(2)]
      const middle: V[] = path.map(([x, y]) => [x, y, 0])
      for (const k of [0, 2, 3]) {
        if (inside && k !== 3) {
          const lip = k === 0 ? 1 : 2, back = k === 0 ? 0 : 3
          m.wash('#b17245', resin, path[lip]!, middle[lip]!, middle[back]!, path[back]!)
        } else m.quad(inside ? glass : k === 0 ? jaw : jade, path[k]!, middle[k]!, middle[k + 1]!, path[k + 1]!)
      }
      m.tri(inside ? resin : light, path[4]!, middle[4]!, path[5]!)
    }
    m.quad(gum, a[2]!, a[3]!, b[2]!, b[1]!)
    m.tri(jaw, a[0]!, a[1]!, a[2]!)
    for (const top of [true, false]) {
      const y = top ? 1.52 : .52
      m.quad(gum, [3.27, y, 0], [3.27, y, .62], [b[1]![0], y, b[1]![2]], [b[1]![0], y, 0])
      m.quad(gum, [2.904, y, 0], [2.904, y, .547], [2.904, y + (top ? .103 : -.103), .547], [2.904, y + (top ? .103 : -.103), 0])
      m.at([3.28, y, .31], PI / 2, () => tooth(m, 0, 0, .06, .307, top ? -.22 : .1, .4))
    }

    const neck = cheek(profile[0]!, false), lining = cheek(profile[0]!, true)
    join(m, '#d7ae74', [neck[0]!, neck[2]!, ...neck.slice(4)], [lining[0]!, ...lining.slice(2)])
    // Bent roof battens seated inside the lining, clear of the bare mud.
    for (const i of [0, 3, 5]) {
      const [u, , , v, w, q] = cheek(profile[i]!, true)
      const timber: V[] = [u!, v!, w!, q!].map(([x, y, z]) => [x + (i ? 0 : .05), y - .045, z * .949])
      const edge = (s: number): V[] => timber.map(([x, y, z]) => [x + s * .075, y, z])
      join(m, '#80522c', edge(-1), edge(1))
      join(m, '#c69b66', edge(-1), [u!, v!, w!, q!])
      if (i === 3) join(m, '#553620', edge(1), [u!, v!, w!, q!])
    }
    // Diagonal laps in the amber glass mat. The resin lightens where
    // the sun used to shine through the thin spots in the mould.
    for (const x of [-2.65, -1.65, -.531, .694]) {
      const y = .56 + r() * .358
      m.quad('#ae8156', [x, y, 1.183], [x + .413, y + .116, 1.183], [x + .702, y + .493, 1.18], [x + .229, y + .405, 1.18])
      m.tri('#684431', [x + .695, y + .493, 1.173], [x + .159, y + .392, 1.174], [x + .29, y + .478, 1.174])
    }
    m.surface = tile.wicket
    for (const [x, y, h] of [[-2.72, 2.41, .58], [-2.2, 2.71, .64], [-1.63, 2.91, .47]] as const) {
      const tip: V = [x - .377, y + h, .12]
      m.tri(sky, tip, [x - .26, y, .343], [x + .37, y + .09, .221])
      m.quad(edge, tip, [tip[0], tip[1], 0], [x + .37, y + .09, 0], [x + .37, y + .09, .221])
      m.quad(sky, tip, [tip[0], tip[1], 0], [x - .26, y, 0], [x - .26, y, .343])
    }
  }, [1, 1, side])
}
