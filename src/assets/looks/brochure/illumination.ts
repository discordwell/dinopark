import { tile, type V } from './ink.ts'
import { NIGHT_PRINT as print } from '../../../core/data/look.ts'

export const lampSlots = 16
export const nightDefaults = {
  /** The fog closes radially from `near` to `far` metres into the black, where a low bank of mist (`bank` at the horizon, thinning by `sharpness` above and below `at`) is all that shows. */
  fog: { near: 10, far: 34, bank: 0.078, sharpness: 13, at: 0.019, colour: [0, 0, 0] as Readonly<V> },
  /** Light without a lamp: ambient plus a Lambert term toward `toward` (normalised in the shader). */
  ambient: 0.036,
  lambert: 0.081,
  toward: [0.5, 0.8, -0.3] as V,
  /**
   * The lamp model, per lit lamp at distance r < reach: power * (1 - r/reach)^2 / (1 + spread r^2),
   * capped, then times wrap + (1 - wrap) Lambert. A negative power is a red safety light.
   */
  lamp: { reach: 9, spread: 0.14, cap: 2.2, wrap: 0.08 },
  /** The light the eye carries: power at the frame's centre, falling off by `spread` toward its edge, faded from `from` to `by` metres. */
  eye: { power: 0.72, spread: 7, from: 2, by: 16 },
  /** A lamp's glow in the air between it and the eye: strength per unit power, how fast it narrows off the ray (white, red), faded from `from` to `by` metres. */
  glow: { strength: 0.055, white: 1.85, red: 2.9, from: 8, by: 32 },
  /** Highlights of lamps on wet ground within `within` metres: exponent and strength. */
  wet: { exponent: 63, strength: 0.41, within: 14 },
  /** Low layer around the knees, separate from the distant bank. */
  mist: { height: 0.85, sharpness: 0.65, from: 6, by: 20, strength: 0.065 },
  /** Optional diffuse fill at the player's feet. */
  feet: 0,
}
type Model = typeof nightDefaults
export interface LightControls {
  ambient?: number
  lambert?: number
  toward?: Readonly<V>
  lamp?: Partial<Model['lamp']>
  eye?: number | Partial<Model['eye']>
  fog?: [number, number] | Partial<Model['fog']>
  glow?: Partial<Model['glow']>
  wet?: Partial<Model['wet']>
  mist?: Partial<Model['mist']>
  feet?: number
  /** Disable paper, edge and RGB555 for a scene that applies them in its own print pass. */
  print?: boolean
}

/** Mutate the uniform values in place. Existing materials keep their references. */
export function adjust(model: Model, state: LightControls) {
  for (const key of ['ambient', 'lambert', 'feet'] as const)
    if (state[key] !== undefined) model[key] = state[key]
  if (state.toward) model.toward = [...state.toward]
  for (const key of ['lamp', 'glow', 'wet', 'mist'] as const)
    if (state[key]) Object.assign(model[key], state[key])
  if (typeof state.eye === 'number') model.eye.power = state.eye
  else if (state.eye) Object.assign(model.eye, state.eye)
  if (Array.isArray(state.fog)) [model.fog.near, model.fog.far] = state.fog
  else if (state.fog) {
    Object.assign(model.fog, state.fog)
    if (state.fog.colour) model.fog.colour = [...state.fog.colour]
  }
}

// Share the actual lamp loop, including its pulse, specular response and eye light.
// Use the kit's uniform objects in both shaders. No dynamic recompilation on a lamp change.
export const fogGLSL = `
struct BrochureFog { float near, far, bank, sharpness, at; vec3 colour; };
struct BrochureLamp { float reach, spread, cap, wrap; };
struct BrochureEye { float power, spread, from, by; };
struct BrochureWet { float within, exponent, strength; };
struct BrochureGlow { float strength, red, white, from, by; };
struct BrochureMist { float height, sharpness, from, by, strength; };
struct BrochureModel {
  float ambient, lambert, feet;
  vec3 toward;
  BrochureFog fog;
  BrochureLamp lamp;
  BrochureEye eye;
  BrochureWet wet;
  BrochureGlow glow;
  BrochureMist mist;
};
uniform BrochureModel dp;
float fogAmount(float r) { return smoothstep(dp.fog.near,dp.fog.far,r); }
float mistBank(float y) { return dp.fog.bank*exp(-dp.fog.sharpness*abs(y-dp.fog.at)); }
`

