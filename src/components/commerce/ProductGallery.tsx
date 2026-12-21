'use client'

import { Button } from '@/components/ui/button'
import {
  Box,
  ChevronLeft,
  ChevronRight,
  ImageIcon,
  Play,
  Volume2,
  VolumeX,
  ZoomIn,
} from 'lucide-react'
import dynamic from 'next/dynamic'
import Image from 'next/image'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ProductImage, ThumbnailImage } from '@/components/ui/optimized-image'
import { cn } from '@/lib/utils'
import { ProductImageLightbox } from '@/components/commerce/ProductImageLightbox'

// Lazy load the 3D component
const ProductViewer3D = dynamic(() => import('./ProductViewer3D'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-slate-50" />,
})

interface ProductGalleryProps {
  images?: string[]
  modelPath?: string
  modelPreviewUrl?: string // Preview image shown while 3D model loads
  videoUrl?: string
  productName: string
}

const navButtonBaseClass =
  'absolute top-1/2 -translate-y-1/2 z-20 bg-white/90 hover:bg-white border border-slate-200 shadow-sm text-slate-800 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity'
const thumbBaseClass =
  'shrink-0 size-20 rounded border overflow-hidden transition-all cursor-pointer'
const thumbActiveClass = 'border-cyan-700 ring-2 ring-cyan-700/20'
const thumbInactiveClass = 'border-slate-200 hover:border-slate-300'
const AUTO_ROTATE_MS = 10_000
const SLIDE_MS = 600
const SLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'

// An image index, or the video
type SlideKey = number | 'video'

function ImageFallback({ label }: { label: string }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50">
      <div className="w-24 h-24 mb-4 rounded-full bg-slate-200 flex items-center justify-center">
        <ImageIcon className="w-12 h-12 text-slate-600" aria-hidden="true" />
      </div>
      <p className="text-slate-600 font-mono text-sm">{label}</p>
    </div>
  )
}

