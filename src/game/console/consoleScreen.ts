/** Unit `park-screens`. The console (R9): a small live map, the alarms with stun or lethal and a station, teams walking, the day clock. */
import type { AlarmId, SiteCell } from '../../contract/ids.ts'
import type { OpsSpeed } from '../../contract/operations.ts'
import type { Rounds } from '../../contract/park.ts'
import type { ConsoleView } from '../../contract/view.ts'
import { ADVISOR_TIMING, CONSOLE_LINES } from '../../core/data/advisor.ts'
import { FUNDING } from '../../core/data/economy.ts'
import { HURT } from '../../core/data/operations.ts'
import { PLAN_LOOK } from '../../core/data/planLook.ts'
import { CELL_WORLD_METRES, SITE } from '../../core/data/scale.ts'
import { SPECIES } from '../../core/data/species.ts'
import { alarmId, cellAt, cellX, cellY } from '../../core/ids.ts'
import { ENDING_SECONDS, type LooseShot } from '../builder/siren.ts'
import { ADVISOR_CSS, createAdvisor } from '../builder/advisor.ts'
import { moveNote, seriesBCard } from '../builder/danger.ts'
import { dayLabel } from '../builder/groundLabels.ts'
import { createPanel, esc, money, mountOverlay, namedLine } from '../builder/panels.ts'
import { emblem } from '../../assets/looks/brochure/ui/emblem.ts'
import { createTopDownScene, type TopDownScene } from '../builder/topDownScene.ts'
import type { MountConsole } from '../screens.ts'

/** Section 6's toggle, its prices read from the tables (r50, r52). */
const ROUNDS_NOTE: Readonly<Record<Rounds, string>> = {
  stun: `Stun: no kill fee, ${HURT.stunMultiplier}x the chance guests are hurt`,
  lethal: `Lethal: -${FUNDING.killValuationShare * 100}% valuation and ${FUNDING.killAnimalPriceShare * 100}% of the animal's price`,
}

const SPEEDS: readonly OpsSpeed[] = [0, 1, 2]
const SPEED_LABEL: Readonly<Record<OpsSpeed, string>> = { 0: 'Pause', 1: 'Play', 2: 'Fast' }

const at = (cell: SiteCell) => `(${cellX(cell)}, ${cellY(cell)})`
const pct = (share: number) => `${Math.round(share * 100)}%`

