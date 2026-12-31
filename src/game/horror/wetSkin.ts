import * as T from 'three'
import { SAYS, lightGLSL } from '../../assets/looks/brochure/illumination.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { WEAR, markGLSL, shineGLSL } from '../../assets/looks/brochure/bodies/markings.ts'
import { coatInk, dayCoats, nightCoats, wornTin } from '../../assets/looks/brochure/coats.ts'

// The last components of paint from Cut. Leave the original kit's numbers to
// the legs, herd and prey, whose foot and fall solvers still own their meshes.
export const hide = 90,
  hollow = 91,
  enamel = 92,
  iris = 93,
  cornea = 94,
  wound = 95,
  /** The inside of a mouth: no sky reaches it, only your own light and a lamp's, and they find red there. */
  gum = 96

/**
 * How a wet hide takes a light, for the kit's own cuts (below) and the skinned bodies (hide.ts) alike: `wetHide` gives its
 * colour under the lamps and the torch and the cold sheen the sky leaves on its upper edges; `overAir` puts the fog on it.
 */
export const wetGLSL = `
${lightGLSL}
// R257. paint: the coat the player gave it by day (its a: it has one). In the fog it is one more dark wet hide; where a
// light falls on it, or it stands within a few metres of you, his colour is there under the wet, its darks kept dark.
void wetHide(vec3 base, vec4 paint, float film, vec3 n, vec3 world, vec3 eye, float r, float scale,
             out vec3 c, out vec3 glow, out vec2 spot, out float colour, out float light, out vec3 bounce, out float torch){
  float facing=clamp(dot(-eye,n),0.,1.);
  float sky=max(0.,n.y);
  float side=1.-facing;
  vec3 shine;
  illuminate(world,n,eye,r,0.,4,0.,light,bounce,shine,glow,spot);
  // Grain is locked to the moving piece. A narrow sky reflection breaks
  // on the upper edges. The underside has only the torch to show it.
  float grain=mix(.71+.47*scale,1.,smoothstep(3.,11.,r));
  colour=smoothstep(.06,.59,light+length(bounce));
  torch=exp(-dot(spot,spot)*dp.eye.spread*mix(.12,1.,smoothstep(0.,max(.001,dp.eye.widens),r)))*(1.-smoothstep(2.,dp.eye.by,r));
  float near=1.-smoothstep(3.5,9.,r);
  float known=paint.a*max(smoothstep(.09,.5,light+length(bounce)),.9*near);
  float value=luma(base);
  // R381: a lamp held on it (dp.eye turned up, storm.ts) finds the coat itself under the wet.
  float held=torch*smoothstep(.8,1.8,dp.eye.power);
  vec3 his=mix(vec3(luma(paint.rgb)),paint.rgb,.78+.22*held)*(.03+1.4*value)*(1.-.3*smoothstep(.35,1.1,light+luma(bounce)));
  base=mix(mix(vec3(value),base,.19+.81*colour),his,known);
  c=base*(light+bounce+(.165+.27*sky)*skylight)*grain;
  // A few steps off, the eyes have got used to the dark.
  c+=his*known*near*(.1+.1*facing)*grain;
  vec3 wet=wetSheen(world,n,eye,torch,scale);
  // Water on a painted coat is seen through to the coat, and keeps its own colour: tinted, it would be metal.
  wet*=1.-(.5+.38*held)*known;
  if(dp.interior){
    vec3 cameraN=mat3(viewMatrix)*n;
    float red=max(0.,dot(cameraN,vec3(-.93,.32,-.13)));
    wet+=vec3(.71,.126,.039)*pow(red,3.)*(.31+.83*side);
    wet+=vec3(.19,.23,.26)*pow(max(0.,dot(cameraN,vec3(.88,.41,.18))),4.);
  }
  c+=wet*film*grain*grain;
}
vec3 overAir(vec3 c, vec3 glow, vec2 spot, vec3 eye, float r, float colour){
  // 13 to 25 m in the night's common air (storm.ts). Where that is open one sees farther (FirstPersonView.over), and a body out there is a dark shape before the sky:
  // held to 25 m it had the sky's own colour from there on, and a tyrannosaurus going by at 30 m was a pale place between black trees (R371, 158).
  float f=smoothstep(dp.fog.near+5.,dp.fog.far-1.,r);
  vec3 air=horizon(eye,time)+dp.fog.colour;
  // Beyond the beam the water film loses its fine reflections first.
  c*=1.-.27*smoothstep(10.,19.,r)*(1.-colour);
  // And out there, where the air is open, nothing of the sky's light on its back is made out: it is black before it (R374, 179: its back was as pale as the mist it went by in).
  c*=1.-.6*smoothstep(18.,27.,r)*smoothstep(27.,36.,dp.fog.far)*(1.-colour);
  return mix((c+glow)*vignette(spot),air,f*f*f);
}
`

/**
 * How each of the kit's cuts is wet. An animal's hide has scales and a film of water on it. A man is in soaked cloth: it drinks the light, it
 * has no grain but its own, and within a few metres its colour is there, for one of six is to be told from another. Blood is dark and shines.
 */
