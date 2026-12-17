import * as T from 'three'
import { rigidAsset } from '../kit/fx.ts'
import { clay, joint, oval, rod } from '../kit/forms.ts'
import { carry, fpLengths, leftPosition } from './pose.ts'

/** 30 cm reserve flare, with a recessed striker cap and a ribbed ceramic insulator. */
export function flareBody(g:T.Group) {
  const m=clay(), at=(z:number):[number,number,number]=>[0,0,z]
  rod(g,m,'#cf5946',at(.15),at(-.15),.022,.024,14)
  rod(g,m,'#355b60',at(.151),at(.095),.025,.025,14)
  for(const z of [-.066,-.085,-.104]) rod(g,m,'#f2d5a0',at(z),at(z-.009),.025,.025,14)
  rod(g,m,'#fff0bd',at(-.124),at(-.152),.023,.021,12)
}
export function ember(g:T.Group) {
  const m=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const e=joint(g,0,0,-.154)
  oval(e,m,'#ff553d',[0,0,-.024],[.025,.025,.049])
  oval(e,m,'#fff6b9',[0,.005,-.045],[.015,.017,.042])
  const light=new T.PointLight('#ff4936',3,4)
  e.add(light)
  return e
}
export const flare=rigidAsset('fp.flare',{idle:fpLengths.idle,throw:fpLengths.throw,burn:1.1},root=>{
  const g=joint(root)
  g.name='tube'
  flareBody(g)
  ember(g).name='ember'
}, root=>{
  const carrier=new T.Group(), g=root.getObjectByName('tube')!, e=root.getObjectByName('ember')!
  return (clip,t)=>{
    carry(carrier,clip,t)
    leftPosition(g.position,carrier,clip,t)
    g.rotation.set(1.04,-.39,.27)
    g.translateZ(-.066)
    const u=T.MathUtils.clamp(t/fpLengths.throw,0,1)
    if(clip==='throw' && u>.40) {
      const flight=(u-.40)/.60
      g.position.z-=2.4*flight
      g.position.y+=.60*Math.sin(Math.PI*flight)
      g.rotation.x+=5*flight
    }
    e.visible=clip!=='idle'
    e.scale.setScalar(.89+.11*Math.sin(29*t))
  }
})
