import { type Cut, PI, tile, type V } from '../ink.ts'
import { ash, brass, chalk, dark, held, iron, join, oak, oval, salt, sides, tape, tar, zinc } from './a-common.ts'

export function scarecrow(m: Cut) {
  m.beam(oak, [0, -.22, 0], [0, 2, 0], .15)
  m.beam(ash, [-1.04, 1.504, 0], [1.02, 1.69, 0], .092)
  for (const s of sides) {
    const x = s * .938, y = 1.59 + s * .089
    for (let j = 0; j < 5; j++) {
      const z = .056 * Math.sin(j * 2)
      m.tri(j % 2 ? ash : '#eac374', [x, y + .067, z], [x, y - .064, -z], [s * (1.014 + .021 * (j % 3)), y + (j - 2.7) * .069, z])
    }
    m.box(tar, x, y, 0, .046, .144, .144)
  }
  // The pail is upside down. Its bail has slipped under the rim.
  m.at([0, 1.815, .024], -.14, () => {
    m.lathe((i, j) => j === 0 ? iron : j === 2 ? salt : i === 1 ? '#84948f' : zinc,
      [[0, .232, .229], [.042, .23, .226], [.363, .176, .185, -.016], [.39, .18, .181, -.016]], 8)
    m.disc(iron, -.016, .392, 0, .143, .147, 8)
    for (const s of sides) {
      m.beam(iron, [.205 * s, .137, 0], [.167 * s, -.054, .207], .027)
      m.beam(iron, [.167 * s, -.054, .207], [.07 * s, -.109, .239], .026)
      m.at([s * .219, .137, 0], s * PI / 2, () => oval(m, tar, 0, 0, 0, .044))
    }
    m.box(tar, 0, -.105, .241, .164, .054, .052)
    m.tri('#657978', [-.113, .042, .177], [-.04, .246, .199], [-.017, .042, .23])
  }, 1, -.248, .139)
}

export function coat(m: Cut) {
  const sun = '#ffcf32', honey = '#d68b0d', fold = '#a26615', seam = '#ffe58a'
  const skirt: V[] = [[-.366, -1.029, -.114], [-.375, -.969, .186], [-.189, -.985, .175], [.043, -1.028, .252],
    [.333, -.942, .227], [.421, -.91, -.026], [.27, -.879, -.205], [-.151, -.878, -.253]]
  const waist: V[] = [[-.248, -.356, -.052], [-.227, -.36, .141], [-.111, -.375, .156], [0, -.37, .175],
    [.186, -.383, .151], [.24, -.374, -.015], [.176, -.357, -.158], [-.114, -.384, -.134]]
  const yoke: V[] = [[-.334, .058, -.091], [-.287, .081, .105], [-.112, .121, .155], [0, .102, .168],
    [.245, .117, .118], [.336, .131, 0], [.219, .136, -.144], [-.165, .118, -.153]]
  join(m, i => [honey, sun, honey, sun, '#edac1b', honey, sun, fold][i]!, skirt, waist, true)
  join(m, i => i === 0 || i === 5 ? honey : sun, waist, yoke, true)
  for (let i = 0; i < 8; i++) m.tri(honey, yoke[i]!, yoke[(i + 1) % 8]!, [0, .189, 0])
  for (const s of sides) {
    const arm = (x: number, w: number, drop: number): V[] => {
      const y = .089 * s * x - .02 * x
      return [[s * x, y + .079, .09], [s * x, y + .008, w], [s * x, y - drop - (s < 0 && x > .9 ? .152 : 0), .052],
        [s * x, y - drop + .044, -.116], [s * x, y + .073, -w]]
    }
    const a = arm(.204, .149, .264), b = arm(.596, .151, .191), c = arm(.906, .155, .159)
    join(m, i => i === 2 ? fold : sun, a, b, true)
    const band = arm(.731, .165, .18)
    join(m, seam, b, band, true)
    join(m, i => i === 2 ? fold : sun, band, c, true)
    for (let i = 0; i < 5; i++) m.tri(tar, c[i]!, c[(i + 1) % 5]!, [s * .881, -.045 + .067 * s, 0])
    m.quad(honey, [0, -.109, .214], [.159 * s, .172, .155], [.297 * s, .046, .128], [.183 * s, -.146, .184])
    tape(m, seam, [s * .292, .044, .132], [s * .18, -.148, .189], .032)
    m.quad(honey, [.079 * s, -.563, .213], [.246 * s, -.507, .197], [.28 * s, -.591, .205], [.102 * s, -.647, .234])
  }
  // Collapsed hood down the back, with the dark inside turned out.
  m.quad(sun, [-.205, .132, -.132], [.187, .144, -.143], [.179, -.106, -.274], [-.226, -.128, -.276])
  m.tri(honey, [-.226, -.128, -.276], [.179, -.106, -.274], [-.053, -.401, -.169])
  m.tri(fold, [-.184, -.105, -.269], [.161, -.089, -.272], [-.062, .07, -.194])
  for (const s of sides) m.tri(honey, [.166 * s, .134, -.128], [.196 * s, -.122, -.273], [.21 * s, -.223, -.112])
  // Oilskin has opened at the left cuff. A patch on the other elbow.
  m.tri(fold, [-.907, -.403, .053], [-.907, -.19, -.114], [-.907, -.121, .153])
  m.quad('#91712c', [.392, .063, .147], [.541, .054, .159], [.583, -.057, .137], [.414, -.108, .118])
  for (let i = 0; i < 3; i++) m.panel(chalk, .424 + i * .047, .056, .165, .019, .047)
  m.tri(tar, [-.145, .154, .17], [.145, .154, .17], [0, -.122, .223])
  tape(m, fold, [0, -.117, .19], [.042, -1.017, .264], .051)
  for (let i = 0; i < 4; i++) m.panel(seam, i * .009 + .007, -.224 - .19 * i, .209 + i * .016, .058, .059)
}

