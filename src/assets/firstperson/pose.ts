import * as T from 'three'

export const fpLengths={idle:3.4,walk:1.08,run:.66,aim:1.7,fire:.37,reload:1.64,throw:.93,interact:1.35}
const low=new T.Vector3(.24,-.355,-.54)
const support=new T.Vector3(-.078,.020,-.332)
const magazine=new T.Vector3(0,-.058,-.156)
const removed=new T.Vector3(-.088,-.197,.009)

export function leftAction(clip:string,t:number) {
  const u=T.MathUtils.clamp(t/(fpLengths[clip as keyof typeof fpLengths]??1),0,1)
  return Math.sin(Math.PI*u)**2
}

/** All camera-mounted pieces sample this same carry, even when equipped independently. */
export function carry(node:T.Object3D,clip:string,t:number) {
  const a=t/(fpLengths[clip as keyof typeof fpLengths]??3.4)*2*Math.PI
  const sway=Math.cos(a), bob=Math.cos(2*a)
  node.position.copy(low)
  node.rotation.set(-.42+.010*Math.sin(a),.22,.35,'XYZ')
  if(clip==='idle') node.position.y+=.035
  switch(clip) {
    case 'walk':
      node.position.set(.235+.057*sway,-.357+.014*bob,-.565)
      node.rotation.set(-.34+.028*bob,.70-.13*sway,-.40+.10*sway)
      break
    case 'run':
      node.position.set(.24+.033*sway,-.474+.018*bob,-.59)
      node.rotation.set(.15+.04*bob,1.30+.065*sway,.25+.08*sway,'YXZ')
      break
    case 'aim':
    case 'fire': {
      // Round thirteen: fired from the shoulder low and right, the muzzle along the line; the kick goes back,
      // down and out to the right. It stood on the line at x 0 and kicked up into it, so the frame after a shot
      // (0.3 s, all of it at 4 frames a second) was rifle where the animal shot stood (lane/actors round five).
      const recoil=clip==='fire'?leftAction(clip,t)**2:0
      node.position.set(.20+.03*recoil,-.29-.035*recoil,-.55+.11*recoil)
      node.rotation.set(.03-.05*recoil,.02-.10*recoil,-.12*recoil)
      break
    }
    case 'reload': {
      const lift=leftAction(clip,t)
      node.position.addScaledVector(reloadLift,lift)
      node.rotation.set(-.22+.51*lift,.21+.92*lift,-.08-.54*lift)
      break
    }
    case 'burn':
    case 'throw':
    case 'interact':
      node.position.set(.23,-.32,-.48)
      break
  }
}
const reloadLift=new T.Vector3(-.060,.245,-.074)

export function magazineOffset(out:T.Vector3,clip:string,t:number) {
  return out.copy(removed).multiplyScalar(clip==='reload'?leftAction(clip,t):0)
}
const magTarget=magazine.clone().add(removed).add(new T.Vector3(-.026,-.105,.031))
const flareGrip=new T.Vector3(-.17,-.17,-.52)
const windup=new T.Vector3(-.298,.046,-.316)
const release=new T.Vector3(-.19,.034,-.748)
const follow=new T.Vector3(.048,-.094,-.765)
export const releaseTime=.43
export function throwHand(out:T.Vector3,u:number) {
  if(u<.24) return out.copy(flareGrip).lerp(windup,T.MathUtils.smoothstep(u,0,.24))
  if(u<releaseTime) return out.copy(windup).lerp(release,T.MathUtils.smoothstep(u,.24,releaseTime))
  if(u<.68) return out.copy(release).lerp(follow,T.MathUtils.smoothstep(u,releaseTime,.68))
  return out.copy(follow).lerp(flareGrip,T.MathUtils.smoothstep(u,.68,1))
}
export function leftPosition(out:T.Vector3,carrier:T.Object3D,clip:string,t:number) {
  if(clip==='throw') return throwHand(out,T.MathUtils.clamp(t/fpLengths.throw,0,1))
  if(clip==='burn') return out.copy(flareGrip)
  out.copy(support)
  if(clip==='reload') out.lerp(magTarget,leftAction(clip,t))
  out.applyQuaternion(carrier.quaternion).add(carrier.position)
  if(clip==='interact') out.lerp(panel,leftAction(clip,t))
  return out
}
const panel=new T.Vector3(.085,-.065,-.77)
