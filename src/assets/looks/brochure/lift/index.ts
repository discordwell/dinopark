/** R402: the pieces of the high land's lift as the frame has them (core/view/liftView.ts), and whose hand they are drawn by. */
import { Group } from 'three'
import { swayOf } from '../../../../core/breach/cabin.ts'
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
  return instance(root, { on: 1, open: 1, dead: 1, hold: 1 }, (clip, t) => { const { across, along } = swayOf(clip, t); hangs.rotation.set(along, 0, across) })
})

/** What his hand moves of them: variant 0 the brake's lever, 1 the crank; `hold` turns it, by radians. */
const liftHandle: LitDef = define('line.handle', (press, variant) => {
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
