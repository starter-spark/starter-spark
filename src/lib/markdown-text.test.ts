import { describe, expect, it } from 'vitest'
import { keepLineBreaks, stripMarkdown } from './markdown-text'

describe('stripMarkdown', () => {
  it('removes formatting and joins lines', () => {
    expect(
      stripMarkdown(
        'Build a car.\n\n**Not included:** 4 AA batteries, a [computer](https://x.y)\n- one\n- *two*',
      ),
    ).toBe('Build a car. Not included: 4 AA batteries, a computer one two')
  })

  it('keeps snake_case and maths', () => {
    expect(stripMarkdown('use pin_mode and 2 * 3 * 4')).toBe(
      'use pin_mode and 2 * 3 * 4',
    )
  })

  it('handles empty values', () => {
    expect(stripMarkdown(null)).toBe('')
  })
})

describe('keepLineBreaks', () => {
  it('turns single newlines into hard breaks but leaves paragraphs', () => {
    expect(keepLineBreaks('a\nb\n\nc')).toBe('a  \nb\n\nc')
  })
})
