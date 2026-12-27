import { Group } from 'three'
import { BASIN, HALL_WORK } from '../../../../core/data/halls.ts'
import { Cut, PI, arc, loft, random, tile, type V } from '../ink.ts'
import { K, pipe, round, streak, tide } from '../keeper.ts'
import { bench, clamp, control, flat, gauge, grip, lamp, lit, part, sides, type Room } from './a-common.ts'

const basalt = '#46525a', stone = '#737e82', verdigris = '#348888', copper = '#c98141', sky = '#82c7ec', black = '#101718'

function wall(m: Cut) {
  m.surface = tile.cladding
  m.panel(basalt, 0, 2.5, 0, 4, 5)
  const rand = random(312)
  for (let j = 0; j < 4; j++) {
    const y = j * 1.25
    let x = -2
    for (let i = 0; i < 4; i++) {
      const next = i === 3 ? 2 : x + .66 + rand() * .52
      const a: V = [x, y, .021], b: V = [next - .023, y, .021], c: V = [next - .05, y + 1.23, .013], d: V = [x + .018, y + 1.23, .014]
      const peak: V = [(x + next) * .5, y + .21 + rand() * .75, .062 + rand() * .082]
      m.tri(stone, a, b, peak)
      m.tri(i % 2 ? '#566371' : '#667885', b, c, peak)
      m.tri('#455260', c, d, peak)
      m.tri('#636967', d, a, peak)
      x = next
    }
  }
  m.surface = tile.enamel
  tide(m, -2, 2, .225, .46, '#294041', '#869782')
  m.box(K.iron, 0, .11, .12, 4, .22, .24)
  m.box(K.iron, 0, 3.86, .18, 4, .07, .12)
}

function organ(m: Cut, x: number, z: number) {
  m.at([x, 0, z], Math.atan2(-x, -z), () => {
    // Basalt shoulders, then the pitched mouths of the pipes.
    m.at([0, 0, 0], PI / 4, () => {
      m.lathe((i, j) => j === 0 ? basalt : i % 2 ? '#536264' : stone, [[0, 1.06, 1.06], [.34, 1.06, 1.06], [.51, .93, .93], [1.02, .92, .92], [1.21, 1, 1]], 8)
    })
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * .418, h = 4.7 - ((i + (x > 0 ? 0 : 2)) % 5) * .53
      m.lathe((k, j) => [K.iron, copper, k % 3 ? '#8ea5a1' : K.steel, K.iron, K.bright][j]!,
        [[1.21, .2, .2, u, 0], [1.61, .13, .13, u, 0], [1.83, .184, .184, u, 0], [h - .35, .184, .184, u, 0], [h - .27, .211, .211, u, 0], [h, .205, .205, u, 0]], 10, false)
      m.disc(black, u, h - .022, 0, .194, .194, 10)
      m.panel(black, u, 1.96, .19, .264, .178)
      m.box(copper, u, 1.858, .17, .298, .057, .114)
      m.box(K.bright, u, 2.045, .176, .25, .03, .058)
    }
    for (const s of sides) {
      m.box(verdigris, s * .73, .94, .528, .18, .96, .31)
      m.box(copper, s * .73, 1.36, .528, .21, .09, .34)
    }
    m.box(K.iron, 0, 1.31, .41, 1.59, .15, .16)
    lit(m, () => m.box('#77babb', 0, 1.32, .504, 1.12, .052, .05))
  })
}

function pool(m: Cut) {
  m.at([0, 0, BASIN.z], 0, () => {
    m.disc('#273439', 0, .01, 0, 1.64, 1.64)
    // One side of the wet coping has started to spill.
    m.lathe((i, j) => [basalt, stone, verdigris, K.iron, '#859596', i % 2 ? '#c3cdc1' : '#9aaeac', K.iron][j]!,
      [[0, 1.47, 1.47], [.21, 1.47, 1.47], [.29, 1.38, 1.38], [.79, 1.38, 1.38], [.81, 1.49, 1.49], [.98, 1.49, 1.49], [.999, 1.24, 1.24], [.74, 1.24, 1.24]], 16, false)
    for (let i = 0; i < 16; i++) m.at([0, 0, 0], PI * i / 8, () => {
      m.box(i % 4 ? K.iron : copper, 0, .622, 1.37, .071, .671, .102)
      flat(m, basalt, 0, 1.002, 1.346, .024, .274)
      if (i % 4 === 0) {
        m.box(copper, 0, .59, 1.404, .348, .27, .088)
        m.box(K.iron, 0, .59, 1.456, .29, .228, .022)
        for (let j = -2; j <= 2; j++) m.box(K.steel, j * .054, .59, 1.474, .016, .21, .014)
      }
    })
    m.surface = tile.pond
    m.disc('#3a848e', 0, .942, 0, 1.24, 1.24, 16)
    m.surface = tile.enamel
    for (const s of sides) {
      m.at([0, 0, 0], s * PI / 4, () => {
        for (let i = 0; i < 5; i++) streak(m, -.21 + i * .09, .83, 1.368, .064, .82, '#446b77')
      })
    }
  })
}

