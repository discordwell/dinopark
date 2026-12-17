import { groundTile, slab, surface } from '../kit/ground.ts'

// A buried buttress surfaces in a patch of duff, divides, and tapers back under it.
// Limit each root to its own patch so that there are no severed ends at scatter boundaries.
export const forest = groundTile('ground.forest', () => slab('ground.forest', surface(`
  float damp=soil(p*.34);
  float crumb=soil(p*8.7);
  vec3 duff=mix(vec3(.021,.032,.031),vec3(.087,.070,.049),damp*.62+crumb*.38);
  float moss=smoothstep(.52,.84,soil(p*.66)*.70+crumb*.30);
  duff=mix(duff,vec3(.054,.107,.070),moss);
  vec2 grove=mat2(.8,.6,-.6,.8)*p/6.7;
  vec2 id=floor(grove);
  float turn=seed(id)*6.283;
  vec2 v=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*(fract(grove)-.5)*6.7;
  float t=clamp((v.x+2.25)/4.65,0.,1.);
  float bend=.46*sin(t*5.+turn)+.21*sin(t*10.-turn)+.074*sin(t*22.);
  float girth=(.15+.16*seed(id+.8))*(1.-t)*smoothstep(0.,.17,t);
  float trunk=v.y-bend;
  float fork=trunk-max(0.,t-.36)*1.86-max(0.,t-.56)*1.05;
  float spur=trunk+max(0.,t-.53)*2.12;
  float wood=max(ink(abs(trunk),girth), max(ink(abs(fork),girth*.58),ink(abs(spur),girth*.39)));
  float exposed=smoothstep(.008,.035,girth)*smoothstep(.14,.42,seed(id+2.3));
  vec3 bark=mix(vec3(.070,.053,.039),vec3(.211,.143,.088),crumb*.55+.45*smoothstep(-girth,girth+.001,trunk));
  duff=mix(duff,bark,wood*exposed);
  // Rotate both the scatter lattice and each curled leaf; leave most patches bare.
  vec2 litter=mat2(.93,.37,-.37,.93)*p*2.7;
  vec2 address=floor(litter);
  float pick=seed(address);
  float spin=pick*35.;
  vec2 leaf=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*
    (fract(litter)-.5-(vec2(seed(address+.67),seed(address+9.1))-.5)*.42);
  float blade=max(0.,1.-abs(leaf.x)/.25);
  float fold=leaf.y-.037*sin(leaf.x*12.);
  float leafMask=ink(abs(fold),blade*.105)*smoothstep(.02,.15,blade)*smoothstep(.46,.75,pick);
  leafMask*=1.-smoothstep(.17,.55,max(fwidth(litter.x),fwidth(litter.y)));
  vec3 fallen=mix(vec3(.095,.074,.049),vec3(.264,.168,.078),pick*.6+.4*smoothstep(-.02,.02,fold));
  diffuseColor.rgb=mix(duff,fallen,leafMask);
`, .95)))
