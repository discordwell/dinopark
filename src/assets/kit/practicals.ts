import * as T from 'three'
import { batch, block, clay, type Vec } from './forms.ts'
import { foot, ochre, steel } from './palette.ts'

export interface Lamp {
  pos: Vec
  color: string
  intensity: number
}

export function practicals(scene: T.Scene, lamps: readonly Lamp[], night: boolean) {
  const g = new T.Group(), m = clay()
  for (const { pos: [x, y, z], color, intensity } of lamps) {
    const low = y < 1
    block(g, m, foot, [x, .16, z], [low ? .53 : .80, .32, low ? .53 : .80], .04)
    block(g, m, steel, [x, y / 2, z], [.21, y, .21])
    block(g, m, ochre, [x, low ? .39 : 1.14, z], [.23, .13, .23])
    block(g, m, steel, [x, y + .17, z], [low ? .55 : 1.55, .28, low ? .56 : .67], .04)
    const lens = new T.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: night ? 2.3 : .13 })
    for (const dx of low ? [0] : [-.37, .37]) {
      block(g, lens, '#ffffff', [x + dx, y, z], [low ? .38 : .61, low ? .27 : .18, low ? .39 : .60], .04)
    }
    if (low) {
      for (const dx of [-.214, .214]) {
        for (const dz of [-.214, .214]) {
          block(g, m, steel, [x + dx, y, z + dz], [.033, .36, .033])
        }
      }
    }
    if (night) {
      const source = new T.PointLight(color, intensity, low ? 13 : 35, 2)
      source.position.set(x, y - .08, z)
      scene.add(source)
    }
  }
  batch(g)
  scene.add(g)
}

/** Intersect the mirror rays of the actual lamp positions with rippled wet patches. */
export function wetGround(material: T.MeshStandardMaterial, lamps: readonly Lamp[]) {
  material.roughness = .39
  material.customProgramCacheKey = () => 'wet-ground-' + lamps.length
  material.onBeforeCompile = (shader) => {
    shader.defines = { ...shader.defines, LAMP_COUNT: lamps.length }
    shader.uniforms.lampPos = { value: lamps.map((l) => new T.Vector3(...l.pos)) }
    shader.uniforms.lampTint = { value: lamps.map((l) => new T.Color(l.color)) }
    shader.vertexShader = 'varying vec3 wetWorld;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\n wetWorld=(modelMatrix*vec4(transformed,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 wetWorld; \n#if LAMP_COUNT > 0\nuniform vec3 lampPos[LAMP_COUNT]; uniform vec3 lampTint[LAMP_COUNT];\n#endif\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec2 p=wetWorld.xz;
      float pools=smoothstep(-.4,.62,sin(p.x*.92+sin(p.y*.7))+cos(p.y*1.53-p.x*.8)*.48+sin(p.x*3.3+p.y*1.8)*.18);
      diffuseColor.rgb*=mix(.27,.12,pools);
      `,
      ).replace(
        '#include <opaque_fragment>',
        `
      vec3 incoming=normalize(wetWorld-cameraPosition);
      float ripple=sin(p.y*32.+sin(p.x*2.3))*sin(p.x*14.+p.y);
      vec3 ray=reflect(incoming,normalize(vec3(.024*ripple,1.,.047*sin(p.x*21.+p.y*9.))));
      #if LAMP_COUNT > 0
      for(int j=0;j<LAMP_COUNT;j++){
        float shine=max(0.,dot(ray,normalize(lampPos[j]-wetWorld)));
        outgoingLight+=lampTint[j]*pools*(pow(shine,66.)*.43+pow(shine,700.)*1.3);
      }
      #endif
      outgoingLight+=vec3(.014,.031,.047)*pools*pow(1.-abs(incoming.y),2.);
      #include <opaque_fragment>`,
      )
  }
}

import { part } from './forms.ts'

// Each building prototype owns one additive material. Colour, falloff and billboard
// dimensions travel in the geometry so static lamps can share a single batched draw.
type LampBay = { g: T.Group; m: T.Material }
const lightFields = new WeakMap<T.Material, T.MeshBasicMaterial>()

