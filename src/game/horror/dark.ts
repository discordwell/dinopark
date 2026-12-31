/**
 * The dark between the lamps (R416). A picture as black as the night was, in which one tells the ground from the bank from the water, sees a way go on, and sees that something stands there before he
 * sees what: not more light on things, but something behind them. Under the cloud a narrow strip of sky is left. What is wet and smooth gives it back, the way first, then the water; what is
 * upright stands black before it; and where something burns, far off, its light lies in the cloud over it.
 *
 * It is the last pass's own word (storm.ts `grade`) on every point of the picture out of doors that no lamp lights: a lamp's own light, what he holds, the letters over the gates and the inside of a house
 * stay as they were. Nothing of it moves with his step or his head: it goes by places of the land and by directions of the sky.
 */
import * as T from 'three'
import type { LandWay } from '../../contract/land.ts'
import type { FirstPersonView, SceneryView } from '../../contract/view.ts'
import { SAYS } from '../../assets/looks/brochure/illumination.ts'
import { topsOf } from '../../core/breach/moon.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { MOON } from '../../core/data/moon.ts'
import { alongWay, walled } from '../../core/land/ground.ts'
import { CALM, inkGLSL } from './calm.ts'

/** Bearings the light of far fires and lamps is told by, a turn. */
export const BEARINGS = 24
/** How far a distance to a way or to water is told, metres. */
const AWAY = 12
/** Where a way turns by so much within some eight metres, radians, water stands on it, and all of it by so much. */
const TURNS = { from: 0.3, whole: 0.8 } as const

/** What each way is laid with, for underfoot.ts: asphalt, gravel, trodden earth. A guests' walk has its own stones (press.ts). */
const NOTHING = [0, 0, 0] as const
/** The gap that nobody made: it is walked, and shows it. */
const WORN = [0, 0, 190] as const
const MADE: Readonly<Record<LandWay['kind'], readonly [asphalt: number, gravel: number, earth: number]>> = { walk: NOTHING, steps: NOTHING, stream: NOTHING, drive: [255, 0, 0], road: [0, 255, 0], track: [0, 0, 255] }
/** Metres. */
const WIDEST = 8

