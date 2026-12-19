/**
 * What stands on a zone of ours on the island's screen (07 section 21; art/island's brochure.md, "Signs, switch and
 * hand"): its pin, its sign of heads with the chip, and, on the selected zone, its switch and its keep, laid out as art's
 * selected frame says. HTML only, from the rules' own view (core's `islandView`): it decides nothing. Every press inside
 * a zone's group carries `data-zone`, so the screen gives it to that zone and never to the ground behind it.
 */
import { keep, settingIcon, settingPin, sign, type Count, type SignPart } from '../../assets/looks/brochure/island/index.ts'
import type { Setting } from '../../core/data/island.ts'
import type { SignCount, SignView, ZoneView } from '../../core/island/view.ts'
import { esc } from '../builder/panels.ts'
import { SETTING_WORD, switchPay, switchPrice } from './islandWords.ts'

/** Art's frames: a zone 170 px wide on the map (0.4 px a metre), 849 px in the selected frame (2 px a metre). */
export const FAR_ZONE_PX = 170
export const NEAR_ZONE_PX = 849

/** How a zone of ours shows: the map's few marks, its whole sign (under the pointer, or close), or selected with its switch. */
export type ZoneMode = 'compact' | 'open' | 'selected'

/** What the switch's hover previews: the chip's number in that setting, dashed. */
export interface Preview { readonly setting: Setting; readonly rating: number }

/**
 * The heads art's sign shows of each kind: six to a row, four rows, each kind kept a row or two (art's sign() folds them
 * so: "Four rows total, reserving room for each kind, then +N"). The rules' own rows are twelve to a row (core's
 * SIGN.perRow); the brief asks for the heads in sixes as art draws them, so the "+N" here counts the heads past art's rows
 * (asked of core in asks/core.md, 2026-12-19). Drawing only: the counts are the rules'.
 */
export function signShown(prey: number, pack: number): { prey: number; pack: number; more: number } {
  const p = Math.ceil(prey / 6)
  const r = Math.ceil(pack / 6)
  const a = Math.min(p, 4 - Math.min(r, 2))
  const b = Math.min(r, 4 - a)
  const shown = { prey: Math.min(prey, a * 6), pack: Math.min(pack, b * 6) }
  return { ...shown, more: prey - shown.prey + pack - shown.pack }
}
const countOf = (c: SignCount | null, shown: number, red = 0): Count | null => c && { kind: c.kind, n: shown, delta: c.next - c.n, red: Math.min(red, shown) }

const part = (p: SignPart, k: number, ox: number, oy: number): string =>
  `<div class="part" style="left:${(ox + p.x * k).toFixed(1)}px;top:${(oy + p.y * k).toFixed(1)}px;width:${(p.w * k).toFixed(1)}px;height:${(p.h * k).toFixed(1)}px">${p.art}</div>`

/** The "+N": the heads past the sign's rows, where art puts its own tag. */
const more = (n: number, k: number, ox: number, oy: number): string =>
  n <= 0 ? '' : `<div class="more" style="left:${(ox + 19.5 * k).toFixed(1)}px;top:${(oy - 14 * k).toFixed(1)}px;font-size:${(8 * k).toFixed(1)}px">+${n}</div>`

/** The sign and chip: whole, or on the map only a head and its arrow for each kind, red when any head is (what must be read from far). */
function signHtml(z: ZoneView, k: number, ox: number, oy: number, compact: boolean, preview: Preview | null): string {
  const o = z.open!
  const s = o.sign
  const chip = preview ? preview.rating : o.chip?.rating
  const shown = signShown(s?.prey?.n ?? 0, s?.pack?.n ?? 0)
  const one = (n: number) => (compact ? Math.min(n, 1) : n)
  const parts = sign(
    s ? countOf(s.prey, one(shown.prey)) : null,
    s ? countOf(s.pack, one(shown.pack), s.pack?.red ?? 0) : null,
    chip,
    preview !== null,
  )
  return parts.map((p) => part(p, k, ox, oy)).join('') + (compact ? '' : more(shown.more, k, ox, oy))
}

