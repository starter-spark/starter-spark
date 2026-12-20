/**
 * The brand reveal at the end of the homepage hero film.
 *
 * One number drives everything: p, the progress of the reveal (0 = the film still fills the hero, 1 = done). It
 * runs on its own once the film reaches FILM.foldAt: the film's frame folds into the hexagon of the logo (a thin
 * teal line traces its edge) while the last shot keeps playing, the film fades into the badge's face, the two
 * traces draw in like a pen, the badge moves into the lockup beside STARTERSPARK, then the headline and the
 * buttons come up. Plain eases, no bounce. Everything is written straight to the DOM, once per animation frame,
 * without React renders.
 */
import {
  G_TRACE,
  MARK,
  S_TRACE,
  hexagon,
  pointsAttr,
  polylineLength,
  type Pt,
} from './brand-mark'

export interface RevealElements {
  film: HTMLElement
  video: HTMLElement
  svg: SVGSVGElement
  edge: SVGPolygonElement
  mark: SVGGElement
  face: SVGPolygonElement
  rim: SVGPolygonElement
  grey: SVGPolylineElement
  greyRing: SVGCircleElement
  greyHole: SVGCircleElement
  s: SVGPolylineElement
  sRing: SVGCircleElement
  sHole: SVGCircleElement
  slot: HTMLElement
  letters: HTMLElement[]
  headline: HTMLElement
  actions: HTMLElement
}

export interface RevealLayout {
  w: number
  h: number
  /** badge slot in the lockup, relative to the stage */
  slot: { cx: number; cy: number; r: number }
  /** how the film fills the stage (object-fit) and its aspect ratio */
  fit: 'cover' | 'contain'
  aspect: number
}

/** the film's timing (brand/hero/story.py in the CAD repo: DURATION and FOLD_AT) */
export const FILM = {
  duration: 21,
  /** the reveal starts here, while the last shot is still playing */
  foldAt: 17.6,
  /** the reveal's length in seconds (p runs 0 to 1 over it) */
  reveal: 5.6,
}

/** beats of the reveal (fractions of p) */
export const BEATS = {
  fold: [0.08, 0.46],
  filmOut: [0.45, 0.55],
  grey: [0.5, 0.58],
  greyNode: [0.57, 0.61],
  s: [0.53, 0.66],
  sNode: [0.65, 0.69],
  lockup: [0.7, 0.84],
  // the letters wait until the badge has nearly landed, so it never passes over them
  word: [0.8, 0.9],
  headline: [0.86, 0.94],
  actions: [0.9, 0.98],
  /** the film can pause after this */
  filmHidden: 0.56,
} as const

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const seg = (p: number, [a, b]: readonly [number, number]) =>
  clamp((p - a) / (b - a))
const lerp = (a: number, b: number, u: number) => a + (b - a) * u
const inOutCubic = (u: number) =>
  u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2
const inOutSine = (u: number) => -(Math.cos(Math.PI * u) - 1) / 2
const outQuart = (u: number) => 1 - Math.pow(1 - u, 4)

const S_PATH = [...S_TRACE].reverse() // drawn from the free end into the teal node
const G_PATH = [...G_TRACE].reverse() // drawn from the rim into the grey node
const LS = polylineLength(S_PATH)
const LG = polylineLength(G_PATH)
const NODE_LEN = 2 * Math.PI * MARK.nodeR
const HEX_OUT = hexagon(1)
const HEX_RIM = hexagon(MARK.rimR)

/** where the badge sits while it is being drawn (centre of the stage, a little high) */
export function centrePose(w: number, h: number) {
  const r = clamp(Math.min(w, h) * 0.16, 64, 168)
  return { cx: w / 2, cy: h * 0.46, r }
}

/** the six points of the stage rectangle that fold onto the hexagon's corners (top, upper left, lower left,
 * bottom, lower right, upper right), screen coordinates */
function framePoints(w: number, h: number, inset: number): Pt[] {
  return [
    [w / 2, inset],
    [inset, inset],
    [inset, h - inset],
    [w / 2, h - inset],
    [w - inset, h - inset],
    [w - inset, inset],
  ]
}

function hexScreen(
  cx: number,
  cy: number,
  r: number,
  unit: readonly Pt[],
): Pt[] {
  return unit.map(([x, y]) => [cx + x * r, cy - y * r] as const)
}

function morph(a: readonly Pt[], b: readonly Pt[], u: number): Pt[] {
  return a.map(
    (p, i) => [lerp(p[0], b[i][0], u), lerp(p[1], b[i][1], u)] as const,
  )
}

const setDraw = (el: SVGElement, length: number, u: number) => {
  el.setAttribute('stroke-dashoffset', (length * (1 - u)).toFixed(4))
  el.style.visibility = u > 0 ? 'visible' : 'hidden'
}

