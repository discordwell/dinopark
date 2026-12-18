/**
 * Unit `fp-view`. The first-person HUD as plain DOM in the overlay, drawn at the window's resolution
 * over the low-resolution night in the look's night palette (the copier's grey and signal red) and
 * its type. Almost no words (R35; the owner: "There's way too much text."): what the world can say,
 * the world says. Each element is small and separate, built from the view model's facts:
 *
 * - the brass row (round fifteen, 05): a cartridge a round under the sight, a spent one an empty place, up while armed (brass.ts);
 * - the detail, YOUR DETAIL n/6 ALIVE over each face as the night prints it (art/night-life: plain, patched, crossed): your lives (R116).
 *   It shows while the map is up in your hands, where you take stock, and when one of them is spent (R80), that one
 *   outlined and named, drawn living while the eye is turned to him and crossed as it turns back; the claw's man is the first, at the grab;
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
import type { FirstPersonView, HudView } from '../../contract/view.ts'
import { BRASS, BREACH_HUD, NIGHT_PRINT, RELAY_LOOK, WITNESS } from '../../core/data/look.ts'
import { brassRow } from './brass.ts'
import { detailStatus } from '../../assets/looks/brochure/ui/detail.ts'
import { createOpeningHud } from './opening/hud.ts'
import type { ScreenHost } from '../screens.ts'


/** Round fifteen: the help line stands clear above two rows of brass, in print rows from the frame's bottom. */
const HELP_ABOVE = BRASS.bottom + 2 * (BRASS.pad + BRASS.height) + BRASS.rowGap + BRASS.pad