export function vane(m: Cut) {
  m.surface = held
  m.lathe((i, j) => j === 0 ? tar : i % 3 ? '#704e32' : ash, [[-.2, .128, .128], [.54, .124, .124], [3.98, .095, .095]], 7)
  for (const y of [.56, 3.85]) m.lathe(iron, [[y - .083, .131, .131], [y + .083, .131, .131]], 7, false)
  m.post(zinc, 0, 3.973, 0, .165, .1, .071, 7)
  // Old repair at eye level. A short length of iron round a split.
  m.tri(tar, [-.04, 1.04, .119], [.021, 1.481, .121], [-.017, 1.936, .115])
  for (const y of [1.287, 1.59]) {
    m.lathe(iron, [[y - .052, .135, .135], [y + .052, .135, .135]], 7, false)
    oval(m, brass, 0, y, .138, .034)
  }
  m.surface = tile.wicket
  m.post(dark, 0, 4.048, 0, .063, .236, .063, 6)
  for (const a of [.35, .35 + PI / 2]) m.at([0, 3.72, 0], a, () => {
    m.box(iron, 0, 0, 0, 1.33, .075, .065)
    for (const s of sides) m.lathe(dark, [[-.083, .045, .045, s * .624], [.073, .127, .127, s * .624], [.173, .019, .019, s * .624]], 4, false)
  })
}

// A sheet-iron tyrant above the pointer.
export function cock(m: Cut) {
  m.surface = tile.wicket
  m.box(dark, -.036, .039, 0, 1.301, .087, .065)
  for (const z of sides) {
    m.tri(dark, [.487, -.141, .032 * z], [.795, .04, .032 * z], [.487, .219, .032 * z])
    m.quad(dark, [-.388, .04, .036 * z], [-.558, .19, .036 * z], [-.772, .19, .036 * z], [-.655, .04, .036 * z])
  }
  const cut = (p: [number, number][]) => {
    const pt = (i: number, s: number): V => [...p[i]!, s * .031]
    for (const s of sides) for (let i = 2; i < p.length; i++) m.tri(dark, pt(0, s), pt(i - 1, s), pt(i, s))
    for (let i = 0; i < p.length; i++) {
      const j = (i + 1) % p.length
      m.quad(iron, pt(i, -1), pt(j, -1), pt(j, 1), pt(i, 1))
    }
  }
  cut([[-.155, .523], [-.535, .43], [-.792, .704], [-.556, .584], [-.219, .712],
    [.077, .693], [.256, .862], [.424, .736], [.284, .521], [.061, .349], [-.157, .369]])
  cut([[.349, .825], [.195, .977], [.338, 1.067], [.711, 1.044], [.762, .87], [.416, .886], [.69, .642], [.426, .686]])
  for (const s of sides) {
    const x = -.059 + s * .178
    m.beam(dark, [x, .473, 0], [x + .098, .292, 0], .141, .075)
    m.beam(dark, [x + .115, .349, 0], [x - .029, .092, 0], .107, .073)
    m.panel(dark, x + .031, .113, 0, .202, .102)
    for (const x of [.506, .629]) m.tri(dark, [x, .895, .026 * s], [x + .037, .798, .026 * s], [x + .073, .893, .026 * s])
    oval(m, brass, .414, .945, s * .035, .045)
  }
  tape(m, dark, [.137, .57, 0], [.394, .426, 0], .096)
  m.tri(dark, [.343, .432, 0], [.483, .516, 0], [.41, .353, 0])
}
