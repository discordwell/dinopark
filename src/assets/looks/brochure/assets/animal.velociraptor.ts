import { define, cream, gold, ink, paper, dark, loft, runner, sides, tile } from '../kit.ts'

// Kingfisher blue, broken by a single long cream racing stripe. The swept
// quills at the ear repeat on the wrist and again at the end of the tail.
export default define('animal.velociraptor', (press) => {
  const flank = press.night ? '#1783ad' : '#0875ed',
    back = dark
  const flash = press.night ? '#42f4e0' : '#32ffef'
  return runner(press, {
    hip: 0.836,
    scale: [1, 1, 1],
    neck: [0.378, 0.934],
    periods: [0.68, 0.455],
    sickle: true,
    back,
    flank,
    streak: gold,
    bib: cream,
    body(m) {
      loft(
        m,
        [
          [-0.48, 0.038, 0.131, 0.142],
          [-0.25, 0.055, 0.191, 0.194],
          [0.012, 0.006, 0.238, 0.256],
          [0.225, -0.018, 0.243, 0.267],
          [0.392, 0.007, 0.222, 0.249],
          [0.576, 0.073, 0.189, 0.202],
          [0.701, 0.197, 0.152, 0.19],
          [0.799, 0.314, 0.127, 0.179],
          [0.923, 0.378, 0.126, 0.145],
          [1, 0.379, 0.129, 0.125],
        ],
        (j, i) => {
          // The jaw edge alone is subpixel at 18 m. Continue the
          // exposed colour down the throat between the pale stripes.
          const throat = i === 4 || i === 5
          if (m.night) m.surface = j >= 5 && throat ? tile.display : tile.hide
          return throat
            ? cream
            : i === 0 || i === 9
              ? flash
              : i === 1 || i === 8
                ? back
                : i === 2 || i === 7
                  ? paper
                  : j === 3
                    ? gold
                    : flank
        },
        10,
      )
      for (let i = 0; i < 4; i++) {
        const z = 0.765 - i * 0.095,
          y = 0.435 - i * 0.061
        loft(
          m,
          [
            [z - 0.251, y + 0.069, 0.012, 0.014],
            [z - 0.104, y + 0.013, 0.062, 0.036],
            [z + 0.034, y - 0.082, 0.05, 0.044],
          ],
          i === 1 ? flash : ink,
          4,
        )
      }
    },
    tail(m) {
      loft(
        m,
        [
          [-1.115, 0.206, 0.015, 0.027, 0.123],
          [-0.961, 0.151, 0.066, 0.058, 0.146],
          [-0.79, 0.099, 0.06, 0.062, 0.126],
          [-0.68, 0.059, 0.071, 0.074, 0.087],
          [-0.469, 0.013, 0.089, 0.097, 0.045],
          [-0.347, 0, 0.122, 0.118, 0.022],
          [-0.18, 0, 0.132, 0.136],
          [0.13, 0.013, 0.166, 0.157],
        ],
        (j, i) =>
          j === 0
            ? gold
            : j === 2 || j === 4
              ? paper
              : i === 0 || i === 7
                ? flash
                : i === 3 || i === 4
                  ? cream
                  : !press.night && j === 5 ? flank : back,
      )
      for (const s of sides)
        loft(
          m,
          [
            [-1.112, 0.185, 0.009, 0.01, 0.12 + 0.073 * s],
            [-0.882, 0.13, 0.052, 0.039, 0.13 + 0.076 * s],
            [-0.688, 0.045, 0.019, 0.022, 0.095],
          ],
          (j) => (j ? flank : back),
          4,
        )
    },
    crown(m) {
      for (const s of sides) {
        for (let i = 0; i < 3; i++) {
          const z = -0.278 + i * 0.049,
            y = 0.253 - 0.063 * i,
            x = 0.156 * s
          loft(
            m,
            [
              [m.night && s > 0 && i === 1 ? z + 0.115 : z, y, 0.01, 0.012, x * 1.23],
              [z + 0.14, y - 0.026, 0.054, 0.041, x],
              [0.083, y - 0.092, 0.049, 0.051, x * 0.76],
            ],
            (j) => (j ? flank : i === 1 ? gold : back),
            5,
          )
        }
        m.beam(flash, [s * 0.103, 0.179, 0.024], [s * 0.086, 0.127, 0.254], 0.045, 0.048)
      }
    },
  })
})