const FINISH = {
  // From less than an arm's length its scales are smaller ones: the large, so near, were square patches.
  hide: { ink: '(.25 + y*.35)*mix(vec3(y),paint.rgb,.29)', coat: '', film: '1.', grain: 'mix(texture2D(scales,st*2.6).r,texture2D(scales,st*.61).r,smoothstep(.9,2.2,r))' },
  cloth: { ink: '(.2 + y*.42)*mix(vec3(y),paint.rgb,.55)*vec3(.9,.98,1.05)', coat: 'coat=vec4(paint.rgb,.8);', film: '.3', grain: '.95' },
  blood: { ink: '(.5 + .6*y)*vec3(.5,.2,.19)', coat: 'coat=vec4(.46,.035,.03,1.);', film: '.22', grain: '.6+.4*texture2D(scales,st*.17).r' },
} as const

/** The stock the kit's own cuts are drawn in, wet. */
export function wetSkin(of: keyof typeof FINISH = 'hide') {
  const finish = FINISH[of]
  const shop = lookStock('breach')
  const swatches = Object.values(coatInk).map((c) => new T.Color(c).convertLinearToSRGB())
  const stock = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...shop.lightUniforms, scales: { value: shop.maps.scales }, swatches: { value: swatches } },
    vertexShader: `
      attribute vec4 paint, pelt;
      varying vec3 world, norm, skin;
      varying vec4 ink, coat, wear;
      uniform vec3 swatches[6];
      ${wornTin}
      void main(){
        mat4 part = modelMatrix;
        #ifdef USE_INSTANCING
        part *= instanceMatrix;
        #endif
        world = (part * vec4(position, 1.)).xyz;
        // Both the neck and the articulated links stretch along their axes.
        mat3 axes=mat3(part);
        vec3 size2=vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
        norm=normalize(axes*(normal/max(size2,vec3(.000001))));
        skin = position;
        ink = paint;
        if(paint.w<89.) {
          float y = dot(paint.rgb,vec3(.26,.61,.13));
          ink.rgb = ${finish.ink};
          if (paint.w==8.) ink.rgb=vec3(.23,.19,.11);
        }
        // A coat of one tin or of two (R278), by the number the day and the kit's own night lay it by.
        float number=uv.x>=${nightCoats}. ? uv.x-${nightCoats}. : uv.x-${dayCoats}.;
        float tin=number>=0. ? wornTin(number,wornOver(normal,pelt)) : -1.;
        coat=vec4(0.);
        if(tin>=0. && (ink.w==90. || ink.w<8. || ink.w==26. || ink.w==27.)) coat=vec4(swatches[int(tin+.5)],1.);
        wear=pelt;
        ${finish.coat}
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      ${wetGLSL}
      varying vec3 world, norm, skin;
      varying vec4 ink, coat, wear;
      uniform sampler2D scales;
      ${markGLSL}
      ${shineGLSL}
      void main(){
        vec3 ray=world-cameraPosition;
        float r=length(ray);
        if(r>=dp.fog.far) discard;
        vec3 eye=ray/r;
        vec3 n=normalize(gl_FrontFacing?norm:-norm);
        int tissue=int(ink.w+.5);
        vec2 st=(skin.zy+skin.x*vec2(.75,.28));
        vec3 c, glow, bounce;
        vec2 spot;
        float colour, light, torch;
        float grainAt=${finish.grain};
        // What an animal of its own was born with lies on these cuts by the facet (markings.ts), as by day.
        int worn=int(wear.w+.5);
        vec3 own=ink.rgb;
        vec4 his=coat;
        vec4 bare=peltSkin(worn);
        if(bare.a>0.) { own=.42*bare.rgb; his.a=0.; }
        else if(worn>0 && worn<${WEAR.throat}) own*=mix(1.2,.2,peltMark(wear.xyz,worn));
        wetHide(own,his,tissue==92?.21:${finish.film},n,world,eye,r,grainAt,c,glow,spot,colour,light,bounce,torch);
        if(tissue==91) c*=.44;
        else if(tissue==92) c=ink.rgb*(.24+.24*torch*(1.-smoothstep(2.5,5.,r))+.3*light+.41*bounce);
        else if(tissue==93 || tissue==94) c=ink.rgb*clamp(.08+torch*1.3+light+length(bounce)*.6,0.,1.);
        else if(tissue==95) c=ink.rgb*(.52+light+.4*bounce);
        else if(tissue==96) {
          // Darker the farther in, and wet: spit on every edge that faces him.
          float in_=smoothstep(.02,.5,skin.z);
          c=ink.rgb*mix(.3,1.12,in_)*(.05+.3*torch*(.2+.8*pow(clamp(dot(-eye,n),0.,1.),2.))+.7*light+.4*bounce)*(.7+.6*grainAt)+vec3(.5,.42,.36)*.1*torch*smoothstep(.62,.9,grainAt)
            +vec3(.8,.72,.66)*in_*(.34*torch*pow(clamp(dot(-eye,n),0.,1.),14.)+.1*pow(max(0.,n.y),3.))*(.4+.6*grainAt);
        }
        if(worn==${WEAR.shines}) c+=shineOf(wear.y/max(length(wear.xy),.001),grainAt,r);
        gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),${SAYS.lives.toFixed(2)});
      }`,
  })
  Object.assign(stock.defaultAttributeValues, { pelt: [0, 0, 0, 0] })
  return stock
}
