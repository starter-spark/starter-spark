/**
 * Filament colour options for kits with 3D-printed parts.
 *
 * Admins set them per product as a plain spec, so they stay editable in
 * /admin/products: key "Filament Colors", value "Black, Blue Grey".
 * Colours that are temporarily out go in "Out of Stock Colors", same format:
 * they still show, crossed out, but can't be picked or bought.
 */

export const FILAMENT_COLORS_SPEC_KEY = 'Filament Colors'
export const OUT_OF_STOCK_COLORS_SPEC_KEY = 'Out of Stock Colors'

export interface FilamentColor {
  name: string
  hex: string
  inStock: boolean
}

// Swatch colours for known filaments; unknown names fall back to grey.
const KNOWN_SWATCHES: Record<string, string> = {
  black: '#1f1f23',
  'blue grey': '#6b8ba4',
  'dark blue': '#1f2f6b',
  white: '#f8fafc',
  grey: '#94a3b8',
}

const FALLBACK_SWATCH = '#cbd5e1'
const MAX_COLOR_NAME_LENGTH = 40

function normalizeColorName(name: string) {
  return name.trim().replace(/\s+/g, ' ')
}

function parseColorList(raw: unknown): string[] {
  if (typeof raw !== 'string') return []
  const seen = new Set<string>()
  const names: string[] = []
  for (const part of raw.split(',')) {
    const name = normalizeColorName(part)
    const key = name.toLowerCase()
    if (!name || name.length > MAX_COLOR_NAME_LENGTH || seen.has(key)) continue
    seen.add(key)
    names.push(name)
  }
  return names
}

/** Parses the product's "Filament Colors" spec into swatches (empty if unset). */
export function getFilamentColors(specs: unknown): FilamentColor[] {
  if (!specs || typeof specs !== 'object' || Array.isArray(specs)) return []
  const record = specs as Record<string, unknown>
  const outOfStock = new Set(
    parseColorList(record[OUT_OF_STOCK_COLORS_SPEC_KEY]).map((n) =>
      n.toLowerCase(),
    ),
  )
  return parseColorList(record[FILAMENT_COLORS_SPEC_KEY]).map((name) => {
    const key = name.toLowerCase()
    return {
      name,
      hex: KNOWN_SWATCHES[key] ?? FALLBACK_SWATCH,
      inStock: !outOfStock.has(key),
    }
  })
}

/** Returns the product's canonical spelling of `color`, or null if it isn't offered or is out of stock. */
export function matchFilamentColor(
  specs: unknown,
  color: string,
): string | null {
  const wanted = normalizeColorName(color).toLowerCase()
  return (
    getFilamentColors(specs).find(
      (c) => c.inStock && c.name.toLowerCase() === wanted,
    )
      ?.name ?? null
  )
}
