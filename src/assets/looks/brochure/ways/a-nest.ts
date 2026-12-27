import { Group } from 'three'
import { Cut, PI, arc, random, type V } from '../ink.ts'
import { K } from '../keeper.ts'
import { ceiling, flat, lamp, landing, part, shine, sides, strand, type Passage } from './a-common.ts'

const duck = '#477d77', straw = '#cb913e', cotton = '#fee3b3', rust = '#a84928'
const clay = '#672921', twill = '#d28b56', wheat = '#ffcb69', vine = '#54251b'
const patches = [['#c76436', '#9d4328', '#7d3721', '#b14b26'], ['#b7472b', '#a43921', '#723227', '#8b3326'],
  ['#cb8954', '#9c532e', '#9b4327', '#b96036'], ['#638272', '#39574d', '#354e48', '#527064']]

function pad(m: Cut, a: V, b: V, c: V, d: V, p: V, tint: number) {
  const f = patches[tint]!
  m.tri(f[0]!, a, b, p)
  m.tri(f[1]!, b, c, p)
  m.tri(f[2]!, c, d, p)
  m.tri(f[3]!, d, a, p)
}

// An uneven coil with a crushed centre. The straw follows the lay of the rim.
function hollow(m: Cut, x: number, z: number, scale: number, seed: number) {
  m.at([x, 0, z], 0, () => {
    const rand = random(17 + seed)
    const p = (i: number, r: number, y: number): V => {
      const [s, c] = arc(i, 14), f = (1 + .073 * Math.sin(i * PI * 3 / 7)) * r
      return [.828 * s * f, y, Math.max(-.398, Math.min(.462, .431 * c * f))]
    }
    for (let i = 0; i < 14; i++) {
      const a = p(i, .84, .16 - .044 * Math.cos(i * PI / 7)), b = p(i + 1, .84, .16 - .044 * Math.cos((i + 1) * PI / 7))
      m.quad(i % 3 ? '#a45a2b' : straw, p(i, 1.147, .004), a, b, p(i + 1, 1.147, .004))
      m.quad(i % 2 ? straw : '#d9983d', a, p(i, .64, .058), p(i + 1, .64, .058), b)
      m.tri('#773c1e', [0, .068, 0], p(i, .64, .058), p(i + 1, .64, .058))
      for (let j = 0; j < 6; j++) {
        const k = rand() + i
        m.tri(j % 3 ? '#e5a349' : wheat, p(k, .85, .112), p(k + .36, .769, .176), p(k + rand() * 1.19, .99, .141 + rand() * .098 - .064 * Math.cos(i * PI / 7)))
      }
    }
  }, scale)
}

function shell(m: Cut, x: number, z: number) {
  m.at([x, .009, z], .63, () => {
    for (let i = 0; i < 12; i++) {
      const edge = (j: number, rim: boolean): V => {
        const [s, c] = arc(j, 12), r = rim ? .176 : .11
        return [s * r, rim ? .115 + j % 2 * (.074 + .036 * s) : 0, c * r]
      }
      m.quad(i % 2 ? cotton : '#ffd391', edge(i, false), edge(i, true), edge(i + 1, true), edge(i + 1, false))
      if (i % 2) m.tri(cotton, edge(i, false), [.24 * Math.sin(i), .008, .26], [.36 * Math.sin(i + .25), .031, .163 + i * .022])
    }
  })
}

function litter(m: Cut, w: number, d: number, kind: number, n: number) {
  flat(m, '#964d2b', 0, 0, 0, w, d)
  const rand = random(49 + kind)
  for (let i = 0; i < n; i++) {
    const x = (w - .44) * (rand() - .5), z = (d - .42) * (rand() - .5)
    const y = .002 + .01 * rand()
    m.tri(i % 7 === 0 ? cotton : i % 3 ? '#c17b35' : '#683321', [x - .125, y, z], [x + .128, y, z + .029], [x + .165, y + .008, z + .159 * rand() - .065])
  }
}

