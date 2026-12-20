import { describe, it, expect } from 'vitest'
import {
  getFilamentColorEntries,
  getFilamentColors,
  matchFilamentColor,
  sanitizeFilamentColors,
  swatchBackground,
} from './filament-colors'

describe('saved colour list (specs.filamentColors)', () => {
  const specs = {
    filamentColors: [
      { name: 'Midnight', colors: ['#1F2F6B'], inStock: true },
      { name: ' Flamingo ', colors: ['#ff5fa2', '#ffb36b'], inStock: false },
    ],
  }

  it('turns one colour into a solid dot and several into a gradient', () => {
    expect(getFilamentColors(specs)).toEqual([
      { name: 'Midnight', swatch: '#1f2f6b', inStock: true },
      {
        name: 'Flamingo',
        swatch: 'linear-gradient(135deg, #ff5fa2 0%, #ffb36b 100%)',
        inStock: false,
      },
    ])
  })

  it('wins over the old text specs', () => {
    expect(
      getFilamentColors({ ...specs, 'Filament Colors': 'Black' }).map(
        (c) => c.name,
      ),
    ).toEqual(['Midnight', 'Flamingo'])
  })

  it('will not match an out of stock colour at checkout', () => {
    expect(matchFilamentColor(specs, 'flamingo')).toBeNull()
    expect(matchFilamentColor(specs, ' midnight ')).toBe('Midnight')
  })
})

describe('sanitizeFilamentColors', () => {
  it('drops bad names, duplicates and anything that is not a hex colour', () => {
    expect(
      sanitizeFilamentColors([
        { name: '', colors: ['#000000'] },
        { name: 'Red', colors: ['red', 'url(x)', '#ff0000'] },
        { name: 'red', colors: ['#00ff00'] },
        { name: 'No colours', colors: [] },
        { name: 'x'.repeat(41), colors: ['#000000'] },
        'junk',
      ]),
    ).toEqual([{ name: 'Red', colors: ['#ff0000'], inStock: true }])
  })

  it('caps a gradient at 4 stops', () => {
    const colors = ['#000001', '#000002', '#000003', '#000004', '#000005']
    expect(sanitizeFilamentColors([{ name: 'A', colors }])[0].colors).toHaveLength(4)
  })

  it('returns nothing for non-arrays', () => {
    expect(sanitizeFilamentColors(null)).toEqual([])
    expect(sanitizeFilamentColors({})).toEqual([])
  })
})

describe('swatchBackground', () => {
  it('spreads gradient stops evenly and falls back to grey', () => {
    expect(swatchBackground(['#000000', '#888888', '#ffffff'])).toBe(
      'linear-gradient(135deg, #000000 0%, #888888 50%, #ffffff 100%)',
    )
    expect(swatchBackground(['nope'])).toBe('#cbd5e1')
  })
})

describe('old text specs', () => {
  it('still parse, with known swatches and grey for unknown names', () => {
    expect(
      getFilamentColors({
        'Filament Colors': ' Black ,, black, Neon  Pink ',
        'Out of Stock Colors': 'neon pink',
      }),
    ).toEqual([
      { name: 'Black', swatch: '#1f1f23', inStock: true },
      { name: 'Neon Pink', swatch: '#cbd5e1', inStock: false },
    ])
  })

  it('convert to editable entries', () => {
    expect(getFilamentColorEntries({ 'Filament Colors': 'Dark Blue' })).toEqual([
      { name: 'Dark Blue', colors: ['#1f2f6b'], inStock: true },
    ])
  })

  it('return nothing when missing or malformed', () => {
    expect(getFilamentColors(null)).toEqual([])
    expect(getFilamentColors({})).toEqual([])
    expect(getFilamentColors({ 'Filament Colors': ['Black'] })).toEqual([])
  })
})
