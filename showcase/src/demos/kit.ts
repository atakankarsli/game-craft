// Shared math, noise, colour and drawing helpers for every demo.
// All demos draw into a fixed virtual stage of W x H (16:10); the runner scales it to the canvas.

export const W = 480
export const H = 300

export type Params = Record<string, number | string>

export interface Pointer {
  x: number
  y: number
  inside: boolean
  down: boolean
}

export interface Frame {
  ctx: CanvasRenderingContext2D
  t: number
  dt: number
  p: Params
  ptr: Pointer
  /** device pixels per virtual pixel */
  scale: number
}

export interface DemoInstance {
  frame(f: Frame): void
  action?(name: string): void
}

export type Control =
  | {
      kind: "segment"
      key: string
      label: string
      options: { value: string; label: string }[]
      default: string
    }
  | {
      kind: "slider"
      key: string
      label: string
      min: number
      max: number
      step: number
      default: number
      unit?: string
      fmt?: (v: number) => string
    }
  | { kind: "action"; action: string; label: string; icon?: "zap" | "play" | "refresh" | "sparkles" | "step" | "target" }

export interface DemoSpec {
  id: string
  controls: Control[]
  create: () => DemoInstance
}

// ---------------------------------------------------------------- palette (shadcn zinc/obsidian + vivid gaming signals)
export const C = {
  bg0: "#090b10",
  bg1: "#111520",
  floor: "#131722",
  floor2: "#1d2332",
  ink: "#09090b",
  cream: "#f8fafc",
  paper: "#e2e8f0",
  coral: "#f97316",
  gold: "#fbbf24",
  amber: "#f59e0b",
  teal: "#2dd4bf",
  mint: "#34d399",
  sky: "#38bdf8",
  violet: "#a78bfa",
  rose: "#fb7185",
  leaf: "#4ade80",
  moss: "#15803d",
  dim: "#94a3b8",
  faint: "rgba(248,250,252,0.08)",
  good: "#34d399",
  bad: "#f87171",
}

/** Label scale for narrow canvases (set by the runner per canvas, 1 on desktop). */
export let UIS = 1
export function setUIS(v: number) { UIS = v }

export const FONT = `"Geist Variable", "Geist", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`
export const MONO = `"Geist Mono Variable", "Geist Mono", ui-monospace, "SF Mono", Menlo, monospace`

// ---------------------------------------------------------------- math
export const TAU = Math.PI * 2
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const invLerp = (a: number, b: number, v: number) => clamp((v - a) / (b - a))
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
export const fract = (v: number) => v - Math.floor(v)
/** Fast 2D/3D length: Math.hypot is several times slower inside per-pixel loops. */
export const hyp = (x: number, y: number, z = 0) => Math.sqrt(x * x + y * y + z * z)
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t), 3)
export const easeInCubic = (t: number) => clamp(t) ** 3
export const easeInOutCubic = (t: number) => {
  t = clamp(t)
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}
export const easeOutBack = (t: number, s = 1.70158) => {
  t = clamp(t) - 1
  return t * t * ((s + 1) * t + s) + 1
}
export const easeInBack = (t: number, s = 1.70158) => {
  t = clamp(t)
  return t * t * ((s + 1) * t - s)
}
export const easeOutElastic = (t: number) => {
  t = clamp(t)
  if (t === 0 || t === 1) return t
  return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1
}
export const pingpong = (t: number) => 1 - Math.abs((fract(t) * 2) - 1)

export function rng(seed = 1) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hash2(x: number, y: number) {
  let h = (x * 374761393 + y * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// ---------------------------------------------------------------- noise
const PERM = new Uint8Array(512)
const GRAD3 = [
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1],
]
;(() => {
  const r = rng(1337)
  const p = Array.from({ length: 256 }, (_, i) => i)
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255]
})()

const fade = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

function grad3(h: number, x: number, y: number, z: number) {
  const g = GRAD3[h % 12]
  return g[0] * x + g[1] * y + g[2] * z
}

/** Improved Perlin noise, range roughly [-1, 1]. */
export function perlin3(x: number, y: number, z: number) {
  const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255
  x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z)
  const u = fade(x), v = fade(y), w = fade(z)
  const A = PERM[X] + Y, AA = PERM[A] + Z, AB = PERM[A + 1] + Z
  const B = PERM[X + 1] + Y, BA = PERM[B] + Z, BB = PERM[B + 1] + Z
  return lerp(
    lerp(lerp(grad3(PERM[AA], x, y, z), grad3(PERM[BA], x - 1, y, z), u),
      lerp(grad3(PERM[AB], x, y - 1, z), grad3(PERM[BB], x - 1, y - 1, z), u), v),
    lerp(lerp(grad3(PERM[AA + 1], x, y, z - 1), grad3(PERM[BA + 1], x - 1, y, z - 1), u),
      lerp(grad3(PERM[AB + 1], x, y - 1, z - 1), grad3(PERM[BB + 1], x - 1, y - 1, z - 1), u), v),
    w,
  )
}
export const perlin2 = (x: number, y: number) => perlin3(x, y, 0.5)

/** 1D smooth noise in [-1,1]. */
export const noise1 = (x: number, seed = 0) => perlin3(x, seed * 17.13 + 0.31, 0.77)

/** Value noise, [0,1]. */
export function valueNoise2(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y)
  const xf = x - xi, yf = y - yi
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf)
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1)
  return lerp(lerp(a, b, u), lerp(c, d, u), v)
}

const F2 = 0.5 * (Math.sqrt(3) - 1)
const G2 = (3 - Math.sqrt(3)) / 6
/** 2D simplex noise, roughly [-1,1]. */
export function simplex2(xin: number, yin: number) {
  const s = (xin + yin) * F2
  const i = Math.floor(xin + s), j = Math.floor(yin + s)
  const t = (i + j) * G2
  const x0 = xin - (i - t), y0 = yin - (j - t)
  const i1 = x0 > y0 ? 1 : 0, j1 = x0 > y0 ? 0 : 1
  const x1 = x0 - i1 + G2, y1 = y0 - j1 + G2
  const x2 = x0 - 1 + 2 * G2, y2 = y0 - 1 + 2 * G2
  const ii = i & 255, jj = j & 255
  let n0 = 0, n1 = 0, n2 = 0
  let t0 = 0.5 - x0 * x0 - y0 * y0
  if (t0 > 0) { t0 *= t0; n0 = t0 * t0 * grad3(PERM[ii + PERM[jj]], x0, y0, 0) }
  let t1 = 0.5 - x1 * x1 - y1 * y1
  if (t1 > 0) { t1 *= t1; n1 = t1 * t1 * grad3(PERM[ii + i1 + PERM[jj + j1]], x1, y1, 0) }
  let t2 = 0.5 - x2 * x2 - y2 * y2
  if (t2 > 0) { t2 *= t2; n2 = t2 * t2 * grad3(PERM[ii + 1 + PERM[jj + 1]], x2, y2, 0) }
  return 70 * (n0 + n1 + n2)
}

/** Worley / cellular noise: returns F1 distance (0..~1.2) and the cell id hash. */
export function worley2(x: number, y: number, t = 0): [number, number] {
  const xi = Math.floor(x), yi = Math.floor(y)
  let best = 9, id = 0
  for (let j = -1; j <= 1; j++)
    for (let i = -1; i <= 1; i++) {
      const cx = xi + i, cy = yi + j
      const h = hash2(cx, cy), h2 = hash2(cy * 7 + 3, cx * 13 + 1)
      const px = cx + 0.5 + 0.4 * Math.sin(t + h * TAU)
      const py = cy + 0.5 + 0.4 * Math.cos(t * 0.8 + h2 * TAU)
      const d = (px - x) ** 2 + (py - y) ** 2
      if (d < best) { best = d; id = h }
    }
  return [Math.sqrt(best), id]
}

export function fbm2(x: number, y: number, oct = 5, z = 0.5) {
  let a = 0.5, f = 1, s = 0
  for (let i = 0; i < oct; i++) {
    s += a * perlin3(x * f, y * f, z + i * 1.7)
    f *= 2.02
    a *= 0.5
  }
  return s
}