export const mountConsole: MountConsole = (host) => {
  const rounds = new Map<AlarmId, Rounds>()
  let scene: TopDownScene | null = null
  let last: ConsoleView | null = null

  const unmountOverlay = mountOverlay(host.overlay)
  const style = document.createElement('style')
  style.textContent = ADVISOR_CSS
  host.overlay.append(style)
  const advisor = createAdvisor(host.overlay)
  let numbersOpen = false
  /** What the advisor has reacted to: alarms whose guests were hurt, and the last day's report (R68). */
  const hurtSeen = new Set<AlarmId>()
  let reportedDay = 0
  const REPORT_FACE = { hurt: 'concerned', caught: 'pleased', nearMiss: 'neutral', loved: 'pleased' } as const
  const react = (v: ConsoleView) => {
    for (const a of v.alarms) {
      if (!a.guestsHurt || hurtSeen.has(a.alarm)) continue
      hurtSeen.add(a.alarm)
      advisor.react(CONSOLE_LINES.guestHurt, ADVISOR_TIMING.reactionSeconds, 0, 'concerned')
    }
    // R68: each day ends with one line, said by the advisor (the first-timer: "most days nothing happens").
    const report = v.dayReport
    if (report && report.day > reportedDay) {
      reportedDay = report.day
      advisor.react([report.line, ...v.alsoOut].join(' '), ADVISOR_TIMING.ownerLineSeconds, 0, REPORT_FACE[report.kind])
    }
  }
  /**
   * The day's breakouts as the screen draws them (siren.ts), each on the screen's own clock: from when its
   * alarm was first drawn, when its team was sent, and when the rules resolved it; an ending plays on for
   * ENDING_SECONDS after that, while the simulation runs on. Alarms already over when the screen opened are not played.
   */
  interface Shot { readonly key: string; alarm: ConsoleView['alarms'][number]; born: number; sent: number | null; ended: number | null }
  const shots = new Map<AlarmId, Shot>()
  let shotsDay = -1
  const playing = (v: ConsoleView): LooseShot[] => {
    if (v.day !== shotsDay) {
      shots.clear()
      for (const a of v.alarms) if (a.phase === 'resolved') shots.set(a.alarm, { key: `siren:${a.alarm}`, alarm: a, born: clock, sent: null, ended: -Infinity })
      shotsDay = v.day
    }
    const live = new Set<AlarmId>()
    for (const a of v.alarms) {
      live.add(a.alarm)
      const s = shots.get(a.alarm) ?? { key: `siren:${a.alarm}`, alarm: a, born: clock, sent: null, ended: null }
      shots.set(a.alarm, s)
      // The team and its record are kept from the last frame that had them (a resolved alarm's from its record).
      s.alarm = { ...a, team: a.team ?? s.alarm.team }
      if (a.team && s.sent === null) s.sent = clock
      if (a.phase === 'resolved' && s.ended === null) s.ended = clock
    }
    const out: LooseShot[] = []
    for (const [id, s] of shots) {
      if (s.ended === null ? !live.has(id) : clock - s.ended >= ENDING_SECONDS) continue
      const a = s.alarm
      const team = a.team
      out.push({
        key: s.key,
        pen: a.pen,
        species: a.species,
        at: { x: a.out.x * CELL_WORLD_METRES, z: a.out.y * CELL_WORLD_METRES },
        seconds: clock - s.born,
        ...(team && s.sent !== null
          ? {
              station: team.station,
              order: {
                route: team.route,
                progress: team.progress,
                seconds: clock - s.sent,
                ...(team.early ? { early: team.early } : {}),
                rounds: team.rounds,
                member: team.member,
                ...(s.ended !== null ? { result: { seconds: clock - s.ended, injured: a.injured === true } } : {}),
              },
            }
          : {}),
      })
    }
    return out
  }
  /** R70: the view glides in to a loose animal while its siren is up, and back once none is. */
  let followed: AlarmId | null = null
  let pictures: readonly LooseShot[] = []
  const follow = (v: ConsoleView) => {
    const loose = v.alarms.find((a) => a.phase === 'loose')
    if (loose && followed === null) {
      followed = loose.alarm
      scene?.glide(loose.x * CELL_WORLD_METRES, loose.y * CELL_WORLD_METRES, PLAN_LOOK.siren.step, PLAN_LOOK.siren.glideSeconds)
    } else if (followed !== null && !v.alarms.some((a) => a.phase !== 'resolved') && pictures.length === 0) {
      followed = null
      scene?.glideBack(PLAN_LOOK.siren.glideSeconds)
    }
  }
  const rebuild = () => host.setUi({ rebuilding: true })
  const onAction = (action: string, data: DOMStringMap) => {
    const view = last
    if (!view) return
    switch (action) {
      case 'speed':
        host.console({ kind: 'setSpeed', speed: Number(data.speed) as OpsSpeed })
        break
      case 'rounds':
        rounds.set(alarmId(Number(data.alarm)), data.rounds === 'lethal' ? 'lethal' : 'stun')
        break
      case 'dispatch': {
        const alarm = alarmId(Number(data.alarm))
        const n = Number(data.station)
        const station = cellAt(n % SITE.width, Math.floor(n / SITE.width))
        if (station !== null) host.console({ kind: 'dispatch', alarm, station, rounds: rounds.get(alarm) ?? 'stun' })
        break
      }
      case 'rebuild':
        rebuild()
        break
      case 'fold':
        numbersOpen = !numbersOpen
        break
      case 'startDay':
        host.console({ kind: 'startDay' })
        break
      case 'ringBell':
        host.console({ kind: 'ringBell' })
        break
    }
  }
  const top = createPanel(host.overlay, 'dp-top', onAction)
  const left = createPanel(host.overlay, 'dp-left', onAction)
  const right = createPanel(host.overlay, 'dp-right', onAction)
  left.el.classList.add('dp-console')

  /** The newest move of the value and until when it is said; moves already made when the screen opened are not said again. */
  let moved: { move: NonNullable<ConsoleView['moves']>[number]; until: number } | null = null
  let movesSeen = -1
  let clock = 0
  const topHtml = (v: ConsoleView) =>
    [
      `<div class="row"><span class="emblem" aria-hidden="true">${emblem[24]}</span><span class="round">${v.dayProgress !== null ? `Day ${v.day} of ${v.lastDay}` : v.day === 0 ? 'Opening week' : `Day ${v.day} of ${v.lastDay} done`}</span>`,
      v.dayProgress === null ? '' : `<div class="dp-bar"><div style="width:${(v.dayProgress * 100).toFixed(1)}%"></div></div>`,
      ...(v.dayProgress === null ? [] : SPEEDS.map((s) => `<button data-action="speed" data-speed="${s}" class="${v.speed === s ? 'on' : ''}">${SPEED_LABEL[s]}</button>`)),
      // Cash stays on the bar once the park opens, as in the builder (the fourth stranger lost it at opening).
      // Named once, where they first appear (the builder's bar); here the day's controls need the room.
      `<span class="fig"><b class="m">${money(v.cashM)}</b></span>`,
      `<span class="fig">Value <b>${money(v.valuationM)}</b><span class="dim"> / ${money(v.gate.targetM)}</span></span>`,
      // R93: the value never moves without its cause, said beside it when it moves.
      moved && clock < moved.until ? `<span class="fig note">${moveNote(moved.move)}</span>` : '',
      '</div>',
    ].join(' ')

  /**
   * R86, R94: what a round costs, on its button: lethal's fee for certain; a stun's chance that the
   * member it sends is hurt, and what that costs.
   */
  const price = (a: ConsoleView['alarms'][number], r: Rounds) => {
    if (!a.costs) return ''
    return r === 'lethal' ? ` <small class="bad">-${money(a.costs.killM)}</small>` : ` <small>${pct(a.costs.injuryChance)} <span class="bad">-${money(a.costs.incidentM)}</span></small>`
  }
  const alarmsHtml = (v: ConsoleView) => {
    const live = v.alarms.filter((a) => a.phase !== 'resolved')
    return live
      .map((a) => {
        const name = SPECIES[a.species].name
        const head = `<div><b class="bad">${esc(name)} out</b> <span class="dim">${a.secondsLoose.toFixed(0)}s</span> ${a.phase === 'responding' ? '<span class="warn">team on the way</span>' : ''}</div>`
        if (a.phase !== 'loose') return head
        const chosen = rounds.get(a.alarm) ?? 'stun'
        const toggle = (['stun', 'lethal'] as const)
          .map((r) => `<button data-action="rounds" data-alarm="${a.alarm}" data-rounds="${r}" class="half ${chosen === r ? 'on' : ''}" title="${esc(ROUNDS_NOTE[r])}">${r === 'stun' ? 'Stun' : 'Lethal'}${price(a, r)}</button>`)
          .join('')
        const options = a.options
          .map(
            (o, i) =>
              // R37: the team is named by who staffs its station, face first; the chance is the guests' (r50).
              namedLine(
                o.staff,
                `Send ${o.staff ? esc(o.staff.name) : `team ${i + 1}`}: ${o.seconds.toFixed(0)}s, ${pct(o.hurtChance[chosen])} guests hurt${a.costs && o.hurtChance[chosen] > 0 ? ` <span class="bad">-${money(a.costs.incidentM)}</span>` : ''}`,
                'button',
                `data-action="dispatch" data-alarm="${a.alarm}" data-station="${o.station}" title="${o.pathCells} ${o.pathCells === 1 ? 'cell' : 'cells'} from the station at ${at(o.station)}"`,
                i === 0 ? 'go' : '',
              ),
          )
          .join('')
        return head + `<div class="pair">${toggle}</div>` + (options || '<div class="bad">No station can reach it.</div>')
      })
      .join('<hr>')
  }

  const leftHtml = (v: ConsoleView) => {
    const parts = [alarmsHtml(v)]
    if (v.canStartDay) parts.push(`<button data-action="startDay" class="go">Start day ${v.day + 1}</button>`)
    if (v.canRingBell) parts.push('<button data-action="ringBell" class="go">Ring the IPO bell</button>')
    if (v.canRebuild) parts.push('<button data-action="rebuild">Rebuild</button>')
    return parts.join('')
  }

  const rightHtml = (v: ConsoleView) => {
    const head = `<div class="dp-head" data-action="fold"><b>Numbers</b><button class="fold" data-action="fold" aria-label="${numbersOpen ? 'Close' : 'Open'} the numbers">${numbersOpen ? '&#9656;' : '&#9666;'}</button></div>`
    if (!numbersOpen) return head
    return [
      head,
      '<div class="dp-body">',
      `<div class="dp-big">${money(v.valuationM)} <span class="dim" style="font-size:13px;font-weight:400">of ${money(v.gate.targetM)}</span></div>`,
      v.gate.gaps.length ? '<h3>Would add most</h3>' : '',
      v.gate.gaps.map((g) => `<div class="dp-cause"><span>${esc(g.sentence || g.lever)}</span><b>+${money(g.worthM)}</b></div>`).join(''),
      '<h3>Underwriters\' drill</h3>',
      `<div>${v.drill.cells} ${v.drill.cells === 1 ? 'cell' : 'cells'} from the command center to the headline's pen: ${Math.round(v.drill.lossPercent) > 0 ? `-${v.drill.lossPercent.toFixed(0)}%` : 'nothing off'} at the IPO</div>`,
      v.drill.boltHole ? '<div class="warn">The command center is a bolt hole.</div>' : '',
      v.log.length ? '<h3>Log</h3>' + v.log.map((l) => namedLine(l.staff, esc(l.text))).join('') : '',
      '</div>',
    ].join('')
  }

  return {
    draw(view, frameSeconds) {
      last = view
      scene ??= createTopDownScene(host, { width: view.site.width, height: view.site.height, cellWorldMetres: CELL_WORLD_METRES })
      clock += frameSeconds
      // No tag and no red square: the breakout is a picture (the fourth stranger saw "only the red 'loose' tag").
      pictures = playing(view)
      follow(view)
      scene.frame(frameSeconds, { entities: view.entities, pens: view.pens, marks: [], labels: dayLabel(view.dayReport), guests: view.guests, guestWalk: view.guestWalk, loose: pictures, arriving: view.guests.length > 0, opening: view.opening, meadow: view.meadow, reframe: `day ${view.day}`, commandCenters: view.commandCenters })
      top.set(topHtml(view))
      const moves = view.moves
      if (moves.length > movesSeen) {
        if (movesSeen >= 0) moved = { move: moves[moves.length - 1]!, until: clock + ADVISOR_TIMING.ownerLineSeconds }
        movesSeen = moves.length
      }
      // R93: Series B is a moment with its money, above the sirens.
      const leftBody = (view.seriesB ? seriesBCard(view.seriesB) : '') + leftHtml(view)
      left.set(leftBody)
      left.el.hidden = leftBody === ''
      right.set(rightHtml(view))
      right.el.classList.toggle('folded', !numbersOpen)
      react(view)
      // R75: Series B's line is one click from the rebuild it asks for.
      advisor.instruct(view.advice, view.advice.key === 'seriesB' && view.canRebuild ? rebuild : undefined)
      advisor.frame(frameSeconds)
    },
    dispose() {
      scene?.dispose()
      for (const p of [top, left, right]) p.dispose()
      advisor.dispose()
      style.remove()
      unmountOverlay()
    },
  }
}
