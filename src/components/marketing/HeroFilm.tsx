'use client'

import { Button } from '@/components/ui/button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

/** the silent hero film (rendered from brand/hero in the CAD repo); it loops */
export const HERO_FILM = {
  mp4: '/videos/hero/starterspark-hero-1080p.mp4',
  webm: '/videos/hero/starterspark-hero-1080p.webm',
  poster: '/videos/hero/starterspark-hero-1080p-poster.jpg',
}

/** classes for a piece of the hero copy that fades up into place */
function fadeUp(visible: boolean, delay?: string) {
  return cn(
    'transition-[opacity,transform] duration-1000 ease-out motion-reduce:transition-none',
    visible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
    visible && delay,
  )
}

/** "Smart kits. Zero stress." -> ["Smart kits.", "Zero stress."]: the second sentence comes up a second later */
function splitHeadline(headline: string): [string, string] {
  const m = /^(.+?[.!?])\s+(.+)$/.exec(headline)
  return m ? [m[1], m[2]] : [headline, '']
}

interface HeroFilmProps {
  headline: string
  ctaPrimary: string
  ctaSecondary: string
}

/**
 * The homepage hero: a silent film of the kits loops on white, with the headline fading up below it after two seconds or on the first
 * scroll (its second sentence and the buttons a second later).
 * Reduced motion shows the poster still instead.
 */
export function HeroFilm({
  headline,
  ctaPrimary,
  ctaSecondary,
}: HeroFilmProps) {
  const reduced = useReducedMotion()
  const videoRef = useRef<HTMLVideoElement>(null)
  // the headline and buttons fade up after the film has played for two seconds, or as soon as the visitor scrolls
  const [shown, setShown] = useState(false)
  const visible = shown || reduced
  const [first, rest] = splitHeadline(headline)

  useEffect(() => {
    if (reduced) return
    const show = () => setShown(true)
    const id = window.setTimeout(show, 2000)
    window.addEventListener('scroll', show, { once: true, passive: true })
    return () => {
      window.clearTimeout(id)
      window.removeEventListener('scroll', show)
    }
  }, [reduced])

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
        {/* a white feather along the bottom, so the film fades into the page */}
        <div
          className="pointer-events-none absolute inset-0 [background:linear-gradient(to_bottom,transparent_72%,#fff)]"
          aria-hidden="true"
        />
      </div>
      <div className="flex flex-col items-center px-6 pb-14 pt-6 text-center sm:pt-8">
        <h1 className="max-w-4xl text-balance font-sans text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
          <span className={cn('inline-block', fadeUp(visible))}>{first}</span>
          {rest && (
            <>
              {' '}
              <span
                className={cn('inline-block', fadeUp(visible, 'delay-1000'))}
              >
                {rest}
              </span>
            </>
          )}
        </h1>
        <div
          className={cn(
            'mt-8 flex w-full flex-col gap-4 sm:w-auto sm:flex-row',
            fadeUp(visible, rest ? 'delay-1000' : undefined),
          )}
        >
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
