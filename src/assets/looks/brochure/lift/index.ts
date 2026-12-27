/** R402: the pieces of the high land's lift as the frame has them (core/view/liftView.ts), and whose hand they are drawn by. */
import { Group } from 'three'
import { swayOf } from '../../../../core/geom/sway.ts'
import { CABLE } from '../../../../core/data/ownNight.ts'
import { define } from '../definition.ts'
import { shaftSky } from '../halls/a-common.ts'
import { Cut, instance } from '../ink.ts'
import type { LitDef } from '../lights.ts'
import { handA } from './a.ts'
import { plain } from './plain.ts'
import type { LiftHand } from './seam.ts'

export { plain }
export const hand: LiftHand = handA

/** Its fittings, hung from the cable as its cabin is and swinging with it: the same clip and the same clock. Variant 1: its lamp burns. */
const liftWorks: LitDef = define('line.works', (press, variant) => {
  const root = new Group(), hangs = new Group(), m = new Cut(press)
  hand.works(m, variant === 1)
  const drawn = m.finish()
  drawn.position.y = -CABLE.hangM
  hangs.add(drawn)
  hangs.position.y = CABLE.hangM
  root.add(hangs)
  return instance(root, { on: 1, open: 1, board: 1, dead: 1, hold: 1 }, (clip, t) => { const { across, along } = swayOf(clip, t); hangs.rotation.set(along, 0, across) })
})

/**
 * 629: the two straps that hold the crank's arm folded down along its housing, one over the arm and one over its grip, about the crank's hub as the crank is; each its two ends and the band across with its buckle, which falls open
 * from the one end of it.
 */
function straps(press: ConstructorParameters<typeof Cut>[0]): { readonly root: Group; readonly bands: readonly Group[] } {
  const root = new Group(), LEATHER = '#c07a3c', DARK = '#7d4a22', BRASS = '#f0c05a', HALF = 0.135
  const bands = ([[-0.13, -0.075], [-0.3, -0.245]] as const).map(([y, z]) => {
    const ends = new Cut(press), band = new Cut(press), g = new Group()
    for (const s of [-1, 1]) ends.box(DARK, s * HALF, y, (z + 0.06) / 2, 0.018, 0.06, 0.06 - z)
    band.box(LEATHER, HALF, 0, 0, HALF * 2 + 0.02, 0.062, 0.016)
    band.box(BRASS, HALF * 1.3, 0, -0.012, 0.075, 0.09, 0.014)
    band.box(DARK, HALF * 1.3, 0, -0.021, 0.04, 0.05, 0.006)
    root.add(ends.finish())
    g.add(band.finish())
    g.position.set(-HALF, y, z)
    root.add(g)
    return g
  })
  return { root, bands }
}

/** What his hand moves of them: variant 0 the brake's lever, 1 the crank; `hold` turns it, by radians. Variant 2 the straps round the crank, by how far they are open. */
const liftHandle: LitDef = define('line.handle', (press, variant) => {
  if (variant === 2) {
    const { root, bands } = straps(press)
    return instance(root, { hold: 1 }, (_clip, t) => bands.forEach((g) => { g.rotation.z = -1.5 * Math.min(1, Math.max(0, t)) }))
  }
  const root = new Group(), turns = new Group(), m = new Cut(press)
  if (variant === 1) hand.crank(m)
  else hand.brake(m)
  turns.add(m.finish())
  root.add(turns)
  return instance(root, { hold: 1 }, (_clip, t) => { if (variant === 1) turns.rotation.z = -t; else turns.rotation.x = t })
})

/** The shaft from the ground to the hall's ceiling, by its length in centimetres. */
const liftWell: LitDef = define('line.well', (press, variant) => {
  const m = new Cut(press)
  hand.well(m, variant / 100)
  shaftSky(m, -0.03)
  return instance(m.finish(false))
})

/** The gate of the stair to its first station, turned about its hinge. */
const liftGate: LitDef = define('line.gate', (press) => {
  const root = new Group(), leaf = new Group(), m = new Cut(press)
  hand.gate(m)
  leaf.add(m.finish())
  root.add(leaf)
  return instance(root, { hold: 1 }, (_clip, t) => { leaf.rotation.y = t })
})
/** What has hold of the edge of its cabin. */
const liftClaws: LitDef = define('line.claws', (press, variant) => {
  const m = new Cut(press)
  hand.claws(m, variant)
  return instance(m.finish(false))
})

export const liftAssets: readonly LitDef[] = [liftWorks, liftHandle, liftGate, liftClaws, liftWell]
