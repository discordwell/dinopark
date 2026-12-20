/**
 * Unit `fp-view`. The first-person HUD as plain DOM in the overlay, drawn at the window's resolution
 * over the low-resolution night in the look's night palette (the copier's grey and signal red) and
 * its type. Almost no words (R35; the owner: "There's way too much text."): what the world can say,
 * the world says. Each element is small and separate, built from the view model's facts:
 *
 * - the brass row (round fifteen, 05): a cartridge a round under the sight, a spent one an empty place, up while armed
 *   and down with the map (brass.ts, ammoOf);
 * - the detail, a face a man as the night prints it (art/night-life: plain, patched, crossed), up all night and no word
 *   (round fifteen; strangers local-1 and -4 read "0/6 ALIVE" over the row while they still played: the six are the men,
 *   your own life is the hands and the rifle). One spent is outlined in the paper's colour (R132 (2)), drawn living while
 *   the eye is turned to him and crossed as it turns back; the claw's man is the first, at the grab;
 * - round nineteen (05 rule 3): hurt, the frame rimmed in blood (hurt.ts), still, all four edges, until you are mended;
 * - R80: the red beat after a death (death.ts), the same every time, and through it R119's one line naming where you wake;
 * - R114: the strongpoint's board under the faces row, its lamps numbered as on the door, up all night (round twelve), a job done crossed out;
 * - the hold at a relay or a gate, as a bar that fills;
 * - the headline's tell (R13), a red pulse at the edge of the frame on the side where it is;
 * - the strongpoint's choice, two buttons;
 * The map is not here: it is held up in the hands (mapFace.ts, R42).
 *
 * The one instruction a player may need is the help line (src/core/view/help.ts), set in the same
 * type here. The objective, the relays' count, the roll call and the captions are not drawn: a
 * relay is found by its light and the lamps say when one comes on.
 */
import type { FirstPersonView, GuardScene, HudView } from '../../contract/view.ts'
import { AGAIN_FILL, STRIKE_MARK, BRASS, BREACH_HUD, FOLDED_MAP, RED_WASH, SOUND_MARKS, EYES, HURT_EDGE, HURT_TOLD, KEYCAP, NIGHT_PRINT, RELAY_LOOK, SOCKETS, SOCKET_FLY, WAKE_LINES } from '../../core/data/look.ts'
import type { DoorPicture } from './sockets.ts'
import { brassRow, createBrassFill } from './brass.ts'
import { armRise } from './held.ts'
import { createRim } from './hurt.ts'
import { createBlood } from '../../assets/looks/brochure/index.ts'
import { guardDown } from '../../core/guardScene.ts'
import { VOICES } from '../../core/data/sound.ts'
import { createSockets, lampSvg } from './sockets.ts'
import { keycapAt, keycapSvg } from './keycaps.ts'
import { foldedMap } from '../../assets/looks/brochure/index.ts'
import { lessonHtml } from './lesson.ts'
import { createSoundMarks, soundMarkSvg, soundMarksOn } from './soundMarks.ts'
import { sightOpening, sightSvg } from './sight.ts'
import { youFace } from './you.ts'
import { detail, detailStatus } from '../../assets/looks/brochure/ui/detail.ts'
import { createOpeningHud } from './opening/hud.ts'
import type { ScreenHost } from '../screens.ts'


/** Round fifteen: the help line stands clear above two rows of brass, in print rows from the frame's bottom. */
const HELP_ABOVE = BRASS.bottom + 2 * (BRASS.pad + BRASS.height) + BRASS.rowGap + BRASS.pad

