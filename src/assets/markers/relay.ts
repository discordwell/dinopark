import { LatheGeometry, Vector2 } from 'three'
import { cream, foot, iron, mint, ochre, sea, steel, structure, type Vec } from '../kit/buildings.ts'
import { diffuser, switchPower } from '../kit/props.ts'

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
    [.70,10.17],[.67,10.27],[.56,10.35],[.01,10.35]]
  diffuser(b,new LatheGeometry(rings.map(([rad,y])=>new Vector2(rad,y)),16),'#385457','#45ff91')
  for (const x of [-.48,.48]) for (const z of [-.48,.48])
    b.bar(steel,[x,9.04,z],[x,10.34,z],.038,.038,6)
  b.bar(steel,[0,10.33,0],[0,10.44,0],.83,.84,12)
  b.bar(mint,[0,10.44,0],[0,10.67,0],.84,.35,12)
  b.bar(cream,[0,10.67,0],[0,10.76,0],.30,.16,12)
  b.bar(steel,[0,10.75,0],[0,11.2,0],.088,.024,8)
},switchPower,{dead:1,on:1})
