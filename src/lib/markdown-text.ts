/**
 * Plain text from a short Markdown string (product descriptions), for places
 * that can't show formatting: meta tags, structured data, small cards.
 */
export function stripMarkdown(markdown: string | null | undefined): string {
  if (!markdown) return ''
  return markdown
    .replaceAll(/!\[([^\]]*)\]\([^)]*\)/g, '$1') // images
    .replaceAll(/\[([^\]]+)\]\([^)]*\)/g, '$1') // links
    .replaceAll(/`([^`]*)`/g, '$1') // inline code
    .replaceAll(/(\*\*|__)(.+?)\1/g, '$2') // bold
    .replaceAll(/(^|[^\w*])[*_](\S(?:[^*_\n]*\S)?)[*_](?=[^\w*]|$)/g, '$1$2') // italic
    .replaceAll(/^\s{0,3}#{1,6}\s+/gm, '') // headings
    .replaceAll(/^\s{0,3}>\s?/gm, '') // quotes
    .replaceAll(/^\s*(?:[-*+]|\d+\.)\s+/gm, '') // list markers
    .replaceAll(/\s+/g, ' ')
    .trim()
}

/**
 * Markdown treats a single line break as a space. Shop descriptions are
 * typed in a plain text box, so keep each typed line break as a real one.
 */
export function keepLineBreaks(markdown: string): string {
  return markdown.replaceAll(/([^\n])\n(?=[^\n])/g, '$1  \n')
}
