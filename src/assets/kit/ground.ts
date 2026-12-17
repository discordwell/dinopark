import * as T from 'three'
import { assetSpec, type AssetName } from '../../contract/asset-names.ts'
import type { AssetDef } from '../../contract/assets.ts'
import { disposeTree } from './materials.ts'

/** Draw in metres across the site. Only the outside boundary of the mesh is tied to a cell. */
export function surface(paint: string, roughness: number, normal = '', light = '') {
  const m = new T.MeshStandardMaterial({ roughness })
  m.customProgramCacheKey = () => [paint, normal, light].join('\n')
  m.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 groundWorld;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 sitePoint = vec4(transformed, 1.);
       #ifdef USE_INSTANCING
         sitePoint = instanceMatrix * sitePoint;
       #endif
       groundWorld = (modelMatrix * sitePoint).xyz;
       #include <project_vertex>`,
    )
    shader.fragmentShader = `
      varying vec3 groundWorld;
      float seed(vec2 p) {
        vec3 v = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
        v += dot(v, v.yzx + 33.33);
        return fract((v.x + v.y) * v.z);
      }
      float soil(vec2 p) {
        vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(seed(i),seed(i+vec2(1,0)),f.x),
                   mix(seed(i+vec2(0,1)),seed(i+1.),f.x),f.y);
      }
      float ink(float distanceToMark, float width) {
        float aa=max(fwidth(distanceToMark)*.72,.001);
        return 1.-smoothstep(width-aa,width+aa,distanceToMark);
      }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 p=groundWorld.xz;
        ${paint}
      `).replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        ${normal}
      `).replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        ${light}
      `)
  }
  return m
}

export function slab(name: AssetName, material: T.Material) {
  const [w,h,d] = assetSpec(name).size
  // The logical box remains one cell. Rasterize a margin and clip it in world space.
  // A shared warp shifts both sides of a join equally. The surplus covers rounded
  // corners, and overlapping fragments sample identical world-space paint.
  // Different ground kinds can also occupy the same elevation in the walked
  // level. Resolve their narrow shared fringes consistently as the camera moves.
  const layers = ['ground.water', 'ground.forest', 'ground.service-road', 'ground.path']
  material.polygonOffset = true
  material.polygonOffsetUnits = -2 * (1 + layers.indexOf(name))
  const compile = material.onBeforeCompile.bind(material)
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => name + key
  material.onBeforeCompile = (shader, renderer) => {
    compile(shader, renderer)
    const vary = 'varying vec2 cellLocal; varying vec2 cellScale;\n'
    shader.vertexShader = vary + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      transformed.xz *= 1.24;
      cellLocal = transformed.xz;
      cellScale = vec2(length(modelMatrix[0].xyz), length(modelMatrix[2].xyz));`)
    const paved = name === 'ground.path'
    shader.fragmentShader = vary + shader.fragmentShader.replace('vec2 p=groundWorld.xz;', `
      vec2 p=groundWorld.xz;
      vec2 sampleAt = ${paved ? '(floor(p / 1.5) + .5) * 1.5' : 'p'};
      vec2 w = vec2(soil(sampleAt*.31), soil(sampleAt*.31+41.3))-.5;
      vec2 q = cellLocal + (sampleAt-p)/cellScale + w*2.4;
      ${paved ? '' : 'q += (soil(p*2.9)-.5)*.48;'}
      // 0.86 m of surplus covers the diagonal of the 2 m corner fillet.
      if(length(max(abs(q)-10.,0.)) > 2.86) discard;`)
  }
  const geometry = new T.BoxGeometry(w,h,d).translate(0,-h/2,0)
  geometry.computeBoundingSphere()
  geometry.boundingSphere!.radius *= 1.24
  const mesh = new T.Mesh(geometry,material)
  mesh.receiveShadow = true
  return mesh
}

export function groundTile(name: AssetName, build: () => T.Mesh): AssetDef {
  let master: T.Mesh | undefined, count = 0
  return {
    name, size: assetSpec(name).size,
    make() {
      master ??= build()
      const root = master.clone()
      count++
      let released = false
      return {
        root, clips: [], clipLength: () => 0, setPose() {},
        dispose() {
          if (released) return
          released = true
          if (--count === 0 && master) {
            disposeTree(master)
            master = undefined
          }
        },
      }
    },
  }
}

// Register tiles in their entity layer when their placement changes. The game also clones
// still meshes directly, so membership follows the mesh and its current parent.
const layers = new WeakMap<T.Object3D, Map<string, JoinedTile>>()
const steps = [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1]] as const

export class JoinedTile extends T.Mesh {
  private cells?: Map<string, JoinedTile>
  private px = NaN
  private pz = NaN
  private step = 24
  constructor(geometry?: T.BufferGeometry, material?: T.Material) {
    super(geometry, material)
    this.addEventListener('removed', () => this.unregister())
  }
  private key(dx = 0, dz = 0) {
    return this.name + '/' + Math.round((this.px + dx*this.step)*1000) + '/' + Math.round((this.pz + dz*this.step)*1000)
  }
  private refresh() {
    const weights = this.morphTargetInfluences!
    for (let i=0; i<Math.min(steps.length, weights.length); i++) {
      const [dx,dz] = steps[i]!
      const occupied = this.cells?.has(this.key(dx,dz))
      // A shared corner reaches the crest only when all four cells around it are ridge.
      weights[i] = occupied && (i<4 || (this.cells!.has(this.key(dx,0)) && this.cells!.has(this.key(0,dz)))) ? 1 : 0
    }
  }
  private refreshNeighbours() {
    for (const [dx,dz] of steps) this.cells?.get(this.key(dx,dz))?.refresh()
  }
  private unregister() {
    if (this.cells?.get(this.key()) === this) {
      this.cells.delete(this.key())
      this.refreshNeighbours()
    }
    this.cells = undefined
  }
  protected placed() {}
  override updateMatrixWorld(force?: boolean) {
    super.updateMatrixWorld(force)
    if (!this.parent) return
    const {x,z} = this.position
    const step = 24*this.scale.x
    if (this.cells && x === this.px && z === this.pz && step === this.step) return
    this.unregister()
    this.px=x
    this.pz=z
    this.step=step
    const cells=layers.get(this.parent) ?? new Map<string, JoinedTile>()
    layers.set(this.parent,cells)
    this.cells=cells
    cells.set(this.key(),this)
    this.placed()
    this.refresh()
    this.refreshNeighbours()
  }
}
