import type { Light } from '../press.ts'
import {
  define,
  Cut,
  PI,
  arc,
  ink,
  glass,
  sea,
  mint,
  blue,
  paper,
  cream,
  red,
  gold,
  tile,
  type V,
  course,
  light,
  shells,
  lettering,
  stripe,
} from '../kit.ts'

// The two long splits run all the way to the rear sill. Omit the skin itself so the
// view from the hatch is sky through peeled ribs, not a black patch painted on glass.
function dome(m: Cut, torn: boolean, occupied: boolean) {
  const n = 32
  const skin = [
    [7.14, 3.03],
    [6.96, 3.56],
    [6.45, 4.19],
    [5.52, 4.86],
    [4.12, 5.4],
    [2.35, 5.75],
    [0.96, 5.84],
  ] as const
  const shade = occupied ? ['#563e89','#7853b4','#956eda','#b790f0','#d6aeff','#f5e0ff'] : [sea, glass, '#0ea3b5', blue, '#60dada', mint]
  function point(i: number, j: number, lift = 0): V {
    const [s, c] = arc(i, n),
      [r, y] = skin[j]!
    return [s * r, y + lift, c * r]
  }
  m.surface = m.night ? tile.awning : tile.enamel
  for (let i = 0; i < n; i++) {
    const a = Math.min(i, 31 - i)
    const rows = torn ? [3, 5, 4, 5, 5, 4, 6, 5, 4, 5, 5, 4, 3, 2, 0, 0][a]! : 6
    for (let j = 0; j < rows; j++) {
      const glint = !m.night && ((i + j === 31 && j >= 2) || (i === 1 && j === 2))
      if (occupied && !glint)
        m.wash(shade[j]!, shade[j+1] ?? paper, point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1))
      else m.quad(glint ? paper : shade[j]!, point(i, j), point(i + 1, j), point(i + 1, j + 1), point(i, j + 1))
      if (!(i % 4) || (torn && (a === 10 || a === 13))) {
        m.quad(
          paper,
          point(i - 0.095, j, 0.056),
          point(i + 0.095, j, 0.056),
          point(i + 0.095, j + 1, 0.056),
          point(i - 0.095, j + 1, 0.056),
        )
      } else if (!m.night && j < 4) {
        m.quad(
          glass,
          point(i - 0.041, j, 0.045),
          point(i + 0.041, j, 0.045),
          point(i + 0.041, j + 1, 0.045),
          point(i - 0.041, j + 1, 0.045),
        )
      }
    }
    if (torn && rows > 0 && rows < 6) {
      const tip = point(i + (i % 3) * 0.5, rows + 1, 0.08)
      m.tri(i % 2 ? mint : glass, point(i, rows), point(i + 1, rows), tip)
    }
  }
  m.surface = tile.enamel
  if (!torn) {
    m.post(gold, 0, 5.81, 0, 1.52, 0.18, 1.32, 16)
    m.post(red, 0, 5.932, 0, 1.22, 0.104, 1.1, 16)
    for (let i = 0; i < 4; i++)
      m.at([0, 6, 0], (i * PI) / 2, () => {
        m.tri(i === 0 ? gold : paper, [0, 0, 0.99], [-0.23, 0, 0.23], [0.23, 0, 0.23])
      })
    return
  }
  // Bent fins. The ripped edges catch light from the two surviving roof beacons.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (2.08 + i * 1.11),
        z = -6.58 + i * 0.48
      const tip: V = [
        x + s * (i === 1 ? 1.36 : -0.73),
        [5.21, 5.95, 5.06][i]! + (s < 0 ? -0.21 : 0),
        z + 0.31,
      ]
      const a: V = [x - 0.63, 2.9, z],
        b: V = [x + 0.63, 3.2, z + 0.08]
      const fold: V = [x + s * 0.21, 4.1 - i * 0.16, z - 0.69]
      m.tri(blue, a, b, fold)
      m.surface = tile.awning
      m.tri(i === 1 ? mint : glass, b, tip, fold)
      m.tri(sea, fold, tip, a)
      m.beam(paper, a, tip, 0.082)
      m.surface = tile.enamel
    }
    m.surface = tile.leaflet
    m.beam(paper, [s * 3, 3, -6.2], [s * 2.3, 4.55, -5.4], 0.18)
    m.beam(mint, [s * 2.3, 4.55, -5.4], [s * 1.63, 5.28, -4.18], 0.13)
    m.surface = tile.enamel
    m.beam(ink, [s * 2.3, 4.55, -5.4], [s * 1.55, 3.14, -4.2], 0.15)
  }
}

