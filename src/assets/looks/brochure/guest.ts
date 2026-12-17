import * as T from 'three'
import { Cut, blue, brick, cream, glass, gold, ink, instance, lemon, paper, PI, red, sea, tau, type Press } from './ink.ts'

export function guest(press:Press,index:number) {
  const v=index%4,skin=['#f6a469','#a15c40','#ffd099','#c87749'][v]!,
    shirt=[red,lemon,blue,'#f44b7a'][v]!,shorts=[ink,glass,brick,sea][v]!,hair=v===2?'#723822':ink
  const root=new T.Group(),m=new Cut(press)
  m.lathe(shirt,[[.72,.224,.15],[1.14,.249,.17],[1.26,.21,.13],[1.33,.1,.1]],7)
  m.post(paper,0,.84,0,.21,.08,.23,7)
  m.post(skin,0,1.47,0,.165,.42,.202,7)
  m.post(hair,0,1.672,-.026,.209,.204,.158,7)
  for(const s of [-1,1]){
    m.box(ink,s*.076,1.521,.164,.046,.06,.022)
    m.box(hair,s*.172,1.554,-.05,.057,.19,.175)
  }
  if(v===0||v===2){
    m.post(v?cream:gold,0,1.698,.073,v?.37:.255,.054,undefined,10)
    m.post(v?gold:red,0,1.766,0,.21,.166,.156)
  } else if(v===3) m.post(ink,0,1.78,-.119,.123,.142)
  m.box(v===1?red:shorts,0,1.095,-.18,.33,.39,.193)
  m.box(gold,0,1.052,-.284,.2,.094,.03)
  const torso=m.finish()
  root.add(torso)
  const limbs=[-1,1].map(s=>{
    const a=new Cut(press),b=new Cut(press)
    a.post(shirt,0,-.084,0,.098,.23,.105,5)
    a.post(skin,0,-.366,.045,.071,.36,.08,5)
    b.post(shorts,0,-.177,0,.113,.41,.127,6)
    b.post(skin,0,-.53,0,.076,.34,.091,5)
    b.box(paper,0,-.692,.042,.181,.126,.289)
    b.box(ink,0,-.749,.042,.187,.045,.3)
    const arm=a.finish(),leg=b.finish()
    root.add(arm,leg)
    arm.position.set(s*.267,1.188,0)
    leg.position.set(s*.118,.779,0)
    return {s,arm,leg}
  })
  root.scale.setScalar([1.01,.91,1.05,.81][v]!)
  return instance(root,{walk:.92,idle:2},(clip,t)=>{
    const theta=clip==='walk'?Math.sin(tau*t/.92):0
    torso.position.y=.049*Math.abs(theta)
    for(const {s,arm,leg} of limbs){
      leg.rotation.x=s*.55*theta
      arm.rotation.x=-s*.54*theta-.13
      arm.rotation.z=s*.1
    }
    torso.rotation.y=.13*theta
    torso.rotation.z=press.night?PI*.025:0
  })
}