/** The rain that comes down the shaft into the basin: a piece of its own, for it stops when something stands over it (R418; keeper.own.hall). */
export function rainfall(m: Cut) {
  m.at([0, 0, BASIN.z], 0, () => {
    const rand = random(72)
    // Little crowns and broken rings. Rain is in two layers, pale where
    // the drops pass the sky and darker where they pass in front of rock.
    for (let i = 0; i < 64; i++) {
      const [s, c] = arc(i * 17, 65), d = .92 * Math.sqrt(rand())
      const x = s * d, z = c * d, h = 1.15 + rand() * 5.46, l = .19 + rand() * .79
      m.at([x, 0, z], rand() * PI, () => {
        lit(m, () => {
          const col = i % 5 === 0 ? '#bbebfa' : i % 2 ? '#5e9eb7' : '#395d77'
          m.tri(col, [-.013, h, 0], [.013, h, 0], [.048, h + l, 0])
          m.tri(col, [0, h, -.013], [0, h, .013], [.048, h + l, 0])
        })
        if (i % 5 === 0) {
          for (let j = 0; j < 11; j++) {
            const r = .12 + rand() * .027
            m.quad(j % 2 ? K.bright : sky, round(r, j, 12, .955), round(r, j + 1, 12, .955), round(.114, j + 1, 12, .955), round(.114, j, 12, .955))
          }
          lit(m, () => m.tri(sky, [-.052, .95, 0], [.038, .95, 0], [.061, 1 + rand() * .17, 0]))
        }
      })
    }
  })
}

function shaft(m: Cut) {
  m.at([0, 0, BASIN.z], 0, () => {
    for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
      // The shaft flares below the grate, so he can see up past the lip
      // from the dry side of the basin.
      const w = i % 2 ? 2.8 : 1.5, d = i % 2 ? 1.5 : 2.8
      m.quad(stone, [-w, 5, -d], [w, 5, -d], [1.75, 7.8, -1.75], [-1.75, 7.8, -1.75])
      m.box(K.iron, 0, 4.86, -d - .09, w * 2 + .47, .23, .26)
      m.box(verdigris, 0, 4.724, -d - .1, w * 2 + .38, .06, .23)
      m.box(K.bright, 0, 4.69, -d + .02, w * 2 + .26, .025, .045)
      for (const s of sides) {
        m.beam(K.iron, [s * (w - .08), 4.78, .06 - d], [s * 1.68, 7.77, -1.71], .094)
        m.box(copper, s * (w - .1), 4.84, -d - .06, .18, .37, .39)
      }
      for (let j = 0; j < 3; j++) {
        const f = (.2 + j * .842) / 2.8
        m.box(K.steel, 0, 5.2 + j * .842, -d + (d - 1.75) * f + .02, 2 * (w + (1.75 - w) * f), .067, .072)
      }
    })
    lit(m, () => m.wash('#2c5270', '#7fa9bf', [-1.78, 7.81, -1.78], [1.78, 7.81, -1.78], [1.78, 7.81, 1.78], [-1.78, 7.81, 1.78]))
    // Its grate goes down on a chain, and is prop.unasked's (R389).
  })
}

