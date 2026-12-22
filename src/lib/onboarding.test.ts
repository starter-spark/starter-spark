import { describe, expect, it } from 'vitest'
import { isQuietPath, isSnoozed, parseOnboardingAnswers } from './onboarding'

describe('parseOnboardingAnswers', () => {
  it('trims the name', () => {
    expect(
      parseOnboardingAnswers({
        name: { firstName: ' Leilani ', lastName: 'Park ' },
      }),
    ).toEqual({ name: { firstName: 'Leilani', lastName: 'Park' }, update: {} })
  })

  it('only returns the fields that were answered', () => {
    expect(parseOnboardingAnswers({ skillLevel: 'advanced' })).toEqual({
      update: { skill_level: 'advanced' },
    })
    expect(parseOnboardingAnswers({ avatarSeed: 'u1-3' })).toEqual({
      update: { avatar_seed: 'u1-3' },
    })
  })

  it.each([
    null,
    'name',
    {},
    { name: null },
    { name: 'Leilani' },
    { name: { firstName: 'Leilani' } },
    { avatarSeed: '' },
    { skillLevel: 'admin' },
    { role: 'admin' },
  ])('rejects %j', (input) => {
    expect(parseOnboardingAnswers(input)).toHaveProperty('error')
  })

  it('never passes other columns through', () => {
    expect(
      parseOnboardingAnswers({ skillLevel: 'beginner', role: 'admin' }),
    ).toEqual({ update: { skill_level: 'beginner' } })
  })
})

describe('isQuietPath', () => {
  it('stays quiet while paying, claiming or signing in', () => {
    for (const path of ['/cart', '/checkout/success', '/claim/abc', '/login']) {
      expect(isQuietPath(path)).toBe(true)
    }
  })

  it('can open anywhere else', () => {
    for (const path of ['/', '/workshop', '/learn/robot-car', '/cartoons']) {
      expect(isQuietPath(path)).toBe(false)
    }
  })
})

describe('isSnoozed', () => {
  const day = 24 * 60 * 60 * 1000
  const now = 100 * day

  it('lasts a week', () => {
    expect(isSnoozed(String(now - 6 * day), now)).toBe(true)
    expect(isSnoozed(String(now - 8 * day), now)).toBe(false)
  })

  it('is off when nothing usable is stored', () => {
    expect(isSnoozed(null, now)).toBe(false)
    expect(isSnoozed('oops', now)).toBe(false)
  })
})
