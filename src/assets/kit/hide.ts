import * as T from 'three'
import { canvasTexture } from './materials.ts'
import { random } from './forms.ts'
const smooth = (v: number) => T.MathUtils.smoothstep(v, 0, 1)

export function pebble() {
  const rng = random(4689)
  const map = canvasTexture(256, 256, (ctx) => {
    // A tileable field of irregular scales. The interscale hinge is recessed
    // and darker than the gently domed plate, including at the texture seam.
    const cells = 23
    const sites = Array.from({ length: cells * cells }, () => [
      0.17 + rng() * 0.66,
      0.17 + rng() * 0.66,
      0.83 + rng() * 0.17,
    ])
    const bitmap = ctx.createImageData(256, 256)
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = (x * cells) / 256,
          v = (y * cells) / 256
        let d1 = 9,
          d2 = 9,
          shade = 1
        for (let j = -1; j <= 1; j++) {
          for (let i = -1; i <= 1; i++) {
            const ix = Math.floor(u) + i,
              iy = Math.floor(v) + j
            const site = sites[((iy + cells) % cells) * cells + ((ix + cells) % cells)]!
            const d = Math.hypot(ix + site[0]! - u, (iy + site[1]! - v) * 1.21)
            if (d < d1) {
              d2 = d1
              d1 = d
              shade = site[2]!
            } else if (d < d2) d2 = d
          }
        }
        const v0 = Math.floor(255 * shade * (0.5 + 0.4 * smooth((d2 - d1) * 4.4) + 0.1 * (1 - Math.min(d1, 1))))
        const k = (y * 256 + x) * 4
        bitmap.data.set([v0, v0, v0, 255], k)
      }
    }
    ctx.putImageData(bitmap, 0, 0)
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(3.2, 3.2)
  map.colorSpace = T.NoColorSpace
  return map
}

/** Bands are sampled before skinning so a mark can run from the back over a moving thigh. */
export function stripedHide(bars: string, edge: string, bodyLength = 12.6, hipHeight = 3.65) {
  const scales = pebble()
  scales.anisotropy = 4
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    map: scales,
    bumpMap: scales,
    bumpScale: .042,
    roughness: .55,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.hideScale = { value: new T.Vector3(12.6 / bodyLength, 3.65 / hipHeight, 12.6 / bodyLength) }
    shader.uniforms.bar = { value: new T.Color(bars) }
    shader.uniforms.hem = { value: new T.Color(edge) }
    shader.vertexShader = 'varying vec3 vHide;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHide=position;')
    shader.fragmentShader = 'varying vec3 vHide; uniform vec3 hideScale; uniform vec3 bar; uniform vec3 hem;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec3 p=vHide*hideScale;
      float shoulder=smoothstep(1.5,2.6,p.z);
      float dorsal=smoothstep(2.9+shoulder,4.45+shoulder,p.y+0.48*sin(p.z*3.2));
      float thigh=smoothstep(.64,1.04,abs(p.x))*(1.-smoothstep(.72,1.4,abs(p.z)))*smoothstep(1.4,3.1,p.y);
      float wave=sin(5.8*p.z-1.9*p.y+2.4*abs(p.x)+.72*sin(3.9*p.y+p.z)+.17*cos(9.*p.z+p.x));
      float area=max(dorsal,thigh*.89)*(1.-smoothstep(2.7,3.4,p.z));
      diffuseColor.rgb=mix(diffuseColor.rgb,hem,smoothstep(-.25,.19,wave)*area*.92);
      diffuseColor.rgb=mix(diffuseColor.rgb,bar,smoothstep(.03,.34,wave)*area);
      float grain=sin(p.z*57.+p.y*18.)*sin(p.y*49.-p.x*39.);
      diffuseColor.rgb*=1.+.07*grain*(1.-smoothstep(.015,.1,length(fwidth(p))));
      `,
      )
  }
  return mat
}
