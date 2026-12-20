'use client'

import { Button } from '@/components/ui/button'
import { useReducedMotion } from '@/hooks/use-reduced-motion'
import { cn } from '@/lib/utils'
import localFont from 'next/font/local'
import Link from 'next/link'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { MARK } from './hero/brand-mark'
import {
  BEATS,
  FILM,
  drawReveal,
  initMark,
  type RevealElements,
  type RevealLayout,
} from './hero/reveal'

// the STARTERSPARK lettering of the logo
const wordmarkFont = localFont({
  src: './hero/fonts/BarlowSemiCondensed-700.woff2',
  weight: '700',
  display: 'swap',
})

/** the silent hero film: a landscape cut, and an optional portrait cut for tall screens */
export const HERO_FILM = {
  landscape: {
    mp4: '/videos/hero/starterspark-hero-1080p.mp4',
    webm: '/videos/hero/starterspark-hero-1080p.webm',
  },
  portrait: null as null | { mp4: string; webm?: string },
  poster: '/videos/hero/starterspark-hero-1080p-poster.jpg',
}

const WORD = 'STARTERSPARK'
const useIsoLayoutEffect =
  typeof window === 'undefined' ? useEffect : useLayoutEffect

interface RevealState {
  els: Partial<RevealElements>
  layout: RevealLayout
  progress: number
  reduced: boolean
}

function redraw(state: RevealState) {
  const e = state.els as RevealElements
  if (!e.film || !e.mark) return
  drawReveal(e, state.layout, state.reduced ? 1 : state.progress)
}

interface HeroFilmProps {
  headline: string
  ctaPrimary: string
  ctaSecondary: string
}

/**
 * The homepage hero: a silent film of the kits plays on its own on a white stage, and near its end the film folds
 * into the logo, which draws itself; then the wordmark, the headline and the buttons come up. No scrolling needed.
 */