export function ProductGallery({
  images = [],
  modelPath,
  modelPreviewUrl,
  videoUrl,
  productName,
}: ProductGalleryProps) {
  const [view, setView] = useState<'3d' | 'video' | 'images'>(
    modelPath && images.length === 0 ? '3d' : 'images',
  )
  const [selectedImage, setSelectedImage] = useState(0)
  const [lightboxOpen, setLightboxOpen] = useState(false)
  // Photos advance on their own until the shopper picks something
  const [autoRotate, setAutoRotate] = useState(true)
  const [videoMuted, setVideoMuted] = useState(true)
  const videoRef = useRef<HTMLVideoElement>(null)

  const hasImages = images.length > 0
  const imageCount = images.length
  const displayImageIndex = useMemo(() => {
    if (!hasImages) return 0
    return ((selectedImage % imageCount) + imageCount) % imageCount
  }, [hasImages, imageCount, selectedImage])
  const displayImageSrc = useMemo(() => {
    if (!hasImages) return null
    return images.at(displayImageIndex) ?? images.at(0) ?? null
  }, [displayImageIndex, hasImages, images])

  // Rotation order: each photo, then the video, then back to the first photo
  const slideCount = imageCount + (videoUrl ? 1 : 0)
  const rotating = autoRotate && !lightboxOpen && slideCount > 1

  const advance = useCallback(() => {
    if (view === 'video') {
      if (hasImages) {
        setSelectedImage(0)
        setView('images')
      }
      return
    }
    if (displayImageIndex < imageCount - 1) {
      setSelectedImage(displayImageIndex + 1)
    } else if (videoUrl) {
      setView('video')
    } else {
      setSelectedImage(0)
    }
  }, [displayImageIndex, hasImages, imageCount, videoUrl, view])

  // Photos stay up for 10 seconds
  useEffect(() => {
    if (!rotating || view !== 'images') return
    const timer = setTimeout(advance, AUTO_ROTATE_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [advance, rotating, view])

  // The video moves on when it ends. If the browser blocks autoplay,
  // treat it like a photo instead.
  useEffect(() => {
    if (!rotating || view !== 'video') return
    const video = videoRef.current
    if (!video) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    video.play().catch(() => {
      if (!cancelled) timer = setTimeout(advance, AUTO_ROTATE_MS)
    })
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [advance, rotating, view])

  // Keep the old slide on screen while it slides out and the new one slides in
  const currentKey: SlideKey | null =
    view === 'video' && videoUrl
      ? 'video'
      : view === 'images' && displayImageSrc
        ? displayImageIndex
        : null
  const [shownKey, setShownKey] = useState<SlideKey | null>(currentKey)
  const [prevKey, setPrevKey] = useState<SlideKey | null>(null)
  // 1 slides left (next), -1 slides right (previous)
  const [direction, setDirection] = useState<1 | -1>(1)
  const slideOrder = (key: SlideKey) => (key === 'video' ? imageCount : key)
  if (currentKey !== shownKey) {
    if (currentKey !== null && shownKey !== null) {
      const from = slideOrder(shownKey)
      const to = slideOrder(currentKey)
      const last = slideCount - 1
      // Wrapping from the last slide to the first still moves forward
      const forward =
        from === last && to === 0
          ? true
          : from === 0 && to === last
            ? false
            : to > from
      setDirection(forward ? 1 : -1)
    }
    setPrevKey(shownKey)
    setShownKey(currentKey)
  }
  useEffect(() => {
    if (prevKey === null) return
    const timer = setTimeout(() => {
      setPrevKey(null)
    }, SLIDE_MS)
    return () => {
      clearTimeout(timer)
    }
  }, [prevKey, currentKey])
  const layerKeys = [prevKey, currentKey]
    .filter(
      (key, i, all): key is SlideKey => key !== null && all.indexOf(key) === i,
    )
    .sort((a, b) => slideOrder(a) - slideOrder(b))

  const handleShowView = useCallback((next: '3d' | 'video') => {
    setAutoRotate(false)
    setView(next)
  }, [])

  const handleToggleMute = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    video.muted = !video.muted
    if (!video.muted && video.paused) void video.play()
  }, [])

  // Handle image selection from thumbnail
  const handleSelectImage = useCallback((idx: number) => {
    setAutoRotate(false)
    setSelectedImage(idx)
    setView('images')
  }, [])

  const handleHoverImage = useCallback(
    (idx: number) => {
      if (view !== 'images') return
      setSelectedImage(idx)
    },
    [view],
  )

  const handleOpenLightbox = useCallback(() => {
    if (!hasImages) return
    setAutoRotate(false)
    setView('images')
    setLightboxOpen(true)
  }, [hasImages])

  const handlePrevImage = useCallback(() => {
    if (!hasImages) return
    setAutoRotate(false)
    setView('images')
    setSelectedImage((idx) => (idx - 1 + images.length) % images.length)
  }, [hasImages, images.length])

  const handleNextImage = useCallback(() => {
    if (!hasImages) return
    setAutoRotate(false)
    setView('images')
    setSelectedImage((idx) => (idx + 1) % images.length)
  }, [hasImages, images.length])

  return (
    <div className="space-y-4">
      {/* Main Display (fixed 1:1 to prevent layout shift) */}
      <div className="relative aspect-square bg-white rounded border border-slate-200 shadow-sm overflow-hidden group">
        {/* Content */}
        {view === '3d' && modelPath ? (
          <ProductViewer3D modelPath={modelPath} />
        ) : currentKey !== null ? (
          layerKeys.map((key) => {
            const isCurrent = key === currentKey
            const imageSrc = key === 'video' ? null : images.at(key)
            return (
              <div
                key={key}
                className={cn(
                  'absolute inset-0 bg-white',
                  isCurrent ? 'z-10' : 'z-0 pointer-events-none',
                  isCurrent &&
                    prevKey !== null &&
                    cn(
                      'motion-safe:animate-in',
                      direction === 1
                        ? 'slide-in-from-right'
                        : 'slide-in-from-left',
                    ),
                  !isCurrent &&
                    cn(
                      'motion-safe:animate-out fill-mode-forwards',
                      direction === 1
                        ? 'slide-out-to-left'
                        : 'slide-out-to-right',
                    ),
                )}
                style={{
                  animationDuration: `${SLIDE_MS}ms`,
                  animationTimingFunction: SLIDE_EASE,
                }}
                aria-hidden={!isCurrent}
              >
                {key === 'video' ? (
                  <>
                    {/* White letterbox matches the video's own background */}
                    <video
                      key={videoUrl}
                      ref={videoRef}
                      src={videoUrl}
                      poster={modelPreviewUrl}
                      controls
                      autoPlay
                      muted
                      loop={!rotating}
                      playsInline
                      preload="metadata"
                      onLoadStart={() => {
                        setVideoMuted(true)
                      }}
                      onVolumeChange={(e) => {
                        setVideoMuted(e.currentTarget.muted)
                      }}
                      onEnded={() => {
                        if (rotating) advance()
                      }}
                      onError={() => {
                        if (rotating) advance()
                      }}
                      className="absolute inset-0 h-full w-full bg-white object-contain"
                    />
                    {isCurrent && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-lg"
                        onClick={handleToggleMute}
                        className="absolute top-3 right-3 z-20 rounded-full bg-black/60 text-white hover:bg-black/75 hover:text-white"
                        aria-label={
                          videoMuted ? 'Turn sound on' : 'Turn sound off'
                        }
                        aria-pressed={!videoMuted}
                      >
                        {videoMuted ? (
                          <VolumeX className="size-5" aria-hidden="true" />
                        ) : (
                          <Volume2 className="size-5" aria-hidden="true" />
                        )}
                      </Button>
                    )}
                  </>
                ) : imageSrc ? (
                  <button
                    type="button"
                    onClick={handleOpenLightbox}
                    tabIndex={isCurrent ? undefined : -1}
                    className="absolute inset-0 cursor-zoom-in"
                    aria-label="Open image viewer"
                  >
                    <div className="relative h-full w-full">
                      {/* Soft backdrop so letterboxing feels intentional */}
                      <Image
                        src={imageSrc}
                        alt=""
                        fill
                        sizes="(max-width: 1024px) 100vw, 60vw"
                        quality={20}
                        loading="lazy"
                        fetchPriority="low"
                        className="object-cover blur-2xl scale-110 opacity-25 pointer-events-none"
                        aria-hidden={true}
                      />
                      <div
                        className="absolute inset-0 bg-white/55"
                        aria-hidden="true"
                      />
                      <ProductImage
                        src={imageSrc}
                        alt={`${productName} - Image ${key + 1}`}
                        sizes="(max-width: 1024px) 100vw, 60vw"
                        quality={95}
                        wrapperClassName="absolute inset-0"
                        fallback={<ImageFallback label="Image unavailable" />}
                      />
                      <div
                        className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors"
                        aria-hidden="true"
                      />
                      <div
                        className="absolute bottom-3 right-3 rounded-full bg-black/60 text-white p-2 opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-hidden="true"
                      >
                        <ZoomIn className="size-4" aria-hidden="true" />
                      </div>
                    </div>
                  </button>
                ) : null}
              </div>
            )
          })
        ) : (
          <ImageFallback label={productName} />
        )}

        {/* Load the neighbouring photos early so they are ready to slide in */}
        {view !== '3d' && imageCount > 1 && (
          <div
            className="pointer-events-none invisible absolute inset-0 -z-10"
            aria-hidden="true"
          >
            {[
              ...new Set([
                (displayImageIndex + 1) % imageCount,
                (displayImageIndex - 1 + imageCount) % imageCount,
              ]),
            ].map((idx) => {
              const src = images.at(idx)
              return src ? (
                <ProductImage
                  key={src}
                  src={src}
                  alt=""
                  sizes="(max-width: 1024px) 100vw, 60vw"
                  quality={95}
                  loading="eager"
                  wrapperClassName="absolute inset-0"
                />
              ) : null
            })}
          </div>
        )}

        {/* On-page navigation (image view only) */}
        {view === 'images' && images.length > 1 && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              onClick={handlePrevImage}
              className={cn(navButtonBaseClass, 'left-3')}
              aria-label="Previous image"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-lg"
              onClick={handleNextImage}
              className={cn(navButtonBaseClass, 'right-3')}
              aria-label="Next image"
            >
              <ChevronRight className="size-5" aria-hidden="true" />
            </Button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 rounded-full bg-black/60 text-white px-2 py-1 font-mono text-xs">
              {displayImageIndex + 1} / {images.length}
            </div>
          </>
        )}
      </div>

      {/* Thumbnails */}
      {(modelPath || videoUrl || images.length > 1) && (
        <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {modelPath && (
            <button
              type="button"
              onClick={() => {
                handleShowView('3d')
              }}
              className={cn(
                `${thumbBaseClass} bg-slate-50`,
                view === '3d' ? thumbActiveClass : thumbInactiveClass,
              )}
              aria-label="View 3D model"
            >
              <div className="w-full h-full flex flex-col items-center justify-center">
                <Box
                  className={cn(
                    'w-4 h-4 mb-0.5',
                    view === '3d' ? 'text-cyan-700' : 'text-slate-600',
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'text-[10px] font-mono',
                    view === '3d' ? 'text-cyan-700' : 'text-slate-600',
                  )}
                >
                  3D
                </span>
              </div>
            </button>
          )}
          {videoUrl && (
            <button
              type="button"
              onClick={() => {
                handleShowView('video')
              }}
              className={cn(
                `${thumbBaseClass} bg-slate-50`,
                view === 'video' ? thumbActiveClass : thumbInactiveClass,
              )}
              aria-label="Play video"
            >
              <div className="w-full h-full flex flex-col items-center justify-center">
                <Play
                  className={cn(
                    'w-4 h-4 mb-0.5',
                    view === 'video' ? 'text-cyan-700' : 'text-slate-600',
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'text-[10px] font-mono',
                    view === 'video' ? 'text-cyan-700' : 'text-slate-600',
                  )}
                >
                  Video
                </span>
              </div>
            </button>
          )}
          {images.map((imageUrl, idx) => (
            <button
              key={imageUrl + idx}
              type="button"
              onMouseEnter={() => {
                handleHoverImage(idx)
              }}
              onFocus={() => {
                handleHoverImage(idx)
              }}
              onClick={() => {
                handleSelectImage(idx)
              }}
              className={cn(
                `${thumbBaseClass} relative`,
                view === 'images' && displayImageIndex === idx
                  ? thumbActiveClass
                  : thumbInactiveClass,
              )}
              aria-label={`View image ${idx + 1}`}
            >
              <ThumbnailImage
                src={imageUrl}
                alt={`${productName} thumbnail ${idx + 1}`}
                size={80}
                wrapperClassName="absolute inset-0"
              />
            </button>
          ))}
        </div>
      )}

      <ProductImageLightbox
        open={lightboxOpen}
        onOpenChange={setLightboxOpen}
        images={images}
        productName={productName}
        activeIndex={displayImageIndex}
        onActiveIndexChange={handleSelectImage}
      />
    </div>
  )
}
