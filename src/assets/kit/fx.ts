import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetDef } from '../../contract/assets.ts'
import { batch } from './forms.ts'
import { disposeTree } from './materials.ts'

/** Rigid geometry is batched in joint space. Each actor keeps its own transforms and lights. */
export function rigidAsset(name: AssetName, lengths: Record<string,number>, sculpt: (root:T.Group)=>void,
  bind?: (root:T.Group)=>(clip:string,t:number)=>void):AssetDef {
  let template:T.Group|undefined, users=0
  const clips=Object.keys(lengths)
  return { name,size:assetSpec(name).size,make() {
    if(!template) {
      template=new T.Group()
      sculpt(template)
      batch(template)
      template.name=name
    }
    const root=template.clone()
    const animate=bind?.(root)
    let disposed=false
    users++
    function setPose(clip:string,t:number) {
      if(animate && Object.hasOwn(lengths,clip)) animate(clip,t)
    }
    if(clips[0]) setPose(clips[0],0)
    return {root,clips,clipLength:c=>Object.hasOwn(lengths,c)?lengths[c]!:0,setPose,dispose() {
      if(disposed) return
      disposed=true
      root.traverse(n=>{ if(n instanceof T.InstancedMesh || n instanceof T.Light) n.dispose() })
      if(--users===0) {
        disposeTree(template!)
        template!.traverse(n=>{ if(n instanceof T.InstancedMesh || n instanceof T.Light) n.dispose() })
        template=undefined
      }
    }}
  }}
}

/** Opacity approaches zero at the silhouette and builds through the thick middle of the volume. */
export function vapor(color:string, density:number, additive=false) {
  return new T.ShaderMaterial({
    uniforms:{pigment:{value:new T.Color(color)},density:{value:density}},
    transparent:true, depthWrite:false, blending:additive?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`varying vec3 n; varying vec3 eye;
      void main(){vec4 p=vec4(position,1.);vec3 norm=normal;
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
          norm=mat3(instanceMatrix)*(norm/vec3(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),
            dot(instanceMatrix[1].xyz,instanceMatrix[1].xyz),dot(instanceMatrix[2].xyz,instanceMatrix[2].xyz)));
        #endif
        vec4 v=modelViewMatrix*p;n=normalMatrix*norm;eye=-v.xyz;gl_Position=projectionMatrix*v;}`,
    fragmentShader:`uniform vec3 pigment; uniform float density;varying vec3 n;varying vec3 eye;
      void main(){vec3 N=normalize(n);float depth=max(0.,dot(N,normalize(eye)));
        gl_FragColor=vec4(pigment*(.80+.20*N.y),density*pow(depth,1.8));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

/** An instanced particle field keeps one draw. Only instance matrices change during the burst. */
export interface Particle { angle:number; speed:number; spread:number; size:number; phase:number }
export function particles(name:AssetName,clip:string,seconds:number,seeds:Particle[],
  surface:()=>{geometry:T.BufferGeometry;material:T.Material}, colors:string[],
  sample:(p:Particle,u:number,transform:T.Object3D)=>void) {
  return rigidAsset(name,{[clip]:seconds},root=>{
    const {geometry,material}=surface()
    const field=new T.InstancedMesh(geometry,material,seeds.length)
    field.name='particles'
    field.frustumCulled=false
    if(colors.length) seeds.forEach((_,i)=>field.setColorAt(i,new T.Color(colors[i%colors.length]!)))
    field.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(field)
  },root=>{
    const field=root.getObjectByName('particles') as T.InstancedMesh
    const particle=new T.Object3D()
    return (_,t)=>{
      const u=T.MathUtils.clamp(t/seconds,0,1)
      field.visible=u<1
      seeds.forEach((p,i)=>{
        sample(p,u,particle)
        particle.updateMatrix()
        field.setMatrixAt(i,particle.matrix)
      })
      field.instanceMatrix.needsUpdate=true
      field.boundingBox=null
    }
  })
}
