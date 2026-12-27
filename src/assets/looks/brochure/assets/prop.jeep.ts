import {
  define,
  Cut,
  PI,
  blue,
  cream,
  glass,
  gold,
  ink,
  mint,
  paper,
  red,
  sea,
  tile,
  badge,
  stripe,
  title,
  switchPose,
} from '../kit.ts'

const rubber = '#202738'
function wheel(m: Cut) {
  m.lathe(
    rubber,
    [
      [-0.19, 0.377, 0.377],
      [-0.124, 0.47, 0.47],
      [0.123, 0.47, 0.47],
      [0.189, 0.388, 0.388],
    ],
    12,
  )
  m.post(paper, 0, 0.191, 0, 0.29, 0.025, 0.263, 10)
  m.post(sea, 0, 0.21, 0, 0.207, 0.026, 0.178, 8)
  m.post(gold, 0, 0.229, 0, 0.086, 0.03, 0.078, 6)
}
function door(m: Cut, s: number, open: boolean, stranded: boolean) {
  // Tear the front latch free and let the rear-hinged door droop above
  // the step. The outer corner remains inside the cover collider.
  const panel = () => {
    if (open) m.surface = tile.leaflet
    m.box(m.night ? paper : blue, s * 0.49, 0.947, 0, 0.973, 0.64, 0.085)
    m.panel(red, s * 0.49, 0.749, 0.044, 0.96, 0.127)
    m.panel(gold, s * 0.49, 0.859, 0.044, 0.96, 0.062)
    m.box(ink, s * 0.838, 1.187, 0.066, 0.174, 0.056, 0.044)
    m.label(badge, s * 0.412, 0.981, 0.052, 0.567, 0.534, m.night && !stranded)
    m.beam(ink, [s * 0.016, 1.225, 0], [s * 0.29, 1.827, 0], 0.065)
    m.box(ink, s * 0.951, 1.502, 0, 0.066, 0.689, 0.066)
    m.box(paper, s * 0.617, 1.814, 0, 0.725, 0.065, 0.064)
    if (stranded) {
      // Its glass is out but for what stands in the frame, and claws have gone over the badge.
      for (const [x, wide, high] of [[0.12, 0.14, 0.16], [0.36, 0.1, 0.07], [0.62, 0.17, 0.23], [0.86, 0.09, 0.1]] as const) m.tri(glass, [s * x, 1.265, 0], [s * (x + wide), 1.265, 0], [s * (x + wide * 0.7), 1.265 + high, 0])
      for (const x of [0.2, 0.36, 0.52]) m.tri(rubber, [s * x, 1.22, 0.058], [s * (x + 0.055), 1.23, 0.058], [s * (x + 0.27), 0.72, 0.058])
    } else if (!open)
      m.quad(glass, [s * 0.057, 1.265, 0], [s * 0.915, 1.265, 0], [s * 0.915, 1.78, 0], [s * 0.314, 1.78, 0])
    m.surface = tile.enamel
    if (open) return
    m.box(ink, s * 0.136, 1.333, 0.149, 0.128, 0.084, 0.266)
    m.box(sea, s * 0.155, 1.387, 0.252, 0.091, 0.159, 0.129)
  }
  if (open) m.at([s * 0.85, 0, -0.33], s * (PI / 2 + 0.413), () => m.at([-0.98, 0, 0], 0, panel), 1, 0.108)
  else m.at([s * 0.855, 0, 0.653], (s * PI) / 2, panel)
}
/** 1: one that is only a wreck, by day as well (R409). */
export default define('prop.jeep', (press, variant) =>
  switchPose('idle', 'wreck', (wreck) => {
    const m = new Cut(press)
    /**
     * By night a jeep that is only a wreck shows from any side that nobody will drive it: down on the corner where a wheel is gone, its bonnet up, its roof in, its glass out (far-4, 87, of one that
     * stood whole beside a hut, its door shut: "looks as if one could drive").
     */
    const stranded = wreck && (m.night || variant === 1)
    const whole = () => {
    m.box(rubber, 0, 0.483, 0.025, 1.76, 0.294, 3.68)
    m.box(ink, 0, 0.608, 0.051, 1.88, 0.122, 3.94)
    // Rear body, luggage rack and spare.
    m.box(blue, 0, 0.948, -1.094, 1.822, 0.692, 1.516)
    m.box(sea, 0, 1.515, -1.105, 1.714, 0.461, 1.372)
    m.box(paper, 0, 1.782, -1.106, 1.807, 0.142, 1.481)
    m.at([0, 1.106, -2.021], 0, () => wheel(m), 0.91, 0, -PI / 2)
    m.box(ink, 0, 0.483, -1.939, 2.268, 0.21, 0.225)
    for (const s of [-1, 1]) {
      m.at([s * 0.915, 0, -1.112], (s * PI) / 2, () => {
        m.panel(red, 0, 0.765, 0, 1.45, 0.139)
        m.panel(gold, 0, 0.869, 0, 1.45, 0.068)
        m.label(title, 0, 1.093, 0.01, 1.246, 0.282)
        m.box(ink, 0, 1.525, -0.044, 1.36, 0.403, 0.058)
        if (stranded) for (const x of [-0.5, -0.16, 0.44]) m.tri(glass, [x, 1.36, 0.001], [x + 0.17, 1.36, 0.001], [x + 0.06, 1.36 + 0.1 - x * 0.12, 0.001])
        else m.panel(glass, 0, 1.525, 0.001, 1.252, 0.326)
        m.box(paper, 0.28, 1.521, 0.009, 0.063, 0.38, 0.046)
      })
      m.box(ink, s * 1.01, 0.434, 0.019, 0.305, 0.086, 1.338)
      for (const z of [-1.272, 1.368]) {
        const gone = stranded && s > 0 && z > 0
        if (gone) {
          // The hub it was torn from, and the wheel flat on the ground before it.
          m.at([s * 0.9, 0.47, z], 0, () => m.post(ink, 0, 0, 0, 0.17, 0.26, 0.17, 8), 1, (-s * PI) / 2)
          m.at([0.92, 0.36, 1.98], 0.4, () => wheel(m), 0.94, 0.1, -0.06)
        } else m.at([s * 1.013, 0.47, z], wreck && s > 0 && z > 0 ? 0.17 : 0, () => wheel(m), 1, (-s * PI) / 2)
        m.box(sea, s * 1.02, 0.999, z, 0.476, 0.106, 1.007)
        for (const f of [-1, 1])
          m.beam(sea, [s * 1.015, 0.997, z + f * 0.475], [s * 1.015, 0.778, z + f * 0.611], 0.435, 0.098)
      }
      // Bucket seats and roll bar visible through the broken side.
      m.box(ink, s * 0.42, 0.996, -0.158, 0.563, 0.687, 0.171)
      m.box(rubber, s * 0.42, 1.422, -0.143, 0.473, 0.261, 0.147)
      m.box(sea, s * 0.42, 0.763, 0.135, 0.66, 0.171, 0.48)
      m.box(ink, s * 0.84, 1.494, -0.373, 0.097, 0.748, 0.101)
      m.box(red, s * 0.737, 0.941, -1.875, 0.241, 0.192, 0.066)
      m.box(paper, s * 0.831, 1.559, -1.792, 0.106, 0.492, 0.11)
      door(m, s, wreck && !m.night && s > 0, stranded)
    }
    // Sloped windscreen with one sun band. Lift the bonnet at the impact.
    m.box(ink, 0, 1.12, 0.577, 1.739, 0.24, 0.175)
    m.at(
      [0, 1.52, 0.553],
      0,
      () => {
        m.box(ink, 0, 0, 0, 1.79, 0.65, 0.073)
        if (!stranded) m.panel(wreck ? '#24363b' : glass, 0, 0, 0.041, 1.63, 0.533)
        m.panel(mint, 0, 0.231, 0.046, 1.641, 0.062)
        if (wreck) {
          m.beam(ink, [-0.78, -0.187, 0.052], [0.04, 0.2, 0.052], 0.042)
          for (const [x, y] of [
            [-0.11, 0.288],
            [0.64, 0.27],
            [0.814, -0.125],
            [0.22, -0.268],
          ] as const)
            m.tri(paper, [0.26, 0.023, 0.066], [0.323, 0.079, 0.066], [x, y, 0.066])
        } else {
          for (const x of [-0.66, -0.491, 0.542])
            m.quad(
              blue,
              [x - 0.126, -0.242, 0.047],
              [x - 0.056, -0.242, 0.047],
              [x + 0.154, 0.191, 0.047],
              [x + 0.084, 0.191, 0.047],
            )
        }
        m.box(ink, 0, 0, 0.043, 0.051, 0.61, 0.024)
      },
      1,
      0,
      -0.41,
    )
    m.box(blue, 0, 0.924, 1.354, 1.834, 0.61, 1.409)
    if (stranded) {
      // What is under it, and nothing where its battery was.
      m.box(ink, 0, 1.2, 1.38, 1.7, 0.09, 1.28)
      m.box(rubber, 0.1, 1.29, 1.36, 0.62, 0.17, 0.74)
      m.beam(sea, [-0.62, 1.27, 0.86], [-0.18, 1.33, 1.72], 0.07)
      m.beam(ink, [0.5, 1.27, 1.78], [0.74, 1.3, 0.92], 0.06)
    }
    m.at(
      stranded ? [0.05, 1.64, 1.24] : [0, 1.235, 1.385],
      0,
      () => {
        m.box(paper, 0, 0, 0, 1.911, 0.112, 1.393)
        m.at(
          [0, 0.06, 0],
          0,
          () => {
            m.panel(red, 0, 0, 0, 0.781, 1.374)
            m.label(badge, 0, 0, 0.006, 1.119, 1.063)
            if (wreck)
              for (const x of [-0.37, -0.16, 0.094]) {
                m.tri(rubber, [x, 0.687, 0.016], [x + 0.104, 0.69, 0.016], [x + 0.418, -0.646, 0.016])
              }
          },
          1,
          0,
          -PI / 2,
        )
      },
      1,
      wreck ? -0.059 : 0,
      stranded ? -0.62 : wreck ? 0.105 : 0,
    )
    m.box(ink, 0, 0.907, 2.062, 1.894, 0.48, 0.103)
    if (stranded) {
      // Its grille is stove in: what bars are left stand crooked before the dark.
      m.panel(rubber, 0.02, 0.9, 2.119, 0.86, 0.33)
      for (const [x, lean] of [[-0.36, 0.02], [-0.25, 0.16], [0.13, -0.21], [0.35, -0.05]] as const) m.beam(sea, [x, 0.76, 2.125], [x + lean, 1.05, 2.09], 0.04, 0.02)
    } else for (let j = -3; j <= 3; j++) m.panel(paper, 0.114 * j, 0.904, 2.122, 0.043, 0.287)
    for (const s of [-1, 1]) {
      m.at(
        [s * 0.674, 0.948, 2.11],
        0,
        () => {
          m.post(sea, 0, 0, 0, 0.197, 0.069, 0.208, 10)
          // By day one reflector still returns light. By night a wreck is dark, and its door shut: a lamp that burns and an open door
          // mean the one jeep that runs (R340; playtest far-2, 449 to 495, who had learned that and tried this one four times).
          if (wreck && !m.night && s < 0) m.surface = tile.lit
          if (stranded) {
            // Two black holes with splinters in them: from in front, where no torn door is seen, it looked like the one that goes (playtest far-8, 1453 to 1456).
            m.post(rubber, 0, 0.037, 0, 0.176, 0.01, 0.176, 10)
            for (const a of [0.4, 2.1, 3.5, 5.2]) m.tri(glass, [0.17 * Math.cos(a), 0.05, 0.17 * Math.sin(a)], [0.17 * Math.cos(a + 0.5), 0.05, 0.17 * Math.sin(a + 0.5)], [0.09 * Math.cos(a + 0.3), 0.05, 0.09 * Math.sin(a + 0.3)])
          } else m.post(wreck && s > 0 ? rubber : paper, 0, .045, 0, .153, .042, .133, 10)
          m.surface = tile.enamel
        },
        1,
        0,
        PI / 2,
      )
      m.box(gold, s * 0.713, 0.698, 2.118, 0.279, 0.076, 0.053)
      // One of them hangs down over the bumper by its wire, its face to the ground.
      if (stranded && s < 0) {
        m.beam(ink, [-0.67, 0.9, 2.12], [-0.6, 0.6, 2.24], 0.022)
        m.at([-0.59, 0.5, 2.26], 0.4, () => { m.post(sea, 0, 0, 0, 0.16, 0.14, 0.1, 10); m.post(rubber, 0, -0.074, 0, 0.15, 0.012, 0.15, 10) }, 1, 0.35, 0.5)
      }
    }
    m.at(
      [0, 0.504, 2.086],
      0,
      () => {
        m.box(ink, 0, 0, 0, 2.276, 0.216, 0.274)
        // No strip of it shines in the dark: that was read for a lamp.
        if (stranded) m.panel(sea, 0, 0, 0.141, 2.19, 0.138)
        else m.label(stripe, 0, 0, 0.141, 1.836, 0.17)
        m.label(title, 0, 0, 0.149, 0.677, 0.164)
      },
      1,
      wreck ? -0.14 : 0,
    )
    m.at(
      stranded ? [0.03, 1.74, -0.64] : [0, 1.863, -0.669],
      0,
      () => {
        m.box(paper, 0, 0, 0, 1.933, 0.127, 2.482)
        m.box(red, 0, 0.063, 0.022, 1.843, 0.054, 2.322)
        m.at([0, 0.094, -0.423], 0, () => m.label(title, 0, 0, 0, 1.69, 0.469), 1, 0, -PI / 2)
        m.box(ink, 0, 0.119, 0.72, 1.441, 0.057, 0.31)
        for (const s of [-1, 1]) {
          m.surface = wreck && !m.night ? tile.stop : tile.enamel
          m.box(wreck || s === 1 ? red : blue, s * 0.493, 0.175, 0.72, 0.37, 0.093, 0.269)
          m.surface = tile.enamel
        }
        if (stranded) m.surface = tile.leaflet
        m.box(paper, 0, 0.176, 0.72, 0.521, 0.086, 0.245)
      },
      1,
      stranded ? -0.09 : wreck ? -0.012 : 0,
      stranded ? 0.13 : 0,
    )
    }
    // The corner it is down on rests on the ground.
    if (stranded) m.at([0, 0.08, 0], 0, whole, 1, -0.1, 0.075)
    else whole()
    m.shadowShape((c) => {
      c.box(ink, 0, 0.875, 0, 2.37, 1.126, 4.22)
      c.box(ink, 0, 1.61, -0.618, 1.93, 0.67, 2.539)
    })
    return m
  }),
  // Nor does a wreck throw any light: see its lamps.
  () => [],
)