/** The look's night palette (NIGHT_PRINT.paper at full and dim value, and signal red) and its type. */
const CSS = `
.fp-hud{--copy:#dce4e2;--dim:rgba(220,228,226,.28);--red:#ff1506;position:absolute;inset:0;pointer-events:none;font:700 13px/1.3 "DejaVu Sans",Verdana,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--copy);text-shadow:0 0 2px #000,0 1px 0 #000}
body:has(.fp-hud) .help{background:rgba(3,7,7,${BREACH_HUD.promptPlate});padding:5px 12px;border-radius:2px;color:var(--copy,#dce4e2);font:700 13px/1.3 "DejaVu Sans",Verdana,sans-serif;letter-spacing:.12em;text-transform:uppercase;text-shadow:0 0 2px #000,0 1px 0 #000;bottom:${(100 * HELP_ABOVE) / NIGHT_PRINT.rows}vh}
.fp-hud .fade{transition:opacity ${BREACH_HUD.fadeSeconds}s linear;opacity:0}
.fp-hud .fade.shown{transition:none;opacity:1}
.fp-hud .corner{position:absolute;top:16px;left:16px;display:flex;flex-direction:column;align-items:flex-start;gap:10px}
.fp-hud .members b{display:block;margin-bottom:6px;white-space:pre}
.fp-hud .faces{display:flex;gap:6px}
.fp-hud .members i{display:block;width:${BREACH_HUD.facePixels}px;height:${BREACH_HUD.facePixels}px;border-radius:50%}
.fp-hud .members i svg{display:block;width:100%;height:100%}
.fp-hud .members .changed{outline:2px solid var(--red);outline-offset:2px;opacity:1}
.fp-hud .members u{display:block;margin-top:6px;text-decoration:none;color:var(--red);min-height:1.3em}
.fp-hud .board{display:flex;gap:7px;font-size:10px}
.fp-hud .board span{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px}
.fp-hud .board i{display:block;width:${BREACH_HUD.boardLampPixels}px;height:${BREACH_HUD.boardLampPixels}px;border-radius:50%;background:var(--red);box-shadow:0 0 0 2px #000}
.fp-hud .board.big{gap:12px;font-size:13px}
.fp-hud .board.big i{width:${BREACH_HUD.boardBigPixels}px;height:${BREACH_HUD.boardBigPixels}px}
.fp-hud .board .done i{background:var(--dim)}
.fp-hud .board .done::before,.fp-hud .board .done::after{content:"";position:absolute;left:50%;top:50%;width:2px;height:125%;background:var(--copy);box-shadow:0 0 0 1px #000;transform-origin:50% 50%}
.fp-hud .board .done::before{transform:translate(-50%,-50%) rotate(35deg)}
.fp-hud .board .done::after{transform:translate(-50%,-50%) rotate(-35deg)}
.fp-hud .ammo{position:absolute;left:50%;transform:translateX(-50%);display:flex;align-items:flex-end;gap:10px}
/* Round fifteen (05): the brass row, in the print's pixels (brass.ts), up in full while armed. */
.fp-hud .rounds svg{display:block;image-rendering:pixelated}
.fp-hud .flares{display:flex;gap:4px}
.fp-hud .flares i{display:block;width:6px;height:6px;background:var(--red);transform:rotate(45deg);box-shadow:0 0 0 1px #000}
.fp-hud .cross{position:absolute;left:50%;top:50%;width:3px;height:3px;margin:-1px 0 0 -1px;background:var(--copy);opacity:.55;box-shadow:0 0 0 1px #000}
/* Round nine: 96 x 3 px went unseen by both strangers through the test door, who let go of E thinking the hold broken. */
.fp-hud .hold{position:absolute;left:50%;top:calc(50% + 30px);width:240px;height:10px;margin-left:-122px;background:rgba(0,0,0,.6);border:2px solid var(--copy);box-shadow:0 0 0 1px #000}
.fp-hud .hold i{display:block;height:100%;background:var(--copy)}
.fp-hud .hold.waits{opacity:${BREACH_HUD.holdWaits}}
/* Round eleven (R126 (d), stranger F's 165.jpg): the bar in the parts the relay box's windows light in, so the two agree. */
.fp-hud .hold::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(to right,transparent 0 calc(${100 / RELAY_LOOK.windows}% - 2px),#000 calc(${100 / RELAY_LOOK.windows}% - 2px) ${100 / RELAY_LOOK.windows}%)}
.fp-hud .choose{position:absolute;left:50%;bottom:64px;transform:translateX(-50%);display:flex;gap:14px;pointer-events:auto}
.fp-hud .choose button{font:inherit;letter-spacing:inherit;text-transform:inherit;color:var(--copy);background:rgba(0,0,0,.55);border:2px solid var(--copy);padding:8px 14px;cursor:pointer}
.fp-hud .choose button:focus-visible,.fp-hud .choose button:hover{border-color:var(--red)}
.fp-hud .choose kbd{font:inherit;margin-right:8px;opacity:.6}
.fp-hud .near{position:absolute;inset:0;animation:fp-pulse 1.1s ease-in-out infinite}
@keyframes fp-pulse{50%{opacity:.5}}
.fp-hud .dying{position:absolute;inset:0;background:#8a0a04}
/* R119: where you wake, one line from the red beat until read (WAKE_READ; the tunnel's catch through the red alone). */
.fp-hud .wake{position:absolute;left:50%;transform:translateX(-50%);top:calc(50% - 64px);width:max-content;max-width:calc(100% - 32px);text-align:center;font-size:20px;background:rgba(3,7,7,${BREACH_HUD.promptPlate});padding:4px 12px;border-radius:2px}
.fp-hud.opening>.ammo,.fp-hud.opening>.hold{display:none!important}
.fp-hud [hidden]{display:none!important}
`

export interface Hud {
  /**
   * `red`: R80's red beat after a death, 0 to 1 (death.ts); `line`: R119's where you wake, from the red beat until it
   * is read (WAKE_READ); `woke`: a plain waking's line stands, so the row of faces stays up with the man just lost.
   */
  draw(view: FirstPersonView, frameSeconds: number, red?: number, line?: string | null, woke?: boolean): void
  /** Round twelve: the bottom right of the top-left corner's faces and job dots in the frame's device coordinates, which the lead's arrow keeps clear of. */
  corner(): { x: number; y: number } | null
  dispose(): void
}

