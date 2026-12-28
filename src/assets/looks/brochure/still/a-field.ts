import { arc, type Cut, loft, PI } from '../ink.ts'
import { black, bone, brass, end, iron, oak, oval, petrol, rail, scarlet, sides, tape, tar, tin } from './a-common.ts'

export function telephone(m: Cut, over = false) {
  const olive = '#687654'
  m.box(oak, -.194, .587, -.107, .148, 1.174, .164)
  m.box(end, -.194, .162, -.107, .184, .324, .2)
  m.box(olive, -.054, .947, .034, .592, .431, .261)
  m.box(tar, -.054, 1.178, .057, .666, .063, .355)
  m.box(olive, -.054, 1.227, -.06, .646, .082, .164)
  for (const s of sides) {
    m.box(black, -.054 + s * .194, 1.152, .218, .057, .083, .124)
    m.box(tin, -.054 + s * .194, 1.198, .264, .055, .122, .046)
  }

  // Finger wheel and the stop.
  oval(m, tar, .049, .942, .17, .168, .168, 12)
  oval(m, bone, .049, .942, .176, .142, .142, 12)
  oval(m, iron, .049, .942, .187, .061, .061)
  for (let i = 0; i < 10; i++) {
    const [x, y] = arc(i - 4, 11)
    oval(m, black, .049 + x * .104, .942 + y * .104, .181, .027, .027, 5)
  }
  tape(m, brass, [.175, .853, .195], [.204, .839, .195], .047)

  // A white-bordered snapshot slipped behind the webbing.
  m.at([-.225, .991, .176], 0, () => {
    m.panel(bone, 0, 0, 0, .179, .215)
    m.panel('#f8a561', 0, .011, .003, .144, .162)
    for (const s of sides) {
      oval(m, tar, s * .031, .024 + .016 * s, .007, .033, .043, 7)
      m.tri(tar, [s * .031, .016, .007], [s * .074, -.082, .007], [s * -.021, -.085, .007])
    }
  }, 1.154, -.121)
  m.panel('#44452e', -.232, .844, .194, .225, .126)
  m.panel(end, -.232, .906, .201, .225, .043)
  m.box(iron, .239, .774, .105, .101, .094, .124)
  if (over) hungUp(m)
}
/** 570: hung up, the piece lies across its two hooks, its cord in a bight under it. */
export function hungUp(m: Cut) {
  m.beam(tar, [.239, .774, .13], [.3, .62, .19], .034)
  m.beam(tar, [.3, .62, .19], [.33, .9, .23], .034)
  m.beam(tar, [.33, .9, .23], [.2, 1.215, .27], .034)
  m.at([-.054 + .211, 1.262, .264], 0, () => handset(m), 1, -PI / 2)
}

function handset(m: Cut) {
  m.lathe('#526267', [[-.422, .073, .069], [-.319, .05, .053, .046], [-.117, .048, .053, .046], [0, .073, .067]].map(([y, x, z]) => [y!, x!, z!]), 6)
  for (const y of [-.388, -.04]) m.at([0, y, 0], PI / 2, () => {
    loft(m, [[-.047, 0, .073, .071], [.054, 0, .074, .074], [.148, 0, .101, .098]], j => j ? black : '#c3b68d', 5)
  })
}

export function receiver(m: Cut) {
  // The two bells of the Bakelite handset face inwards.
  m.beam(tar, [0, 0, 0], [.111, -.219, .057], .038)
  m.at([.134, -.208, .057], 0, () => {
    m.lathe('#526267', [[-.422, .073, .069], [-.319, .05, .053, .046],
      [-.117, .048, .053, .046], [0, .073, .067]], 6)
    for (const y of [-.388, -.04]) {
      m.at([0, y, 0], -PI / 2, () => {
        loft(m, [[-.047, 0, .073, .071], [.054, 0, .074, .074], [.148, 0, .101, .098]], j => j ? black : '#c3b68d', 5)
        oval(m, tin, 0, 0, .15, .084, .084, 5)
      })
    }
  }, 1, -.097)
}

function folding(m: Cut, y: number, w: number, d: number) {
  for (const s of sides) for (const t of sides)
    m.beam(end, [s * w, .021, t * d], [-s * w, y, t * (d - s * .028)], .051)
}

