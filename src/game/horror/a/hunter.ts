import * as T from 'three'
import { Cut, loft, type Press } from '../../../assets/looks/brochure/ink.ts'
import { ease } from '../../../assets/looks/brochure/motion.ts'
import type { EntityView } from '../../../contract/view.ts'
import { hide, wound } from './hide.ts'
import { jaws } from './skull.ts'

function carcass(press: Press, frill: boolean) {
  const m = new Cut(press), t = new Cut(press), n = new Cut(press)
  t.surface = n.surface = m.surface = hide
  const back = '#29363d', belly = '#594f41', flank = frill ? '#623f2a' : '#294b58'
  const stripe = frill ? '#764030' : '#8b815c'
  loft(m,[[-.5,.06,.123,.143],[-.26,.047,.22,.231],[0,.016,.277,.286],
    [.167,.003,.292,.274],[.335,-.03,.277,.298],[.48,-.036,.256,.309],
    [.573,.008,.238,.255],[.665,.043,.147,.19]],
    (j,i)=>i===0||i===11?back:i===4||i===7?'#35383a':i===5||i===6?belly:
      (i===2||i===9)&&j!==2?stripe:flank,12)
  // Elbows are tucked behind the breast. The weight of the wrist
  // folds the three flexors back under it.
  for(const s of [-1,1]){
    m.lathe(flank,[[-.247,.047,.067,.314*s,.29],[-.156,.07,.105,.295*s,.349],
      [-.01,.084,.122,.246*s,.444],[.091,.054,.084,.184*s,.465]],7)
    loft(m,[[.235,-.223,.036,.035,.3*s],[.338,-.228,.064,.071,.316*s],
      [.53,-.204,.052,.051,.291*s],[.601,-.232,.039,.049,.263*s]],'#404446',7)
    for(let i=-1;i<=1;i++){
      const x=(.261+.031*i)*s, y=-.39+.037*i
      m.lathe((_,b)=>b===0?'#121418':back,[[y,.003,.004,x*.94,.51+i*.03],
        [y+.014,.012,.027,x,.581+i*.021],[-.296,.018,.032,x,.603],[-.203,.014,.03,.263*s,.565]],5)
    }
  }
  loft(t,[[-1.91,-.094,.008,.016,.185],[-1.63,-.087,.034,.033,.116],[-1.16,-.044,.052,.061,.012],
    [-.803,-.018,.081,.083],[-.389,-.009,.127,.141],[-.124,0,.172,.186],[.137,0,.209,.214]],
    (j,i)=> i===1||i===6 ? j>2?stripe:flank:i===0||i===7?back:flank)
  // Neck is aimed from the breast to a stabilised occiput.
  loft(n,[[-.101,0,.204,.211],[.066,-.013,.198,.224],[.24,-.013,.167,.194],
    [.443,.011,.159,.188],[.605,.003,.14,.157]],
    (_,i)=>i===0||i===9?back:i===2||i===7?stripe:i===4||i===5?belly:flank,10)
  for(let i=0;i<5;i++){
    const z=.41-i*.074
    loft(n,[[z-.215,.222,.003,.003],[z-.101,.191,.055,.045],[z+.036,.128,.043,.024]],
      i<2?'#632e28':back,5)
  }
  const cut = new Cut(press)
  cut.surface = wound
  cut.lathe('#64171a',[[-.241,.005,.004,.338,.398],[-.133,.036,.03,.348,.411],
    [-.014,.051,.085,.293,.46],[.062,.018,.034,.253,.467]],6)
  cut.tri('#541015',[.305,.002,.519],[.28,.064,.5],[.199,.105,.63])
  cut.tri('#381319',[.34,-.068,.457],[.31,.021,.506],[.266,-.17,.55])
  return { rib: m.finish(), neck: n.finish(), tail: t.finish(), tear: cut.finish() }
}

