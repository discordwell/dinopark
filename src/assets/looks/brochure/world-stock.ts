import { Group } from 'three'
import { type V, type Cut, PI, instance } from './ink.ts'

export function flat(m: Cut, color: string, x: number, y: number, z: number, w: number, d: number) {
  const a = w / 2,
    b = d / 2
  m.quad(color, [x - a, y, z + b], [x + a, y, z + b], [x + a, y, z - b], [x - a, y, z - b])
}

// One quadrant at a time, from the north radius to the east. At a join,
// the cross section always lands at 10.6 - inset along the shared edge.
// Joined corners turn in towards the land, exposed corners turn out.
export function contour(
  m: Cut,
  mask: number,
  draw: (section: (inset: number, y: number) => V[], side: number) => void,
) {
  for (let i = 0; i < 4; i++) {
    const north = mask & (1 << i),
      east = mask & (1 << (i + 1) % 4)
    m.at([0, 0, 0], (-i * PI) / 2, () =>
      draw((d, y) => {
        const end = 10.6 - d
        const fan: V[] = []
        const p = (x: number, n: number) => fan.push([x, y, -n])
        const offset = i % 2 ? 0.62 : -0.18
        if (north && east) {
          p(end, 12)
          p(12 - (12 - end) * 0.77, 12 - (12 - end) * 0.77)
          p(12, end)
        } else if (north || east) {
          const profile: [number, number][] = [
            [0, end + (east ? offset : 0.44 - offset)],
            [3.8, end + 0.34],
            [7.2, end - 0.58],
            [10, end - 0.29],
            [12, end],
          ]
          for (const [a, b] of profile) east ? p(a, b) : p(b, a)
          if (north) fan.reverse()
        } else {
          const pond = !mask
          p(0, end + offset)
          p(4 - d * 0.17, end - (pond ? 0.45 : 0.12))
          p(7.7 - d * 0.57, end - (pond ? 2.51 : 0.83))
          p(end - (pond ? 0.91 : 0.25), 6.1 - d * 0.31)
          p(end + (i % 2 ? -0.18 : 0.62), 0)
        }
        return fan
      }, i),
    )
  }
}

export function fill(m: Cut, edge: V[], color: string) {
  const center: V = [0, edge[0]![1], 0]
  for (let i = 1; i < edge.length; i++) m.tri(color, center, edge[i]!, edge[i - 1]!)
  const a = edge[0]!,
    b = edge.at(-1)!
  if (a[2] === -12) m.tri(color, center, a, [0, a[1], -12])
  if (b[0] === 12) m.tri(color, center, [12, b[1], 0], b)
}

// Both poses must be usable on frame zero. Only submit the selected shell.
export function switchPose(first: string, second: string, build: (changed: boolean) => Cut) {
  const root = new Group(),
    a = build(false).finish(),
    b = build(true).finish()
  root.add(a, b)
  b.visible = false
  return instance(root, { [first]: 1, [second]: 1 }, (clip) => {
    a.visible = clip !== second
    b.visible = !a.visible
  })
}

// One extra surface on the existing night stock. Integrate in the lamp loop
// when this tile moves to press.ts. No second material, map or screen pass.
// Wet walk ink stops reflecting at 14 m, short of the opposite bank. Follow
// the mirror image down to the water instead, breaking it on low wavelets.
export function riverInk(m: Cut) {
  if (!m.night) return { water: 0, bank: 0 }
  const stock = m.press.stock
  const marker = '// Far-bank reflection'
  if (!stock.fragmentShader.includes(marker)) {
    const anchor = 'if(wet>.01 && r<14.)'
    if (!stock.fragmentShader.includes(anchor)) throw Error('Expected the press lamp loop')
    stock.fragmentShader = stock.fragmentShader.replace(
      anchor,
      `
      ${marker}
      if(kind==17 && r<32. && dot(delta.xz,eye.xz)>0.) {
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
      ${anchor}`,
    )
    // Avoid the quarter-pixel snap at tile edges. The full meadow
    // triangle can win the depth test at grazing angles in software GL.
    // A small constant clip Z offset keeps the bank at grade.
    stock.vertexShader = stock.vertexShader.replace(
      'if(gl_Position.w>.5',
      `
      if(paint.w==17. || paint.w==18.) gl_Position.z-=.0095;
      else if(gl_Position.w>.5`,
    )
    stock.needsUpdate = true
  }
  return { water: 17, bank: 18 }
}
