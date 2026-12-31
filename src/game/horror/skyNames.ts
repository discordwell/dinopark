/**
 * The name over a gate at the end of a road (R340): tall standing letters on its lintel, lit, the park's own welcome to that part of it. He who walks the road has
 * it against the sky long before the gate is there: the night's air lets nothing be seen past some thirty metres, so from farther off it stands on the sky, on its
 * true bearing and as large as it would be from there, fainter the farther (as smoke.ts), and by the time the gate comes out of the dark the letters are where they
 * stand. "Long bare walks where nothing told me where I was"; he went by the stables and saw no gate (playtest far-2, 246 to 494; the coordinator, 2026-12-24).
 */
import * as T from 'three'
import type { SceneryView } from '../../contract/view.ts'
import { lookStock } from '../../assets/looks/brochure/press.ts'
import { NIGHT_PRINT } from '../../core/data/look.ts'
import { MARK_BOARD, ROAD_LIES } from '../../core/data/journey.ts'
import { SAYS } from '../../assets/looks/brochure/illumination.ts'
import { stripGLSL } from './dark.ts'
import { wetGLSL } from './wetSkin.ts'

/** Drawn no farther from the eye than this, inside the clip planes, scaled to match. */
const DRAWN = NIGHT_PRINT.far * 0.9
/** The letters' foot over the ground, how high they are, the most a name is wide, metres; seen from so far, and whole from so near. */
// R381 (playtest day-3, 252: a minute on a bald hill by the turning, the map's arrow on the cliffs' entrance, and its letters dim and far off at last): from 400 m, where they were seen from 230.
const N = { foot: 8.5, high: 2.3, wide: 17, from: 400, whole: 60, rows: 7, cols: 5, gap: 1.7 } as const
/**
 * And from afar no lower on the sky than this, radians over the eye's level: the banks by the road, a few metres off, hid them from its fork on (at 300 m they stood a degree and a half up). From under
 * 180 m they stand where they stand. Nor is a dot of them ever smaller to the eye than a dot of the
 * picture, and from there on they turn their face to it.
 *
 * 438, 405 (playtest far-9: the letters of far signs "flicker and garble"): until 2026-12-27 they shrank on till 95 m, where a dot of theirs was half a dot of the picture high, and stood aslant besides: whole strokes fell between
 * two lines of it, others with each step. One board, and one coarse picture.
 */
const UP = 0.047
/**
 * What carries them (outside look at 336, row 8: "bare orange letters in the sky on hair-thin posts, no board, no lamp; they read as a caption on the screen"): a dark board in an iron frame, so many dots wider and higher
 * than its letters, on two legs with a cross between, two hooded lamps on its upper edge whose light runs down it. Each lies so many metres behind the letters on the way of the look, from whichever side one comes.
 */
const BOARD = { beside: 2.2, over: 1.5, frame: 0.42, lamps: 0.3, /** The numbers `lit` tells the parts by. */ of: { iron: 0, leg: -1, face: -2, frame: -3, lamp: -4 }, behind: { iron: 0.09, face: 0.05, frame: 0.025 } } as const
/** From afar no lower on the sky than the ground before them, by so many radians: a bank by the road took the lower half of a name away. Looked for at so many metres from him, and never higher than so. */
const CLEARS = { by: 0.014, at: [4, 7, 11, 16, 23, 32, 44, 60, 80], most: 0.17, from: N.whole, whole: 105 } as const
/** So far down go the legs they stand on from afar, metres under their foot: as high as they stand, and as they are lifted for the banks (UP). */
const FAR_LEGS = 15
/** The angle a dot of the picture takes in its middle, radians. */
const PIXEL = (2 * Math.tan((NIGHT_PRINT.fovDegrees * Math.PI) / 360)) / NIGHT_PRINT.rows
/**
 * How many times as large as they are the letters stand, `away` metres off, a dot of them `dot` metres: as large as they are till that is one of the picture's own, and so large to the eye from there on. And how far they have turned
 * to it by then, `facing` theirs and `to` the way to the eye. A gate's name has two faces: an area
 * reaches farther than its gate's own line, and from there it was read backwards (405); `behind`: he sees the second.
 */