/** The look's night palette (NIGHT_PRINT.paper at full and dim value, and signal red) and its type. */
const CSS = `
.fp-hud{--copy:#dce4e2;--dim:rgba(220,228,226,.28);--red:#ff1506;position:absolute;inset:0;pointer-events:none;font:700 13px/1.3 "DejaVu Sans",Verdana,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--copy);text-shadow:0 0 2px #000,0 1px 0 #000}
body:has(.fp-hud) .help{background:rgba(3,7,7,${BREACH_HUD.promptPlate});padding:5px 12px;border-radius:2px;color:var(--copy,#dce4e2);font:700 13px/1.3 "DejaVu Sans",Verdana,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-shadow:0 0 2px #000,0 1px 0 #000;bottom:${(100 * HELP_ABOVE) / NIGHT_PRINT.rows}vh}
.fp-hud .corner{position:absolute;top:16px;left:16px;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.fp-hud .faces{display:flex;gap:calc(var(--face) / 6)}
.fp-hud .faces i{display:block;width:var(--face);height:var(--face);border-radius:50%}
.fp-hud .faces i svg{display:block;width:100%;height:100%}
/* Round fifteen (05): a man spent is a face gone dark. */
.fp-hud .faces .dead,.fp-hud .faces .culled{filter:brightness(${BREACH_HUD.faceDark})}
/* Round sixteen (R132 (2)): a spent man's ring is paper; red is your own death's beat and the tell's alone. */
.fp-hud .faces .changed{outline:2px solid var(--copy);outline-offset:2px}
/* Round seventeen (05 rule 3): your own face ends the row, set apart from the men's. */
.fp-hud .faces .you{margin-left:calc(var(--face) * ${BREACH_HUD.youGap})}
/* Round fifteen (05 section 2): the shelter's door and its sockets in the top right corner (sockets.ts). */
.fp-hud .door{position:absolute;top:16px;right:16px}
.fp-hud .door svg{display:block}
/* Look round twenty-nine (08 section 2.1): under the map's night, the artist's folded map and its key (art/checkpoint foldedMap), in the print's own pixels at the top right. */
.fp-hud .fold{position:absolute;image-rendering:pixelated}
/* Look round twenty-nine (R182 (3)): the setting's sound marks at the frame's edge (soundMarks.ts); off by default. */
.fp-hud .heard{position:absolute;inset:0}
.fp-hud .heard svg{position:absolute;display:block}
/* Look round twenty-nine (08 section 2.5): the lesson, once, in the top third over the raised map, his words as he wrote them (lesson.ts). */
/* Look round thirty-one, step 2 (.audit/r30/step3-montage.png: its plate covered the faces row): its line under the faces row. */
.fp-hud .lesson{position:absolute;inset:0;pointer-events:none;text-transform:none;letter-spacing:.02em;font-weight:400;font-size:16px}
.fp-hud .lesson p{position:absolute;left:50%;top:calc(28px + var(--face, 0px));transform:translateX(-50%);width:min(760px,calc(100% - 32px));margin:0;text-align:center;background:rgba(3,7,7,${BREACH_HUD.promptPlate});padding:8px 14px;border-radius:2px;box-sizing:border-box}
/* Look round thirty (art/post-scene): the kit's two margin scraps at their print places (lesson.ts), the labels between. */
.fp-hud .lesson .margin{position:absolute;display:flex;justify-content:space-between;align-items:flex-start}
.fp-hud .lesson .margin span{display:flex;align-items:center;gap:8px}
.fp-hud .lesson .margin b{font-weight:400;font-style:italic;background:rgba(3,7,7,${BREACH_HUD.promptPlate});padding:2px 6px;border-radius:2px}
.fp-hud .lesson svg{display:block}
/* Look round twenty-nine, R181 (3): the first hurt's line, once, low in the middle, clear of the lesson and the sight. */
.fp-hud .told{position:absolute;left:50%;bottom:24vh;transform:translateX(-50%);width:min(620px,calc(100% - 32px));text-align:center;background:rgba(3,7,7,${BREACH_HUD.promptPlate});padding:8px 14px;border-radius:2px;text-transform:none;letter-spacing:.02em;font-weight:400;font-size:16px}
.fp-hud .fly{position:absolute;left:0;top:0}
.fp-hud .fly svg{display:block;position:absolute;transform:translate(-50%,-50%)}
/* Round fifteen (05 section 6): a keycap on what it works (keycaps.ts). */
.fp-hud .keys{position:absolute;inset:0}
.fp-hud .keys svg{position:absolute;display:block;transform:translate(-50%,-50%)}
.fp-hud .ammo{position:absolute;display:flex;align-items:flex-end;gap:10px}
/* Round fifteen (05): the brass row, in the print's pixels (brass.ts), up in full while armed. */
.fp-hud .rounds svg{display:block;image-rendering:pixelated}
.fp-hud .cross{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
.fp-hud .cross svg{display:block}
/* Round nine: 96 x 3 px went unseen by both strangers through the test door, who let go of E thinking the hold broken. */
.fp-hud .hold{position:absolute;left:50%;top:calc(50% + 30px);width:240px;height:10px;margin-left:-122px;background:rgba(0,0,0,.6);border:2px solid var(--copy);box-shadow:0 0 0 1px #000}
.fp-hud .hold i{display:block;height:100%;background:var(--copy)}
/* Round eleven (R126 (d), stranger F's 165.jpg): the bar in the parts the relay box's windows light in, so the two agree. */
.fp-hud .hold::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(to right,transparent 0 calc(${100 / RELAY_LOOK.windows}% - 2px),#000 calc(${100 / RELAY_LOOK.windows}% - 2px) ${100 / RELAY_LOOK.windows}%)}
.fp-hud .choose{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);display:flex;gap:14px;pointer-events:auto}
.fp-hud .choose button{font:inherit;letter-spacing:inherit;text-transform:inherit;color:var(--copy);background:rgba(0,0,0,.55);border:2px solid var(--copy);padding:8px 14px;cursor:pointer}
.fp-hud .choose button:focus-visible,.fp-hud .choose button:hover{border-color:var(--red)}
.fp-hud .choose kbd{font:inherit;margin-right:8px;opacity:.6}
.fp-hud .near{position:absolute;inset:0;animation:fp-pulse 1.1s ease-in-out infinite}
/* R139 (round eighteen): a hit on its way from out of the frame, a hard claw at that edge (strikeMarks). */
.fp-hud .strikes{position:absolute;inset:0}
.fp-hud .strikes svg{position:absolute;display:block;image-rendering:pixelated}
@keyframes fp-pulse{50%{opacity:.5}}
.fp-hud .dying{position:absolute;inset:0;background:#8a0a04}
/* Round nineteen (05 rule 3): hurt, the frame rimmed in blood in the print's pixels (hurt.ts). */
.fp-hud .hurt{position:absolute;inset:0}
/* Look round twenty-nine (R181 (1), art/blood): the artist's blood on a canvas of the print's own pixels. */
.fp-hud .hurt canvas{display:block;width:100%;height:100%;image-rendering:pixelated;pointer-events:none}
/* R119: where you wake, one line from the red beat until read (WAKE_READ; the tunnel's catch through the red alone). */
.fp-hud .wake{position:absolute;left:50%;transform:translateX(-50%);top:calc(50% - 64px);width:max-content;max-width:calc(100% - 32px);text-align:center;font-size:20px;background:rgba(3,7,7,${BREACH_HUD.promptPlate});padding:4px 12px;border-radius:2px}
/* Look round twenty-one: the shelter's door stands in the corner once the opening is over, its sockets empty. Look round
   twenty-two (R152): from the map's raise at the door, while its jobs pulse with the sockets (sockets.ts createPairing). */
.fp-hud.opening>.ammo,.fp-hud.opening>.hold,.fp-hud.opening:not(.raised)>.door{display:none!important}
.fp-hud [hidden]{display:none!important}
`

