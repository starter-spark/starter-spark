import { describe, expect, it } from 'vitest'
import { sanitizeIncludedItems, sanitizeLearningOutcomes } from './kit-contents'

describe('sanitizeIncludedItems', () => {
  it('keeps named rows and fixes quantities', () => {
    expect(
      sanitizeIncludedItems([
        { quantity: 2, name: ' TT motor ', description: ' with wheel ' },
        { quantity: '0', name: 'Caster', description: 5 },
        { quantity: 'x', name: 'Nano' },
        { quantity: 1, name: '   ' },
        null,
        'junk',
      ]),
    ).toEqual([
      { quantity: 2, name: 'TT motor', description: 'with wheel' },
      { quantity: 1, name: 'Caster', description: '' },
      { quantity: 1, name: 'Nano', description: '' },
    ])
  })

  it('returns an empty list for non-arrays', () => {
    expect(sanitizeIncludedItems({})).toEqual([])
    expect(sanitizeIncludedItems(undefined)).toEqual([])
  })
})

describe('sanitizeLearningOutcomes', () => {
  it('drops blank and non-string lines', () => {
    expect(
      sanitizeLearningOutcomes([' Wire a servo ', '', 3, 'Read a sensor']),
    ).toEqual(['Wire a servo', 'Read a sensor'])
  })
})
