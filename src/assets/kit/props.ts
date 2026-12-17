import * as T from 'three'
import { type Masonry } from './buildings.ts'
import { part } from './forms.ts'
import { canvasTexture } from './materials.ts'

/** A press-moulded diffuser. Only mesh visibility changes when an individual fixture switches. */
export function diffuser(b: Masonry, geometry: T.BufferGeometry, cold: string, hot: string) {
  const off = b.group('unpowered')
  part(off.g, b.m, geometry, cold)
  const on = b.group('powered')
  const glass = new T.MeshStandardMaterial({
    color: hot, emissive: hot, emissiveIntensity: 2.3, roughness: .34, fog: false,
  })
  // Both poses share the diffuser geometry. Only the cold finish reads its vertex tint.
  on.g.add(new T.Mesh(geometry, glass))
  return on
}

export function switchPower(root: T.Group) {
  const on = root.getObjectByName('powered')!, off = root.getObjectByName('unpowered')!
  return (clip: string) => {
    on.visible = clip === 'on'
    off.visible = !on.visible
  }
}

/** A graded pool of sodium light. Broad broken bands pick out the wet surface close to the pole. */
export function lampPool(b: Masonry) {
  const map = canvasTexture(128, 128, (ctx) => {
    const wash = ctx.createRadialGradient(64, 64, 1, 64, 64, 62)
    wash.addColorStop(0, 'rgba(255,201,114,.76)')
    wash.addColorStop(.36, 'rgba(255,178,82,.48)')
    wash.addColorStop(.76, 'rgba(250,143,62,.17)')
    wash.addColorStop(1, 'rgba(240,135,53,0)')
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, 128, 128)
    ctx.globalCompositeOperation = 'source-atop'
    ctx.strokeStyle = 'rgba(255,222,158,.24)'
    for (let i = 0; i < 34; i++) {
      const x = 64 + 39 * Math.sin(i * 8.21), y = 64 + 51 * Math.cos(i * 2.76)
      ctx.beginPath()
      ctx.ellipse(x, y, 3 + i % 6, .55, -.12, 0, Math.PI * 1.45)
      ctx.stroke()
    }
  })
  const mat = new T.MeshBasicMaterial({ map, transparent: true, blending: T.AdditiveBlending, depthWrite: false })
  const pool = new T.Mesh(new T.PlaneGeometry(8, 9).rotateX(-Math.PI / 2), mat)
  pool.position.y = .032
  pool.renderOrder = 1
  b.g.add(pool)
}

/** Front enamel and lettering are one printed surface, with a little return in low light. */
export function printedFace(b: Masonry, w: number, h: number, pos: [number, number, number],
  resolution: [number, number], draw: (ctx: CanvasRenderingContext2D) => void) {
  const map = canvasTexture(...resolution, draw)
  map.anisotropy = 8
  const mat = new T.MeshStandardMaterial({
    map, roughness: .59, emissiveMap: map, emissive: '#ffffff', emissiveIntensity: .18,
  })
  return part(b.g, mat, new T.PlaneGeometry(w, h), '#ffffff', pos)
}

/** Raised map-table enamel, outlined in plan in metres with the nose toward +Z. */
export function mapPlate(b: Masonry, outline: readonly (readonly [number, number])[], y: number,
  thickness: number, scale: number, color: string) {
  const shape = new T.Shape(outline.map(([x,z]) => new T.Vector2(x*scale, -z*scale)))
  const geo = new T.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false }).rotateX(-Math.PI/2)
  return part(b.g,b.m,geo,color,[0,y,0])
}
