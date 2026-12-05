// One shared requestAnimationFrame loop drives every visible demo canvas.
// Canvases off screen release their backing store; hidden tabs pause everything.
import { H, W, setUIS, type DemoInstance, type DemoSpec, type Params, type Pointer } from "./kit"

type Runner = {
  canvas: HTMLCanvasElement
  ctx: CanvasRenderingContext2D
  inst: DemoInstance
  params: Params
  ptr: Pointer
  visible: boolean
  t: number
  frames: number
  scale: number
  uis: number
  dirty: boolean
  error: boolean
}

const runners = new Set<Runner>()
let raf = 0
let last = 0
let globalPlay = true
const listeners = new Set<(playing: boolean) => void>()

export function setGlobalPlay(v: boolean) {
  globalPlay = v
  listeners.forEach((l) => l(v))
  kick()
}
export function getGlobalPlay() {
  return globalPlay
}

function size(r: Runner) {
  const rect = r.canvas.getBoundingClientRect()
  if (rect.width < 2) return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const pw = Math.round(rect.width * dpr)
  const ph = Math.round(((rect.width * H) / W) * dpr)
  if (r.canvas.width !== pw || r.canvas.height !== ph) {
    r.canvas.width = pw
    r.canvas.height = ph
  }
  r.scale = pw / W
  r.uis = Math.min(1.3, Math.max(1, 420 / rect.width))
  r.dirty = true
}

function release(r: Runner) {
  // free GPU/CPU memory for canvases far off screen
  r.canvas.width = 1
  r.canvas.height = 1
}

function drawOne(r: Runner, dt: number) {
  if (r.canvas.width < 4) size(r)
  if (r.canvas.width < 4) return
  const ctx = r.ctx
  ctx.setTransform(r.scale, 0, 0, r.scale, 0, 0)
  ctx.imageSmoothingEnabled = true
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = "source-over"
  setUIS(r.uis)
  try {
    r.inst.frame({ ctx, t: r.t, dt, p: r.params, ptr: r.ptr, scale: r.scale })
  } catch (e) {
    if (!r.error) console.error(e)
    r.error = true
  }
  r.frames++
  r.canvas.dataset.frames = String(r.frames)
}

function loop(now: number) {
  raf = 0
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000 || 0.016))
  last = now
  let any = false
  for (const r of runners) {
    if (!r.visible) continue
    if (!globalPlay && !r.dirty) continue
    any = true
    if (globalPlay) r.t += dt
    drawOne(r, globalPlay ? dt : 0)
    r.dirty = false
  }
  if (any && globalPlay && !document.hidden) raf = requestAnimationFrame(loop)
}

function kick() {
  if (!raf && !document.hidden) {
    last = performance.now()
    raf = requestAnimationFrame(loop)
  }
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) kick()
  })
}

const embedded =
  typeof window !== "undefined" &&
  (() => {
    try {
      return window.self !== window.top
    } catch {
      return true
    }
  })()

const io =
  typeof IntersectionObserver !== "undefined"
    ? new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            const r = (e.target as HTMLCanvasElement & { __runner?: Runner }).__runner
            if (!r) continue
            const keepLive = embedded && runners.size <= 14
            r.visible = e.isIntersecting || keepLive
            if (r.visible) {
              size(r)
              kick()
            } else if (runners.size > 14) {
              release(r)
            }
          }
        },
        { rootMargin: "240px 0px" },
      )
    : null

const ro =
  typeof ResizeObserver !== "undefined"
    ? new ResizeObserver((entries) => {
        for (const e of entries) {
          const r = (e.target as HTMLCanvasElement & { __runner?: Runner }).__runner
          if (r && r.visible) {
            size(r)
            kick()
          }
        }
      })
    : null

export interface Mounted {
  params: Params
  action: (name: string) => void
  poke: () => void
  dispose: () => void
}

export function mountDemo(canvas: HTMLCanvasElement, spec: DemoSpec, params: Params): Mounted {
  const ctx = canvas.getContext("2d", { willReadFrequently: false })!
  const r: Runner = {
    canvas,
    ctx,
    inst: spec.create(),
    params,
    ptr: { x: W / 2, y: H / 2, inside: false, down: false },
    visible: false,
    t: 0,
    frames: 0,
    scale: 1,
    uis: 1,
    dirty: true,
    error: false,
  }
  ;(canvas as HTMLCanvasElement & { __runner?: Runner }).__runner = r
  runners.add(r)
  io?.observe(canvas)
  ro?.observe(canvas)
  // Paint an immediate live frame so off-fold cards in full-page captures and auto-height iframes are never blank.
  size(r)
  if (r.canvas.width >= 4) {
    r.t = 0.4
    drawOne(r, 0.016)
  }
  if (!io || (embedded && runners.size <= 14)) {
    r.visible = true
    kick()
  }

  const toLocal = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    r.ptr.x = ((e.clientX - rect.left) / rect.width) * W
    r.ptr.y = ((e.clientY - rect.top) / rect.height) * H
  }
  const onMove = (e: PointerEvent) => {
    toLocal(e)
    r.ptr.inside = true
    r.dirty = true
  }
  const onLeave = () => {
    r.ptr.inside = false
    r.ptr.down = false
  }
  const onDown = (e: PointerEvent) => {
    toLocal(e)
    r.ptr.down = true
    r.ptr.inside = true
  }
  const onUp = () => {
    r.ptr.down = false
  }
  canvas.addEventListener("pointermove", onMove)
  canvas.addEventListener("pointerleave", onLeave)
  canvas.addEventListener("pointerdown", onDown)
  window.addEventListener("pointerup", onUp)

  return {
    params,
    action(name) {
      r.inst.action?.(name)
      r.dirty = true
      kick()
    },
    poke() {
      r.dirty = true
      kick()
    },
    dispose() {
      runners.delete(r)
      io?.unobserve(canvas)
      ro?.unobserve(canvas)
      canvas.removeEventListener("pointermove", onMove)
      canvas.removeEventListener("pointerleave", onLeave)
      canvas.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
    },
  }
}

export function onPlayChange(fn: (p: boolean) => void) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
