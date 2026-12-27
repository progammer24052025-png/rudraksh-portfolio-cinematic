import { EMBER_FRAG, EMBER_VERT, PLATE_FRAG, PLATE_VERT } from './shaders'

export type Plate = { src: string; width: number; height: number }
/** Fire start point, 0..1 across and down the stage */
export type Ignition = { x: number; y: number }

export type Forge = {
  /** Burns the current plate away to reveal this one. Resolves once it has started. */
  show(plate: Plate, from?: Ignition): Promise<void>
  /** Loads a neighbour ahead of time */
  warm(plate: Plate): void
  /** Sideways push while the visitor drags, -1..1 */
  drag(amount: number): void
  destroy(): void
}

const EMBERS = 1400
const CAM = 4.2
const T0 = -0.08
const T1 = 1.06
const BURN = 1.75 // seconds
const COOL = 1 // seconds for the new sheet to stop glowing
const EMBER_TAIL = 2
const MAX_DPR = 1.75
/** The canvas reaches past the stage so embers can fly off the plate */
const BLEED = 0.16
const CACHE = 6

type Tex = { tex: WebGLTexture; w: number; h: number }

export function mountForge(host: HTMLElement, onLost: () => void): Forge | null {
  const canvas = document.createElement('canvas')
  canvas.setAttribute('aria-hidden', 'true')
  Object.assign(canvas.style, {
    position: 'absolute',
    left: `${-BLEED * 100}%`,
    top: `${-BLEED * 100}%`,
    width: `${(1 + BLEED * 2) * 100}%`,
    height: `${(1 + BLEED * 2) * 100}%`,
    pointerEvents: 'none',
  })
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!gl) return null

  const build = (vs: string, fs: string) => {
    const prog = gl.createProgram()!
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      gl.attachShader(prog, sh)
      gl.deleteShader(sh)
    }
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const logs = (gl.getAttachedShaders(prog) ?? []).map((s) => gl.getShaderInfoLog(s)).join('\n')
      throw new Error(`forge shader: ${gl.getProgramInfoLog(prog)}\n${logs}`)
    }
    const cache = new Map<string, WebGLUniformLocation | null>()
    return {
      prog,
      u: (name: string) => {
        if (!cache.has(name)) cache.set(name, gl.getUniformLocation(prog, name))
        return cache.get(name)!
      },
    }
  }
  let plate: ReturnType<typeof build>
  let embers: ReturnType<typeof build>
  try {
    plate = build(PLATE_VERT, PLATE_FRAG)
    embers = build(EMBER_VERT, EMBER_FRAG)
  } catch (err) {
    console.error(err)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return null
  }
  gl.bindVertexArray(gl.createVertexArray())
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  const blank: Tex = { tex: gl.createTexture()!, w: 1, h: 1 }
  gl.bindTexture(gl.TEXTURE_2D, blank.tex)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))

  // ---- textures ----
  let dead = false
  const textures = new Map<string, Promise<Tex>>()
  const load = (p: Plate) => {
    const known = textures.get(p.src)
    if (known) {
      // Most recently used goes last
      textures.delete(p.src)
      textures.set(p.src, known)
      return known
    }
    const job = (async () => {
      const img = new Image()
      img.decoding = 'async'
      img.src = p.src
      await img.decode()
      if (dead) throw new Error('forge closed')
      const tex = gl.createTexture()!
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, img)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8)
      return { tex, w: p.width, h: p.height }
    })()
    textures.set(p.src, job)
    job.catch(() => textures.delete(p.src))
    for (const [src, old] of textures) {
      if (textures.size <= CACHE) break
      if (src === p.src) continue
      textures.delete(src)
      void old.then((t) => t !== a && t !== b && gl.deleteTexture(t.tex), () => {})
    }
    return job
  }

  // ---- state ----
  let a: Tex = blank
  let b: Tex | null = null
  let hasA = false
  let clock = 99 // seconds since the fire started
  let ign = { x: 0, y: 0 }
  let W = 1
  let H = 1
  let dpr = 1
  let unit = 1
  let halfStage = { x: 1.5, y: 1 }
  let visible = false
  let raf = 0
  let last = 0
  let time = 0
  let first = true
  const aim = { x: 0, y: 0, on: 0, drag: 0 }
  const now = { rx: 0, ry: 0, lx: 0, ly: 0, on: 0, drag: 0 }

  const fit = (t: Tex) => {
    const k = Math.min((halfStage.x * 0.94) / t.w, (halfStage.y * 0.94) / t.h)
    return [t.w * k, t.h * k] as const
  }

  const resize = () => {
    const r = host.getBoundingClientRect()
    if (!r.width || !r.height) return
    dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
    W = canvas.width = Math.round(r.width * (1 + BLEED * 2) * dpr)
    H = canvas.height = Math.round(r.height * (1 + BLEED * 2) * dpr)
    unit = (r.height * dpr) / 2
    halfStage = { x: r.width / r.height, y: 1 }
    draw(0)
  }

  const rotation = () => {
    const ry = now.ry
    const rx = now.rx
    const [cx, sx, cy, sy] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry)]
    // Ry * Rx, column by column
    return new Float32Array([cy, 0, -sy, sy * sx, cx, cy * sx, sy * cx, -sx, cy * cx])
  }

  function draw(dt: number) {
    if (!gl || !b) return
    time += dt
    clock += dt
    const burning = clock < BURN + COOL
    const follow = 1 - Math.exp(-dt * 7)
    now.on += (aim.on - now.on) * follow
    now.drag += (aim.drag - now.drag) * follow
    now.lx += (aim.x - now.lx) * follow
    now.ly += (aim.y - now.ly) * follow
    // Slow float when nobody is touching it
    const idle = 1 - now.on
    const ry = now.lx * 0.34 * now.on + Math.sin(time * 0.6) * 0.11 * idle + now.drag * 0.5
    const rx = -now.ly * 0.24 * now.on + Math.cos(time * 0.47) * 0.05 * idle
    now.ry += (ry - now.ry) * (dt ? 1 - Math.exp(-dt * 9) : 1)
    now.rx += (rx - now.rx) * (dt ? 1 - Math.exp(-dt * 9) : 1)

    const rot = rotation()
    const hb = fit(b)
    const ha = hasA ? fit(a) : hb
    const span = Math.max(...[-1, 1].flatMap((x) => [-1, 1].map((y) =>
      Math.hypot(Math.max(ha[0], hb[0]) * x - ign.x, Math.max(ha[1], hb[1]) * y - ign.y))))
    // Runs on past the end: the fire has left the plate and the glow fades behind it
    const t = T0 + ((T1 - T0) * clock) / BURN

    gl.viewport(0, 0, W, H)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    const shared = (p: typeof plate) => {
      gl.useProgram(p.prog)
      gl.uniform2f(p.u('uRes'), W, H)
      gl.uniform1f(p.u('uUnit'), unit)
      gl.uniform1f(p.u('uCam'), CAM)
      gl.uniformMatrix3fv(p.u('uRot'), false, rot)
      gl.uniform2f(p.u('uIgn'), ign.x, ign.y)
      gl.uniform1f(p.u('uSpan'), span)
      gl.uniform2f(p.u('uHalfA'), ha[0], ha[1])
      gl.uniform2f(p.u('uHalfB'), hb[0], hb[1])
      gl.uniform1f(p.u('uHasA'), hasA && burning ? 1 : 0)
    }
    shared(plate)
    gl.uniform1f(plate.u('uT'), t)
    gl.uniform1f(plate.u('uBurning'), burning ? 1 : 0)
    gl.uniform1f(plate.u('uTime'), time)
    gl.uniform3f(plate.u('uLight'), now.lx * halfStage.x * now.on + Math.sin(time * 0.5) * 0.9 * idle, now.ly * now.on + 0.4 * idle, 0.85)
    gl.uniform1f(plate.u('uLightOn'), 0.35 + 0.65 * now.on)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, a.tex)
    gl.uniform1i(plate.u('uTexA'), 0)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, b.tex)
    gl.uniform1i(plate.u('uTexB'), 1)
    gl.activeTexture(gl.TEXTURE0)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    if (clock < BURN + EMBER_TAIL) {
      shared(embers)
      // Embers need the old sheet's size after it has gone
      gl.uniform1f(embers.u('uHasA'), hasA ? 1 : 0)
      gl.uniform1f(embers.u('uClock'), clock)
      gl.uniform1f(embers.u('uDur'), BURN)
      gl.uniform1f(embers.u('uDpr'), dpr)
      gl.uniform2f(embers.u('uRange'), T0, T1)
      gl.drawArrays(gl.POINTS, 0, EMBERS)
    }
  }

  const frame = (ts: number) => {
    raf = 0
    if (dead || !visible || document.hidden) return
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016
    last = ts
    draw(dt)
    raf = requestAnimationFrame(frame)
  }
  const wake = () => {
    if (raf || dead || !visible || document.hidden) return
    last = 0
    raf = requestAnimationFrame(frame)
  }

  // ---- input ----
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const r = host.getBoundingClientRect()
    aim.x = Math.max(-1.1, Math.min(1.1, ((e.clientX - r.left) / r.width) * 2 - 1))
    aim.y = -Math.max(-1.1, Math.min(1.1, ((e.clientY - r.top) / r.height) * 2 - 1))
    aim.on = 1
  }
  const onLeave = () => {
    aim.on = 0
  }
  host.addEventListener('pointermove', onMove, { passive: true })
  host.addEventListener('pointerleave', onLeave)
  document.addEventListener('visibilitychange', wake)
  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting
    wake()
  })
  io.observe(host)
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  const onContextLost = (e: Event) => {
    e.preventDefault()
    canvas.style.display = 'none'
    onLost()
  }
  canvas.addEventListener('webglcontextlost', onContextLost)

  let request = 0
  return {
    async show(p, from = { x: 0.5, y: 1 }) {
      const mine = ++request
      const tex = await load(p)
      // A newer request overtook this one while its image loaded
      if (dead || mine !== request || tex === b) return
      if (b) {
        a = b
        hasA = true
      }
      b = tex
      clock = 0
      ign = { x: (from.x * 2 - 1) * halfStage.x * 0.94, y: -(from.y * 2 - 1) * 0.94 }
      if (first) {
        first = false
        host.append(canvas)
        resize()
      }
      wake()
    },
    warm(p) {
      load(p).catch(() => {})
    },
    drag(amount) {
      aim.drag = amount
    },
    destroy() {
      dead = true
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      host.removeEventListener('pointermove', onMove)
      host.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', wake)
      canvas.removeEventListener('webglcontextlost', onContextLost)
      canvas.remove()
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
