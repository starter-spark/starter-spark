import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import { type NextRequest } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'

// OG Image dimensions
const size = {
  width: 1200,
  height: 630,
}

function getAllowedImageHosts(): Set<string> {
  const allowed = new Set<string>(['images.unsplash.com'])

  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  if (supabaseUrl) {
    try {
      allowed.add(new URL(supabaseUrl).hostname)
    } catch {
      // Ignore invalid env.
    }
  }

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_BRANCH_URL
      ? `https://${process.env.VERCEL_BRANCH_URL}`
      : null) ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null)

  if (siteUrl) {
    try {
      allowed.add(new URL(siteUrl).hostname)
    } catch {
      // Ignore invalid env.
    }
  }

  return allowed
}

function sanitizeOgImageUrl(value: string | null): string | null {
  if (!value) return null
  if (value.length > 2048) return null

  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_BRANCH_URL
      ? `https://${process.env.VERCEL_BRANCH_URL}`
      : null) ||
    (process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000')

  let url: URL
  try {
    url = value.startsWith('/') ? new URL(value, siteUrl) : new URL(value)
  } catch {
    return null
  }

  const isLocalDev =
    process.env.NODE_ENV !== 'production' &&
    (url.hostname === 'localhost' || url.hostname === '127.0.0.1')

  if (url.protocol !== 'https:' && !(isLocalDev && url.protocol === 'http:')) {
    return null
  }

  const allowedHosts = getAllowedImageHosts()
  if (!allowedHosts.has(url.hostname)) return null

  return url.toString()
}

// Fonts and logo ship with the site, so a card never depends on another server.
const FONT_DIR = 'src/app/api/og/fonts'

async function loadAssets() {
  const [regular, bold, logo] = await Promise.all([
    readFile(join(process.cwd(), FONT_DIR, 'Geist-Regular.ttf')),
    readFile(join(process.cwd(), FONT_DIR, 'Geist-Bold.ttf')),
    readFile(join(process.cwd(), 'public/logo-mark.png')),
  ])
  return {
    regular,
    bold,
    logo: `data:image/png;base64,${logo.toString('base64')}`,
  }
}

// Cut at a word so a long description never ends mid-word.
function shorten(text: string, max: number): string {
  if (text.length <= max) return text
  return `${text.slice(0, max).replace(/\W+\w*$/, '')}...`
}

function titleSize(title: string, hasImage: boolean): number {
  if (title.length > 70) return hasImage ? 44 : 60
  if (title.length > 32) return hasImage ? 56 : 76
  return hasImage ? 72 : 96
}

export async function GET(request: NextRequest) {
  const rateLimitResponse = await rateLimit(request, 'ogImage')
  if (rateLimitResponse) return rateLimitResponse

  const { searchParams } = request.nextUrl
  const title = (searchParams.get('title') || 'StarterSpark').slice(0, 140)
  const subtitle = (searchParams.get('subtitle') || '').slice(0, 240)
  const imageUrl = sanitizeOgImageUrl(searchParams.get('image')) // Optional product/event image

  try {
    const { regular, bold, logo } = await loadAssets()

    return new ImageResponse(
      <div
        style={{
          height: '100%',
          width: '100%',
          display: 'flex',
          backgroundColor: 'white',
          color: '#0B1B3A',
          fontFamily: 'Geist',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            flex: 1,
            padding: '56px 48px 60px 64px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={logo} alt="" width={84} height={84} />
            <span
              style={{
                marginLeft: '16px',
                fontSize: '42px',
                fontWeight: 700,
                letterSpacing: '-0.02em',
              }}
            >
              StarterSpark
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'flex',
                fontSize: `${titleSize(title, Boolean(imageUrl))}px`,
                fontWeight: 700,
                letterSpacing: '-0.04em',
                lineHeight: 1.05,
              }}
            >
              {title}
            </div>
            {/* The product photo says more than a description at phone size */}
            {subtitle && !imageUrl && (
              <div
                style={{
                  display: 'flex',
                  marginTop: '24px',
                  fontSize: '34px',
                  lineHeight: 1.35,
                  color: '#475569',
                }}
              >
                {shorten(subtitle, 120)}
              </div>
            )}
          </div>
        </div>

        {imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            width={630}
            height={630}
            style={{ objectFit: 'cover' }}
          />
        )}
      </div>,
      {
        ...size,
        fonts: [
          { name: 'Geist', data: regular, style: 'normal', weight: 400 },
          { name: 'Geist', data: bold, style: 'normal', weight: 700 },
        ],
      },
    )
  } catch {
    return new Response('Failed to generate OG image', { status: 500 })
  }
}