/** Red: metres out of the nearest way (inside it below 0). Green: metres out of the nearest water. Blue: how far the ground lies under its surroundings. Alpha: how high what stands there stands over it, or below 0, to -1, where a way turns. `heights`: the ground's own, a metre to a texel (earth.ts). */
export function layOf({ land }: Pick<SceneryView, 'land'>, heights: Float32Array): { readonly lay: T.DataTexture; /** What the nearest way is laid with (MADE), and in alpha how far its middle is from its edge, of WIDEST. */ readonly made: T.DataTexture } {
  const box = land?.bounds ?? { min: { x: 0, z: 0 }, max: { x: 1, z: 1 } }
  const cols = Math.round(box.max.x - box.min.x) + 1, rows = Math.round(box.max.z - box.min.z) + 1
  const way = new Float32Array(cols * rows).fill(AWAY), water = new Float32Array(cols * rows).fill(AWAY), of = new Uint8Array(cols * rows * 4)
  for (const w of land?.ways ?? []) for (let s = 1; s < w.at.length; s++) {
    const [a, b] = [w.at[s - 1]!, w.at[s]!], reach = w.half + AWAY, field = w.kind === 'stream' ? water : way, one = { at: [a, b] }
    const [i0, i1] = [Math.max(0, Math.ceil(Math.min(a[0], b[0]) - reach - box.min.x)), Math.min(cols - 1, Math.max(a[0], b[0]) + reach - box.min.x)]
    const [j0, j1] = [Math.max(0, Math.ceil(Math.min(a[1], b[1]) - reach - box.min.z)), Math.min(rows - 1, Math.max(a[1], b[1]) + reach - box.min.z)]
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const k = j * cols + i, d = alongWay(one, box.min.x + i, box.min.z + j).d - w.half
      if (d >= field[k]!) continue
      field[k] = d
      if (field === way) of.set([...(w.bare === true ? WORN : MADE[w.kind]), Math.min(255, Math.round((255 * w.half) / WIDEST))], k * 4)
    }
  }
  const turns = new Float32Array(cols * rows)
  for (const w of land?.ways ?? []) if (w.kind !== 'stream' && !walled(w)) w.at.forEach(([x, z], i) => {
    // Which way it comes and which way it goes, each over four metres and more.
    const from = w.at.slice(0, i).reverse().find(([a, b]) => Math.hypot(a - x, b - z) >= 4), to = w.at.slice(i + 1).find(([a, b]) => Math.hypot(a - x, b - z) >= 4)
    if (from === undefined || to === undefined) return
    const by = Math.abs(Math.atan2((x - from[0]) * (to[1] - z) - (z - from[1]) * (to[0] - x), (x - from[0]) * (to[0] - x) + (z - from[1]) * (to[1] - z))), much = Math.min(1, (by - TURNS.from) / (TURNS.whole - TURNS.from)), r = w.half + 0.5
    if (much > 0) for (let j = Math.max(0, Math.ceil(z - r - box.min.z)); j <= Math.min(rows - 1, z + r - box.min.z); j++) for (let c = Math.max(0, Math.ceil(x - r - box.min.x)); c <= Math.min(cols - 1, x + r - box.min.x); c++) turns[j * cols + c] = Math.max(turns[j * cols + c]!, much)
  })
  const data = new Uint16Array(cols * rows * 4), half = T.DataUtils.toHalfFloat, tops = land === undefined ? null : topsOf(land).high
  for (let j = 0, k = 0; j < rows; j++) for (let i = 0; i < cols; i++, k++) {
    data[k * 4] = half(way[k]!)
    data[k * 4 + 1] = half(water[k]!)
    if (tops !== null) data[k * 4 + 3] = half(tops[k]! > 0 ? tops[k]! : -turns[k]!)
    // Its surroundings: the mean of eight places three metres off.
    if (i >= 3 && j >= 3 && i < cols - 3 && j < rows - 3) data[k * 4 + 2] = half((heights[k - 3]! + heights[k + 3]! + heights[k - 3 * cols]! + heights[k + 3 * cols]! + heights[k - 2 - 2 * cols]! + heights[k + 2 - 2 * cols]! + heights[k - 2 + 2 * cols]! + heights[k + 2 + 2 * cols]!) / 8 - heights[k]!)
  }
  const map = new T.DataTexture(data, cols, rows, T.RGBAFormat, T.HalfFloatType)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  const made = new T.DataTexture(of, cols, rows, T.RGBAFormat)
  made.magFilter = made.minFilter = T.LinearFilter
  made.needsUpdate = true
  return { lay: map, made }
}

/** What burns, for the light over it: how much one lamp gives and how soon it is lost, metres; a fire by how bad it is; the town. Nearer than `near` a thing lights the ground itself, and from `whole` on it is all in the air. */
const BURNS = { lamp: 0.5, still: 0.35, lost: 40, fire: 0.28, town: 0.7, near: 10, whole: 24 } as const