export function HeroFilm({
  headline,
  ctaPrimary,
  ctaSecondary,
}: HeroFilmProps) {
  const reduced = useReducedMotion()
  const stageRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const state = useRef<RevealState>({
    els: { letters: [] },
    layout: {
      w: 0,
      h: 0,
      slot: { cx: 0, cy: 0, r: 1 },
      fit: 'cover',
      aspect: 16 / 9,
    },
    progress: 0,
    reduced,
  })

  const ref =
    <K extends keyof RevealElements>(key: K) =>
    (node: RevealElements[K] | null) => {
      if (node) state.current.els[key] = node
    }

  useEffect(() => {
    state.current.reduced = reduced
    redraw(state.current)
  }, [reduced])

  // measure the stage and the badge's slot in the lockup
  useIsoLayoutEffect(() => {
    const stage = stageRef.current
    const st = state.current
    const e = st.els as RevealElements
    if (!stage || !e.slot) return
    initMark(e)
    const measure = () => {
      const s = stage.getBoundingClientRect()
      const b = e.slot.getBoundingClientRect()
      const v = videoRef.current
      st.layout = {
        fit:
          v && getComputedStyle(v).objectFit === 'contain'
            ? 'contain'
            : 'cover',
        aspect: v?.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9,
        w: s.width,
        h: s.height,
        slot: {
          cx: b.left - s.left + b.width / 2,
          cy: b.top - s.top + b.height / 2,
          r: b.height / 2,
        },
      }
      e.svg.setAttribute(
        'viewBox',
        `0 0 ${s.width.toFixed(1)} ${s.height.toFixed(1)}`,
      )
      redraw(st)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(stage)
    ro.observe(e.slot)
    void document.fonts?.ready.then(measure)
    const v = videoRef.current
    v?.addEventListener('loadedmetadata', measure)
    return () => {
      ro.disconnect()
      v?.removeEventListener('loadedmetadata', measure)
    }
  }, [])

  // play the film, then run the reveal on its own clock once the film reaches FILM.foldAt
  useEffect(() => {
    const v = videoRef.current
    const st = state.current
    if (!v || reduced) return
    const tall =
      HERO_FILM.portrait && window.matchMedia('(max-aspect-ratio: 4/5)').matches
    const cut =
      tall && HERO_FILM.portrait ? HERO_FILM.portrait : HERO_FILM.landscape
    const canWebm = cut.webm && v.canPlayType('video/webm; codecs="vp9"') !== ''
    v.src = canWebm && cut.webm ? cut.webm : cut.mp4

    let raf = 0
    let revealStart = -1 // performance.now() when p = 0
    let fallback = 0
    const startReveal = (offsetSeconds: number) => {
      if (revealStart < 0)
        revealStart = performance.now() - offsetSeconds * 1000
    }
    const tick = (now: number) => {
      if (revealStart < 0 && !v.paused && v.currentTime >= FILM.foldAt) {
        startReveal(v.currentTime - FILM.foldAt)
      }
      if (revealStart >= 0) {
        st.progress = Math.min(1, (now - revealStart) / (FILM.reveal * 1000))
        redraw(st)
        if (st.progress > BEATS.filmHidden && !v.paused) v.pause()
        if (st.progress >= 1) return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // without the film (autoplay refused, e.g. low power mode, or a load error) the hero shows a still from the
    // film for a moment, then reveals the brand
    const noFilm = () => {
      if (!v.poster) v.poster = HERO_FILM.poster
      window.clearTimeout(fallback)
      fallback = window.setTimeout(() => startReveal(0), 1500)
    }
    const onEnded = () => startReveal(FILM.duration - FILM.foldAt)
    v.addEventListener('error', noFilm)
    v.addEventListener('ended', onEnded)
    v.play().catch(noFilm)
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(fallback)
      v.removeEventListener('error', noFilm)
      v.removeEventListener('ended', onEnded)
    }
  }, [reduced])

  return (
    <section
      aria-label="StarterSpark"
      className="relative h-[calc(100svh-4rem)] min-h-[32rem] bg-white"
    >
      <div ref={stageRef} className="absolute inset-0 overflow-hidden bg-white">
        {/* the film */}
        <div
          ref={ref('film')}
          className="absolute inset-0 motion-reduce:hidden"
          aria-hidden="true"
        >
          <video
            ref={(node) => {
              videoRef.current = node
              if (node) state.current.els.video = node
            }}
            className={cn(
              'absolute inset-0 h-full w-full object-cover will-change-transform',
              // without a portrait cut, tall screens show the whole landscape film: its white edges meet the page
              !HERO_FILM.portrait && 'portrait:object-contain',
            )}
            muted
            playsInline
            autoPlay
            preload="auto"
            disablePictureInPicture
          />
        </div>

        {/* the frame's edge as it folds, and the logo mark */}
        <svg
          ref={ref('svg')}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <polygon
            ref={ref('edge')}
            fill="none"
            stroke={MARK.teal}
            strokeLinejoin="miter"
            style={{ opacity: 0 }}
          />
          <g ref={ref('mark')} style={{ visibility: 'hidden' }}>
            <polygon ref={ref('face')} fill={MARK.face} />
            <polyline
              ref={ref('grey')}
              fill="none"
              stroke={MARK.grey}
              strokeWidth={MARK.gW}
              strokeLinejoin="miter"
              strokeMiterlimit={4}
            />
            <polyline
              ref={ref('s')}
              fill="none"
              stroke={MARK.ink}
              strokeWidth={MARK.sW}
              strokeLinejoin="miter"
              strokeMiterlimit={4}
            />
            <circle
              ref={ref('greyRing')}
              r={MARK.nodeR}
              fill="none"
              stroke={MARK.grey}
              strokeWidth={MARK.nodeW}
            />
            <circle ref={ref('greyHole')} r={MARK.holeR} fill={MARK.hole} />
            <circle
              ref={ref('sRing')}
              r={MARK.nodeR}
              fill="none"
              stroke={MARK.teal}
              strokeWidth={MARK.nodeW}
            />
            <circle ref={ref('sHole')} r={MARK.holeR} fill={MARK.hole} />
            <polygon
              ref={ref('rim')}
              fill="none"
              stroke={MARK.teal}
              strokeWidth={MARK.rimW}
              strokeLinejoin="miter"
            />
          </g>
        </svg>

        {/* the lockup: badge slot + wordmark, headline, buttons */}
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center [--r:clamp(24px,4.2vw,58px)]">
          <div className="flex items-center">
            <span
              ref={ref('slot')}
              className="block shrink-0 h-[calc(var(--r)*2)] w-[calc(var(--r)*1.7321)]"
              aria-hidden="true"
            />
            <span
              className={cn(
                wordmarkFont.className,
                'ml-[calc(var(--r)*0.74)] block overflow-hidden whitespace-nowrap py-[0.12em] text-[calc(var(--r)*1.4)] leading-none tracking-[-0.006em] -translate-y-[calc(var(--r)*0.07)]',
              )}
              aria-label="StarterSpark"
              role="img"
            >
              {[...WORD].map((ch, i) => (
                <span
                  key={i}
                  ref={(node) => {
                    if (node)
                      (state.current.els.letters as HTMLElement[])[i] = node
                  }}
                  className="inline-block"
                  style={{ color: i < 7 ? '#12122A' : '#1E728A', opacity: 0 }}
                  aria-hidden="true"
                >
                  {ch}
                </span>
              ))}
            </span>
          </div>
          <h1
            ref={ref('headline')}
            className="mt-[calc(var(--r)*1.1)] max-w-4xl text-balance font-sans text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl"
            style={{ opacity: 0 }}
          >
            {headline}
          </h1>
          <div
            ref={ref('actions')}
            className="mt-10 flex w-full flex-col gap-4 sm:w-auto sm:flex-row"
            style={{ opacity: 0 }}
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
      </div>
    </section>
  )
}
