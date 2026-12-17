import { groundTile, slab, surface } from '../kit/ground.ts'

// Square precast panels. Each four-way marker is set in its own dark gasket and
// porcelain bezel. The halo is on the paving, where it remains visible at grazing angles.
export const path = groundTile('ground.path', () => slab('ground.path', surface(`
  vec2 panel=floor(p/1.5);
  vec2 inset=(.5-abs(fract(p/1.5)-.5))*1.5;
  float edge=min(inset.x,inset.y);
  float grit=soil(p*26.);
  vec3 cream=mix(vec3(.54,.495,.365),vec3(.79,.735,.584),seed(panel)*.65+.22*soil(p*.51));
  cream*=.94+.11*grit;
  cream+=.036*ink(abs(edge-.040),.014);
  cream=mix(cream,vec3(.21,.235,.201),ink(edge,.020)*.66);
  // The margin admits one whole 1.5 m slab at a time. Choose one of
  // the four interior slab centres in each 6 m patch, in world space.
  vec2 patchId=floor(p/6.);
  vec2 seat=step(vec2(.5),vec2(seed(patchId+1.3),seed(patchId+7.9)));
  vec2 lamp=mod(p,6.)-(2.25+1.5*seat);
  float rim=length(lamp);
  cream=mix(cream,vec3(.077,.14,.133),ink(rim,.37));
  cream=mix(cream,vec3(.54,.634,.55),ink(rim,.304));
  cream=mix(cream,vec3(.15,.204,.181),ink(rim,.247));
  // Trace the short prism above its gasket. Its vertical glass is visible to
  // an approaching guest even when the upper face projects to less than a pixel.
  vec3 sight=normalize(cameraPosition-groundWorld);
  // Cap parallax at 40 cm. Even the projected glass stays in its slab.
  vec2 offset=.09*sight.xz/max(.225,sight.y);
  vec2 upper=lamp+offset;
  vec2 base=lamp;
  float climb=clamp(-dot(base,offset)/max(.00001,dot(offset,offset)),0.,1.);
  float glass=ink(length(base+climb*offset),.253);
  float lens=ink(abs(upper.x)+abs(upper.y),.274);
  cream=mix(cream,vec3(.68,.49,.22),glass);
  diffuseColor.rgb=mix(cream,vec3(1.,.91,.68),lens);
`, .67, '', `
  float spill=exp(-2.25*rim*rim);
  vec3 pool=vec3(.44,.24,.08);
  #ifdef USE_ENVMAP
    spill=exp(-1.30*rim*rim);
    pool=vec3(2.38,1.22,.32);
  #endif
  // The margin can include a spare slab from the next patch. Suppress
  // borrowed light if its source would be outside this run of paving.
  vec2 origin=abs(cellLocal-lamp/cellScale);
  spill*=1.-step(12.,max(origin.x,origin.y));
  totalEmissiveRadiance+=vec3(8.,4.8,1.9)*lens+vec3(5.8,2.1,.37)*glass+pool*spill;
`)))