export function fromAfar(away: number, dot: number, facing: number, to: number): { readonly scale: number; readonly turn: number; readonly behind: boolean } {
  const want = (away * PIXEL) / dot, share = Math.max(0, Math.min(1, (want - 0.7) / 0.5)), off = Math.atan2(Math.sin(to - facing), Math.cos(to - facing)), side = Math.abs(off) > Math.PI / 2 ? off - Math.sign(off) * Math.PI : off
  return { scale: Math.max(1, want), turn: facing + side * share * share * (3 - 2 * share), behind: Math.abs(off) > Math.PI / 2 }
}
/** Whether the eye, `to` the way to it, sees the second face of one that looks `facing`. */
const isBehind = (facing: number, to: number): boolean => Math.cos(to - facing) < 0
/** What a name takes of the sky, radians: the way to its middle and half its width, its foot and its head over the eye's level; `after`: it gives way first (a hut's number), and then how far off it is. */
export interface OnSky { readonly to: number; readonly half: number; readonly low: number; readonly high: number; readonly away: number; readonly after?: boolean; /** What it says, where he can read it. */ readonly says?: string }
/**
 * 470, 477 (playtests far-9 and far-10, 2026-12-27: TOWN GATE over CALDERA "one muddle from the seat"; "the letters stand one behind the other: HATC STABLES"): one name to a piece of the sky. Which of them stand there: the nearest,
 * and of the others each that is clear of those.
 * 559 (playtest far-11, 2026-12-27, from the jeep's seat at a fork: "sometimes the same word twice at two places: looks like a fault"): and one word once. The arm's own sign says STABLES, and the stables' gate behind it waits till he is past.
 */
export function clearOnSky(all: readonly OnSky[]): readonly boolean[] {
  const shown = all.map(() => false), kept: OnSky[] = [], order = all.map((_, i) => i).sort((a, b) => Number(all[a]!.after ?? false) - Number(all[b]!.after ?? false) || all[a]!.away - all[b]!.away || a - b)
  for (const i of order) {
    const x = all[i]!, over = kept.some((k) => (x.says !== undefined && x.says === k.says) || Math.abs(Math.atan2(Math.sin(x.to - k.to), Math.cos(x.to - k.to))) < x.half + k.half + SKY.beside && x.low < k.high + SKY.over && k.low < x.high + SKY.over)
    if (!over) { shown[i] = true; kept.push(x) }
  }
  return shown
}
/** So much clear sky between two names, radians; and how quickly one goes and comes, a second. */
const SKY = { beside: 0.012, over: 0.006, fades: 2.5 } as const

/** The letters over an entrance that is shut tonight are no light: seen from so near, black on the sky. */
const DEAD = { from: 58 } as const
/** A hut's number (R375): so much smaller, its foot over the hut's own signs. */
const HUT = { size: 0.55, foot: 5.3, from: 230, haze: 0.82 } as const

/** The arms' names where a road parts (R386; ROAD_LIES.turns): on two legs of their own, read from the jeep's seat before he has to choose. */
const TURN = { ...ROAD_LIES.turns, haze: 0.5 } as const

/** Five dots by seven a letter, a row a number, its highest bit the left dot: letters that stand apart on a picture 180 rows high. */
export const DOTS: Readonly<Record<string, readonly number[]>> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17], Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [31, 2, 4, 2, 1, 17, 14], 4: [2, 6, 10, 18, 31, 2, 2],
  5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
}

