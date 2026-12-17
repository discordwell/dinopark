import { define } from '../definition.ts'
import { Cut, gold, ink, instance, lemon, paper, red, sea, tile } from '../ink.ts'

export default define('fence.electric', (press) => {
  const m = new Cut(press)
  const post = press.night ? ink : paper
  const rail = press.night ? ink : '#378c86'
  for (const x of [-3.84,3.84]) {
    m.box(post,x,1.96,0,.32,3.92,.5)
    m.box(sea,x,.47,0,.32,.94,.86)
    m.box(gold,x,3.61,0,.32,.29,.65)
    m.box(red,x,3.89,0,.32,.22,.64)
    m.beam(rail,[x,.21,.91],[x,2.43,.18],.18)
  }
  m.box(rail,0,.35,0,7.68,.7,.45)
  m.box(post,0,.76,0,7.68,.16,.5)
  for (const y of [1.33,2.02,2.74]) m.box(rail,0,y,0,7.68,.092,.102)
  m.box(post,0,3.34,0,7.68,.18,.17)
  m.box(gold,0,3.5,0,7.68,.14,.18)
  for (const x of [-2,0,2]) m.box(rail,x,2,0,.063,2.49,.09)
  // Feed wire in porcelain insulators, pennants fixed to the visitor side.
  for (let j=0; j<7; j++) {
    const x = j*1.06-3.18
    m.tri([red,lemon,paper][j%3]!,[x-.48,3.26,.13],[x+.48,3.26,.13],[x,2.38,.31])
  }
  m.box(ink,-3.52,2.88,.26,.61,.94,.26)
  const root = m.finish()
  const lamp = new Cut(press)
  lamp.surface = tile.lit
  lamp.panel(lemon,-3.52,2.99,.4,.43,.4)
  const indicator = lamp.finish(false)
  root.add(indicator)
  indicator.visible = !press.night
  return instance(root,{on:1,dead:1}, clip => { indicator.visible = clip==='on' })
})
