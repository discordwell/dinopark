import * as T from 'three'
import type { AssetInstance } from '../../../contract/assets.ts'
import { CHOMP } from '../../../core/data/opening.ts'
import type { EntityView } from '../../../contract/view.ts'
import { Cut, loft, type Press } from '../../../assets/looks/brochure/ink.ts'
import { ease } from '../../../assets/looks/brochure/motion.ts'
import { hide } from './hide.ts'
import { jaws } from './skull.ts'

// Keep the skull socket used by stageBite. The massive neck runs forward
// into a shelf of bone at the back of the head, with slack skin under it.
export function bull(root: T.Object3D, press: Press) {
  const skull = root.getObjectByName('skull')!
  const chin = skull.children[0]!
  const trunk = skull.parent!, rig = trunk.parent!
  const counter = trunk.children.find(child => child!==skull)!
  const { head, jaw } = jaws(press,true)
  const m = new Cut(press)
  m.surface = hide
  const umber='#493632', slate='#302e32', mud='#605048'
  loft(m,[[-2.49,3.19,.56,.62],[-1.68,3.26,.92,1.08],[-.81,3.37,1.15,1.33],
    [.08,3.29,1.244,1.49],[.76,3.315,1.22,1.47],[1.29,3.37,1.154,1.38],
    [1.69,3.54,.99,1.23],[1.94,3.76,.88,1.09],[2.49,4.11,.858,1.034],
    [2.86,4.29,.761,.963],[3.22,4.42,.574,.714]],
    (j,i)=>i>=4&&i<=7?mud:i===0||i===11?slate:j===6||j===2?'#392f2d':umber,12)
  for(const s of [-1,1]){
    // Two dark bars set well into the heavy nape.
    for(let i=0;i<2;i++){
      const z=2.18-.54*i
      m.tri('#23232a',[.2*s,5.19-.204*i,z],[.461*s,5.12-.216*i,z-.35],
        [(1+.163*i)*s,3.81-.264*i,z-.18])
    }
    loft(m,[[1.76,3.45,.054,.03,.859*s],[2.24,3.59,.149,.07,.795*s],
      [2.57,3.896,.12,.1,.765*s],[2.94,4.14,.04,.069,.62*s]],'#56423b',7)
    m.lathe(umber,[[2.473,.083,.142,1.057*s,1.38],[2.747,.176,.178,1.011*s,1.431],
      [3.36,.202,.217,.958*s,1.34]],7)
    loft(m,[[1.31,2.579,.082,.103,1.01*s],[1.65,2.619,.127,.15,.966*s],
      [1.979,2.541,.078,.087,.817*s]],slate,6)
    for(const dx of [-.065,.065]){
      m.lathe('#25252a',[[2.218,.011,.01,.78*s+dx,1.98],[2.371,.046,.081,.836*s+dx,2.13],
        [2.62,.062,.066,.801*s+dx,1.936]],5)
    }
  }
  const body=m.finish()
  const tail=new T.Mesh((counter as T.Mesh).geometry,press.stock)
  const support=new T.Group()
  root.add(support)
  support.add(body)
  body.add(head,tail)
  head.scale.set(4.13,4.78,3.99)
  return (e: EntityView, seconds: number, since: number, phase: number, bite?: number) => {
    trunk.visible=false
    support.scale.copy(rig.scale)
    support.quaternion.copy(rig.quaternion)
    support.position.copy(rig.position)
    body.position.copy(trunk.position)
    body.quaternion.copy(trunk.quaternion)
    tail.position.copy(counter.position)
    tail.quaternion.copy(counter.quaternion)
    head.position.copy(skull.position)
    head.quaternion.copy(skull.quaternion)
    const look = e.clip==='idle'||e.clip==='walk'||e.clip==='warn'||e.clip==='run'
    const caught = bite!==undefined && bite>=0
    if (look && !caught && since>.48) {
      const breathing = Math.sin(1.31*seconds + phase)
      const settle = bite===undefined ? 1 : ease(-bite/.32)
      head.position.y -= (.44+trunk.position.y)*settle
      head.rotation.x = T.MathUtils.lerp(skull.rotation.x,.197-trunk.rotation.x+.008*breathing,settle)
      head.rotation.y *= 1-.46*settle
    }
    let gape = look ? .025 : Math.max(.02,chin.rotation.x-.16)
    if (bite!==undefined) {
      const open=ease((bite+.29)/.255)
      const biteDown=ease((bite-.385)/.218)
      const release=ease((bite-.96)/.14)-ease((bite-1.144)/.151)
      gape=.005+.575*open-.425*biteDown+.266*release-.126*ease((bite-1.21)/.19)
      if(bite>2.65) gape+=(.118+.09*Math.cos(seconds*2.52))*ease((bite-2.65)/.54)
    }
    jaw.rotation.x = gape
  }
}

// The grip owns the saddle. Arrest the stride under it, let the beak
// swing below it, then hand the landing back to the kit's death clip.
export function seized(prey: AssetInstance, t: number) {
  const neck = prey.root.getObjectByName('neck')!
  const head = prey.root.getObjectByName('head')!
  const tail = prey.root.getObjectByName('tail')!
  const take = ease((t-.47)/.23)
  const slack = ease((t-.61)/.28)*(1-ease((t-1.13)/.36))
  if(t>.47 && t<1.02) {
    const brake = 1-Math.exp(-11*(t-.47))
    prey.setPose('run',CHOMP.biteSeconds+.47+brake/11)
  }
  if(t<1.02) {
    neck.rotation.x+=.22*(1-take)
    tail.rotation.y*=1-take
  }
  if(slack>0) {
    neck.rotation.x+=slack*(2.27-neck.rotation.x)
    head.rotation.x+=slack*(-.56-head.rotation.x)
    tail.rotation.x-=.43*slack
  }
}