function heat(m: Cut, x: number, z: number) {
  m.at([x, 1.138, z], 0, () => {
    m.lathe((_, j) => [vine, rust, K.iron][j]!, [[0, .207, .207], [.047, .205, .205], [.162, .083, .083], [.31, .048, .048]], 7, false)
    shine(m, () => m.lathe((_, j) => j ? '#ff3715' : '#ff7526', [[-.086, .058, .058], [-.058, .118, .118], [.019, .158, .158]], 7))
  })
}

// A hot line tucked into one bank, lagged in overlapping turns of linen.
function pipe(m: Cut, w: number) {
  const n = Math.ceil(w / .24)
  const p = (i: number, j: number): V => {
    const [s, c] = arc(j, 6)
    return [i * w / n - w / 2 + (i === 0 || i === n ? 0 : s * .067), .475 + .064 * Math.sin(PI * i * 2 / n) + .105 * s, 1.417 + .103 * c]
  }
  for (let i = 0; i < n; i++) for (let j = 1; j < 5; j++)
    m.quad(i % 6 === 0 ? duck : i % 2 ? '#bf8758' : '#ebbe81', p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1))
}

function roots(m: Cut, kind: number) {
  for (const s of sides) {
    const x = s * (kind === 3 ? 1.31 : .72) - .115 * (kind % 3)
    const a: V = [x, 1.434, 1.338 * s], b: V = [x - .18, .827, 1.328 * s], c: V = [x + .128, .57, 1.351 * s]
    m.beam('#723719', a, b, .064)
    strand(m, vine, b, c, .039)
    strand(m, vine, c, [x, .02, 1.336 * s], .038, .004)
    strand(m, vine, b, [x - .531, .224, 1.335 * s], .03, .006)
    strand(m, vine, a, [x + .309, .658, 1.33 * s], .044, .005)
  }
}

// Plaited rushes over the lower seams. Their edge wanders round each upright.
function wattle(m: Cut, kind: number) {
  const point = (i: number, k: number): V => {
    const f = i / 12, wave = Math.sin(f * 2 * PI + kind) + .41 * Math.sin(12 * f + k)
    return [-2 + f * 4, .14 + k * .082 + .047 * wave, -1.56 + (.153 + .028 * Math.cos(PI * (k + i))) * Math.sin(PI * f)]
  }
  for (let i = 0; i < 12; i++) {
    if (i % 2) strand(m, '#9f602e', point(i, -1), point(i, 3.76), .024, .019)
    for (let j = 0; j < 3; j++) strand(m, (i + j) % 2 ? '#c88642' : '#915026', point(i, j), point(i + 1, j), .028, .028, 2)
  }
}

function down(m: Cut, n: number, kind: number) {
  const rand = random(83 + kind)
  for (let i = 0; i < n; i++) m.at([rand() * 3.48 - 1.74, .016, rand() * 1.92 - 1], rand() * PI, () => {
    for (const s of sides) m.quad(s > 0 ? '#d8a879' : '#e9c693', [0, .018, .027], [0, 0, -.07], [s * .037, .014, -.012], [.011, .03, .119])
  })
}

