import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const COURSE_ID = '11111111-1111-4111-8111-111111111111'
const PROFILE_COLUMNS = new Set(['id', 'email', 'full_name'])

let fullName: string | null = null
let metadata: Record<string, unknown> = {}
let drawn: { text: string; font: string }[] = []

function resultFor(table: string, columns: string) {
  switch (table) {
    case 'courses':
      return {
        data: {
          id: COURSE_ID,
          title: 'Part #1: Build Your Robot Car',
          difficulty: 'beginner',
          product_id: 'p1',
          is_published: true,
        },
        error: null,
      }
    case 'licenses':
      return { data: [{ id: 'l1' }], error: null }
    case 'modules':
      return {
        data: [{ id: 'm1', lessons: [{ id: 'a', is_optional: false }] }],
        error: null,
      }
    case 'lesson_progress':
      return {
        data: [{ lesson_id: 'a', completed_at: '2026-12-21T20:00:00Z' }],
        error: null,
      }
    default: {
      // Like the real database, selecting a missing column fails the query.
      const missing = columns
        .split(',')
        .map((c) => c.trim())
        .find((c) => !PROFILE_COLUMNS.has(c))
      return missing
        ? { data: null, error: { message: `column ${missing} does not exist` } }
        : { data: { full_name: fullName }, error: null }
    }
  }
}

function query(table: string) {
  let columns = ''
  const builder = {
    select: (value: string) => {
      columns = value
      return builder
    },
    eq: () => builder,
    in: () => builder,
    not: () => Promise.resolve(resultFor(table, columns)),
    limit: () => Promise.resolve(resultFor(table, columns)),
    maybeSingle: () => Promise.resolve(resultFor(table, columns)),
    then: (resolve: (value: unknown) => void) => {
      resolve(resultFor(table, columns))
    },
  }
  return builder
}

// Record what is written to the PDF, since embedded fonts store glyph ids.
vi.mock('jspdf', async (importOriginal) => {
  const original = await importOriginal<typeof import('jspdf')>()
  return {
    ...original,
    jsPDF: function (options: import('jspdf').jsPDFOptions) {
      const doc = new original.jsPDF(options)
      const draw = doc.text.bind(doc)
      doc.text = (...args) => {
        drawn.push({ text: String(args[0]), font: doc.getFont().fontName })
        return draw(...args)
      }
      return doc
    },
  }
})
vi.mock('@/lib/rate-limit', () => ({ rateLimit: () => Promise.resolve(null) }))
vi.mock('@/lib/supabase/server', () => ({
  createClient: () =>
    Promise.resolve({
      auth: {
        getUser: () =>
          Promise.resolve({
            data: {
              user: {
                id: 'u1',
                email: 'student27@example.com',
                user_metadata: metadata,
              },
            },
          }),
      },
      from: query,
    }),
}))

import { GET } from './route'

async function certificateLines() {
  drawn = []
  const response = await GET(
    new NextRequest(`http://localhost/api/certificate?courseId=${COURSE_ID}`),
  )
  expect(response.status).toBe(200)
  expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0)
  return drawn
}

describe('course certificate', () => {
  beforeEach(() => {
    fullName = null
    metadata = {}
  })

  it('prints the private full name, not the short public one', async () => {
    fullName = 'Leilani P.'
    metadata = { first_name: 'Leilani', last_name: 'Park' }
    const lines = (await certificateLines()).map((line) => line.text)
    expect(lines).toContain('Leilani Park')
    expect(lines).not.toContain('Leilani P.')
  })

  it('prints the name saved on the profile instead of the email name', async () => {
    fullName = ' Leilani Park '
    const lines = (await certificateLines()).map((line) => line.text)
    expect(lines).toContain('Leilani Park')
    expect(lines).not.toContain('student27')
  })

  it('prints Hawaiian names in the embedded font', async () => {
    // Typed with combining marks, as some keyboards do.
    fullName = 'Kāneʻohe'.normalize('NFD')
    expect(await certificateLines()).toContainEqual({
      text: 'Kāneʻohe',
      font: 'LiberationSans',
    })
  })

  it('falls back to the email name when no name is saved', async () => {
    const lines = (await certificateLines()).map((line) => line.text)
    expect(lines).toContain('student27')
  })

  it('has no charity line', async () => {
    const lines = (await certificateLines()).map((line) => line.text)
    expect(lines.join(' ')).not.toContain('of every purchase')
  })
})
