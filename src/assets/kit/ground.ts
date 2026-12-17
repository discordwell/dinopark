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
  const mesh = new T.Mesh(new T.BoxGeometry(w,h,d).translate(0,-h/2,0),material)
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
