import { define, brick, cream, gold, lemon, paper, red, dark, loft, runner, sides, tile } from '../kit.ts'

// Two separate scalloped sails, like the parasols over the ticket windows.
// A third colour between them keeps the trough visible from the map camera.
export default define('animal.dilophosaurus', (press) => {
  const azure = '#14bdc4',
    flank = press.night ? '#f7811c' : '#ff9115'
  const ember = press.night ? '#ea4735' : red
  return runner(press, {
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
                : dark
              : j % 2 === 0 && (press.night ? i < 3 || i > 6 : i < 2 || i > 7)
                ? dark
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
        (j, i) => (j === 0 ? azure : j % 2 ? dark : i === 3 || i === 4 ? cream : flank),
      )
    },
    crown(m) {
      for (const s of sides) {
        // The collar opens behind the hinge of the jaw. Curve the outside
        // edge back so there is still a rim when seen along the membrane.
        m.surface = tile.display
        m.at([s * .085, -.068, -.084], s * .46, () => {
          m.lathe(
            (i, j) => j === 0 || j === 3 ? brick : i % 2 ? gold : ember,
            [
              [-.436, .102, .038, s * .326],
              [-.325, .374, .067, s * .436],
              [-.054, .486, .107, s * .465],
              [ .241, .386, .08, s * .436],
              [ .341, .124, .04, s * .368],
            ],
            6,
          )
        })
        // Both short skull sails stay up when the collar folds away.
        m.surface = tile.hide
        m.lathe(
          (i, j) => (j === 0 ? brick : j === 1 ? ember : j === 2 ? (i % 3 ? ember : gold) : lemon),
          [
            [0.107, 0.066, 0.248, s * 0.095, 0.123],
            [0.176, 0.081, 0.318, s * 0.113, 0.087],
            [0.311, 0.072, 0.309, s * 0.163, 0.032],
            [0.409, 0.061, 0.232, s * 0.206, -0.027],
            [m.night && s < 0 ? 0.402 : 0.447, 0.032, 0.141, s * 0.224, -0.081],
          ],
          8,
        )
        // Sunspot and concentric dark rim on the blade.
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
      return [.23 * x, .34 * y, z - .07]
    },
  })
})