const vec3 = (v: readonly number[]) => 'vec3(' + v.map(x => x.toFixed(4)).join(',') + ')'
export const lightGLSL = `
${fogGLSL}
uniform vec4 lamps[${lampSlots}];
uniform vec2 viewport;
uniform float time;
const vec3 signal=${vec3(print.signal)};
float luma(vec3 c){ return dot(c,${vec3(print.luma)}); }
vec3 copy(float x) {
  return ${vec3(print.paper[0])}*x+${vec3(print.paper[1])}*x*x;
}
vec3 screen(vec3 color){
  const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 p=ivec2(gl_FragCoord.xy)%4;
  float stepper=(d[p.x+4*p.y]+.5)/16.;
  return floor(clamp(color,0.,1.)*${print.levels}.+stepper)/${print.levels}.;
}
float vignette(vec2 spot) {
  return 1.-${print.vignette.strength}*smoothstep(${print.vignette.from},${print.vignette.to},length(spot));
}
void illuminate(vec3 world, vec3 n, vec3 eye, float distanceToEye, float wet, int kind, float reflective,
                out float light, out vec3 bounce, out vec3 shine, out vec3 glow, out vec2 spot) {
  float lambert=max(0.,dot(n,normalize(dp.toward)));
  light=dp.ambient+dp.lambert*lambert;
  bounce=vec3(0.); shine=vec3(0.); glow=vec3(0.);
  // Use the same multiplication as the original constant-folded GLSL, even at a Bayer threshold.
  float inverseReach=1./dp.lamp.reach;
  for(int i=0;i<${lampSlots};i++){
    if(lamps[i].w==0.) continue;
    vec3 delta=lamps[i].xyz-world;
    float r=length(delta);
    float power=lamps[i].w;
    if(power<0.)power*=.78+.22*cos(4.*time+1.8);
    vec3 col=power<0.?signal:vec3(.93,1.,.98);
    float pulse=min(dp.lamp.cap,abs(power)*pow(max(0.,1.-r*inverseReach),2.)/(1.+dp.lamp.spread*r*r));
    float lit=dp.lamp.wrap+(1.-dp.lamp.wrap)*max(0.,dot(n,normalize(delta)));
    if(power>0.)light+=pulse*lit;
    else bounce+=col*pulse*lit;
    // Pools of water break the long vertical reflection of each fixture.
    // Follow the far bank beyond the wet walk reflection, broken by wavelets.
    if(kind==${tile.water} && r<32. && dot(delta.xz,eye.xz)>0.) {
      vec2 dir=eye.xz/max(length(eye.xz),.001);
      float across=dot(delta.xz,vec2(-dir.y,dir.x));
      float range=dot(delta.xz,dir);
      float miss=delta.y+range*eye.y/max(length(eye.xz),.001);
      float crest=sin(world.z*21.+world.x*2.+time*2.)+
                  .72*sin(world.z*32.-world.x*3.7-time)+.49*sin(world.x*7.+world.z*9.);
      float column=abs(across+.34*crest)/(.12+.042*range);
      float band=abs(miss+crest*1.8)/(1.1+.18*range);
      float sparkle=smoothstep(-.22,.82,crest);
      shine+=col*(.145*abs(power)*sparkle)*exp(-column*column-band*band);
    }
    if(wet>0. && r<dp.wet.within) {
      vec3 h=normalize(normalize(delta)-eye);
      shine+=col*wet*pow(max(h.y,0.),dp.wet.exponent)*abs(power)*dp.wet.strength/(1.+.025*r*r);
    }
    vec3 lamp=lamps[i].xyz-cameraPosition;
    float along=dot(lamp,eye);
    float offset=length(lamp-eye*along);
    if(along>0. && along<distanceToEye+.32)
      glow+=col*(dp.glow.strength*abs(power))*exp(-offset*(power<0.?dp.glow.red:dp.glow.white))*(1.-smoothstep(dp.glow.from,dp.glow.by,along));
  }
  spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
  float torch=dp.eye.power*exp(-dot(spot,spot)*dp.eye.spread)*(max(0.,dot(-eye,n))+reflective)*(1.-smoothstep(dp.eye.from,dp.eye.by,distanceToEye));
  light+=torch+dp.feet*max(n.y,0.)*(1.-smoothstep(0.,4.,distanceToEye));
}
`