function portal(m: Cut, broken: boolean, door?: 'closed' | 'open' | 'rear') {
  const refuge = door !== undefined
  const entry = door === 'open' || door === 'closed'
  for (const s of [-1, 1]) {
    m.box(cream, s * 4.14, 1.53, 7.01, 3.94, 2.9, 0.43)
    if (m.night) m.surface = refuge ? tile.cladding : tile.dome
    m.box(ink, s * 4.16, 1.6, 7.25, 3.7, 1.42, 0.1)
    m.surface = tile.enamel
    for (let i = 0; i < 4; i++) {
      m.panel(glass, s * 4.12, 1.23 + i * 0.25, 7.32, 2.97, 0.14)
    }
    m.box(sea, s * 2.22, 1.53, 7.35, 0.61, 2.87, 0.66)
    m.box(gold, s * 2.22, 1.5, 7.7, 0.43, 1.94, 0.07)
    if (!refuge) light(m, [s * 2.22, 2.23, 7.76], 0.4, 0.31, s < 0 && broken)
    m.box(sea, s * 4.21, 0.41, 7.25, 3.82, 0.49, 0.34)
    if (refuge) {
      // Behind the shutter line a pair of steel leaves slides into pockets
      // on the original exit side only. Catch the pull in the eye light.
      const slide = door === 'open' ? 1.74 : 0
      const z = entry ? 6.82 : 7.05
      m.at([s * slide, 0, z], 0, () => {
        m.box(ink, s * .98, 1.35, 0, 1.95, 2.44, .26)
        m.panel('#4e595e', s * .99, 1.3, .14, 1.83, 2.24)
        for (let i = 0; i < 4; i++) m.panel(ink, s, 1.67 + .14 * i, .16, 1.49, .086)
        if (entry) {
          m.surface = tile.leaflet
          m.box(paper, s * .17, 1.25, .24, .084, .59, .088)
          for (const y of [.99, 1.51]) m.box(mint, s * .17, y, .18, .12, .08, .12)
          m.surface = tile.enamel
        }
      })
    } else if (!broken) {
      m.box(ink, s * 0.98, 1.35, 7.05, 1.95, 2.44, 0.26)
      m.panel(glass, s * 0.99, 1.3, 7.2, 1.83, 2.24)
      m.panel(ink, s * 1, 1.81, 7.21, 1.53, 0.47)
      m.panel(mint, s * 1, 1.97, 7.22, 1.51, 0.09)
      m.box(paper, s * 0.15, 1.24, 7.28, 0.09, 0.51, 0.1)
    }
  }
  m.at(
    [broken ? 0.16 : 0, broken ? 2.95 : 2.99, 7.43],
    0,
    () => {
      m.box(ink, 0, 0, 0, 6.96, 1.03, 0.48)
      m.box(gold, 0, 0.55, 0, 7.1, 0.11, 0.56)
      m.surface = refuge ? tile.enamel : tile.enamelRed
      m.panel(refuge ? ink : red, 0, 0, 0.256, 6.74, 0.85)
      m.surface = refuge ? tile.enamel : tile.leaflet
      lettering(m, 'COMMAND', 0, 0, 0.28, 5.26, 0.62)
      m.surface = tile.enamel
      for (const s of [-1, 1])
        for (let i = -1; i <= 1; i++) m.panel(gold, s * 2.96, 0.19 * i, 0.29, 0.5, 0.083)
    },
    1,
    broken ? -0.17 : 0,
  )
  if (entry) light(m, [0, 2.52, 7.72], .4, .08)
  if (!broken) return

  // The broken seal exposes a row of shear pins and two loops of cable.
  for (const s of [-1, 1]) {
    m.beam(ink, [s * 1.91, 2.48, 7.58], [s * 1.39, 1.27, 7.44], 0.063)
    m.beam(ink, [s * 1.39, 1.27, 7.44], [s * 1.01, 1.09, 7.34], 0.064)
    m.beam(ink, [s * 1.01, 1.09, 7.34], [s * 0.46, 2.41, 7.49], 0.063)
    for (let j = 0; j < 4; j++) m.box(ink, s * 1.92, 0.7 + j * 0.46, 7.54, 0.23, 0.18, 0.29)
  }
  // Shutter wrenched off its guides, severed conduit and a hanging fluorescent.
  m.at(
    [-1.18, 1.58, 6.9],
    -0.23,
    () => {
      m.box(ink, 0, 0, 0, 1.68, 2.26, 0.19)
      m.label(stripe, 0, 0.48, 0.103, 1.61, 0.34)
      for (let i = -2; i <= 2; i++) m.panel(sea, 0, i * 0.2 - 0.36, 0.11, 1.6, 0.09)
    },
    1,
    0.34,
  )
  // 2026-12-26: what bars it, seen from as far as its light is (playtest far-7, 1219 to 1230: "I pushed at gaps between the desk and a pillar for 4 s and could not get in": waist-high, lit from within and open
  // to the eye, and nobody gets in). The steel that was in the wall, bared and bent and closer together than a man is wide, with lumps of the wall on it; the light and the rain come through.
  // By night only: by day nobody stands before it.
  const rust = '#8f4d33', bend = (i: number): number => 0.16 * Math.sin(i * 2.4) + 0.05 * Math.sin(i * 5.1)
  if (m.night) for (let i = 0; i < 13; i++) {
    const x = -2.04 + i * 0.34, z = 7.62 + bend(i + 3) * 0.7
    m.beam(rust, [x, 0, 7.6], [x + bend(i) * 0.6, 1.2, z], 0.055)
    m.beam(rust, [x + bend(i) * 0.6, 1.2, z], [x + bend(i + 7) * 0.4, 2.56, 7.6], 0.055)
  }
  if (m.night) for (const [y, k] of [[0.5, 1], [1.12, 4], [1.76, 8]] as const) {
    m.beam(rust, [-2.12, y, 7.66], [bend(k) * 2, y + bend(k + 2), 7.66 + bend(k) * 0.6], 0.05)
    m.beam(rust, [bend(k) * 2, y + bend(k + 2), 7.66 + bend(k) * 0.6], [2.12, y - bend(k), 7.66], 0.05)
  }
  if (m.night) for (const [x, y, w, t] of [[-1.36, 0.52, 0.46, 0.3], [0.35, 1.1, 0.34, 1.1], [1.38, 0.5, 0.52, -0.4], [1.02, 1.8, 0.3, 0.7], [-0.7, 1.74, 0.36, 2]] as const) m.at([x, y, 7.66], t, () => m.box(paper, 0, 0, 0, w, w * 0.7, 0.3), 1, t * 0.4)
  m.beam(ink, [0.9, 3.2, 6.68], [0.78, 2.1, 6.92], 0.052)
  m.beam(paper, [0.78, 2.1, 6.92], [1.13, 1.04, 7.27], 0.048)
  m.at([0.1, 2.27, 7.23], 0, () => light(m, [0, 0, 0], 1.34, 0.097), 1, -0.49)
  for (let i = 0; i < (m.night ? 8 : 11); i++) {
    const x = i * (m.night ? 1.14 : 0.83) - 4.02
    m.at(
      [x, 0.54 + (i % 3) * 0.08, 7.54],
      i * 2.3,
      () => m.box(i % 2 ? paper : sea, 0, 0, 0, 0.67, 0.23, 0.31),
      1,
      0.32 * Math.cos(i),
    )
  }
}

