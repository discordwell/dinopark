import { Vector3, type Mesh } from 'three'
import { type Cut, PI, tile } from './ink.ts'

// Five paintings in the free ends of the three socket strips, between the
// type, digits, portraits and track. Work in real 512-sheet texels.
const strips = [209, 337, 504]
const left = 224, width = 34
export function printFronts(c: CanvasRenderingContext2D) {
  const fill = (colour: string, x: number, y: number, w: number, h: number) => {
    c.fillStyle = colour
    c.fillRect(x, y, w, h)
  }
  const ink = '#0b171e', gold = '#ffa225', cream = '#fff2af'
  for (const [j,y] of strips.entries()) for (let id = 0; id < 5; id++) {
    c.save()
    c.scale(2,2)
    c.translate(left + width*id, y)
    c.beginPath()
    c.rect(0,0,width,6)
    c.clip()
    c.translate(0, -6*j)
    if (id < 4) {
      const small = id >= 2
      // Amber strip, projecting shield and the shadow under the eaves.
      fill(ink, 0, 3, 34, 15)
      fill(gold, 0, 3, 34, small ? 4 : 2)
      fill(ink, 11, 0, 12, 7)
      fill(cream, 13, 0, 8, 5)
      fill(cream, 15, 5, 4, 1)
      if (!small) {
        fill(ink, 16, 1, 2, 3)
        fill(ink, 15, 2, 4, 1)
        for (let x = 3; x < 33; x += 4) fill('#dbc58e', x, 7, 2, 1)
        fill('#264349', 1, 15, 32, 2)
      }
      // At five print pixels across, lose the mullion, keep the jamb.
      if (id % 2 === 0) {
        fill('#efa044', 2, 9, 8, 9)
        fill(cream, 2, 9, 8, 2)
        fill('#ffcf72', 14, 9, 18, 6)
        if (!small) {
          fill('#855237', 2, 11, 2, 7)
          fill(ink, 22, 9, 2, 6)
          fill('#b77535', 14, 14, 18, 1)
        }
      } else {
        for (const x of [2, 19]) {
          fill('#ffbf5a', x, 9, 13, 6)
          if (!small) fill(cream, x, 9, 13, 1)
        }
      }
    } else {
      // The vault has a cold lintel and a pair of gate floods.
      fill(ink, 0, 0, 34, 18)
      fill('#4eaaaa', 0, 0, 34, 1)
      for (const x of [1, 27]) {
        fill('#2d585b', x, 2, 6, 16)
        fill('#c1fff5', x, 7, 6, 3)
        fill('#598a82', x, 10, 6, 2)
      }
      for (const x of [10, 20]) fill('#bdffff', x, 3, 4, 12)
      fill('#bdffff', 13, 7, 8, 4)
    }
    c.restore()
  }
}

// Each wall fits on two triangles. Rejoin its three strips before the
// night print, keeping perspective even across a grazing view.
export const faceGLSL = `
  vec4 frontage(vec2 uv, float metres) {
    float row=clamp((1.-uv.y)*18.,0.,17.99);
    float y=row<6.?${strips[0]}.:row<12.?${strips[1]}.:${strips[2]}.;
    float x=uv.x*512.;
    if(x<${left+2*width}. && metres>65.) x+=${width*2}.;
    return texture2D(sheet,vec2(x,512.-y-mod(row,6.))/512.);
  }
`
function face(m: Cut, z: number, w: number, h: number, id: number) {
  m.quad('#ffffff', [-w/2,0,z], [w/2,0,z], [w/2,h,z], [-w/2,h,z],
    [(left + width*id)*2 + .1, 0, width*2 - .2, 1024])
}

export const frontageReach = 320
export function stationFronts(m: Cut) {
  m.surface = tile.frontage
  for (let i = 0; i < 4; i++) m.at([0, 0, 0], i * PI / 2, () => {
    face(m, i % 2 ? 3.4 : 2.5, i % 2 ? 5 : 6.8, 4.77, i ? 1 : 0)
  })
  // One unit square on the plinth projects the light onto the station's
  // paved cell. The near room uses the three physical fixtures instead.
  m.surface = tile.apron
  m.quad('#ffbd60', [-1,.064,1], [1,.064,1], [1,.064,-1], [-1,.064,-1])
}

export function shelterFronts(m: Cut) {
  m.surface = tile.frontage
  for (let i = 0; i < 4; i++) {
    m.at([0,0,0], i * PI / 2, () => {
      face(m, 9.92, 13.42, 8, 4)
      m.at([8.315,4,8.315], PI/4, () => m.panel('#1e3d41', 0, 0, 0, 4.64, 8))
    })
    m.at([-6.56,0,-6.56], i * PI/2, () => {
      m.panel('#193139', 0, 9.5, 2.17, 4.34, 3.2)
      m.panel('#68b9b9', 0, 11.6, 2.17, 4.34, 1)
      m.panel('#193139', 0, 12.42, 2.17, 4.34, .64)
    })
  }
}

// Select one contiguous range on the active shell. Restore the near cut
// for ray picking, including immediately after a distant camera draw.
export function selectFrontage(mesh: Mesh, start: number, metres: number, deck?: { y: number, end: number }) {
  const eye = new Vector3()
  mesh.frustumCulled = false
  mesh.geometry.setDrawRange(0, start)
  mesh.onBeforeRender = (_, __, camera) => {
    mesh.worldToLocal(eye.setFromMatrixPosition(camera.matrixWorld))
    const x = Math.abs(eye.x), z = Math.abs(eye.z)
    if (deck && eye.y >= deck.y && x < 9 && z < 9 && x + z < 15)
      mesh.geometry.setDrawRange(0, deck.end)
    else if (x*x + z*z > metres*metres)
      mesh.geometry.setDrawRange(start, x*x + z*z > frontageReach**2 ? 0 : Infinity)
  }
  mesh.onAfterRender = () => mesh.geometry.setDrawRange(0, start)
}
