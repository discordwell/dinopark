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