/** one-time setup of the mark's static geometry */
export function initMark(els: RevealElements) {
  els.face.setAttribute('points', pointsAttr(hexagon(MARK.faceR)))
  els.rim.setAttribute('points', pointsAttr(HEX_RIM))
  els.grey.setAttribute('points', pointsAttr(G_PATH))
  els.grey.setAttribute('stroke-dasharray', `${LG} ${LG}`)
  els.s.setAttribute('points', pointsAttr(S_PATH))
  els.s.setAttribute('stroke-dasharray', `${LS} ${LS}`)
  for (const [ring, from, to] of [
    [els.greyRing, G_TRACE[0], G_TRACE[1]],
    [els.sRing, S_TRACE[0], S_TRACE[1]],
  ] as const) {
    // the ring is drawn like a pen circle, starting where its trace arrives
    const a = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
    ring.setAttribute(
      'transform',
      `translate(${from[0]} ${from[1]}) rotate(${a.toFixed(2)})`,
    )
    ring.setAttribute('stroke-dasharray', `${NODE_LEN} ${NODE_LEN}`)
  }
  els.greyHole.setAttribute('cx', String(G_TRACE[0][0]))
  els.greyHole.setAttribute('cy', String(G_TRACE[0][1]))
  els.sHole.setAttribute('cx', String(S_TRACE[0][0]))
  els.sHole.setAttribute('cy', String(S_TRACE[0][1]))
}

export function drawReveal(
  els: RevealElements,
  layout: RevealLayout,
  pRaw: number,
) {
  const p = clamp(pRaw)
  const { w, h } = layout
  if (w <= 0 || h <= 0) return
  const c0 = centrePose(w, h)

  // 1. the film's frame folds into the hexagon; a thin teal line rides its edge
  const m = inOutCubic(seg(p, BEATS.fold))
  const clip = morph(
    framePoints(w, h, 0),
    hexScreen(c0.cx, c0.cy, c0.r, HEX_OUT),
    m,
  )
  els.film.style.clipPath =
    m > 0
      ? `polygon(${clip.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`
      : 'none'
  // the film shrinks with the fold, so the badge holds most of the picture rather than a crop of it
  const filmW =
    layout.fit === 'cover'
      ? Math.max(w, h * layout.aspect)
      : Math.min(w, h * layout.aspect)
  const scale = lerp(1, (2.6 * c0.r) / filmW, m)
  els.video.style.transformOrigin = `${c0.cx}px ${c0.cy}px`
  els.video.style.transform = m > 0 ? `scale(${scale.toFixed(4)})` : 'none'
  const filmOut = inOutSine(seg(p, BEATS.filmOut))
  els.film.style.opacity = (1 - filmOut).toFixed(3)

  const edgeOn = p > BEATS.fold[0] && m < 1
  const rimWidth = MARK.rimW * c0.r
  const edgePts = morph(
    framePoints(w, h, 1),
    hexScreen(c0.cx, c0.cy, c0.r, HEX_RIM),
    m,
  )
  els.edge.setAttribute(
    'points',
    edgePts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '),
  )
  els.edge.setAttribute('stroke-width', lerp(2, rimWidth, m).toFixed(2))
  els.edge.style.opacity = edgeOn
    ? clamp((p - BEATS.fold[0]) / 0.03).toFixed(3)
    : '0'

  // 2. the mark: face, rim, traces and nodes, at the centre and then moving into the lockup
  const L = inOutCubic(seg(p, BEATS.lockup))
  const { slot } = layout
  const cx = lerp(c0.cx, slot.cx, L)
  const cy = lerp(c0.cy, slot.cy, L)
  const r = lerp(c0.r, slot.r, L)
  els.mark.setAttribute(
    'transform',
    `translate(${cx.toFixed(2)} ${cy.toFixed(2)}) scale(${r.toFixed(3)} ${(-r).toFixed(3)})`,
  )
  els.mark.style.visibility = m >= 1 ? 'visible' : 'hidden'
  els.face.style.opacity = filmOut.toFixed(3)
  const ug = inOutSine(seg(p, BEATS.grey))
  setDraw(els.grey, LG, ug)
  const ugn = inOutSine(seg(p, BEATS.greyNode))
  setDraw(els.greyRing, NODE_LEN, ugn)
  els.greyHole.style.opacity = ugn.toFixed(3)
  const us = inOutSine(seg(p, BEATS.s))
  setDraw(els.s, LS, us)
  const usn = inOutSine(seg(p, BEATS.sNode))
  setDraw(els.sRing, NODE_LEN, usn)
  els.sHole.style.opacity = usn.toFixed(3)

  // 3. the wordmark rises letter by letter beside the badge, then the headline and the buttons
  const n = els.letters.length
  const [w0, w1] = BEATS.word
  const span = (w1 - w0) * 0.55
  els.letters.forEach((el, i) => {
    const a = w0 + ((w1 - w0 - span) * i) / Math.max(1, n - 1)
    const u = outQuart(seg(p, [a, a + span]))
    el.style.opacity = u.toFixed(3)
    el.style.transform = `translateY(${((1 - u) * 0.6).toFixed(3)}em)`
  })
  const uh = outQuart(seg(p, BEATS.headline))
  els.headline.style.opacity = uh.toFixed(3)
  els.headline.style.transform = `translateY(${((1 - uh) * 14).toFixed(1)}px)`
  const ua = outQuart(seg(p, BEATS.actions))
  els.actions.style.opacity = ua.toFixed(3)
  els.actions.style.transform = `translateY(${((1 - ua) * 14).toFixed(1)}px)`
  els.actions.style.pointerEvents = ua > 0.5 ? 'auto' : 'none'
}
