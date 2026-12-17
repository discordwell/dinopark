import * as T from 'three'
import { random } from '../assets/kit/forms.ts'

function skyDome(dusk: boolean) {
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { dusk: { value: dusk ? 1 : 0 } },
    vertexShader: `varying vec3 vDir;
    void main(){vDir=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);gl_Position.z=gl_Position.w;}`,
    fragmentShader: `uniform float dusk;varying vec3 vDir;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(vDir);float y=max(d.y,0.);
      vec3 horizon=mix(vec3(.77,.91,.84),vec3(.21,.34,.40),dusk);
      vec3 zenith=mix(vec3(.17,.65,.83),vec3(.028,.064,.112),dusk);
      vec3 col=mix(horizon,zenith,smoothstep(-.02,.60,y));
      vec2 p=d.xz/(.16+y)*2.8+vec2(13.,5.);
      float n=noise(p)*.51+noise(p*2.)*.28+noise(p*4.1)*.14+noise(p*8.2)*.07;
      float cloud=smoothstep(.43,.68,n)*smoothstep(.01,.12,y);
      col=mix(col,mix(vec3(.95,.97,.87),vec3(.085,.13,.18),dusk),cloud*mix(.69,.79,dusk));
      float sun=dot(d,normalize(vec3(-.83,.23,-.51)));col+=vec3(.025,.044,.067)*pow(max(0.,sun),14.)*dusk;
      gl_FragColor=vec4(col,1.);
    }`,
  })
  const dome = new T.Mesh(new T.SphereGeometry(260, 28, 16), sky)
  dome.frustumCulled = false
  dome.renderOrder = -5
  return dome
}

/** Rain falling round the camera, drawn as short lines that fade with distance; `strength` scales how much each line shows, `grey` (0 to 1) makes them a grey of that value instead of the day's blue. */
export function rainfall(strength = 1, grey?: number): T.LineSegments<T.BufferGeometry, T.ShaderMaterial> {
  const rng = random(740), points: number[] = [], tip: number[] = []
  for (let i = 0; i < 6500; i++) {
    const p = [(rng() - .5) * 61, rng() * 19, (rng() - .5) * 61]
    points.push(...p, ...p)
    tip.push(0, .15 + .21 * rng())
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('tip', new T.Float32BufferAttribute(tip, 1))
  const m = new T.ShaderMaterial({
    uniforms: { seconds: { value: 0 }, strength: { value: strength } },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float tip; uniform float seconds; uniform float strength; varying float alpha;
      void main(){
        vec3 p=position;
        p.y=mod(p.y-seconds*10.,19.);
        p.xz=mod(p.xz-cameraPosition.xz+30.5,61.)-30.5+cameraPosition.xz;
        p.x+=.22*p.y; p+=vec3(.22,1.,.08)*tip;
        vec4 mv=viewMatrix*vec4(p,1.);
        alpha=.34*strength*(1.-smoothstep(7.,31.,-mv.z))*smoothstep(.4,2.,-mv.z);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `varying float alpha; void main(){gl_FragColor=vec4(${grey === undefined ? '.69,.83,.90' : `${grey},${grey},${grey}`},alpha);}`,
  })
  const rain = new T.LineSegments(g, m)
  rain.frustumCulled = false
  return rain
}

// Linear radiance from the storm sky and two lamp banks supplies grazing reflections on wet tissue.
function stormReflections() {
  const w = 128, h = 64, data = new Float32Array(w * h * 4)
  const white = new T.Vector3(.72, .55, .37).normalize(), amber = new T.Vector3(-.71, .28, -.65).normalize()
  const cool = new T.Color('#d6f5ff'), warm = new T.Color('#ffae7d')
  const overhead = new T.Color('#58829a'), earth = new T.Color('#22362e')
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const lat = ((y + .5) / h - .5) * Math.PI, lon = ((x + .5) / w - .5) * 2 * Math.PI
      const ray = new T.Vector3(Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat))
      const c = earth.clone().lerp(overhead, T.MathUtils.smoothstep(ray.y, -.15, .7))
      c.add(cool.clone().multiplyScalar(12 * Math.max(0, ray.dot(white)) ** 22))
      c.add(warm.clone().multiplyScalar(5 * Math.max(0, ray.dot(amber)) ** 35))
      data.set([c.r, c.g, c.b, 1], (y * w + x) * 4)
    }
  }
  const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.needsUpdate = true
  return tex
}

function lightScene(scene: T.Scene, night: boolean) {
  const group = new T.Group()
  const sky = skyDome(night)
  const key = new T.DirectionalLight(night ? '#cbf2ff' : '#fff0cf', night ? 1.38 : 2.30)
  if (night) key.position.set(-29, 23, -23)
  else key.position.set(28, 44, 23)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: .5, far: 143 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.bias = -.00030
  key.shadow.normalBias = .025
  key.shadow.mapSize.set(2048, 2048)
  const fill = new T.DirectionalLight(night ? '#a4c9e5' : '#d0f4f2', night ? .21 : .68)
  if (night) fill.position.set(22, 12, 8)
  else fill.position.set(-24, 16, -30)
  const ambient = new T.HemisphereLight(
    night ? '#7daec6' : '#def5ff',
    night ? '#625765' : '#8e9e91',
    night ? .36 : 1.18,
  )
  const keyOffset = key.position.clone()
  group.add(sky, key, key.target, fill, ambient)
  const oldEnv = scene.environment, oldIntensity = scene.environmentIntensity
  const reflection = night ? stormReflections() : null
  if (reflection) {
    scene.environment = reflection
    scene.environmentIntensity = .27
  }
  const oldFog = scene.fog
  const fog = night ? new T.FogExp2('#203d4a', .026) : new T.Fog('#a8d6ca', 52, 146)
  scene.fog = fog
  const rain = night ? rainfall() : null
  if (rain) group.add(rain)
  scene.add(group)
  return {
    lights: [key, fill, ambient],
    sky,
    fog,
    rain,
    update(t: number) {
      if (rain) rain.material.uniforms.seconds!.value = t
    },
    /** Moves the key light and its shadow area to stay over (x, z), for a camera that walks the whole park. */
    follow(x: number, z: number) {
      key.position.set(x + keyOffset.x, keyOffset.y, z + keyOffset.z)
      key.target.position.set(x, 0, z)
    },
    dispose() {
      group.removeFromParent()
      if (scene.fog === fog) scene.fog = oldFog
      if (reflection && scene.environment === reflection) {
        scene.environment = oldEnv
        scene.environmentIntensity = oldIntensity
      }
      reflection?.dispose()
      key.dispose()
      sky.geometry.dispose()
      sky.material.dispose()
      rain?.geometry.dispose()
      rain?.material.dispose()
    },
  }
}

export type SceneLighting = ReturnType<typeof lightScene>

export const builderDay = (scene: T.Scene) => lightScene(scene, false)
export const breachNight = (scene: T.Scene) => lightScene(scene, true)
