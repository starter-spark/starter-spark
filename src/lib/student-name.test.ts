import { describe, expect, it } from 'vitest'
import { parseStudentName, publicName, savedStudentName } from './student-name'

describe('publicName', () => {
  it.each([
    ['Leilani', 'Park', 'Leilani P.'],
    ['Mary Ann', 'de la Cruz', 'Mary Ann D.'],
    ['Kai', 'ʻĪao', 'Kai Ī.'],
    ['Sean', "O'Neil", 'Sean O.'],
    ['Kai', '--', 'Kai'],
  ])('%s %s shows as %s', (firstName, lastName, expected) => {
    expect(publicName({ firstName, lastName })).toBe(expected)
  })
})

describe('parseStudentName', () => {
  it('tidies spaces', () => {
    expect(parseStudentName(' Mary  Ann ', ' Park ')).toEqual({
      name: { firstName: 'Mary Ann', lastName: 'Park' },
    })
  })

  it.each([
    ['', 'Park'],
    ['Leilani', ' '],
    [null, undefined],
    ['a'.repeat(51), 'Park'],
  ])('rejects %j %j', (first, last) => {
    expect(parseStudentName(first, last)).toHaveProperty('error')
  })
})

describe('savedStudentName', () => {
  it('reads the private name', () => {
    expect(
      savedStudentName({ first_name: 'Leilani', last_name: 'Park' }),
    ).toEqual({ firstName: 'Leilani', lastName: 'Park' })
  })

  it('is empty when missing or unusable', () => {
    expect(savedStudentName(undefined)).toBeNull()
    expect(savedStudentName({})).toBeNull()
    expect(savedStudentName({ first_name: 5, last_name: {} })).toBeNull()
  })
})