export function createHud(overlay: HTMLElement, host: Pick<ScreenHost, 'hold'>): Hud {
  const root = document.createElement('div')
  root.className = 'fp-hud'
  root.innerHTML = `<style>${CSS}</style>
    <div class="dying" hidden></div>
    <div class="wake" hidden></div>
    <div class="near" hidden></div>
    <div class="corner"><div class="members fade"><b></b><div class="faces"></div><u></u></div><div class="board" hidden></div></div>
    <div class="ammo"><div class="rounds"></div><div class="flares"></div></div>
    <div class="cross"></div>
    <div class="hold" hidden><i></i></div>
    <div class="choose" hidden></div>`
  overlay.append(root)
  const q = <E extends HTMLElement>(sel: string) => root.querySelector(sel) as E
  const el = {
    dying: q('.dying'), wake: q('.wake'), near: q('.near'), members: q('.members'), label: q('.members b'), faces: q('.faces'), who: q('.members u'), ammo: q('.ammo'), rounds: q('.rounds'), flares: q('.flares'),
    corner: q('.corner'), board: q('.board'), cross: q('.cross'), hold: q('.hold'), holdBar: q('.hold i'), choose: q('.choose'),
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
  const shown = (node: HTMLElement, on: boolean) => {
    if (node.classList.contains('shown') !== on) node.classList.toggle('shown', on)
  }

  const opening = createOpeningHud(root)
  const marks = createMarks()
  const board = createBoard()
  let chooseKey = ''

  return {
    draw(view, frameSeconds, red = 0, line = null, woke = false) {
      const hud = view.hud
      show(el.dying, red > 0)
      if (red > 0) el.dying.style.opacity = (BREACH_HUD.deathRed * red).toFixed(2)
      show(el.wake, line !== null)
      if (line !== null && el.wake.textContent !== line) el.wake.textContent = line
      opening.draw(view)
      const now = marks.frame(view, frameSeconds, woke)
      // The stranger's F18: the headline's tell is red at the edge of the frame on its side (ahead at the top, behind at the bottom).
      const bearing = tellBearing(view)
      show(el.near, bearing !== null)
      if (bearing !== null) {
        const glow = `linear-gradient(${Math.round(bearing)}deg, transparent ${BREACH_HUD.tellClear}%, rgba(255,21,6,${BREACH_HUD.tellRed}))`
        if (el.near.style.background !== glow) el.near.style.background = glow
      }
      show(el.cross, hud.crosshair)

      // R114, round twelve: the board up all night under the faces row, a job done crossed out.
      const jobs = board.frame(view, frameSeconds)
      show(el.board, jobs !== null)
      if (jobs) {
        if (el.board.classList.contains('big') !== jobs.big) el.board.classList.toggle('big', jobs.big)
        set(el.board, jobs.lamps.map((l) => `<span${l.done ? ' class="done"' : ''}><i></i>${l.board}</span>`).join(''))
      }
      show(el.members, jobs === null || !jobs.big || now.members)
      shown(el.members, now.members)
      // art/night-life (the coordinator, 2026-12-18): the row's one label reads YOUR DETAIL 4/6 ALIVE, and nothing more
      // ("There's way too much text"). A cross on every one lost, culled or dead; a patch on the hurt.
      const rows = hud.detail.map((d) => (now.untold.has(d.member) ? { ...d, state: 'withYou' as const } : d))
      const { label, faces } = detailStatus(rows)
      set(el.label, label)
      set(el.faces, rows.map((d, i) => `<i class="${d.state}${now.changed.has(d.member) ? ' changed' : ''}">${faces[i] ?? ''}</i>`).join(''))
      // R116: the one spent, by the name the row has; no other word.
      set(el.who, hud.detail.filter((d) => now.changed.has(d.member)).map((d) => d.name).join(' '))

      // Round fifteen (05): the brass row, in print pixels, up while armed; a dry trigger rings its empty places red.
      const px = root.clientHeight / NIGHT_PRINT.rows
      const brass = brassRow(hud.rounds, hud.roundsMax, now.dry)
      show(el.ammo, brass !== null || hud.flares > 0)
      const bottom = `${Math.round(BRASS.bottom * px)}px`
      if (el.ammo.style.bottom !== bottom) el.ammo.style.bottom = bottom
      set(el.rounds, brass ? brass.svg.replace('<svg ', `<svg width="${Math.round(brass.width * px)}" height="${Math.round(brass.height * px)}" `) : '')
      set(el.flares, '<i></i>'.repeat(hud.flares))

      show(el.hold, hud.hold !== null)
      // R123: a hold a member's step in front of you stops waits with its progress, dimmed, and goes on when it can.
      if (el.hold.classList.contains('waits') !== (hud.holdWaits === true)) el.hold.classList.toggle('waits', hud.holdWaits === true)
      const width = `${Math.round((hud.hold ?? 0) * 100)}%`
      if (el.holdBar.style.width !== width) el.holdBar.style.width = width

      drawChoose(hud)
    },
    corner() {
      const frame = root.getBoundingClientRect()
      const box = el.corner.getBoundingClientRect()
      if (frame.width === 0 || frame.height === 0 || box.width === 0) return null
      return { x: (2 * (box.right - frame.left)) / frame.width - 1, y: 1 - (2 * (box.bottom - frame.top)) / frame.height }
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

/** What the fading marks show this frame. */
export interface MarksNow {
  /** A dry trigger was pulled within BREACH_HUD.ammoSeconds: the brass row's empty places ring red. */
  readonly dry: boolean
  readonly members: boolean
  /** The members whose state just changed, outlined while the marks show. */
  readonly changed: ReadonlySet<number>
  /** A member spent for you, drawn with his living face while the eye is still turned to him (WITNESS.holdUntilSeconds). */
  readonly untold: ReadonlySet<number>
  /**
   * Faces came back and none was lost: a reload brought back the men who fell since the save, or (R129 (2)) the night
   * was lost and begins again at the door, whole. The row shows so, nobody outlined.
   */
  readonly again: boolean
}

/**
 * When the marks show: the brass row's dry ring for BREACH_HUD.ammoSeconds after a dry trigger; the detail, your lives (R116), while the map is up in your hands, and for
 * BREACH_HUD.detailSeconds when a member is lost (R80: a stranger tied every face that showed
 * unasked to the death before it), that one outlined. A member spent for you keeps his living face
 * while the eye is turned to him (witness.ts) and is crossed as it turns back. R129 (6): the view's rows
 * cross out each one the opening takes as it takes him (src/core/view/cuts.ts), so the row starts whole and
 * shows at each, the claw's man first. R129 (1): one lost for good when you go down is crossed as the view
 * comes back (the kept last sight still holds the row as it was), and stays up, named, while the waking's line stands
 * (`woke`, WAKE_READ). Faces that come back (a reload's, or R129
 * (2)'s night begun again at the door, whole) show the row (`again`). A row that first appears is no loss.
 * Presentation state only, kept from the frames; the first frame raises nothing.
 */
export function createMarks(): { frame(view: FirstPersonView, frameSeconds: number, woke?: boolean): MarksNow } {
  let dryLeft = 0
  let membersLeft = 0
  let lastStates: Map<number, string> | null = null
  let lastReloads = 0
  let changed = new Set<number>()
  let again = false
  // The members just spent for you before your eyes, and the seconds since.
  let spent = new Set<number>()
  let spentAgo = 0
  return {
    frame(view, frameSeconds, woke = false) {
      const hud = view.hud
      dryLeft -= frameSeconds
      membersLeft -= frameSeconds
      if (view.sounds.some((s) => s.sound === 'rifle.dry')) dryLeft = BREACH_HUD.ammoSeconds
      const states = new Map(hud.detail.map((d) => [d.member as number, d.state]))
      const lost = (s: string | undefined) => s === 'dead' || s === 'culled'
      spentAgo += frameSeconds
      // R129 (1): a man a death costs is crossed as the view comes back, though his body is in view where you wake.
      const reloaded = lastStates !== null && hud.reloads > lastReloads
      lastReloads = hud.reloads
      if (lastStates !== null) {
        const before = lastStates
        const now = new Set([...states].filter(([m, s]) => lost(s) && before.has(m) && !lost(before.get(m))).map(([m]) => m))
        const back = [...states].some(([m, s]) => !lost(s) && lost(before.get(m)))
        if (now.size > 0) {
          changed = now
          again = false
          // Only one whose fall is in view now (his scene, src/core/view/firstPersonView.ts) keeps his face while the eye is on him.
          spent = reloaded ? new Set() : new Set([...now].filter((m) => view.entities.some((e) => e.key === `member:${m}`)))
          spentAgo = 0
          membersLeft = BREACH_HUD.detailSeconds
        } else if (back) {
          changed = new Set()
          again = true
          membersLeft = BREACH_HUD.detailSeconds
        }
      }
      lastStates = states
      // Round fourteen (WAKE_READ): while a plain waking's line stands, the row stays up with the man it cost marked.
      if (woke && changed.size > 0) membersLeft = Math.max(membersLeft, frameSeconds)
      if (membersLeft <= 0) {
        changed = new Set()
        again = false
      }
      const untold = new Set(spentAgo < WITNESS.holdUntilSeconds ? spent : [])
      const mapUp = view.entities.some((e) => e.key === 'held:map')
      return { dry: dryLeft > 0, members: (membersLeft > 0 || mapUp) && hud.detail.length > 0, changed, untold, again }
    },
  }
}

/**
 * R114: the strongpoint's board as the HUD shows it, a lamp per errand by its number (the map's
 * `MapMarker.board`, the door's lamp order). Round twelve (stranger H, finding 4: "the numbered dots show only
 * right after the map pickup and after a job is done; in between I could not see how many jobs were left"): the
 * board is up all night from the map's first take, small (BREACH_HUD.boardLampPixels), a lamp crossed out the frame
 * its relay comes on (no word), and `big` (BREACH_HUD.boardBigPixels) for BREACH_HUD.boardSeconds from the first
 * take and from each job done, so the change is seen. Null before there are errands. Presentation state kept from
 * the frames.
 */
export function createBoard(): { frame(view: FirstPersonView, frameSeconds: number): { lamps: { board: number; done: boolean }[]; big: boolean } | null } {
  let last: ReadonlySet<number> | null = null
  let since = Infinity
  return {
    frame(view, frameSeconds) {
      since += frameSeconds
      const errands = (view.hud.map?.markers ?? []).flatMap((m) => (m.board === undefined ? [] : [{ board: m.board, done: m.kind === 'relayOn' }])).sort((a, b) => a.board - b.board)
      if (errands.length === 0) return null
      const done = new Set(errands.filter((e) => e.done).map((e) => e.board))
      if (last === null || [...done].some((n) => !last!.has(n))) since = 0
      last = done
      return { lamps: errands, big: since < BREACH_HUD.boardSeconds }
    },
  }
}

/** Degrees clockwise from straight ahead to the entity keyed `key` (0 ahead, 90 to the right), or null when it is not in the view. */
/**
 * The headline's tell: the bearing of the red edge, or null for none. The second stranger's night: two
 * minutes of red with nothing in a full turn taught nothing; it shows only while the hunting headline
 * is near enough to turn and find (BREACH_HUD.tellMetres).
 */
export function tellBearing(view: FirstPersonView): number | null {
  const within = (key: string): boolean => {
    const e = view.entities.find((x) => x.key === key)
    return e !== undefined && Math.hypot(e.at.x - view.camera.at.x, e.at.z - view.camera.at.z) <= BREACH_HUD.tellMetres
  }
  if (view.hud.headlineNear && within('headline')) return bearingOf(view, 'headline')
  // Lane/actors round two (both strangers: the raptor pack "was never on screen until one was already in
  // the air at my face"): an animal warning you or coming for you (its eyes marked) out of the frame's
  // middle shows on its side too, the nearest first.
  const coming = view.glints
    .filter((g) => g.kind === 'marked' && within(g.key))
    .map((g) => ({ bearing: bearingOf(view, g.key)!, metres: distanceTo(view, g.key) }))
    .filter((c) => Math.abs(((c.bearing + 180) % 360) - 180) > BREACH_HUD.tellOutsideDegrees)
    .sort((a, b) => a.metres - b.metres)
  return coming[0]?.bearing ?? null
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
