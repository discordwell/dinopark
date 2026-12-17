import {
  define,
  Cut,
  PI,
  ink,
  sea,
  glass,
  blue,
  mint,
  paper,
  cream,
  gold,
  red,
  tile,
  instance,
  course,
  light,
  lettering,
  spill,
  flat,
  cracks,
  stripe,
} from '../kit.ts'

// Twin, egg-shaped skylights over the nursery galleries. One of the smaller
// incubators below has been pushed right through the glass onto the walk.
function egg(m: Cut, scale: number, open = false) {
  m.at(
    [0, 0, 0],
    0,
    () => {
      m.lathe(
        paper,
        [
          [0, 0.48, 0.48],
          [0.24, 0.85, 0.85],
          [0.74, 1, 1],
          [1.24, 0.96, 0.96],
        ],
        10,
        false,
      )
      if (open) {
        m.disc(ink, 0, 0.64, 0, 0.91, 0.91)
        for (let i = 0; i < 10; i++) {
          m.at([0, 0, 0], ((i + 0.5) * PI) / 5, () => {
            m.tri(paper, [-0.297, 1.24, 0.91], [0.297, 1.24, 0.91], [0.11, 1.32 + (i % 4) * 0.17, 0.78])
          })
        }
      } else {
        m.lathe(
          paper,
          [
            [1.24, 0.96, 0.96],
            [1.89, 0.7, 0.7],
            [2.25, 0.34, 0.34],
            [2.34, 0.11, 0.11],
          ],
          10,
        )
        if (!m.night)
          for (let i = 0; i < 5; i++)
            m.at([0, 0, 0], (i * 2 * PI) / 5 + 0.48, () => {
              m.at(
                [0, i % 2 ? 1.62 : 1.22, i % 2 ? 0.778 : 0.929],
                0,
                () => m.disc(gold, 0, 0, 0, 0.16, 0.14, 7),
                1,
                0,
                1.18,
              )
            })
      }
    },
    scale,
  )
}

function wing(m: Cut, s: number) {
  const broken = s === 1 && m.night
  m.at([s * 8.92, 0, -1.9], 0, () => {
    if (m.night) m.surface = tile.lab
    course(m, paper, 0, 4.16, 11.15, 13.97, 2.1)
    m.surface = tile.enamel
    course(m, sea, 0.16, 0.53, 11.38, 14.23, 2.1)
    course(m, gold, 0.69, 0.16, 11.43, 14.28, 2.1)
    course(m, mint, 3.48, 0.44, 11.47, 14.32, 2.1)
    course(m, sea, 3.92, 0.41, 11.7, 14.55, 2.17)
    course(m, cream, 4.33, 0.22, 12.12, 14.91, 2.28)
    course(m, paper, 4.55, 0.18, 11.92, 14.71, 2.23)
    for (const r of [0, PI, (s * PI) / 2]) {
      const side = r !== 0 && r !== PI
      m.at([0, 0, 0], r, () => {
        const z = side ? 5.61 : 7.02
        // High ribbon of frosted panes above a solid work wall.
        if (!broken || r !== 0) {
          m.panel(sea, 0, 2.71, z, side ? 9.51 : 6.77, 1.22)
          for (let i = -2; i <= 2; i++) m.panel(mint, i * (side ? 1.81 : 1.29), 2.71, z + 0.04, side ? 1.57 : 1.07, 0.73)
          return
        }
        m.panel(ink, 0, 2.09, z, 6.77, 2.44)
        for (let i = -2; i <= 2; i++) {
          const x = i * 1.32
          if (i < 1) {
            m.tri(
              mint,
              [x - 0.62, 3.24, z + 0.03],
              [x + 0.1, 3.24, z + 0.03],
              [x - 0.27, 2.84 + i * 0.21, z + 0.03],
            )
          } else {
            m.panel(glass, x, 2.2, z + 0.03, 1.26, 2.02)
            m.panel(blue, x, 2.9, z + 0.047, 1.26, 0.41)
            if (i === 1) m.label(cracks, x, 2.19, z + 0.058, 1.2, 2.16)
          }
          m.box(paper, x + 0.64, 2.1, z + 0.08, 0.091, 2.4, 0.16)
        }
      })
    }
    // The cylinders sit in stepped wells with a bright medical white shoulder.
    m.post(sea, 0, 4.83, 0, 4.98, 0.22, 4.93, 16)
    m.post(glass, 0, 5.18, 0, 4.63, 0.48, 4.34, 16)
    m.post(blue, 0, 5.51, 0, 4.34, 0.19, 4.33, 16)
    m.post(gold, 0, 5.72, 0, 3.99, 0.27, 3.82, 16)
    m.post(ink, 0, 5.86, 0, 3.37, 0.09, 3.34, 16)
    m.at([0, 5.75, 0], 0, () => egg(m, 1.37))
    if (!m.night) {
      for (const x of [-2.4, 2.4])
        m.at([x, 0, 7.25], 0, () => {
          m.box(sea, 0, 3.68, 0.11, 1.91, 0.29, 0.23)
          m.panel(gold, 0, 3.69, 0.238, 1.66, 0.095)
        })
      for (let i = 0; i < 12; i++)
        m.at([0, 0, 0], (i * PI) / 6, () => m.box(mint, 0, 5.16, 4.48, 0.19, 0.61, 0.28))
      for (const z of [-5.57, 5.57]) {
        m.box(sea, 0, 4.82, z, 4, 0.18, 0.87)
        for (let i = -3; i <= 3; i++) m.box(mint, i * 0.54, 4.95, z, 0.31, 0.12, 0.8)
      }
    }
  })
}