export interface Hud {
  /**
   * `red`: R80's red beat after a death, 0 to 1 (death.ts); `line`: R119's where you wake, from the red beat until it
   * is read (WAKE_READ); `woke`: a plain waking's line stands, so the row of faces stays up with the man just lost;
   * `pulse`: the door's socket lit with its job on the raised map (sockets.ts createPairing).
   */
  draw(view: FirstPersonView, frameSeconds: number, red?: number, line?: string | null, woke?: boolean, pulse?: number | null): void
  dispose(): void
}

export function createHud(overlay: HTMLElement, host: Pick<ScreenHost, 'hold'>): Hud {
  const root = document.createElement('div')
  root.className = 'fp-hud'
  root.innerHTML = `<style>${CSS}</style>
    <div class="hurt" hidden></div>
    <div class="dying" hidden></div>
    <div class="wake" hidden></div>
    <div class="near" hidden></div>
    <div class="strikes"></div>
    <div class="heard"></div>
    <div class="corner"><div class="faces" hidden></div></div>
    <div class="door" hidden></div>
    <canvas class="fold" width="${FOLDED_MAP.size[0]}" height="${FOLDED_MAP.size[1]}" hidden></canvas>
    <div class="lesson" hidden></div>
    <div class="told" hidden></div>
    <div class="fly" hidden></div>
    <div class="ammo"><div class="rounds"></div></div>
    <div class="cross"></div>
    <div class="keys"></div>
    <div class="hold" hidden><i></i></div>
    <div class="choose" hidden></div>`
  overlay.append(root)
  const q = <E extends HTMLElement>(sel: string) => root.querySelector(sel) as E
  const el = {
    hurt: q('.hurt'), dying: q('.dying'), wake: q('.wake'), near: q('.near'), strikes: q('.strikes'),  faces: q('.faces'), ammo: q('.ammo'), rounds: q('.rounds'),
    corner: q('.corner'), door: q('.door'), fold: q('.fold'), heard: q('.heard'), lesson: q('.lesson'), told: q('.told'), fly: q('.fly'), keys: q('.keys'), cross: q('.cross'), hold: q('.hold'), holdBar: q('.hold i'), choose: q('.choose'),
  }

  const last = new Map<HTMLElement, string>()
  const set = (node: HTMLElement, html: string) => {
    if (last.get(node) === html) return
    last.set(node, html)
    node.innerHTML = html
  }
  const show = (node: HTMLElement, visible: boolean) => {
    if (node.hidden === !visible) return
    node.hidden = !visible
  }

  // Look round twenty-nine: the folded map drawn once at its native print size; the page scales it (FOLDED_MAP).
  foldedMap((el.fold as unknown as HTMLCanvasElement).getContext('2d')!, 0, 0)
  const opening = createOpeningHud(root)
  const marks = createMarks()
  const sockets = createSockets(BREACH_HUD.boardSeconds)
  let chooseKey = ''
  let lastLine: string | null = null
  let seconds = 0
  // Look round twenty-two (R151): whether the brass row was up the frame before, and how long since it came up.
  let brassWas: boolean | null = null
  let brassAgo = Infinity
  // Each man's scene as the rules' `guardSaves` began it: the view hands it only in that frame (actors keep it so too).
  const scenes = new Map<string, GuardScene>()
  const hurtRim = createRim()
  // Look round twenty-nine (art/blood's packet): one canvas kept between hits, rebuilt on a change of the print's size only.
  let bloodNow: { columns: number; rows: number; drawing: ReturnType<typeof createBlood>; pixels: ImageData; ctx: CanvasRenderingContext2D } | null = null
  const bloodOf = (columns: number, rows: number) => {
    if (bloodNow && bloodNow.columns === columns && bloodNow.rows === rows) return bloodNow
    const canvas = document.createElement('canvas')
    canvas.width = columns
    canvas.height = rows
    el.hurt.replaceChildren(canvas)
    const drawing = createBlood(columns, rows)
    bloodNow = { columns, rows, drawing, pixels: new ImageData(drawing.rgba, columns, rows), ctx: canvas.getContext('2d')! }
    return bloodNow
  }
  const heardMarks = createSoundMarks()
  const brassFill = createBrassFill()

  return {
    draw(view, frameSeconds, red = 0, line = null, woke = false, pulse = null) {
      const hud = view.hud
      show(el.dying, red > 0)
      if (red > 0) el.dying.style.opacity = (BREACH_HUD.deathRed * red).toFixed(2)
      show(el.wake, line !== null)
      if (line !== null && el.wake.textContent !== line) el.wake.textContent = line
      opening.draw(view)
      if (view.guardSave) scenes.set(view.guardSave.member, view.guardSave.scene)
      const detail = inScene(view, scenes)
      const now = marks.frame({ ...view, hud: { ...hud, detail } }, frameSeconds, woke)
      // The stranger's F18: the headline's tell is red at the edge of the frame on its side (ahead at the top, behind at the bottom).
      const px = root.clientHeight / NIGHT_PRINT.rows
      const [fw, fh] = [root.clientWidth, root.clientHeight]
      seconds += frameSeconds
      const strikes = strikeMarks(view, fw / Math.max(1, fh), seconds)
      // Look round twenty: while a strike is marked at an edge, the haze of an animal that has seen you gives way to it, so one red says one thing.
      // Look round twenty-seven (stranger W, sprawling n164 to n168: "the red edge wash jumped sides when I turned toward it"):
      // each animal out of the frame that is coming has its own red on its side, so turning to one never moves another's.
      const bearings = strikes.length > 0 ? [] : tellBearings(view, fw / Math.max(1, fh))
      show(el.near, bearings.length > 0)
      if (bearings.length > 0) {
        const glow = bearings.map((b) => `linear-gradient(${Math.round(b)}deg, transparent ${BREACH_HUD.tellClear}%, rgba(255,21,6,${BREACH_HUD.tellRed}))`).join(', ')
        if (el.near.style.background !== glow) el.near.style.background = glow
      }
      // Round nineteen (05 rule 3): hurt, the frame rimmed in blood until the rules mend you; still once dry (hurt.ts).
      // Look round twenty-three (createRim): heard hurt is seen hurt, kept through a man's scene and leaving as you mend.
      const kept = view.intercept === undefined ? undefined : scenes.get(view.intercept.member)
      const rim = hurtRim(view, frameSeconds, kept !== undefined && view.intercept !== undefined && view.intercept.seconds < guardDown(kept))
      show(el.hurt, rim !== null)
      // Look round twenty-nine (R181 (1)): the artist's blood (art/blood createBlood), rebuilt only when the print's size changes.
      if (rim) {
        const columns = Math.max(1, Math.round((NIGHT_PRINT.rows * fw) / Math.max(1, fh)))
        const blood = bloodOf(columns, NIGHT_PRINT.rows)
        if (blood.drawing.step({ seconds: rim.seconds, reducedMotion: reducedMotion(), ...(rim.mend === undefined ? {} : { mend: rim.mend }) })) blood.ctx.putImageData(blood.pixels, 0, 0)
        if (el.hurt.style.opacity !== rim.opacity.toFixed(2)) el.hurt.style.opacity = rim.opacity.toFixed(2)
      }
      // R139 (round eighteen): each hit on its way from out of the frame, marked at its edge (strikeMarks).
      set(el.strikes, strikes.filter((m) => m.lit).map((m) => {
        const pic = strikeSvg(m.slashes)
        const inset = (STRIKE_MARK.inset * px) / Math.max(1, fh)
        const r = (m.turn * Math.PI) / 180
        const [x, y] = [m.x * fw - Math.sin(r) * inset * fh, m.y * fh + Math.cos(r) * inset * fh]
        return pic.svg.replace('<svg ', `<svg width="${Math.round(pic.width * px)}" height="${Math.round(pic.height * px)}" style="left:${Math.round(x)}px;top:${Math.round(y)}px;transform:translate(-50%,-50%) rotate(${Math.round(m.turn)}deg)" `)
      }).join(''))
      show(el.cross, hud.crosshair)
      // Round sixteen (SIGHT): four ticks round an open middle, paper in a dark rim, in print pixels.
      // Look round twenty-six: parted round an animal under it (sightOpening).
      const open = hud.crosshair ? sightOpening(view.entities, view.camera, fw / Math.max(1, fh)) : null
      const sight = open ? sightSvg(open.x, open.y) : null
      const sightPx = sight ? Math.round(sight.size * px) : 0
      set(el.cross, sight ? sight.svg.replace('<svg ', `<svg width="${sightPx}" height="${sightPx}" `) : '')

      // Round fifteen (05 section 2): the shelter's door, a socket filled for each job pulled.
      // Look round twenty: as the night begins again the door shows large with the sockets it keeps (sockets.ts `kept`).
      const door = sockets.frame(hud.jobs, frameSeconds, line === WAKE_LINES.again && lastLine !== line, pulse, hud.hold)
      lastLine = line
      show(el.door, door !== null)
      // Round seventeen (stranger K's first change): large for a while after a socket fills, so the pull is seen to fill it.
      const doorPx = door ? doorPixels(door, px, root.clientHeight, root.clientWidth) : px
      set(el.door, door ? door.svg.replace('<svg ', `<svg width="${Math.round(door.width * doorPx)}" height="${Math.round(door.height * doorPx)}" `) : '')
      // Look round twenty-two (R152): the job's shape flies from where you stand at it to its socket, and fills it there.
      show(el.fly, door?.flying !== undefined)
      set(el.fly, door?.flying ? flySvg(door.flying, door.width, doorPx, px, fw, fh) : '')
      // Look round twenty-nine (08 section 2.1): the map's night's one prompt, while an objective is new and the map not raised since.
      // Look round thirty: on both nights (FirstPersonView.foldedMap): today's from the opening's end until the map is first raised.
      show(el.fold, view.foldedMap === true)
      const [foldW, foldH] = FOLDED_MAP.size
      // On today's night the shelter's door holds the corner: the fold stands under it, its right edge with the door's.
      const foldTop = door ? DOOR_INSET + Math.round(door.height * doorPx + FOLDED_MAP.inset * px) : Math.round(FOLDED_MAP.inset * px)
      const foldAt = [`${foldTop}px`, `${door ? DOOR_INSET : Math.round(FOLDED_MAP.inset * px)}px`, `${Math.round(foldW * px)}px`, `${Math.round(foldH * px)}px`]
      if (el.fold.style.top !== foldAt[0] || el.fold.style.right !== foldAt[1] || el.fold.style.width !== foldAt[2]) Object.assign(el.fold.style, { top: foldAt[0], right: foldAt[1], width: foldAt[2], height: foldAt[3] })
      // Look round twenty-nine (R182 (3)): with the setting on, each animal's sound a pale mark at the edge on its side.
      const heard = heardMarks(view, frameSeconds, fw / Math.max(1, fh))
      set(el.heard, soundMarksOn() ? heard.map((m) => {
        const size = Math.round(m.size * px)
        const inset = SOUND_MARKS.inset * px
        const r = (m.turn * Math.PI) / 180
        const [x, y] = [m.x * fw - Math.sin(r) * inset, m.y * fh + Math.cos(r) * inset]
        return soundMarkSvg(m.size).replace('<svg ', `<svg width="${size}" height="${size}" style="left:${Math.round(x - size / 2)}px;top:${Math.round(y - size / 2)}px;transform:rotate(${Math.round(m.turn)}deg)" `)
      }).join('') : '')
      // Look round twenty-nine (08 section 2.5): the lesson, on the raise the rules name (MapNightView.lesson).
      const lesson = hud.map?.way?.lesson === true
      show(el.lesson, lesson)
      set(el.lesson, lesson ? lessonHtml(px) : '')
      // R181 (3): the first hurt of the save, told once for BREACH_HUD.hurtToldSeconds (the rules' hurtTold).
      const told = hurtToldOf(view)
      show(el.told, told !== null)
      set(el.told, told ?? '')
      // Round fifteen (05): the faces row, the count of men, up all night: a face a man, dark when he is spent, no word.
      const face = `${Math.round(BREACH_HUD.facePrint * px)}px`
      if (root.style.getPropertyValue('--face') !== face) root.style.setProperty('--face', face)
      show(el.faces, hud.detail.length > 0)
      // R160: a man already lost on the screen's first frame was never seen to fall: he is not in the row.
      const seen = detail.filter((d) => !now.unseen.has(d.member as number))
      set(el.faces, facesRow(now.held.size > 0 ? seen.map((d) => (now.held.has(d.member as number) ? ({ ...d, state: now.held.get(d.member as number) } as typeof d) : d)) : seen, now.calling.size > 0 ? new Set([...now.changed, ...now.calling]) : now.changed))

      // Round fifteen (05 section 6): each key prompt a keycap where its thing stands in the frame.
      set(el.keys, (view.keycaps ?? []).flatMap((cap) => {
        // Look round twenty-two: a held key shows its hold on its face, the door's shutting or the job's pull.
        const pic = keycapSvg(cap, cap.hold ? (view.opening?.doorShut ?? hud.hold ?? 0) : null)
        const w = root.clientWidth
        const h = root.clientHeight
        const edge = KEYCAP.edge * px
        const [halfW, halfH] = [(pic.width * px) / 2 + edge, (pic.height * px) / 2 + edge]
        const stands = keycapAt(cap, view.camera, w, h, halfW, halfH, KEYCAP.above * px)
        if (stands === null) return []
        const [x, y] = stands
        return pic.svg.replace('<svg ', `<svg width="${Math.round(pic.width * px)}" height="${Math.round(pic.height * px)}" style="left:${Math.round(x)}px;top:${Math.round(y)}px" `)
      }).join(''))
      // Look round twenty-three: a rack's rounds come into the row one by one (BRASS.fillSeconds).
      const { brass } = ammoOf({ ...hud, rounds: brassFill(hud.rounds, frameSeconds) }, now.dry, view.way?.gun)
      show(el.ammo, brass !== null)
      // Look round twenty-two (R151): it rises into its corner with the rifle (held.ts armRise), from below the frame.
      brassAgo = brassWas === false && brass !== null ? 0 : brassAgo + frameSeconds
      brassWas = brass !== null
      const sunk = (1 - armRise(brassAgo)) * (BRASS.bottom + (brass?.height ?? 0))
      // Round eighteen: in the bottom left corner, off the rifle (BRASS.left).
      const [left, bottom] = [`${Math.round(BRASS.left * px)}px`, `${Math.round((BRASS.bottom - sunk) * px)}px`]
      if (el.ammo.style.bottom !== bottom) el.ammo.style.bottom = bottom
      if (el.ammo.style.left !== left) el.ammo.style.left = left
      set(el.rounds, brass ? brass.svg.replace('<svg ', `<svg width="${Math.round(brass.width * px)}" height="${Math.round(brass.height * px)}" `) : '')

      // Look round thirty: while a held key is drawn, its HOLD plate fills as the hold goes; the bar under the sight is for a
      // hold whose key has been taught (keycaps.ts taught).
      show(el.hold, hud.hold !== null && !(view.keycaps ?? []).some((cap) => cap.hold))
      const width = `${Math.round((hud.hold ?? 0) * 100)}%`
      if (el.holdBar.style.width !== width) el.holdBar.style.width = width

      drawChoose(hud)
    },
    dispose() {
      root.remove()
    },
  }

  function drawChoose(hud: HudView) {
    const p = hud.prompt?.key === 'choose' ? hud.prompt : null
    show(el.choose, p !== null)
    const key = p ? p.options.join() : ''
    if (key === chooseKey) return
    chooseKey = key
    if (!p) return set(el.choose, '')
    set(el.choose, p.options.map((o) => `<button data-choose="${o}"><kbd>${o === 'contain' ? 1 : 2}</kbd>${o === 'contain' ? 'Contain' : 'Escape'}</button>`).join(''))
    for (const button of el.choose.querySelectorAll<HTMLButtonElement>('button[data-choose]')) {
      const choose = button.dataset.choose === 'contain' ? 'contain' : 'escape'
      button.onclick = () => host.hold({ choose })
    }
  }
}