export default define('building.bunker', (press, variant) => {
  const build = (torn: boolean, open = false) => {
    const m = new Cut(press)
    const refuge = m.night && !torn
    // The occupied glass and the map ring share the same pale rim.
    course(m, sea, 0, 0.11, 16, 16, 2.05)
    course(m, paper, 0.11, 0.09, 15.86, 15.86, 2.04)
    for (const s of [-1, 1]) {
      m.at([0, 0, 0], (s * PI) / 2, () => {
        m.box(cream, 0, 1.54, 7, 11.66, 2.72, 0.48)
        for (let i = -1; i <= 1; i++) {
          if (m.night) m.surface = refuge ? tile.cladding : tile.dome
          m.box(ink, i * 3.54, 1.64, 7.24, 3.18, 1.16, 0.12)
          m.surface = tile.enamel
          if (refuge) {
            for (let j = 0; j < 5; j++) m.panel('#4a5255', i * 3.54, 1.19 + j * .22, 7.31, 3.12, .158)
          } else m.panel(blue, i * 3.54, 1.97, 7.31, 3.12, 0.26)
          if (!m.night) m.box(paper, i * 3.54, 1.63, 7.34, 0.14, 1.18, 0.1)
        }
        m.box(refuge ? ink : red, 0, 0.67, 7.23, 11.65, 0.18, 0.12)
        m.box(sea, 0, 0.43, 7.21, 11.68, 0.46, 0.39)
        for (const end of [-1, 1]) {
          m.at([end * 6.39, 0, 6.39], (end * PI) / 4, () => {
            m.box(paper, 0, 1.6, 0, 2.21, 2.88, 0.59)
            m.box(sea, 0, 1.65, 0.34, 1.32, 2.81, 0.18)
            m.box(refuge ? ink : red, 0, 2.21, 0.46, 1.32, 0.38, 0.15)
            if (!refuge) light(m, [0, 2.25, 0.56], 0.74, 0.16, torn)
            if (!m.night)
              for (let j = 0; j < 3; j++) {
                for (const x of [-1, 1])
                  m.beam(gold, [0, 0.75 + j * 0.39, 0.45], [x * 0.47, 1.04 + j * 0.39, 0.45], 0.13)
              }
          })
        }
      })
      const door = !refuge ? undefined : s > 0 ? 'rear' : open ? 'open' : 'closed'
      m.at([0, 0, 0], s === 1 ? 0 : PI, () => portal(m, torn && s < 0, door))
    }
    // Box shoulders run up to the circular glazing, leaving the room hollow.
    for (let i = 0; i < 32; i++) {
      if (torn && i >= 14 && i < 18) continue
      function edge(k: number, y: number, inset = 0): V {
        const [s, c] = arc(k, 32)
        const r = Math.min(
          (7.43 - inset) / Math.max(Math.abs(s), Math.abs(c)),
          (13.16 - inset) / (Math.abs(s) + Math.abs(c)),
        )
        return [s * r, y, c * r]
      }
      function rim(k: number): V {
        const [s, c] = arc(k, 32)
        return [s * 7.12, 3.11, c * 7.12]
      }
      m.quad(ink, edge(i, 2.58), edge(i + 1, 2.58), edge(i + 1, 2.82), edge(i, 2.82))
      m.quad(refuge ? sea : red, edge(i, 2.82), edge(i + 1, 2.82), edge(i + 1, 3.06), edge(i, 3.06))
      m.quad(gold, edge(i, 3.06), edge(i + 1, 3.06), edge(i + 1, 3.18), edge(i, 3.18))
      m.quad(paper, edge(i, 3.18), edge(i + 1, 3.18), rim(i + 1), rim(i))
    }
    dome(m, torn, !m.night && !torn && variant === 1)
    if (m.night && torn) {
      // Broken red arch in the remaining ribs, repeated on all four faces.
      m.surface = tile.stop
      for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
        for (const s of [-1, 1]) {
          const a: V = [s * 2.14, 3.28, 6.91], b: V = [s * 2.14, 4.61, 5.72]
          const c: V = [s * .63, 5.73, 3.19]
          const edge = ([x, y, z]: V): V => [x + s * .29, y + .04, z]
          m.quad(red, a, b, edge(b), edge(a))
          m.quad(red, b, c, edge(c), edge(b))
        }
      })
      m.surface = tile.enamel
    }
    m.shadowShape((a) => {
      course(a, ink, 0, 3.12, 14.86, 14.86, 1.7)
      a.post(ink, 0, 4.25, 0, 7.1, 2.35, 3.88, 12)
    })
    return m.finish()
  }
  const closed = build(false)
  return shells({ closed, breached: build(true), open: press.night ? build(false, true) : closed })
}, (clip): Light[] => {
  if (clip !== 'breached') return [[0, 2.52, -7.78, .47, 'shelter']]
  return [
    [-2.22, 2.32, -8.01, 2.46],
    [2.22, 2.37, -8.01, -4.12],
    [-6.96, 2.4, -6.96, -6],
    [6.96, 2.4, -6.96, -6],
    [0, 2.2, -7.45, 1.52],
    [0, 5.86, 0, -8, 'command'],
  ]
})
