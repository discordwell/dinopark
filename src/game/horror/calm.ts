/**
 * The calm night (R444, src/core/visit): his own park after closing, dry, under a moon. It is no great night with more light on it: the same dark, two stops up, and what is seen in it is seen by three
 * things. The moon lies evenly and cool on all the land and lays the shadow of what stands on it. The air far off is blue, and everything goes over into it before it ends. And whatever is warm is a lamp of
 * his, a window, a station, with the dark between them that makes them matter. (The coordinating session, 2026-12-28: "far things sinking into a blue haze, and the warm light only where he has lamps".)
 */

import { SAYS } from '../../assets/looks/brochure/illumination.ts'

/**
 * `high`: how high the moon stands, the sine and cosine of it; `moon`: how strong its light is; `sees`: how far he sees, by FirstPersonView.over; `ambient`, `sky`: the light that lies on everything, and
 * that from above; `fog`: metres between which what is drawn goes out; `away`: metres by which the air has two thirds of a thing; `eye`: what the light every eye carries is of the great night's; `wet`:
 * how much of the rain's shine is left; `glow`: the halo round a lamp. Colours as they are seen: `light`: the moon's; `low` and `over`: the air's where the land ends, and over him.
 */
export const CALM = {
  high: { up: 0.6, along: 0.8 }, ambient: 0.045, sky: 0.12, fog: { near: 70, far: 126 }, away: 52, eye: 0.35, wet: 0.12, glow: 0.016,
  light: [0.205, 0.268, 0.33], low: [0.078, 0.13, 0.2], over: [0.016, 0.026, 0.054],
  ...((globalThis as { __calm?: object }).__calm ?? {}),
}
export const inkGLSL = (c: readonly number[]): string => `vec3(${c.map((x) => x.toFixed(4)).join(',')})`

/** `dark`'s own word on such a night (dark.ts, whose helpers it has). */
export const calmGLSL = `
      // The air on a bearing: black over him, blue where the land ends, and a little of the warmth of whatever burns there.
      vec3 calmAir(vec3 ray){
        float up=max(0.,ray.y), burns=glowAt(ray), by=max(0.,dot(ray,moonTo));
        vec3 air=mix(${inkGLSL(CALM.low)},${inkGLSL(CALM.over)},smoothstep(0.,.62,pow(up,.7)));
        return air+vec3(.040,.055,.070)*pow(by,5.)+vec3(.105,.062,.026)*burns*burns*exp(-up*9.);
      }
      // A few stars, each in its own place of the sky and as steady.
      float stars(vec3 ray){
        vec2 p=ray.xz/(1.+ray.y)*30., cell=floor(p);
        float one=hash21(cell+3.7);
        if(one<.90) return 0.;
        vec2 at=.25+.5*vec2(hash21(cell+11.3),hash21(cell+29.1));
        return (.35+.65*fract(one*91.))*(1.-smoothstep(.045,.105,distance(fract(p),at)));
      }
      vec3 calmSky(vec3 ray, float clock){
        vec3 air=calmAir(ray);
        if(ray.y<=0.) return air;
        // Cloud in long thin sheets, the moon in it.
        float sheet=smoothstep(.46,.74,heaps(ray.xz/(.30+ray.y)*vec2(.9,1.5)+vec2(clock*.006,clock*.002)));
        air+=vec3(.026,.036,.048)*sheet*(.35+1.6*pow(max(0.,dot(ray,moonTo)),3.));
        return air+vec3(.62,.70,.78)*stars(ray)*(1.-sheet)*smoothstep(.06,.30,ray.y)+.8*moonSky(ray,clock);
      }
      vec3 calmNight(vec3 c, Here h){
        if(h.sky) return c+(1.-h.lamp)*laid(calmSky(h.ray,h.clock));
        // Letters that burn of themselves do so here as on any night (dark.ts).
        vec4 own=texelFetch(frame,ivec2(gl_FragCoord.xy),0);
        float letters=own.a<${((SAYS.gone + SAYS.far) / 2).toFixed(4)} ? clamp((${SAYS.gone.toFixed(2)}-own.a)*${(1 / (SAYS.gone - SAYS.shines)).toFixed(2)},0.,1.) : 0.;
        float open=1.-smoothstep(.2,.6,h.lie.y-h.at.y), away=1.-exp(-pow(h.r/${CALM.away.toFixed(1)},1.7));
        float pool=(1.-smoothstep(.45,.75,h.lay.y))*smoothstep(.87,.98,h.face.y)*smoothstep(-.3,.0,h.at.y-h.lie.x)*(1.-smoothstep(1.5,2.,h.at.y-h.lie.x));
        vec3 seen=c, air=calmAir(vec3(h.ray.x,abs(h.ray.y)*.35,h.ray.z));
        if(pool>0.){
          // Still water has the sky in it, and what burns beyond it.
          vec3 there=calmAir(vec3(h.ray.x,abs(h.ray.y),h.ray.z));
          float lap=bumps(h.at.xz*vec2(.7,2.1)+h.clock*vec2(.05,.11)), burns=glowAt(h.ray);
          seen=mix(seen,c*.6+laid(there*(.75+.5*lap)+vec3(.19,.12,.055)*burns*burns*smoothstep(.45,.7,lap)),pool);
        }
        if(h.r<95.) seen+=(1.-.7*h.lamp)*open*laid(moonOn(h,pool));
        // What is far off goes over into the air there, a lamp's light last.
        return mix(mix(seen,laid(air),away*(1.-.55*h.lamp)),own.rgb*vec3(.68,.75,1.),letters);
      }`
