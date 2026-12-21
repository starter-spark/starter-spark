import ReactMarkdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { keepLineBreaks } from '@/lib/markdown-text'
import { safeMarkdownUrlTransform } from '@/lib/safe-url'
import { cn } from '@/lib/utils'

const components: Components = {
  p: ({ children }) => <p className="mb-4 last:mb-0">{children}</p>,
  strong: ({ children }) => (
    <strong className="font-semibold text-slate-900">{children}</strong>
  ),
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ href, children }) => (
    <a
      href={href}
      className="text-cyan-700 underline-offset-2 hover:underline"
      target={href?.startsWith('http') ? '_blank' : undefined}
      rel={href?.startsWith('http') ? 'noopener noreferrer' : undefined}
    >
      {children}
    </a>
  ),
  ul: ({ children }) => (
    <ul className="mb-4 list-disc space-y-1 pl-6 last:mb-0">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-4 list-decimal space-y-1 pl-6 last:mb-0">{children}</ol>
  ),
  // Keep headings modest inside a product description
  h1: ({ children }) => (
    <p className="mb-2 font-semibold text-slate-900">{children}</p>
  ),
  h2: ({ children }) => (
    <p className="mb-2 font-semibold text-slate-900">{children}</p>
  ),
  h3: ({ children }) => (
    <p className="mb-2 font-semibold text-slate-900">{children}</p>
  ),
  img: () => null,
}

/**
 * A product description written in Markdown: **bold**, *italic*, links,
 * lists, and line breaks as typed.
 */
export function ProductDescription({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  return (
    <div className={cn('text-lg leading-relaxed text-slate-600', className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={safeMarkdownUrlTransform}
        components={components}
        skipHtml
      >
        {keepLineBreaks(text)}
      </ReactMarkdown>
    </div>
  )
}
