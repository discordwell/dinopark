import { tile, type V } from './ink.ts'
import { FAR_GROUND, LAWN_SHEEN, NIGHT_PRINT as print } from '../../../core/data/look.ts'

export const lampSlots = 16
/** The bars of a grate as its light has them: one every so many metres from so far before its end on, and half as wide as they stand there. They are 5 cm thick and throw a broader shadow, for in a picture of so few rows the true one is less than a point. */
const GRATE_BARS = { every: 0.22, first: 1.58, half: 0.048, /** Some of it comes round a bar, and none round a body: the one is seen on the other. */ lets: 0.3 } as const
/**
 * What a thing says of itself in the frame's fourth number, which no eye sees, to the last pass (game/horror/dark.ts); 1 else. `shines`: a letter that burns, and by how much more than that it gives way to another, to `gone`.
 * `far`: it stands past the last of what is drawn and is only drawn at its edge; and by how much more than that the air has it already, to `lost`. `lives`: a body. A drop of rain before any of them takes a little of it.
 */
export const SAYS = { shines: 0.5, gone: 0.9, far: 0.905, lost: 0.935, lives: 0.95 } as const
export const nightDefaults = {
  /** The fog closes radially from `near` to `far` metres into the black, where a low bank of mist (`bank` at the horizon, thinning by `sharpness` above and below `at`) is all that shows. */
  fog: { near: 10, far: 34, bank: .246, sharpness: 3.84, at: .042, colour: [0, 0, 0] as Readonly<V> },
  /** Keep the opening stage and tunnel on the original lamp and paper curve. */
  interior: false,
  /** Light without a lamp, ambient plus a Lambert term toward the normalised direction. */
  ambient: 0.012,
  lambert: 0.024,
  toward: [0.5, 0.8, -0.3] as V,
  /**
   * Global reach and spread scale the poolShape values relative to these defaults.
   * The opening uses the original curve with these values directly.
   */
  lamp: { reach: 9, spread: 0.14, cap: 2.2, wrap: 0.08 },
  /** The light the eye carries: power at the frame's centre, falling off by `spread` toward its edge, faded from `from` to `by` metres. */
  // `widens`: nearer than this many metres what your eyes make out is as wide as the view, and not a disc on a wall (0: always the same).
  eye: { power: 0.72, spread: 7, from: 2, by: 16, widens: 0 },
  /** A lamp's glow in the air between it and the eye: strength per unit power, how fast it narrows off the ray (white, red), faded from `from` to `by` metres. */
  glow: { strength: 0.055, white: 1.85, red: 2.9, from: 8, by: 32 },
  /** Highlights of lamps on wet ground within `within` metres: exponent and strength. */
  wet: { exponent: 63, strength: 0.41, within: 14 },
  /** Low layer around the knees, separate from the distant bank. */
  mist: { height: 0.85, sharpness: 0.65, from: 6, by: 20, strength: 0.065, pool: 0 },
  /** Round eleven: wet lawn catching the mist at a grazing look (LAWN_SHEEN in src/core/data/look.ts). */
  sheen: { ...LAWN_SHEEN },
  /**
   * R265: rain on what stands in it: the share of `wetSheen` on everything but the ground (`film`), and on your hands and what is in
   * them (`held`), with the sky's own light on those (`fill`), which hang too far off the middle for the light you carry. 0: dry, as today.
   */
  rain: { film: 0, held: 0, fill: 0 },
  /** Optional diffuse fill at the player's feet. */
  feet: 0,
  /** Branch home/room-art: how much of a surface's own colour a coloured lamp's light takes, 0 its grey alone (the night) to 1. */
  dyed: 0,
  /** R279: the eye is under a house's roof: a wall or a thing lost in the fog goes black there, not into the lit air, by this share; what is seen of the sky stays. */
  roofed: 0,
  /** R371: what of their current the lamps have, 0 to 1: what shines of itself goes down with it (the lamps' own light is the caller's). */
  current: 1,
}
type Model = typeof nightDefaults
export interface LightControls {
  interior?: boolean
  ambient?: number
  lambert?: number
  toward?: Readonly<V>
  lamp?: Partial<Model['lamp']>
  eye?: number | Partial<Model['eye']>
  fog?: [number, number] | Partial<Model['fog']>
  glow?: Partial<Model['glow']>
  wet?: Partial<Model['wet']>
  mist?: Partial<Model['mist']>
  sheen?: Partial<Model['sheen']>
  rain?: Partial<Model['rain']>
  feet?: number
  dyed?: number
  roofed?: number
  current?: number
  /** Disable paper, edge and RGB555 for a scene that applies them in its own print pass. */
  print?: boolean
}