/** The lit strips of a name and the rail and posts it stands on, in metres round the middle of its foot. */
export function lettered(text: string, own?: { readonly dot: number; readonly legs: number }): { readonly position: Float32Array; readonly lit: Float32Array; readonly width: number; readonly dot: number } {
  const name = text.toUpperCase().replace(/[^A-Z0-9 ]/g, ''), across = name.length * (N.cols + N.gap) - N.gap
  const dot = own?.dot ?? Math.min(N.high / N.rows, N.wide / across), width = across * dot, high = N.rows * dot
  const position: number[] = [], lit: number[] = []
  // `lit`: the letter's number from 1, or what it is of the board (BOARD.of).
  const quad = (x0: number, y0: number, x1: number, y1: number, z: number, of: number): void => { position.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y0, z, x1, y1, z, x0, y1, z); for (let i = 0; i < 6; i++) lit.push(of) }
  ;[...name].forEach((ch, k) => (DOTS[ch] ?? []).forEach((row, r) => {
    const left = -width / 2 + k * (N.cols + N.gap) * dot, y = high - (r + 1) * dot
    for (let c = 0; c < N.cols; c++) {
      if ((row & (16 >> c)) === 0) continue
      let to = c
      while (to + 1 < N.cols && (row & (16 >> (to + 1))) !== 0) to++
      quad(left + c * dot, y, left + (to + 1) * dot, y + dot * 1.02, 0, k + 1)
      c = to
    }
  }))
  const { of } = BOARD, x1 = width / 2 + BOARD.beside * dot, [y0, y1, w] = [-BOARD.over * dot, high + BOARD.over * dot, BOARD.frame * dot]
  quad(-x1, y0, x1, y1, 0, of.face)
  for (const [a, b, c, d] of [[-x1 - w, y1, x1 + w, y1 + w], [-x1 - w, y0 - w, x1 + w, y0], [-x1 - w, y0, -x1, y1], [x1, y0, x1 + w, y1]] as const) quad(a, b, c, d, 0, of.frame)
  for (const s of [-1, 1]) { const x = s * BOARD.lamps * width; quad(x - 0.2 * dot, y1 + w, x + 0.2 * dot, y1 + 1.1 * dot, 0, of.frame); quad(x - 1.1 * dot, y1 + 1.1 * dot, x + 1.1 * dot, y1 + 1.7 * dot, 0, of.frame); quad(x - 0.8 * dot, y1 + 0.7 * dot, x + 0.8 * dot, y1 + 1.15 * dot, 0, of.lamp) }
  // 400 (playtest far-8, 3710 to 3745: "a floating picture behind everything, letters drawn over the smoke"): from afar, where their iron is gone in the dark, they stand on two legs that go down into the land.
  const leg = own === undefined ? 0.62 * width / 2 : 0.8 * width / 2, foot = own === undefined ? -0.95 : -own.legs - 0.4, thick = Math.max(0.1, 0.42 * dot)
  for (const s of [-1, 1]) {
    quad(s * leg - thick, foot, s * leg + thick, y0, 0, of.iron)
    if (own === undefined) quad(s * leg - 0.42, -FAR_LEGS, s * leg + 0.42, y0, 0, of.leg)
  }
  return { position: new Float32Array(position), lit: new Float32Array(lit), width, dot }
}

