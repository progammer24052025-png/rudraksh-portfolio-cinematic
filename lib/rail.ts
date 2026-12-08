/**
 * 3D "rail" path for the projects carousel: a centripetal Catmull–Rom curve,
 * resampled by arc length so cards move along it at an even speed.
 */
export type V3 = [number, number, number]

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const len = (a: V3) => Math.hypot(a[0], a[1], a[2])

/** Point on one centripetal Catmull–Rom segment between p1 and p2 (t in 0..1). */
function crPoint(p0: V3, p1: V3, p2: V3, p3: V3, t: number): V3 {
  const a = 0.5 // centripetal
  const t0 = 0
  const t1 = t0 + Math.pow(len(sub(p1, p0)) || 1e-4, a)
  const t2 = t1 + Math.pow(len(sub(p2, p1)) || 1e-4, a)
  const t3 = t2 + Math.pow(len(sub(p3, p2)) || 1e-4, a)
  const u = t1 + (t2 - t1) * t
  const A1 = add(mul(p0, (t1 - u) / (t1 - t0)), mul(p1, (u - t0) / (t1 - t0)))
  const A2 = add(mul(p1, (t2 - u) / (t2 - t1)), mul(p2, (u - t1) / (t2 - t1)))
  const A3 = add(mul(p2, (t3 - u) / (t3 - t2)), mul(p3, (u - t2) / (t3 - t2)))
  const B1 = add(mul(A1, (t2 - u) / (t2 - t0)), mul(A2, (u - t0) / (t2 - t0)))
  const B2 = add(mul(A2, (t3 - u) / (t3 - t1)), mul(A3, (u - t1) / (t3 - t1)))
  return add(mul(B1, (t2 - u) / (t2 - t1)), mul(B2, (u - t1) / (t2 - t1)))
}

export type Rail = { pointAt: (t: number) => V3; tangentAt: (t: number) => V3 }

export function makeRail(points: V3[], samples = 400): Rail {
  // Open curve: mirror the end points so the first/last segments are well defined
  const n = points.length
  const ext: V3[] = [sub(mul(points[0], 2), points[1]), ...points, sub(mul(points[n - 1], 2), points[n - 2])]
  const dense: V3[] = []
  const perSeg = Math.ceil(samples / (n - 1))
  for (let s = 0; s < n - 1; s++) {
    for (let k = 0; k < perSeg; k++) dense.push(crPoint(ext[s], ext[s + 1], ext[s + 2], ext[s + 3], k / perSeg))
  }
  dense.push(points[n - 1])
  // Cumulative arc length for even-speed lookup
  const acc = [0]
  for (let i = 1; i < dense.length; i++) acc.push(acc[i - 1] + len(sub(dense[i], dense[i - 1])))
  const total = acc[acc.length - 1]

  const locate = (t: number) => {
    const d = Math.min(Math.max(t, 0), 1) * total
    let lo = 0
    let hi = acc.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (acc[mid] < d) lo = mid
      else hi = mid
    }
    const f = (d - acc[lo]) / (acc[hi] - acc[lo] || 1)
    return { lo, hi, f }
  }
  return {
    pointAt(t) {
      const { lo, hi, f } = locate(t)
      return add(dense[lo], mul(sub(dense[hi], dense[lo]), f))
    },
    tangentAt(t) {
      const { lo, hi } = locate(t)
      const d = sub(dense[hi], dense[lo])
      const l = len(d) || 1
      return mul(d, 1 / l)
    },
  }
}