/**
 * Round fifteen (05): the faces row, a face a man, dark when he is spent. Round seventeen (05 rule 3): a man who waits
 * at a station is the kit's face by a station's light, grey and whole, until he joins; the row ends in your own face
 * (you.ts), ringed red when no man is left to step in, so the last life reads as one.
 */
/**
 * Look round twenty-two (SOCKET_FLY): the flying lamp as an svg placed in the frame (`fw` by `fh` page pixels, `px` a
 * print pixel): from the frame's middle, SOCKET_FLY.print print pixels a side, to its lamp on the sign (top right,
 * DOOR_INSET page pixels in, `doorWidth` sign pixels wide at `doorPx` page pixels each), a lamp's size there.
 */
export function flySvg(flying: NonNullable<DoorPicture['flying']>, doorWidth: number, doorPx: number, px: number, fw: number, fh: number): string {
  const lamp = lampSvg(true)
  const { k } = flying
  const [toX, toY] = [fw - DOOR_INSET - doorWidth * doorPx + flying.x * doorPx, DOOR_INSET + flying.y * doorPx]
  const [x, y] = [fw / 2 + (toX - fw / 2) * k, fh / 2 + (toY - fh / 2) * k]
  const size = SOCKET_FLY.print * px + (lamp.width * doorPx - SOCKET_FLY.print * px) * k
  return lamp.svg.replace('<svg ', `<svg width="${Math.round(size)}" height="${Math.round(size)}" style="left:${Math.round(x)}px;top:${Math.round(y)}px" `)
}

