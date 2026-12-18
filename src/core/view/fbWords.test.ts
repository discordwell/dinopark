import { describe, expect, it } from 'vitest'
import { ROUNDS } from '../data/frontBack.ts'
import { LACKS, NEED_KINDS, REFUSAL_CODES } from '../frontback/view.ts'
import { LACK_FIRST, LACK_LABEL, LETTER, NEED_LINE, REFUSAL_TICKET } from './fbWords.ts'

describe('the words table (R118 (1))', () => {
  it('has a ticket for every refusal, a line for every need, a label for every lack, a letter for every party', () => {
    for (const code of REFUSAL_CODES) expect(REFUSAL_TICKET[code], code).toBeTypeOf('function')
    for (const kind of NEED_KINDS) expect(NEED_LINE[kind], kind).toBeTypeOf('function')
    for (const lack of LACKS) expect(LACK_LABEL[lack], lack).toBeTruthy()
    for (const lack of LACKS) expect(LACK_FIRST[lack]('Bramble'), lack).toContain('Bramble')
    for (const r of ROUNDS) expect(LETTER[r.partyId], r.partyId).toBeTruthy()
  })

  it('keeps every refusal ticket short enough for art/signs\' red ticket', () => {
    for (const code of REFUSAL_CODES) {
      const text = REFUSAL_TICKET[code]({ code: 'cash', priceM: 123.4, cashM: 1 })
      expect(text.length, code).toBeLessThanOrEqual(16)
    }
  })
})

