import { Cut, define, instance, paper, sides, tile } from '../kit.ts'

// A single concrete pour under the whole crossing. Thin expansion joints
// and the outer inlay sit above it so the view stays quiet at low angles.
export default define('zone.floor',press=>{
  const m=new Cut(press)
  const seam='#768580'
  m.box('#a1a99d',0,.006,0,24,.012,20)
  m.box('#858e84',0,4.94,0,24,.12,20)
  for (let x=-10;x<=10;x+=4) m.box(seam,x,.014,0,.035,.004,20)
  for (let z=-8;z<=8;z+=4) {
    m.box(seam,0,.014,z,24,.004,.035)
    m.box('#637372',0,4.77,z,24,.22,.23)
    for (const s of sides) m.box('#b4beb1',0,4.71,z+s*.15,24,.1,.065)
  }
  for (const s of sides) {
    for (const [off,col,w] of [[0,'#486761',.19],[.21,paper,.06]] as const) {
      m.box(col,(10+off)*s,.02,0,w,.005,16.48)
      m.box(col,0,.02,(8+off)*s,20,.005,w)
    }
    m.box('#465355',s*10,4.46,0,.47,.34,20)
    for (let z=-9;z<=9;z++) m.box(seam,s*10,4.44,z,.52,.42,.087)
  }
  for (const x of [-8,0,8]) for (const z of [-7,0,7]) {
    m.box('#404949',x,4.6,z,3.36,.48,.79)
    m.box('#c6cdc1',x,4.35,z,3.49,.13,.86)
    m.surface=tile.lit
    for (const sign of sides) m.box(paper,x,4.25,z+sign*.18,3.19,.09,.21)
    m.surface=tile.enamel
  }
  return instance(m.finish(false))
},()=>[-8,0,8].flatMap(x=>[-7,0,7].map(z=>[x,3.71,z,11] as const)))
