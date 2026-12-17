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

/** Faceted hot solids retain a modulated edge under ACES. Vertex colour carries
 * the gradient through each piece, including the HDR emission. */
export function incandescent(intensity: number) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .6, flatShading: true, emissive: 0xffffff, emissiveIntensity: intensity,
  })
  mat.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vColor.rgb;')
  }
  return mat
}

/** Object-space optical depth keeps a stretched sleeve soft from the side and end-on. */
export function halo(parent: T.Object3D, color: string, strength: number,
  position: [number, number, number], radii: [number, number, number], farScale=1) {
  const mat = new T.ShaderMaterial({
    uniforms: { pigment: { value: new T.Color(color) }, strength: { value: strength }, farScale: { value: farScale } },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `uniform float farScale; varying vec3 local; varying vec3 ray;
      void main(){
        local=position;
        float scale=mix(1.,farScale,smoothstep(2.,16.,length(modelViewMatrix[3].xyz)));
        vec4 eye=modelViewMatrix*vec4(position*scale,1.);
        ray=inverse(mat3(modelViewMatrix))*(-eye.xyz);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `uniform vec3 pigment; uniform float strength; varying vec3 local; varying vec3 ray;
      void main(){
        float depth=max(0.,dot(normalize(local),normalize(ray)));
        gl_FragColor=vec4(pigment, strength*pow(depth,4.5));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const shell = new T.Mesh(new T.SphereGeometry(1,16,10), mat)
  shell.position.set(...position)
  shell.scale.set(...radii)
  parent.add(shell)
  return shell
}

/** Lit, faceted aerosol. Optical depth falls off near each puff's silhouette. */
export function dustSurface() {
  const material=new T.MeshStandardMaterial({ flatShading:true, roughness:1, transparent:true,
    opacity:.68, depthWrite:false })
  material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 puffNormal;\n'+shader.vertexShader.replace('#include <defaultnormal_vertex>',
      '#include <defaultnormal_vertex>\n puffNormal=transformedNormal;')
    shader.fragmentShader='varying vec3 puffNormal;\n'+shader.fragmentShader.replace('#include <alphamap_fragment>',
      '#include <alphamap_fragment>\n diffuseColor.a *= smoothstep(0.,.94,abs(dot(normalize(puffNormal),normalize(vViewPosition))));')
  }
  return material
}

/** Project onto the flat park floor even when the event is mounted above it.
 * World-space projection keeps a carried or pitched source from tilting the pool.
 * Keep optical spill out of the physical bounds used to frame small props. */
export function groundSpill(parent: T.Object3D, color: string, width: number, length: number, wet = false, ring = false, nearStrength = 1) {
  const mat = new T.ShaderMaterial({
    uniforms: { pigment: { value: new T.Color(color) }, radii: { value: new T.Vector2(width,length) },
      nearStrength: { value: nearStrength }, wet: { value: Number(wet) }, ring: { value: Number(ring) } },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, forceSinglePass:true,
    vertexShader: `uniform vec2 radii; uniform float wet; uniform float nearStrength; varying vec2 disc; varying float gain;
      void main(){
        disc=uv*2.-1.;
        vec4 world=modelMatrix*vec4(0.,0.,0.,1.);
        gain=mix(nearStrength,1.,smoothstep(2.,16.,distance(world.xyz,cameraPosition)));
        vec3 axis=modelMatrix[2].xyz;
        vec2 along=normalize(axis.xz+vec2(0.,.00001));
        along=mix(along,normalize(cameraPosition.xz-world.xz+vec2(.00001,0.)),wet);
        vec2 spread=disc*radii*vec2(length(modelMatrix[0].xyz),length(axis));
        spread.y*=mix(1.,disc.y>0. ? 1.5 : .62,wet);
        world.xz+=vec2(along.y,-along.x)*spread.x+along*spread.y;
        world.y=clamp(world.y+.003,.004,.062);
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `uniform vec3 pigment; uniform float wet; uniform float ring; varying vec2 disc; varying float gain;
      void main(){
        float r=length(disc);
        float pool=.65*pow(max(0.,1.-r*r),3.);
        float streak=exp(-17.*abs(disc.x))*pow(max(0.,1.-abs(disc.y)),1.2);
        float ripple=.75+.25*cos(87.*disc.y+5.*sin(12.*disc.x));
        float rim=ring*exp(-80.*abs(r-.78));
        vec3 tint=mix(pigment,vec3(1.,.69,.46),wet*streak*streak*.75);
        gl_FragColor=vec4(tint, gain*(pool+wet*streak*ripple+rim));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const geometry = new T.CircleGeometry(1,32)
  // The UV disc expands in the shader. Only the source occupies physical space.
  geometry.scale(.002,.002,.002)
  const mesh = new T.Mesh(geometry,mat)
  mesh.frustumCulled = false
  parent.add(mesh)
  return mesh
}

/** An instanced particle field keeps one draw. Only instance matrices change during the burst. */
export interface Particle { angle:number; speed:number; spread:number; size:number; phase:number }
export function particles(name:AssetName,clip:string,seconds:number,seeds:Particle[],
  surface:()=>{geometry:T.BufferGeometry;material:T.Material}, colors:string[],
  sample:(p:Particle,u:number,transform:T.Object3D)=>void,
  source?: (root:T.Group)=>void) {
  return rigidAsset(name,{[clip]:seconds},root=>{
    const {geometry,material}=surface()
    const field=new T.InstancedMesh(geometry,material,seeds.length)
    field.name='particles'
    field.frustumCulled=false
    if(colors.length) seeds.forEach((_,i)=>field.setColorAt(i,new T.Color(colors[i%colors.length]!)))
    field.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(field)
    if(source) source(root)
  },root=>{
    const field=root.getObjectByName('particles') as T.InstancedMesh
    const particle=new T.Object3D()
    const origin=root.getObjectByName('origin')
    return (_,t)=>{
      const u=T.MathUtils.clamp(t/seconds,0,1)
      field.visible=u<1
      if(origin) {
        origin.visible=u<1
        origin.scale.setScalar(.04 + .96 * (1-u)**.8 + .55 * Math.exp(-80*u))
      }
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