/** How far the air over the ground is lit on each bearing from the eye, 0 to 1. Only by what is there: the lamps that burn, the fires of an area that has fared badly, the town. */
export function glowsAt(into: Float32Array, eye: { readonly x: number; readonly z: number }, view: Pick<FirstPersonView, 'lamps' | 'way'>, { land, smoke = [], town }: Pick<SceneryView, 'land' | 'smoke' | 'town'>): void {
  into.fill(0)
  const add = (x: number, z: number, strength: number, wide: number): void => {
    const [dx, dz] = [x - eye.x, z - eye.z], d = Math.hypot(dx, dz), t = Math.min(1, Math.max(0, (d - BURNS.near) / (BURNS.whole - BURNS.near)))
    if (t === 0) return
    const at = ((Math.atan2(dx, dz) / (2 * Math.PI)) * BEARINGS + BEARINGS) % BEARINGS, share = strength * t * t * (3 - 2 * t)
    for (let i = Math.ceil(at - 3 * wide); i <= at + 3 * wide; i++) into[(i + BEARINGS) % BEARINGS]! += share * Math.exp(-(((i - at) / wide) ** 2))
  }
  const lost = (x: number, z: number): number => 1 + Math.hypot(x - eye.x, z - eye.z) / BURNS.lost
  for (const l of view.lamps) if (l.on) add(l.at.x, l.at.z, BURNS.lamp / lost(l.at.x, l.at.z), 0.9)
  for (const l of land?.lamps ?? []) if (l.on) add(l.at.x, l.at.z, BURNS.still / lost(l.at.x, l.at.z), 0.9)
  for (const s of smoke) add(s.at.x, s.at.z, BURNS.fire * s.strength, 1.4)
  // From the slam of its gate on every light down there is out (R335, R355), and what is lit again says so itself.
  if (town !== undefined && view.way?.leaving?.dark !== true) add(town.gate.at.x + town.gate.out.x * 60, town.gate.at.z + town.gate.out.z * 60, BURNS.town, 1.6)
  for (let i = 0; i < BEARINGS; i++) into[i] = 1 - Math.exp(-into[i]!)
}

/** What `dark` may read; `Here`: a point of the picture. */
export const darkHeadGLSL = `
      uniform sampler2D layMap, madeMap;
      uniform float glows[${BEARINGS}];
      uniform vec3 moonAt; // R424: where the middle of the moon's light lies, and how far the cloud is open, 0 to 1
      uniform vec3 moonTo; // the way to the moon
      uniform float calm; // R444: a calm night, visited (calm.ts), 1; else 0
      // What lies there (underfoot.ts): how much of a light it gives back, 1 in the middle; how smooth and wet it is, 0 to 1; whether water stands on it; how much of it is grass that stands, and how much a way.
      struct Under { float tone; float film; float pool; float tuft; float laid; };
      struct Here {
        vec3 at;      // where it is, metres
        vec3 ray;     // the way there, of length 1
        float r;      // how far
        bool sky;     // nothing is drawn there: the air
        bool ground;  // the ground itself, and not what stands on it
        vec3 up;      // which way the ground there faces
        vec3 lie;     // the ground's height there, the roof over it (or -99), how rough it is
        vec3 lay;     // metres out of the nearest way, out of the nearest water, how far it lies under its surroundings
        vec3 face;    // which way what is drawn there faces
        vec2 uv, spot;
        float lamp;   // how far a lamp or the light he carries has it, 0 to 1
        float clock;  // seconds
        Under under;
      };
      vec3 layAt(vec2 xz){ return texture2D(layMap,(xz-earthFrame.xy)*earthFrame.zw).rgb; }
      // What the nearest way is laid with, asphalt, gravel, earth; and metres from its middle to its edge.
      vec4 madeOf(vec2 xz){ return texture2D(madeMap,(xz-earthFrame.xy)*earthFrame.zw)*vec4(1.,1.,1.,${WIDEST.toFixed(1)}); }
      // How high what stands there is, metres; or, below 0, that a way turns there.
      float standsAt(vec2 xz){ return texture2D(layMap,(xz-earthFrame.xy)*earthFrame.zw).a; }
      float glowAt(vec3 dir){
        float a=fract(atan(dir.x,dir.z)/6.2831853)*${BEARINGS}.;
        int i=int(floor(a)); float t=a-floor(a); t=t*t*(3.-2.*t);
        return mix(glows[i%${BEARINGS}],glows[(i+1)%${BEARINGS}],t);
      }
      float metresAt(vec2 uv){ float d=texture2D(depth,uv).r; return near*far/(far-d*(far-near)); }
      vec3 placeAt(vec2 uv){ return origin+metresAt(uv)*(basis*vec3(span*(uv-.5)*vec2(size.x/size.y,1.),-1.)); }
      // Of the two neighbours to each side the nearer in depth, or an edge has the face of neither.
      vec3 faceAt(vec2 uv, vec3 at){
        vec2 p=1./size;
        vec3 l=at-placeAt(uv-vec2(p.x,0.)), r=placeAt(uv+vec2(p.x,0.))-at, d=at-placeAt(uv-vec2(0.,p.y)), u=placeAt(uv+vec2(0.,p.y))-at;
        return normalize(cross(dot(l,l)<dot(r,r)?l:r,dot(d,d)<dot(u,u)?d:u));
      }`

