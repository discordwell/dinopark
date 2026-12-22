import { Cut, PI, clamp, define, ink, instance, lettering, red, tile } from '../kit.ts'

const cast = '#4b5d59'
const iron = '#263d3f'
const dark = '#10242b'
const zinc = '#87958a'
const brass = '#b17b30'
const bone = '#c5ccb3'

export default define(
  'zone.clear',
  (press) => {
    const body = new Cut(press)
    body.surface = tile.cladding
    body.box(cast, 0, 1.86, -0.12, 3.1, 3.72, 1.2)
    body.surface = tile.armour
    body.box(iron, 0, 0.22, 0.49, 3.16, 0.44, 0.18)
    body.box(iron, 0, 3.7, -0.12, 3.18, 0.22, 1.24)
    body.box(dark, 0, 1.47, 0.55, 2.64, 2.44, 0.12)

    // Cast side cheeks, a belt housing, and the heavy lintel make the object
    // read as a machine before its labels are legible.
    for (const x of [-1.42, 1.42]) {
      body.box(iron, x, 1.88, 0.58, 0.18, 3.42, 0.18)
      body.box(brass, x, 0.54, 0.69, 0.24, 0.18, 0.2)
      body.box(brass, x, 2.86, 0.69, 0.24, 0.14, 0.2)
      body.post(zinc, x, 2.26, 0.7, 0.08, 0.14, 0.08, 8)
    }
    body.box(iron, -1.08, 1.48, 0.72, 0.38, 2.14, 0.19)
    for (const y of [0.78, 1.08, 1.88, 2.18]) body.box(brass, -1.08, y, 0.83, 0.43, 0.06, 0.045)
    body.box(iron, 1.08, 1.48, 0.72, 0.38, 2.14, 0.19)
    body.box(zinc, 1.08, 2.48, 0.83, 0.29, 0.08, 0.05)

    // The fixed part is the gate's two piers and its dark lintel. TOWN GATE
    // sits in the hand-level field, where it remains visible above the wheel.
    body.surface = tile.armour
    body.box(bone, -0.91, 1.46, 0.72, 0.34, 2.16, 0.14)
    body.box(bone, 0.91, 1.46, 0.72, 0.34, 2.16, 0.14)
    body.box(brass, -0.91, 2.62, 0.72, 0.43, 0.12, 0.18)
    body.box(brass, 0.91, 2.62, 0.72, 0.43, 0.12, 0.18)
    body.box(iron, 0, 2.63, 0.72, 2.25, 0.34, 0.16)
    body.surface = tile.interlock
    lettering(body, 'TOWN GATE', 0, 2.4, 0.82, 2.42, 0.45, '#fff0bd', 0.09)

    // A dark status plate receives a shrinking red work bar and a lit word
    // when the machine has completed its throw.
    body.surface = tile.armour
    body.box(dark, 0, 2.05, 0.72, 2.52, 0.38, 0.12)
    const root = body.finish(false)

    const closedCut = new Cut(press)
    closedCut.surface = tile.armour
    for (const s of [-1, 1]) {
      const x = s * 0.52
      closedCut.box('#405552', x, 1.37, 0.79, 0.7, 1.38, 0.1)
      closedCut.box(iron, x, 1.37, 0.85, 0.57, 1.18, 0.035)
      closedCut.beam(zinc, [x - s * 0.24, 0.83, 0.88], [x + s * 0.24, 1.9, 0.88], 0.1, 0.045)
      closedCut.beam(zinc, [x + s * 0.24, 0.83, 0.885], [x - s * 0.24, 1.9, 0.885], 0.1, 0.045)
      closedCut.box(brass, x, 0.86, 0.9, 0.58, 0.07, 0.045)
      closedCut.box(ink, x, 1.89, 0.9, 0.58, 0.06, 0.045)
    }
    closedCut.surface = tile.stop
    closedCut.box(red, 0, 1.38, 0.91, 0.16, 0.34, 0.08)
    const closedGate = closedCut.finish(false)
    root.add(closedGate)

    const openCut = new Cut(press)
    openCut.surface = tile.interlock
    openCut.box('#7fae9d', 0, 1.38, 0.8, 1.48, 1.36, 0.035)
    openCut.surface = tile.armour
    for (const s of [-1, 1]) {
      const x = s * 1.18
      openCut.box('#405552', x, 1.37, 0.79, 0.26, 1.38, 0.1)
      openCut.beam(zinc, [x - s * 0.06, 0.84, 0.88], [x + s * 0.06, 1.9, 0.88], 0.08, 0.045)
      openCut.box(brass, x, 2.08, 0.84, 0.3, 0.08, 0.12)
    }
    const openGate = openCut.finish(false)
    openGate.visible = false
    root.add(openGate)

    const workCut = new Cut(press)
    workCut.surface = tile.stop
    workCut.box(red, 0, 2.05, 0.83, 2.38, 0.3, 0.055)
    const workBar = workCut.finish(false)
    root.add(workBar)

    const restCut = new Cut(press)
    restCut.surface = tile.enamel
    lettering(restCut, 'ALL CLEAR', 0, 2.05, 0.865, 2.18, 0.31, ink, 0.07)
    const restLabel = restCut.finish(false)
    root.add(restLabel)

    const doneCut = new Cut(press)
    doneCut.surface = tile.interlock
    lettering(doneCut, 'ALL CLEAR', 0, 2.05, 0.865, 2.18, 0.31, '#fff0bd', 0.07)
    const doneLabel = doneCut.finish(false)
    doneLabel.visible = false
    root.add(doneLabel)

    // A centred, weighty wheel gives the hand a clear share at every stage.
    const hand = new Cut(press)
    hand.surface = tile.armour
    hand.at([0, 0, 0], 0, () => {
      hand.lathe(
        (_, i) => [iron, brass, '#d19b42', '#765126', iron][i]!,
        [
          [-0.06, 0.48, 0.48],
          [-0.04, 0.59, 0.59],
          [0.03, 0.59, 0.59],
          [0.07, 0.49, 0.49],
          [-0.06, 0.48, 0.48],
        ],
        16,
        false,
      )
      for (let i = 0; i < 3; i++)
        hand.at([0, 0, 0], 0, () => hand.beam(brass, [-0.48, 0, 0], [0.48, 0, 0], 0.075, 0.055), 1, (i * 2 * PI) / 3, PI / 2)
      hand.post(iron, 0, 0, 0, 0.14, 0.18, 0.14, 8)
      hand.at([0.48, 0, 0], 0, () => hand.post(bone, 0, 0, 0, 0.11, 0.2, 0.09, 8), 1, 0, PI / 2)
    }, 1, 0, PI / 2)
    const wheel = hand.finish(false)
    wheel.position.set(0, 1.25, 0.94)
    root.add(wheel)

    const asset = instance(root, { on: 1, hold: 1, dead: 1 }, (clip, t) => {
      const share = clip === 'dead' ? 1 : clip === 'hold' ? clamp(t) : 0
      wheel.rotation.z = -PI * 2.8 * share
      workBar.visible = clip !== 'dead'
      workBar.scale.x = Math.max(0.03, 1 - share)
      restLabel.visible = clip !== 'dead'
      doneLabel.visible = clip === 'dead'
      closedGate.visible = clip !== 'dead'
      openGate.visible = clip === 'dead'
    })
    asset.setPose('on', 0)
    return asset
  },
  (clip) => (clip === 'dead' ? [] : [[0, 2.05, 0.83, -0.9]]),
)