function bay(m: Cut, kind: number) {
  const rand = random(kind * 44 + 706)
  // End sections are square. The sides swell between them, then roll over onto the crown.
  for (const s of sides) {
    const v = (i: number, j: number): V => {
      const f = Math.sin(i * PI / 6), x = (i - 3) * 2 / 3
      const y = [0, .404, .873, 1.45, 1.45, 1.45][j]!
      const z = [1.6, 1.6, 1.6, 1.6, .81, 0][j]!
      return [x + .106 * f * Math.sin(j * 4 + i + kind), y - f * (j === 3 ? .264 : j < 3 && j ? .106 * Math.cos(i * 4 + j) : 0),
        s * (z - f * (j === 3 ? .156 : j < 3 ? .085 : 0))]
    }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      const a = v(i, j), b = v(i + 1, j), c = v(i + 1, j + 1), d = v(i, j + 1)
      const x = (a[0] + b[0] + c[0] + d[0]) / 4, y = (a[1] + b[1] + c[1] + d[1]) / 4, z = (a[2] + b[2] + c[2] + d[2]) / 4
      const p: V = [x + rand() * .1, y + (j === 4 ? .046 : j === 3 ? -.024 : 0), z - s * (j <= 2 ? .086 + rand() * .043 : 0)]
      pad(m, a, b, c, d, p, j === 0 ? 1 : rand() < .68 ? 0 : 2)
      if (j === 2) {
        const hem = ([x, y, z]: V): V => [x, y, z - .012 * s]
        strand(m, twill, hem(d), hem(c), .023, .023, 2)
      }
    }
  }
  pipe(m, 4)
  roots(m, kind)
  wattle(m, kind)
  down(m, 4, kind)
  litter(m, 4, 3.2, kind, 82)
  hollow(m, kind === 3 ? 0 : Math.cos(kind * 2), kind === 2 ? 1.18 : -1.2, kind === 3 ? 1 : .767, kind)
  if (kind === 2 || kind === 3) heat(m, kind === 3 ? .27 : -.46, -1.07)
  if (kind < 2) m.at([0, 0, 0], PI, () => wattle(m, kind))
  if (kind !== 3) shell(m, kind === 2 ? .88 : -.43, -.67)
  else {
    // A few pieces of the shell kicked out over the lip of the bed.
    for (let i = 0; i < 7; i++) {
      const x = .52 + .55 * rand(), z = -.845 + .367 * rand()
      m.at([x, .006, z], rand() * PI, () => {
        m.tri(cotton, [-.054, .008, -.04], [.045, .001, 0], [-.028, .048, .055])
        m.tri('#edc599', [-.028, .048, .055], [.045, .001, 0], [.055, .034, .029])
      }, .6 + .49 * rand())
    }
    down(m, 6, 27)
  }
}

function lining(m: Cut, w: number) {
  const n = Math.ceil(w / .55)
  const v = (i: number, j: number): V => [w * (i / n - .5), .3625 * j + .091 * Math.sin(i * 4 + j) * Math.sin(j * PI / 4), 0]
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
    pad(m, v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1), [w * ((i + .5) / n - .5), (j + .5) * .3625, .154], (i * 3 + j * 5) % 9 === 2 ? 3 : j % 2)
    if (j === 1 || j === 3) {
      const a = v(i, j), b = v(i + 1, j)
      a[2] = b[2] = .012
      strand(m, straw, a, b, .025, .025, w / 2)
    }
  }
}

function roof(m: Cut, w: number, d: number) {
  const nx = Math.ceil(w / .66), nz = Math.ceil(d / .64)
  const v = (i: number, j: number, drop = 0): V => [w * (i / nx - .5), 1.45 - drop, d * (j / nz - .5)]
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++)
    pad(m, v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1), v(i + .5, j + .5, -.043), j % 2 ? 0 : 2)
}

function corner(m: Cut, plus: boolean) {
  litter(m, 3.2, 3.2, 4, 121)
  down(m, 8, 4)
  roof(m, 3.2, 3.2)
  m.at([0, 0, plus ? -1.6 : 1.6], plus ? 0 : PI, () => lining(m, 3.2))
  m.at([1.6, 0, 0], -PI / 2, () => lining(m, 3.2))
  hollow(m, .354, plus ? -1.207 : 1.207, .827, 6)
  shell(m, .27, plus ? -1.14 : .948)
  if (!plus) pipe(m, 3.2)
  else m.at([0, 0, 0], PI / 2, () => pipe(m, 3.2))
}