/** The door's inset from the frame's top right corner in page pixels (the .door rule). */
const DOOR_INSET = 16

/**
 * Screen pixels to a print pixel of the shelter's door: SOCKETS.corner of the print's own (`px`), or while a socket has just filled
 * (`big`) SOCKETS.bigScale times that, but never taller than SOCKETS.bigHeight of the frame (`frameHeight`) nor wider
 * than SOCKETS.bigWidth of it (`frameWidth`), and never smaller than the print's own.
 */
export function doorPixels(door: { readonly width: number; readonly height: number; readonly big?: boolean }, px: number, frameHeight: number, frameWidth: number): number {
  return door.big ? Math.max(px, Math.min(px * SOCKETS.bigScale, (frameHeight * SOCKETS.bigHeight) / door.height, (frameWidth * SOCKETS.bigWidth) / door.width)) : px * SOCKETS.corner
}

/**
 * Round nineteen (05 rule 3: "the guard runs in. The dinosaur turns and jumps on him instead. Both die", the owner,
 * 2026-12-19): the man of the scene playing in front of you (`intercept`) keeps his face lit in the row until he is down
 * in the scene the rules began (`scenes`, kept from the view's `guardSave`; guardDown), so his face goes out as he falls,
 * not at the shot that begins it. A man with no scene drawn goes dark as the rules spend him.
 */