function lightField(
  b: LampBay,
  pos: Vec,
  tint: string,
  width: number,
  height: number,
  strength: number,
  surface: 'halo' | 'beacon' | 'floor' | 'wall' | 'side',
  rectangular = false,
) {
  let mat = lightFields.get(b.m)
  if (!mat) {
    mat = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    })
    mat.forceSinglePass = true
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'attribute vec4 field; attribute float reach; varying vec2 lampUV; varying vec3 profile;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          lampUV = uv * 2. - 1.;
          profile = vec3(field.z, max(0.,field.w), max(0.,-field.w));
          mat3 fixtureBasis = mat3(modelMatrix);
          #ifdef USE_INSTANCING
            fixtureBasis *= mat3(instanceMatrix);
          #endif
          mvPosition.xyz += mat3(viewMatrix) * fixtureBasis * normal * reach;
          vec2 extent = field.xy * vec2(length(fixtureBasis[0]), length(fixtureBasis[1]));
          // A distant navigation beacon retains a few pixels of atmospheric scatter.
          mvPosition.xy += lampUV * max(extent,vec2(profile.z * .013 * -mvPosition.z));
          gl_Position = projectionMatrix * mvPosition;`,
        )
      shader.fragmentShader = 'varying vec2 lampUV; varying vec3 profile;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float d = mix(length(lampUV), max(abs(lampUV.x),abs(lampUV.y)),profile.y);
          float penumbra = mix(exp(-3.5*d*d),1.,profile.y*.52) * (1.-smoothstep(.58,1.,d));
          diffuseColor.a *= min(1.,profile.x*penumbra);`,
        )
          .replace(
            '#include <fog_fragment>',
            `#ifdef USE_FOG
            // Bright air masks the halo in daylight. Fog attenuates a signal without tinting its halo grey.
            float daylight = smoothstep(.10,.58,dot(fogColor,vec3(.21,.72,.07)));
            gl_FragColor.a *= mix(1.,.14,daylight);
            #ifdef FOG_EXP2
              gl_FragColor.a *= max(.68 * profile.z, exp(-.26 * fogDensity * max(0.,vFogDepth)));
            #endif
          #endif`,
          )
    }
    lightFields.set(b.m, mat)
  }
  const halo = surface === 'halo' || surface === 'beacon'
  const plane = new T.PlaneGeometry(halo ? 0 : width, halo ? 0 : height)
  const field = [halo ? width / 2 : 0, halo ? height / 2 : 0, strength, surface === 'beacon' ? -1 : Number(rectangular)]
  plane.setAttribute('field', new T.Float32BufferAttribute([...field, ...field, ...field, ...field], 4))
  if (surface === 'floor') plane.rotateX(-Math.PI / 2)
  if (surface === 'side') plane.rotateY(Math.PI / 2)
  // Expand surface corners only in the colour pass. A spill then has no area
  // in a shadow map, even when the host enables shadows on every asset mesh.
  const positions = plane.getAttribute('position'), normals = plane.getAttribute('normal')
  const reach = [], direction = new T.Vector3()
  for (let i = 0; i < positions.count; i++) {
    direction.fromBufferAttribute(positions, i)
    reach.push(direction.length())
    direction.normalize()
    normals.setXYZ(i, direction.x, direction.y, direction.z)
    positions.setXYZ(i, 0, 0, 0)
  }
  plane.setAttribute('reach', new T.Float32BufferAttribute(reach, 1))
  const mesh = part(b.g, mat, plane, tint, pos)
  mesh.castShadow = mesh.receiveShadow = false
  return mesh
}

/** Air glow centred on a physical lens. Its billboard faces the camera from any approach. */
export function halo(b: LampBay, pos: Vec, tint: string, diameter: number, strength = .65) {
  return lightField(b, pos, tint, diameter, diameter, strength, 'halo')
}

/** Soft pool on the receiving surface. A doorway can project a rectangular footprint. */
export function spill(
  b: LampBay,
  pos: Vec,
  tint: string,
  width: number,
  height: number,
  strength = .55,
  surface: 'floor' | 'wall' | 'side' = 'floor',
  rectangular = false,
) {
  return lightField(b, pos, tint, width, height, strength, surface, rectangular)
}

/** Modelled opal lens, with a hot centre band and darker shoulder so the globe keeps its volume. */
export function signalLens(
  b: LampBay & { luminous: T.Material },
  pos: Vec,
  tint: string,
  radius: number,
  height: number,
) {
  const profile = [[.75, -.5], [1, -.32], [1, .19], [.76, .42], [.36, .50], [0, .50]]
  const geo = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r! * radius, y! * height)), 12)
  const lens = part(b.g, b.luminous, geo, tint, pos)
  const colors = geo.getAttribute('color'), points = geo.getAttribute('position'), color = new T.Color(tint)
  for (let i = 0; i < colors.count; i++) {
    const h = points.getY(i) / height
    const gain = 1.05 + 1.8 * Math.exp(-15 * (h - .08) ** 2)
    colors.setXYZ(i, color.r * gain, color.g * gain, color.b * gain)
  }
  return lens
}

