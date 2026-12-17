import * as T from 'three'
import { groundSpill, halo, rigidAsset } from '../kit/fx.ts'
import { clay, joint, oval, rod, type Vec } from '../kit/forms.ts'
import { carry, fpLengths, leftPosition, releaseTime, throwHand } from './pose.ts'

/** 30 cm reserve flare, with a recessed striker cap and a ribbed ceramic insulator. */
export function flareBody(g:T.Group) {
  const m=clay(), at=(z:number):[number,number,number]=>[0,0,z]
  rod(g,m,'#cf5946',at(.15),at(-.15),.022,.024,14)
  rod(g,m,'#355b60',at(.151),at(.095),.025,.025,14)
  for(const z of [-.066,-.085,-.104]) rod(g,m,'#f2d5a0',at(z),at(z-.009),.025,.025,14)
  rod(g,m,'#fff0bd',at(-.124),at(-.152),.023,.021,12)
}
export function ember(g:T.Group) {
  const e=joint(g,0,0,-.154)
  const hot=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  oval(e,hot,'#fff8fc',[0,0,-.018],[.034,.034,.047],10)
  rod(e,hot,'#fff4f8',[0,0,-.015],[.009,.002,-.238],.032,.002,9)
  // Leave gaps between the red tongues to expose the white-hot core.
  for(let i=0;i<7;i++) {
    const a=i*2.4, x=Math.cos(a), y=Math.sin(a)
    const foot:Vec=[.021*x,.021*y,-.028]
    const tip:Vec=[.046*x,.038*y,-.146-.034*(i%5)]
    rod(e,hot,i%2?'#ff1050':'#ff396a',foot,tip,.015,.001,6)
  }
  halo(e,'#ff074a',.96,[0,0,-.114],[.166,.166,.29])
  // A broad, close halo catches the cuffs without a scene light.
  halo(e,'#ff164f',.50,[0,0,.15],[.38,.34,.32])
  groundSpill(e,'#ff103e',4.5,9,true,false,.66)

  // Staggered jets recycle independently, with one draw for the whole spray.
  const spray=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({toneMapped:false}),64)
  spray.name='spray'
  spray.frustumCulled=false
  for(let i=0;i<spray.count;i++) spray.setColorAt(i,new T.Color(i%3===0?'#fff7e6':i%2?'#ff205a':'#ff818a'))
  e.add(spray)

  const smoke=new T.MeshStandardMaterial({transparent:true,depthWrite:false,opacity:.44,
    emissive:'#c9a8bb',roughness:1})
  smoke.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\ndiffuseColor.a*=smoothstep(.12,1.,dot(normal,normalize(vViewPosition)));')
  }
  const plume=new T.InstancedMesh(new T.SphereGeometry(1,8,5),smoke,9)
  plume.name='smoke'
  plume.frustumCulled=false
  e.add(plume)
  return e
}
export const flare=rigidAsset('fp.flare',{idle:fpLengths.idle,throw:fpLengths.throw,burn:1.1},root=>{
  const g=joint(root)
  g.name='tube'
  flareBody(g)
  const flame=ember(g)
  flame.name='ember'
  const sleeve=clay()
  rod(g,sleeve,'#883e32',[0,0,.033],[0,0,.001],.0246,.0246,16)
  rod(g,sleeve,'#f3d09a',[0,0,.026],[0,0,.022],.025,.025,16)
  rod(g,sleeve,'#875b45',[0,0,-.151],[0,0,-.160],.024,.022,16)
}, root=>{
  const carrier=new T.Group(), g=root.getObjectByName('tube')!, e=root.getObjectByName('ember')!
  const spray=e.getObjectByName('spray') as T.InstancedMesh
  const smoke=e.getObjectByName('smoke') as T.InstancedMesh
  const particle=new T.Object3D(), axis=new T.Vector3(0,0,1), velocity=new T.Vector3()
  return (clip,t)=>{
    const u=T.MathUtils.clamp(t/fpLengths.throw,0,1)
    // The viewer and game use the idle hands while holding a burning flare.
    const heldClip=clip==='burn'?'idle':clip
    carry(carrier,heldClip,t)
    leftPosition(g.position,carrier,heldClip,t)
    g.rotation.set(1.16,-.34,.26)
    if(clip==='throw') {
      if(u<releaseTime) g.rotation.x+=.90*Math.sin(Math.PI*u/releaseTime)
      else {
        throwHand(g.position,releaseTime)
        const flight=(u-releaseTime)/(1-releaseTime)
        g.position.x+=.31*flight
        g.position.z-=3.9*flight
        g.position.y+=.83*Math.sin(Math.PI*flight)
        g.rotation.x+=5.8*flight
      }
    }
    g.translateZ(-.055)
    e.visible=clip!=='idle'
    if(!e.visible) {
      e.scale.setScalar(0)
      return
    }
    const cast=clip==='throw'
    const phase=t/1.1
    e.scale.setScalar((cast?.58:1)*(.96+.055*Math.sin(phase*Math.PI*12)))
    for(let i=0;i<spray.count;i++){
      const age=(phase*(3+i%3)+i*.618034)%1, a=i*2.4
      const spread=.10+.044*(i%6), length=.21+.057*(i%7)
      velocity.set(Math.cos(a)*spread,Math.sin(a)*spread,-length)
      particle.position.copy(velocity).multiplyScalar(age)
      particle.position.z-=.063
      particle.position.y-=age*age*.116
      velocity.y-=.232*age
      particle.quaternion.setFromUnitVectors(axis,velocity.normalize())
      particle.scale.set(.0043,.0043,.014+.006*(i%4)).multiplyScalar(Math.sin(Math.PI*age)**.48)
      particle.updateMatrix()
      spray.setMatrixAt(i,particle.matrix)
    }
    spray.instanceMatrix.needsUpdate=true
    spray.boundingBox=null
    // Lift off the tip in camera space. Steam drifts across the wind after release.
    smoke.position.set(0,0,-.185)
    smoke.quaternion.copy(g.quaternion).invert()
    for(let i=0;i<smoke.count;i++){
      const age=(phase+i/smoke.count)%1
      const r=(.044+.095*age)*Math.sin(Math.PI*age)**.53
      particle.position.set(.14*age+.024*Math.sin(17*age),age*.55,-.13*age)
      particle.rotation.set(.2*i,age,-.4)
      particle.scale.set(r,1.2*r,r)
      particle.updateMatrix()
      smoke.setMatrixAt(i,particle.matrix)
    }
    smoke.instanceMatrix.needsUpdate=true
    smoke.boundingBox=null
  }
})
