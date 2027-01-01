/** The way out of a trouble (core/view/penReason.ts Way) as the button beside its name, the same in the Threat window and on an animal's card: what it does, and its price. */
import { CARD_WORDS } from '../../core/view/runWords.ts'
import type { Pressed, Way } from '../../core/view/penReason.ts'
import { unpaid } from '../builder/no.ts'
import { esc, money } from '../builder/panels.ts'

export const wayPrice = ({ priceM, from }: Way): string => (from ? CARD_WORDS.from(money(priceM)) : money(priceM))
/** The rest of such a button behind its own `data-action`, from what it does up to its end: `<button data-action="helps" ${wayHtml(w)}</button>`. `whose`: for whom, where two stand together. */
export const wayHtml = (w: Way, whose = ''): string => `data-does="${w.action}" ${Object.entries(w.data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ')} ${w.needsM === undefined ? '' : unpaid(w.needsM)}>${esc(`${w.says}${whose && `: ${whose}`}`)}${w.from || w.brings ? `<small>${esc([w.brings, w.from || w.priceM ? wayPrice(w) : ''].filter(Boolean).join(', '))}</small>` : ` ${wayPrice(w)}`}`
/** What such a button stands for, read off it as it is pressed. */
export const wayOf = ({ does, ...data }: { readonly [k: string]: string | undefined }): Pick<Pressed, 'action' | 'data'> => ({ action: does as Pressed['action'], data: data as Pressed['data'] })
