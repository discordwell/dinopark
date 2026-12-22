/**
 * The skinned bodies' hide (body.ts), lit and wetted as the kit's own cuts are (`wetGLSL`), so a body and the skull on it are
 * one animal. What it adds: the mark a kind is known by, seen where a light falls; and where a round has met it.
 *
 * `flesh`, per vertex: rgb the coat (display values), a how wet it lies (0 a claw, 1 hide, more a new wound's own shine).
 * `mark`, per vertex: how much of the kind's one mark is on it; below 0, bare horn, which no coat is painted over.
 */
import * as T from 'three'
import { lookStock } from '../../assets/looks/brochure/index.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { wetGLSL } from './wetSkin.ts'

const f = (n: number) => n.toFixed(4)

export interface HideUniforms {
  /** Where rounds have met it: bind-space place and radius in metres, up to three. */
  readonly wounds: { value: T.Vector4[] }
  readonly markInk: { value: T.Color }
  /** The coat the player painted it (rgb, display values); w 0 where he painted none (R257). */
  readonly dye: { value: T.Vector4 }
}

export function hide(markInk: number): { material: T.ShaderMaterial; own: HideUniforms } {
  const own: HideUniforms = {
    wounds: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] },
    markInk: { value: new T.Color().setHex(markInk, T.LinearSRGBColorSpace) },
    dye: { value: new T.Vector4() },
  }
  const shop = lookStock('breach')
  const material = new T.ShaderMaterial({
    uniforms: { ...shop.lightUniforms, scales: { value: shop.maps.scales }, ...own },
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec4 flesh;
      attribute float mark;
      uniform vec2 viewport;
      varying vec4 vFlesh;
      varying float vMark;
      varying vec3 vWorld, vNorm, vBind;
      void main() {
        vBind=position; vFlesh=flesh; vMark=mark;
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
      uniform vec4 dye;
      varying vec4 vFlesh;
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
        float scale=texture2D(scales,st*.61).r;
        float blot=texture2D(scales,st*.13).r;
        vec3 coat=vFlesh.rgb*(.78+.4*blot);
        coat=mix(coat,markInk*(.75+.4*scale),max(0.,vMark));
        float film=vFlesh.a;
        // Horn, beak and eyes are nobody's to paint (mark below 0).
        vec4 paint=dye;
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
        gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),1.);
      }`,
  })
  return { material, own }
}
