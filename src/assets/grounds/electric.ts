import { Float32BufferAttribute, Mesh } from 'three'
import { foot, iron, mint, ochre, steel, structure } from '../kit/buildings.ts'

export const electric = structure('fence.electric', b => {
  // Mask the glass in the same draw as the porcelain and steel. Morph weights belong to the
  // individual mesh, so restoring one circuit leaves the adjacent dead circuit untouched.
  b.m.onBeforeCompile = shader => {
    shader.vertexShader='varying float liveLens;\n'+shader.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      float lens=step(.98,color.r)*step(.98,color.b)*(1.-step(.01,color.g));
      liveLens=lens*morphTargetInfluences[0];
      vColor=mix(vColor,vec3(.076,.147,.149),lens);
      vColor=mix(vColor,vec3(.93,.70,.24),liveLens);`)
    shader.fragmentShader='varying float liveLens;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance+=liveLens*vec3(3.8,1.83,.39);')
  }
  for(const x of [-3.73,3.73]){
    b.course(foot,[x,.20,0],[.54,.40,.60],.075)
    b.box(steel,[x,1.96,-.07],[.22,3.37,.28])
    b.box(mint,[x,3.26,-.07],[.25,.13,.30])
    for(const y of [.65,1.46,2.27,3.08]){
      b.bar(iron,[x,y,-.03],[x,y,.27],.053,.053,6)
      for(const z of [.075,.164]) b.bar('#b7d0bb',[x,y,z],[x,y,z+.065],.115,.076,8)
    }
    b.course(steel,[x,3.49,0],[.54,.15,.53],.08)
    b.bar('#ff00ff',[x,3.55,0],[x,3.91,0],.222,.194,8)
    b.course(ochre,[x,3.928,0],[.52,.108,.52],.10)
    b.course('#ff00ff',[x,3.986,0],[.34,.028,.32],.064)
    for(const dx of [-.18,.18]) b.box(steel,[x+dx,3.74,.085],[.036,.38,.035])
    // Enamel plate on the uprights, readable from either side of the pen.
    const cx=x-Math.sign(x)*.32
    b.box(iron,[cx,2.71,-.02],[.82,.59,.086])
    b.box(ochre,[cx,2.71,-.02],[.75,.52,.10])
    b.relief(steel,[[cx+.10,2.93],[cx-.13,2.69],[cx-.025,2.69],[cx-.11,2.48],
      [cx+.14,2.75],[cx+.022,2.75]],.044,.13)
  }
  for(const y of [.65,1.46,2.27,3.08]){
    b.bar('#a6b9ad',[-4,y,.261],[4,y,.261],.031,.031,6)
  }
}, root => {
  const mesh=root.children[0] as Mesh
  const geometry=mesh.geometry
  if(!geometry.morphAttributes.position){
    geometry.morphTargetsRelative=true
    geometry.morphAttributes.position=[new Float32BufferAttribute(new Float32Array(3*geometry.attributes.position!.count),3)]
  }
  mesh.updateMorphTargets()
  return clip => { mesh.morphTargetInfluences![0]=clip==='on'?1:0 }
}, {on:1,dead:1})
