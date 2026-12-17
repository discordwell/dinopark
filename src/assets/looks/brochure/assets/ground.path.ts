import { define } from '../definition.ts'
import { Cut, cream, ink, instance, paper, PI, tile } from '../ink.ts'
import { arrow, banner } from '../plates.ts'

function leaflet(m: Cut, x: number, z: number, angle: number, size: number, fold: number) {
  m.at([x, -.004, z], angle, () => {
    m.surface=tile.leaflet
    m.panel(cream, 0, 0, 0, .48, .68)
    m.label(banner, 0, 0, .002, .44, .63,true)
    m.at([-.235,0,.002],fold*.012,()=>{
      m.panel(paper, -.182,0,0,.37,.68)
      m.label(arrow,-.175,.14,.002,.3,.14)
      for (let j=0;j<5;j++) m.panel(ink,-.19,-.034-j*.054,.002,.24,.015)
    })
  }, size,0,-PI/2)
}

// 0 is full paving for squares and scalable strips. Otherwise bits N,E,S,W open
// eight-metre branches on the 24 m cell. The tile's edges share world-space UVs.
export default define('ground.path', (press, variant) => {
  const m = new Cut(press)
  const mask = variant & 15
  const y = m.night && (variant & 16) ? -.01 : 0
  function paving(x: number, z: number, w: number, d: number, color?: string) {
    m.surface = color ? tile.enamel : tile.walk
    m.quad(color ?? paper,[x-w,y,z+d],[x+w,y,z+d],[x+w,y,z-d],[x-w,y,z-d])
  }
  if (!mask) paving(0,0,12,12)
  else {
    paving(0,0,3.5,3.5)
    for (let i=0;i<4;i++) m.at([0,0,0], -i*PI/2, () => {
      const joins = (mask & (1<<i)) !== 0
      if (joins) paving(0,-7.75,3.5,4.25)
      else {
        paving(0,-3.59,3.5,.09,paper)
        paving(0,-3.84,3.5,.16,'#da8856')
      }
      for (const sign of [-1,1]) {
        const side = (mask & (1<<((i+sign+4)%4))) !== 0
        if (joins && side) paving(sign*3.75,-3.75,.25,.25)
        else paving(sign*3.75,-3.75,.25,.25,'#f6ab57')
        if (!joins) continue
        paving(sign*3.59,-8,.09,4,paper)
        for(let j=0;j<8;j++) paving(sign*3.84,-4.5-j,.16,.5,j%4 ? '#da8856' : '#ffbe67')
      }
    })
  }
  m.surface=tile.enamel
  if (m.night && (variant & 16)) {
    leaflet(m,-9.24,-1.73,.39,1.38,.46)
    leaflet(m,-7.18,-.5,-.83,.71,.15)
    leaflet(m,-7.44,.16,1.29,.94,1.3)
    leaflet(m,-3.41,-2.15,2.07,.99,.1)
    leaflet(m,1.11,-7.26,-.41,1.26,.31)
    leaflet(m,-.54,-7.64,.97,1.07,1.04)
  }
  return instance(m.finish(false))
})