function shell(m: Cut) {
  flat(m, stone, 0, 0, 0, 17, 17)
  for (let i = -8; i <= 8; i += 2) {
    flat(m, basalt, i, .003, 0, .037, 17)
    flat(m, basalt, 0, .003, i, 17, .037)
  }
  flat(m, basalt, 5, 5, 0, 7, 17)
  flat(m, basalt, -5, 5, 0, 7, 17)
  flat(m, basalt, 0, 5, 5.05, 3, 6.9)
  flat(m, basalt, 0, 5, -6.25, 3, 4.5)
  for (const s of sides) {
    for (const t of sides) organ(m, 7.4 * s, 7.4 * t)
    m.box(K.iron, s * 1.75, 4.78, 0, .18, .34, 17)
    for (let i = 0; i < 3; i++) {
      const u = s * (2.14 + i * .34)
      loft(m, [[-8.5, 4.5, .119, .119, u], [-3, 4.5, .119, .119, u], [.66, 4.34, .119, .119, u], [5.8, 4.34, .119, .119, u], [8.5, 3.53, .119, .119, u]], i === 0 ? copper : K.steel)
      for (const z of [-4, 2.4, 5.55]) m.box(K.iron, u, 4.67, z, .09, .66, .08)
    }
    m.box(K.iron, 0, 4.72, s * 4.81, 17, .21, .25)
  }
  shaft(m)
  pool(m)
  m.surface = tile.pond
  for (const s of sides) {
    m.disc('#33515e', s * 1.5, .009, -1.1, 1.12, 2.83, 16, .31)
    m.disc('#436778', s * 2.73, .011, 1.82, .72, 1.13, 10, .41)
  }
  m.surface = tile.enamel
  m.at([4.12, 0, 8.499], PI, () => recorder(m, 3, .146))
}

// Moving paper between two spools, a brass tracing arm, and a burst of
// oscillations just before the paper disappears into the take-up reel.
function recorder(m: Cut, w: number, depth: number) {
  m.box(K.iron, 0, 1.73, depth * .48, w, 1.57, depth * .94)
  m.box(verdigris, 0, 1.69, depth * .95, w - .1, 1.36, .046)
  const z = depth + .028
  m.panel(K.bone, 0, 1.66, z, w * .81, .82)
  for (let i = -3; i <= 3; i++) m.panel('#b59c71', 0, 1.66 + i * .11, z + .002, w * .8, .013)
  let last = 1.67
  for (let i = 0; i < 32; i++) {
    const x = w * (i / 40 - .4), h = 1.64 + Math.sin(i * 1.94) * (.041 + .296 * Math.exp(-(((i - 22) / 5) ** 2)))
    m.quad('#72382b', [x, last - .022, z + .005], [x + w / 40, h - .022, z + .005], [x + w / 40, h + .022, z + .005], [x, last + .022, z + .005])
    last = h
  }
  for (const s of sides) {
    m.post(K.steel, s * .41 * w, 1.64, z, .092, 1.06, .092)
    m.post(K.iron, s * .41 * w, 2.18, z, .116, .094)
    m.box(K.bright, s * .26 * w, 2.28, z, .29, .062, .038)
  }
  m.beam(copper, [w * .35, 1.16, z + .062], [w * .126, 1.89, z + .048], .057)
  m.post(K.soot, w * .126, 1.91, z + .052, .064, .13)
  m.box(K.iron, 0, 2.5, z, w, .12, .21)
  lit(m, () => m.box('#e9c477', 0, 2.42, z + .047, w * .66, .051, .09))
}