// Match the palette flask. The roof has enough area for one mark even
// when the label on the lintel is a single row of pixels.
function roof(m: Cut) {
  m.box(sea, 0, 7.1, 0, 10.52, 0.28, 15.72)
  flat(m, paper, 0, 7.26, -4.84, 4.92, 1.17)
  flat(m, paper, 0, 7.26, -2.7, 3.04, 3.12)
  m.quad(paper, [-4.69, 7.26, 5.25], [4.69, 7.26, 5.25], [1.52, 7.26, -1.14], [-1.52, 7.26, -1.14])
  m.quad(red, [-3.23, 7.29, 4.4], [3.23, 7.29, 4.4], [1.92, 7.29, 1.68], [-1.92, 7.29, 1.68])
  m.disc(red, 0.33, 7.29, 0.19, 0.61, 0.61, 8)
}

export default define('building.lab', (press) => {
  const m = new Cut(press)
  m.at([0, 0, 0.25], 0, () => {
    m.surface = tile.walk
    course(m, paper, 0, 0.068, 29.76, 23.5, 4)
    m.surface = tile.enamel
  })
  for (const s of [-1, 1]) wing(m, s)
  m.at([0, 0, -1.47], 0, () => {
    course(m, sea, 0.08, 6.11, 10.72, 16.03, 1.56)
    course(m, mint, 6.19, 0.41, 10.94, 16.28, 1.56)
    course(m, paper, 6.6, 0.3, 11.4, 16.74, 1.62)
    course(m, blue, 6.9, 0.14, 10.69, 15.83, 1.62)
    roof(m)
    m.at([0, 0, 0], PI, () => {
      m.box(ink, 0, 2.01, 8.1, 5.23, 3.98, 0.28)
      for (const s of [-1, 1]) {
        m.box(glass, s * 1.17, 1.91, 8.31, 2.28, 3.51, 0.11)
        m.label(stripe, s * 1.17, 1.31, 8.38, 2.22, 0.29)
      }
      lettering(m, 'KEEPER', 0, 4.61, 8.11, 4.3, 0.65)
      light(m, [0, 3.87, 8.34], 2.3, 0.13)
    })
  })
  for (const s of [-1, 1]) {
    m.box(paper, s * 4.15, 3.54, 6.43, 1.74, 7.08, 1.76)
    m.label(stripe, s * 4.15, 1.33, 7.34, 1.49, 0.58)
    m.box(ink, s * 1.62, 1.99, 6.68, 3.26, 3.81, 0.2)
    m.box(paper, s * 1.66, 1.97, 6.87, 0.14, 3.56, 0.19)
    if (!m.night) {
      m.panel(sea, s * 1.62, 1.99, 6.82, 3.14, 3.56)
      for (let i = 0; i < 7; i++) m.panel(glass, s * 1.62, 0.52 + 0.46 * i, 6.85, 3.06, 0.28)
      m.label(stripe, s * 1.62, 1.47, 6.92, 3.14, 0.48)
    } else for (let i = 0; i < 2; i++) {
      const x = s * (0.83 + i * 1.62)
      if (s > 0 && !i) continue
      m.panel(glass, x, 1.98, 6.82, 1.49, 3.51)
      m.panel(mint, x, 2.83, 6.85, 1.47, 0.42)
      m.panel(gold, x, 1.16, 6.86, 1.48, 0.16)
      if (!i) m.box(paper, s * 0.17, 1.6, 6.95, 0.089, 0.7, 0.13)
    }
    m.post(sea, s * 4.64, 1.97, 8.9, 0.13, 3.78)
    m.post(gold, s * 4.64, 0.49, 8.9, 0.29, 0.81, 0.22)
    light(m, [s * 3.28, 3.56, 8.62], 0.86, 0.14, s > 0)
  }
  m.box(ink, 0, 3.88, 7.86, 10.6, 0.45, 3.12)
  m.box(gold, 0, 4.17, 7.86, 11, 0.31, 3.26)
  m.box(paper, 0, 4.36, 7.86, 10.92, 0.12, 3.19)
  m.box(sea, 0, 4.11, 9.51, 7.04, 1.04, 0.29)
  m.box(paper, 0, 6.26, 6.94, 6.83, 3.39, 0.56)
  m.surface = tile.enamelRed
  m.panel(m.night ? red : sea, 0, 6.26, 7.24, 6.51, 3.13)
  m.surface = tile.leaflet
  lettering(m, 'LAB', 0, 6.26, 7.26, 5.81, 2.28)
  lettering(m, 'HATCHERY', 0, 4.11, 9.68, 6.49, 0.65)
  m.surface = tile.enamel
  if (!m.night) {
    // Closed lifting arm across the receiving yard. Gone in the blackout.
    for (const s of [-1, 1]) {
      m.box(sea, s * 5.49, 0.82, 10.63, 0.76, 1.53, 0.77)
      m.box(gold, s * 5.49, 1.58, 10.63, 0.79, 0.17, 0.81)
    }
    m.box(paper, 0, 1.32, 10.64, 10.84, 0.54, 0.26)
    for (let j = -3; j <= 3; j++) m.box(red, j * 1.5, 1.32, 10.64, 0.79, 0.56, 0.28)
  }
  if (m.night) {
    m.at([5.96, 0.08, 8.61], 0.26, () => {
      m.box(sea, 0, 0.47, 0, 2.79, 0.92, 1.33)
      m.label(stripe, 0, 0.76, 0.682, 2.11, 0.28)
      m.panel(ink, 0, 0.39, 0.69, 1.96, 0.34)
      light(m, [0, 0.94, 0.69], 2.21, 0.073)
      for (let i = 0; i < 3; i++)
        m.beam(red, [0.94 + i * 0.22, 0.91, 0.691], [0.71 + i * 0.16, 0.13 + i * 0.12, 0.691], 0.055)
      light(m, [0.67, 0.4, 0.7], 0.21, 0.091, true)
      for (let i = -1; i <= 1; i++) m.at([i * 0.83, 0.94, 0], 0, () => egg(m, 0.39, true))
    })
    spill(m, 2.67, 0.08, 8.82, 0.48, 1.64)
    for (let i = 0; i < 6; i++)
      m.at([1.03 + 0.84 * i, 0.08, 10.22 + 1.14 * Math.cos(i * 7.72)], i, () =>
        egg(m, 0.238 + i * 0.023, true),
      )
  }
  m.shadowShape((a) => {
    a.box(ink, 0, 3.73, -1, 10.85, 7.46, 16.36)
    a.box(ink, 0, 4, 8, 11, 0.62, 3)
    for (const s of [-1, 1]) {
      a.box(ink, s * 8.92, 2.34, -1.9, 11.86, 4.68, 14.68)
      a.post(ink, s * 8.92, 5.22, -1.9, 4.98, 1.38, 3.84, 12)
      a.post(ink, s * 8.92, 7.18, -1.9, 1.44, 3.02, 0.66, 8)
    }
  })
  return instance(m.finish())
}, () => [
  [-3.28, 3.38, 8.66, 6.4],
  [3.28, 3.39, 8.66, -7],
  [6.71, 0.56, 9.18, -1.9],
  [6, 1.08, 9.34, 0.87],
])
