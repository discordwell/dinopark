import { define, Cut, cream, gold, ink, mint, paper, red, sea, sides, staff, tile, PI } from '../kit.ts'

// In roster order. Keep a distinctive outline as well as a livery as
// most of the sleeve colours separate into grey at the station.
const roster = [
  // Okafor: broad shoulders, gold unit beret and a long radio aerial.
  ['#925034', '#291e28', gold, 1.085, 1],
  // Reyes: peaked cap, scarlet webbing and rifle magazines.
  ['#cb8156', '#362434', red, 0.947, 0.952],
  // Dana: top knot, mint headset, dispatch pouch.
  ['#f3b27c', '#893f2d', mint, 0.91, 0.936],
  // Marsh: steel grey whiskers, blue helmet, throat guard.
  ['#e49f79', '#72676b', '#2989ed', 1.13, 0.97],
  // Abara: curls and a plum sweatband, armoured shoulders.
  ['#ad674a', '#25202b', '#c85daa', 1, 0.964],
  // Lindqvist: cream watch cap, ginger beard and binoculars.
  ['#ffc695', '#a85028', paper, 0.99, 0.953],
] as const

export default define('person.detail', (press, variant) => {
  const v = ((variant % 6) + 6) % 6
  const [skin, hair, accent, width, height] = roster[v]!
  const metal = '#282839',
    steel = '#697983'
  const dispatch = !press.night && variant >= 6 && variant < 12
  function rifle() {
    const gun = new Cut(press)
    gun.box(metal, 0, 0, 0.077, 0.078, 0.099, 0.31)
    gun.box(steel, 0, 0.034, 0.058, 0.08, 0.023, 0.336)
    if (!press.night) gun.box(metal, 0, 0.064, 0.04, 0.039, 0.029, 0.159)
    gun.box(ink, 0, -0.015, -0.146, 0.073, 0.079, 0.173)
    if (!press.night) gun.box(metal, 0, -0.015, -0.219, 0.082, 0.14, 0.054)
    gun.box(metal, 0, 0.003, 0.314, 0.066, 0.074, 0.195)
    gun.beam(metal, [0, -0.029, 0.096], [0, -0.201, 0.141], 0.067, 0.083)
    gun.box(steel, 0, 0.003, 0.428, 0.041, 0.042, 0.148)
    gun.box(metal, 0, 0.005, 0.486, 0.061, 0.06, 0.058)
    if (!press.night) gun.box(metal, 0, 0.058, 0.378, 0.028, 0.063, 0.03)
    gun.box(accent, 0, 0.003, 0.351, 0.069, 0.078, 0.022)
    gun.shadowShape((m) => m.box(ink, 0, 0, 0.13, 0.09, 0.133, 0.75))
    return gun.finish()
  }
  return staff(press, {
    size: [width, height, 1],
    skin,
    hair,
    accent,
    shirt: sea,
    trousers: ink,
    beard: v === 3 || v === 5,
    dispatch,
    rifle: dispatch ? undefined : rifle(),
    hat(m) {
      if (v === 0) {
        m.post(hair, 0, 0.1, 0, 0.148, 0.092, 0.13)
        m.at(
          [0, 0.152, 0],
          0,
          () => {
            m.post(accent, 0, 0, 0, 0.176, 0.091, 0.196)
            m.post(accent, 0, 0.053, 0, 0.196, 0.039, 0.107)
            m.panel(ink, 0.046, 0.004, 0.18, 0.069, 0.071)
            m.panel(paper, 0.046, 0.004, 0.181, 0.041, 0.035)
          },
          1,
          0.175,
        )
      } else if (v === 1) {
        m.post(hair, 0, 0.044, -0.067, 0.113, 0.193, 0.126, 7)
        m.post(accent, 0, 0.142, 0, 0.164, 0.154, 0.136)
        m.box(ink, 0, 0.078, 0.158, 0.289, 0.026, 0.171)
        m.box(accent, 0, 0.085, 0.206, 0.294, 0.015, 0.093)
        m.panel(paper, 0, 0.148, 0.16, 0.078, 0.048)
      } else if (v === 2) {
        m.post(hair, 0, 0.125, -0.025, 0.168, 0.126, 0.135)
        m.post(hair, 0, 0.202, -0.11, 0.099, 0.109, 0.074)
        m.post(accent, 0, 0.167, -0.096, 0.103, 0.036)
        for (const s of sides) {
          m.box(accent, s * 0.149, 0, 0, 0.053, 0.124, 0.105)
          m.beam(ink, [s * 0.143, 0, 0], [s * 0.093, 0.178, 0], 0.03)
        }
        m.beam(ink, [0.153, 0, 0.033], [0.047, -0.05, 0.175], 0.02)
        m.box(metal, 0.044, -0.049, 0.169, 0.034, 0.04, 0.04)
      } else if (v === 3) {
        m.post(ink, 0, 0.091, 0, 0.184, 0.067, 0.181)
        m.post(accent, 0, 0.153, 0, 0.182, 0.099, 0.146)
        m.post(accent, 0, 0.214, 0, 0.146, 0.031, 0.092)
        m.box(metal, 0, 0.142, 0.17, 0.156, 0.081, 0.07)
        m.panel(cream, 0, 0.14, 0.206, 0.112, 0.045)
        for (const s of sides) m.beam(ink, [s * 0.144, 0.066, 0.028], [s * 0.083, -0.126, 0.071], 0.029)
      } else if (v === 4) {
        m.post(hair, 0, 0.143, -0.045, 0.176, 0.153, 0.148)
        for (let i = -2; i <= 2; i++)
          m.post(hair, i * 0.071, 0.174 - 0.015 * i * i, 0.069 - 0.022 * i * i, 0.068, 0.112, 0.054, 6)
        m.post(accent, 0, 0.088, 0, 0.171, 0.053)
      } else {
        m.post(accent, 0, 0.15, -0.014, 0.154, 0.159, 0.129)
        m.post(accent, 0, 0.082, 0, 0.169, 0.071)
        m.post(accent, 0, 0.242, -0.014, 0.131, 0.042, 0.064)
        m.panel(ink, 0, 0.093, 0.171, 0.064, 0.039)
      }
    },
    gear(m) {
      m.box(ink, 0, 0.214, -0.131, 0.348, 0.398, 0.125)
      m.box(accent, 0, 0.315, -0.198, 0.324, 0.104, 0.02)
      m.box(ink, 0, 0.215, 0.105, 0.35, 0.348, 0.107)
      for (const s of sides) {
        m.beam(ink, [s * 0.145, 0.435, -0.123], [s * 0.145, 0.435, 0.127], 0.086)
        m.beam(accent, [s * 0.145, 0.447, 0.124], [s * 0.114, 0.094, 0.164], 0.044, 0.025)
        if (v === 4) m.box(accent, s * 0.208, 0.414, 0, 0.123, 0.103, 0.211)
      }
      m.panel(paper, 0.078, 0.331, 0.178, 0.081, 0.037)
      if (!press.night) m.panel(gold, -0.063, 0.331, 0.179, 0.062, 0.07)
      else {
        const saved = m.surface
        // Park shield stamped on the chest and again on the pack.
        // The two reflective tapes keep their hat colour after the fall.
        m.surface = tile.scotchlite
        for (const side of sides) {
          const back = side < 0
          m.at(
            back ? [0, 0.209, -0.215] : [-0.052, 0.326, 0.197],
            back ? PI : 0,
            () => {
              m.panel(gold, 0, 0.019, 0, 0.14, 0.109)
              m.tri(gold, [-0.07, -0.035, 0], [0, -0.094, 0], [0.07, -0.035, 0])
              m.tri(ink, [-0.046, -0.042, 0.004], [0, 0.062, 0.004], [0.046, -0.042, 0.004])
              m.tri(ink, [0, -0.023, 0.004], [-0.061, 0.024, 0.004], [0.061, 0.024, 0.004])
            },
            back ? 1.21 : 0.8,
          )
          m.panel(accent, side * 0.137, 0.22, -0.216, 0.049, 0.32)
        }
        m.surface = saved
      }
      if (v === 0 || v === 3) {
        m.box(metal, -0.149, 0.36, 0.142, 0.101, 0.151, 0.101)
        m.box(steel, -0.178, 0.52, 0.138, 0.016, 0.234, 0.018)
        m.panel(gold, -0.146, 0.389, 0.194, 0.062, 0.019)
        if (v === 3) m.post(ink, 0, 0.481, 0, 0.154, 0.09, 0.148)
      } else if (dispatch) {
        m.panel(accent, 0, 0.23, 0.166, 0.34, 0.11)
      } else if (v === 1 || v === 5) {
        for (const s of sides) {
          m.box(steel, s * 0.046, 0.21, 0.174, 0.079, 0.161, 0.059)
          m.box(metal, s * 0.046, 0.242, 0.19, 0.082, 0.045, 0.05)
        }
      } else {
        m.box(ink, 0.163, 0.056, -0.056, 0.175, 0.187, 0.168)
        m.box(accent, 0.163, 0.076, -0.053, 0.181, 0.049, 0.178)
      }
    },
  })
})
