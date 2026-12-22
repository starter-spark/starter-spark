export const SKILL_LEVELS = ['beginner', 'intermediate', 'advanced'] as const
export type SkillLevel = (typeof SKILL_LEVELS)[number]

export const MAX_NAME_LENGTH = 100
const MAX_AVATAR_SEED_LENGTH = 100
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000

// Never interrupt someone who is paying, claiming a kit or signing in.
const QUIET_PATHS = ['/cart', '/checkout', '/claim', '/login']

export interface OnboardingAnswers {
  fullName?: string
  avatarSeed?: string
  skillLevel?: SkillLevel
}

interface ProfileUpdate {
  full_name?: string
  avatar_seed?: string
  skill_level?: SkillLevel
}

export function isQuietPath(pathname: string): boolean {
  return QUIET_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  )
}

/** After "Not now", stay away for a week before asking again. */
export function isSnoozed(snoozedAt: string | null, now: number): boolean {
  const time = Number(snoozedAt)
  return time > 0 && now - time < SNOOZE_MS
}

/** Checks one step's answers. The input comes from the browser. */
export function parseOnboardingAnswers(
  input: unknown,
): { update: ProfileUpdate } | { error: string } {
  if (typeof input !== 'object' || input === null) {
    return { error: 'Something went wrong. Please try again.' }
  }

  const { fullName, avatarSeed, skillLevel } = input as Record<string, unknown>
  const update: ProfileUpdate = {}

  if (fullName !== undefined) {
    const name = typeof fullName === 'string' ? fullName.trim() : ''
    if (!name) return { error: 'Please type your name.' }
    if (name.length > MAX_NAME_LENGTH) {
      return { error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.` }
    }
    update.full_name = name
  }

  if (avatarSeed !== undefined) {
    if (
      typeof avatarSeed !== 'string' ||
      !avatarSeed ||
      avatarSeed.length > MAX_AVATAR_SEED_LENGTH
    ) {
      return { error: 'Please pick one of the pictures.' }
    }
    update.avatar_seed = avatarSeed
  }

  if (skillLevel !== undefined) {
    const level = SKILL_LEVELS.find((value) => value === skillLevel)
    if (!level) return { error: 'Please pick one of the answers.' }
    update.skill_level = level
  }

  if (Object.keys(update).length === 0) {
    return { error: 'Something went wrong. Please try again.' }
  }

  return { update }
}
