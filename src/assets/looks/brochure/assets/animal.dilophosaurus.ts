import { define, brick, cream, gold, lemon, paper, red, dark, loft, plain, allOver, runner, sides, taller, tile, type V } from '../kit.ts'

// Two separate scalloped sails, like the parasols over the ticket windows.
// A third colour between them keeps the trough visible from the map camera.
export default define('animal.dilophosaurus', (press) => {
  const azure = '#14bdc4',
    flank = press.night ? '#f7811c' : '#ff9115'
  const ember = press.night ? '#ea4735' : red
  return runner(press, {
    kind: 'dilophosaurus',
    hip: 0.825,
    scale: [1.615, 1.735, 2.017],
    neck: [0.337, 0.905],
    periods: [0.855, 0.55],
    flank,
    back: dark,
    streak: gold,
    bib: cream,
    body(m) {
      loft(
        m,
        [
          [-0.48, 0.011, 0.139, 0.16],
          [-0.26, 0.02, 0.207, 0.247],
          [-0.127, 0.01, 0.226, 0.283],
          [0.041, 0.006, 0.238, 0.292],
          [0.188, 0.019, 0.241, 0.289],
          [0.345, 0.036, 0.249, 0.286],
          [0.482, 0.053, 0.237, 0.267],
          [0.604, 0.091, 0.21, 0.248],
          [0.716, 0.191, 0.18, 0.23],
          [0.786, 0.267, 0.16, 0.207],
          [0.893, 0.327, 0.154, 0.174],
          [1.016, 0.337, 0.139, 0.148],
        ],
        (j, i) =>
          i === 4 || i === 5
            ? cream
            : j > 6
              ? i === 3 || i === 6
                ? azure
                : plain(press, 'all', dark, flank)
              : j % 2 === 0 && (press.night ? i < 3 || i > 6 : i < 2 || i > 7)
                ? plain(press, 'tail', dark, allOver(press.traits) ? flank : '#d8640f')
                : i === 0 || i === 9
                  ? gold
                  : flank,
        10,
      )
      for (const s of sides)
        for (let i = 0; i < 4; i++) {
          const z = 0.808 - i * 0.097,
            y = 0.37 - i * 0.054,
            x = s * (0.21 - i * 0.019)
          loft(
            m,
            [
              [z - 0.224, y + 0.089, 0.009, 0.017, x * 1.25],
              [z - 0.102, y + 0.018, 0.051, 0.094, x],
              [z + 0.055, y - 0.095, 0.062, 0.077, x * 0.61],
            ],
            (j) => (j ? azure : i % 2 ? lemon : azure),
            5,
          )
        }
    },
    tail(m) {
      loft(
        m,
        [
          [-1.106, 0.178, 0.018, 0.026, -0.161],
          [-0.945, 0.152, 0.065, 0.074, -0.157],
          [-0.802, 0.111, 0.078, 0.096, -0.128],
          [-0.707, 0.076, 0.087, 0.115, -0.084],
          [-0.538, 0.039, 0.109, 0.126, -0.042],
          [-0.419, 0.028, 0.12, 0.137, -0.017],
          [-0.212, 0.003, 0.162, 0.176],
          [0.17, 0.004, 0.186, 0.221],
        ],
        (j, i) => (j === 0 ? azure : j % 2 ? plain(press, 'tail', dark, i === 3 || i === 4 ? cream : flank) : i === 3 || i === 4 ? cream : flank),
      )
    },
    crown(m) {
      const crest = 1 + .3 * taller(press.traits, 'crest'), collar = 1 + .2 * taller(press.traits, 'frill')
      const up = (y: number) => .107 + (y - .107) * crest
      for (const s of sides) {
        // A pleated edge swept back from the jaw, with a long lower lobe.
        // The far material culls back faces, so close the rear of each rib.
        m.surface = tile.display
        const rim: V[] = [
          [.08, .13, -.13], [.32, .245, -.19], [.43, .212, -.25], [.59, .281, -.26],
          [.72, .19, -.38], [.89, .156, -.34], [.91, .04, -.46], [.998, -.051, -.38],
          [.881, -.185, -.412], [.86, -.35, -.29], [.68, -.39, -.34], [.57, -.55, -.25],
          [.39, -.535, -.195], [.254, -.663, -.094], [.095, -.355, -.18],
        ]
        const edge = rim.map(([x, y, z]): V => [s * x * collar, y * collar, z])
        const ribs = edge.map(([x, y, z], i): V => [
          x * .72, y * .72, z * .56 - (i % 2 ? 0 : .09),
        ])
        for (let i = 0; i < edge.length; i++) {
          const n = (i + 1) % edge.length
          const a = s > 0 ? n : i, b = s > 0 ? i : n
          m.tri(i % 2 ? gold : brick, [s * .084, -.04, -.062], ribs[a]!, ribs[b]!)
          m.quad(i % 2 ? ember : dark, ribs[a]!, edge[a]!, edge[b]!, ribs[b]!)
          m.tri(brick, [s * .084, -.04, -.291], edge[b]!, edge[a]!)
        }
        // Stagger the tops fore and aft so that the two low sails can
        // be seen separately even in profile. Only the upper rim lifts.
        m.lathe(
          (i, j) => {
            m.surface = j >= 2 ? tile.display : tile.hide
            return j === 0 ? brick : j === 1 ? ember : j === 2 ? (i % 3 ? ember : gold) : lemon
          },
          [
            [0.107, 0.066, 0.248, s * 0.095, 0.123],
            [0.176, 0.081, 0.318, s * 0.113, 0.087],
            [up(0.311), 0.072, 0.24, s * 0.163, 0.079],
            [up(0.441), 0.061, 0.128 * crest, s * 0.206, 0.052 + s * .13],
            [up(0.576), 0.044, 0.081 * crest, s * 0.224, 0.052 + s * .18],
          ],
          8,
        )
        // Sunspot and concentric dark rim on the blade.
        m.surface = tile.hide
        m.at([s * 0.239, 0.301, 0.023], (s * Math.PI) / 2, () => {
          m.at(
            [0, 0, 0],
            0,
            () => {
              m.disc(dark, 0, .011, 0, .085, .085, 8)
              m.disc(gold, 0, .015, 0, .055, .055, 7)
            },
            [1.31, 1, 1],
            0,
            Math.PI / 2,
          )
        })
        m.beam(paper, [s * 0.152, 0.09, 0.21], [s * 0.127, 0.11, 0.368], 0.041)
      }
    },
    fold(x, y, z) {
      // The collar ends below the hinge of the two sails.
      if (y > .3) return [x, .311 + .38 * (y - .311), z]
      return [.23 * x, .34 * y, z - .07]
    },
  })
})
