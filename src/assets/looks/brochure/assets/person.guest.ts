import * as T from 'three'
import { define } from '../definition.ts'
import { Cut, blue, cream, gold, ink, instance, lemon, paper, PI, red, tau, tile } from '../ink.ts'

export default define('person.guest', (press, variant) => {
  const v = Math.abs(variant % 4)
  const skin = ['#fcac71','#98583f','#ffd099','#c87749'][v]!
  const shirt = [red,lemon,blue,'#e83983'][v]!
  const hair = v===2 ? '#723822' : ink
  const root = new T.Group(), figure = new T.Group()
  root.add(figure)
  const m = new Cut(press)
  m.lathe(shirt,[[.72,.22,.15],[1.15,.26,.17],[1.29,.21,.14]],6)
  m.post(skin,0,1.46,0,.17,.43,.194,6)
  m.post(hair,0,1.66,-.026,.196,.2,.158,6)
  for (const s of [-1,1]) {
    m.panel(ink,s*.071,1.51,.16,.046,.059)
    m.box(shirt,s*.241,1.16,0,.15,.19,.24)
  }
  if (v!==1) {
    m.post(v===2 ? cream : paper,0,1.7,.011,v===2 ? .32 : .26,.076,undefined,8)
    m.post([red,ink,gold,blue][v]!,0,1.79,0,.207,.165,.16,6)
  } else m.post(ink,0,1.77,-.109,.11,.164,.09,6)
  m.box(v===1 ? red : ink,0,1.062,-.139,.32,.38,.127)
  m.box(shirt,0,1.09,-.205,.24,.189,.02)
  const torso=m.finish()
  torso.name='shirt'+v
  figure.add(torso)
  const a = new Cut(press), b = new Cut(press)
  a.surface = b.surface = tile.skin
  a.box(skin,0,-.275,.012,.137,.51,.148)
  b.box(skin,0,-.525,0,.146,.33,.152)
  b.surface = tile.enamel
  b.box(ink,0,-.18,0,.204,.42,.26)
  b.box(paper,0,-.699,.041,.181,.151,.283)
  const armPart=a.finish(), legPart=b.finish()
  const limbs = [-1,1].map(s=>{
    const arm=s===1 ? armPart : armPart.clone(), leg=s===1 ? legPart : legPart.clone()
    arm.name='arm'
    leg.name='leg'
    arm.userData.skin = leg.userData.skin = parseInt(skin.slice(1),16)
    figure.add(arm,leg)
    arm.position.set(s*.246,1.17,0)
    leg.position.set(s*.118,.779,0)
    return {s,arm,leg}
  })
  figure.scale.set(1,.907,.89)
  return instance(root,{ idle:2, walk:.92, run:.58, death:1, wave:1.4, panic:.62 }, (clip,t)=>{
    const running = clip==='run'||clip==='panic'
    const walking = running||clip==='walk'
    const stride = walking ? Math.sin(tau*t/(running ? .58 : .92)) : 0
    const fall = clip==='death' ? Math.min(1,Math.max(0,t)) : 0
    figure.rotation.x = fall*PI*.5 + (running ? .14 : 0)
    figure.position.y = fall*.22
    torso.position.y = -.06*stride*stride
    torso.rotation.y = .14*stride
    torso.rotation.z = press.night ? .049 : .018*Math.sin(PI*t)
    for(const {s,arm,leg} of limbs) {
      leg.rotation.x = s*(running ? .76 : .44)*stride
      leg.position.y = .78 - .063*stride*stride
      arm.rotation.x = -s*(running ? .94 : .54)*stride-.13
      const raised = clip==='panic'||(clip==='wave'&&s>0)
      arm.rotation.z=s*(raised ? 2.49+.37*Math.sin(tau*t/(clip==='wave' ? .7 : .31)) : .09)
    }
  })
})
