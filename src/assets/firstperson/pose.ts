import * as T from 'three'

export const fpLengths={idle:3.4,walk:1.08,run:.66,aim:1.7,fire:.37,reload:1.64,throw:.93,interact:1.35}
export const rightGrip=new T.Vector3(.19,-.238,-.415)
export const leftGrip=new T.Vector3(.115,-.218,-.703)
const forward=new T.Vector3(-.10,.035,-1).normalize()

/** Each separately equipped piece evaluates the same camera-local grip transform. */
export function carry(node:T.Object3D,clip:string,t:number) {
  const time=clip in fpLengths ? t/fpLengths[clip as keyof typeof fpLengths] : t/3.4
  const a=time*2*Math.PI, run=Number(clip==='run'),walk=Number(clip==='walk')
  const aim=Number(clip==='aim'), reload=clip==='reload'?Math.sin(Math.PI*T.MathUtils.clamp(time,0,1))**2:0
  const kick=clip==='fire'?Math.sin(Math.PI*T.MathUtils.clamp(time,0,1))**4:0
  node.position.copy(rightGrip)
  node.position.x+=.006*Math.sin(a)+(.023*walk+.05*run)*Math.cos(a)-.19*aim
  node.position.y+=.005*Math.sin(a+.5)+(.017*walk+.035*run)*Math.cos(2*a)+.077*aim+.014*kick-.035*run
  node.position.z-=.14*aim
  node.position.z+=.087*kick+.035*reload
  node.rotation.set(.031+.017*Math.cos(a)+.24*kick-.18*run+.28*reload, .095*(1-aim)+.32*run+.053*walk*Math.cos(a),-.04+.080*walk*Math.cos(a)-.58*reload+.15*run)
}
export const leftSocket=leftGrip.clone().sub(rightGrip)
// Measured in carrier-local coordinates. The carbine and left palm share this socket.
leftSocket.x+=.029
export function leftAction(clip:string,t:number) {
  const u=T.MathUtils.clamp(t/(fpLengths[clip as keyof typeof fpLengths]??1),0,1)
  return Math.sin(Math.PI*u)**2
}
export function leftPosition(out:T.Vector3,carrier:T.Object3D,clip:string,t:number) {
  out.copy(leftSocket).applyQuaternion(carrier.quaternion).add(carrier.position)
  const a=leftAction(clip,t)
  if(clip==='interact') out.addScaledVector(forward,.18*a).addScaledVector(up,.235*a)
  if(clip==='reload') {out.x+=.085*a; out.y-=.125*a; out.z+=.26*a}
  if(clip==='throw') {
    out.x-=.35*a
    out.y+=.33*a
    out.z-=.14*a
  }
  return out
}
const up=new T.Vector3(0,1,0)