/** The sign's accessible words: the exact counts and next month's (art: "Expose exact totals and forecasts in the accessible label"). */
const signLabel = (s: SignView | null): string =>
  s ? [s.prey, s.pack].filter((c): c is SignCount => c !== null).map((c) => `${c.n} ${c.kind} ${c.next}`).join(', ') : ''

/** One zone of ours: its group at the zone's middle (cx, cy) on the page; `w` is the zone's width there in px. */
export function zoneGroup(z: ZoneView, cx: number, cy: number, w: number, mode: ZoneMode, preview: Preview | null): string {
  const o = z.open!
  const label = esc(signLabel(o.sign))
  if (mode !== 'selected') {
    // The map: art's sign at map scale about the zone's middle, its offsets stretched with the zone; the pin beside it.
    const kf = w / FAR_ZONE_PX
    const close = w > FAR_ZONE_PX * 2
    const pin = close ? { x: 275, y: 35, s: 36, k: w / NEAR_ZONE_PX } : { x: 55, y: 7, s: 21, k: kf }
    const px = cx + pin.x * pin.k - pin.s / 2
    const py = cy + pin.y * pin.k - pin.s / 2
    return `<div class="zg${mode === 'compact' ? ' compact' : ''}" data-zone="${z.zone}" aria-label="${label}" style="left:0;top:0">` +
      signHtml(z, close ? 1.7 * (w / NEAR_ZONE_PX) : 1, cx - (close ? 151 * (w / NEAR_ZONE_PX) : 0), cy - (close ? 85 * (w / NEAR_ZONE_PX) : 0), mode === 'compact', null) +
      `<div class="pin" style="left:${px.toFixed(1)}px;top:${py.toFixed(1)}px;width:${pin.s}px;height:${pin.s}px">${settingPin(o.setting)}</div></div>`
  }
  // Selected: art's selected frame (2 px a metre), scaled to the zone as drawn: the sign ×1.7 up and left, the keep under
  // it, the switch 2 × 2 to the right, each inside the zone's own diamond.
  const k = w / NEAR_ZONE_PX
  const keepHtml = o.sign?.keep ? keepGroup(o.sign) : ''
  const buttons = o.switch.map((s, i) => {
    const x = -73 + (i % 2) * 180
    const y = -20 + Math.floor(i / 2) * 61
    const price = s.lit ? '' : `<span class="pr">${esc(switchPrice(s.offer.ok ? s.offer.priceM : s.offer.refusal.code === 'cash' ? s.offer.refusal.priceM : 0))}</span>`
    const pay = s.lit ? '' : `<span class="pay">${esc(switchPay(s.payM))}</span>`
    const short = !s.lit && !s.offer.ok ? ' short' : ''
    return `<button class="set${s.lit ? ' lit' : ''}${short}" data-set="${s.setting}" style="left:${x}px;top:${y}px">` +
      `<span class="ic">${settingIcon(s.setting, s.lit)}</span><span class="tx"><span class="nm">${esc(SETTING_WORD[s.setting])}${price ? ' ' : ''}${price}</span>${pay}</span></button>`
  }).join('')
  return `<div class="zg sel" data-zone="${z.zone}" aria-label="${label}" style="left:${cx.toFixed(1)}px;top:${cy.toFixed(1)}px;transform:scale(${k.toFixed(3)})">` +
    signHtml(z, 1.7, -151, -85, false, preview) + keepHtml + buttons + '</div>'
}

/** The keep (rule 8): art's "Keep off − +" with the suggestion's gold tag, each a real control. */
function keepGroup(s: SignView): string {
  const kv = s.keep!
  const hit = (what: string, x: number, w: number, title: string, on: boolean): string =>
    on ? `<button class="kh" data-keep="${what}" aria-label="${esc(title)}" style="left:${x}px;width:${w}px"></button>` : ''
  return `<div class="keep" style="left:-235px;top:-29px">${keep(kv.n, kv.suggested)}` +
    hit('off', 40, 28, 'off', kv.off !== null) +
    hit('suggest', 71, 30, String(kv.suggested), true) +
    hit('minus', 104, 22, '−', kv.minus !== null) +
    hit('plus', 131, 22, '+', true) +
    '</div>'
}

