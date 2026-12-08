/** Geometry helpers for the shattered-glass hero (all convex polygons). */

export type Pt = [number, number]

export const centroid = (pts: Pt[]): Pt => [
  pts.reduce((s, p) => s + p[0], 0) / pts.length,
  pts.reduce((s, p) => s + p[1], 0) / pts.length,
]

const signedArea = (pts: Pt[]) =>
  pts.reduce((s, p, i) => {
    const q = pts[(i + 1) % pts.length]
    return s + (p[0] * q[1] - q[0] * p[1])
  }, 0) / 2

/** Move every edge of a convex polygon inward by `d` pixels (true offset, not a scale). */
export function offsetPolygon(pts: Pt[], d: number): Pt[] {
  const n = pts.length
  const ccw = signedArea(pts) > 0
  // Offset lines: point + direction for each edge, shifted along its inward normal
  const lines = pts.map((p, i) => {
    const q = pts[(i + 1) % n]
    const dx = q[0] - p[0]
    const dy = q[1] - p[1]
    const len = Math.hypot(dx, dy) || 1
    // Inward normal for screen coords (y down)
    const nx = (ccw ? -dy : dy) / len
    const ny = (ccw ? dx : -dx) / len
    return { p: [p[0] + nx * d, p[1] + ny * d] as Pt, dir: [dx, dy] as Pt }
  })
  return lines.map((l1, i) => {
    const l0 = lines[(i - 1 + n) % n]
    // Intersect previous edge line with this edge line
    const [x1, y1] = l0.p
    const [dx1, dy1] = l0.dir
    const [x2, y2] = l1.p
    const [dx2, dy2] = l1.dir
    const den = dx1 * dy2 - dy1 * dx2
    if (Math.abs(den) < 1e-6) return l1.p
    const t = ((x2 - x1) * dy2 - (y2 - y1) * dx2) / den
    return [x1 + dx1 * t, y1 + dy1 * t] as Pt
  })
}

/** SVG / CSS path for a polygon with rounded corners of radius `r` (clamped per corner). */
export function roundedPath(pts: Pt[], r: number): string {
  const n = pts.length
  let d = ''
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const l1 = Math.hypot(p0[0] - p1[0], p0[1] - p1[1])
    const l2 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1])
    const rr = Math.min(r, l1 / 2.2, l2 / 2.2)
    const a: Pt = [p1[0] + ((p0[0] - p1[0]) / l1) * rr, p1[1] + ((p0[1] - p1[1]) / l1) * rr]
    const b: Pt = [p1[0] + ((p2[0] - p1[0]) / l2) * rr, p1[1] + ((p2[1] - p1[1]) / l2) * rr]
    d += `${i === 0 ? 'M' : 'L'}${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${p1[0].toFixed(1)} ${p1[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)} `
  }
  return d + 'Z'
}
