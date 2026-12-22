import * as T from 'three'
import { lightGLSL } from '../../assets/looks/brochure/illumination.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { coatInk } from '../../assets/looks/brochure/coats.ts'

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
  torch=exp(-dot(spot,spot)*dp.eye.spread)*(1.-smoothstep(2.,dp.eye.by,r));
  float known=paint.a*max(smoothstep(.09,.5,light+length(bounce)),.9-.9*smoothstep(3.5,9.,r));
  float value=luma(base);
  vec3 his=mix(vec3(luma(paint.rgb)),paint.rgb,.9)*(.1+1.25*value);
  base=mix(mix(vec3(value),base,.19+.81*colour),his,known);
  vec3 skylight=vec3(.52,.70,.80);
  c=base*(light+bounce+(.165+.27*sky)*skylight)*grain;
  vec3 wet=skylight*(.295*side*side*(.24+sky)+.083*sky*sky);
  wet+=vec3(.75,.91,1.)*pow(facing,39.)*.23*torch;
  for(int i=0;i<min(5,lightCount(world.y));i++) {
    vec3 delta=lamps[i].xyz-world;
    float rr=dot(delta,delta);
    float q=1.-rr*falloff[i].x;
    if(q>0.){
      float h=max(0.,dot(normalize(normalize(delta)-eye),n));
      wet+=tint[i].rgb*(.25*pow(h,34.)+.38*pow(h,119.))*q*min(1.,falloff[i].y);
    }
  }
  vec3 reflected=reflect(eye,n);
  float strip=smoothstep(.3,.86,reflected.y);
  float breakUp=smoothstep(.28,.86,scale);
  wet+=skylight*(strip*(.101+.118*breakUp)+.035*sky);
  if(dp.interior){
    vec3 cameraN=mat3(viewMatrix)*n;
    float red=max(0.,dot(cameraN,vec3(-.93,.32,-.13)));
    wet+=vec3(.71,.126,.039)*pow(red,3.)*(.31+.83*side);
    wet+=vec3(.19,.23,.26)*pow(max(0.,dot(cameraN,vec3(.88,.41,.18))),4.);
  }
  c+=wet*film*grain*grain;
}
vec3 overAir(vec3 c, vec3 glow, vec2 spot, vec3 eye, float r, float colour){
  float f=smoothstep(13.,25.,r);
  vec3 air=horizon(eye,time)+dp.fog.colour;
  // Beyond the beam the water film loses its fine reflections first.
  c*=1.-.27*smoothstep(10.,19.,r)*(1.-colour);
  return mix((c+glow)*vignette(spot),air,f*f*f);
}
`

export function wetSkin() {
  const shop = lookStock('breach')
  const swatches = Object.values(coatInk).map((c) => new T.Color(c).convertLinearToSRGB())
  return new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...shop.lightUniforms, scales: { value: shop.maps.scales }, swatches: { value: swatches } },
    vertexShader: `
      attribute vec4 paint;
      varying vec3 world, norm, skin;
      varying vec4 ink, coat;
      uniform vec3 swatches[6];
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
          ink.rgb = (.25 + y*.35)*mix(vec3(y),paint.rgb,.29);
          if (paint.w==8.) ink.rgb=vec3(.23,.19,.11);
        }
        int tin = int(uv.x+.5);
        if(tin>=152) tin-=52;
        coat=vec4(0.);
        if(tin>=100 && tin<106 && (ink.w==90. || ink.w<8. || ink.w==26. || ink.w==27.)) coat=vec4(swatches[tin-100],1.);
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }`,
    fragmentShader: `
      ${wetGLSL}
      varying vec3 world, norm, skin;
      varying vec4 ink, coat;
      uniform sampler2D scales;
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
        float grainAt=texture2D(scales,st*.61).r;
        wetHide(ink.rgb,coat,tissue==92?.21:1.,n,world,eye,r,grainAt,c,glow,spot,colour,light,bounce,torch);
        if(tissue==91) c*=.44;
        else if(tissue==92) c=ink.rgb*(.24+.24*torch*(1.-smoothstep(2.5,5.,r))+.3*light+.41*bounce);
        else if(tissue==93 || tissue==94) c=ink.rgb*clamp(.08+torch*1.3+light+length(bounce)*.6,0.,1.);
        else if(tissue==95) c=ink.rgb*(.52+light+.4*bounce);
        else if(tissue==96) c=ink.rgb*(.05+.3*torch*(.2+.8*pow(clamp(dot(-eye,n),0.,1.),2.))+.7*light+.4*bounce)*(.7+.6*grainAt)+vec3(.5,.42,.36)*.1*torch*smoothstep(.62,.9,grainAt);
        gl_FragColor=vec4(screen(overAir(c,glow,spot,eye,r,colour),.45),1.);
      }`,
  })
}
