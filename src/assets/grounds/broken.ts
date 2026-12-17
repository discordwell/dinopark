import { Vector3 } from 'three'
import { cream, foot, iron, mint, steel, structure, type Vec } from '../kit/buildings.ts'
import { groundsTime } from './time.ts'

export const broken = structure('fence.broken', b => {
  // Same .96 × 1.75 shoes, box columns, kick braces and mint upper rail as the heavy wall.
  function beam(color: string, a: Vec, end: Vec, width: number, depth: number) {
    const axis = new Vector3(...end).sub(new Vector3(...a))
    const center = new Vector3(...a).addScaledVector(axis,.5)
    const section = b.box(color,center.toArray(),[width,axis.length(),depth])
    section.quaternion.setFromUnitVectors(new Vector3(0,1,0),axis.normalize())
  }
  const red = '#ff00ff'
  b.m.onBeforeCompile = shader => {
    shader.uniforms.seconds = groundsTime
    const vary='varying vec3 damagePoint; varying float alarmGlass; varying float reflector;\n'
    shader.vertexShader=vary+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      damagePoint=position;
      alarmGlass=step(.99,color.r)*step(.99,color.b)*(1.-step(.01,color.g));
      reflector=step(.99,color.g)*step(.99,color.b)*(1.-step(.01,color.r));
      vColor=mix(vColor,vec3(.79,.045,.011),alarmGlass);
      vColor=mix(vColor,vec3(.71,.76,.67),reflector);`)
    shader.fragmentShader='uniform float seconds;\n'+vary+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float flash=.19+.81*pow(.5+.5*cos(seconds*5.3),4.);
      float spill=exp(-1.05*dot(damagePoint.xz-vec2(3.,-.40),damagePoint.xz-vec2(3.,-.40)));
      float lightOnSteel=.25*exp(-3.2*pow(damagePoint.y-4.51,2.))+.13*exp(-4.*damagePoint.y);
      float stripe=step(.48,fract(4.*damagePoint.y-1.6*damagePoint.x));
      vec3 tape=mix(vec3(1.35,.072,.025),vec3(1.35,1.12,.83),stripe);
      totalEmissiveRadiance+=reflector*tape*(.36+.50*flash);
      totalEmissiveRadiance+=flash*(alarmGlass*vec3(16.,1.36,.18)+spill*lightOnSteel*vec3(1.1,.14,.038));`)
  }
  for (const side of [-1,1]) {
    const x=side*3.52, high=side>0
    b.course(foot,[x,.32,-.625],[.96,.64,1.75],.11)
    b.box(iron,[x,.68,-.55],[.57,.095,.69])
    const knee: Vec=[x,high?3.03:1.25,-.62]
    const tip: Vec=high?[3.11,4.22,-.35]:[-2.74,1.67,.82]
    beam(steel,[x,.65,-.62],knee,.45,.53)
    beam(steel,knee,tip,.45,.53)
    beam('#456b69',[x,.47,-1.34],knee,.29,.34)
    b.box(mint,tip,[.53,.17,.61]).rotation.z=high?.28:-.82
    // Torn folds at the knee expose primer between two offset faces of the flange.
    b.relief('#9daaa0',[[x-.22,knee[1]-.27],[x+.20,knee[1]-.15],
      [x+.16,knee[1]+.085],[x-.08,knee[1]-.007],[x-.26,knee[1]+.21]],-.30,.08)
    const railHeights=high?[1.0,2.04,3.19,4.13]:[.96,1.53]
    for (const [i,y] of railHeights.entries()) {
      const cx=high&&i===3?tip[0]:x
      const cz=high&&i===3?tip[2]:-.61
      const span=high?[.94,1.44,.88,1.16][i]!:1.70-i*.49
      const dx=(s:number)=>cx-side*s
      const down=(s:number)=>y-.26*s/span
      const c=high&&i===3?mint:steel
      b.relief(c,[[dx(0),y+.11],[dx(.48),y+.11],[dx(span+.14),down(span)+.10],
        [dx(span-.12),down(span)+.014],[dx(span+.045),down(span)-.10],
        [dx(.44),y-.11],[dx(0),y-.11]],cz+.11,.22)
      b.relief('#b2b8a9',[[dx(span-.24),down(span)+.122],[dx(span+.15),down(span)+.112],
        [dx(span-.09),down(span)+.051]],cz+.115,.225)
    }
    beam(steel,[x,.78,-.49],[x-side*1.33,high?2.56:1.19,-.36],.20,.21)
    if (high) {
      // A torn warning pennant hangs from the split upper rail. Two creases
      // turn the reflective bands toward the approach and the builder camera.
      const tape='#00ffff'
      beam(tape,[2.21,3.03,-.46],[2.02,2.54,-.17],.26,.027)
      beam(tape,[2.02,2.54,-.17],[2.24,1.99,.08],.25,.027)
      b.relief(tape,[[2.12,2.02],[2.36,2.0],[2.27,1.69],[2.22,1.87],[2.12,1.80]],.09,.030)
      b.course(iron,[3.11,4.34,-.35],[.54,.13,.53],.07)
      b.bar(red,[3.11,4.4,-.35],[3.11,4.67,-.35],.226,.212,10)
      b.course(iron,[3.11,4.68,-.35],[.47,.08,.46],.08)
      b.box(cream,[3.35,3.22,-.31],[.35,.49,.07]).rotation.z=.29
      b.box('#bd4c38',[3.35,3.22,-.26],[.33,.12,.04]).rotation.z=-.51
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
  b.bar(red,[1.79,.10,.67],[1.60,.13,.73],.063,.050,6)
  // Torn sod fits below the fallen panel. The broad end of the scar points out of the pen.
  for(const [x,z,w] of [[-.66,.37,.32],[.43,.51,.20],[1.42,.13,.22]] as const){
    const scar=b.relief('#64503b',[[0,-.81],[w,-.56],[w*.83,.48],[.02,.88],[-w*.36,.27]],.012,.009)
    scar.rotation.x=-Math.PI/2
    scar.rotation.z=-.38
    scar.position.set(x,.018,z)
  }
})