function foot(m: Cut) {
  m.at([0, 0, -.6], 0, () => litter(m, 4, 4.2, 6, 132))
  landing(m, w => lining(m, w))
  ceiling(m, (w, d) => roof(m, w, d))
  heat(m, -.86, .31)
  hollow(m, 1, -.993, .878, 22)
  // The lining continues up the throat. Hoops with herringbone lacing.
  for (let k = 0; k < 4; k++) m.at([0, 0, 0], PI * k / 2, () => {
    const row = (j: number) => 1.45 + (6 - 1.45) * j / 9
    const p = (i: number, j: number): V => [.65 * (i / 1.5 - 1), row(j), -.65]
    for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) {
      const a = p(i, j), b = p(i + 1, j)
      pad(m, a, b, p(i + 1, j + 1), p(i, j + 1), [a[0] + .21, a[1] + .226, -.683], (k + j + i) % 3)
      if (j % 2) {
        strand(m, straw, a, b, .052)
        for (const s of sides) strand(m, cotton, [a[0] + .21, a[1] + .076, -.63], [a[0] + .21 + s * .11, a[1] - .06, -.63], .019)
      }
    }
  })
  // Folded quilt on a straw bank worn down the middle.
  const v = (i: number, j: number): V => {
    const f = j / 6
    return [(i - 3) * (.373 - .166 * f), .014 + 1.47 * f + .026 * Math.abs(i - 3), -.477 - 1.02 * Math.sin(f * 2.89)]
  }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
    const p = v(i + .5, j + .5)
    p[2] += .059
    pad(m, v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1), p, j === 2 ? 3 : i % 3)
    if (i === 0 || i === 5) {
      const k = i > 0 ? 6 : 0, a = v(k, j), b = v(k, j + 1)
      m.quad(straw, a, b, [b[0] * 1.44, 0, b[2] - .85], [a[0] * 1.44, 0, a[2] - .85])
    }
  }
  shell(m, -1.27, -.87)
  down(m, 11, 6)
}

const mouth: Passage['mouth'] = press => {
  const root = new Group(), rand = random(423)
  part(root, press, [0, 0, 0], m => {
    // Wicker bow, straw piled against the house and two fat bolsters.
    flat(m, '#190a0b', 0, .014, 0, 1.2, 1.2)
    m.lathe((k, j) => j ? k % 3 ? '#b76228' : '#d2883d' : vine,
      [[.005, 1.96, .55, 0, -1.217], [.663, 1.736, .46, 0, -1.194], [1.265, .917, .323, 0, -1.159], [1.34, .489, .201, 0, -1.14]], 12)
    for (const s of sides) {
      m.lathe((k, j) => j % 2 ? '#ad5526' : k % 2 ? straw : '#bd7730', [[0, .634, 1, s * 1.246, -.112], [.19, .565, .959, s * 1.198, -.09],
        [.3, .578, .946, s * 1.196, -.107], [.587, .433, .836, s * 1.053, -.168], [.805, .243, .677, s * .931, -.24]], 11)
      for (let i = 0; i < 124; i++) {
        const x = .749 + .86 * rand(), z = rand() * 1.33 - .773, y = .735 - (x - 1) * .71 - .36 * (z + .29) ** 2
        m.tri(i % 4 ? straw : wheat, [s * x, Math.max(.012, y - .314), z], [s * (x - .086), Math.max(.01, y - .26), z + .156], [s * (x + .114), y + rand() * .162, z + .18 * rand()])
      }
    }
    for (let i = 0; i < 16; i++) {
      const p = (k: number): V => [.962 * Math.cos(k * PI / 16), .064 + .946 * Math.sin(k * PI / 16), -.786]
      m.beam(i % 3 ? twill : wheat, p(i), p(i + 1), .087, i % 3 ? .083 : .095)
    }
    for (let j = 0; j < 4; j++) {
      const p = (k: number): V => {
        const a = (k - 7) * .168
        return [.98 * Math.sin(a), .061 + j * .094, .647 + .207 * Math.cos(a) + .019 * Math.cos((k + j) * PI)]
      }
      for (let k = 0; k < 14; k++) {
        strand(m, (j + k) % 2 ? '#ba6832' : '#e4984c', p(k), p(k + 1), .032)
        if (j === 0) {
          const v = p(k)
          strand(m, '#9d5627', v, [v[0] + .035, .382, v[2]], .023)
        }
      }
    }
    m.lathe((_, j) => j === 1 ? wheat : '#8b4b25', [[0, .874, .112, 0, .742], [.271, .934, .1, 0, .737], [.368, .873, .109, 0, .725], [.42, .807, .11, 0, .724]], 12)
    for (const s of sides) m.wash('#1a090d', clay, [.6 * s, .01, -.61], [.6 * s, .01, .61], [.6 * s, .538, .61], [.6 * s, .79, -.61])
    m.wash('#1a090d', clay, [-.6, .01, -.6], [.6, .01, -.6], [.6, .807, -.6], [-.6, .807, -.6])
    shine(m, () => m.wash('#f44419', '#ba2614', [-.619, .417, .775], [.619, .417, .775], [.66, .478, .706], [-.66, .478, .706]))
  })
  const cloth = part(root, press, [0, .988, -.788], m => {
    const v = (i: number, j: number, puff = 0): V => {
      const x = (i - 4) / 4, f = j / 5
      return [x * (1.035 + .063 * f), .107 * Math.sin(f * PI) - .355 * f - .369 * x ** 2 + puff,
        1.622 * f + .048 * Math.cos(x * 8) * f - .237 * x ** 2]
    }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) {
      pad(m, v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1), v(i + .5, j + .5, .066), j === 4 ? 3 : (i + j) % 3)
      if (j === 4) {
        for (const t of [.25, .5, .75]) {
          const p = v(i + t, 4.87, .038)
          m.tri(cotton, [p[0] - .026, p[1], p[2]], [p[0] + .026, p[1], p[2]], [p[0], p[1] + .075, p[2] - .059])
        }
        m.beam(wheat, v(i, 5), v(i + 1, 5), .045)
        for (let k = 0; k < 4; k++) {
          const a = v(i + k / 4, 5)
          strand(m, cotton, a, [a[0] + .019, a[1] - .081, a[2] + .026], .014)
        }
      }
    }
  })
  const tab = part(cloth, press, [0, -.347, 1.595], m => {
    for (const s of sides) m.beam(cotton, [s * .11, 0, 0], [s * .137, -.041, .143], .049)
    m.beam('#ffe7ac', [-.15, -.041, .143], [.15, -.041, .143], .071)
    for (let k = -4; k <= 4; k++) {
      const x = k * .03
      strand(m, k % 2 ? cotton : '#a35020', [x - .022, -.075, .18], [x, -.007, .184], .008)
    }
  })
  return { root, pose(loose, open) {
    tab.rotation.x = -.46 * loose
    cloth.rotation.x = -.139 * loose - open * 1.153
    cloth.scale.z = 1 - open * .84
  } }
}

