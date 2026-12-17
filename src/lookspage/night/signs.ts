import * as T from 'three'
import type { Light } from '../../assets/looks/brochure/index.ts'
import { signalPrint, type Signal } from '../../assets/looks/brochure/signals.ts'
import { FAR_LIGHTS, NIGHT_PRINT } from '../../core/data/look.ts'
import type { NightPrint } from '../../game/scene/print.ts'

// Keep the old placement of odd strokes on pixel centres and even
// strokes on pixel boundaries. Interpolate the centre in between.
function start(lens: number, offset: number, size: number) {
  const centre = Math.floor(lens) + .5
  return centre + offset - size / 2 + (Math.round(lens) - centre) * Math.abs(size % 2 - 1)
}

// One batch of rectangles, projected in print space. Identity is
// independent of yaw. A window seen edge-on keeps the break between panes.
export function marks(print: NightPrint, camera: T.Camera, lights: Light[], seconds: number) {
  const position: number[] = [], anchor: number[] = [], tint: number[] = [], bounds: number[] = []
  const view = new T.Vector3(), projected = new T.Vector3()
  camera.updateMatrixWorld()
  const { x: w, y: h } = print.viewport
  for (const light of lights) {
    // Also built against the original four-number Light for the control shots.
    const [x, y, z, , kind] = light as [number, number, number, number, Signal?]
    if (!kind) continue
    view.set(x, y, z).applyMatrix4(camera.matrixWorldInverse)
    if (view.z >= 0) continue
    projected.copy(view).applyMatrix4(camera.projectionMatrix)
    const u = (projected.x + 1) / 2, v = (projected.y + 1) / 2
    const range = Math.hypot(x - camera.position.x, z - camera.position.z)
    signalPrint(kind, range, seconds, (dx, dy, width, height, value, red) => {
      const x = start(u * w, dx, width), y = start(v * h, dy, height)
      const left = Math.floor(x), bottom = Math.floor(y)
      const right = Math.ceil(x + width), top = Math.ceil(y + height)
      for (const i of [0, 1, 3, 0, 3, 2]) {
        position.push(2 * (i % 2 ? right : left) / w - 1, 2 * (i >> 1 ? top : bottom) / h - 1, 0)
        bounds.push(x, y, x + width, y + height)
        anchor.push(u, v, -view.z - FAR_LIGHTS.pull, kind === 'rescue' ? 1 : 0)
        for (const c of red ? NIGHT_PRINT.signal : FAR_LIGHTS.white) tint.push(value * c)
      }
    })
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('bounds', new T.Float32BufferAttribute(bounds, 4))
  geometry.setAttribute('anchor', new T.Float32BufferAttribute(anchor, 4))
  geometry.setAttribute('tint', new T.Float32BufferAttribute(tint, 3))
  const mesh = new T.Mesh(geometry, new T.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending,
    uniforms: { depth: { value: print.depth }, size: { value: print.viewport } },
    vertexShader: `
      attribute vec4 anchor, bounds;
      attribute vec3 tint;
      varying vec4 at, rect;
      varying vec3 light;
      void main() {
        at=anchor; rect=bounds;
        light=tint;
        gl_Position=vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D depth;
      uniform vec2 size;
      varying vec4 at, rect;
      varying vec3 light;
      void main() {
        vec2 uv=at.w>.5?gl_FragCoord.xy/size:at.xy;
        float d=texture2D(depth,uv).r;
        float scene=${NIGHT_PRINT.near * NIGHT_PRINT.far}/(${NIGHT_PRINT.far}. - d*${NIGHT_PRINT.far - NIGHT_PRINT.near});
        if(d<1. && scene<at.z) discard;
        const float bayer[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p=ivec2(gl_FragCoord.xy)%4;
        float threshold=(bayer[p.x+4*p.y]+.5)/16.;
        vec2 area=min(gl_FragCoord.xy+.5,rect.zw)-max(gl_FragCoord.xy-.5,rect.xy);
        gl_FragColor=vec4(floor(clamp(light*area.x*area.y,0.,1.)*31.+threshold)/31.,1.);
      }`,
  }))
  mesh.frustumCulled = false
  print.over.add(mesh)
  return () => {
    mesh.removeFromParent()
    mesh.material.dispose()
    geometry.dispose()
  }
}
