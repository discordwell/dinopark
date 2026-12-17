import * as T from 'three'
import { rigidAsset } from '../kit/fx.ts'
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
  const flame=ember(g)
  flame.name='ember'
  const hot=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const smoke=new T.MeshStandardMaterial({vertexColors:true,transparent:true,opacity:.29,depthWrite:false})
  rod(flame,hot,'#ff8f36',[0,0,-.014],[-.015,.012,-.147],.027,.003,12)
  rod(flame,hot,'#fff7c2',[0,0,-.018],[.011,.005,-.105],.020,.002,12)
  for(let i=0;i<19;i++) {
    const a=i*2.40, r=.021+.013*(i%4), z=-.072-(i%7)*.032
    const p:Vec=[Math.cos(a)*r, Math.sin(a)*r,z]
    rod(flame,hot,i%3?'#ffad54':'#fff9c9',p,[p[0]*1.09,p[1]*1.09,z-.012-i%3*.006],.0028,.0014,5)
  }
  for(let i=0;i<6;i++) {
    const r=.014+i*.004
    oval(flame,smoke,'#9d9896',[-.01-.004*i*i,.012+.009*i,-.12-.033*i],[r,r*.71,r*1.7],8)
  }
  const sleeve=clay()
  rod(g,sleeve,'#883e32',[0,0,.033],[0,0,.001],.0246,.0246,16)
  rod(g,sleeve,'#f3d09a',[0,0,.026],[0,0,.022],.025,.025,16)
  rod(g,sleeve,'#875b45',[0,0,-.151],[0,0,-.160],.024,.022,16)
}, root=>{
  const carrier=new T.Group(), g=root.getObjectByName('tube')!, e=root.getObjectByName('ember')!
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
    e.scale.setScalar(.89+.11*Math.sin(29*t))
  }
})