/** Mutate the uniform values in place. Existing materials keep their references. */
export function adjust(model: Model, state: LightControls) {
  if (state.interior !== undefined) model.interior = state.interior
  for (const key of ['ambient', 'lambert', 'feet', 'dyed', 'roofed', 'current'] as const)
    if (state[key] !== undefined) model[key] = state[key]
  if (state.toward) model.toward = [...state.toward]
  for (const key of ['lamp', 'glow', 'wet', 'mist', 'sheen', 'rain'] as const)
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
struct BrochureEye { float power, spread, from, by, widens; };
struct BrochureWet { float within, exponent, strength; };
struct BrochureGlow { float strength, red, white, from, by; };
struct BrochureMist { float height, sharpness, from, by, strength, pool; };
struct BrochureSheen { float strength, grazing, from, by; };
struct BrochureRain { float film, held, fill; };
struct BrochureModel {
  bool interior;
  float ambient, lambert, feet, dyed, roofed, current;
  vec3 toward;
  BrochureFog fog;
  BrochureLamp lamp;
  BrochureEye eye;
  BrochureWet wet;
  BrochureGlow glow;
  BrochureMist mist;
  BrochureSheen sheen;
  BrochureRain rain;
};
uniform BrochureModel dp;
float fogAmount(float r) { return smoothstep(dp.fog.near,dp.fog.far,r); }
float mistBank(float y) {
  float h=(y-dp.fog.at)*dp.fog.sharpness;
  return dp.fog.bank*(1.-smoothstep(0.,1.,abs(h)));
}
// Two overlapping banks seen along a world-space bearing. A hard radial
// cut must meet the same air on the last triangle as on the sky.
vec3 horizon(vec3 dir, float clock) {
  if(dp.interior) return vec3(.078*exp(-13.*abs(dir.y-.019)));
  float bend=sin(dot(dir.xz,vec2(6.1,5.2))+clock*.067);
  float drift=sin(dot(dir.xz,vec2(-13.,8.))+clock*.093);
  float bank=mistBank(dir.y-.042*bend-.021*drift);
  float low=mistBank((dir.y+.012+.019*bend)*2.8);
  return vec3(.66,.89,.79)*(bank*(.70+.16*drift)+.32*low);
}
// R226 (the coordinating session's, 2026-12-22; FAR_GROUND): the air as the eye meets it. The lawn is drawn to the far plane,
// 34 m out, some nine rows under the horizon; what is drawn past it (a station, the shelter, a far animal) stood on the
// bare mist of those rows, over a gap. A ray that runs down to the ground meets the ground there too, dark where it is
// near and lost in the mist by the horizon, so what stands out there stands on it.
float farGround(float run) { return mix(${FAR_GROUND.near.toFixed(3)},1.,smoothstep(${FAR_GROUND.fromMetres.toFixed(1)},${FAR_GROUND.toMetres.toFixed(1)},run)); }
vec3 air(vec3 dir, float clock) {
  vec3 mist=horizon(dir,clock);
  if(dp.interior || dir.y>=0.) return mist;
  float run=max(cameraPosition.y,.4)*length(dir.xz)/max(-dir.y,.0001);
  return mist*farGround(run);
}
`

/** So many iron grates let light through at once, the nearest. */
export const GRATES = 2
/**
 * What comes down through an iron grate into a keepers' tunnel, and is cut on its way by the bars, by the sides of its shaft and by whatever stands on it: how much of it there is at a place, 0 to 1. Whoever draws such a place asks this one
 * function: the floor and the walls (illuminate, below), the air between (game/horror/storm.ts) and the rain (game/scene/throughGrates.ts), so that what goes over it goes over all three at once.
 */
export const grateGLSL = `
uniform int grateCount;
uniform vec4 grateAt[${GRATES}];   // its middle, x and z; half its size
uniform vec4 grateLie[${GRATES}];  // how high its bars lie, its tunnel's ceiling and its floor; 1: its bars run along x
uniform vec2 grateOver[${GRATES}]; // 1: something stands over it (grateSeen has it); how much of the sky it still lets by
uniform vec3 grateTo;              // the way to the light
uniform vec3 grateInk;             // its colour, as strong as it is
uniform sampler2D grateSeen;       // what stands over them as the light sees it, one beside the other
// What stands on it and is in the way, at a place of its bars ('on': -1 to 1 each way).
float grateShut(int i, vec2 on){ return grateOver[i].x>0. ? texture2D(grateSeen,vec2((float(i)+clamp(.5+.5*on.x,.01,.99))/${GRATES}.,.5+.5*on.y)).r : 0.; }
float grateBars(int i, vec2 off, float soft){
  float along=grateLie[i].w>.5 ? off.y : off.x, across=grateLie[i].w>.5 ? off.x : off.y;
  float half_=grateLie[i].w>.5 ? grateAt[i].z : grateAt[i].w;
  float bar=abs(fract((along+${(GRATE_BARS.first).toFixed(2)})/${GRATE_BARS.every}+.5)-.5)*${GRATE_BARS.every};
  float beam=abs(abs(across)-.5*half_);
  return mix(${GRATE_BARS.lets},1.,smoothstep(${GRATE_BARS.half}-soft,${GRATE_BARS.half}+soft,bar)*smoothstep(.045-soft,.045+soft,beam));
}
float throughGrate(int i, vec3 p){
  vec4 lie=grateLie[i];
  if(p.y>lie.x-.02) return 0.;
  vec2 lean=grateTo.xz/grateTo.y;
  vec2 top=p.xz+lean*(lie.x-p.y)-grateAt[i].xy, sill=p.xz+lean*max(0.,lie.y-p.y)-grateAt[i].xy;
  vec2 in_=grateAt[i].zw-max(abs(top),abs(sill));
  if(min(in_.x,in_.y)<0.) return 0.;
  return grateBars(i,top,.012+.012*(lie.x-p.y))*(1.-grateShut(i,top/grateAt[i].zw));
}
`

const vec3 = (v: readonly number[]) => 'vec3(' + v.map(x => x.toFixed(4)).join(',') + ')'
export const lightGLSL = `
${fogGLSL}
${grateGLSL}
uniform vec4 lamps[${lampSlots}];
uniform int lampCount, deckCount;
uniform float deckY;
int lightCount(float height) {
  return min(height,cameraPosition.y)>=deckY ? deckCount : lampCount;
}
uniform vec4 falloff[${lampSlots}];
uniform float arcOn;
uniform vec4 tint[${lampSlots}];
uniform vec2 viewport;
uniform float time;
const vec3 signal=${vec3(print.signal)};
float luma(vec3 c){ return dot(c,${vec3(print.luma)}); }
vec3 copy(float x) {
  return ${vec3(print.paper[0])}*x+${vec3(print.paper[1])}*x*x;
}
// The 4x4 ordered threshold at this pixel, over 0 to 1.
float bayer(){
  const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 p=ivec2(gl_FragCoord.xy)%4;
  return (d[p.x+4*p.y]+.5)/16.;
}
vec3 screen(vec3 color,float gradient){
  float stepper=bayer();
  float peak=max(color.r,max(color.g,color.b));
  // The darkest steps are broken up: cut clean, the light you carry lay on a black window as a disc with an edge (playtest two-1, 1262).
  if(peak<.031*mix(.7,1.3,stepper)) return vec3(0.);
  stepper=mix(.5,stepper,max(gradient*smoothstep(.03,.10,peak),.7*(1.-smoothstep(.07,.13,peak))));
  // A warm light that runs over the top keeps its warmth: cut off at white in all three, the night's last step took it for the sky's and laid a blue blot
  // on whatever a lamp shone on (playtest far-2, 122, 153, 163).
  color=min(color,mix(vec3(1.),vec3(1.,.96,.74),smoothstep(1.05,1.3,color.r/max(color.b,.001))));
  return floor(clamp(color,0.,1.)*${print.levels}.+stepper)/${print.levels}.;
}
vec3 screen(vec3 color){ return screen(color,0.); }
float vignette(vec2 spot) {
  return 1.-${print.vignette.strength}*smoothstep(${print.vignette.from},${print.vignette.to},length(spot));
}
// Integrate a compact lens glow along the visible part of the ray. The
// same light reaches the fog behind a bulb even where no mesh intervenes.
// Project from the shaded point back along the eye ray. Reuse the
// surface-to-source vector and squared distance from the direct term.
vec3 vapour(int i, vec3 delta, float rr, vec3 eye, float origin, float limit) {
  float projection=dot(delta,eye);
  float along=origin+projection;
  float core=1.-max(0.,rr-projection*projection)*falloff[i].w;
  if(core<=0. || along<0. || along>limit+.56) return vec3(0.);
  float front=smoothstep(0.,.37,along)*(1.-smoothstep(.05,.56,along-limit));
  return tint[i].rgb*(tint[i].w*front*core*core*(1.-smoothstep(dp.glow.from,dp.glow.by,along)));
}
void illuminate(vec3 world, vec3 n, vec3 eye, float distanceToEye, float wet, int kind, float reflective,
                out float light, out vec3 bounce, out vec3 shine, out vec3 glow, out vec2 spot) {
  float lambert=max(0.,dot(n,normalize(dp.toward)));
  light=dp.interior?.036+.081*lambert:dp.ambient+dp.lambert*lambert;
  bounce=vec3(0.); shine=vec3(0.); glow=vec3(0.);
  bool water=kind==${tile.water} || kind==${tile.pond} || kind==${tile.brook};
  float crest=0.;
  if(water) crest=sin(world.z*21.+world.x*2.+time*2.)+
                  .72*sin(world.z*32.-world.x*3.7-time)+.49*sin(world.x*7.+world.z*9.);
  float closeUp=.77*(1.-smoothstep(.59,.91,distanceToEye));
  int count=lightCount(world.y);
  // Look round twenty-four (edited by look; the held pieces' cost): a held piece (LOOK_HELD, night.ts) is lit by the first
  // LOOK_HELD lamps only, which the frame sorts nearest the eye first, and by the eye's light and the muzzle's flash.
  #ifdef LOOK_HELD
  count=min(count,LOOK_HELD);
  #endif
  for(int i=0;i<count;i++){
    vec3 delta=lamps[i].xyz-world;
    float rr=dot(delta,delta);
    glow+=vapour(i,delta,rr,eye,distanceToEye,distanceToEye);
    vec4 shape=falloff[i];
    float cone=max(0.,1.-rr*shape.x);
    if(cone==0. && !water && !dp.interior) continue;
    float power=lamps[i].w;
    vec3 col=tint[i].rgb;
    float direct=shape.y*cone*cone/(1.+shape.z*rr);
    float wrap=dp.lamp.wrap+.21;
    if(dp.interior) {
      float f=max(0.,1.-sqrt(rr)/dp.lamp.reach);
      direct=abs(power)*f*f/(1.+dp.lamp.spread*rr);
      wrap=dp.lamp.wrap;
    }
    float cosine=max(0.,dot(n,delta)*inversesqrt(max(.0001,rr)));
    float lit=min(dp.lamp.cap,direct)*mix(wrap,1.,cosine);
    lit*=1.-closeUp*(1.-smoothstep(.4,1.2,rr));
    if(col.b==1. && col.r==1.) light+=lit;
    else bounce+=col*lit;
    // Pools of water break the long vertical reflection of each fixture.
    // Follow the far bank beyond the wet walk reflection, broken by wavelets.
    if(water && rr<1024. && dot(delta.xz,eye.xz)>0.) {
      vec2 dir=eye.xz/max(length(eye.xz),.001);
      float across=dot(delta.xz,vec2(-dir.y,dir.x));
      float range=dot(delta.xz,dir);
      float miss=delta.y+range*eye.y/max(length(eye.xz),.001);
      float column=abs(across+.34*crest)/(.12+.042*range);
      float band=abs(miss+crest*1.8)/(1.1+.18*range);
      float sparkle=smoothstep(-.22,.82,crest);
      shine+=col*(.145*abs(power)*sparkle*min(1.,shape.y*4.))*exp(-column*column-band*band);
    }
    if(wet>0. && cone>0. && rr<dp.wet.within*dp.wet.within) {
      vec3 h=normalize(normalize(delta)-eye);
      shine+=col*wet*pow(max(h.y,0.),dp.wet.exponent)*min(3.,abs(power))*dp.wet.strength*cone*min(1.,shape.y*4.);
    }
  }
  for(int i=0;i<grateCount;i++) {
    // Only what lies under it: the ground over it and the tunnel farther on ask no more than this.
    vec2 away=abs(world.xz-grateAt[i].xy)-grateAt[i].zw;
    if(world.y>grateLie[i].x || max(away.x,away.y)>3.) continue;
    bounce+=grateInk*(throughGrate(i,world)*max(0.,dot(n,grateTo)));
    // The rain has wetted the floor there, and the opening stands in it.
    if(n.y>.8 && world.y<grateLie[i].z+.3) {
      vec3 up=reflect(eye,normalize(n+.035*vec3(sin(world.x*31.+time*5.)+sin(world.z*23.-time*7.),0.,sin(world.z*29.+time*6.)+sin(world.x*19.+time*4.))));
      vec2 at=world.xz+up.xz*(grateLie[i].x-world.y)/max(.05,up.y)-grateAt[i].xy, in_=grateAt[i].zw-abs(at);
      float wet_=1.-smoothstep(.0,1.1,max(away.x,away.y));
      if(min(in_.x,in_.y)>0.) shine+=grateInk*wet_*(.10+.55*pow(1.-clamp(up.y,0.,1.),3.))*grateBars(i,at,.05)*(1.-grateShut(i,at/grateAt[i].zw));
    }
  }
  spot=(gl_FragCoord.xy-.5*viewport)/viewport.y;
  float narrow=dp.eye.spread*mix(.12,1.,smoothstep(0.,max(.001,dp.eye.widens),distanceToEye));
  float torch=dp.eye.power*exp(-dot(spot,spot)*narrow)*(max(0.,dot(-eye,n))+reflective)*(1.-smoothstep(dp.eye.from,dp.eye.by,distanceToEye));
  if(!dp.interior) {
    // The low edge of the existing eye light returns from paving and mud.
    // Keep it attached to the sight, even where a run has no working lamp.
    vec2 aim=spot+vec2(.035,.195);
    float pool=max(0.,1.-dot(aim,aim)*narrow*.45);
    float fill=dp.eye.power*pool*pool*(.39+.72*max(0.,dot(-eye,n))+reflective);
    float low=max(torch*.75,fill*(1.-smoothstep(dp.eye.from,min(10.,dp.eye.by),distanceToEye)));
    torch=mix(torch,low,smoothstep(.59,.91,distanceToEye));
    torch*=1.-.8*smoothstep(.09,.37,bounce.r-bounce.b);
  }
  light+=torch+dp.feet*max(n.y,0.)*(1.-smoothstep(0.,4.,distanceToEye));
}
const vec3 skylight=vec3(.52,.70,.80);
// What a wet surface gives back: the cold sky along the edges that turn from you, broken by grain (0 to 1), the light you carry,
// and the nearest lamps, sharp. The night's hides and what stands in the rain with them share it (R265).
vec3 wetSheen(vec3 world, vec3 n, vec3 eye, float torch, float grain){
  float facing=clamp(dot(-eye,n),0.,1.), side=1.-facing, sky=max(0.,n.y);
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
  float strip=smoothstep(.3,.86,reflect(eye,n).y);
  return wet+skylight*(strip*(.101+.118*smoothstep(.28,.86,grain))+.035*sky);
}
`
