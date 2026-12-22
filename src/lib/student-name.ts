// The full name is private: it lives in the user's own auth metadata and is
// only printed on certificates. profiles.full_name is readable by other people
// (forum posts, reviews, leaderboard), so it only gets the short form.

export const MAX_NAME_PART_LENGTH = 50

export interface StudentName {
  firstName: string
  lastName: string
}

function cleanPart(value: unknown): string {
  return typeof value === 'string'
    ? value.normalize('NFC').trim().replaceAll(/\s+/g, ' ')
    : ''
}

export function parseStudentName(
  first: unknown,
  last: unknown,
): { name: StudentName } | { error: string } {
  const firstName = cleanPart(first)
  const lastName = cleanPart(last)

  if (!firstName) return { error: 'Please type your first name.' }
  if (!lastName) return { error: 'Please type your last name.' }
  if (
    firstName.length > MAX_NAME_PART_LENGTH ||
    lastName.length > MAX_NAME_PART_LENGTH
  ) {
    return {
      error: `Each name must be ${MAX_NAME_PART_LENGTH} characters or fewer.`,
    }
  }

  return { name: { firstName, lastName } }
}

/** Reads the private name back. Users can edit their metadata, so recheck it. */
export function savedStudentName(
  metadata: Record<string, unknown> | null | undefined,
): StudentName | null {
  const parsed = parseStudentName(metadata?.first_name, metadata?.last_name)
  return 'name' in parsed ? parsed.name : null
}

/** "Leilani Park" becomes "Leilani P." */
export function publicName({ firstName, lastName }: StudentName): string {
  // Skip a leading ʻokina or apostrophe so ʻĪao gives "Ī".
  const initial = /[\p{Lu}\p{Ll}\p{Lt}\p{Lo}]/u.exec(lastName)?.[0]
  return initial ? `${firstName} ${initial.toUpperCase()}.` : firstName
}
