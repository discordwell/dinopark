import { Vector3 } from 'three'
import { foot, iron, mint, ochre, steel, structure, type Vec } from '../kit/buildings.ts'
import { illuminateBay } from './bay.ts'

export const broken = structure('fence.broken', b => {
  // Same .96 × 1.75 shoes, box columns, kick braces and mint upper rail as the heavy wall.
  function beam(color: string, a: Vec, end: Vec, width: number, depth: number) {
    const axis = new Vector3(...end).sub(new Vector3(...a))
    const center = new Vector3(...a).addScaledVector(axis,.5)
    const section = b.box(color,center.toArray(),[width,axis.length(),depth])
    section.quaternion.setFromUnitVectors(new Vector3(0,1,0),axis.normalize())
  }
  const alarm=illuminateBay(b,false,`
    vec3 d=bayPoint-vec3(3.45,0.,-.42);
    float shoe=exp(-.31*dot(d.xz,d.xz)-.55*d.y);
    float beacon=exp(-1.25*abs(4.47-d.y)-.6*d.x*d.x);
    vec3 arc=bayPoint-vec3(1.60,.16,.73);
    totalEmissiveRadiance+=gain*(vec3(.67,.023,.008)*(shoe+.44*beacon)
      +vec3(.93,.39,.082)*exp(-1.7*dot(arc,arc)));
  `)
  for (const side of [-1,1]) {
    const x=side*3.52, high=side>0
    b.course(foot,[x,.32,-.625],[.96,.64,1.75],.11)
    b.box(iron,[x,.68,-.55],[.57,.095,.69])
    const knee: Vec=[x,high?3.03:1.25,-.62]
    const tip: Vec=high?[3.72,4.21,-.25]:[-2.74,1.67,.82]
    beam(steel,[x,.65,-.62],knee,.45,.53)
    beam(steel,knee,tip,.45,.53)
    beam('#456b69',[x,.47,-1.34],knee,.29,.34)
    b.box(mint,tip,[.53,.17,.61]).rotation.z=high?-.16:-.82
    // Torn folds at the knee expose primer between two offset faces of the flange.
    b.relief('#9daaa0',[[x-.22,knee[1]-.27],[x+.20,knee[1]-.15],
      [x+.16,knee[1]+.085],[x-.08,knee[1]-.007],[x-.26,knee[1]+.21]],-.30,.08)
    const railHeights=high?[1.0,2.04,2.91]:[.96,1.53]
    for (const [i,y] of railHeights.entries()) {
      const span=high?[.94,1.44,.64][i]!:1.70-i*.49
      const dx=(s:number)=>x-side*s
      const down=(s:number)=>y-.26*s/span
      b.relief(steel,[[dx(0),y+.11],[dx(.48),y+.11],[dx(span+.14),down(span)+.10],
        [dx(span-.12),down(span)+.014],[dx(span+.045),down(span)-.10],
        [dx(.44),y-.11],[dx(0),y-.11]],-.50,.22)
      b.relief('#b2b8a9',[[dx(span-.24),down(span)+.122],[dx(span+.15),down(span)+.112],
        [dx(span-.09),down(span)+.051]],-.495,.225)
    }
    beam(steel,[x,.78,-.49],[x-side*1.33,high?2.56:1.19,-.36],.20,.21)
    if (high) {
      // A loose heavy-wall warning panel still hangs from the split rail.
      const plate=b.group('warning',[2.83,2.52,-.425])
      plate.g.rotation.set(-.19,.12,-.24)
      plate.box(iron,[0,0,0],[.57,1.04,.084])
      for(const y of [-.33,-.11,.11,.33])
        plate.box(ochre,[0,y,.047],[.44,.106,.018]).rotation.z=.38
      plate.bake()
      b.course(iron,[3.72,4.30,-.25],[.55,.11,.55],.085)
      alarm.lens(b.bar('#ff2619',[3.72,4.35,-.25],[3.72,4.67,-.25],.27,.238,12),14)
      b.course(iron,[3.72,4.68,-.25],[.52,.08,.52],.09)
    }
  }
  // The panel is driven out towards +Z. Its top box rail, pickets and
  // diagonal stayed attached; the bottom rail has twisted off its welds.
  for (const [z,y,color] of [[.29,.31,steel],[1.23,.14,mint]] as const)
    beam(color,[-2.4,y+.20,z-.26],[1.35,y,z+.157],.19,.20)
  for (let i=0;i<5;i++) {
    const x=-2.18+i*.73
    beam(iron,[x,.42-i*.036,.06+i*.077],[x-.12,.29-i*.037,.99+i*.077],.074,.083)
  }
  beam(steel,[-2.30,.51,.06],[1.30,.18,1.3868],.16,.17)
  for (const [x,z,s] of [[-2.25,-.08,.59],[1.81,.46,.68],[1.53,1.06,.36],[-.81,.88,.24]]) {
    const chunk=b.course(foot,[x!,s!*.15,z!],[s!,s!*.30,s!*.58],s!*.13)
    chunk.rotation.y=x!*.86
  }
  // Live insulation torn from the alarm circuit runs out into the rubble.
  b.bar(iron,[2.85,.95,-.51],[2.32,.23,.13],.05,.05,6)
  b.bar(iron,[2.32,.23,.13],[1.79,.10,.67],.05,.05,6)
  alarm.lens(b.bar('#fff4c1',[1.79,.10,.67],[1.60,.13,.73],.079,.074,6),12)
  for(let i=0;i<7;i++){
    const a=i*2.4
    alarm.lens(b.bar('#ffd166',[1.61,.14,.73],
      [1.61+.44*Math.cos(a),.27+.37*Math.sin(i*1.3)**2,.73+.43*Math.sin(a)],.035,.003,4),9)
  }
  // Torn sod fits below the fallen panel. The broad end of the scar points out of the pen.
  for(const [x,z,w] of [[-.66,.37,.32],[.43,.51,.20],[1.42,.13,.22]] as const){
    const scar=b.relief('#64503b',[[0,-.81],[w,-.56],[w*.83,.48],[.02,.88],[-w*.36,.27]],.012,.009)
    scar.rotation.x=-Math.PI/2
    scar.rotation.z=-.38
    scar.position.set(x,.018,z)
  }
  alarm.glow([3.72,4.51,-.25],'#ff1005',2.2,2.2,.93)
  alarm.glow([3.72,4.51,-.25],'#ff7a49',.93,.98,1.05)
  alarm.glow([1.61,.21,.73],'#ff922c',.90,.95,.87)
  alarm.glow([3.34,.042,-.29],'#ff1609',4.25,3.88,.79,true)
  alarm.glow([1.59,.047,.73],'#ff9a33',1.56,1.57,.67,true)
  alarm.finish()
})
