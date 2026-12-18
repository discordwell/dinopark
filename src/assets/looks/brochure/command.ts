import { Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import type { CommandCenterView, PenPlan } from '../../../contract/view.ts'
import type { SiteCell } from '../../../contract/ids.ts'
import { cellCentreWorld } from '../../../core/ids.ts'
import { CELL_WORLD_METRES as cell } from '../../../core/data/scale.ts'
import { Cut, gold, paper, PI, red, sea } from './ink.ts'
import { flat } from './terrain.ts'
import { lookStock } from './press.ts'

/** Place on the occupied cell only. Reuse across moves. The small pulse
 * belongs to the light, never to the footprint or the reach marks. */
export function commandGlow() {
  const ring = new Mesh(
    new PlaneGeometry(cell, cell).rotateX(-PI / 2),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: lookStock('builder').stock.uniforms.time! },
      vertexShader: `
      varying vec2 p;
      void main() {
        p=position.xz/12.;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 p;
      uniform float time;
      void main() {
        vec2 q=abs(p);
        float radius=max(max(q.x,q.y),.57*(q.x+q.y));
        float pulse=sin(2.618*time);
        float d=abs(radius-.887-.008*pulse);
        float line=1.-smoothstep(.003,.052,d);
        float pool=1.-smoothstep(.018,.11,d);
        vec3 col=mix(vec3(.47,.21,.73),vec3(.94,.80,1.),line);
        gl_FragColor=vec4(col,pool*(.79+.08*pulse)+.14*line);
      }`,
    }),
  )
  ring.renderOrder = 2.5
  ring.name = 'Occupied command center'
  return ring
}

/** An intermittent brass rule on the dry edges of cells within reach.
 * clear tests the full 2 m radius in world space, including roads and walks. */
export function commandReach(
  center: Pick<CommandCenterView, 'x' | 'z' | 'span' | 'watchMetres'>,
  clear: (x: number, z: number, radius: number) => boolean,
  watched: readonly Pick<PenPlan, 'x' | 'z' | 'span'>[] = [],
) {
  const m = new Cut(lookStock('builder'))
  const range = (center.watchMetres - center.span / 2) / cell
  const n = Math.floor(range)
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      if (Math.hypot(i, j) > range) continue
      for (const [dx, dz] of [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
      ] as const) {
        if (Math.hypot(i + dx, j + dz) <= range) continue
        for (const offset of [-9, -3, 3, 9]) {
          const x = center.x + i * cell + dx * 10 + dz * offset,
            z = center.z + j * cell + dz * 10 + dx * offset
          if (!clear(x, z, 2)) continue
          m.at([x, 0.085, z], Math.atan2(dx, dz), () => {
            flat(m, sea, 0, 0, 0, 3.65, 1.54)
            flat(m, gold, 0, 0.008, 0, 2.68, 0.87)
          })
        }
      }
    }
  for (const pen of watched)
    for (const dx of [0, 1])
      for (const dz of [0, 1]) {
        m.at(
          [pen.x + dx * pen.span, 0.086, pen.z + dz * pen.span],
          0,
          () => {
            for (const a of [0, 1]) {
              flat(m, sea, a ? 6 : 2, 0, a ? 2 : 6, a ? 10 : 2, a ? 2 : 10)
              flat(m, gold, a ? 6 : 2, 0.008, a ? 2 : 6, a ? 9 : 1, a ? 1 : 9)
            }
          },
          [dx ? -1 : 1, 1, dz ? -1 : 1],
        )
      }
  return m.vertexCount ? m.finish(false) : null
}

/** Use only with the station coverage tool. The game owns the distances. */
export function stationReach(cells: readonly { cell: SiteCell; covered: boolean }[]) {
  const m = new Cut(lookStock('builder'))
  for (const c of cells) {
    const { x, z } = cellCentreWorld(c.cell, cell)
    m.at([x, 0.09, z], PI / 4, () => {
      flat(m, c.covered ? sea : red, 0, 0, 0, 4.2, 4.2)
      flat(m, paper, 0, 0.008, 0, 2.99, 0.73)
      if (c.covered) flat(m, paper, 0, 0.008, 0, 0.73, 2.99)
    })
  }
  return m.vertexCount ? m.finish(false) : null
}
