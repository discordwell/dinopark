/** The dark under a body: what ties it to the ground it stands on, and what its low outline is seen against. */
import * as T from 'three'

const MOST = 40

export function createShade(): { readonly object: T.InstancedMesh; clear(): void; under(at: T.Vector3, yaw: number, hip: number): void; dispose(): void } {
  const g = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
    blending: T.CustomBlending,
    blendSrc: T.ZeroFactor,
    blendDst: T.SrcColorFactor,
    vertexShader: 'varying vec2 at; void main(){ at=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 at; void main(){ float k=1.-smoothstep(.12,1.,length(at)); gl_FragColor=vec4(vec3(1.-.8*k),1.); }',
  })
  const object = new T.InstancedMesh(g, material, MOST)
  object.frustumCulled = false
  object.count = 0
  object.renderOrder = 1
  const m = new T.Matrix4()
  const q = new T.Quaternion()
  const up = new T.Vector3(0, 1, 0)
  const s = new T.Vector3()
  const p = new T.Vector3()
  return {
    object,
    clear() {
      object.count = 0
    },
    under(at, yaw, hip) {
      if (object.count >= MOST) return
      m.compose(p.set(at.x, at.y + 0.03, at.z), q.setFromAxisAngle(up, yaw), s.set(hip * 1.5, 1, hip * 3))
      object.setMatrixAt(object.count++, m)
      object.instanceMatrix.needsUpdate = true
    },
    dispose() {
      g.dispose()
      material.dispose()
      object.dispose()
    },
  }
}
