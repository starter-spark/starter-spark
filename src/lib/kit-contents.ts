export interface IncludedItem {
  quantity: number
  name: string
  description: string
}

// Keys in products.specs edited by the Kit Contents card in /admin/products
export const INCLUDED_ITEMS_KEY = 'includedItems'
export const LEARNING_OUTCOMES_KEY = 'learningOutcomes'

export const MAX_INCLUDED_ITEMS = 60
export const MAX_LEARNING_OUTCOMES = 12
const MAX_NAME_LENGTH = 80
const MAX_TEXT_LENGTH = 200
const MAX_QUANTITY = 999

/** Valid "What's Included" rows: named, with a whole quantity of 1 or more. */
export function sanitizeIncludedItems(value: unknown): IncludedItem[] {
  if (!Array.isArray(value)) return []
  const rows: IncludedItem[] = []
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') continue
    const row = raw as Record<string, unknown>
    const name =
      typeof row.name === 'string'
        ? row.name.trim().slice(0, MAX_NAME_LENGTH)
        : ''
    if (!name) continue
    const qty = Math.round(Number(row.quantity))
    const quantity = Number.isFinite(qty)
      ? Math.min(Math.max(qty, 1), MAX_QUANTITY)
      : 1
    const description =
      typeof row.description === 'string'
        ? row.description.trim().slice(0, MAX_TEXT_LENGTH)
        : ''
    rows.push({ quantity, name, description })
    if (rows.length >= MAX_INCLUDED_ITEMS) break
  }
  return rows
}

/** Non-empty "What You'll Learn" lines. */
export function sanitizeLearningOutcomes(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((line): line is string => typeof line === 'string')
    .map((line) => line.trim().slice(0, MAX_TEXT_LENGTH))
    .filter(Boolean)
    .slice(0, MAX_LEARNING_OUTCOMES)
}
