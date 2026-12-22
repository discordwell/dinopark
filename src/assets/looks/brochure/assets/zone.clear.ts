import { Cut, PI, clamp, define, ink, instance, lettering, paper, red, tile } from '../kit.ts'

const cabinet = '#536661'
const dark = '#1b2c31'
const iron = '#2c4243'
const brass = '#b07d34'
const bone = '#c4c8af'

export default define(
  'zone.clear',
  (press) => {
    const body = new Cut(press)
    body.surface = tile.cladding
    body.box(cabinet, 0, 1.88, -0.12, 2.9, 3.76, 1.14)
    body.surface = tile.armour
    body.box(dark, 0, 0.22, 0.47, 2.98, 0.44, 0.13)
    body.box(iron, 0, 3.72, -0.12, 3.02, 0.2, 1.18)
    for (const x of [-1.34, 1.34]) {
      body.box(iron, x, 1.93, 0.48, 0.12, 3.56, 0.11)
      body.box(brass, x, 0.48, 0.49, 0.2, 0.15, 0.16)
    }

    // A little locked-gate window borrows the shape the player saw outside.
    // The two leaves and lintel stay visible behind the wheel at every range.
    body.box('#14262b', 0, 2.24, 0.49, 2.36, 1.66, 0.08)
    body.box(iron, -0.73, 2.15, 0.55, 0.18, 1.3, 0.06)
    body.box(iron, 0.73, 2.15, 0.55, 0.18, 1.3, 0.06)
    body.box(brass, 0, 2.86, 0.56, 1.95, 0.09, 0.06)
    body.box(brass, 0, 1.52, 0.56, 1.72, 0.08, 0.06)
    for (const y of [1.78, 2.04, 2.3, 2.56]) body.box('#405653', 0, y, 0.56, 1.84, 0.035, 0.045)
    body.surface = tile.interlock
    lettering(body, 'TOWN GATE', 0, 3.17, 0.595, 2.14, 0.48, '#fff0bd', 0.09)
    body.surface = tile.enamel

    // The only instruction on the cabinet is the name of the machine and the
    // small E key picture at the place the player's hand reaches.
    body.surface = tile.interlock
    lettering(body, 'ALL CLEAR', -0.79, 0.73, 0.56, 1.4, 0.48, bone, 0.05)
    body.surface = tile.enamel
    body.box(paper, 0, 1.48, 0.54, 0.3, 0.3, 0.035)
    body.surface = tile.interlock
    lettering(body, 'E', 0, 1.48, 0.565, 0.17, 0.22, ink, 0.04)
    const root = body.finish(false)

    const warning = new Cut(press)
    warning.surface = tile.stop
    warning.post(red, 1.13, 3.39, 0.49, 0.2, 0.3, 0.18, 8)
    warning.box('#491d23', 1.13, 3.18, 0.49, 0.34, 0.08, 0.12)
    const alarm = warning.finish(false)
    root.add(alarm)

    const done = new Cut(press)
    done.surface = tile.interlock
    done.post('#b8efe0', 1.13, 3.39, 0.49, 0.2, 0.3, 0.18, 8)
    done.box('#345c57', 1.13, 3.18, 0.49, 0.34, 0.08, 0.12)
    const clear = done.finish(false)
    clear.visible = false
    root.add(clear)

    // A large, weighted wheel turns in its own cut. The off-centre crank and
    // three spokes make the whole travel readable while the share is held.
    const hand = new Cut(press)
    hand.surface = tile.armour
    hand.at([0, 0, 0], 0, () => {
      hand.lathe(
        (_, i) => [iron, brass, '#d19b42', '#765126', iron][i]!,
        [
          [-0.055, 0.43, 0.43],
          [-0.038, 0.54, 0.54],
          [0.028, 0.54, 0.54],
          [0.062, 0.45, 0.45],
          [-0.055, 0.43, 0.43],
        ],
        16,
        false,
      )
      for (let i = 0; i < 3; i++)
        hand.at([0, 0, 0], 0, () => hand.beam(brass, [-0.43, 0, 0], [0.43, 0, 0], 0.065, 0.05), 1, (i * 2 * PI) / 3, PI / 2)
      hand.post(iron, 0, 0, 0, 0.12, 0.16, 0.12, 8)
      hand.at([0.43, 0, 0], 0, () => hand.post(bone, 0, 0, 0, 0.1, 0.18, 0.08, 8), 1, 0, PI / 2)
    }, 1, 0, PI / 2)
    const wheel = hand.finish(false)
    wheel.position.set(0.82, 1.48, 0.72)
    root.add(wheel)

    const asset = instance(root, { on: 1, hold: 1, dead: 1 }, (clip, t) => {
      const share = clip === 'dead' ? 1 : clip === 'hold' ? clamp(t) : 0
      wheel.rotation.z = -PI * 2.8 * share
      alarm.visible = clip !== 'dead'
      clear.visible = clip === 'dead'
    })
    asset.setPose('on', 0)
    return asset
  },
  (clip) => (clip === 'dead' ? [] : [[1.13, 3.39, 0.49, -0.9]]),
)
