import { DoubleSide, Group, ShaderMaterial } from 'three'
import { getAsset } from '../../../registry.ts'
import { assetSpec, type AssetName } from '../../../../contract/asset-names.ts'
import type { AssetInstance } from '../../../../contract/assets.ts'
import { Cut, instance, tile, type V } from '../ink.ts'
import { lookStock, type Light } from '../press.ts'
import { lightGLSL } from '../illumination.ts'
import { worldLights } from '../lights.ts'
import { signFragment } from '../wayout.ts'

export function cut() {
  return new Cut(lookStock('breach'))
}

export function kit(name: AssetName, variant = 0, clip?: string) {
  const a = getAsset(name, assetSpec(name).size, variant, 'breach')
  if (clip) a.setPose(clip, 0)
  return a
}

// Keep child disposers (including the spare gate poses). Publish one set
// of local fixtures even when the level places the group at an angle.
export class SetPiece {
  root = new Group()
  lights: Light[] = []
  children: AssetInstance[] = []
  add(a: AssetInstance, at: V, yaw = 0) {
    a.root.position.set(...at)
    a.root.rotation.y = yaw
    this.root.add(a.root)
    this.children.push(a)
    return a
  }
  finish(lengths: Record<string, number> = {}, pose?: (clip: string, t: number) => void) {
    const lamps = this.children.flatMap((a) => worldLights(a.root))
    this.root.userData.lights = [...this.lights, ...lamps]
    const asset = instance(this.root, lengths, pose)
    const own = [...this.root.children].filter((o) => !this.children.some((a) => a.root === o))
    asset.dispose = () => {
      for (const a of this.children) a.dispose()
      for (const o of own) instance(o).dispose()
    }
    return asset
  }
}

// The runway, skyline and lit facades project through the same last
// metres as the station. Keep depth monotonic (including between two
// wing edges), the kit's air and print, and the 34 m near-world cut.
let distant: ShaderMaterial | undefined
function floodStock() {
  return (distant ??= new ShaderMaterial({
    side: DoubleSide,
    uniforms: lookStock('breach').stock.uniforms,
    vertexShader: `
      attribute vec4 paint;
      varying vec4 ink;
      varying vec3 world, norm;
      varying vec2 st;
      uniform vec2 viewport;
      void main() {
        ink=paint;
        st=uv;
        norm=mat3(modelMatrix)*normal;
        vec4 at=modelMatrix*vec4(position,1.);
        vec4 eye=viewMatrix*at;
        // Local XY is sign artwork, in print pixels about the foot.
        if (paint.w==${tile.wayOut}.) {
          at=modelMatrix*vec4(0.,0.,0.,1.);
          eye=viewMatrix*at;
          float unit=max(.092,-eye.z*2./(projectionMatrix[1][1]*viewport.y));
          eye.xy+=position.xy*unit;
          eye.z+=position.z*.03;
        }
        if (paint.w==${tile.sky}.) {
          vec3 town=modelMatrix[3].xyz;
          vec3 offset=cameraPosition-town;
          float span=length(offset.xz);
          float unit=max(1.,span/1310.);
          vec3 right=normalize(vec3(offset.z,0.,-offset.x));
          float h=position.y<0.?position.y*max(unit,span/470.):position.y*unit;
          at.xyz=town+right*position.x*unit+vec3(0.,h,0.);
          eye=viewMatrix*at;
          // Separate the roofs, wall and window layers in the last
          // fraction of the depth buffer even several zones away.
          eye.z+=position.z*unit;
        }
        world=at.xyz;
        gl_Position=projectionMatrix*eye;
        if (gl_Position.w>32.) {
          gl_Position.z=gl_Position.w-.0105;
          if(paint.w==${tile.sky}.) gl_Position.z+=gl_Position.w*(.0000015-.0000005*position.z);
        }
      }`,
    fragmentShader: `
      varying vec3 world, norm;
      varying vec4 ink;
      varying vec2 st;
      uniform sampler2D sheet;
      ${lightGLSL}
      ${signFragment}
      void main() {
        vec3 ray=world-cameraPosition;
        float r=length(ray);
        int kind=int(ink.w+.5);
        vec3 air=horizon(normalize(ray),time);
        vec3 c=ink.rgb;
        float fade=smoothstep(62.,91.,r);
        if(kind==${tile.wayOut}) {
          if(r<23.) discard;
          if(ink.b<.01) c=signInk(st,ink.rgb);
          fade=smoothstep(260.,310.,r);
        } else if(kind==${tile.socket}) {
          if(!gl_FrontFacing) discard;
          c=signInk(st,ink.rgb);
        } else if(kind==${tile.sky}) {
          fade=max(.07*smoothstep(500.,2500.,r),smoothstep(.028,.071,-ray.y/r));
        } else if(kind==${tile.navigation}) {
          fade=smoothstep(130.,200.,r);
        } else if(kind!=${tile.lens}) {
          bool plane=kind==${tile.aircraft};
          vec3 n=normalize(norm);
          float flood=max(0.,dot(gl_FrontFacing?n:-n,normalize(vec3(-.45,.75,.6))));
          c*=vec3(.79,.97,.91)*(plane?.31+.49*flood:.20+.36*flood);
          fade=plane ? .19*smoothstep(34.,150.,r)+.81*smoothstep(190.,260.,r) : fade;
        }
        if(fade>=1.) discard;
        vec2 spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
        gl_FragColor=vec4(screen(mix(c*vignette(spot),air,fade)),1.);
      }`,
  }))
}

export function landmark(m: Cut) {
  const mesh = m.finish(false)
  mesh.material = floodStock()
  mesh.frustumCulled = false
  return mesh
}

// Lay the three existing sheet strips back together at physical size.
// Unlike the mast, a socket stays fixed even seen almost edge on.
export function bolt(m: Cut, on: boolean, [x, y, z]: V, size: number) {
  const prev = m.surface
  m.surface = tile.socket
  let top = y + size / 2
  for (const [i, v] of [209, 337, 504].entries()) {
    const h = i === 2 ? 4 : 6,
      low = top - (size * h) / 16,
      w = size / 2
    m.quad(
      '#ffffff',
      [x - w, low, z],
      [x + w, low, z],
      [x + w, top, z],
      [x - w, top, z],
      [on ? 80 : 48, v * 2, 32, h * 2],
    )
    top = low
  }
  m.surface = prev
}
