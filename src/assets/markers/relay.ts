import { CylinderGeometry, LatheGeometry, MeshStandardMaterial, Vector2 } from 'three'
import { cream, foot, iron, mint, ochre, sea, steel, structure, type Vec } from '../kit/buildings.ts'
import { diffuser, headGlow, lightPool, switchPower } from '../kit/props.ts'
import { part } from '../kit/forms.ts'

export const relayBeacon = structure('marker.relay', b => {
  // The breaker cabinet sits between the feet. Bracing starts above its handle and status lamp.
  for (const x of [-1,1]) for (const z of [-1,1]) {
    b.course(foot,[x*.95,.15,z*.95],[.50,.30,.50],.065)
    b.bar(steel,[x*.95,.30,z*.95],[x*.63,3.72,z*.63],.111,.084)
    b.bar(sea,[x*.63,3.72,z*.63],[x*.31,8.66,z*.31],.085,.055)
    b.bar(cream,[x*.71,2.65,z*.71],[x*.68,3.01,z*.68],.105,.099)
  }
  const levels = [[2.75,.72],[4.64,.57],[6.55,.45],[8.64,.32]] as const
  for (let i=0; i<levels.length; i++) {
    const [y,r]=levels[i]!
    const corners: Vec[] = [[-r,y,-r],[r,y,-r],[r,y,r],[-r,y,r]]
    for (let j=0;j<4;j++) {
      const a=corners[j]!, end=corners[(j+1)%4]!
      b.bar(i===0 ? ochre : mint,a,end,.052,.052,6)
      const next=levels[i+1]
      if (next) {
        const low = i%2 ? end : a, high = i%2 ? a : end
        b.bar(steel,low,[Math.sign(high[0])*next[1],next[0],Math.sign(high[2])*next[1]],.047,.047,6)
      }
    }
  }
  b.bar(steel,[0,8.58,0],[0,8.78,0],.53,.96,12)
  b.bar(cream,[0,8.78,0],[0,8.91,0],.96,.96,12)
  b.bar(iron,[0,8.91,0],[0,9.08,0],.76,.63,12)
  // Turning the whole Fresnel profile gives each ring an angled shoulder to pick up the rain light.
  const rings = [[.01,9.07],[.61,9.07],[.71,9.23],[.69,9.31],[.60,9.35],
    [.73,9.53],[.70,9.62],[.61,9.66],[.73,9.87],[.70,9.96],[.60,10],
    [.70,10.17],[.67,10.27],[.56,10.35],[.01,10.35]] as const
  const on = diffuser(b,new LatheGeometry(rings.map(([rad,y])=>new Vector2(rad*.72,y)),16),
    '#9d99bf','#b978ff')
  headGlow(on,[0,9.76,0],8.8,8.8,'#a44bff')
  lightPool(on,4.6,5.1,'#b688ff')
  // Eight glazed lights stand outside the optic. A narrow service gallery circles their sills.
  const panes = new MeshStandardMaterial({color:'#a6d9d3', roughness:.17,
    metalness:.18, transparent:true, opacity:.25, depthWrite:false})
  part(b.g,panes,new CylinderGeometry(.66,.66,1.27,8,1,true),'#ffffff',[0,9.71,0])
  for (let i=0;i<8;i++) {
    const angle = i*Math.PI/4, next = (i+1)*Math.PI/4
    const x = Math.sin(angle), z = Math.cos(angle)
    b.bar(steel,[.66*x,9.05,.66*z],[.66*x,10.35,.66*z],.048,.048,6)
    b.bar(steel,[1.04*x,8.85,1.04*z],[1.04*x,9.36,1.04*z],.035,.035,6)
    b.bar(cream,[1.04*x,9.36,1.04*z],[1.04*Math.sin(next),9.36,1.04*Math.cos(next)],.037,.037,6)
  }
  b.bar(steel,[0,8.79,0],[0,8.87,0],1.10,1.10,16)
  // A diamond roof with a pale border and a dipole against the sky.
  // The lantern starts at 9.07 m, above the highest areca fronds.
  b.box(cream,[0,10.39,0],[1.67,.12,1.67]).rotation.y=Math.PI/4
  b.box('#6545a2',[0,10.49,0],[1.50,.10,1.50]).rotation.y=Math.PI/4
  b.bar(iron,[0,10.54,0],[0,10.92,0],.13,.077,8)
  b.bar(cream,[-.77,10.87,0],[.77,10.87,0],.065,.065,6)
  for (const x of [-.75,.75]) b.bar(iron,[x,10.63,0],[x,11.20,0],.054,.037,6)
},switchPower,{dead:1,on:1})