export function inScene(view: FirstPersonView, scenes: ReadonlyMap<string, GuardScene>): HudView['detail'] {
  const scene = view.intercept
  const kept = scene === undefined ? undefined : scenes.get(scene.member)
  if (!scene || kept === undefined || scene.seconds >= guardDown(kept)) return view.hud.detail
  const id = Number(scene.member.slice(scene.member.lastIndexOf(':') + 1))
  return view.hud.detail.map((d) => (d.member === id && d.state === 'dead' ? { ...d, state: 'withYou' } : d))
}

export function facesRow(rows: HudView['detail'], changed: ReadonlySet<number>): string {
  const { faces } = detailStatus(rows)
  const men = rows.map((d, i) => `<i class="${d.state}${changed.has(d.member) ? ' changed' : ''}">${d.state === 'waiting' ? (detail[d.member]?.station ?? '') : (faces[i] ?? '')}</i>`)
  const last = !rows.some((d) => d.state === 'withYou' || d.state === 'injured')
  return [...men, `<i class="you${last ? ' last' : ''}">${youFace(last)}</i>`].join('')
}

/** What the marks show this frame. */
export interface MarksNow {
  /** A dry trigger was pulled within BREACH_HUD.ammoSeconds: the brass row's empty places ring red. */
  readonly dry: boolean
  /** The members whose face just went dark, outlined for BREACH_HUD.detailSeconds. */
  readonly changed: ReadonlySet<number>
  /**
   * Faces came back and none was lost: a reload brought back the men who fell since the save, or (R129 (2)) the night
   * was lost and begins again at the door, whole. Nobody outlined.
   */
  readonly again: boolean
  /**
   * Look round twenty-two (local-5: "NOBODY LEFT", then "three people I had watched die were alive again."): the night begun
   * again fills the row again in front of you, one face at a time (AGAIN_FILL): the faces not yet back, with the state they
   * had before, to draw instead.
   */
  readonly held: ReadonlyMap<number, string>
  /**
   * Look round twenty-five (R160: "a face crosses only for a man who died in the frame"): the men already dead on the
   * first frame this screen drew (a page opened on a save, the test door's night at the door), whose fall nobody saw
   * here. The row leaves them out.
   */
  readonly unseen: ReadonlySet<number>
  /**
   * Look round twenty-eight (sound's 17:12Z: stranger W heard the roll call "and never learned what they were"): the faces
   * lit by the roll call now. Each man with you, in the row's order, while his radio keys his answer (VOICES.rollCall:
   * from `firstAnswer` + his place * `answerGap` after the call, for `key.gap`); where some do not answer, the faces that
   * stay dark while the channel is left open after them (`open`, from the second call's `after`).
   */
  readonly calling: ReadonlySet<number>
}

/**
 * Round fifteen (05, "the faces row as the count of men"): the row is up all night, one face a man, and a face goes
 * dark the frame its man is spent (05 rule 3: he steps in, in view), outlined for BREACH_HUD.detailSeconds so the
 * change is seen. R129 (6): the opening takes the cut's cull one at a time (src/core/view/cuts.ts), the claw's man
 * first, so the cull is dark from the night's first step. R129 (1): one lost for good when you go down goes dark as the
 * view comes back and stays outlined while the waking's line stands (`woke`, WAKE_READ). Faces that come back (R129
 * (2)'s night begun again at the door, whole) are `again`. The brass row's dry ring for BREACH_HUD.ammoSeconds after a
 * dry trigger. Presentation state only, kept from the frames; the first frame raises nothing.
 */