function piece(m: Cut, own: number) {
  if (own === 0) {
    bench(m, 0, 2.98, .88)
    recorder(m, 2.84, .48)
    for (let i = 0; i < 4; i++) pipe(m, i % 2 ? K.bone : K.lagging, -1.23, -.26, 1 + i % 2 * .15, .53 + .18 * Math.floor(i / 2), .087)
    m.box(K.green, .79, 1.025, .56, .87, .25, .57)
    for (let i = 0; i < 4; i++) m.post(i % 2 ? K.ochre : K.bright, .5 + i * .18, 1.17, .74, .067, .09)
  } else if (own === 1) {
    m.box(K.iron, 0, 1.68, .223, 2.06, 2.82, .414)
    for (const s of sides) {
      gauge(m, .481 * s, 2.46, .46, .44, s * .74)
      m.box(K.green, .48 * s, 1.23, .46, .67, 1.31, .073)
      for (let j = 0; j < 8; j++) m.panel(K.bone, .484 * s, 1.73 - j * .14, .503, j % 2 ? .26 : .38, .028)
      m.box(copper, .48 * s, 1.22, .526, .084, 1.03, .057)
    }
  } else if (own === 2) {
    // A wind vane, stopped under its bell. A broken cup on the table.
    bench(m, 0, 2.18, .97)
    m.post(K.iron, -.21, 1.03, .5, .431, .26)
    m.post(copper, -.21, 1.86, .5, .042, 1.6)
    gauge(m, -.21, 1.38, .6, .3, 1.39)
    for (let i = 0; i < 3; i++) m.at([-.21, 2.61, .5], 2 * PI * i / 3, () => {
      m.box(K.bright, .18, 0, 0, .37, .042, .043)
      m.at([.364, 0, 0], 0, () => m.lathe(K.steel, [[-.11, .035, .035], [0, .125, .125], [.064, .138, .138]], 8, false), 1, 0, PI / 2)
    })
    m.post(K.bright, .61, 1.02, .52, .05, .24, .16)
    m.box(K.bone, .5, .925, .7, .71, .036, .42)
    m.beam(K.soot, [.41, .96, .84], [.68, .96, .62], .031)
  } else {
    // A lifeline on its hook and a single boot beneath it. No irons up the wall: below ground a ladder is the way out, and nothing else looks like one.
    m.box(K.iron, .2, 2.26, .12, 1.5, .16, .1)
    m.beam(K.steel, [.4, 2.26, .16], [.4, 2.32, .56], .06)
    for (let k = 0; k < 4; k++) m.at([.4, 1.68, .41 + .051 * k], 0, () => m.lathe(K.ochre, [[-.032, .257, .624], [.03, .257, .624], [.032, .208, .566], [-.032, .208, .566]], 10, false), 1, 0, PI / 2)
    m.lathe(K.rust, [[.02, .147, .33, -.17, .44], [.17, .144, .29, -.17, .41], [.25, .14, .15, -.17, .27], [.5, .15, .165, -.17, .26]], 8)
    m.disc(black, -.17, .504, .26, .125, .14, 8)
  }
}