const curtain: Passage['curtain'] = press => {
  const root = new Group()
  const halves = sides.map(s => {
    const half = part(root, press, [s * 1.16, 0, -.167], m => {
      const p = (i: number, j: number, puff = 0): V => [-s * i * .29, 2.816 * j / 8 + (j === 0 ? .028 + .026 * Math.cos(i * 3) : .022 * Math.sin(i * 2)), .054 * Math.cos(i * 2) + puff]
      for (let i = 0; i < 4; i++) for (let j = 0; j < 8; j++) {
        pad(m, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), p(i + .5, j + .5, .081), j === 1 || j === 6 ? 3 : (i + j) % 3)
        if (i === 3) {
          const a = p(4, j), b = p(4, j + 1)
          strand(m, wheat, [a[0] + .025 * s, a[1], a[2] + .04], [b[0] + .025 * s, b[1], b[2] + .04], .022)
        }
        if (j === 1 || j === 6) strand(m, cotton, p(i, j), p(i + 1, j), .022)
      }
    })
    return half
  })
  return { root, pose(share) {
    halves.forEach((o, i) => {
      o.scale.x = 1 - .939 * share
      o.position.x = sides[i]! * (1.16 + .084 * share)
      o.scale.z = 1 + share * .38
    })
  } }
}

export const nest: Passage = {
  bay, foot, corner, mouth, curtain,
  mouthLamp: lamp(0, .57, .806, 'ember', 1.48),
  lamps: (at, kind) => at === 'foot' ? [lamp(-.86, .991, .31, 'ember', 1.52)]
    : at === 'bay' && (kind === 2 || kind === 3) ? [lamp(kind === 3 ? .27 : -.46, 1.016, -.943, kind === 3 ? 'brood' : 'ember', 1.28)] : [],
}