/** `height`: the ground's, metres (earth.ts). */
export function skyNames(all: NonNullable<SceneryView['gateNames']>, height: (x: number, z: number) => number = () => -99): { readonly object: T.Object3D; frame(eye: T.Vector3, seconds: number, under: boolean): void; dispose(): void } {
  const object = new T.Group(), clock = { value: 0 }
  const each = all.map(({ text, behind, at, facing, fails, hut, dark, turn, ribs }) => {
    // Its two faces, the second where it says something else to whoever stands behind it (591).
    const face = (says: string) => {
      const { position, lit, dot, width } = lettered(says, turn ? { dot: TURN.dot, legs: TURN.foot } : undefined), geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.BufferAttribute(position, 3))
      geometry.setAttribute('lit', new T.BufferAttribute(lit, 1))
      return { says, dot, width, geometry }
    }
    const front = face(text), rear = behind === undefined ? front : face(behind), { geometry } = front
    const far = { value: 0 }, back = { value: 0 }, hid = { value: 0 }
    const material = new T.ShaderMaterial({
      side: T.DoubleSide,
      // The letter whose tubes are going, where the area has fared badly.
      uniforms: { ...lookStock('breach').lightUniforms, clock, far, back, hid, large: { value: new T.Vector2(front.width, N.rows * front.dot) }, dims: { value: hut ? HUT.haze : turn ? TURN.haze : 0.26 }, reach: { value: hut ? HUT.from : turn ? TURN.seen : N.from }, tube: { value: dark ? new T.Vector3(0.03, 0.036, 0.042) : hut ? new T.Vector3(0.62, 0.86, 0.94) : new T.Vector3(1, 0.63, 0.27) }, fails: { value: fails ? 1 + (text.length * 7) % text.length + Math.floor(text.length / 3) : -1 } },
      vertexShader: `attribute float lit; varying vec3 world; varying vec2 on; varying float of;
        void main(){
          vec4 w=modelMatrix*vec4(position,1.); of=lit; on=position.xy;
          float behind=lit>.5 || lit<-3.5 ? 0. : lit<-2.5 ? ${BOARD.behind.frame} : lit<-1.5 ? ${BOARD.behind.face} : ${BOARD.behind.iron};
          w.xyz+=normalize(w.xyz-cameraPosition)*behind; world=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
        }`,
      fragmentShader: `
        ${wetGLSL}
        ${stripGLSL}
        uniform float clock, far, fails, dims, reach, back, hid; uniform vec3 tube; uniform vec2 large; varying vec3 world; varying vec2 on; varying float of;
        void main() {
          vec3 eye=normalize(world-cameraPosition), air=stripAt(eye);
          float beat=floor(clock*11.), burns=abs(of-fails)<.5 ? step(.62,fract(sin(beat*12.9898)*43758.5453))*.7+.3 : 1.;
          bool letter=of>.5, lamp=of<-3.5, frame=of<-2.5 && !lamp, face=of<-1.5 && of>-2.5, leg=of<-.5 && of>-1.5, iron=!letter && of>-.5;
          // Its legs stand till its gate itself is seen under it.
          if (leg && far<=${(NIGHT_PRINT.far * 0.94).toFixed(1)} || iron && far>${(NIGHT_PRINT.far * 0.94).toFixed(1)}) discard;
          const vec3 bare=vec3(.02,.026,.03);
          // The hoods' light runs down the board, and the letters' own lies on it round them.
          vec2 q=on/large; float falls=exp(-pow((abs(q.x)-${BOARD.lamps.toFixed(2)})/.17,2.))*(.25+.75*clamp(q.y,0.,1.1));
          vec3 c=letter ? mix(tube*(.12+.88*burns),bare,back) : lamp ? mix(tube*1.1,bare,back) : face ? vec3(.013,.017,.018)+tube*(1.-back)*(.022+.085*falls) : frame ? vec3(.050,.058,.060) : bare;
          // The farther, the more of the night's air is before it; the iron is gone first, the board with its letters. What is dark stays darker than the air behind it till it is gone.
          bool lit=(letter || lamp) && back<.5, sign_=letter || lamp || face || frame;
          float haze=lit ? smoothstep(${N.whole.toFixed(1)}*.4,reach,far)*dims : leg ? .08+.80*smoothstep(${N.whole.toFixed(1)},reach,far) : sign_ ? .62*smoothstep(${N.whole.toFixed(1)}*.6,reach,far) : smoothstep(${N.whole.toFixed(1)}*.4,${N.whole.toFixed(1)}*1.5,far);
          // It says so to the last pass, which then lays no air on it, and how far it gives way to another (dark.ts).
          gl_FragColor=vec4(screen(mix(c,air,sign_ ? haze : max(haze,hid)),.5),sign_ ? mix(${SAYS.shines.toFixed(2)},${SAYS.gone.toFixed(2)},hid) : 1.);
        }`,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.rotation.y = facing
    mesh.name = 'gate name'
    object.add(mesh)
    return { mesh, front, rear, at, facing, far, back, hid, hut: hut === true, was: { seen: false }, material, foot: hut ? HUT.foot : turn ? TURN.foot : ribs ? MARK_BOARD.ribsFoot : N.foot, size: hut ? HUT.size : ribs ? 0.42 : 1, from: dark ? DEAD.from : hut ? HUT.from : turn ? TURN.seen : N.from, turn: turn === true }
  })
  /** How high over the eye's level its foot is seen, metres at its own distance: as it stands, and from afar over the ground before it. */
  const footOver = (eye: T.Vector3, { at, foot, size, turn }: (typeof each)[number]): number => {
    const [dx, dz] = [at.x - eye.x, at.z - eye.z], away = Math.hypot(dx, dz) || 1, stands = at.y + foot - eye.y
    if (size !== 1 || turn) return stands
    const s = Math.min(1, Math.max(0, (away - CLEARS.from) / (CLEARS.whole - CLEARS.from))), bank = s === 0 ? 0 : Math.max(0, ...CLEARS.at.filter((d) => d < away - 15).map((d) => (height(eye.x + (dx * d) / away, eye.z + (dz * d) / away) - eye.y) / d + CLEARS.by))
    return Math.max(stands, Math.min(away, N.from) * UP, away * Math.min(CLEARS.most, bank) * s * s * (3 - 2 * s))
  }
  return {
    object,
    frame(eye, seconds, under) {
      object.visible = !under
      const dt = Math.max(0, Math.min(0.2, seconds - clock.value))
      clock.value = seconds
      const seen = each.filter(({ at, from }) => Math.hypot(at.x - eye.x, at.z - eye.z) < from)
      const clear = clearOnSky(seen.map((n): OnSky => {
        const { front, rear, at, facing, size, turn, hut } = n
        const [dx, dz] = [at.x - eye.x, at.z - eye.z], away = Math.hypot(dx, dz) || 1, dy = footOver(eye, n), to = Math.atan2(-dx, -dz), { says, dot, width } = isBehind(facing, to) ? rear : front, as = fromAfar(away, dot * size, facing, to), k = (size * as.scale) / away
        return { to, half: (width / 2) * k * Math.abs(Math.cos(to - as.turn)), low: dy / away, high: dy / away + N.rows * dot * k, away, after: hut, ...(turn && as.behind ? {} : { says }) }
      }))
      for (const n of each) {
        const i = seen.indexOf(n), hides = i >= 0 && !clear[i]
        // One that comes into sight behind another was never there; one that goes behind another goes out over a moment.
        n.hid.value = !n.was.seen || i < 0 ? Number(hides) : Math.max(0, Math.min(1, n.hid.value + (hides ? 1 : -1) * SKY.fades * dt))
        n.was.seen = i >= 0
      }
      for (const n of each) {
        const { mesh, at, facing, front, rear, far, back, hid, size, from, turn } = n
        const [dx, dz] = [at.x - eye.x, at.z - eye.z], away = Math.hypot(dx, dz) || 1, dy = footOver(eye, n), k = Math.min(1, DRAWN / away)
        far.value = away
        mesh.visible = away < from && hid.value < 0.99
        mesh.position.set(eye.x + dx * k, eye.y + dy * k, eye.z + dz * k)
        const { dot, geometry } = isBehind(facing, Math.atan2(-dx, -dz)) ? rear : front, as = fromAfar(away, dot * size, facing, Math.atan2(-dx, -dz))
        mesh.geometry = geometry
        ;(n.material.uniforms.large!.value as T.Vector2).set((geometry === front.geometry ? front : rear).width, N.rows * dot)
        mesh.scale.setScalar(k * size * as.scale)
        // 405 (playtest far-9, 493 and 511: "garbled, and mirrored"): from behind a name over a gate reads as it does from before it; one at a fork is for whoever comes to the fork, and has a dark back (389: "which is the gate?").
        if (as.behind && !turn) mesh.scale.x *= -1
        back.value = as.behind && turn ? 1 : 0
        mesh.rotation.y = as.turn
      }
    },
    dispose() {
      object.removeFromParent()
      for (const { front, rear, material } of each) { front.geometry.dispose(); rear.geometry.dispose(); material.dispose() }
    },
  }
}
