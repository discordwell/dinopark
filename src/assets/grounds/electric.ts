import { Float32BufferAttribute, Mesh, PlaneGeometry } from 'three'
import { part } from '../kit/forms.ts'
import { cream, foot, iron, mint, steel, structure } from '../kit/buildings.ts'
import { groundsTime } from './time.ts'

const glass = '#ff00ff', cable = '#00ffff'
export const electric = structure('fence.electric', b => {
  b.m.transparent = true
  b.m.onBeforeCompile = shader => {
    shader.uniforms.seconds = groundsTime
    const vary = 'varying vec3 bayPoint; varying vec2 emitter; varying float powered; varying float atGrade;\n'
    shader.vertexShader = vary + shader.vertexShader.replace('#include <color_vertex>', `
      #include <color_vertex>
      bayPoint=position;
      atGrade=(1.-step(.01,color.r))*(1.-step(.01,color.g))*step(.99,color.b);
      powered=morphTargetInfluences[0];
      emitter=vec2(step(.99,color.r)*(1.-step(.01,color.g)),step(.99,color.g)*(1.-step(.01,color.r)))*step(.99,color.b);
      vColor=mix(vColor,vec3(.022,.041,.042),emitter.x+emitter.y);
      vColor+=powered*(vec3(.69,.30,.046)*emitter.x+vec3(.11,.31,.31)*emitter.y);`)
    shader.fragmentShader = 'uniform float seconds;\n' + vary + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      float beat=.78+.22*cos(8.*seconds-2.7*bayPoint.x+bayPoint.y);
      float post=abs(abs(bayPoint.x)-3.67);
      float socket=exp(-4.*post*post-1.6*pow(bayPoint.y-3.62,2.));
      float shoe=exp(-2.6*post*post-2.2*bayPoint.y);
      totalEmissiveRadiance+=powered*(vec3(12.,4.2,.57)*emitter.x
        +vec3(.45,2.45,2.05)*emitter.y*beat
        +vec3(.69,.29,.062)*(.43*socket+.72*shoe));`).replace('#include <opaque_fragment>', `
      if(atGrade>.5) {
        vec2 offset=(vec2(abs(bayPoint.x)-3.21,bayPoint.z)-vec2(0.,.02))/vec2(.79,1.27);
        float pool=powered*pow(max(0.,1.-dot(offset,offset)),2.);
        if(pool<.015) discard;
        outgoingLight=vec3(1.50,.67,.18);
        diffuseColor.a=pool*.61;
      }
      #include <opaque_fragment>`)
  }
  const heights = [.62,1.02,1.42,1.82,2.22,2.62,3.02]
  // A concrete cable duct catches the light at the foot of each standard.
  b.course('#9d9e8a',[0,.095,0],[8,.19,.59],.07)
  for (const side of [-1,1]) {
    // Ground receives the warm lens reflection in the bay's existing draw.
    part(b.g,b.m,new PlaneGeometry(1.58,2.54).rotateX(-Math.PI/2),'#0000ff',[side*3.21,.035,.02])
  }
  for (const x of [-3.67,3.67]) {
    b.course(foot,[x,.22,0],[.66,.44,.60],.08)
    b.box(steel,[x,1.97,-.082],[.31,3.36,.32])
    b.box(mint,[x,3.28,-.082],[.34,.12,.33])
    for (const y of heights) {
      b.bar(iron,[x,y,-.02],[x,y,.22],.062,.062,5)
      b.bar('#bbd4c2',[x,y,.055],[x,y,.19],.133,.078,6)
    }
    b.course(iron,[x,3.45,0],[.63,.15,.55],.08)
    b.course(glass,[x,3.72,0],[.51,.41,.44],.087)
    b.course(steel,[x,3.95,0],[.63,.10,.55],.08)
    for(const dx of [-.21,.21]) b.box(steel,[x+dx,3.71,.207],[.039,.42,.042])
    const cx=x-Math.sign(x)*.35
    b.box(iron,[cx,2.75,-.05],[.77,.55,.12])
    b.box(cream,[cx,2.75,-.05],[.69,.47,.14])
    b.relief(steel,[[cx+.09,2.95],[cx-.13,2.73],[cx-.02,2.73],[cx-.09,2.55],
      [cx+.14,2.80],[cx+.02,2.80]],.033,.17)
  }
  b.box(steel,[0,1.65,-.08],[.19,3.22,.24])
  b.box(steel,[0,3.19,-.08],[8,.14,.26])
  b.box(mint,[0,3.28,-.08],[.34,.09,.31])
  for (const y of heights) {
    b.box(iron,[0,y,.06],[.28,.16,.32])
    b.bar(cable,[-4,y,.235],[4,y,.235],.046,.046,6)
  }
}, root => {
  // The relay bit belongs to the mesh. Two cloned bays can share the finish and
  // still show different states in one frame.
  const mesh=root.children[0] as Mesh
  const geometry=mesh.geometry
  if (!geometry.morphAttributes.position) {
    geometry.morphTargetsRelative=true
    geometry.morphAttributes.position=[new Float32BufferAttribute(new Float32Array(geometry.attributes.position!.count*3),3)]
  }
  mesh.updateMorphTargets()
  return clip => { mesh.morphTargetInfluences![0]=clip==='on'?1:0 }
}, {on:1,dead:1})
