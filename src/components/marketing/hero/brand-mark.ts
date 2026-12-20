/**
 * The StarterSpark mark (hexagon badge with the circuit S), in units of the hexagon radius R, y up.
 * Measured from public/logo-mark.png, snapped to a regular hexagon and a 30 degree grid. Same numbers as the
 * brand title used in the kit videos.
 */
export type Pt = readonly [number, number]

/** S trace, from the teal node to the free end */
export const S_TRACE: readonly Pt[] = [
  [0.4531, 0.3675],
  [0, 0.6291],
  [-0.5591, 0.3063],
  [-0.5591, -0.1183],
  [-0.1615, 0.1113],
  [0.1753, -0.0832],
  [0.5618, 0.14],
  [0.5618, -0.3014],
  [0.0893, -0.5742],
]

/** grey trace, from the grey node to the rim */
export const G_TRACE: readonly Pt[] = [
  [-0.4444, -0.3564],
  [0, -0.613],
  [0, -0.93],
]

export const MARK = {
  face: '#EBEBEB',
  teal: '#046E82',
  ink: '#1D2931',
  grey: '#8D939A',
  hole: '#FAFAFA',
  faceR: 0.905,
  rimR: 0.9525,
  rimW: 0.0823,
  sW: 0.0755,
  gW: 0.07,
  nodeR: 0.094,
  nodeW: 0.072,
  holeR: 0.058,
} as const

/** pointy-top hexagon corners, starting at the top and going counter-clockwise (y up) */
export function hexagon(r: number): Pt[] {
  return [0, 1, 2, 3, 4, 5].map((k) => {
    const a = ((90 + 60 * k) * Math.PI) / 180
    return [r * Math.cos(a), r * Math.sin(a)] as const
  })
}

export function polylineLength(pts: readonly Pt[]): number {
  let length = 0
  for (let i = 1; i < pts.length; i++) {
    length += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  }
  return length
}

export function pointsAttr(pts: readonly Pt[]): string {
  return pts.map((p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`).join(' ')
}