// ---------------------------------------------------------------- colour
export type RGB = [number, number, number]
const HEX_CACHE = new Map<string, RGB>()
/** Parse "#rrggbb" or "rgb(r,g,b)" / "rgba(...)" into an RGB triple (0-255). */
export function hex(h: string): RGB {
  const hit = HEX_CACHE.get(h)
  if (hit) return hit
  let out: RGB
  if (h[0] === "#") {
    const n = parseInt(h.slice(1), 16)
    out = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  } else {
    const m = h.match(/-?[\d.]+/g) || ["0", "0", "0"]
    out = [+m[0], +m[1], +m[2]]
  }
  if (HEX_CACHE.size > 4000) HEX_CACHE.clear()
  HEX_CACHE.set(h, out)
  return out
}
export const rgb = (c: RGB, a = 1) =>
  a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`
export const mixRGB = (a: RGB, b: RGB, t: number): RGB => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
export const mixHex = (a: string, b: string, t: number) => rgb(mixRGB(hex(a), hex(b), t))
export const alpha = (h: string, a: number) => rgb(hex(h), a)

/** Sample a multi-stop ramp of hex colours at t in [0,1]. */
export function ramp(stops: RGB[], t: number): RGB {
  t = clamp(t) * (stops.length - 1)
  const i = Math.min(stops.length - 2, Math.floor(t))
  return mixRGB(stops[i], stops[i + 1], t - i)
}

// ---------------------------------------------------------------- pixel buffer
export class Buf {
  canvas: HTMLCanvasElement
  c: CanvasRenderingContext2D
  img: ImageData
  d: Uint8ClampedArray
  constructor(public w: number, public h: number) {
    this.canvas = document.createElement("canvas")
    this.canvas.width = w
    this.canvas.height = h
    this.c = this.canvas.getContext("2d", { willReadFrequently: true })!
    this.img = this.c.createImageData(w, h)
    this.d = this.img.data
  }
  set(i: number, r: number, g: number, b: number, a = 255) {
    const o = i * 4
    this.d[o] = r; this.d[o + 1] = g; this.d[o + 2] = b; this.d[o + 3] = a
  }
  put() { this.c.putImageData(this.img, 0, 0) }
  draw(ctx: CanvasRenderingContext2D, x = 0, y = 0, w = W, h = H, smooth = true) {
    this.put()
    ctx.save()
    ctx.imageSmoothingEnabled = smooth
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(this.canvas, x, y, w, h)
    ctx.restore()
  }
}

/** An offscreen 2D canvas in virtual units (scaled by s for crispness). */
export function layer(w = W, h = H, s = 2) {
  const canvas = document.createElement("canvas")
  canvas.width = Math.round(w * s)
  canvas.height = Math.round(h * s)
  const c = canvas.getContext("2d")!
  c.scale(s, s)
  return { canvas, c, w, h, s }
}

// ---------------------------------------------------------------- drawing
export function stage(ctx: CanvasRenderingContext2D, top = C.bg0, bottom = C.bg1) {
  const g = ctx.createLinearGradient(0, 0, 0, H)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
  // Dark studio viewports get a crisp shadcn/game-engine precision dot grid + soft studio overhead glow
  const [tr, tg, tb] = hex(top)
  const isDark = 0.2126 * tr + 0.7152 * tg + 0.0722 * tb < 72
  if (isDark) {
    const spot = ctx.createRadialGradient(W * 0.5, -20, 10, W * 0.5, H * 0.35, W * 0.65)
    spot.addColorStop(0, "rgba(148,163,184,0.07)")
    spot.addColorStop(1, "rgba(0,0,0,0)")
    ctx.fillStyle = spot
    ctx.fillRect(0, 0, W, H)
    ctx.fillStyle = "rgba(248,250,252,0.055)"
    for (let y = 24; y < H; y += 24) {
      for (let x = 24; x < W; x += 24) {
        ctx.fillRect(x, y, 1.2, 1.2)
      }
    }
    // subtle game-viewport corner registration ticks
    ctx.strokeStyle = "rgba(248,250,252,0.09)"
    ctx.lineWidth = 1
    const m = 8, L = 8
    ctx.beginPath()
    ctx.moveTo(m, m + L); ctx.lineTo(m, m); ctx.lineTo(m + L, m)
    ctx.moveTo(W - m - L, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + L)
    ctx.moveTo(m, H - m - L); ctx.lineTo(m, H - m); ctx.lineTo(m + L, H - m)
    ctx.moveTo(W - m - L, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - L)
    ctx.stroke()
  }
}

export function vignette(ctx: CanvasRenderingContext2D, a = 0.28) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.38, W / 2, H / 2, H * 0.98)
  g.addColorStop(0, "rgba(5,7,12,0)")
  g.addColorStop(1, `rgba(5,7,12,${a})`)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, H)
}

export function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

export function font(ctx: CanvasRenderingContext2D, size: number, weight = 600, mono = false) {
  ctx.font = `${weight} ${size}px ${mono ? MONO : FONT}`
}

/** Text pill (shadcn dark glass HUD badge). tone: good | bad | info | warm | plain */
export function pill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tone: "good" | "bad" | "info" | "warm" | "plain" = "plain",
  align: "left" | "center" | "right" = "left",
  size = 11.5,
) {
  size *= UIS
  font(ctx, size, 620)
  const pad = size * 0.7
  const tw = ctx.measureText(text).width
  const w = tw + pad * 2 + (tone === "plain" ? 0 : size * 0.85)
  const h = size * 1.95
  const x0 = align === "left" ? x : align === "center" ? x - w / 2 : x - w
  const col = tone === "good" ? C.good : tone === "bad" ? C.bad : tone === "info" ? C.sky : tone === "warm" ? C.gold : C.cream
  ctx.fillStyle = "rgba(9,9,11,0.84)"
  rr(ctx, x0, y, w, h, 8)
  ctx.fill()
  ctx.strokeStyle = tone === "plain" ? "rgba(255,255,255,0.12)" : alpha(col, 0.38)
  ctx.lineWidth = 1
  ctx.stroke()
  let tx = x0 + pad
  if (tone !== "plain") {
    ctx.fillStyle = alpha(col, 0.24)
    ctx.beginPath()
    ctx.arc(tx + size * 0.28, y + h / 2, size * 0.45, 0, TAU)
    ctx.fill()
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.arc(tx + size * 0.28, y + h / 2, size * 0.24, 0, TAU)
    ctx.fill()
    tx += size * 0.85
  }
  ctx.fillStyle = tone === "plain" ? C.cream : mixHex(col, "#ffffff", 0.35)
  ctx.textBaseline = "middle"
  ctx.textAlign = "left"
  ctx.fillText(text, tx, y + h / 2 + 0.5)
  return w
}

/** Standard top-left OFF/ON state badge. */
export function state(ctx: CanvasRenderingContext2D, text: string, good: boolean) {
  pill(ctx, text, 12, 12, good ? "good" : "bad")
}

export function caption(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, col = C.dim, size = 11, align: CanvasTextAlign = "left") {
  font(ctx, size, 600)
  ctx.fillStyle = col
  ctx.textAlign = align
  ctx.textBaseline = "middle"
  ctx.fillText(text, x, y)
}

export function mono(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, col = C.cream, size = 11, align: CanvasTextAlign = "left") {
  font(ctx, size, 600, true)
  ctx.fillStyle = col
  ctx.textAlign = align
  ctx.textBaseline = "middle"
  ctx.fillText(text, x, y)
}

export function blob(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a = 0.4, col = "10,6,24") {
  if (rx <= 0 || ry <= 0) return
  const g = ctx.createRadialGradient(x, y, 0, x, y, rx)
  g.addColorStop(0, `rgba(${col},${a})`)
  g.addColorStop(0.6, `rgba(${col},${a * 0.55})`)
  g.addColorStop(1, `rgba(${col},0)`)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(1, ry / rx)
  ctx.translate(-x, -y)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, rx, 0, TAU)
  ctx.fill()
  ctx.restore()
}

export function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, col: string, w = 2) {
  ctx.strokeStyle = col
  ctx.lineWidth = w
  ctx.beginPath()
  ctx.moveTo(x1, y1)
  ctx.lineTo(x2, y2)
  ctx.stroke()
}

export function arrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, col: string, w = 2, head = 7) {
  line(ctx, x1, y1, x2, y2, col, w)
  const a = Math.atan2(y2 - y1, x2 - x1)
  ctx.fillStyle = col
  ctx.beginPath()
  ctx.moveTo(x2, y2)
  ctx.lineTo(x2 - head * Math.cos(a - 0.45), y2 - head * Math.sin(a - 0.45))
  ctx.lineTo(x2 - head * Math.cos(a + 0.45), y2 - head * Math.sin(a + 0.45))
  ctx.closePath()
  ctx.fill()
}

export function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string) {
  ctx.fillStyle = col
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, r), 0, TAU)
  ctx.fill()
}

export function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, w = 2) {
  ctx.strokeStyle = col
  ctx.lineWidth = w
  ctx.beginPath()
  ctx.arc(x, y, Math.max(0, r), 0, TAU)
  ctx.stroke()
}

/** Illustrated stylized Armored Knight-Ranger hero. Origin at feet centre. */
export function hero(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s = 1,
  opts: { body?: string; skin?: string; lean?: number; squash?: number; blink?: boolean; face?: number; shadow?: boolean } = {},
) {
  const body = opts.body ?? C.coral
  const skin = opts.skin ?? "#fde2c4"
  const lean = opts.lean ?? 0
  const sq = opts.squash ?? 1
  const f = opts.face ?? 1
  if (opts.shadow !== false) blob(ctx, x, y + 1.5, 20 * s, 5.5 * s, 0.5, "4,6,12")
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(lean)
  ctx.scale(s / Math.sqrt(sq), s * sq)

  // flowing cape/scarf tail behind torso
  ctx.fillStyle = mixHex(body, "#7c2d12", 0.32)
  ctx.beginPath()
  ctx.moveTo(-6 * f, -38)
  ctx.quadraticCurveTo(-22 * f - lean * 24, -26, -24 * f - lean * 36, -8)
  ctx.lineTo(-10 * f - lean * 18, -10)
  ctx.quadraticCurveTo(-8 * f, -22, -2 * f, -34)
  ctx.closePath()
  ctx.fill()

  // combat boots
  for (const bx of [-6.5, 6.5]) {
    ctx.fillStyle = "#1e2433"
    rr(ctx, bx - 5, -9, 10.5, 9, 3.5)
    ctx.fill()
    ctx.strokeStyle = "rgba(255,255,255,0.14)"
    ctx.lineWidth = 1
    ctx.stroke()
    ctx.fillStyle = "#334155"
    ctx.fillRect(bx - 4, -8, 8, 2)
  }

  // armored tunic / cuirass
  const g = ctx.createLinearGradient(-13, -40, 14, -6)
  g.addColorStop(0, mixHex(body, "#fff7ed", 0.22))
  g.addColorStop(0.55, body)
  g.addColorStop(1, mixHex(body, "#0f172a", 0.45))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(-11, -39)
  ctx.lineTo(11, -39)
  ctx.quadraticCurveTo(15, -24, 13, -8)
  ctx.lineTo(-13, -8)
  ctx.quadraticCurveTo(-15, -24, -11, -39)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = "rgba(9,9,11,0.55)"
  ctx.lineWidth = 1.4
  ctx.stroke()

  // leather belt + gold buckle
  ctx.fillStyle = "#1e2433"
  rr(ctx, -13, -21, 26, 5.5, 2)
  ctx.fill()
  ctx.fillStyle = C.gold
  rr(ctx, -3.5 + f * 1.5, -21.5, 7, 6.5, 1.8)
  ctx.fill()
  ctx.fillStyle = "#451a03"
  rr(ctx, -1.5 + f * 1.5, -19.8, 3, 3, 0.8)
  ctx.fill()

  // shoulder pauldron + collar scarf
  ctx.fillStyle = "#272e3f"
  ctx.beginPath()
  ctx.ellipse(-10 * f, -35, 6.5, 5, -0.25 * f, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = "rgba(248,250,252,0.22)"
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = mixHex(body, "#fbbf24", 0.18)
  rr(ctx, -11, -42, 22, 5.5, 3)
  ctx.fill()

  // sculpted head
  const hg = ctx.createRadialGradient(-4 * f, -59, 2, 0, -54, 16)
  hg.addColorStop(0, "#fff5e8")
  hg.addColorStop(0.65, skin)
  hg.addColorStop(1, mixHex(skin, "#8c4e3e", 0.42))
  ctx.fillStyle = hg
  ctx.beginPath()
  ctx.arc(0, -54, 13.5, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = "rgba(9,9,11,0.5)"
  ctx.lineWidth = 1.3
  ctx.stroke()

  // stylized ranger hair/hood crest
  ctx.fillStyle = "#181c28"
  ctx.beginPath()
  ctx.arc(0, -56, 14.2, Math.PI * 0.92, Math.PI * 2.08)
  ctx.quadraticCurveTo(10 * f, -62, 4 * f, -57)
  ctx.quadraticCurveTo(-2 * f, -64, -11 * f, -57)
  ctx.closePath()
  ctx.fill()
  // rim glint on crest
  ctx.strokeStyle = alpha(C.gold, 0.45)
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.arc(0, -56, 13.4, Math.PI * 1.15, Math.PI * 1.72)
  ctx.stroke()

  // expressive eyes with specular catchlight
  if (opts.blink) {
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 2
    ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(-6 + f * 2.5, -53); ctx.lineTo(-2 + f * 2.5, -53)
    ctx.moveTo(2 + f * 2.5, -53); ctx.lineTo(6 + f * 2.5, -53)
    ctx.stroke()
  } else {
    for (const ox of [-4.2, 4.2]) {
      ctx.fillStyle = C.ink
      ctx.beginPath()
      ctx.ellipse(ox + f * 2.4, -53.5, 2.1, 2.9, 0, 0, TAU)
      ctx.fill()
      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.arc(ox + f * 2.4 + 0.7, -54.7, 0.9, 0, TAU)
      ctx.fill()
    }
  }
  ctx.restore()
}

/** Tapered armored limb segment + joint cap (replaces uniform round sticks). */
export function taperLimb(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number,
  col: string,
  shadeCol?: string,
  jointR = 0,
) {
  const dx = x2 - x1, dy = y2 - y1
  const len = hyp(dx, dy) || 1
  const nx = -dy / len, ny = dx / len
  const g = ctx.createLinearGradient(x1 + nx * w1, y1 + ny * w1, x1 - nx * w1, y1 - ny * w1)
  g.addColorStop(0, mixHex(col, "#ffffff", 0.22))
  g.addColorStop(0.55, col)
  g.addColorStop(1, shadeCol ?? mixHex(col, "#090b10", 0.45))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(x1 + nx * w1 * 0.5, y1 + ny * w1 * 0.5)
  ctx.lineTo(x2 + nx * w2 * 0.5, y2 + ny * w2 * 0.5)
  ctx.arc(x2, y2, w2 * 0.5, Math.atan2(ny, nx), Math.atan2(-ny, -nx), false)
  ctx.lineTo(x1 - nx * w1 * 0.5, y1 - ny * w1 * 0.5)
  ctx.arc(x1, y1, w1 * 0.5, Math.atan2(-ny, -nx), Math.atan2(ny, nx), false)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = "rgba(9,9,11,0.5)"
  ctx.lineWidth = 1.1
  ctx.stroke()
  if (jointR > 0) {
    disc(ctx, x2, y2, jointR, "#272e3f")
    disc(ctx, x2 - jointR * 0.25, y2 - jointR * 0.25, jointR * 0.42, "rgba(248,250,252,0.35)")
  }
}

/** Articulated sculpted combat boot with sole highlight. */
export function combatBoot(ctx: CanvasRenderingContext2D, x: number, y: number, facing = 1, col = "#252b3b", trim = "#94a3b8") {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(facing, 1)
  ctx.fillStyle = col
  ctx.beginPath()
  ctx.moveTo(-6, -9)
  ctx.lineTo(4, -9)
  ctx.lineTo(13, -3.5)
  ctx.quadraticCurveTo(15, -1, 13, 0)
  ctx.lineTo(-7, 0)
  ctx.quadraticCurveTo(-8, -4, -6, -9)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = "rgba(9,9,11,0.65)"
  ctx.lineWidth = 1.2
  ctx.stroke()
  // sole + toe highlight
  ctx.fillStyle = "#0f172a"
  ctx.fillRect(-7, -2.2, 20, 2.2)
  ctx.fillStyle = alpha(trim, 0.55)
  ctx.beginPath()
  ctx.ellipse(6, -5.2, 4, 1.3, 0.28, 0, TAU)
  ctx.fill()
  ctx.restore()
}

/** Stylized RPG Armored Torso + Head + Flowing Cape (for rigged characters in anim demos). */
export function knightTorso(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  opts: { tilt?: number; body?: string; facing?: number; capeWave?: number; scale?: number; helm?: boolean } = {},
) {
  const tilt = opts.tilt ?? 0
  const body = opts.body ?? C.coral
  const f = opts.facing ?? 1
  const wave = opts.capeWave ?? 0
  const sc = opts.scale ?? 1
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(tilt)
  ctx.scale(sc * f, sc)

  // flowing cape behind
  const cg = ctx.createLinearGradient(-4, -44, -36, 4)
  cg.addColorStop(0, mixHex(body, "#9a3412", 0.25))
  cg.addColorStop(1, mixHex(body, "#1c1917", 0.55))
  ctx.fillStyle = cg
  ctx.beginPath()
  ctx.moveTo(-7, -43)
  ctx.bezierCurveTo(-24, -36 + wave * 4, -34, -16 - wave * 5, -36 + wave * 6, 2)
  ctx.lineTo(-14 + wave * 4, -2)
  ctx.bezierCurveTo(-14, -18, -10, -32, -3, -40)
  ctx.closePath()
  ctx.fill()

  // tapered armored cuirass
  const tg = ctx.createLinearGradient(-15, -46, 15, 4)
  tg.addColorStop(0, mixHex(body, "#fff7ed", 0.24))
  tg.addColorStop(0.5, body)
  tg.addColorStop(1, mixHex(body, "#0f172a", 0.48))
  ctx.fillStyle = tg
  ctx.beginPath()
  ctx.moveTo(-13, -45)
  ctx.lineTo(13, -45)
  ctx.quadraticCurveTo(16, -24, 11, 2)
  ctx.lineTo(-11, 2)
  ctx.quadraticCurveTo(-16, -24, -13, -45)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = "rgba(9,9,11,0.65)"
  ctx.lineWidth = 1.4
  ctx.stroke()

  // chest plate V-highlight + belt
  ctx.fillStyle = "rgba(255,255,255,0.16)"
  ctx.beginPath()
  ctx.moveTo(-9, -41); ctx.lineTo(9, -41); ctx.lineTo(5, -24); ctx.lineTo(-5, -24); ctx.closePath()
  ctx.fill()
  ctx.fillStyle = "#181c28"
  rr(ctx, -12, -13, 24, 6.5, 2)
  ctx.fill()
  ctx.fillStyle = C.gold
  rr(ctx, -2, -14, 7.5, 8, 2)
  ctx.fill()

  // shoulder pauldron + collar scarf
  ctx.fillStyle = "#293145"
  ctx.beginPath()
  ctx.ellipse(-6, -39, 9.5, 7, -0.2, 0, TAU)
  ctx.fill()
  ctx.strokeStyle = "rgba(248,250,252,0.28)"
  ctx.lineWidth = 1.2
  ctx.stroke()
  ctx.fillStyle = mixHex(body, "#fbbf24", 0.22)
  rr(ctx, -12, -48, 24, 6.5, 3)
  ctx.fill()

  // head / helmet
  if (opts.helm) {
    // knight helmet with glowing visor + plume
    ctx.fillStyle = body
    ctx.beginPath()
    ctx.moveTo(-4, -74)
    ctx.quadraticCurveTo(-22, -80 + wave * 3, -28, -68 + wave * 4)
    ctx.quadraticCurveTo(-16, -68, -4, -66)
    ctx.closePath()
    ctx.fill()
    const hg = ctx.createLinearGradient(-12, -74, 14, -48)
    hg.addColorStop(0, "#cbd5e1")
    hg.addColorStop(0.5, "#64748b")
    hg.addColorStop(1, "#1e293b")
    ctx.fillStyle = hg
    rr(ctx, -13, -74, 27, 26, 11)
    ctx.fill()
    ctx.strokeStyle = "rgba(9,9,11,0.65)"
    ctx.lineWidth = 1.3
    ctx.stroke()
    // glowing visor slit
    ctx.fillStyle = "#090b10"
    rr(ctx, 1, -64, 12, 6, 2.5)
    ctx.fill()
    ctx.fillStyle = C.sky
    rr(ctx, 4, -62.5, 7.5, 3, 1.5)
    ctx.fill()
  } else {
    const hg = ctx.createRadialGradient(-3, -67, 2, 0, -61, 16)
    hg.addColorStop(0, "#fff5e8")
    hg.addColorStop(0.65, "#f9d6b3")
    hg.addColorStop(1, "#be7e62")
    ctx.fillStyle = hg
    ctx.beginPath()
    ctx.arc(1, -61, 14, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = "rgba(9,9,11,0.55)"
    ctx.lineWidth = 1.3
    ctx.stroke()
    // stylized swept hair + headband
    ctx.fillStyle = "#181c28"
    ctx.beginPath()
    ctx.arc(0, -63, 15, Math.PI * 0.85, Math.PI * 2.02)
    ctx.lineTo(13, -64)
    ctx.quadraticCurveTo(6, -69, -4, -64)
    ctx.lineTo(-14, -57)
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = body
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(-12, -66); ctx.lineTo(13, -64)
    ctx.stroke()
    // bright focused eye
    ctx.fillStyle = C.ink
    ctx.beginPath()
    ctx.ellipse(8.2, -60, 2.2, 3, 0, 0, TAU)
    ctx.fill()
    disc(ctx, 8.9, -61.3, 1, "#ffffff")
  }
  ctx.restore()
}

/** Bevelled metallic RPG greatsword with fuller, crossguard & rune glow. */
export function greatsword(ctx: CanvasRenderingContext2D, x: number, y: number, len: number, ang: number, glowCol = C.sky) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(ang)
  // hilt grip & pommel
  ctx.fillStyle = "#451a03"
  rr(ctx, -3, 2, 6, 16, 2)
  ctx.fill()
  disc(ctx, 0, 19, 4.5, C.gold)
  // metallic bevelled blade (left bright, right cool steel)
  ctx.fillStyle = "#f8fafc"
  ctx.beginPath()
  ctx.moveTo(-5.5, -2); ctx.lineTo(-4, -len * 0.82); ctx.lineTo(0, -len); ctx.lineTo(0, -2); ctx.closePath()
  ctx.fill()
  ctx.fillStyle = "#94a3b8"
  ctx.beginPath()
  ctx.moveTo(0, -2); ctx.lineTo(0, -len); ctx.lineTo(4, -len * 0.82); ctx.lineTo(5.5, -2); ctx.closePath()
  ctx.fill()
  // glowing rune fuller strip
  ctx.strokeStyle = glowCol
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.moveTo(0, -7); ctx.lineTo(0, -len * 0.72)
  ctx.stroke()
  // sculpted gold crossguard + core gem
  ctx.fillStyle = C.gold
  ctx.beginPath()
  ctx.moveTo(-13, -1); ctx.lineTo(-9, -5.5); ctx.lineTo(9, -5.5); ctx.lineTo(13, -1); ctx.lineTo(9, 2.5); ctx.lineTo(-9, 2.5); ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = "rgba(9,9,11,0.55)"
  ctx.lineWidth = 1
  ctx.stroke()
  disc(ctx, 0, -1.5, 2.6, glowCol)
  ctx.restore()
}

/** Glossy translucent RPG Slime creature with inner bubbles, rim highlight & expressive eyes. */
export function gameSlime(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx = 1,
  sy = 1,
  flash = 0,
  col = C.teal,
  squint = 0,
) {
  blob(ctx, x, y + 2, 34 * sx, 6.5, 0.5, "4,6,12")
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(sx, sy)
  // translucent jelly body
  const g = ctx.createRadialGradient(-10, -34, 4, 0, -20, 42)
  g.addColorStop(0, mixHex(mixHex(col, "#ffffff", 0.55), "#ffffff", flash))
  g.addColorStop(0.55, mixHex(col, "#ffffff", flash))
  g.addColorStop(1, mixHex(mixHex(col, "#042f2e", 0.58), "#ffffff", flash))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(-34, 0)
  ctx.bezierCurveTo(-37, -30, -20, -47, 0, -47)
  ctx.bezierCurveTo(20, -47, 37, -30, 34, 0)
  ctx.quadraticCurveTo(0, 4, -34, 0)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = alpha(mixHex(col, "#ffffff", 0.45), 0.5)
  ctx.lineWidth = 1.4
  ctx.stroke()
  // inner gelatin core & bubbles
  disc(ctx, 4, -14, 12, alpha(mixHex(col, "#0f172a", 0.3), 0.35))
  disc(ctx, -16, -12, 3.5, "rgba(255,255,255,0.22)")
  disc(ctx, 18, -16, 2.5, "rgba(255,255,255,0.18)")
  // crisp glossy crescent specular
  ctx.fillStyle = "rgba(255,255,255,0.58)"
  ctx.beginPath()
  ctx.ellipse(-12, -34, 9, 3.6, -0.52, 0, TAU)
  ctx.fill()
  disc(ctx, -22, -26, 2.2, "rgba(255,255,255,0.45)")
  // expressive eyes
  for (const ex of [-10, 10]) {
    if (squint > 0.4) {
      ctx.strokeStyle = C.ink
      ctx.lineWidth = 2.6
      ctx.lineCap = "round"
      ctx.beginPath()
      ctx.moveTo(ex - 4, -24); ctx.lineTo(ex + (ex < 0 ? 3 : -3), -21); ctx.lineTo(ex - 4 * Math.sign(ex), -18)
      ctx.stroke()
    } else {
      ctx.fillStyle = C.ink
      ctx.beginPath()
      ctx.ellipse(ex, -22, 3.6, 4.6, 0, 0, TAU)
      ctx.fill()
      disc(ctx, ex + 1.2, -24, 1.4, "#ffffff")
    }
  }
  ctx.restore()
}

/** Chiseled bevelled stone platform block for platformer/IK demos. */
export function stoneBlock(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, accent = "#38bdf8") {
  const g = ctx.createLinearGradient(0, y, 0, y + h)
  g.addColorStop(0, "#232a3b")
  g.addColorStop(1, "#121621")
  ctx.fillStyle = g
  rr(ctx, x, y, w, h, 4)
  ctx.fill()
  // top bevelled cap
  ctx.fillStyle = "#313b52"
  ctx.fillRect(x, y, w, 6)
  ctx.fillStyle = alpha(accent, 0.55)
  ctx.fillRect(x, y, w, 2)
  // subtle masonry seams
  ctx.strokeStyle = "rgba(9,11,16,0.55)"
  ctx.lineWidth = 1
  for (let bx = x + 32; bx < x + w - 12; bx += 34) {
    ctx.beginPath(); ctx.moveTo(bx, y + 6); ctx.lineTo(bx, y + 26); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(bx - 16, y + 26); ctx.lineTo(bx - 16, y + Math.min(h, 52)); ctx.stroke()
  }
  if (h > 28) {
    ctx.beginPath(); ctx.moveTo(x, y + 26); ctx.lineTo(x + w, y + 26); ctx.stroke()
  }
}

/** Layered bevelled obsidian-slate game ground */
export function ground(ctx: CanvasRenderingContext2D, y: number, top = C.floor2, bottom = C.floor) {
  const g = ctx.createLinearGradient(0, y, 0, H)
  g.addColorStop(0, top)
  g.addColorStop(1, bottom)
  ctx.fillStyle = g
  ctx.fillRect(0, y, W, H - y)
  // crisp bevelled top highlight + recessed shadow lip
  ctx.fillStyle = "rgba(248,250,252,0.14)"
  ctx.fillRect(0, y, W, 1.5)
  ctx.fillStyle = "rgba(0,0,0,0.3)"
  ctx.fillRect(0, y + 1.5, W, 3)
  // subtle perspective floor tiles
  ctx.strokeStyle = "rgba(248,250,252,0.035)"
  ctx.lineWidth = 1
  for (let tx = 0; tx <= W; tx += 48) {
    ctx.beginPath(); ctx.moveTo(tx, y + 4); ctx.lineTo(tx - 16, H); ctx.stroke()
  }
}

/** Second-order dynamics (spring with frequency f, damping z, response r). */
export class Spring {
  private k1 = 0
  private k2 = 0
  private k3 = 0
  xp: number
  y: number
  yd = 0
  constructor(f: number, z: number, r: number, x0 = 0) {
    this.set(f, z, r)
    this.xp = x0
    this.y = x0
  }
  set(f: number, z: number, r: number) {
    this.k1 = z / (Math.PI * f)
    this.k2 = 1 / ((TAU * f) * (TAU * f))
    this.k3 = (r * z) / (TAU * f)
  }
  update(T: number, x: number) {
    if (T <= 0) return this.y
    const xd = (x - this.xp) / T
    this.xp = x
    const k2s = Math.max(this.k2, (T * T) / 2 + (T * this.k1) / 2, T * this.k1)
    this.y += T * this.yd
    this.yd += (T * (x + this.k3 * xd - this.y - this.k1 * this.yd)) / k2s
    return this.y
  }
  reset(x: number) {
    this.xp = x
    this.y = x
    this.yd = 0
  }
}

/** Mini scalar raymarcher writing into a Buf. Keeps allocations out of the hot loop. */
export interface MarchScene {
  sdf: (x: number, y: number, z: number) => number
  /** camera */
  eye: [number, number, number]
  target: [number, number, number]
  fov?: number
  bound?: number // bounding sphere radius around origin
  steps?: number
  shade: (out: Float32Array, px: number, py: number, pz: number, nx: number, ny: number, nz: number, rx: number, ry: number, rz: number) => void
  bg: (out: Float32Array, u: number, v: number) => void
}

const OUT = new Float32Array(3)
export function march(buf: Buf, s: MarchScene) {
  const { w, h, d } = buf
  const [ex, ey, ez] = s.eye
  let fx = s.target[0] - ex, fy = s.target[1] - ey, fz = s.target[2] - ez
  let fl = hyp(fx, fy, fz); fx /= fl; fy /= fl; fz /= fl
  // right = f x up(0,1,0)
  let rx = -fz, rz = fx, ry = 0
  fl = hyp(rx, rz); rx /= fl; rz /= fl
  // up = r x f
  const ux = ry * fz - rz * fy, uy = rz * fx - rx * fz, uz = rx * fy - ry * fx
  const tanF = Math.tan(((s.fov ?? 40) * Math.PI) / 360)
  const aspect = w / h
  const B = s.bound ?? 2
  const steps = s.steps ?? 48
  const sdf = s.sdf
  const e = 0.0025
  for (let j = 0; j < h; j++) {
    const v = (1 - ((j + 0.5) / h) * 2) * tanF
    for (let i = 0; i < w; i++) {
      const u = (((i + 0.5) / w) * 2 - 1) * tanF * aspect
      let dx = fx + rx * u + ux * v, dy = fy + ry * u + uy * v, dz = fz + rz * u + uz * v
      const dl = hyp(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl
      // bounding sphere
      const b = ex * dx + ey * dy + ez * dz
      const c = ex * ex + ey * ey + ez * ez - B * B
      const disc2 = b * b - c
      let hit = false
      let t = 0
      if (disc2 > 0) {
        t = Math.max(0, -b - Math.sqrt(disc2))
        const tMax = -b + Math.sqrt(disc2)
        for (let k = 0; k < steps; k++) {
          const px = ex + dx * t, py = ey + dy * t, pz = ez + dz * t
          const dist = sdf(px, py, pz)
          if (dist < 0.0015 * (1 + t)) { hit = true; break }
          t += dist * 0.9
          if (t > tMax) break
        }
      }
      if (hit) {
        const px = ex + dx * t, py = ey + dy * t, pz = ez + dz * t
        // tetrahedron normal
        const a1 = sdf(px + e, py - e, pz - e)
        const a2 = sdf(px - e, py - e, pz + e)
        const a3 = sdf(px - e, py + e, pz - e)
        const a4 = sdf(px + e, py + e, pz + e)
        let nx = a1 - a2 - a3 + a4, ny = -a1 - a2 + a3 + a4, nz = -a1 + a2 - a3 + a4
        const nl = hyp(nx, ny, nz) || 1
        nx /= nl; ny /= nl; nz /= nl
        s.shade(OUT, px, py, pz, nx, ny, nz, dx, dy, dz)
      } else {
        s.bg(OUT, i / w, j / h)
      }
      const o = (j * w + i) * 4
      d[o] = OUT[0]; d[o + 1] = OUT[1]; d[o + 2] = OUT[2]; d[o + 3] = 255
    }
  }
}

/** Rotate a point around Y */
export function rotY(x: number, z: number, a: number): [number, number] {
  const c = Math.cos(a), s = Math.sin(a)
  return [x * c + z * s, -x * s + z * c]
}

/** draws a shadcn dark-glass telemetry graph frame */
export function graphFrame(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, title?: string) {
  ctx.fillStyle = "rgba(9,9,11,0.82)"
  rr(ctx, x, y, w, h, 8)
  ctx.fill()
  ctx.strokeStyle = "rgba(248,250,252,0.12)"
  ctx.lineWidth = 1
  ctx.stroke()
  if (title) {
    mono(ctx, title.toUpperCase(), x + 8, y + 10, C.dim, 8.5)
    ctx.fillStyle = "rgba(248,250,252,0.07)"
    ctx.fillRect(x + 1, y + 18, w - 2, 1)
  }
}

export function tri(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, s: number, col: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(a)
  ctx.fillStyle = col
  ctx.beginPath()
  ctx.moveTo(s, 0)
  ctx.lineTo(-s * 0.7, s * 0.55)
  ctx.lineTo(-s * 0.4, 0)
  ctx.lineTo(-s * 0.7, -s * 0.55)
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

export function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, rot = 0) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.fillStyle = col
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45
    const a = (i / 10) * TAU - Math.PI / 2
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
  }
  ctx.closePath()
  ctx.fill()
  ctx.restore()
}

/** Minted gold coin: dark milled edge, bevelled face, embossed star, travelling glint. */
export function coin(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, spin = 0) {
  const cs = Math.cos(spin)
  const sx = Math.max(0.16, Math.abs(cs))
  ctx.save()
  ctx.translate(x, y)
  // edge thickness shows when the coin turns side-on
  ctx.fillStyle = "#7a3f0d"
  ctx.beginPath(); ctx.ellipse(r * 0.14 * (1 - sx), 0, r * sx, r, 0, 0, TAU); ctx.fill()
  ctx.scale(sx, 1)
  const g = ctx.createLinearGradient(-r, -r, r, r)
  g.addColorStop(0, "#fff3b0"); g.addColorStop(0.45, C.gold); g.addColorStop(1, "#c2760c")
  ctx.fillStyle = g
  ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, TAU); ctx.fill()
  ctx.strokeStyle = "rgba(124,45,18,0.7)"; ctx.lineWidth = Math.max(0.8, r * 0.13)
  ctx.beginPath(); ctx.arc(0, 0, r * 0.66, 0, TAU); ctx.stroke()
  if (r > 5) {
    ctx.fillStyle = "rgba(146,64,14,0.75)"
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 === 0 ? r * 0.42 : r * 0.19
      const a = (i / 10) * TAU - Math.PI / 2
      ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
    }
    ctx.closePath(); ctx.fill()
  }
  ctx.fillStyle = "rgba(255,255,235,0.7)"
  ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.4, r * 0.3, r * 0.14, -0.7, 0, TAU); ctx.fill()
  ctx.restore()
}

// ---------------------------------------------------------------- painted props shared by every category
/** Additive soft light: torch pools, spell glow, emissive halos. */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a = 1) {
  if (r <= 0 || a <= 0) return
  const [cr, cg, cb] = hex(col)
  const g = ctx.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`)
  g.addColorStop(0.45, `rgba(${cr},${cg},${cb},${a * 0.36})`)
  g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`)
  ctx.save()
  ctx.globalCompositeOperation = "lighter"
  ctx.fillStyle = g
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
  ctx.restore()
}

/** Heavy outlined display text: damage numbers, banners, HUD counters. */
export function punchText(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number,
  fill = C.gold, edge = "#1c1007", align: CanvasTextAlign = "center", mono_ = false,
) {
  font(ctx, size, 800, mono_)
  ctx.textAlign = align
  ctx.textBaseline = "middle"
  ctx.lineJoin = "round"
  ctx.lineWidth = Math.max(2.5, size * 0.24)
  ctx.strokeStyle = edge
  ctx.strokeText(text, x, y)
  ctx.fillStyle = fill
  ctx.fillText(text, x, y)
}

/** Faceted brilliant-cut gem with a bright table and one dark pavilion facet. */
export function gem(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, col: string = C.mint, rot = 0) {
  const lite = mixHex(col, "#ffffff", 0.55), mid = col, dark = mixHex(col, "#052e2b", 0.55), deep = mixHex(col, "#020617", 0.7)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  const w = r * 0.92, sh = -r * 0.34, tw = r * 0.5, top = -r * 0.86
  const tri3 = (c: string, ...p: number[]) => {
    ctx.fillStyle = c
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5])
    if (p.length > 6) ctx.lineTo(p[6], p[7])
    ctx.closePath(); ctx.fill()
  }
  tri3(mid, -w, sh, -tw, top, -tw * 0.5, sh)
  tri3(lite, -tw, top, tw, top, tw * 0.5, sh, -tw * 0.5, sh)
  tri3(dark, tw, top, w, sh, tw * 0.5, sh)
  tri3(mid, -w, sh, -tw * 0.5, sh, 0, r)
  tri3(mixHex(col, "#ffffff", 0.22), -tw * 0.5, sh, tw * 0.5, sh, 0, r)
  tri3(deep, tw * 0.5, sh, w, sh, 0, r)
  ctx.strokeStyle = "rgba(9,11,16,0.6)"; ctx.lineWidth = Math.max(0.8, r * 0.1); ctx.lineJoin = "round"
  ctx.beginPath(); ctx.moveTo(-tw, top); ctx.lineTo(tw, top); ctx.lineTo(w, sh); ctx.lineTo(0, r); ctx.lineTo(-w, sh); ctx.closePath(); ctx.stroke()
  ctx.fillStyle = "rgba(255,255,255,0.85)"
  ctx.beginPath(); ctx.ellipse(-tw * 0.45, top + r * 0.22, r * 0.2, r * 0.07, -0.3, 0, TAU); ctx.fill()
  ctx.restore()
}

/** Banded treasure chest, origin at bottom centre. open 0..1 tips the lid back and lights the hoard. */
export function chest(ctx: CanvasRenderingContext2D, x: number, y: number, open = 0, s = 1) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  const bw = 66, bh = 32, o = clamp(open)
  // lid interior (seen as the lid tips back)
  if (o > 0.02) {
    const lh = 30 * o
    ctx.fillStyle = "#3b1a12"
    ctx.beginPath()
    ctx.moveTo(-bw / 2, -bh); ctx.lineTo(-bw / 2 + 4, -bh - lh)
    ctx.quadraticCurveTo(0, -bh - lh - 9 * o, bw / 2 - 4, -bh - lh)
    ctx.lineTo(bw / 2, -bh); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = C.gold; ctx.lineWidth = 2.2; ctx.stroke()
    ctx.fillStyle = "rgba(251,191,36,0.2)"
    ctx.fillRect(-bw / 2 + 6, -bh - lh + 2, bw - 12, Math.max(0, lh - 4))
    // hoard
    for (let i = 0; i < 7; i++) {
      const cx = -24 + i * 8, cy = -bh - 1 - Math.abs(Math.sin(i * 2.3)) * 5 * o
      disc(ctx, cx, cy, 5, i % 2 ? "#f59e0b" : C.gold)
      disc(ctx, cx - 1.2, cy - 1.4, 1.6, "rgba(255,255,235,0.7)")
    }
  }
  // body
  const g = ctx.createLinearGradient(0, -bh, 0, 0)
  g.addColorStop(0, "#a86a3c"); g.addColorStop(1, "#5f3418")
  ctx.fillStyle = g
  rr(ctx, -bw / 2, -bh, bw, bh, 5); ctx.fill()
  ctx.strokeStyle = "#2a1408"; ctx.lineWidth = 1.5; ctx.stroke()
  ctx.strokeStyle = "rgba(42,20,8,0.45)"; ctx.lineWidth = 1
  for (const px of [-18, 0, 18]) { ctx.beginPath(); ctx.moveTo(px, -bh + 2); ctx.lineTo(px, -2); ctx.stroke() }
  ctx.fillStyle = "rgba(255,236,200,0.18)"; ctx.fillRect(-bw / 2 + 2, -bh + 2, bw - 4, 2)
  // brass bands, corner caps and lock plate
  ctx.fillStyle = "#d99a1c"
  for (const px of [-bw / 2 + 5, bw / 2 - 12]) { ctx.fillRect(px, -bh, 7, bh) }
  ctx.fillStyle = "rgba(255,243,176,0.6)"
  for (const px of [-bw / 2 + 5, bw / 2 - 12]) { ctx.fillRect(px, -bh, 1.6, bh) }
  ctx.fillStyle = C.gold
  rr(ctx, -7, -bh - 1, 14, 16, 3); ctx.fill()
  ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = 1.1; ctx.stroke()
  disc(ctx, 0, -bh + 6, 2.4, "#451a03")
  ctx.fillStyle = "#451a03"; ctx.fillRect(-1, -bh + 6, 2, 5)
  // closed lid
  if (o <= 0.02) {
    const lg = ctx.createLinearGradient(0, -bh - 20, 0, -bh)
    lg.addColorStop(0, "#c4854f"); lg.addColorStop(1, "#8a5226")
    ctx.fillStyle = lg
    ctx.beginPath()
    ctx.moveTo(-bw / 2 - 1, -bh + 1); ctx.lineTo(-bw / 2 - 1, -bh - 9)
    ctx.quadraticCurveTo(0, -bh - 26, bw / 2 + 1, -bh - 9)
    ctx.lineTo(bw / 2 + 1, -bh + 1); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = "#2a1408"; ctx.lineWidth = 1.5; ctx.stroke()
    ctx.fillStyle = "#d99a1c"
    ctx.fillRect(-bw / 2 + 5, -bh - 12, 7, 13); ctx.fillRect(bw / 2 - 12, -bh - 12, 7, 13)
    ctx.fillStyle = C.gold
    rr(ctx, -7, -bh - 6, 14, 12, 3); ctx.fill()
  }
  ctx.restore()
}

/** Torch / brazier flame: teardrop that flickers and leans. */
export function flame(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, seed = 0) {
  const fl = 1 + noise1(t * 7, seed) * 0.2
  const lean = noise1(t * 5, seed + 3) * 3.2
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s * fl)
  for (const [k, col] of [[1, "#f97316"], [0.66, "#fbbf24"], [0.36, "#fff7d6"]] as const) {
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.moveTo(lean * k, -17 * k)
    ctx.bezierCurveTo(8 * k, -6 * k, 7 * k, 4, 0, 4)
    ctx.bezierCurveTo(-7 * k, 4, -8 * k, -6 * k, lean * k, -17 * k)
    ctx.fill()
  }
  ctx.restore()
}

/** Tiered conifer silhouette, origin at the base. lit paints the sunward (left) half. */
export function pine(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, col: string, lit?: string) {
  const w = h * 0.46
  ctx.fillStyle = col
  ctx.fillRect(x - h * 0.028, y - h * 0.14, h * 0.056, h * 0.14)
  for (let i = 0; i < 4; i++) {
    const ty = y - h * 0.09 - i * h * 0.2
    const tw = w * (1 - i * 0.21), th = h * 0.34 * (1 - i * 0.07)
    ctx.fillStyle = col
    ctx.beginPath()
    ctx.moveTo(x - tw / 2, ty)
    ctx.quadraticCurveTo(x - tw * 0.16, ty - th * 0.34, x, ty - th)
    ctx.quadraticCurveTo(x + tw * 0.16, ty - th * 0.34, x + tw / 2, ty)
    ctx.quadraticCurveTo(x, ty + th * 0.1, x - tw / 2, ty)
    ctx.fill()
    if (lit) {
      ctx.fillStyle = lit
      ctx.beginPath()
      ctx.moveTo(x - tw / 2, ty)
      ctx.quadraticCurveTo(x - tw * 0.16, ty - th * 0.34, x, ty - th)
      ctx.lineTo(x - tw * 0.06, ty - th * 0.06)
      ctx.quadraticCurveTo(x - tw * 0.3, ty + th * 0.02, x - tw / 2, ty)
      ctx.fill()
    }
  }
}

/** Layered broadleaf tree: forked trunk, shadowed underside, sunlit crown. Origin at the base. */
export function leafTree(
  ctx: CanvasRenderingContext2D, x: number, y: number, s = 1,
  o: { leaf?: string; lit?: string; dark?: string; trunk?: string; sway?: number; shadow?: boolean; seed?: number } = {},
) {
  const leaf = o.leaf ?? "#3f8a3a", lit = o.lit ?? "#9bd45a", dark = o.dark ?? "#1f5a33", trunk = o.trunk ?? "#4a2f1e"
  const sw = (o.sway ?? 0) * s, seed = o.seed ?? 0
  if (o.shadow !== false) blob(ctx, x + 8 * s, y + 1, 30 * s, 6 * s, 0.32, "12,30,10")
  ctx.fillStyle = trunk
  ctx.beginPath()
  ctx.moveTo(x - 5.5 * s, y)
  ctx.quadraticCurveTo(x - 2.6 * s, y - 16 * s, x - 3 * s + sw * 0.4, y - 34 * s)
  ctx.lineTo(x + 3 * s + sw * 0.4, y - 34 * s)
  ctx.quadraticCurveTo(x + 2.6 * s, y - 16 * s, x + 6 * s, y)
  ctx.closePath(); ctx.fill()
  ctx.strokeStyle = trunk; ctx.lineWidth = 3 * s; ctx.lineCap = "round"
  ctx.beginPath(); ctx.moveTo(x + sw * 0.3, y - 26 * s); ctx.lineTo(x - 14 * s + sw, y - 44 * s)
  ctx.moveTo(x + sw * 0.3, y - 28 * s); ctx.lineTo(x + 13 * s + sw, y - 46 * s); ctx.stroke()
  ctx.fillStyle = mixHex(trunk, "#ffd9a8", 0.3)
  ctx.fillRect(x - 3.6 * s, y - 30 * s, 1.8 * s, 28 * s)
  const cx = x + sw, cy = y - 54 * s
  const clump = (dx: number, dy: number, r: number, c: string) => disc(ctx, cx + dx * s + sw * (0.3 - dy / 60), cy + dy * s, r * s, c)
  const j = (k: number) => (hash2(seed + k, 7) - 0.5) * 4
  clump(-16 + j(1), 10, 17, dark); clump(15 + j(2), 11, 16, dark); clump(0, 14, 15, dark)
  clump(-20 + j(3), -2, 16, leaf); clump(18 + j(4), -3, 16, leaf); clump(0 + j(5), -12, 21, leaf); clump(2, 4, 18, leaf)
  clump(-11 + j(6), -15, 12, lit); clump(-20, -6, 8.5, lit); clump(4 + j(7), -22, 9.5, lit)
  clump(-13, -19, 5.5, mixHex(lit, "#fffbd0", 0.45))
}

/** Puffy flat-bottomed cloud. */
export function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, s = 1, col = "#ffffff", a = 0.9, under?: string) {
  ctx.save()
  ctx.globalAlpha *= a
  const puff = (dx: number, dy: number, rx: number, ry: number, c: string) => {
    ctx.fillStyle = c
    ctx.beginPath(); ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, TAU); ctx.fill()
  }
  if (under) puff(2, 3, 34, 7, under)
  puff(0, 0, 36, 8, col); puff(-17, -6, 15, 10, col); puff(3, -11, 19, 13, col); puff(23, -5, 13, 9, col)
  ctx.restore()
}

/** Songbird. flap = null perches (with optional peck dip); a number in [-1,1] flies with beating wings. */
export function bird(
  ctx: CanvasRenderingContext2D, x: number, y: number, s = 1,
  o: { flap?: number | null; col?: string; belly?: string; face?: number; peck?: number } = {},
) {
  const col = o.col ?? "#5b4b8a", belly = o.belly ?? "#f6c8a0", f = o.face ?? 1, peck = o.peck ?? 0
  const wing = mixHex(col, "#0f172a", 0.38)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s * f, s)
  if (o.flap == null) {
    ctx.strokeStyle = "#7c4a1e"; ctx.lineWidth = 1.1; ctx.lineCap = "round"
    ctx.beginPath(); ctx.moveTo(-1.5, -2); ctx.lineTo(-2.5, 1); ctx.moveTo(1.5, -2); ctx.lineTo(2, 1); ctx.stroke()
    ctx.rotate(peck * 0.5)
    ctx.fillStyle = wing
    ctx.beginPath(); ctx.moveTo(-5, -6); ctx.lineTo(-13, -3.5); ctx.lineTo(-12, -1); ctx.lineTo(-4, -3); ctx.fill()
    ctx.fillStyle = col
    ctx.beginPath(); ctx.ellipse(0, -6.5, 7, 5.2, -0.25, 0, TAU); ctx.fill()
    ctx.fillStyle = belly
    ctx.beginPath(); ctx.ellipse(1.6, -4.8, 4.6, 3.2, -0.2, 0, TAU); ctx.fill()
    ctx.fillStyle = wing
    ctx.beginPath(); ctx.ellipse(-2.2, -7, 4.6, 2.8, 0.35, 0, TAU); ctx.fill()
    ctx.fillStyle = col
    ctx.beginPath(); ctx.arc(5, -11, 4, 0, TAU); ctx.fill()
    ctx.fillStyle = C.gold
    ctx.beginPath(); ctx.moveTo(8.3, -12); ctx.lineTo(12.5, -10.6); ctx.lineTo(8.3, -9.4); ctx.fill()
    disc(ctx, 6.1, -11.8, 1.15, "#0b0b10"); disc(ctx, 6.45, -12.15, 0.4, "#ffffff")
  } else {
    const fl = o.flap
    ctx.fillStyle = wing
    ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(-12, 2.2); ctx.lineTo(-11, -1.6); ctx.fill()
    for (const k of [0.75, 1]) {
      ctx.fillStyle = k < 1 ? wing : mixHex(col, "#ffffff", 0.12)
      ctx.beginPath()
      ctx.moveTo(-3, -1)
      ctx.quadraticCurveTo(-4 * k, -10 * fl * k - 2, -1 - 8 * k, -15 * fl * k)
      ctx.quadraticCurveTo(1, -7 * fl * k, 4, -1)
      ctx.fill()
    }
    ctx.fillStyle = col
    ctx.beginPath(); ctx.ellipse(0, 0, 7, 3.6, -0.08, 0, TAU); ctx.fill()
    ctx.fillStyle = belly
    ctx.beginPath(); ctx.ellipse(1, 1.2, 4.6, 2, -0.08, 0, TAU); ctx.fill()
    ctx.fillStyle = col
    ctx.beginPath(); ctx.arc(6.4, -1.4, 3.3, 0, TAU); ctx.fill()
    ctx.fillStyle = C.gold
    ctx.beginPath(); ctx.moveTo(9, -2.3); ctx.lineTo(12.6, -1.2); ctx.lineTo(9, -0.2); ctx.fill()
    disc(ctx, 7.3, -2, 0.95, "#0b0b10")
  }
  ctx.restore()
}

/** Butterfly with a soft emissive halo. flap in [0,1] folds the wings. */
export function butterfly(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, flap: number, col: string, halo = 0.5) {
  if (halo > 0) glow(ctx, x, y, 15 * s, col, halo * 0.5)
  const k = 0.18 + 0.82 * flap
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(s, s)
  for (const side of [-1, 1]) {
    ctx.fillStyle = col
    ctx.beginPath(); ctx.ellipse(side * 4.4 * k, -2.4, 4.6 * k, 5.2, side * 0.5, 0, TAU); ctx.fill()
    ctx.fillStyle = mixHex(col, "#3b0764", 0.35)
    ctx.beginPath(); ctx.ellipse(side * 3.4 * k, 3, 3.3 * k, 3.6, -side * 0.4, 0, TAU); ctx.fill()
    ctx.fillStyle = "rgba(255,255,255,0.8)"
    ctx.beginPath(); ctx.arc(side * 5 * k, -3.4, 1.1, 0, TAU); ctx.fill()
  }
  ctx.fillStyle = "#1c1917"
  rr(ctx, -0.8, -5, 1.6, 10, 0.8); ctx.fill()
  ctx.restore()
}

/** Noise ridge silhouette filled down to the bottom of the stage. */
export function ridge(
  ctx: CanvasRenderingContext2D, baseY: number, amp: number, col: string | CanvasGradient, seed: number,
  off = 0, freq = 0.008, jag = 0.14,
) {
  ctx.fillStyle = col
  ctx.beginPath()
  ctx.moveTo(0, H)
  for (let x = 0; x <= W; x += 5) {
    const wx = x + off
    ctx.lineTo(x, baseY - (noise1(wx * freq, seed) * 0.5 + 0.5) * amp - noise1(wx * freq * 4.3, seed + 5) * amp * jag)
  }
  ctx.lineTo(W, H)
  ctx.fill()
}
export const ridgeY = (x: number, baseY: number, amp: number, seed: number, off = 0, freq = 0.008, jag = 0.14) =>
  baseY - (noise1((x + off) * freq, seed) * 0.5 + 0.5) * amp - noise1((x + off) * freq * 4.3, seed + 5) * amp * jag

/** Daylight sky: gradient, soft sun bloom and drifting clouds above the horizon hz. */
export function daySky(
  ctx: CanvasRenderingContext2D, t: number, hz: number,
  o: { top?: string; bottom?: string; sun?: [number, number] | null; clouds?: number; cloudCol?: string } = {},
) {
  const g = ctx.createLinearGradient(0, 0, 0, hz + 8)
  g.addColorStop(0, o.top ?? "#5ea3ea")
  g.addColorStop(1, o.bottom ?? "#fbe6c0")
  ctx.fillStyle = g
  ctx.fillRect(0, 0, W, hz + 8)
  if (o.sun) {
    const [sx, sy] = o.sun
    const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, 110)
    sg.addColorStop(0, "rgba(255,252,232,1)"); sg.addColorStop(0.12, "rgba(255,244,205,0.85)")
    sg.addColorStop(0.4, "rgba(255,226,160,0.3)"); sg.addColorStop(1, "rgba(255,220,150,0)")
    ctx.fillStyle = sg
    ctx.fillRect(0, 0, W, hz + 8)
  }
  const n = o.clouds ?? 4
  for (let i = 0; i < n; i++) {
    const sp = 5 + hash2(i, 31) * 9
    const x = ((hash2(i, 32) * 640 + t * sp) % 640) - 80
    const y = hz * (0.2 + hash2(i, 33) * 0.42)
    cloud(ctx, x, y, 0.7 + hash2(i, 34) * 0.7, o.cloudCol ?? "#fffaf0", 0.88, "rgba(160,170,205,0.45)")
  }
}

/** Painted meadow floor: gradient, mottled light patches and flower specks below y0. */
export function grassField(ctx: CanvasRenderingContext2D, y0: number, top = "#93c765", bottom = "#4b873a", seed = 1, flowers = true) {
  const g = ctx.createLinearGradient(0, y0, 0, H)
  g.addColorStop(0, top); g.addColorStop(1, bottom)
  ctx.fillStyle = g
  ctx.fillRect(0, y0, W, H - y0)
  const span = H - y0
  for (let i = 0; i < 26; i++) {
    const d = hash2(i, seed + 40)
    const y = y0 + d * d * span, x = hash2(i, seed + 41) * W, sc = 0.45 + (y - y0) / span
    ctx.fillStyle = i % 3 ? "rgba(214,240,150,0.16)" : "rgba(26,74,40,0.16)"
    ctx.beginPath(); ctx.ellipse(x, y, 46 * sc, 6.5 * sc, 0, 0, TAU); ctx.fill()
  }
  if (flowers) for (let i = 0; i < 34; i++) {
    const d = hash2(i, seed + 50)
    const y = y0 + 6 + d * (span - 10), x = hash2(i, seed + 51) * W, sc = 0.5 + (y - y0) / span
    disc(ctx, x, y, 1.5 * sc, ["#fff7d6", "#fda4af", "#fde047", "#ffffff"][i % 4])
  }
}
