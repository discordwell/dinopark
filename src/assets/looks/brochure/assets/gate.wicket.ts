import { Cut, PI, clamp, define, ease, ink, instance, numberPlate, paper, sea, sides, tile } from '../kit.ts'

// A rubbed pair of pale uprights and a stepped sill, visible even
// edge-on. The two push bars turn with the leaf. No warning fixture.
export default define('gate.wicket', (press, variant) => {
  const m=new Cut(press)
  const zinc='#b9c8bb', tread='#9c9a7b', rubber='#192b2b'
  m.box(tread,0,.052,0,2,.104,1.55)
  m.disc('#837e62',0,.014,0,1.06,2.74,15,.078)
  for (const s of sides) {
    for (let j=0;j<3;j++) m.box(ink,0,.107,s*(.49+.104*j),1.66,.012,.044)
    m.box(sea,3.76*s,1.5,0,.48,3,.31)
    m.box(ink,2.44*s,2.43,0,2.97,.6,.23)
    for (const y of [.53,1.27,2.01]) m.box(zinc,2.4*s,y,0,2.89,.065,.055)
    m.surface=tile.wicket
    m.box(paper,1.016*s,1.54,0,.33,3.08,.52)
    m.box(rubber,1.016*s,.33,0,.38,.66,.54)
    for (const y of [2.06,2.36]) m.box(sea,1.016*s,y,0,.35,.13,.54)
    m.at([0,2.94,.31*s],s===1?0:PI,()=>numberPlate(m,variant,.93,.93))
    m.surface=tile.enamel
  }
  m.surface=tile.wicket
  m.box('#e4b04c',0,2.657,0,2.44,.29,.56)
  m.box(ink,0,2.94,0,1,1,.56)
  m.shadowShape(c=>c.panel(ink,0,2.57,0,8,.47))
  const root=m.finish()
  const leaf=new Cut(press)
  leaf.surface=tile.wicket
  for (const x of [.065,.47,.87,1.25,1.606]) leaf.box(zinc,x,1.36,0,.074,2.19,.079)
  for (const y of [.34,1.21,2.4]) leaf.box(sea,.83,y,0,1.66,.15,.102)
  leaf.beam(zinc,[.06,.36,0],[1.6,2.4,0],.09)
  leaf.box('#375358',.83,.5,0,1.63,.56,.12)
  for (const s of sides) {
    leaf.box(rubber,1.45,1.21,s*.081,.27,.35,.14)
    leaf.box('#ffbc45',1.15,1.21,s*.18,.88,.092,.085)
  }
  const door=leaf.finish(false)
  root.add(door)
  const bent=new Cut(press)
  bent.surface=tile.wicket
  for (const y of [.33,1.21,2.38]) {
    bent.beam(zinc,[-.84,y,0],[-.65,y*.83,.72],.124)
    bent.beam(zinc,[-.65,y*.83,.72],[-1.42,y*.66,1.67],.124)
  }
  for (const [x,y,z] of [[-.8,2.35,.14],[-.64,2,.7],[-.93,1.78,1.11],[-1.39,1.59,1.67]] as const)
    bent.beam(sea,[x,.16,z],[x,y,z],.081)
  bent.beam('#edb444',[-1.39,.81,1.72],[-.73,.49,1.56],.1)
  bent.surface=tile.enamel
  for (let i=0;i<4;i++) {
    const x=.33*(i%2?1:-1),z=.86+i*.57
    bent.disc(rubber,x,.022,z,.142,.19,6)
    for (const d of [-1,0,1]) bent.tri(rubber,[x-.062,.022,z],[x+.062,.022,z],[x+d*.29,.022,z+.4-.12*Math.abs(d)])
  }
  const fold=bent.finish(false)
  root.add(fold)
  const a=instance(root,{closed:1,open:.6,bent:1},(clip,t)=>{
    fold.visible=clip==='bent'
    door.visible=!fold.visible
    door.position.set(-.83,0,0)
    const swing=root.userData.swing===-1?-1:1
    door.rotation.y=clip==='open'?-swing*1.68*ease(clamp(t/.6)):0
  })
  a.setPose('closed',0)
  if (press.night) root.traverse(o=>{o.frustumCulled=false})
  return a
})