export function createMarks(): { frame(view: FirstPersonView, frameSeconds: number, woke?: boolean): MarksNow } {
  let dryLeft = 0
  let outlineLeft = 0
  let lastStates: Map<number, string> | null = null
  let changed = new Set<number>()
  let again = false
  // The faces coming back, in the row's order, with the state each had, and the seconds since the night began again.
  let back: [number, string][] = []
  let backAgo = Infinity
  let unseen: ReadonlySet<number> = new Set()
  // Look round twenty-eight: seconds since the roll call was heard, and when its silence's call came after it (null: all answered).
  let rollAgo = Infinity
  let silenceAt: number | null = null
  return {
    frame(view, frameSeconds, woke = false) {
      backAgo += frameSeconds
      rollAgo += frameSeconds
      const calls = view.sounds.filter((s) => s.sound === 'radio.rollCall')
      if (calls.length > 0) {
        rollAgo = 0
        silenceAt = calls.find((s) => s.count === 0)?.after ?? null
      }
      const hud = view.hud
      dryLeft -= frameSeconds
      outlineLeft -= frameSeconds
      if (view.sounds.some((s) => s.sound === 'rifle.dry')) dryLeft = BREACH_HUD.ammoSeconds
      const states = new Map(hud.detail.map((d) => [d.member as number, d.state]))
      const lost = (s: string | undefined) => s === 'dead' || s === 'culled'
      if (lastStates === null) unseen = new Set([...states].filter(([, s]) => lost(s)).map(([m]) => m))
      else {
        const before = lastStates
        // Round seventeen (05 rule 3): a face that lights as its man joins you from a station is outlined as one spent is.
        const joined = (m: number, s: string) => s !== 'waiting' && !lost(s) && before.get(m) === 'waiting'
        const now = new Set([...states].filter(([m, s]) => (lost(s) && before.has(m) && !lost(before.get(m))) || joined(m, s)).map(([m]) => m))
        const returned = [...states].filter(([m, s]) => !lost(s) && lost(before.get(m))).map(([m]) => [m, before.get(m)!] as [number, string])
        if (returned.length > 0) {
          back = returned
          backAgo = 0
        }
        if (now.size > 0) {
          changed = now
          again = false
          outlineLeft = BREACH_HUD.detailSeconds
        } else if (returned.length > 0) {
          changed = new Set()
          again = true
          outlineLeft = BREACH_HUD.detailSeconds
        }
      }
      lastStates = states
      // Round fourteen (WAKE_READ): while a plain waking's line stands, the man it cost stays outlined.
      if (woke && changed.size > 0) outlineLeft = Math.max(outlineLeft, frameSeconds)
      if (outlineLeft <= 0) {
        changed = new Set()
        again = false
      }
      const held = new Map(back.filter((_, i) => backAgo < AGAIN_FILL.from + i * AGAIN_FILL.step))
      const R = VOICES.rollCall
      const row = hud.detail.filter((d) => !unseen.has(d.member as number))
      const answering = row.filter((d) => d.state === 'withYou').filter((_, i) => rollAgo >= R.firstAnswer + i * R.answerGap && rollAgo < R.firstAnswer + i * R.answerGap + R.key.gap)
      const open = silenceAt !== null && rollAgo >= silenceAt + R.open.at && rollAgo < silenceAt + R.open.at + R.open.seconds
      const silent = open ? row.filter((d) => lost(d.state)) : []
      const calling = new Set([...answering, ...silent].map((d) => d.member as number))
      return { dry: dryLeft > 0, changed, again, held, unseen, calling }
    },
  }
}

/** Degrees clockwise from straight ahead to the entity keyed `key` (0 ahead, 90 to the right), or null when it is not in the view. */
/**
 * The ammunition under the sight: round fifteen (05), the brass row in print pixels while armed (a dry trigger rings its
 * empty places red). Edited by gameplay, R153 (2026-12-19): the flares beside it went with the flares. Round sixteen (the four strangers at a real frame rate: "the 24-round
 * brass plate covering the bottom of the held map"): both are down while the map is up, as the rifle is.
 */
export function ammoOf(hud: HudView, dry: boolean, gun: 'rifle' | 'pistol' = 'rifle'): { brass: ReturnType<typeof brassRow> } {
  if ((hud.map?.raisedSeconds ?? 0) > 0) return { brass: null }
  return { brass: brassRow(hud.rounds, hud.roundsMax, dry, gun) }
}

/**
 * The red edges: the bearings of the headline's tell and of each animal coming for you out of the frame, nearest first.
 * The second stranger's night: two minutes of red with nothing in a full turn taught nothing; the headline's shows only
 * while the hunting headline is near enough to turn and find (BREACH_HUD.tellMetres).
 * Look round twenty-seven (stranger W, sprawling n164 to n168: "the red edge wash jumped sides when I turned toward it ...
 * nothing was ever there"; two raptors, one each side, and the edge showed the nearer one outside 30 degrees only): every
 * animal coming for you that stands out of the frame (wider than the frame's half width at `aspect`, NIGHT_PRINT's
 * field) shows on its side, at most BREACH_HUD.tellMost; one in the frame shows none, as its eyes are there.
 */
export function tellBearings(view: FirstPersonView, aspect: number): number[] {
  // Look round twenty-nine (R177 (3), 08 section 10: "Red means blood"): no wash under the map's night; on today's night
  // while RED_WASH.today holds.
  if (view.way !== undefined || !RED_WASH.today) return []
  const within = (key: string, metres: number): boolean => {
    const e = view.entities.find((x) => x.key === key)
    return e !== undefined && Math.hypot(e.at.x - view.camera.at.x, e.at.z - view.camera.at.z) <= metres
  }
  const out: number[] = []
  if (view.hud.headlineNear && within('headline', BREACH_HUD.tellMetres)) out.push(bearingOf(view, 'headline')!)
  // Lane/actors round two (both strangers: the raptor pack "was never on screen until one was already in the air at my
  // face"): an animal warning you or coming for you (its eyes marked) out of the frame shows on its side too.
  const half = (Math.atan(Math.tan(((NIGHT_PRINT.fovDegrees / 2) * Math.PI) / 180) * aspect) * 180) / Math.PI
  const coming = view.glints
    .filter((g) => g.kind === 'marked' && within(g.key, EYES.showMetres))
    .map((g) => ({ bearing: bearingOf(view, g.key)!, metres: distanceTo(view, g.key) }))
    .filter((c) => Math.abs(((c.bearing + 180) % 360) - 180) > half)
    .sort((a, b) => a.metres - b.metres)
  return [...out, ...coming.map((c) => c.bearing)].slice(0, BREACH_HUD.tellMost)
}

