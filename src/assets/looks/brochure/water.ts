import { PI, tile, type Cut, type V } from './ink.ts'

// The red channel is distance down the beach, also read by footing.ts.
// Green measures the wider shelf under the water. Blue selects this ink
// on the shared day material.
const sand = '#0000ff'
const shore = '#3d00ff'
const shallows = '#ff34ff'
const channel = '#ff8aff'
const bed = '#ffffff'
const reach = 9.54
const lip = 1.45
const shelf = 5
const turns = [3, 6, 12, 9]
type Section = (inset: number) => V[]

// Cut the light in island metres, so a cove can run across any number of
// squares, even when some are drawn in a park's own coordinate system.
export const lakeGLSL = `
  vec3 waterSeed(vec2 cell) {
    vec3 h=fract(cell.xyx*vec3(.1031,.1030,.0973));
    h+=dot(h,h.yxz+33.33);
    return fract((h.xxy+h.yzz)*h.zyx);
  }
  float shoal(vec2 at) {
    vec2 c=floor(at), q=fract(at);
    float s=q.x+q.y>1.?-1.:1.;
    if(s<0.) { c+=1.; q=1.-q; }
    return dot(vec3(1.-q.x-q.y,q),
      vec3(waterSeed(c).x,waterSeed(c+vec2(s,0.)).x,waterSeed(c+vec2(0.,s)).x))-.5;
  }
  float crest(vec2 q,float width,float height,float pixel) {
    float d=height-abs(q.y)-height*max(0.,abs(q.x)/width-.24)/.76;
    return clamp(.5+d/pixel,0.,1.)*clamp(width-abs(q.x)+.5,0.,1.);
  }
  float glints(vec2 p) {
    // Leave stretches of still water between short, broken reflections.
    vec2 size=vec2(37.,26.);
    vec2 at=p/size;
    at.y+=.43*floor(at.x);
    vec3 seed=waterSeed(floor(at));
    vec3 wind=waterSeed(floor(at)+13.);
    vec2 q=(fract(at)-.5)*size-(seed.xy-.5)*vec2(17.,13.);
    float pulse=sin(6.28*wind.y+time*(.8+seed.z));
    q.y+=.5*pulse+.18*(seed.x-.5)*q.x;
    float pixel=clamp(fwidth(p.y),.1,3.);
    float glint=crest(q,2.5+5.5*wind.x+.94*pulse,1.+.45*wind.z,pixel);
    if(wind.z>.93) glint=max(glint,crest(q.yx,4.6,.95,pixel*.5));
    if(wind.y>.5) glint+=.8*crest(q+vec2(12.*wind.z-6.,3.3),2.9,.88,pixel);
    if(wind.x>.72) glint+=.65*crest(q-vec2(4.7,3.),2.,.8,pixel);
    float shine=smoothstep(.06,.74,seed.z)*(.83+.17*pulse);
    return min(glint,1.)*shine;
  }
  vec3 lakeInk(vec2 p,float depth,float mark,float shelf,float wave) {
    // Broad patches in the basin, smaller cuts where the water is thin.
    vec2 w=p+5.*sin(.072*p.yx+.03*p)+1.5*cos(.21*p+.072*p.yx);
    vec2 a=mat2(.85,.53,-.53,.85)*w;
    float drift=shoal(vec2(w.x-.21*w.y,w.y+.31*w.x)/33.);
    float basin=1.35*shoal(a/75.)+.51*drift;
    float beach=1.22*drift+.48*shoal(a/13.);
    // Take the local waterline off the shelf, leaving a clear thread of
    // turquoise even down the middle of a single-square stream.
    float tide=shelf-.27*(mark-.24)*(1.-smoothstep(.08,.48,shelf));
    float level=max(.82*tide,tide+mix(.63*beach-.038,.54*basin,smoothstep(.46,.94,tide)));
    vec3 pool=level<.135 ? vec3(.65,.96,.805) :
              level<.36 ? vec3(.32,.9,.76) :
              level<.585 ? vec3(.12,.825,.77) :
              level<.865 ? vec3(.045,.75,.795) :
              level<1.15 ? vec3(.018,.68,.79) : vec3(.035,.60,.75);
    if(depth<.082*wave-.105*beach-.023) pool=vec3(.96,1.,.85);
    vec3 sand=depth<-.12-basin*.23 ? vec3(.99,.868,.583) : vec3(1.,.93,.68);
    vec3 colour=mix(sand,pool,clamp(.5+depth/max(.001,fwidth(depth)),0.,1.));
    return mix(colour,vec3(.95,1.,.912),glints(p)*smoothstep(.09,.34,tide));
  }
`

/** Which of the four quadrants of a square of water are water to their very corner: where four such squares meet. `wet` tells of a square so far east and south of it. */
export const fullQuadrants = (wet: (east: number, south: number) => boolean): number =>
  ([[1, -1], [1, 1], [-1, 1], [-1, -1]] as const).reduce((full, [x, z], i) => full | (wet(x, 0) && wet(0, z) && wet(x, z) ? 1 << i : 0), 0)
/** Of a square of water, which of its neighbours are water too: north 1, east 2, south 4, west 8. */
export const joins = (wet: (east: number, south: number) => boolean): number =>
  ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const).reduce((mask, [x, z], i) => mask | (wet(x, z) ? 1 << i : 0), 0)