export function hunter(root: T.Object3D, press: Press, frill: boolean) {
  const skull = root.getObjectByName('skull')!
  const trunk = skull.parent!, balance = trunk.parent!
  const mandible = root.getObjectByName('mandible')!
  const oldTail = root.getObjectByName('tail')!
  const { head, jaw } = jaws(press,false,frill)
  const { rib, neck, tail, tear } = carcass(press,frill)
  const hips = new T.Group()
  hips.add(rib, neck, tail, head)
  rib.add(tear)
  balance.parent!.add(hips)
  const up = new T.Vector3(0,0,1), aim = new T.Vector3()
  const rot = new T.Euler()
  const q = new T.Quaternion()
  const clamp = T.MathUtils.clamp
  return (e: EntityView, seconds: number, since: number, phase: number, bite?: number) => {
    trunk.visible = false
    hips.position.copy(balance.position)
    hips.quaternion.copy(balance.quaternion)
    const clip = e.clip
    const launch = clip==='leap'
    const eating = clip==='eat' || clip==='mourn'
    const attack = clip==='attack'
    const hold = e.key==='opening:raptor' && !launch && clip!=='run'
    const down = ease(Math.abs(balance.rotation.z)/1.34)
    // A staged grip needs the exact shoulder, muzzle and tail transforms
    // the kit measured. Follow those same joints as the animal falls.
    const staged = bite!==undefined || e.key==='opening:small' ||
      clip?.startsWith('save') || clip?.startsWith('struggle') ||
      clip?.startsWith('stun') || root.userData.struggleSeconds!==undefined
    const follow = staged ? 1 : down
    const hurt = Math.max(0, 1-since/.49)
    const kick = hurt>0 ? Math.sin(Math.PI*Math.sqrt(1-hurt)) : 0
    const jerk = ease((.113-since)/.091)
    const idle = clip==='idle' || clip==='watch' || clip==='wait'
    const slow = Math.sin(seconds*2.21+phase)
    const coil = attack ? ease(1-e.clipTime/.92) : 0
    const walk = clip==='walk' || clip==='run' || clip==='limp' || clip==='limpRun'
    const turn = rot.setFromQuaternion(q.copy(trunk.quaternion).multiply(skull.quaternion),'YXZ').y
    const searching = idle || walk || eating || clip==='lookBack' || clip==='giveUp'
    const track = searching ? clamp(turn,-1.39,1.39) : 0
    const wary = !walk && !launch && !eating && down<1
    const side = phase<3 ? -1 : 1
    const listen = (seconds+phase)%4.26
    const glance = ease((listen-1.6)/.098) - ease((listen-2.31)/.29)
    // It studies you with one eye. Only line up both jaws on the spring.
    const sight = attack ? .59 : .46
    const uncoil = launch ? ease((e.clipTime-.496)/.129) : 0
    const cant = (wary ? (hold ? .42-.174*glance : side*sight) : side*.59*uncoil) * (1-follow)
    const p = trunk.position
    rib.position.copy(p)
    const lean = (eating ? .56 : launch ? -.12 : .04+.081*coil)*(1-down)
    rib.rotation.set(lean+.056*kick, .4*trunk.rotation.y+.23*track-cant*.64,
      .77*trunk.rotation.z-.251*kick,'YXZ')
    rib.quaternion.slerp(trunk.quaternion,follow)
    tear.visible = since<1.1 || !!root.userData.woundSide
    tear.scale.x = root.userData.woundSide===1 ? 1 : -1

    const lift = hold ? 1.606-.05*coil : attack ? 1.456-.256*coil :
      eating ? .281+.052*slow : launch ? p.y+.341+.147*uncoil : walk ? 1.24 : 1.32
    const y = lift+.009*slow+.079*jerk-.215*kick
    const gaze = track + cant + .81*kick
    const reach = hold ? .902 : 1.024
    head.position.set(.42*Math.sin(track)-.305*cant+.126*kick, y, p.z+reach-.173*Math.abs(track)-.145*jerk)
    head.position.lerp(aim.copy(skull.position).applyQuaternion(trunk.quaternion).add(p),follow)
    head.rotation.set((eating?.151:hold?.032:-.026)-.11*jerk+.119*kick, gaze,
      -.053-.34*kick+.04*track,'YXZ')
    head.quaternion.slerp(q,follow)
    head.scale.setScalar(frill ? 1 : 1.08)
    jaw.rotation.x = (launch ? .65*ease((.64-e.clipTime)/.18) : eating ? .17+.12*slow :
      .004+.009*(slow+1))*(1-down)+.175*down+.148*kick
    if (staged) jaw.rotation.x = clamp(mandible.rotation.x-.09, .008,.68)
    neck.position.set(0,.021,.505).applyQuaternion(rib.quaternion).add(p)
    aim.subVectors(head.position,neck.position)
    neck.scale.z=aim.length()/.574
    neck.quaternion.setFromUnitVectors(up,aim.normalize())
    tail.position.set(0,.041,-.315).applyQuaternion(rib.quaternion).add(p)
    tail.rotation.set(-.013+.064*oldTail.rotation.x-.21*(attack?1:uncoil),
      .51*oldTail.rotation.y + .25*Math.sin(seconds*1.52+phase)*(1-down) - cant*1.56 - .46*kick,0,'YXZ')
    if(follow>0) {
      q.copy(trunk.quaternion).multiply(oldTail.quaternion)
      tail.quaternion.slerp(q,follow)
    }
  }
}