export function tripod(m: Cut) {
  // Two splayed legs toward us, one going back.
  for (const a of [-1.069, 1.069, PI]) {
    m.at([0, 0, 0], a + .361, () => {
      m.beam(oak, [0, .021, .598], [0, 1.203, .066], .087, .079)
      m.beam(brass, [0, .286, .479], [0, .375, .438], .105, .102)
      m.beam(tar, [0, .018, .599], [0, .132, .55], .091)
    })
  }
  m.post(tar, 0, 1.176, 0, .157, .101, .149, 6)
  m.post(brass, 0, 1.239, 0, .078, .097, .072, 6)

  m.at([-.892, 0, -.243], .162, () => {
    folding(m, .424, .197, .156)
    m.box(petrol, 0, .432, 0, .486, .063, .381)
    // A sky atlas, open at a gold moon.
    m.box('#143441', .02, .51, -.091, .353, .093, .115)
    m.at([.018, .535, .004], .053, () => {
      m.box(bone, 0, 0, 0, .408, .038, .316)
      m.quad('#192741', [0, .023, .165], [.21, .023, .165], [.21, .023, -.166], [0, .023, -.166])
      m.quad('#345071', [-.218, .044, .165], [0, .023, .165], [0, .023, -.166], [-.218, .044, -.166])
      m.quad(scarlet, [-.054, .034, .104], [-.009, .034, .104], [-.02, .016, .234], [-.06, .016, .234])
      m.disc('#ffdc76', .099, .038, 0, .106, .106, 10)
      m.disc('#192741', .053, .041, -.04, .088, .088, 9)
      m.tri(bone, [-.159, .054, -.073], [-.071, .054, -.109], [-.107, .054, -.028])
      m.tri(bone, [-.144, .054, -.117], [-.061, .054, -.066], [-.158, .054, -.027])
    }, 1, 0, .36)
  })
}

export function telescope(m: Cut) {
  const gold = '#db9533'
  m.at([0, 0, 0], 1.34, () => {
    // Drawtube and objective, a single stepped turning.
    const colors = [tar, '#ffce67', tar, gold, tar, gold, brass, tar, '#278594']
    loft(m, [
      [-.695, 0, .066, .066], [-.603, 0, .061, .061], [-.377, 0, .062, .062],
      [-.345, 0, .117, .117], [-.074, 0, .12, .12], [.074, 0, .122, .122],
      [.503, 0, .137, .137], [.566, 0, .178, .178], [.741, 0, .178, .178], [.75, 0, .144, .144],
    ], j => colors[j]!, 6)
    m.tri('#3a6268', [0, -.135, .755], [.119, -.069, .755], [.105, .068, .755])
    m.tri('#d0f7f0', [-.119, .069, .755], [.077, .095, .755], [-.087, -.061, .755])
  }, 1, 0, -.36)
}

export function gramophone(m: Cut) {
  const caseRed = '#853429', felt = '#382326'
  folding(m, .373, .327, .221)
  m.box(oak, 0, .376, 0, .883, .069, .665)
  m.box(caseRed, 0, .463, 0, .758, .174, .584)
  m.quad('#ae8861', [-.351, .558, .269], [.351, .558, .269], [.351, .558, -.269], [-.351, .558, -.269])
  m.at([0, .529, -.307], 0, () => {
    m.box(caseRed, 0, .306, 0, .764, .616, .094)
    m.panel('#dfaf73', 0, .312, .051, .685, .523)
    // A picture sleeve slipped into the lid. Two dancing silhouettes.
    m.at([-.055, .313, .059], 0, () => {
      m.panel(bone, 0, 0, 0, .481, .481)
      oval(m, '#ec5c33', 0, 0, .004, .211, .211, 12)
      for (const s of sides) {
        oval(m, tar, .066 * s, .113 + .015 * s, .009, .049, .047, 6)
        tape(m, tar, [.075 * s, .087, .009], [.115 * s, -.216, .009], .069)
        tape(m, tar, [.074 * s, .049, .009], [-.018 * s, -.013, .009], .046)
      }
      m.tri(tar, [-.086, .021, .01], [-.214, -.137, .01], [.031, -.146, .01])
    }, 1, -.092)
    m.panel(felt, 0, .119, .078, .686, .102)
  }, 1, 0, -.271)
  for (const s of sides) m.box(brass, .233 * s, .497, .297, .083, .085, .031)
  m.box(end, 0, .461, .334, .264, .047, .063)
  for (const s of sides) m.box(tar, .115 * s, .485, .319, .049, .066, .084)
  // The bent tone arm stays down on the record.
  m.post(brass, .28, .603, -.17, .047, .12, .047, 5)
  m.beam(tin, [.28, .663, -.17], [.264, .642, .067], .043)
  m.beam(tin, [.264, .642, .067], [.152, .615, .093], .049)
  m.post(brass, .148, .601, .094, .058, .065, .048, 5)
  tape(m, tin, [.371, .471, .065], [.475, .471, .065], .037)
  rail(m, tin, [.47, .47, .065], [.487, .337, .065], .039)
  rail(m, end, [.474, .337, .065], [.589, .337, .065], .058)
}

export function record(m: Cut, label = scarlet) {
  m.lathe((i, j) => !j || (i + 2) % 9 > 1 ? '#0c1520' : '#4a6976',
    [[-.004, .252, .252], [.019, .254, .254], [.022, .063, .063]], 18, false)
  m.disc(label,0, .024, 0, .095, .095, 12)
  m.tri(bone, [-.081, .027, 0], [-.032, .027, .069], [.011, .027, 0])
  m.post(tin, 0, .041, 0, .021, .044, .021, 6)
}