export const high: Room = {
  shell, wall, piece,
  lamps: (_, shade) => [
    lamp(0, 4.15, BASIN.z, 'sky', 3.5 - 3 * shade),
    ...(shade < .62 ? [lamp(0, 1.92, BASIN.z, 'sky', 1.8)] : []),
    lamp(2.36, 2.46, 6.62, 'brood', 1.8),
    // What of the shaft's light lies in the corners goes with it (R418).
    lamp(5.95, 2.48, -5.99, 'sky', 1.35 - .95 * shade), lamp(-5.95, 2.48, 5.99, 'sky', 1.35 - .95 * shade),
  ],
  local: own => own === 0 ? [lamp(0, 2.23, .83, 'ember')] : [],
  work(p) {
    const root = control('high')
    // The register is set into the siren wall. Only the hand slide
    // stands forward, on the square allowed by hallBoxes.
    const vent = new Group()
    root.add(vent)
    vent.position.z = -.327
    vent.scale.z = .3
    part(root, p, [0, 0, 0], m => {
      m.at([0, 0, vent.position.z], 0, () => {
        m.box(K.soot, 0, 2.52, -.26, 1.97, 4.94, .43)
        m.box(verdigris, 0, .377, .02, 1.99, .754, .51)
        lit(m, () => m.panel('#39647c', 0, 1.64, -.039, 1.78, 1.81))
        for (const s of sides) {
          m.box(K.steel, s * .899, 2.18, .074, .17, 3.38, .53)
          m.box(K.ochre, s * .891, 1.5, .332, .074, .89, .027)
          m.box(copper, s * .68, 4.35, -.045, .12, 1.28, .136)
        }
        m.box(K.steel, 0, 3.86, .12, 1.97, .185, .53)
        m.box(K.steel, 0, .74, .12, 1.97, .185, .53)
        m.box(verdigris, 0, 3.16, -.012, 1.76, 1.27, .5)
        pipe(m, K.iron, -1, 1, 2.55, .32, .054)
        for (const s of sides) {
          for (let k = 0; k < 6; k++) m.box(K.iron, s * .346, 2.711 + k * .18, .228, .6, .094, .092)
        }
      }, [1, 1, vent.scale.z])
      m.box(K.iron, 0, .352, 0, .675, .704, .654)
      m.box(verdigris, 0, .721, 0, .696, .065, .68)
      m.box(K.soot, 0, .886, .266, .42, .307, .094)
      for (const s of sides) {
        m.box(K.iron, s * .272, 1.232, .227, .138, 1.394, .181)
        m.box(copper, s * .272, 1.27, .324, .086, 1.269, .038)
        m.beam(K.bone, [s * .096, .947, .322], [0, .83, .322], .047, .021)
        m.box(K.steel, s * .272, 1.886, 0, .126, .131, .59)
      }
    })
    const blades = Array.from({ length: 5 }, (_, i) => part(vent, p, [0, .994 + i * .342, .137], m => {
      m.box('#3a716e', 0, 0, 0, 1.65, .074, .356)
      m.box(K.bright, 0, 0, .154, 1.66, .086, .056)
      m.box(K.iron, 0, 0, -.16, 1.66, .074, .026)
    }))
    const slider = part(root, p, [0, 1.4, .5], m => {
      m.box(verdigris, 0, 0, -.086, .65, .125, .163)
      pipe(m, K.ochre, -.295, .295, 0, 0, .09)
      for (let j = -2; j <= 2; j++) pipe(m, K.bone, j * .078 - .016, j * .078 + .016, 0, 0, .095, 8)
      for (const s of sides) m.box(K.iron, s * .271, 0, -.081, .152, .223, .263)
    })
    // Each ribbon pivots on the guard bar. The wind has torn the ends apart.
    const stream = new Group()
    root.add(stream)
    stream.position.set(0, 2.55, -.217)
    const flags = part(stream, p, [0, 0, 0], m => {
      for (let i = -2; i <= 2; i++) {
        const x = i * .341, l = .87 + .23 * Math.cos(i * 5.9 + 3 * i), s = i % 2 ? -1 : 1
        const col = i % 2 ? '#ffc156' : '#fff3cb'
        const point = (k: number, u: number): V => [x + .08 * u + .081 * Math.sin(k * 1.2 + i), -l * k / 5, .076 * Math.cos(k * 2 + i)]
        m.box(col, x, 0, 0, .178, .125, .125)
        for (let k = 0; k < 4; k++) m.quad(col, point(k, -1), point(k, 1), point(k + 1, 1), point(k + 1, -1))
        for (const t of sides) m.tri(col, point(4, t), point(4, 0), point(5 + t * s * .42, t))
      }
    })
    return { root, pose(share, since) {
      const shut = since === null ? .42 * share : .42 + .58 * clamp(since / HALL_WORK.runs.damper)
      for (const b of blades) b.rotation.x = -.085 - 1.46 * shut
      slider.position.y = 1.4 - .345 * share
      stream.scale.z = 1 - .986 * clamp(shut * 4)
      flags.rotation.x = -1.39 * (1 - clamp((shut - .25) / .75))
      flags.rotation.z = .094 * (1 - shut)
    } }
  },
  light: (_, since) => [lamp(-2.54, 2.51, 6.18, since === null ? 'sky' : 'tube', 2)],
}

// Seen from directly underneath. The thick neck enters from the rock,
// the lower jaw tapers away. One narrow strip of reflected sky in the eye.
export function looks(m: Cut) {
  const rows = [[-2.13, .58, .09], [-1.28, .49, .04], [-.8, .74, -.04], [-.45, .81, -.04], [-.19, .66, .043], [.4, .458, .129], [.76, .399, .127], [.97, .21, .136], [1, .06, .119]] as const
  for (let i = 1; i < rows.length; i++) {
    const [a, r, z] = rows[i - 1]!, [b, w, h] = rows[i]!
    m.quad('#05090e', [a, 0, z - r], [b, 0, h - w], [b, 0, h + w], [a, 0, z + r])
  }
  for (const s of sides) {
    m.tri('#05090e', [-.8, 0, s * .43], [-1.18, 0, s * (s > 0 ? 1.33 : 1.09)], [-.34, 0, s * .68])
    for (let i = 0; i < 4; i++) {
      const x = .02 + i * .164, z = s * (.572 - i * .041) + .118
      m.tri('#05090e', [x - .06, 0, z - s * .126], [x + .061, 0, z - s * .11], [x + .01, 0, z + s * .062])
    }
    lit(m, () => {
      m.tri('#ffca73', [-.296, 0, s * .691], [-.068, 0, s * .475], [-.281, 0, s * .541])
      m.tri('#293c47', [.673, 0, .128 + s * .318], [.91, 0, .137 + s * .12], [.74, 0, .134 + s * .138])
      m.tri('#182027', [-.974, 0, s * .32], [-.435, 0, s * .494], [.681, 0, .13 + s * .201])
    })
  }
}
