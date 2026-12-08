import { MAX_BRIDGE, MAX_RIPPLE, NP, VERT, frag } from './shaders'

/**
 * Venom button engine: one WebGL2 canvas centred on the button draws the capsule and
 * its tendrils as a single liquid surface (see shaders.ts).
 *
 * Behaviour:
 *  - idle: every couple of seconds a few small bumps creep out of the rim and sink back,
 *  - cursor approaching: short probing tendrils reach toward it from the near edge,
 *  - cursor close: up to 6 tendrils whip out and latch onto it, with webbing between
 *    neighbours; they thin and bead as they stretch, and snap (pinch, split, recoil)
 *    when pulled too far,
 *  - cursor over the button: tendrils let go and the capsule rises; pressing squashes
 *    it and sends a ripple across the face.
 * Tendrils are verlet ropes in 3D whose radius comes from a fixed volume, so short
 * ones are fat and long ones thin out.
 */
const MARGIN = 170 // canvas reaches this far past the button on every side
const STEP = 1 / 240
const REACH = 120
const AWARE = 220
const MAX_REACH = 6
const SNAP = 1.6
const MAX_LEN = 160
const CREEP = 0.25
const GRAVITY = 900
const MAGNET = 1.6 * 900
const SLITHER = 700
const TOP = 14 // capsule thickness
const BEVEL = 3
const DOME = 1.2
const LIFT_Z = 14
const HOVER_Z = 11
const GLOW: [number, number, number, number] = [1, 0.1, 0.1, 0.28]

type V3 = [number, number, number]
type Pill = { cx: number; cy: number; hw: number; hh: number; top: number }
type Kind = 'reach' | 'micro' | 'probe' | 'piece'
type Strand = {
  kind: Kind
  state: 'grow' | 'attached' | 'recoil'
  pin: 'anchor' | 'cursor'
  lx: number // anchor on the capsule, normalised to its half size
  ly: number
  pos: Float32Array
  prev: Float32Array
  rad: Float32Array
  u: number // growth progress (springs past 1 for a whip)
  ud: number
  rest: number
  vol: number
  stretch: number
  pinch: number
  len: number
  neck: number
  side: number
  wig: number
  phase: number
  snapMul: number
  lenMul: number
  lat: number
  life: number
  ttl: number
  reachLen: number
  lift: number
  wob: number
  nx: number
  ny: number
  dist: number
  dir: number
  delay: number
  mound: number
  elong: number
  dirX: number
  dirY: number
  retract: number
  dead: boolean
}

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v)
const rand = (a: number, b: number) => a + Math.random() * (b - a)
/** smoothstep that also works with e0 > e1 */
const ease = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1)
  return t * t * (3 - 2 * t)
}

