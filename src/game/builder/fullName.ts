/**
 * A name that is full says so while he writes it (day-4, D242: MISTER S, LASER CH and NOT SMAL stood on his signs): the box took no more letters and told nobody. No page in it.
 */

/** A longer box is for a line of his own and not for a name. */
const SHORT = 16
/** Whether a key pressed in a box is a letter more than its name may have; `picked`: letters that are marked and would give way to it. */
export const isOver = (box: { readonly value: string; readonly maxLength: number }, key: { readonly key: string; readonly ctrlKey: boolean; readonly metaKey: boolean }, picked: number): boolean =>
  box.maxLength > 0 && box.maxLength <= SHORT && box.value.length - picked >= box.maxLength && key.key.length === 1 && !key.ctrlKey && !key.metaKey
