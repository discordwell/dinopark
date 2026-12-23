import { define, cream, gold, ink, paper, red, dark, loft, plain, runner, tile } from '../kit.ts'

// At hatchling scale keep just three flags: a white tail end, bright
// saddle and a red poll. No individual teeth or wrist feathers.
export default define('animal.compy', (press) => {
  const flank = press.night ? '#b22855' : '#f02a64'
  return runner(press, {
    hip: 0.811,
    scale: [0.279, 0.312, 0.339],
    neck: [0.399, 0.929],
    periods: [0.357, 0.239],
    tiny: true,
    back: ink,
    flank,
    bib: paper,
    streak: gold,
    body(m) {
      loft(
        m,
        [
          [-0.43, 0.07, 0.112, 0.109],
          [-0.018, 0.014, 0.251, 0.242],
          [0.346, 0.007, 0.232, 0.212],
          [0.562, 0.072, 0.124, 0.149],
          [0.787, 0.341, 0.101, 0.132],
          [0.975, 0.401, 0.131, 0.127],
        ],
        (j, i) => {
          const throat = i === 2 || i === 3
          if (m.night) m.surface = !throat ? tile.hide : j >= 3 ? tile.display : tile.tooth
          return throat ? cream : j === 2 ? plain(press, 'all', dark, flank) : i === 0 || i === 5 ? gold : flank
        },
        6,
      )
    },
    tail(m) {
      loft(
        m,
        [
          [-1.102, 0.289, 0.009, m.night ? 0.081 : 0.017, 0.13],
          [-0.819, 0.127, 0.047, m.night ? 0.122 : 0.061, 0.17],
          [-0.541, 0.024, 0.081, m.night ? 0.112 : 0.086, 0.096],
          [0.099, 0.013, 0.134, 0.152],
        ],
        (j) => {
          if (m.night) m.surface = j < 2 ? tile.tooth : tile.hide
          return [plain(press, 'tail', paper, flank), plain(press, 'tail', dark, flank), flank][j]!
        },
        4,
      )
    },
    crown(m) {
      if (m.night) m.surface = tile.hide
      loft(
        m,
        [
          [-0.171, 0.255, 0.012, 0.017],
          [0.012, 0.162, 0.162, 0.112],
          [0.153, 0.109, 0.076, 0.054],
        ],
        red,
        4,
      )
    },
  })
})