export function mountVenom(anchor: HTMLElement, host: HTMLElement, labelEl: HTMLElement): (() => void) | null {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    transform: 'translate(-50%, -50%)',
    pointerEvents: 'none',
    display: 'block',
  })
  const gl = canvas.getContext('webgl2', {
    antialias: false,
    alpha: true,
    premultipliedAlpha: true,
    depth: false,
    stencil: false,
    powerPreference: 'high-performance',
  })
  if (!gl) return null
  const MAXS = gl.getParameter(gl.MAX_FRAGMENT_UNIFORM_VECTORS) >= 512 ? 16 : 6

  // ---- program ----
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type)!
    gl.shaderSource(sh, src)
    gl.compileShader(sh)
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'venom shader')
    return sh
  }
  let prog: WebGLProgram
  try {
    prog = gl.createProgram()!
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, frag(MAXS)))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'venom link')
  } catch (err) {
    console.warn(err)
    return null
  }
  const U: Record<string, WebGLUniformLocation | null> = {}
  for (const n of [
    'uRes', 'uDpr', 'uTime', 'uBtn', 'uSlab', 'uN', 'uP', 'uBB', 'uMd', 'uMdD', 'uNB', 'uBr', 'uRip',
    'uZTop', 'uLabel', 'uLabelBox', 'uLabelTx', 'uLabelAmt', 'uGlow',
  ])
    U[n] = gl.getUniformLocation(prog, n)
  const vao = gl.createVertexArray()
  host.appendChild(canvas)

  // ---- label texture (the button text, drawn large and embossed in the shader) ----
  const lc = document.createElement('canvas')
  const lx = lc.getContext('2d')!
  const labelTex = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, labelTex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  let labelHalf: [number, number] = [0, 0]
  let labelTx: [number, number] = [0, 0]
  let labelAmt = 0
  let labelReady = false
  const buildLabel = () => {
    const cs = getComputedStyle(labelEl)
    const fs = parseFloat(cs.fontSize) || 14
    const ls = parseFloat(cs.letterSpacing) || 0
    const text = (labelEl.textContent || '').toUpperCase()
    const PX = 120
    const k = PX / fs
    const font = `${cs.fontWeight || 700} ${PX}px ${cs.fontFamily}`
    const spacing = `${ls * k}px`
    type Spaced = CanvasRenderingContext2D & { letterSpacing?: string }
    lx.font = font
    ;(lx as Spaced).letterSpacing = spacing
    const w = lx.measureText(text).width
    lc.width = Math.ceil((w + 80) / 16) * 16
    lc.height = 256
    lx.font = font
    ;(lx as Spaced).letterSpacing = spacing
    lx.fillStyle = '#fff'
    lx.textAlign = 'center'
    lx.textBaseline = 'alphabetic'
    const m = lx.measureText(text)
    lx.fillText(text, lc.width / 2 + (ls * k) / 2, lc.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
    gl.bindTexture(gl.TEXTURE_2D, labelTex)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, lc)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    labelHalf = [lc.width / 2 / k, lc.height / 2 / k]
    labelTx = [1 / lc.width, 1 / lc.height]
    labelReady = true
    dirty = true
  }

  // ---- layout ----
  let W = 0 // canvas css size
  let H = 0
  let bufScale = 1
  let quality = 1 // drops on slow GPUs (see frame loop)
  let hw = 100
  let hh = 30
  const layout = () => {
    hw = anchor.offsetWidth / 2
    hh = anchor.offsetHeight / 2
    W = 2 * Math.ceil(hw + MARGIN)
    H = 2 * Math.ceil(hh + MARGIN)
    canvas.style.width = W + 'px'
    canvas.style.height = H + 'px'
    const q = Math.min(window.devicePixelRatio || 1, 1.25) * quality
    canvas.width = Math.max(1, Math.round(W * q))
    canvas.height = Math.max(1, Math.round(H * q))
    bufScale = canvas.width / W
    dirty = true
  }

  // ---- state ----
  const strands: Strand[] = []
  const ripples: { x: number; y: number; age: number; amp: number }[] = []
  const mouse = { x: -1e4, y: -1e4, present: false }
  const cur = { x: -1e4, y: -1e4 } // cursor in canvas space
  const btn = { intro: reduced ? 1 : 0, introV: 0, press: 0, pressV: 0, pressTarget: 0, lift: 0, liftV: 0 }
  let introGo = reduced
  let t = 0
  let aware = 0
  let curZ = 25
  let lastReach = -1
  let lastMicro = -1
  let lastSnap = -1
  let nextProbe = 2.6
  let probeAt = Math.random()
  let dirty = true

  const spring = (k: 'intro' | 'press' | 'lift', target: number, w: number, z: number, dt: number) => {
    const v = (k + 'V') as 'introV' | 'pressV' | 'liftV'
    btn[v] += (w * w * (target - btn[k]) - 2 * z * w * btn[v]) * dt
    btn[k] += btn[v] * dt
  }
  const pill = (): Pill => {
    const i = btn.intro
    const p = btn.press
    return {
      cx: W / 2,
      cy: H / 2,
      hw: hh * 0.5 + (hw - hh * 0.5) * i + 2.5 * p,
      hh: hh * (0.55 + 0.45 * i) + p,
      top: Math.max(1, TOP * i * (1 - 0.3 * p)),
    }
  }
  /** Nearest point on the capsule outline (pulled `inset` px inside), its normal and signed distance. */
  const nearest = (x: number, y: number, P: Pill, inset = 0) => {
    const half = P.hw - P.hh
    const sx = clamp(x - P.cx, -half, half)
    let nx = x - P.cx - sx
    let ny = y - P.cy
    let d = Math.hypot(nx, ny)
    if (d < 0.001) {
      nx = 0
      ny = -1
      d = 0.001
    } else {
      nx /= d
      ny /= d
    }
    const r = P.hh - inset
    return { x: P.cx + sx + nx * r, y: P.cy + ny * r, nx, ny, d: d - P.hh }
  }
  /** Anchor for a tendril aimed at (x, y), shifted `lat` px sideways along the rim. */
  const anchorAt = (x: number, y: number, lat: number, P: Pill) => {
    const n = nearest(x, y, P)
    return nearest(n.x - n.ny * lat - n.nx * 4, n.y + n.nx * lat - n.ny * 4, P, 10)
  }
  /** Point at fraction s of the way round the capsule rim. */
  const rimAt = (s: number, P: Pill) => {
    const half = P.hw - P.hh
    const straight = 2 * half
    const arc = Math.PI * P.hh
    let d = (((s % 1) + 1) % 1) * (2 * straight + 2 * arc)
    if (d < straight) return nearest(P.cx - half + d, P.cy - P.hh - 1, P)
    d -= straight
    if (d < arc) {
      const a = -Math.PI / 2 + d / P.hh
      return nearest(P.cx + half + Math.cos(a) * P.hh * 2, P.cy + Math.sin(a) * P.hh * 2, P)
    }
    d -= arc
    if (d < straight) return nearest(P.cx + half - d, P.cy + P.hh + 1, P)
    d -= straight
    const a = Math.PI / 2 + d / P.hh
    return nearest(P.cx - half + Math.cos(a) * P.hh * 2, P.cy + Math.sin(a) * P.hh * 2, P)
  }

  const makeStrand = (kind: Kind, x: number, y: number, P: Pill): Strand => {
    const s: Strand = {
      kind,
      state: 'grow',
      pin: 'anchor',
      lx: (x - P.cx) / P.hw,
      ly: (y - P.cy) / P.hh,
      pos: new Float32Array(NP * 3),
      prev: new Float32Array(NP * 3),
      rad: new Float32Array(NP).fill(2),
      u: 0,
      ud: 0,
      rest: 1,
      vol: 0,
      stretch: 1,
      pinch: 0,
      len: 0,
      neck: rand(0.42, 0.62),
      side: Math.random() < 0.5 ? -1 : 1,
      wig: rand(0.5, 1.2),
      phase: rand(0, 100),
      snapMul: rand(0.85, 1.15),
      lenMul: rand(0.88, 1.12),
      lat: 0,
      life: 0,
      ttl: 0,
      reachLen: 1,
      lift: 0,
      wob: 0,
      nx: 0,
      ny: 0,
      dist: 0,
      dir: 1,
      delay: 0,
      mound: 0,
      elong: 0,
      dirX: 0,
      dirY: -1,
      retract: 0,
      dead: false,
    }
    const z = Math.max(2, P.top - 4) + btn.lift * LIFT_Z
    const n = nearest(x, y, P)
    for (let i = 0; i < NP; i++) {
      const b = i * 3
      s.pos[b] = s.prev[b] = x + n.nx * i * 0.4
      s.pos[b + 1] = s.prev[b + 1] = y + n.ny * i * 0.4
      s.pos[b + 2] = s.prev[b + 2] = z
    }
    return s
  }
  const spawnReach = (P: Pill) => {
    if (strands.length >= MAXS - 1) return
    const k = strands.filter((s) => s.kind === 'reach' && s.pin === 'anchor' && s.state !== 'recoil').length
    const lat = [0, 30, -30, 58, -58, 82, -82][k % 7] + rand(-6, 6)
    const a = anchorAt(cur.x, cur.y, lat, P)
    const s = makeStrand('reach', a.x, a.y, P)
    s.lat = lat
    s.vol = Math.PI * 1.25 * 1.25 * 170
    strands.push(s)
  }
  const spawnMicro = (P: Pill) => {
    if (strands.length >= MAXS - 6) return
    const lat = rand(-1, 1) * 75
    const a = anchorAt(cur.x, cur.y, lat, P)
    const s = makeStrand('micro', a.x, a.y, P)
    s.lat = lat
    s.reachLen = rand(0.5, 1.2)
    s.lift = rand(1, 5)
    s.wob = rand(0, 6.28)
    s.ttl = rand(0.7, 1.9)
    s.vol = Math.PI * 0.55 * 0.55 * 40
    strands.push(s)
  }
  const spawnProbes = (P: Pill) => {
    const dir = Math.random() < 0.5 ? -1 : 1
    const count = Math.random() < 0.5 ? 2 : 3
    probeAt += rand(0.25, 0.75)
    const c = rimAt(probeAt, P)
    for (let k = 0; k < count && strands.length < MAXS - 2; k++) {
      const off = (k - (count - 1) / 2) * 13 + rand(-3, 3)
      const a = nearest(c.x - c.ny * off, c.y + c.nx * off, P, 8)
      const s = makeStrand('probe', a.x, a.y, P)
      s.nx = a.nx
      s.ny = a.ny
      s.dist = rand(11, 20)
      s.lift = rand(2, 6)
      s.dir = dir
      s.delay = k * 0.07
      s.ttl = rand(0.8, 1)
      s.vol = Math.PI * 0.8 * 0.8 * 40
      strands.push(s)
    }
  }
  const ripple = (x: number, y: number, amp: number) => {
    if (reduced) return
    ripples.push({ x, y, age: 0, amp })
    if (ripples.length > MAX_RIPPLE) ripples.shift()
  }

  // Rope helpers
  const arc = new Float32Array(NP)
  const tmpA = new Float32Array(NP * 3)
  const tmpB = new Float32Array(NP * 3)
  /** Keep only the first `L` px of the rope, re-spread over all its points. */
  const shorten = (s: Strand, L: number) => {
    const p = s.pos
    const q = s.prev
    arc[0] = 0
    for (let i = 1; i < NP; i++) {
      const a = (i - 1) * 3
      const b = i * 3
      arc[i] = arc[i - 1] + Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2])
    }
    if (arc[NP - 1] < 0.001 || L >= arc[NP - 1]) return
    let j = 0
    for (let i = 0; i < NP; i++) {
      const want = (L * i) / (NP - 1)
      while (j < NP - 2 && arc[j + 1] < want) j++
      const f = clamp((want - arc[j]) / Math.max(arc[j + 1] - arc[j], 1e-6), 0, 1)
      for (let c = 0; c < 3; c++) {
        tmpA[i * 3 + c] = p[j * 3 + c] * (1 - f) + p[(j + 1) * 3 + c] * f
        tmpB[i * 3 + c] = q[j * 3 + c] * (1 - f) + q[(j + 1) * 3 + c] * f
      }
    }
    p.set(tmpA)
    q.set(tmpB)
  }
  /** NP points sampled from index `from` to index `to` (fractional) of a rope. */
  const slice = (src: Float32Array, from: number, to: number) => {
    const out = new Float32Array(NP * 3)
    for (let i = 0; i < NP; i++) {
      const x = from + ((to - from) * i) / (NP - 1)
      const j = clamp(Math.floor(x), 0, NP - 2)
      const f = x - j
      for (let c = 0; c < 3; c++) out[i * 3 + c] = src[j * 3 + c] * (1 - f) + src[(j + 1) * 3 + c] * f
    }
    return out
  }
  /** Snap a stretched tendril at its neck: one half falls back into the button, the other into the cursor. */
  const split = (s: Strand, P: Pill) => {
    const at = s.neck * (NP - 1)
    const base: Strand = {
      ...s,
      kind: 'piece',
      state: 'recoil',
      pin: 'anchor',
      pinch: 0,
      pos: slice(s.pos, 0, at),
      prev: slice(s.prev, 0, at),
      rad: new Float32Array(NP),
      vol: s.vol * s.neck,
      len: s.len * s.neck,
      retract: 0,
    }
    const tip: Strand = {
      ...s,
      kind: 'piece',
      state: 'recoil',
      pin: 'cursor',
      pinch: 0,
      mound: 0,
      pos: slice(s.pos, NP - 1, at),
      prev: slice(s.prev, NP - 1, at),
      rad: new Float32Array(NP),
      vol: s.vol * (1 - s.neck),
      len: s.len * (1 - s.neck),
      retract: 0,
    }
    base.rest = base.len / (NP - 1)
    tip.rest = tip.len / (NP - 1)
    strands[strands.indexOf(s)] = base
    if (strands.length < MAXS) strands.push(tip)
    ripple(P.cx + s.lx * P.hw, P.cy + s.ly * P.hh, 0.8)
    lastSnap = t
  }
  const releaseAll = (hard: boolean) => {
    for (const s of strands) {
      if (s.kind !== 'reach' || (s.state !== 'grow' && s.state !== 'attached')) continue
      if (hard || s.state === 'grow') {
        s.state = 'recoil'
        s.kind = 'piece'
      } else if (!s.pinch) s.pinch = 1e-4
    }
  }

  const stepStrand = (s: Strand, dt: number, P: Pill) => {
    s.life += dt
    const root: V3 =
      s.pin === 'anchor'
        ? [P.cx + s.lx * P.hw, P.cy + s.ly * P.hh, Math.max(2, P.top - 4) + btn.lift * LIFT_Z]
        : [cur.x, cur.y, curZ]
    let target: V3 | null = null

    if (s.kind === 'reach' && (s.state === 'grow' || s.state === 'attached')) {
      target = [cur.x, cur.y, curZ]
      if (s.state === 'attached') {
        // the root slides round the rim to stay under the cursor
        const a = anchorAt(cur.x, cur.y, s.lat, P)
        const k = 1 - Math.exp(-dt * 1.4)
        s.lx += ((a.x - P.cx) / P.hw - s.lx) * k
        s.ly += ((a.y - P.cy) / P.hh - s.ly) * k
      }
    } else if (s.kind === 'micro' && s.state !== 'recoil') {
      const a = anchorAt(cur.x, cur.y, s.lat, P)
      const k = 1 - Math.exp(-dt * 2)
      s.lx += ((a.x - P.cx) / P.hw - s.lx) * k
      s.ly += ((a.y - P.cy) / P.hh - s.ly) * k
      const n = nearest(root[0], root[1], P)
      const tx = cur.x - root[0]
      const ty = cur.y - root[1]
      const tl = Math.hypot(tx, ty) || 1
      let dx = n.nx * 0.25 + (tx / tl) * 0.75
      let dy = n.ny * 0.25 + (ty / tl) * 0.75
      const dl = Math.hypot(dx, dy) || 1
      dx /= dl
      dy /= dl
      const len = (10 + 38 * aware) * s.reachLen
      const sway = Math.sin(t * 3 + s.wob) * 4
      target = [root[0] + dx * len - dy * sway, root[1] + dy * len + dx * sway, root[2] + s.lift * aware]
      if (s.life > s.ttl || aware < 0.08) {
        s.state = 'recoil'
        target = null
      }
    } else if (s.kind === 'probe' && s.state !== 'recoil') {
      const k = clamp((s.life - s.delay) / s.ttl, 0, 1)
      const bulge = Math.sin(Math.PI * k)
      const slide = s.dir * (k - 0.3) * 24
      const out = 3 + s.dist * bulge
      target = [root[0] + s.nx * out - s.ny * slide, root[1] + s.ny * out + s.nx * slide, root[2] + s.lift * bulge]
      if (s.life > s.ttl + s.delay) {
        s.state = 'recoil'
        target = null
      }
    }

    let tip: V3 | null = null
    if (target) {
      const dist = Math.hypot(target[0] - root[0], target[1] - root[1], target[2] - root[2])
      if (s.state === 'grow') {
        // underdamped spring: overshoots a little, like a whip
        const w = 2 * Math.PI * 3.6
        s.ud += (w * w * (1 - s.u) - 2 * 0.5 * w * s.ud) * dt
        s.u += s.ud * dt
        const u = s.u
        const uc = clamp(u, 0, 1)
        const d2 = Math.hypot(target[0] - root[0], target[1] - root[1]) || 1
        const px = -(target[1] - root[1]) / d2
        const py = (target[0] - root[0]) / d2
        const sw = s.side * s.wig * Math.sin(Math.PI * uc) * Math.min(d2 * 0.3, 38)
        tip = [
          root[0] + (target[0] - root[0]) * u + px * sw,
          root[1] + (target[1] - root[1]) * u + py * sw,
          root[2] + (target[2] - root[2]) * uc + 22 * Math.sin(Math.PI * uc),
        ]
        s.rest = (Math.max(4, dist * Math.max(u, 0.03)) * 1.05) / (NP - 1)
        if (u > 0.85 && Math.abs(s.ud) < 1.6) s.state = 'attached'
      } else {
        tip = target
        let L = s.rest * (NP - 1)
        if (dist < L * 1.03) L += (dist * 1.03 - L) * (1 - Math.exp(-dt * 3.5))
        else L += (dist - L) * (1 - Math.exp(-dt * CREEP))
        s.rest = L / (NP - 1)
        s.stretch = dist / Math.max(L, 1)
        if (s.kind === 'reach' && !s.pinch && (s.stretch > SNAP * s.snapMul || dist > MAX_LEN * s.lenMul)) s.pinch = 1e-4
      }
    } else if (s.state === 'recoil') {
      s.retract += dt
      const L = Math.max(0, s.len * Math.exp(-dt * 9) - (s.pin === 'cursor' ? 160 : 110) * dt)
      shorten(s, L)
      s.rest = L / (NP - 1)
    }
    if (s.pinch > 0) {
      s.pinch += dt / 0.1
      if (s.pinch >= 1) {
        split(s, P)
        return
      }
    }

    // Verlet: momentum, gravity into the page, a slither, and a pull toward the cursor
    const p = s.pos
    const q = s.prev
    const damp = s.state === 'recoil' ? 0.94 : 0.975
    const last = (NP - 1) * 3
    const ex = p[last] - root[0]
    const ey = p[last + 1] - root[1]
    const el = Math.hypot(ex, ey) || 1
    const sx = -ey / el
    const sy = ex / el
    const slack = clamp(1.35 - s.stretch, 0.15, 1)
    const wob = (reduced || s.state === 'recoil' ? 0 : SLITHER) * slack * (s.state === 'grow' ? 0.4 : 1)
    const g = GRAVITY * dt * dt
    const pull =
      (s.kind === 'reach' || s.kind === 'micro') && s.state !== 'recoil' && mouse.present ? MAGNET * dt * dt : 0
    for (let i = 1; i < NP; i++) {
      const b = i * 3
      const f = i / (NP - 1)
      const vx = (p[b] - q[b]) * damp
      const vy = (p[b + 1] - q[b + 1]) * damp
      const vz = (p[b + 2] - q[b + 2]) * damp
      q[b] = p[b]
      q[b + 1] = p[b + 1]
      q[b + 2] = p[b + 2]
      const env = Math.sin(Math.PI * f)
      const w = Math.sin(f * 8.5 - t * 7.5 + s.phase) * env * wob * dt * dt
      p[b] += vx + sx * w
      p[b + 1] += vy + sy * w
      p[b + 2] += vz - g + Math.cos(f * 6 - t * 5 + s.phase) * env * wob * 0.25 * dt * dt
      if (pull) {
        const mx = cur.x - p[b]
        const my = cur.y - p[b + 1]
        const ml = Math.hypot(mx, my) || 1
        p[b] += (mx / ml) * pull * env
        p[b + 1] += (my / ml) * pull * env
      }
    }
    // Constraints: pinned root (and tip), segment lengths, no folding back on itself
    const rest = Math.max(s.rest, 0.05)
    for (let it = 0; it < 3; it++) {
      p[0] = root[0]
      p[1] = root[1]
      p[2] = root[2]
      if (tip) {
        p[last] = tip[0]
        p[last + 1] = tip[1]
        p[last + 2] = tip[2]
      }
      for (let i = 0; i < NP - 1; i++) {
        const a = i * 3
        const b = a + 3
        let dx = p[b] - p[a]
        let dy = p[b + 1] - p[a + 1]
        let dz = p[b + 2] - p[a + 2]
        const d = Math.hypot(dx, dy, dz) || 1e-6
        const ma = i === 0 ? 0 : 1
        const mb = i + 1 === NP - 1 && tip ? 0 : 1
        const m = ma + mb
        if (!m) continue
        const k = ((d - rest) / d) * 0.95
        dx *= k
        dy *= k
        dz *= k
        if (ma) {
          p[a] += (dx * ma) / m
          p[a + 1] += (dy * ma) / m
          p[a + 2] += (dz * ma) / m
        }
        if (mb) {
          p[b] -= (dx * mb) / m
          p[b + 1] -= (dy * mb) / m
          p[b + 2] -= (dz * mb) / m
        }
      }
      for (let i = 0; i < NP - 2; i++) {
        const a = i * 3
        const b = a + 6
        let dx = p[b] - p[a]
        let dy = p[b + 1] - p[a + 1]
        let dz = p[b + 2] - p[a + 2]
        const d = Math.hypot(dx, dy, dz) || 1e-6
        const min = rest * 1.55
        if (d >= min) continue
        const ma = i === 0 ? 0 : 1
        const mb = i + 2 === NP - 1 && tip ? 0 : 1
        const m = ma + mb
        if (!m) continue
        const k = ((d - min) / d) * 0.25
        dx *= k
        dy *= k
        dz *= k
        if (ma) {
          p[a] += (dx * ma) / m
          p[a + 1] += (dy * ma) / m
          p[a + 2] += (dz * ma) / m
        }
        if (mb) {
          p[b] -= (dx * mb) / m
          p[b + 1] -= (dy * mb) / m
          p[b + 2] -= (dz * mb) / m
        }
      }
    }
    // Rest on the page, with friction
    for (let i = 1; i < NP; i++) {
      const b = i * 3
      const floor = s.rad[i] * 0.7
      if (p[b + 2] < floor) {
        p[b + 2] = floor
        q[b] += (p[b] - q[b]) * 0.3
        q[b + 1] += (p[b + 1] - q[b + 1]) * 0.3
      }
    }
    let len = 0
    for (let i = 0; i < NP - 1; i++) {
      const a = i * 3
      const b = a + 3
      len += Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2])
    }
    s.len = len

    // Thickness from a fixed volume: thins as it stretches, necks before it snaps, beads when taut
    const base = clamp(Math.sqrt(s.vol / (Math.PI * Math.max(len, 2))), 0.55, s.state === 'recoil' ? 5 : 7.5)
    const attached = s.state === 'attached'
    const neck = (attached ? clamp((s.stretch - 1.15) / 1.2, 0, 0.7) : 0) * (1 - s.pinch) + s.pinch * 0.96
    const bead = attached ? clamp((s.stretch - 1.5) / 0.8, 0, 1) : 0
    const beads = len / (9 * Math.max(base, 0.6))
    const blob = s.state === 'recoil' ? Math.min(0.8, s.retract * 3) : 0
    for (let i = 0; i < NP; i++) {
      const f = i / (NP - 1)
      let r = base * (s.pin === 'cursor' ? 0.6 : 1 + 0.55 * Math.exp(-f / 0.08))
      if (s.kind === 'piece') r *= 1 + (0.5 + blob) * Math.exp(-(1 - f) / 0.07)
      else r *= 1 - 0.62 * ease(0.5, 1, f)
      r *= 1 - neck * Math.exp(-(((f - s.neck) / 0.16) ** 2))
      r *= 1 + bead * 0.3 * Math.sin(f * Math.PI * 2 * beads + s.phase)
      s.rad[i] = Math.max(r, 0.35)
    }

    // The capsule swells where the tendril pulls out of it
    let mT = 0
    let eT = 0
    if (s.pin === 'anchor') {
      if (s.state === 'grow') {
        mT = 7
        eT = 0.9
      } else if (attached) {
        mT = 6 + 6 * clamp(s.stretch - 1, 0, 1.4)
        eT = 1 + 1.6 * clamp(s.stretch - 0.8, 0, 1.4)
      }
      if (s.kind === 'micro') {
        mT *= 0.35
        eT *= 0.6
      }
      if (s.kind === 'probe') {
        mT *= 0.12
        eT *= 0.4
      }
    }
    s.mound += (mT * 0.55 - s.mound) * (1 - Math.exp(-dt * (mT > s.mound ? 10 : 5)))
    s.elong += (eT - s.elong) * (1 - Math.exp(-dt * 8))
    const dx = p[9] - p[0]
    const dy = p[10] - p[1]
    const dl = Math.hypot(dx, dy)
    if (dl > 1) {
      s.dirX = dx / dl
      s.dirY = dy / dl
    }
    if (s.state === 'recoil' && (s.rest * (NP - 1) < 12 || len < 5)) {
      s.dead = true
      if (s.pin === 'anchor' && s.kind !== 'micro') ripple(root[0], root[1], 0.5)
    }
  }

  const tick = (dt: number) => {
    if (!reduced) t += dt
    if (introGo) spring('intro', 1, 9, 0.85, dt)
    spring('press', btn.pressTarget, 30, 0.75, dt)
    const P = pill()
    const present = mouse.present && btn.intro > 0.6
    const n = nearest(cur.x, cur.y, P)
    const over = present && n.d < -4
    aware = present && !over ? ease(AWARE, 18, n.d) : 0
    spring('lift', over ? 1 : 0, 11, 0.95, dt)
    curZ = P.top + btn.lift * LIFT_Z + HOVER_Z
    if (!reduced) {
      if (!present) releaseAll(false)
      else if (over) releaseAll(true)
      else {
        const live = strands.filter((s) => s.kind === 'reach' && (s.state === 'grow' || s.state === 'attached')).length
        const want = n.d < REACH ? Math.min(MAX_REACH, Math.round(2 + (MAX_REACH - 2) * ease(REACH, REACH * 0.4, n.d))) : 0
        if (live < want && t - lastReach > rand(0.03, 0.06) && t - lastSnap > 0.15) {
          spawnReach(P)
          lastReach = t
        }
        const micro = strands.filter((s) => s.kind === 'micro' && s.state !== 'recoil').length
        if (micro < Math.round(9 * ease(0.1, 0.8, aware)) && t - lastMicro > rand(0.03, 0.07)) {
          spawnMicro(P)
          lastMicro = t
        }
      }
      if (!over && aware < 0.02 && t > nextProbe && btn.intro > 0.95) {
        if (strands.every((s) => s.kind === 'probe' || s.state === 'recoil')) spawnProbes(P)
        nextProbe = t + rand(1.8, 2.3)
      }
    }
    for (let i = 0; i < strands.length; i++) stepStrand(strands[i], dt, P)
    for (let i = strands.length - 1; i >= 0; i--) if (strands[i].dead) strands.splice(i, 1)
    for (const r of ripples) r.age += dt
    while (ripples.length && ripples[0].age > 1.6) ripples.shift()
  }

  // ---- draw ----
  const uP = new Float32Array(MAXS * NP * 4)
  const uBB = new Float32Array(MAXS * 4)
  const uMd = new Float32Array(MAXS * 4)
  const uMdD = new Float32Array(MAXS * 4)
  const uBr = new Float32Array(MAX_BRIDGE * 12)
  const uRip = new Float32Array(MAX_RIPPLE * 4)
  const draw = () => {
    const P = pill()
    let zTop = P.top + DOME + btn.lift * LIFT_Z + 4
    let maxMound = 0
    const n = Math.min(strands.length, MAXS)
    for (let i = 0; i < n; i++) {
      const s = strands[i]
      let x0 = 1e9
      let y0 = 1e9
      let x1 = -1e9
      let y1 = -1e9
      let rMax = 0
      for (let j = 0; j < NP; j++) {
        const o = (i * NP + j) * 4
        const x = s.pos[j * 3]
        const y = s.pos[j * 3 + 1]
        const z = s.pos[j * 3 + 2]
        const r = s.rad[j]
        uP[o] = x
        uP[o + 1] = y
        uP[o + 2] = z
        uP[o + 3] = r
        x0 = Math.min(x0, x)
        y0 = Math.min(y0, y)
        x1 = Math.max(x1, x)
        y1 = Math.max(y1, y)
        rMax = Math.max(rMax, r)
        zTop = Math.max(zTop, z + r + 2)
      }
      const pad = rMax + 9
      uBB.set([x0 - pad, y0 - pad, x1 + pad, y1 + pad], i * 4)
      const m = s.pin === 'anchor' ? s.mound : 0
      maxMound = Math.max(maxMound, m)
      uMd.set(s.pin === 'anchor' ? [P.cx + s.lx * P.hw, P.cy + s.ly * P.hh, m, 17] : [0, 0, 0, 17], i * 4)
      uMdD.set([s.dirX, s.dirY, s.elong, 0], i * 4)
    }
    zTop += maxMound

    // Webbing between neighbouring latched tendrils
    const held = strands.filter((s) => s.kind === 'reach' && s.state === 'attached').sort((a, b) => a.lat - b.lat)
    let nb = 0
    for (let i = 0; i + 1 < held.length && nb < MAX_BRIDGE; i++) {
      const A = held[i]
      const B = held[i + 1]
      const age = clamp((Math.min(A.life, B.life) - 0.3) * 4, 0, 1)
      const taut = clamp(2.3 - Math.max(A.stretch, B.stretch), 0.25, 1)
      for (const f of [0.22, 0.42, 0.62]) {
        if (nb >= MAX_BRIDGE) break
        const k = Math.round(f * (NP - 1)) * 3
        const ax = A.pos[k]
        const ay = A.pos[k + 1]
        const az = A.pos[k + 2]
        const bx = B.pos[k]
        const by = B.pos[k + 1]
        const bz = B.pos[k + 2]
        const gap = Math.hypot(bx - ax, by - ay)
        const r = 0.22 * clamp(1.6 - gap / 70, 0, 1) * age * taut
        if (r < 0.2) continue
        // sag toward the roots
        const rx = (A.pos[0] + B.pos[0]) / 2
        const ry = (A.pos[1] + B.pos[1]) / 2
        let mx = (ax + bx) / 2
        let my = (ay + by) / 2
        const rl = Math.hypot(rx - mx, ry - my) || 1
        mx += ((rx - mx) / rl) * gap * 0.22
        my += ((ry - my) / rl) * gap * 0.22
        uBr.set([ax, ay, az, r, mx, my, (az + bz) / 2 - gap * 0.05, r * 0.75, bx, by, bz, r], nb * 12)
        nb++
      }
    }
    uRip.fill(0)
    ripples.forEach((r, i) => uRip.set([r.x, r.y, r.age, r.amp], i * 4))

    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.useProgram(prog)
    gl.bindVertexArray(vao)
    gl.uniform2f(U.uRes, canvas.width, canvas.height)
    gl.uniform1f(U.uDpr, bufScale)
    gl.uniform1f(U.uTime, reduced ? 3 : t)
    gl.uniform4f(U.uBtn, P.cx, P.cy, P.hw, P.hh)
    gl.uniform4f(U.uSlab, P.top, BEVEL, DOME * Math.min(1, btn.intro), btn.lift * LIFT_Z)
    gl.uniform1i(U.uN, n)
    gl.uniform4fv(U.uP, uP)
    gl.uniform4fv(U.uBB, uBB)
    gl.uniform4fv(U.uMd, uMd)
    gl.uniform4fv(U.uMdD, uMdD)
    gl.uniform1i(U.uNB, nb)
    gl.uniform4fv(U.uBr, uBr)
    gl.uniform4fv(U.uRip, uRip)
    gl.uniform1f(U.uZTop, zTop)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, labelTex)
    gl.uniform1i(U.uLabel, 0)
    gl.uniform4f(U.uLabelBox, P.cx, P.cy + 1, labelHalf[0], labelHalf[1])
    gl.uniform2f(U.uLabelTx, labelTx[0], labelTx[1])
    gl.uniform1f(U.uLabelAmt, labelAmt)
    gl.uniform4f(U.uGlow, GLOW[0] * GLOW[3], GLOW[1] * GLOW[3], GLOW[2] * GLOW[3], GLOW[3] * (0.6 + 0.4 * btn.lift))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  // ---- loop ----
  let raf = 0
  let visible = true
  let lastNow = performance.now()
  let acc = 0
  let shown = false
  let slow = 0 // seconds spent below ~38 fps while tendrils are out
  let odd = false
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, (now - lastNow) / 1000)
    lastNow = now
    if (!visible || document.hidden || !W) return
    const r = canvas.getBoundingClientRect()
    if (r.width > 0) {
      cur.x = ((mouse.x - r.left) * W) / r.width
      cur.y = ((mouse.y - r.top) * H) / r.height
    }
    if (labelReady) labelAmt = Math.min(1, labelAmt + dt * 4)
    if (reduced) {
      if (!dirty && labelAmt >= 1) return
      dirty = false
      draw()
    } else {
      acc += dt
      let steps = 0
      while (acc >= STEP && steps < 12) {
        tick(STEP)
        acc -= STEP
        steps++
      }
      if (steps === 12) acc = 0
      // Slow GPU: render the goo at a lower resolution
      if (strands.length) {
        slow = dt > 0.026 ? slow + dt : Math.max(0, slow - dt * 0.5)
        if (slow > 1.5 && quality > 0.7) {
          quality -= 0.15
          slow = 0
          layout()
        }
      }
      // Nothing moving but the glint: 30 fps is plenty
      odd = !odd
      const calm = !strands.length && !ripples.length && aware === 0 && btn.intro > 0.999 && Math.abs(btn.liftV) + Math.abs(btn.pressV) < 0.01
      if (!calm || odd || dirty) {
        dirty = false
        draw()
      }
    }
    if (!shown && labelReady) {
      shown = true
      anchor.dataset.gl = '1'
    }
  }

  // ---- events ----
  const onMove = (e: PointerEvent) => {
    mouse.x = e.clientX
    mouse.y = e.clientY
    mouse.present = e.pointerType === 'mouse'
  }
  const onLeave = () => {
    mouse.present = false
  }
  const onDown = (e: PointerEvent) => {
    btn.pressTarget = 1
    const r = canvas.getBoundingClientRect()
    if (r.width > 0) ripple(((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height, 1)
  }
  const onUp = () => {
    btn.pressTarget = 0
  }
  const startIntro = () => {
    introGo = true
  }
  if ((window as Window & { __introDone?: boolean }).__introDone || document.documentElement.classList.contains('intro-seen'))
    startIntro()
  else window.addEventListener('intro:done', startIntro, { once: true })
  const introFallback = window.setTimeout(startIntro, 2500)

  const io = new IntersectionObserver(([en]) => (visible = en.isIntersecting), { rootMargin: '120px' })
  io.observe(anchor)
  const ro = new ResizeObserver(layout)
  ro.observe(anchor)
  layout()
  buildLabel()
  document.fonts?.ready.then(() => buildLabel())
  window.addEventListener('pointermove', onMove, { passive: true })
  document.documentElement.addEventListener('pointerleave', onLeave)
  anchor.addEventListener('pointerdown', onDown)
  window.addEventListener('pointerup', onUp)
  window.addEventListener('pointercancel', onUp)
  anchor.addEventListener('pointerleave', onUp)
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    window.clearTimeout(introFallback)
    window.removeEventListener('intro:done', startIntro)
    io.disconnect()
    ro.disconnect()
    window.removeEventListener('pointermove', onMove)
    document.documentElement.removeEventListener('pointerleave', onLeave)
    anchor.removeEventListener('pointerdown', onDown)
    window.removeEventListener('pointerup', onUp)
    window.removeEventListener('pointercancel', onUp)
    anchor.removeEventListener('pointerleave', onUp)
    delete anchor.dataset.gl
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    canvas.remove()
  }
}
