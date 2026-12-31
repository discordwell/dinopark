/**
 * The skinned bodies' hide (body.ts), lit and wetted as the kit's own cuts are (`wetGLSL`), so a body and the skull on it are
 * one animal. What it adds: the mark a kind is known by, seen where a light falls; and where a round has met it.
 *
 * `flesh`, per vertex: rgb the coat (display values), a how wet it lies (0 a claw, 1 hide, more a new wound's own shine).
 * `mark`, per vertex: how much of the kind's one mark is on it; below 0, bare horn, which no coat is painted over.
 */
import * as T from 'three'
import { SPANS, WEAR, PART, markGLSL, shineGLSL, wearOf, wornGLSL } from '../../assets/looks/brochure/bodies/markings.ts'
import type { SpeciesId } from '../../contract/park.ts'
import type { Look as Traits } from '../../core/data/genes.ts'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { SAYS } from '../../assets/looks/brochure/illumination.ts'
import { wetGLSL } from './wetSkin.ts'

const f = (n: number) => n.toFixed(4)

export interface HideUniforms {
  /** Where rounds have met it: bind-space place and radius in metres, up to three. */
  readonly wounds: { value: T.Vector4[] }
  readonly markInk: { value: T.Color }
  /** The coat the player painted it, or it was born in (rgb, display values), and that of its back and its crown (R278); w 0 where nature's is left (R257). */
  readonly dye: { value: T.Vector4 }
  readonly dyeBack: { value: T.Vector4 }
  /** What its genes show on its hide (markings.ts wornGLSL). */
  readonly ownMarks: { value: T.Vector4 }
  readonly ownSkin: { value: T.Vector2 }
  readonly ownSpan: { value: T.Vector3 }
}

/** Puts on a hide what an animal's genes show there. */
export function wear(own: HideUniforms, kind: SpeciesId, look: Traits | undefined): void {
  const [a, b] = look?.markings ?? [], { unit, rump, withers, eyes } = SPANS[kind]
  own.ownMarks.value.set(a ? wearOf(a.what) : 0, a?.n ?? 0, b ? wearOf(b.what) : 0, b?.n ?? 0)
  own.ownSkin.value.set(look?.throat ?? 0, look?.glow ?? 0)
  own.ownSpan.value.set(rump / unit, withers / unit, eyes / unit)
}

export function hide(markInk: number): { material: T.ShaderMaterial; own: HideUniforms } {
  const own: HideUniforms = {
    wounds: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] },
    markInk: { value: new T.Color().setHex(markInk, T.LinearSRGBColorSpace) },
    dye: { value: new T.Vector4() },
    dyeBack: { value: new T.Vector4() },
    ownMarks: { value: new T.Vector4() },
    ownSkin: { value: new T.Vector2() },
    ownSpan: { value: new T.Vector3() },
  }
  const shop = lookStock('breach')
  const material = new T.ShaderMaterial({
    uniforms: { ...shop.lightUniforms, scales: { value: shop.maps.scales }, ...own },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec4 flesh;
      attribute float mark;
      attribute vec4 pelt;
      uniform vec2 viewport;
      varying vec4 vFlesh, vPelt;
      varying float vMark;
      varying vec3 vWorld, vNorm, vBind;
      void main() {
        vBind=position; vFlesh=flesh; vMark=mark; vPelt=pelt;
        vec3 objectNormal=normal;
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        vec3 transformed=position;
        #include <skinning_vertex>
        mat4 place=modelMatrix;
        #ifdef USE_INSTANCING
          place=place*instanceMatrix;
        #endif
        vec4 w=place*vec4(transformed,1.);
        vWorld=w.xyz;
        vNorm=mat3(place)*objectNormal;
        gl_Position=projectionMatrix*viewMatrix*w;
        if(gl_Position.w>${f(NIGHT_PRINT.snap.beyondMetres)}) {
          vec2 grid=viewport*${f(NIGHT_PRINT.snap.perPixel / 2)};
          gl_Position.xy=floor(gl_Position.xy/gl_Position.w*grid+.5)/grid*gl_Position.w;
        }
      }`,
    fragmentShader: `
      ${wetGLSL}
      uniform sampler2D scales;
      uniform vec4 wounds[3];
      uniform vec3 markInk;
      uniform vec4 dye, dyeBack;
      ${markGLSL}
      ${wornGLSL}
      ${shineGLSL}
      varying vec4 vFlesh, vPelt;
      varying float vMark;
      varying vec3 vWorld, vNorm, vBind;
      void main() {
        vec3 ray=vWorld-cameraPosition;
        float r=length(ray);
        vec3 eye=ray/max(r,1e-4);
        // Half the facet, half the round of it: planes that catch a light one at a time, and still a body.
        vec3 facet=normalize(cross(dFdx(vWorld),dFdy(vWorld)));
        if(dot(facet,eye)>0.) facet=-facet;
        vec3 n=normalize(mix(normalize(vNorm),facet,.45));
        vec2 st=vBind.zy+vBind.x*vec2(.75,.28);
        float scale=mix(texture2D(scales,st*2.6).r,texture2D(scales,st*.61).r,smoothstep(.9,2.2,r));
        float blot=texture2D(scales,st*.13).r;
        vec3 coat=vFlesh.rgb*(.78+.4*blot);
        coat=mix(coat,markInk*(.75+.4*scale),max(0.,vMark));
        float film=vFlesh.a;
        // What it was born with lies on the hide under the rain: bars and spots gone dark, which is all of them a poor light needs.
        int worn=wornAt(vPelt);
        vec4 bare=peltSkin(worn);
        if(bare.a>0.) coat=.42*bare.rgb*(.7+.6*blot);
        else if(worn>0 && worn!=${WEAR.shines}) { float m=peltMark(vPelt.xyz,worn); coat=mix(coat*1.22,coat*.2,m); film*=1.-.35*m; }
        // Horn, beak and eyes are nobody's to paint (mark below 0). Of two coats the second is its back's, and its crown's.
        bool over=int(vPelt.w+.5)==${PART.grown} || vPelt.y>.42*length(vPelt.xy);
        vec4 paint=over && vPelt.w>.5 ? dyeBack : dye;
        if(bare.a>0.) paint.a=0.;
        paint.a*=smoothstep(-.6,-.1,vMark);
        // A night in the open: mud has dried on it in places and run in others.
        float mud=smoothstep(.5,.85,blot);
        paint.rgb=mix(paint.rgb,vec3(.42,.36,.27),.4*mud);
        // A round's place: a dark wet hole that has run down from where it is.
        for(int i=0;i<3;i++) if(wounds[i].w>0.) {
          vec3 d=vBind-wounds[i].xyz;
          d.y=d.y<0.?d.y*.42:d.y*1.35;
          float in_=1.-smoothstep(wounds[i].w*.45,wounds[i].w,length(d)+.05*(blot-.5));
          coat=mix(coat,vec3(.13,.012,.010),in_*.94);
          paint.a*=1.-in_;
          film=mix(film,.55,in_);
        }
        vec3 c, glow, bounce;
        vec2 spot;
        float colour, light, torch;
        wetHide(coat,paint,film,n,vWorld,eye,r,scale,c,glow,spot,colour,light,bounce,torch);
        // A belly that shines: the one light in the dark that is not a lamp, and comes nearer.
        if(worn==${WEAR.shines}) c+=shineOf(vPelt.y/max(length(vPelt.xy),.001),scale,r);
        gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),${SAYS.lives.toFixed(2)});
      }`,
  })
  return { material, own }
}
