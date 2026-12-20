/**
 * Filament colour options for kits with 3D-printed parts.
 *
 * Admins edit them in /admin/products with the Filament Colors editor, which
 * saves a list under specs.filamentColors:
 *   [{ "name": "Midnight", "colors": ["#1f2f6b"], "inStock": true },
 *    { "name": "Flamingo", "colors": ["#ff5fa2", "#ffb36b"], "inStock": false }]
 * One colour is a solid dot; two to four make a gradient dot. Out-of-stock
 * colours still show, crossed out, but can't be picked or bought.
 *
 * Older products may still use the plain text specs "Filament Colors"
 * ("Black, Blue Grey") and "Out of Stock Colors"; those keep working.
 */

export const FILAMENT_COLORS_KEY = 'filamentColors'
export const FILAMENT_COLORS_SPEC_KEY = 'Filament Colors'
export const OUT_OF_STOCK_COLORS_SPEC_KEY = 'Out of Stock Colors'

export const MAX_FILAMENT_COLORS = 24
export const MAX_SWATCH_STOPS = 4
export const MAX_COLOR_NAME_LENGTH = 40

/** What admins store: a name, 1-4 hex colours and whether it's in stock. */
export interface FilamentColorEntry {
  name: string
  colors: string[]
  inStock: boolean
}

/** What the shop renders: `swatch` is a ready-made CSS background value. */
export interface FilamentColor {
  name: string
  swatch: string
  inStock: boolean
}

// Dot colours for the old text format, matched by name; others fall back to grey.
const KNOWN_SWATCHES: Record<string, string> = {
  black: '#1f1f23',
  'blue grey': '#6b8ba4',
  'dark blue': '#1f2f6b',
  white: '#f8fafc',
  grey: '#94a3b8',
}

export const FALLBACK_SWATCH = '#cbd5e1'
const HEX_RE = /^#[0-9a-f]{6}$/i

function normalizeColorName(name: string) {
  return name.trim().replace(/\s+/g, ' ')
}

/** True for a 6-digit hex colour such as "#1f2f6b". */
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_RE.test(value)
}

/**
 * CSS background for a dot. Built only from validated hex colours, so
 * nothing an admin types is ever passed to CSS as-is.
 */
export function swatchBackground(colors: readonly string[]): string {
  const valid = colors.filter(isHexColor).map((c) => c.toLowerCase())
  if (valid.length === 0) return FALLBACK_SWATCH
  if (valid.length === 1) return valid[0]
  const last = valid.length - 1
  const stops = valid.map((c, i) => `${c} ${Math.round((i / last) * 100)}%`)
  return `linear-gradient(135deg, ${stops.join(', ')})`
}

/**
 * Cleans a list of entries from the admin form or the database: trims names,
 * drops blank or duplicate names and invalid colours, caps the sizes.
 */
export function sanitizeFilamentColors(raw: unknown): FilamentColorEntry[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const entries: FilamentColorEntry[] = []
  for (const item of raw) {
    if (entries.length >= MAX_FILAMENT_COLORS) break
    if (!item || typeof item !== 'object') continue
    const record = item as Record<string, unknown>
    const name =
      typeof record.name === 'string' ? normalizeColorName(record.name) : ''
    const key = name.toLowerCase()
    if (!name || name.length > MAX_COLOR_NAME_LENGTH || seen.has(key)) continue
    const colors = (Array.isArray(record.colors) ? record.colors : [])
      .filter(isHexColor)
      .map((c) => c.toLowerCase())
      .slice(0, MAX_SWATCH_STOPS)
    if (colors.length === 0) continue
    seen.add(key)
    entries.push({ name, colors, inStock: record.inStock !== false })
  }
  return entries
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

/**
 * The product's colours as editable entries: the saved list if there is one,
 * otherwise converted from the old text specs.
 */
export function getFilamentColorEntries(specs: unknown): FilamentColorEntry[] {
  if (!specs || typeof specs !== 'object' || Array.isArray(specs)) return []
  const record = specs as Record<string, unknown>
  if (Array.isArray(record[FILAMENT_COLORS_KEY])) {
    return sanitizeFilamentColors(record[FILAMENT_COLORS_KEY])
  }
  const outOfStock = new Set(
    parseColorList(record[OUT_OF_STOCK_COLORS_SPEC_KEY]).map((n) =>
      n.toLowerCase(),
    ),
  )
  return parseColorList(record[FILAMENT_COLORS_SPEC_KEY]).map((name) => {
    const key = name.toLowerCase()
    return {
      name,
      colors: [KNOWN_SWATCHES[key] ?? FALLBACK_SWATCH],
      inStock: !outOfStock.has(key),
    }
  })
}

/** The product's colours ready for the shop's picker (empty if none). */
export function getFilamentColors(specs: unknown): FilamentColor[] {
  return getFilamentColorEntries(specs).map((entry) => ({
    name: entry.name,
    swatch: swatchBackground(entry.colors),
    inStock: entry.inStock,
  }))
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
    )?.name ?? null
  )
}