const distanceTo = (view: FirstPersonView, key: string): number => {
  const e = view.entities.find((x) => x.key === key)!
  return Math.hypot(e.at.x - view.camera.at.x, e.at.z - view.camera.at.z)
}

export function bearingOf(view: FirstPersonView, key: string): number | null {
  const e = view.entities.find((x) => x.key === key)
  if (!e) return null
  const { at, yaw } = view.camera
  const dx = e.at.x - at.x
  const dz = e.at.z - at.z
  const ahead = -dx * Math.sin(yaw) - dz * Math.cos(yaw)
  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw)
  return ((Math.atan2(side, ahead) * 180) / Math.PI + 360) % 360
}

/**
 * R139 (look round eighteen): the mark of a hit on its way whose striker told out of the frame (STRIKE_MARK), one for
 * each tell: where on the frame's border it stands (`x`, `y`, 0 to 1 from the top left of a frame `aspect` wide to 1
 * tall), `turn` degrees clockwise from pointing up (out to the striker), how many slashes show, and whether it is lit
 * this instant, `seconds` on the screen's clock.
 */
export function strikeMarks(view: FirstPersonView, aspect: number, seconds: number): { x: number; y: number; turn: number; slashes: number; lit: boolean }[] {
  // Look round twenty-nine (R177 (3)): the claw at the edge is red for an unseen animal too; it leaves with the wash.
  if (view.way !== undefined || !RED_WASH.today) return []
  const M = STRIKE_MARK
  const { at, yaw, fovDegrees } = view.camera
  // Look round twenty: a striker standing inside the frame is its own warning (R139: "in the frame for a second").
  const halfWide = Math.atan(Math.tan((fovDegrees * Math.PI) / 360) * aspect)
  const bearingOf = (tell: { readonly at: { readonly x: number; readonly z: number } }): number => {
    const [dx, dz] = [tell.at.x - at.x, tell.at.z - at.z]
    return Math.atan2(dx * Math.cos(yaw) - dz * Math.sin(yaw), -dx * Math.sin(yaw) - dz * Math.cos(yaw))
  }
  return (view.hud.strikeTells ?? []).filter((tell) => Math.abs(bearingOf(tell)) > halfWide).map((tell) => {
    const bearing = bearingOf(tell)
    // The border's point on the bearing, as the haze's: ahead up, to the right right, behind down.
    const [ux, uy] = [Math.sin(bearing), -Math.cos(bearing)]
    const t = Math.min(aspect / 2 / Math.max(1e-9, Math.abs(ux)), 0.5 / Math.max(1e-9, Math.abs(uy)))
    const toGo = Math.min(1, Math.max(0, tell.inSeconds / M.leadSeconds))
    const hz = M.hzTo + (M.hzFrom - M.hzTo) * toGo
    return {
      x: (aspect / 2 + ux * t) / aspect,
      y: 0.5 + uy * t,
      turn: (bearing * 180) / Math.PI,
      slashes: Math.min(M.slashes, 1 + Math.floor((1 - toGo) * M.slashes)),
      lit: (seconds * hz) % 1 < 0.6,
    }
  })
}

/** R139: the claw of `slashes` (STRIKE_MARK) in print pixels, pointing up, centred on its middle. */
export function strikeSvg(slashes: number): { svg: string; width: number; height: number } {
  const M = STRIKE_MARK
  const width = (M.slashes - 1) * M.apart + M.lean + M.bow + M.width + 2 * M.rim + 4
  const height = M.length + 2 * M.rim + 2
  const parts: string[] = []
  for (let i = 0; i < slashes; i++) {
    // A claw's scratch: a lens from its top, `lean` right of its foot, bowed to the lower right, the middle one longest.
    const short = i === (M.slashes - 1) / 2 ? 0 : M.stagger
    const x = M.rim + 2 + i * M.apart
    const [tx, ty, bx, by] = [x + M.lean, M.rim + short, x, M.rim + M.length - short]
    const n = Math.hypot(bx - tx, by - ty)
    const out = (k: number) => `${((tx + bx) / 2 + ((by - ty) / n) * k).toFixed(1)},${((ty + by) / 2 - ((bx - tx) / n) * k).toFixed(1)}`
    const d = `M${tx},${ty} Q${out(2 * M.bow + M.width)} ${bx},${by} Q${out(2 * M.bow - M.width)} ${tx},${ty} Z`
    parts.push(`<path d="${d}" fill="${M.red}" stroke="#000" stroke-width="${M.rim}" paint-order="stroke"/>`)
  }
  return { svg: `<svg viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges">${parts.join('')}</svg>`, width, height }
}

/** Whether the player asked for reduced motion (art/blood: the blood then holds still, and its mend fades in place). */
function reducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Look round twenty-nine, R181 (3): the first-hurt line while the save's first hurt is under BREACH_HUD.hurtToldSeconds old, else null. */
export function hurtToldOf(view: FirstPersonView): string | null {
  const t = view.hurt?.toldSeconds
  return t !== undefined && t < BREACH_HUD.hurtToldSeconds ? HURT_TOLD : null
}
