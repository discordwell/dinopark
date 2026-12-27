/**
 * For the look tools (tools/look/see.ts): the last frame as the night's last pass reads it, everything that pass is given and its own code, so that another
 * way of lighting the dark can be tried on the same frame with no game running. Play never calls it.
 */
import * as T from 'three'

const text = (a: ArrayBufferView): string => {
  const bytes = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), out: string[] = []
  for (let i = 0; i < bytes.length; i += 32768) out.push(String.fromCharCode(...bytes.subarray(i, i + 32768)))
  return btoa(out.join(''))
}

const KIND = new Map<T.TextureDataType, string>([[T.HalfFloatType, 'half'], [T.UnsignedByteType, 'byte'], [T.FloatType, 'float']])

function value(v: unknown): unknown {
  if (v instanceof T.DataTexture) return { texture: text(v.image.data as Uint8Array), kind: KIND.get(v.type), width: v.image.width, height: v.image.height, linear: v.magFilter === T.LinearFilter, repeat: v.wrapS === T.RepeatWrapping, mips: v.generateMipmaps }
  if (v instanceof T.Texture) return null
  if (v instanceof T.Vector2 || v instanceof T.Vector3 || v instanceof T.Vector4 || v instanceof T.Matrix3) return v.toArray()
  if (v instanceof Float32Array) return Array.from(v)
  if (Array.isArray(v)) return v.map(value)
  return typeof v === 'number' || typeof v === 'boolean' ? v : null
}

export function keepFrame(renderer: T.WebGLRenderer, frame: T.WebGLRenderTarget, pass: T.ShaderMaterial): object {
  const { width, height } = frame, lit = new Uint16Array(width * height * 4)
  renderer.readRenderTargetPixels(frame, 0, 0, width, height, lit)
  const deep = new T.WebGLRenderTarget(width, height, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter })
  const read = new T.ShaderMaterial({ depthTest: false, uniforms: { depth: { value: frame.depthTexture } }, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'uniform sampler2D depth; void main(){ gl_FragColor=vec4(texelFetch(depth,ivec2(gl_FragCoord.xy),0).r); }' })
  const cover = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), sheet = new T.Mesh(cover, read), scene = new T.Scene()
  sheet.frustumCulled = false
  scene.add(sheet)
  renderer.setRenderTarget(deep)
  renderer.render(scene, new T.OrthographicCamera())
  const all = new Float32Array(width * height * 4)
  renderer.readRenderTargetPixels(deep, 0, 0, width, height, all)
  renderer.setRenderTarget(null)
  for (const x of [deep, read, cover]) x.dispose()
  return { width, height, frame: text(lit), depth: text(Float32Array.from({ length: width * height }, (_, i) => all[i * 4]!)), uniforms: Object.fromEntries(Object.entries(pass.uniforms).map(([k, u]) => [k, value(u.value)])), shader: pass.fragmentShader }
}
