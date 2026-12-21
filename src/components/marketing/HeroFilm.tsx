'use client'

import { Button } from '@/components/ui/button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

/** the silent hero film (rendered from brand/hero in the CAD repo); it loops */
export const HERO_FILM = {
  mp4: '/videos/hero/starterspark-hero-1080p.mp4',
  webm: '/videos/hero/starterspark-hero-1080p.webm',
  poster: '/videos/hero/starterspark-hero-1080p-poster.jpg',
}

interface HeroFilmProps {
  headline: string
  ctaPrimary: string
  ctaSecondary: string
}

/**
 * The homepage hero: a silent film of the kits loops on white, with the headline and buttons below it.
 * Reduced motion shows the poster still instead.
 */
export function HeroFilm({
  headline,
  ctaPrimary,
  ctaSecondary,
}: HeroFilmProps) {
  const reduced = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const v = videoRef.current
    if (!v) return
    if (reduced) {
      v.pause()
      return
    }
    // autoplay can be refused (low power mode); the poster stays up then
    v.play().catch(() => undefined)
  }, [reduced])

  return (
    <section aria-label="StarterSpark" className="bg-white">
      <div className="relative h-[min(56.25vw,calc(100svh-15rem))] min-h-[14rem] w-full overflow-hidden bg-white">
        <video
          ref={videoRef}
          className="absolute inset-0 h-full w-full object-cover"
          poster={HERO_FILM.poster}
          muted
          loop
          playsInline
          autoPlay={!reduced}
          preload="auto"
          disablePictureInPicture
          aria-hidden="true"
        >
          <source src={HERO_FILM.webm} type='video/webm; codecs="vp9"' />
          <source src={HERO_FILM.mp4} type="video/mp4" />
        </video>
        {/* a white feather on every edge, so kits cropped by the frame fade into the page instead of being cut off */}
        <div
          className="pointer-events-none absolute inset-0 [background:linear-gradient(to_bottom,#fff,transparent_12%,transparent_82%,#fff),linear-gradient(to_right,#fff,transparent_7%,transparent_93%,#fff)]"
          aria-hidden="true"
        />
      </div>
      <div className="flex flex-col items-center px-6 pb-14 pt-6 text-center sm:pt-8">
        <h1 className="max-w-4xl text-balance font-sans text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
          {headline}
        </h1>
        <div className="mt-8 flex w-full flex-col gap-4 sm:w-auto sm:flex-row">
          <Button
            asChild
            size="lg"
            className="h-auto min-h-[3.5rem] w-full rounded-none bg-cyan-700 px-8 py-3 font-mono tracking-wider text-white shadow-sm hover:bg-cyan-600 sm:w-auto"
          >
            <Link href="/shop">{ctaPrimary}</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            size="lg"
            className="h-auto min-h-[3.5rem] w-full rounded-none border-slate-200 px-8 py-3 font-mono tracking-wider text-slate-600 shadow-sm hover:border-cyan-700 hover:text-cyan-700 sm:w-auto"
          >
            <Link href="/learn">{ctaSecondary}</Link>
          </Button>
        </div>
      </div>
    </section>
  )
}