/** The strip of sky as what stands before it at the end of sight takes of it (skyline.ts, smoke.ts, skyNames.ts), the cloud's own shapes left out. */
export const stripGLSL = 'vec3 stripAt(vec3 dir){ return vec3(.17,.23,.21)*(1.-smoothstep(.02,.42,abs(dir.y))); }'

/** The design model's (gpt-6.3-astra, 2026-12-27, round15/see-ask) but for the embers, the gutters, the water's edge and its motion, and what is left as it was. */
export const darkGLSL = `
      /*dark:*/
      float hash21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float bumps(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash21(i),hash21(i+vec2(1,0)),f.x),mix(hash21(i+vec2(0,1)),hash21(i+1.),f.x),f.y); }
      float heaps(vec2 p){ return .53*bumps(p)+.27*bumps(p*2.03+7.1)+.13*bumps(p*4.1+3.7)+.07*bumps(p*8.3+1.9); }
      // Light laid on the picture's 32 steps, its run from one to the next broken by the print's threshold, black left black.
      vec3 laid(vec3 light){
        const float d[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
        ivec2 p=ivec2(gl_FragCoord.xy)%4;
        return max(vec3(0.),light+((d[p.x+4*p.y]+.5)/16.-.5)*.8/31.*smoothstep(.006,.03,max(light.r,max(light.g,light.b))));
      }
      const vec3 pearl=vec3(.73,.96,1.01);
      // The sky on a bearing: black cloud, the strip under it, and over whatever burns there its light in the wet air and on the cloud's underside.
      vec3 skyFrom(vec3 ray, vec2 bearing){
        float altitude=abs(ray.y);
        if(altitude>=.44) return vec3(0.);
        float burns=glowAt(ray); burns*=burns;
        vec2 at=bearing/(.22+max(-.08,ray.y));
        float cloud=heaps(at*1.32+6.5), scud=bumps(at*2.9+1.5), tear=smoothstep(.36,.64,cloud);
        float gap=.264+.23*(cloud-.49)+.032*(scud-.5);
        float band=1.-smoothstep(.036,max(.125,gap),altitude), core=1.-smoothstep(.01,.14,altitude);
        vec3 ink=mix(vec3(.47,.72,.87),pearl,core);
        vec3 strip=ink*(.181*band+.068*core+.033*(1.-smoothstep(0.,.44,altitude)))*(.765+.43*cloud+.09*(scud-.5));
        // Low over a fire the strip itself is the fire's colour.
        strip=mix(strip,dot(strip,vec3(.3,.59,.11))*vec3(1.50,.98,.55),.8*smoothstep(.16,.66,burns)*(1.-smoothstep(.03,.21,altitude)));
        return strip+vec3(1.32,.86,.46)*.115*burns*exp(-altitude*mix(13.,7.,tear))*(.7+.5*tear);
      }
      // How high the land ends against the sky on a bearing, as the sine over the eye's level: far hills and what grows on them, the same wherever he stands. It ended at one ruled line (outside look at 336, row 4).
      float ridgeAt(vec2 b){
        float hills=.062*heaps(b*2.3+3.1)-.020, wood=smoothstep(.40,.62,bumps(b*3.4+20.7)), crowns=.62*bumps(b*41.+5.)+.38*bumps(b*93.+2.);
        return hills+(.004+.020*wood)*crowns;
      }
      // What the night's own air was over a thing this far off: a lamp's light is seen through it still.
      vec3 airBefore(Here h, float feet){
        float gone=smoothstep(8.,26.,h.r), veil=gone*smoothstep(17.5,26.,h.r), mist=exp(-max(0.,h.at.y-feet-.53)*1.35)*smoothstep(5.,16.,h.r);
        float y=h.ray.y, bend=sin(dot(h.ray.xz,vec2(6.1,5.2))+h.clock*.067), drift=sin(dot(h.ray.xz,vec2(-13.,8.))+h.clock*.093);
        float bank=.32*(1.-smoothstep(0.,1.,abs((y-.025-.042*bend-.021*drift)*2.55))), low=.32*(1.-smoothstep(0.,1.,abs(((y+.012+.019*bend)*2.8-.025)*2.55)));
        vec3 add=vec3(.59,.88,.79)*.095*mist*(1.-gone)+(vec3(.66,.89,.79)*(bank*(.70+.16*drift)+.32*low)+vec3(.003,.006,.009))*veil;
        add=mix(dot(add,vec3(.28,.60,.12))*vec3(.61,.92,1.09),add,.36);
        return min(add,vec3(.134,.185,.209));
      }
      // Rain on open water: short crests that go with the wind, no faster far off than near and there the slower; they stay where they are on the land.
      float crests(vec2 q, vec2 bearing){
        float x=bearing.x*bearing.x;
        vec2 across=vec2(q.x+q.y,q.x-q.y)*.7071;
        float one=mix(bumps(q*vec2(.85,3.6)),bumps(q*vec2(3.6,.85)),x), two=mix(bumps(across*vec2(.83,3.4)),bumps(across*vec2(3.4,.83)),.5+bearing.x*bearing.y);
        return mix(one,two,4.*x*(1.-x));
      }
      vec3 waterOf(Here h, vec2 bearing, float r){
        vec2 q=h.at.xz+.4*vec2(bumps(h.at.xz*.73),bumps(h.at.xz*.94+11.)), wind=vec2(.8,.6)*h.clock;
        float altitude=abs(h.ray.y), swell=bumps(q*.57-wind*.05), out1=smoothstep(7.,18.,r);
        float ripple=mix(crests(q-wind*.30,bearing),crests(q-wind*.08,bearing),out1);
        float shine=mix(smoothstep(.41,.69,ripple*.73+.27*swell),.28+.23*swell,smoothstep(.35,.94,r*span/(size.y*max(.05,altitude))));
        // The crests half as loud as the sheet they break.
        float sheen=.040+.080*shine+.034*swell;
        // Where it begins: it laps on the ground it lies on, a thin broken line.
        float deep=h.at.y-h.lie.x, laps=.045+.03*sin(h.clock*.7+bumps(h.at.xz*.4)*9.);
        float line=(1.-smoothstep(laps,laps+.05+.006*r,deep))*smoothstep(.30,.52,bumps(h.at.xz*1.7-wind*.04));
        // What burns beyond it stands in it, a long broken streak towards him.
        float burns=glowAt(h.ray), streak=.115*burns*burns*smoothstep(.34,.60,ripple*.8+.2*swell)*(1.-smoothstep(.10,.42,altitude));
        return vec3(.72,.97,1.06)*(sheen*smoothstep(.10,.34,altitude)+.11*line)+vec3(1.32,.86,.46)*streak;
      }
      // R424: a moon's light through the one tear of the night, on whatever is not in the shadow of the land or of what stands on it. The rules have the same light and the same shadows (core/breach/moon.ts).
      vec3 moonOn(Here h, float pool){
        // On a calm night (R444) it lies on all the land, a thin cloud going over it.
        float gap=calm>0. ? moonAt.z*(.72+.42*smoothstep(.25,.7,heaps(h.at.xz/46.+h.clock*.012))) : smoothstep(${(MOON.radius + 4).toFixed(1)},${(MOON.radius - 4).toFixed(1)},distance(h.at.xz,moonAt.xy)+6.*(heaps(h.at.xz/9.)-.5))*moonAt.z;
        if(gap<=0.) return vec3(0.);
        // Whoever walks in it has a shadow (storm.ts), and he: from his feet away from the moon, as long as he stands high.
        vec2 off=-normalize(moonTo.xz), v=h.at.xz-origin.xz;
        float tall=(origin.y-lie(origin.xz).r+.12)*.5*length(moonTo.xz)/moonTo.y, across=dot(v,vec2(-off.y,off.x))/.27, along=(dot(v,off)-tall)/(tall+.15);
        if(h.ground) gap*=smoothstep(.45,1.,across*across+along*along);
        for(int i=0;i<count;i++){
          vec2 w=h.at.xz-shadows[i].xy, axis=shadows[i].zw;
          float side=dot(w,normalize(vec2(-axis.y,axis.x)))*widths[i], on=dot(w,axis);
          if(h.ground) gap*=smoothstep(.2,.9,side*side+on*on);
        }
        vec3 from=h.at+vec3(0.,.1,0.)+(h.ground || pool>0. ? h.up*.15 : moonTo*1.2);
        for(int i=1;i<=${MOON.steps.count};i++){
          float s=${MOON.steps.near.toFixed(2)}*float(i)+${MOON.steps.far.toFixed(2)}*float(i*i);
          vec3 q=from+moonTo*s;
          gap*=1.-smoothstep(-.1,.2,lie(q.xz).r+max(0.,standsAt(q.xz))-q.y);
        }
        vec3 n=pool>.5 ? vec3(0.,1.,0.) : h.ground ? h.up : dot(h.face,h.ray)>0. ? -h.face : h.face;
        vec4 loam=texture2D(soil,h.at.xz/4.4), fine=texture2D(soil,h.at.zx/1.7+.011*floor(h.clock*9.));
        float falls=max(0.,dot(n,moonTo)), stone=1.-smoothstep(.05,.4,h.lie.z), bare=1.-smoothstep(.5,.95,h.lie.z);
        float gives=mix(h.ground ? mix(mix(.42+.75*loam.g*loam.r+.2*loam.r,.9,bare),1.1,stone) : .36,.10,pool);
        // A bank's side to the light is bright and its other black: the slope counts twice.
        vec3 light=vec3(.270,.344,.375)*(h.ground ? pow(falls,1.6)*1.5 : falls)*gives;
        // The calm night's is higher and softer: a bank is no brighter than the lawn, and nothing but still water glitters.
        if(calm>0.) return ${inkGLSL(CALM.light)}*(h.ground || pool>0. ? .30+.70*falls : .16+.84*falls)*gives*gap;
        vec3 wave=normalize(vec3((fine.r-.5)*.42,1.,(fine.g-.5)*.42)), between=normalize(moonTo-h.ray);
        if(h.ground || pool>0.) light+=vec3(.42,.49,.52)*pow(max(0.,dot(wave,between)),mix(24.,42.,pool))*mix(.2*stone+.1*bare,1.,pool);
        return light*gap;
      }
      // The moon itself, and the edges of the cloud about it.
      vec3 moonSky(vec3 ray, float clock){
        float to=max(0.,dot(ray,moonTo)), thin=smoothstep(.62,.38,heaps(ray.xz/(.18+max(0.,ray.y))*1.9+vec2(clock*.03,clock*.013)));
        // R439, 651: her face, which one sees in a telescope: the dark seas on her, and her edge a little darker.
        vec3 aside=normalize(cross(vec3(0.,1.,0.),moonTo)); vec2 on=vec2(dot(ray,aside),dot(ray,cross(moonTo,aside)))*34.;
        float face=.62+.38*smoothstep(.36,.56,heaps(on*1.15+vec2(3.1,8.4)))-.12*smoothstep(.5,1.15,length(on));
        // In the telescope (glass, storm.ts) she has an edge, and the light about her is behind her and not before her.
        if(glass>0.) return moonAt.z*mix(vec3(.10,.125,.14)*pow(to,220.)*(.3+thin),vec3(.60,.65,.66)*(1.5*face-.52)*(.55+.45*thin),smoothstep(.99940,.99950,to));
        return moonAt.z*(vec3(.30,.36,.40)*pow(to,40.)*(.2+thin)+vec3(.06,.08,.095)*pow(to,6.)*(.15+thin)+vec3(.60,.65,.66)*face*smoothstep(.99940,.99972,to)*(.25+.75*thin));
      }
      vec3 calmNight(vec3 c, Here h);
      vec3 dark(vec3 c, Here h){
        if(h.r<1.25) return c;
        if(calm>0.) return calmNight(c,h);
        vec2 bearing=h.ray.xz/max(length(h.ray.xz),.0001);
        vec3 light=skyFrom(h.ray,bearing);
        if(moonAt.z>0. && h.sky && h.ray.y>0.) light+=moonSky(h.ray,h.clock);
        // Under the horizon the land goes on, and is darker than the strip it ends at.
        // The letters over the gates burn of themselves, and say so (skyNames.ts): players steer by them. They stand before the strip and before what burns, neither softened nor dulled by how far off they are.
        vec4 own=texelFetch(frame,ivec2(gl_FragCoord.xy),0);
        if(own.a<${((SAYS.gone + SAYS.far) / 2).toFixed(4)}) return mix(laid(light),own.rgb*vec3(.68,.75,1.),clamp((${SAYS.gone.toFixed(2)}-own.a)*${(1 / (SAYS.gone - SAYS.shines)).toFixed(2)},0.,1.));
        bool beyond=own.a<${((SAYS.lost + SAYS.lives) / 2).toFixed(4)}, lives=!beyond && own.a<${((SAYS.lives + 1) / 2 + 0.01).toFixed(3)};
        float feet=lie(origin.xz).r;
        // Under the horizon the land goes on, and is darker than the strip it ends at.
        float under=ridgeAt(bearing)-h.ray.y;
        vec3 end=light*mix(1.,mix(.40,.60,smoothstep(.085,.004,under)),smoothstep(-.0016,.0016,under));
        if(h.sky){
          vec3 sky=laid(end);
          return c+(1.-h.lamp)*mix(sky,max(sky,airBefore(h,feet)),bolt);
        }
        // And while lightning stands over the land, which lights all of it and throws shadows, nothing is laid on them.
        float keep=max(bolt,h.lamp);
        // From high up all of it lies so much farther out, as sight does.
        float r=h.r*34./far;
        // Under a roof no sky lies on anything.
        float open=1.-smoothstep(.2,.6,h.lie.y-h.at.y);

        // The middle distance stays ink. The first veil lies low over grass, then all of it goes toward the far sky.
        float farRain=smoothstep(23.,68.,r), wet=smoothstep(3.8,12.,r), low=1.-smoothstep(.42,3.4,h.at.y-h.lie.x);
        float sheet=.76+.41*bumps(h.at.xz*.12), drift=smoothstep(18.6,26.,r);
        float meadow=smoothstep(.79,.98,h.lie.z)*smoothstep(.68,2.18,h.lay.x)*smoothstep(.08,2.,h.lay.y);
        vec3 air=light*(.25*drift+.29*farRain)+pearl*low*sheet*(.006*wet+.036*drift+.050*meadow*smoothstep(19.,24.,r)*(1.-farRain));
        vec3 bounce, base=c;
        float stands=0.;
        float channel=smoothstep(.36,1.8,h.lay.z);
        float pool=(1.-smoothstep(.45,.75,h.lay.y))*smoothstep(.87,.98,h.face.y)*smoothstep(-.3,.0,h.at.y-h.lie.x)*(1.-smoothstep(1.5,2.,h.at.y-h.lie.x));
        // Under a wall the land's own picture may have a floor: only what lies gives anything back.
        if(!lives && ((h.ground && h.face.y>.43) || pool>0.)){
          // What marks it is what lies there (underfoot.ts); the stones of a walk have the old wear.
          float stone=1.-smoothstep(.12,.52,h.lie.z), way=h.under.laid, tone=h.under.tone, slope=1.-smoothstep(.90,.965,h.up.y), hard=max(way,stone);
          // The rain stands along a way's two edges, broken where they are not low, and in what is worn down between.
          stands=exp(-pow((h.lay.x+.62)/.42,2.))*smoothstep(.38,.58,heaps(h.at.xz/2.2))+.7*smoothstep(-.5,-1.,h.lay.x)*smoothstep(.55,.70,heaps(h.at.xz/3.4+4.));
          // And where it turns: he sees from afar that it goes on, and which way.
          stands=max(stands,clamp(-standsAt(h.at.xz)*1.3,0.,1.)*smoothstep(.30,.52,heaps(h.at.xz/2.8+1.7)));
          float wetRoad=(.128+.185*h.under.film+.10*h.under.pool)*mix(1.,tone,.75*(1.-h.under.pool))*(.70+.70*min(1.,stands))*(1.-.5*slope*(1.-smoothstep(.3,.76,h.lay.z)))*(1.+.13*channel);
          float paving=(.044+.070*smoothstep(.42,.64,texture2D(soil,h.at.xz/9.3).b))*(1.-.26*slope);
          float grass=mix(.158,.112+.052*dot(h.up.xz,vec2(.8,-.6)),slope)*tone+.035*(1.-slope)*meadow*tone;
          // The dark soil at the foot of a bank.
          float exposure=.22+.78*smoothstep(.15,1.,h.lay.x);
          base*=mix(.29+.47*exposure,1.,max(way,.9*stone));
          bounce=mix(grass*exposure,mix(wetRoad,paving,stone),hard)*mix(vec3(.78,.91,.81),vec3(.66,.95,1.04),hard);
          // A puddle has the strip of sky in it, whole, up to its edge.
          bounce=mix(bounce,light*(.88+.24*bumps(h.at.xz*7.+h.clock*vec2(1.3,.9))),h.under.pool*(1.-stone)*(1.-pool));
          if(pool>0.){ bounce=mix(bounce,waterOf(h,bearing,r),pool); air*=1.-.58*pool; }
          // The ground about him is no lighter than it was: what hides him hides him. Only a way's gutters come nearer, and show him its edge.
          bounce*=smoothstep(3.8,mix(9.,mix(7.2,5.2,min(1.,stands)),way*(1.-stone)),r);
        } else {
          // Rain runs in long dark streaks down stone; only what turns up gives a little of the strip back.
          float upright=1.-smoothstep(.02,.17,abs(h.face.y)), run=bumps(vec2(h.at.x*.94+h.at.z*1.31,h.at.y*.38));
          // The strip is not as bright on every side: a box shows its corner, and its wet lid (outside look at 336, row 11: "flat black cut-outs").
          float glint=(.040+.122*run)*(.60+.52*dot(h.face.xz,vec2(.6,-.8)))*upright+.185*smoothstep(.65,.98,h.face.y);
          bounce=lives ? vec3(0.) : pearl*smoothstep(1.25,1.82,r)*glint*(.64+.25*channel+.19*(1.-smoothstep(.1,1.2,h.lay.x)))*(1.-smoothstep(13.,25.,r));
          base*=1.-.11*upright*channel;
          if(h.ground) bounce*=smoothstep(3.8,5.,r);
        }
        // Far off the ground gives back whatever burns there.
        bounce=mix(bounce,bounce*vec3(1.6,.96,.52),.85*(1.-pool)*smoothstep(.40,.88,glowAt(h.ray))*smoothstep(9.,24.,r));
        // What is drawn ends ${NIGHT_PRINT.far} m before him, by a plane: a tree whose trunk stands past it had the near half of its crown in the sky and nothing under it. So all that stands goes over into the air
        // well before that, the slower the taller it may be; what only stands for a thing farther off (SAYS.far) does not.
        float z=metresAt(h.uv)*34./far, ends=beyond ? clamp((own.a-${SAYS.far.toFixed(3)})*${(1 / (SAYS.lost - SAYS.far)).toFixed(1)},0.,1.) : smoothstep(h.ground || pool>0. ? 26. : 17.,33.6,z);
        vec3 seen=max(base,laid((bounce*(1.-.68*drift-.31*farRain)+air)*open));
        seen=mix(seen,laid(end),ends);
        if(moonAt.z>0.) seen+=laid(moonOn(h,pool)*open*(1.-.5*farRain));
        return mix(seen,c+airBefore(h,feet)*open*(1.-bolt),keep);
      }
      /*:dark*/`