/** Bake local fixture falloff into the shell's finish. The bay can be cloned or rotated as a unit. */
export function fixturePools(material: T.MeshStandardMaterial, lamps: {
  pos: Vec
  tint: string
  reach: Vec
  gain: number
}[], ambient: number) {
  const previous = material.onBeforeCompile
  const fills = lamps.map(({ pos, tint, reach, gain }) => {
    const colour = new T.Color(tint).multiplyScalar(gain)
    return `{
      vec3 d = (fixturePosition - vec3(${pos.map((v) => v.toFixed(3))})) / vec3(${reach.map((v) => v.toFixed(3))});
      outgoingLight += diffuseColor.rgb * vec3(${colour.toArray().map((v) => v.toFixed(4))}) * exp(-dot(d,d)*2.)
        * smoothstep(-.04,.32,dot(normalize(fixtureNormal),normalize(vec3(${
      pos.map((v) => v.toFixed(3))
    })-fixturePosition)));
    }`
  }).join('\n')
  material.onBeforeCompile = function (shader, renderer) {
    previous.call(this, shader, renderer)
    shader.vertexShader = 'varying vec3 fixturePosition; varying vec3 fixtureNormal;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nfixturePosition=position; fixtureNormal=normal;',
    )
    shader.fragmentShader = 'varying vec3 fixturePosition; varying vec3 fixtureNormal;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        // The brochure scene reads these same fixtures through the room's light resolver.
        `#ifndef LOOK_LIT\noutgoingLight *= ${ambient.toFixed(3)};\n${fills}\n#endif\n#include <opaque_fragment>`,
      )
  }
  // Different rooms have different fixture positions; Three caches shader programs across materials.
  material.customProgramCacheKey = () => 'fixture-pools:' + ambient + fills
}

/** Opal architectural glass transmits more light near the fixture. Bake the gradient before batching. */
export function glowingPane(
  b: LampBay & { luminous: T.Material },
  geo: T.BufferGeometry,
  pos: Vec,
  sill: string,
  crown: string,
) {
  const mesh = part(b.g, b.luminous, geo, sill, pos), points = geo.getAttribute('position')
  geo.computeBoundingBox()
  const bounds = geo.boundingBox!, bottom = bounds.min.y, height = bounds.max.y - bottom
  const low = new T.Color(sill), high = new T.Color(crown), color = new T.Color()
  const pigment = geo.getAttribute('color')
  for (let i = 0; i < points.count; i++) {
    color.lerpColors(low, high, (points.getY(i) - bottom) / height)
    pigment.setXYZ(i, color.r, color.g, color.b)
  }
  return mesh
}

/** A high-radiance face still has a coloured core after the surrounding housing is lost in storm fog. */
export function buildingEmitter() {
  const mat = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      `
      #if defined(USE_FOG) && defined(FOG_EXP2)
        float opticalDepth = .44 * fogDensity * vFogDepth;
        gl_FragColor.rgb = mix(fogColor,gl_FragColor.rgb,exp(-opticalDepth*opticalDepth));
      #else
        #include <fog_fragment>
      #endif`,
    )
  }
  return mat
}

/** Depth-tested long-range scatter for the elevated evacuation signal. */
export function navigationHalo(b: LampBay, pos: Vec, tint: string, diameter: number) {
  return lightField(b, pos, tint, diameter, diameter, .92, 'beacon')
}

/** Opt a finished bank of additive fields into the park's day/night transition.
 * Both sky presets supply fog. Linear luminance is about .04 in rain and .60 in sun.
 * Keep the physical lenses visible even when the air and ground wash out. */
export function fadeInDaylight(b: LampBay) {
  const fields = lightFields.get(b.m)
  if (!fields) return
  fields.onBeforeRender = (_renderer, scene) => {
    const sky = scene.fog?.color
    const brightness = sky ? .2126 * sky.r + .7152 * sky.g + .0722 * sky.b : 1
    fields.opacity = 1 - T.MathUtils.smoothstep(brightness, .08, .48)
  }
}