// Carry the shelf past a headland into the open lake. The two halves of
// a full corner meet on the diagonal. Each shared edge has a shelf only
// when its other half has a bank, which both squares can tell.
function lake(m: Cut, full: number, i: number) {
  const center: V = [0, 0, 0], north: V = [0, 0, -12], east: V = [12, 0, 0], corner: V = [12, 0, -12]
  m.surface = tile.water
  if (full === 15) return m.quad(bed, center, north, corner, east)
  const toe: V = [4, 0, -4], end: V = [11, 0, -11]
  function half(open: number, mid: V, far: V) {
    if (open) {
      m.wash(channel, bed, toe, center, mid, end)
      m.tri(bed, mid, corner, end)
    } else {
      m.tri(channel, center, mid, toe)
      m.wash(channel, bed, toe, mid, far, end)
      m.tri(bed, far, corner, end)
    }
  }
  half(full & (1 << ((i + 3) % 4)), north, [11, 0, -12])
  half(full & (1 << ((i + 1) % 4)), east, [12, 0, -11])
}

// Three strips on the same plane. The seam of a joined half-edge lies
// at reach, reach - lip, reach - shelf, then the midpoint of the edge.
function beach(m: Cut, section: Section, deep: V[]) {
  const dry = section(0), edge = section(lip), pool = section(shelf)
  for (let j = 1; j < dry.length; j++) {
    m.surface = tile.bank
    m.wash(sand, shore, dry[j - 1]!, dry[j]!, edge[j]!, edge[j - 1]!)
    m.surface = tile.water
    m.wash(shore, shallows, edge[j - 1]!, edge[j]!, pool[j]!, pool[j - 1]!)
    m.wash(shallows, channel, pool[j - 1]!, pool[j]!, deep[j]!, deep[j - 1]!)
  }
}

// Sweep a whole bend around its inside corner, meeting a straight bank
// on the tangent at both ends.
function bend(m: Cut, phase: number) {
  const curve = (side: number, d: number) =>
    Array.from({ length: 14 }, (_, i): V => {
      const t = (i * PI) / 26
      const bow = side < 0 ? 1.01 : 0.67 * Math.sin(3 * t + phase)
      const r = 12 + side * (reach - d) + Math.sin(2 * t) ** 2 * bow
      return [12 - r * Math.cos(t), 0, r * Math.sin(t) - 12]
    })
  const middle = curve(0, 0)
  for (const side of [-1, 1]) beach(m, (d) => curve(side, d), middle)
}

// Run clockwise from north to east. Adjacent quadrants use the same
// radius on their common axis. A null inset draws the channel itself.
function bank(m: Cut, mask: number, i: number, phase: number) {
  const north = mask & (1 << i), east = mask & (1 << ((i + 1) % 4))
  const radius = (axis: number) => 9.92 + 1.82 * Math.sin(phase + ((axis % 4) * PI) / 2 + 1.49)
  const rx = radius(i + 1), rz = radius(i)
  const section = (d: number | null) =>
    Array.from({ length: 6 }, (_, j): V => {
      const u = j / 5, t = (u * PI) / 2
      if (north && east) {
        // A rounded spit of sand. Widen the shelf on its submerged side.
        const bow = Math.sin(2 * t) ** 2
        const r = d === null ? 12 + 1.3 * bow : 12 - reach + d + (1.7 * (d / shelf) ** 3 - 0.33) * bow
        return [12 - r * Math.cos(t), 0, r * Math.sin(t) - 12]
      }
      if (north || east) {
        // Ease off the bow at the seam and again towards the channel.
        const a = north ? 1 - u : u
        const offset = ((north ? rx : rz) - reach) * (1 - a * a * (3 - 2 * a))
        const bow = Math.sin(PI * a) ** 2 * (1.17 * Math.cos(phase + i) + 0.58 * Math.sin(2 * PI * a + phase))
        const b = d === null ? 1.4 * (1 - a * a) : Math.min(11.85, reach + offset + bow * (1 - 0.85 * (d / shelf) ** 2)) - d
        return north ? [b, 0, -12 * a] : [12 * a, 0, -b]
      }
      if (d === null) return [1.4 * Math.sin(t), 0, -1.4 * Math.cos(t)]
      const cove = d + Math.sin(2 * t) ** 2 * (0.78 + 0.21 * Math.cos(phase + 3 * i))
      return [(rx - cove) * Math.sin(t), 0, -(rz - cove) * Math.cos(t)]
    })
  const deep = section(null)
  beach(m, section, deep)
  for (let j = 1; j < deep.length; j++) m.tri(channel, [0, 0, 0], deep[j]!, deep[j - 1]!)
}

/** One square of 24 m of a river, a pool or a lake, drawn about its middle: `variant` is its neighbours, 16 times which of eight banks it has, and 128 times its full quadrants. */
export function waterSquare(m: Cut, variant: number): void {
  const mask = variant & 15
  const phase = ((variant >>> 4) & 7) * 1.67
  const full = variant >>> 7
  const turn = full ? -1 : turns.indexOf(mask)
  if (turn >= 0) return m.at([0, 0, 0], (-turn * PI) / 2, () => bend(m, phase + turn))
  for (let i = 0; i < 4; i++) {
    m.at([0, 0, 0], (-i * PI) / 2, () => {
      if (full & (1 << i)) lake(m, full, i)
      else bank(m, mask, i, phase)
    })
  }
}
