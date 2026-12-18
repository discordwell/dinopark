import { Cut, define, instance, gold, ink, paper, PI, tile, arc } from '../kit.ts'

// Same brass hoop and two panes as the battery lamp in the station.
// Roll the cage onto its rim. The warm spill comes from the glass.
export default define(
  'prop.handlamp',
  (press) => {
    const m = new Cut(press)
    m.at(
      [-0.09, 0.182, 0],
      0,
      () => {
        m.surface = tile.leaflet
        m.post(ink, 0, -0.218, 0, 0.18, 0.15, 0.176)
        m.post(gold, 0, -0.175, 0, 0.19, 0.042)
        m.post(ink, 0, 0.194, 0, 0.181, 0.108)
        m.post(gold, 0, 0.222, 0, 0.184, 0.041)
        for (const s of [-1, 1]) m.beam(paper, [0, 0.23, 0.118 * s], [0, 0.45, 0.118 * s], 0.037)
        m.box(gold, 0, 0.452, 0, 0.044, 0.039, 0.266)
        for (let i = 0; i < 6; i++) {
          const [x, z] = arc(i, 6)
          m.box(ink, 0.143 * x, 0, 0.143 * z, 0.029, 0.321, 0.031)
        }
        m.surface = tile.lit
        m.post('#ffce78', 0, 0, 0, 0.129, 0.324)
        m.post(paper, 0, 0, 0, 0.133, 0.176)
      },
      1,
      -PI / 2,
    )
    return instance(m.finish(false))
  },
  () => [[-0.09, 0.182, 0, 1.45, undefined, 'torch']],
)
