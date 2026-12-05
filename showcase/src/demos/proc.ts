import {
  Buf, C, H, W, TAU, alpha, caption, clamp, glow, graphFrame, hash2, hex, layer, lerp, line, march, mono, perlin3,
  pill, ramp, ring, rng, rr, simplex2, stage, state, valueNoise2, worley2, hyp, type DemoSpec, type RGB,
} from "./kit"

const seg = (key: string, label: string, opts: [string, string][], def: string) => ({
  kind: "segment" as const, key, label, options: opts.map(([value, l]) => ({ value, label: l })), default: def,
})
const sl = (key: string, label: string, min: number, max: number, step: number, def: number, unit = "") => ({
  kind: "slider" as const, key, label, min, max, step, default: def, unit,
})
const toS = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.pow(v, 1 / 2.2) * 255)

// ------------------------------------------------------------------ 54 noise fields
const noiseFields: DemoSpec = {
  id: "noise-fields",
  controls: [seg("mode", "Noise", [["value", "Value"], ["perlin", "Perlin"], ["simplex", "Simplex"], ["worley", "Worley"]], "perlin"), sl("scale", "Frequency", 1, 10, 0.5, 4)],
  create() {
    const BW = 200, BH = 125
    const buf = new Buf(BW, BH)
    const stops: RGB[] = ["#090f1e", "#1e3a5f", "#14b8a6", "#84cc16", "#fde047", "#f97316"].map(hex)
    const slice = new Float32Array(BW)
    return {
      frame({ ctx, t, p }) {
        const mode = p.mode as string
        const f = (p.scale as number) / BW * 1.6
        const d = buf.d
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const u = x * f + t * 0.15, v = y * f
            let n: number, tint = 1
            if (mode === "value") n = valueNoise2(u, v + t * 0.1)
            else if (mode === "perlin") n = perlin3(u, v, t * 0.25) * 0.75 + 0.5
            else if (mode === "simplex") n = simplex2(u, v + t * 0.1) * 0.5 + 0.5
            else { const [dd, id] = worley2(u, v, t); n = clamp(dd * 1.1); tint = 0.85 + id * 0.3 }
            n = clamp(n)
            if (y === (BH >> 1)) slice[x] = n
            const c = ramp(stops, n)
            const o = (y * BW + x) * 4
            d[o] = c[0] * tint; d[o + 1] = c[1] * tint; d[o + 2] = c[2] * tint; d[o + 3] = 255
          }
        buf.draw(ctx)
        ctx.fillStyle = "rgba(9,11,16,0.72)"
        ctx.fillRect(0, 222, W, 78)
        line(ctx, 0, 222.5, W, 222.5, "rgba(255,255,255,0.1)", 1)
        ctx.strokeStyle = C.gold
        ctx.lineWidth = 2
        ctx.beginPath()
        for (let x = 0; x < BW; x++) { const xx = (x / (BW - 1)) * W, yy = 290 - slice[x] * 62; x ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy) }
        ctx.stroke()
        line(ctx, 0, 150, W, 150, alpha(C.gold, 0.4), 1)
        caption(ctx, "1D slice along the gold line", 12, 232, C.cream, 10)
        const notes: Record<string, string> = {
          value: "Value: blocky, grid-aligned lumps",
          perlin: "Perlin: smooth gradient hills",
          simplex: "Simplex: no grid bias, cheaper in 3D",
          worley: "Worley: cells, cracks, scales, caustics",
        }
        pill(ctx, notes[mode], 12, 12, mode === "value" ? "warm" : "good")
      },
    }
  },
}

// ------------------------------------------------------------------ 55 domain warping
const WARP: RGB[] = ["#090d16", "#182947", "#7c2d4a", "#ea580c", "#fbbf24", "#fef3c7"].map(hex)
const warp: DemoSpec = {
  id: "domain-warping",
  controls: [sl("k", "Warp strength", 0, 4, 0.1, 2.6)],
  create() {
    const BW = 160, BH = 100
    const buf = new Buf(BW, BH)
    const fbm = (x: number, y: number, z: number) => {
      let a = 0.5, f = 1, s = 0
      for (let i = 0; i < 4; i++) { s += a * perlin3(x * f, y * f, z + i * 3.1); f *= 2.03; a *= 0.5 }
      return s
    }
    let n = 0
    return {
      frame({ ctx, t, p }) {
        const k = p.k as number
        n++
        if (n % 2 === 1 || n < 3) {
          const d = buf.d
          const z = t * 0.06
          for (let y = 0; y < BH; y++)
            for (let x = 0; x < BW; x++) {
              const px = x / 48, py = y / 48
              const qx = fbm(px, py, z), qy = fbm(px + 5.2, py + 1.3, z)
              const rx = fbm(px + k * qx + 1.7, py + k * qy + 9.2, z + 0.5), ry = fbm(px + k * qx + 8.3, py + k * qy + 2.8, z + 0.5)
              const v = fbm(px + k * rx, py + k * ry, z + 1) * 0.9 + 0.5
              const q = clamp(hyp(qx, qy) * 1.1), rr2 = clamp(Math.abs(rx) * 1.6)
              const base = ramp(WARP, clamp(v * 1.05))
              let r = base[0] / 255, g = base[1] / 255, b = base[2] / 255
              r = lerp(r, 0.2, rr2 * 0.4); g = lerp(g, 0.62, rr2 * 0.32); b = lerp(b, 0.68, rr2 * 0.45)
              r = lerp(r, 1.0, q * q * 0.28); g = lerp(g, 0.86, q * q * 0.22); b = lerp(b, 0.62, q * q * 0.12)
              const o = (y * BW + x) * 4
              d[o] = r * 255; d[o + 1] = g * 255; d[o + 2] = b * 255; d[o + 3] = 255
            }
        }
        buf.draw(ctx)
        mono(ctx, k < 0.05 ? "f(p)" : `f(p + ${k.toFixed(1)}·f(p + ${k.toFixed(1)}·f(p)))`, 14, 286, C.cream, 12)
        state(ctx, k < 0.3 ? "Plain fBm: generic clouds" : "Domain warped: marbled, painterly flow", k >= 0.3)
      },
    }
  },
}

// ------------------------------------------------------------------ 56 poisson disc
const poisson: DemoSpec = {
  id: "poisson-disc",
  controls: [seg("mode", "Placement", [["grid", "Grid"], ["random", "Random"], ["poisson", "Poisson-disc"]], "poisson"), sl("r", "Min distance", 14, 40, 1, 24, " px")],
  create() {
    let pts: [number, number][] = []
    let active: number[] = []
    let gridA: Int32Array = new Int32Array(0)
    let cs = 1, gw = 1, gh = 1, R = 0, seed = 1, doneT = -1
    let r = rng(1)
    const x0 = 20, y0 = 40, w = 440, h = 240
    const reset = (rad: number) => {
      R = rad; cs = R / Math.SQRT2
      gw = Math.ceil(w / cs); gh = Math.ceil(h / cs)
      gridA = new Int32Array(gw * gh).fill(-1)
      r = rng(seed++)
      pts = []; active = []
      const p0: [number, number] = [w * 0.5, h * 0.5]
      pts.push(p0); active.push(0)
      gridA[Math.floor(p0[1] / cs) * gw + Math.floor(p0[0] / cs)] = 0
      doneT = -1
    }
    const step = (n: number) => {
      for (let s = 0; s < n && active.length; s++) {
        const ai = Math.floor(r() * active.length)
        const [px, py] = pts[active[ai]]
        let found = false
        for (let k = 0; k < 24; k++) {
          const a = r() * TAU, d = R * (1 + r())
          const nx = px + Math.cos(a) * d, ny = py + Math.sin(a) * d
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue
          const gx = Math.floor(nx / cs), gy = Math.floor(ny / cs)
          let ok = true
          for (let j = Math.max(0, gy - 2); j <= Math.min(gh - 1, gy + 2) && ok; j++)
            for (let i = Math.max(0, gx - 2); i <= Math.min(gw - 1, gx + 2); i++) {
              const q = gridA[j * gw + i]
              if (q >= 0 && (pts[q][0] - nx) ** 2 + (pts[q][1] - ny) ** 2 < R * R) { ok = false; break }
            }
          if (ok) {
            pts.push([nx, ny]); active.push(pts.length - 1); gridA[gy * gw + gx] = pts.length - 1
            found = true; break
          }
        }
        if (!found) active.splice(ai, 1)
      }
    }
    reset(24)
    // tree sprites, painted once: sunlit crown (light from upper-left), mid mass, shadowed underside, trunk
    type Cx = CanvasRenderingContext2D
    const SPR = 3
    const sprite = (paint: (c: Cx) => void) => { const l = layer(44, 52, SPR); l.c.translate(22, 46); paint(l.c); return l.canvas }
    const dsc = (c: Cx, x: number, y: number, r: number, col: string) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill() }
    const oak = (dark: string, mid: string, lit: string, hi: string) => sprite((c) => {
      c.fillStyle = "#4a2f1e"; c.fillRect(-2, -12, 4, 13)
      c.fillStyle = "#7a5234"; c.fillRect(-2, -12, 1.4, 13)
      dsc(c, 5, -19, 11, dark); dsc(c, -6, -17, 10, dark); dsc(c, 0, -14, 9, dark)
      dsc(c, -5, -22, 10.5, mid); dsc(c, 5, -24, 10, mid); dsc(c, 0, -29, 9.5, mid)
      dsc(c, -6, -27, 6.5, lit); dsc(c, 1, -32, 5.5, lit); dsc(c, -9, -21, 4.2, lit)
      dsc(c, -7.5, -29.5, 2.6, hi)
    })
    const conifer = sprite((c) => {
      c.fillStyle = "#4a2f1e"; c.fillRect(-1.5, -8, 3, 9)
      for (let i = 0; i < 4; i++) {
        const ty = -5 - i * 8, tw = 22 - i * 4.4
        c.fillStyle = "#1c5038"
        c.beginPath(); c.moveTo(-tw / 2, ty); c.lineTo(0, ty - 14); c.lineTo(tw / 2, ty); c.quadraticCurveTo(0, ty + 2.5, -tw / 2, ty); c.fill()
        c.fillStyle = "#3f8f5c"
        c.beginPath(); c.moveTo(-tw / 2, ty); c.lineTo(0, ty - 14); c.lineTo(-1.5, ty + 0.8); c.quadraticCurveTo(-tw * 0.3, ty + 1.6, -tw / 2, ty); c.fill()
      }
      c.fillStyle = "#b4e08a"; c.beginPath(); c.moveTo(-3.5, -31); c.lineTo(0, -43); c.lineTo(-0.6, -31); c.fill()
    })
    const SPRITES = [
      oak("#1f5a33", "#3c8a3a", "#7cc152", "#d6f08f"), oak("#255f3a", "#4a9a46", "#9bd45a", "#ecf9a8"), conifer,
      oak("#1c5236", "#2f7a4a", "#5fb06a", "#c0ecb0"), oak("#8a4a16", "#d27a22", "#f2b23e", "#ffe69a"),
    ]
    // painted clearing, baked once
    const meadow = layer(w, h, 2)
    {
      const m = meadow.c
      const mg = m.createLinearGradient(0, 0, 0, h)
      mg.addColorStop(0, "#86b95a"); mg.addColorStop(1, "#5c9446")
      m.fillStyle = mg; m.fillRect(0, 0, w, h)
      for (let i = 0; i < 90; i++) {
        m.fillStyle = i % 3 ? "rgba(190,226,120,0.2)" : "rgba(40,96,52,0.2)"
        m.beginPath(); m.ellipse(hash2(i, 1) * w, hash2(i, 2) * h, 12 + hash2(i, 3) * 26, 5 + hash2(i, 4) * 8, hash2(i, 5) * 3, 0, TAU); m.fill()
      }
      for (let i = 0; i < 120; i++) dsc(m, hash2(i, 6) * w, hash2(i, 7) * h, 0.9 + hash2(i, 8) * 0.7, ["#fff7d6", "#fda4af", "#fde047"][i % 3])
      m.strokeStyle = "rgba(32,84,44,0.5)"; m.lineWidth = 1; m.lineCap = "round"
      m.beginPath()
      for (let i = 0; i < 260; i++) { const gx = hash2(i, 9) * w, gy = hash2(i, 10) * h; m.moveTo(gx, gy); m.lineTo(gx + 1.5, gy - 4) }
      m.stroke()
    }
    return {
      frame({ ctx, t, p }) {
        const mode = p.mode
        const rad = p.r as number
        if (Math.abs(rad - R) > 0.5) reset(rad)
        if (active.length) step(6)
        else if (doneT < 0) doneT = t
        else if (t - doneT > 2.2) reset(rad)
        stage(ctx)
        ctx.save()
        rr(ctx, x0, y0, w, h, 12); ctx.clip()
        ctx.drawImage(meadow.canvas, x0, y0, w, h)
        let show: [number, number][] = pts
        const count = Math.max(pts.length, 8)
        if (mode === "grid") {
          const cols = Math.round(Math.sqrt((count * w) / h)), rows = Math.round(count / cols)
          show = []
          for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) show.push([(i + 0.5) * (w / cols), (j + 0.5) * (h / rows)])
        } else if (mode === "random") {
          const rr2 = rng(7)
          show = Array.from({ length: count }, () => [rr2() * w, rr2() * h] as [number, number])
        }
        const sorted = show.slice().sort((a, b) => a[1] - b[1])
        const base = clamp(R / 24, 0.72, 1.5) * 0.76
        // long cast shadows first, so no tree shadows another tree's crown
        ctx.fillStyle = "rgba(18,50,24,0.34)"
        sorted.forEach(([px, py]) => {
          const s = base * (0.8 + hash2(Math.floor(px * 7), Math.floor(py * 13)) * 0.45)
          ctx.beginPath(); ctx.ellipse(x0 + px + 9 * s, y0 + py + 2.5 * s, 13 * s, 4.6 * s, 0.22, 0, TAU); ctx.fill()
        })
        sorted.forEach(([px, py]) => {
          const hsh = hash2(Math.floor(px * 7), Math.floor(py * 13))
          const s = base * (0.8 + hsh * 0.45)
          const v = Math.floor(hash2(Math.floor(py * 5), Math.floor(px * 11)) * 5.6)
          const sway = Math.sin(t * 1.4 + px * 0.05 + py * 0.03) * 0.02
          ctx.save()
          ctx.translate(x0 + px, y0 + py + 2); ctx.rotate(sway); ctx.scale(s, s)
          ctx.drawImage(SPRITES[v > 4 ? 0 : v], -22, -46, 44, 52)
          ctx.restore()
        })
        if (mode === "poisson" && active.length) {
          active.slice(0, 40).forEach((ai) => {
            const [px, py] = pts[ai]
            ring(ctx, x0 + px, y0 + py, R, alpha(C.gold, 0.5), 1.2)
          })
        }
        ctx.restore()
        ctx.strokeStyle = "rgba(248,250,252,0.16)"; ctx.lineWidth = 1.2
        rr(ctx, x0, y0, w, h, 12); ctx.stroke()
        const label = mode === "grid" ? "Grid: an orchard, not a forest" : mode === "random" ? "White noise: clumps & bald patches" : active.length ? `Bridson growing… ${pts.length} trees` : `Poisson: ${pts.length} trees, natural spacing`
        state(ctx, label, mode === "poisson")
      },
    }
  },
}

// ------------------------------------------------------------------ 57 wave function collapse
const TILES: { name: string; col: string; w: number }[] = [
  { name: "deep", col: "#1d3f73", w: 3 },
  { name: "sea", col: "#2f6fb0", w: 3 },
  { name: "sand", col: "#e8cf8e", w: 1.6 },
  { name: "grass", col: "#7cb35a", w: 3 },
  { name: "forest", col: "#3f7a3a", w: 2.2 },
  { name: "rock", col: "#8f8696", w: 1.4 },
  { name: "snow", col: "#f4f1ec", w: 0.8 },
]
const wfc: DemoSpec = {
  id: "wfc",
  controls: [seg("run", "Run", [["auto", "Auto"], ["manual", "Manual"]], "auto"), { kind: "action", action: "step", label: "Step WFC", icon: "step" }, { kind: "action", action: "restart", label: "Restart", icon: "refresh" }],
  create() {
    const GW = 22, GH = 12, T = TILES.length
    const cells: number[] = new Array(GW * GH)
    const ALL = (1 << T) - 1
    let r = rng(3), doneT = -1, last = -1, fails = 0, acc = 0
    let wave: number[] = []
    const allowed = (m: number) => {
      let out = 0
      for (let i = 0; i < T; i++) if (m & (1 << i)) out |= (1 << i) | (i > 0 ? 1 << (i - 1) : 0) | (i < T - 1 ? 1 << (i + 1) : 0)
      return out
    }
    const bits = (m: number) => { let c = 0; while (m) { c += m & 1; m >>= 1 } return c }
    const restart = () => { cells.fill(ALL); doneT = -1; last = -1; r = rng(Math.floor(Math.random() * 1e6)); wave = [] }
    restart()
    const stepOnce = () => {
      // lowest entropy (weighted) cell
      let best = -1, bestE = 1e9
      for (let i = 0; i < cells.length; i++) {
        const c = bits(cells[i])
        if (c <= 1) continue
        let sw = 0, swl = 0
        for (let k = 0; k < T; k++) if (cells[i] & (1 << k)) { sw += TILES[k].w; swl += TILES[k].w * Math.log(TILES[k].w) }
        const e = Math.log(sw) - swl / sw + r() * 1e-3
        if (e < bestE) { bestE = e; best = i }
      }
      if (best < 0) return false
      let sw = 0
      for (let k = 0; k < T; k++) if (cells[best] & (1 << k)) sw += TILES[k].w
      let pick = r() * sw, choice = 0
      for (let k = 0; k < T; k++) if (cells[best] & (1 << k)) { pick -= TILES[k].w; if (pick <= 0) { choice = k; break } }
      cells[best] = 1 << choice
      last = best
      wave = []
      const stack = [best]
      while (stack.length) {
        const i = stack.pop()!
        const x = i % GW, y = (i / GW) | 0
        const al = allowed(cells[i])
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy
          if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue
          const j = ny * GW + nx
          const nv = cells[j] & al
          if (nv !== cells[j]) {
            cells[j] = nv
            if (nv === 0) { fails++; restart(); return true }
            wave.push(j)
            stack.push(j)
          }
        }
      }
      return true
    }
    let pend: string | null = null
    // illustrated terrain tiles, painted once at 3x: deep sea, coast, dunes, meadow, pines, crags, snow caps
    type Cx = CanvasRenderingContext2D
    const tileArt: ((c: Cx) => void)[] = [
      (c) => {
        const g = c.createLinearGradient(0, 0, 0, 20); g.addColorStop(0, "#1b4486"); g.addColorStop(1, "#122f63")
        c.fillStyle = g; c.fillRect(0, 0, 20, 20)
        c.strokeStyle = "rgba(160,200,255,0.3)"; c.lineWidth = 1.1
        c.beginPath(); c.moveTo(3, 7); c.quadraticCurveTo(6, 4.6, 9, 7); c.moveTo(11, 14); c.quadraticCurveTo(14, 11.6, 17, 14); c.stroke()
      },
      (c) => {
        const g = c.createLinearGradient(0, 0, 0, 20); g.addColorStop(0, "#3d92d8"); g.addColorStop(1, "#2a72b8")
        c.fillStyle = g; c.fillRect(0, 0, 20, 20)
        c.strokeStyle = "rgba(255,255,255,0.75)"; c.lineWidth = 1.3; c.lineCap = "round"
        c.beginPath(); c.moveTo(2.5, 6.5); c.quadraticCurveTo(5.5, 4, 8.5, 6.5); c.quadraticCurveTo(11.5, 9, 14.5, 6.5)
        c.moveTo(7, 14.5); c.quadraticCurveTo(10, 12, 13, 14.5); c.quadraticCurveTo(15.5, 16.6, 18, 14.5); c.stroke()
      },
      (c) => {
        c.fillStyle = "#f0d896"; c.fillRect(0, 0, 20, 20)
        c.fillStyle = "#dcbb72"
        c.beginPath(); c.moveTo(0, 13); c.quadraticCurveTo(6, 6, 13, 11); c.quadraticCurveTo(16, 13, 20, 10); c.lineTo(20, 15); c.quadraticCurveTo(12, 17, 0, 16); c.fill()
        c.fillStyle = "#fff0bd"
        c.beginPath(); c.moveTo(1, 11.5); c.quadraticCurveTo(6, 5.4, 12, 9.6); c.quadraticCurveTo(6, 8, 1, 11.5); c.fill()
        c.fillStyle = "#c9a45c"; for (const [x, y] of [[4, 4], [15, 5], [9, 18], [17, 17]]) c.fillRect(x, y, 1, 1)
      },
      (c) => {
        const g = c.createLinearGradient(0, 0, 0, 20); g.addColorStop(0, "#93cc66"); g.addColorStop(1, "#78b452")
        c.fillStyle = g; c.fillRect(0, 0, 20, 20)
        c.strokeStyle = "#4f8f3c"; c.lineWidth = 1.1; c.lineCap = "round"
        c.beginPath()
        for (const [x, y] of [[4, 8], [13, 6], [9, 15], [16, 15]]) { c.moveTo(x - 2, y - 3); c.lineTo(x, y); c.lineTo(x + 2, y - 3); c.moveTo(x, y); c.lineTo(x, y - 4) }
        c.stroke()
        c.fillStyle = "#fff7d6"; c.fillRect(6, 3.5, 1.6, 1.6); c.fillStyle = "#fda4af"; c.fillRect(15, 10, 1.6, 1.6)
      },
      (c) => {
        c.fillStyle = "#4c9248"; c.fillRect(0, 0, 20, 20)
        const tree = (x: number, y: number, s: number) => {
          c.fillStyle = "rgba(14,44,24,0.35)"; c.beginPath(); c.ellipse(x + 2.4 * s, y + 0.6, 4.4 * s, 1.6 * s, 0, 0, TAU); c.fill()
          for (let i = 0; i < 3; i++) {
            const ty = y - i * 3.4 * s, tw = (7.6 - i * 1.9) * s
            c.fillStyle = "#17482f"; c.beginPath(); c.moveTo(x - tw / 2, ty); c.lineTo(x, ty - 5.4 * s); c.lineTo(x + tw / 2, ty); c.fill()
            c.fillStyle = "#3f9458"; c.beginPath(); c.moveTo(x - tw / 2, ty); c.lineTo(x, ty - 5.4 * s); c.lineTo(x - 0.5, ty); c.fill()
          }
        }
        tree(13.5, 10, 0.85); tree(5.5, 13.5, 0.95); tree(13, 18.5, 1.05)
      },
      (c) => {
        c.fillStyle = "#8f8a9e"; c.fillRect(0, 0, 20, 20)
        c.fillStyle = "rgba(20,18,34,0.3)"; c.beginPath(); c.ellipse(11, 17.2, 9, 2.2, 0, 0, TAU); c.fill()
        c.fillStyle = "#55506a"; c.beginPath(); c.moveTo(9, 3); c.lineTo(18.5, 17); c.lineTo(8, 17); c.fill()
        c.fillStyle = "#d6d1e0"; c.beginPath(); c.moveTo(9, 3); c.lineTo(8, 17); c.lineTo(1.5, 17); c.fill()
        c.fillStyle = "#6c6680"; c.beginPath(); c.moveTo(15, 9); c.lineTo(19.5, 17); c.lineTo(12, 17); c.fill()
        c.fillStyle = "#b9b3c8"; c.beginPath(); c.moveTo(15, 9); c.lineTo(12, 17); c.lineTo(10.6, 17); c.fill()
        c.strokeStyle = "rgba(30,26,46,0.5)"; c.lineWidth = 0.8
        c.beginPath(); c.moveTo(9, 3); c.lineTo(8.4, 9); c.lineTo(10, 12); c.stroke()
      },
      (c) => {
        c.fillStyle = "#eef3fb"; c.fillRect(0, 0, 20, 20)
        c.fillStyle = "rgba(100,120,170,0.3)"; c.beginPath(); c.ellipse(11, 17.4, 9, 2, 0, 0, TAU); c.fill()
        c.fillStyle = "#8ea2c6"; c.beginPath(); c.moveTo(10, 2.5); c.lineTo(18.6, 17); c.lineTo(9, 17); c.fill()
        c.fillStyle = "#cfdaee"; c.beginPath(); c.moveTo(10, 2.5); c.lineTo(9, 17); c.lineTo(1.6, 17); c.fill()
        c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(10, 2.5); c.lineTo(13.4, 8.4); c.lineTo(11.4, 7.4); c.lineTo(10, 9.6); c.lineTo(8.2, 7.6); c.lineTo(6.4, 8.8); c.fill()
        c.fillStyle = "#ffffff"; for (const [x, y] of [[3, 4], [16, 5], [4, 12]]) c.fillRect(x, y, 1.2, 1.2)
      },
    ]
    const tiles = tileArt.map((fn) => {
      const l = layer(20, 20, 3)
      fn(l.c)
      // tile bevel: light on the top-left edge, shade on the bottom-right
      l.c.fillStyle = "rgba(255,255,255,0.2)"; l.c.fillRect(0, 0, 20, 0.8); l.c.fillRect(0, 0, 0.8, 20)
      l.c.fillStyle = "rgba(0,0,10,0.2)"; l.c.fillRect(0, 19.2, 20, 0.8); l.c.fillRect(19.2, 0, 0.8, 20)
      return l.canvas
    })
    return {
      action(name) { pend = name },
      frame({ ctx, t, dt, p }) {
        if (pend === "restart") restart()
        if (pend === "step") stepOnce()
        pend = null
        if (p.run === "auto") {
          if (doneT < 0) {
            acc += dt * 42
            while (acc >= 1) { acc -= 1; if (!stepOnce()) { doneT = t; break } }
          } else if (t - doneT > 2) restart()
        }
        stage(ctx)
        const cs = 20, ox = (W - GW * cs) / 2, oy = 40
        ctx.fillStyle = "#05070b"
        rr(ctx, ox - 4, oy - 4, GW * cs + 8, GH * cs + 8, 6); ctx.fill()
        ctx.strokeStyle = "rgba(248,250,252,0.14)"; ctx.lineWidth = 1; ctx.stroke()
        const kOf = (i: number) => (bits(cells[i]) === 1 ? Math.log2(cells[i]) | 0 : -1)
        for (let i = 0; i < cells.length; i++) {
          const gx = i % GW, gy = (i / GW) | 0
          const x = ox + gx * cs, y = oy + gy * cs
          const m = cells[i]
          const c = bits(m)
          if (c === 1) {
            const k = Math.log2(m) | 0
            ctx.drawImage(tiles[k], x, y, cs, cs)
            if (k <= 1) {
              // living water: a glint slides along each swell, foam laps wherever sea meets sand
              const ph = (t * 0.5 + hash2(gx, gy)) % 1
              ctx.fillStyle = `rgba(255,255,255,${(k ? 0.5 : 0.25) * Math.sin(ph * Math.PI)})`
              ctx.fillRect(x + 3 + ph * 11, y + 9.4 + Math.sin(ph * TAU) * 1.2, 4, 1.2)
              if (k === 1) {
                ctx.strokeStyle = `rgba(255,255,255,${0.6 + 0.3 * Math.sin(t * 2.4 + gx + gy)})`; ctx.lineWidth = 1.6
                const lap = 1.6 + Math.sin(t * 2.4 + gx * 0.7 + gy) * 0.8
                ctx.beginPath()
                if (gx + 1 < GW && kOf(i + 1) === 2) { ctx.moveTo(x + cs - lap, y + 1); ctx.lineTo(x + cs - lap, y + cs - 1) }
                if (gx > 0 && kOf(i - 1) === 2) { ctx.moveTo(x + lap, y + 1); ctx.lineTo(x + lap, y + cs - 1) }
                if (gy + 1 < GH && kOf(i + GW) === 2) { ctx.moveTo(x + 1, y + cs - lap); ctx.lineTo(x + cs - 1, y + cs - lap) }
                if (gy > 0 && kOf(i - GW) === 2) { ctx.moveTo(x + 1, y + lap); ctx.lineTo(x + cs - 1, y + lap) }
                ctx.stroke()
              }
            }
          } else {
            // superposition: dark glass cell with one pip per tile still possible
            ctx.fillStyle = `rgba(30,38,56,${0.35 + (1 - c / T) * 0.5})`
            ctx.fillRect(x + 0.5, y + 0.5, cs - 1, cs - 1)
            let n = 0
            for (let k = 0; k < T; k++) if (m & (1 << k)) {
              const px = x + 2.5 + (n % 4) * 4, py = y + (c > 4 ? 5.2 : 8.4) + Math.floor(n / 4) * 5.6
              ctx.fillStyle = TILES[k].col
              ctx.fillRect(px, py, 3, 3)
              n++
            }
          }
        }
        wave.forEach((j) => { ctx.strokeStyle = alpha(C.sky, 0.75); ctx.lineWidth = 1.2; ctx.strokeRect(ox + (j % GW) * cs + 1, oy + ((j / GW) | 0) * cs + 1, cs - 2, cs - 2) })
        if (last >= 0) {
          const lx = ox + (last % GW) * cs, ly = oy + ((last / GW) | 0) * cs
          glow(ctx, lx + cs / 2, ly + cs / 2, 26, "#fbbf24", 0.4)
          ctx.strokeStyle = C.gold; ctx.lineWidth = 2.5; ctx.strokeRect(lx, ly, cs, cs)
        }
        const collapsed = cells.filter((m) => bits(m) === 1).length
        mono(ctx, `${collapsed}/${cells.length} · restarts ${fails}`, 466, 22, C.cream, 10, "right")
        caption(ctx, "rule: neighbours ≤ 1 step apart on deep→sea→sand→grass→forest→rock→snow", 14, 289, C.dim, 9.5)
        pill(ctx, "gold = just collapsed · blue = wave", 12, 10, "warm")
      },
    }
  },
}

// ------------------------------------------------------------------ 58 SDF sculpt & plane-cut rocks
const rocks: DemoSpec = {
  id: "sdf-plane-cut-rocks",
  controls: [seg("mode", "Rock", [["noise", "Noise blob"], ["planes", "Plane-cut"]], "planes"), sl("n", "Cut planes", 4, 24, 1, 11)],
  create() {
    const buf = new Buf(240, 150)
    let tick = 0
    const planes: [number, number, number, number][] = []
    const r = rng(42)
    for (let i = 0; i < 24; i++) {
      let x = r() * 2 - 1, y = r() * 2 - 1, z = r() * 2 - 1
      if (i < 2) { x = 0; y = i === 0 ? -1 : 1; z = 0 }
      const l = hyp(x, y, z); x /= l; y /= l; z /= l
      planes.push([x, y, z, i === 0 ? 0.55 : 0.62 + r() * 0.2])
    }
    return {
      frame({ ctx, t, dt, p }) {
        const cut = p.mode === "planes"
        const n = p.n as number
        const a = t * 0.4
        const eye: [number, number, number] = [Math.cos(a) * 3, 1.3, Math.sin(a) * 3]
        if ((tick++ & 1) === 0 || dt === 0) march(buf, {
          eye, target: [0, -0.05, 0], fov: 40, bound: 1.35, steps: 60,
          sdf: (x, y, z) => {
            const sx = x, sy = y * 1.25, sz = z * 0.95
            let d = hyp(sx, sy, sz) - 0.95
            if (cut) {
              for (let i = 0; i < n; i++) { const pl = planes[i]; d = Math.max(d, x * pl[0] + y * pl[1] + z * pl[2] - pl[3]) }
            } else {
              d += 0.09 * Math.sin(3.1 * x + 1.3) * Math.sin(2.7 * y + 0.4) * Math.sin(3.3 * z) + 0.05 * Math.sin(7.1 * x + 2) * Math.sin(6.3 * z + 1) + 0.03 * Math.sin(11 * y)
              d *= 0.75
            }
            return d
          },
          shade: (out, _px, py, _pz, nx, ny, nz) => {
            const key = Math.max(0, nx * -0.5 + ny * 0.75 + nz * 0.42)
            const fill = Math.max(0, nx * 0.6 + ny * 0.1 - nz * 0.4) * 0.35
            const top = Math.max(0, ny) * 0.25
            const moss = cut ? Math.max(0, ny - 0.75) * 3 : 0
            const base = [0.46, 0.42, 0.44]
            let r2 = base[0] * (key * 1.1 + 0.12) + 0.12 * fill * 0.5 + top * 0.12
            let g = base[1] * (key * 1.0 + 0.12) + 0.14 * fill + top * 0.1
            let b = base[2] * (key * 0.9 + 0.16) + 0.3 * fill + top * 0.08
            r2 = lerp(r2, 0.28, clamp(moss)); g = lerp(g, 0.45, clamp(moss)); b = lerp(b, 0.18, clamp(moss))
            const ao = clamp(0.55 + py * 0.6)
            out[0] = toS(r2 * ao); out[1] = toS(g * ao); out[2] = toS(b * ao)
          },
          bg: (out, _u, v) => {
            if (v > 0.72) {
              // mossy ledge with a grounded contact shadow under the rock
              const n = valueNoise2(_u * 46, v * 60) * 0.5 + valueNoise2(_u * 9, v * 16) * 0.5
              const sh = 1 - 0.7 * Math.exp(-(((_u - 0.54) / 0.3) ** 2 + ((v - 0.91) / 0.06) ** 2))
              const far = 1 - (v - 0.72) / 0.28
              out[0] = toS((0.15 + n * 0.07) * sh + far * 0.05); out[1] = toS((0.24 + n * 0.1) * sh + far * 0.05); out[2] = toS((0.1 + n * 0.04) * sh + far * 0.06)
            } else {
              const k = v / 0.72
              const sun = Math.exp(-(((_u - 0.78) / 0.3) ** 2 + ((v - 0.5) / 0.26) ** 2)) * 0.35
              out[0] = toS(lerp(0.2, 0.74, k * k) + sun); out[1] = toS(lerp(0.3, 0.6, k * k) + sun * 0.8); out[2] = toS(lerp(0.6, 0.5, k) + sun * 0.4)
            }
          },
        })
        buf.draw(ctx)
        mono(ctx, cut ? `max(sphere, plane₁ … plane${n})` : "sphere + noise(p)", 14, 286, C.cream, 11)
        state(ctx, cut ? "Plane-cut: chiselled, readable facets" : "Noise displacement: lumpy potato", cut)
      },
    }
  },
}

// ------------------------------------------------------------------ 59 boids
const boids: DemoSpec = {
  id: "boids",
  controls: [sl("sep", "Separation", 0, 3, 0.05, 1.5), sl("ali", "Alignment", 0, 3, 0.05, 1.0), sl("coh", "Cohesion", 0, 3, 0.05, 0.9)],
  create() {
    const N = 120
    const r = rng(9)
    const B = Array.from({ length: N }, () => ({ x: r() * W, y: r() * H, vx: (r() - 0.5) * 80, vy: (r() - 0.5) * 80 }))
    const CS = 40
    let tt = 0
    return {
      frame({ ctx, dt, p, ptr }) {
        const sep = p.sep as number, ali = p.ali as number, coh = p.coh as number
        const gw = Math.ceil(W / CS), gh = Math.ceil(H / CS)
        const grid: number[][] = Array.from({ length: gw * gh }, () => [])
        B.forEach((b, i) => grid[clamp(Math.floor(b.y / CS), 0, gh - 1) * gw + clamp(Math.floor(b.x / CS), 0, gw - 1)].push(i))
        const step = Math.min(dt, 1 / 30)
        let probeN: number[] = []
        B.forEach((b, i) => {
          let ax = 0, ay = 0, cx = 0, cy = 0, sx = 0, sy = 0, avx = 0, avy = 0, cnt = 0
          const gx = Math.floor(b.x / CS), gy = Math.floor(b.y / CS)
          for (let j = gy - 1; j <= gy + 1; j++) for (let k = gx - 1; k <= gx + 1; k++) {
            if (j < 0 || k < 0 || j >= gh || k >= gw) continue
            for (const o of grid[j * gw + k]) {
              if (o === i) continue
              const ob = B[o]
              const dx = ob.x - b.x, dy = ob.y - b.y, d2 = dx * dx + dy * dy
              if (d2 > CS * CS) continue
              cnt++
              cx += ob.x; cy += ob.y; avx += ob.vx; avy += ob.vy
              if (d2 < 18 * 18) { sx -= dx / (d2 + 1) * 18; sy -= dy / (d2 + 1) * 18 }
              if (i === 0) probeN.push(o)
            }
          }
          if (cnt) {
            ax += ((cx / cnt - b.x) * 0.9) * coh + ((avx / cnt - b.vx) * 0.9) * ali + sx * 26 * sep
            ay += ((cy / cnt - b.y) * 0.9) * coh + ((avy / cnt - b.vy) * 0.9) * ali + sy * 26 * sep
          }
          if (ptr.inside) {
            const dx = b.x - ptr.x, dy = b.y - ptr.y, d2 = dx * dx + dy * dy
            if (d2 < 80 * 80) { ax += (dx / Math.sqrt(d2 + 1)) * 600; ay += (dy / Math.sqrt(d2 + 1)) * 600 }
          }
          b.vx += ax * step; b.vy += ay * step
          const s = hyp(b.vx, b.vy) || 1
          const sp = clamp(s, 50, 120)
          b.vx = (b.vx / s) * sp; b.vy = (b.vy / s) * sp
        })
        B.forEach((b) => { b.x = (b.x + b.vx * step + W) % W; b.y = (b.y + b.vy * step + H) % H })
        // open water: depth gradient, swaying light shafts, rising bubbles, kelp on the sea floor
        const og = ctx.createLinearGradient(0, 0, 0, H)
        og.addColorStop(0, "#0d3f63"); og.addColorStop(0.55, "#0a2742"); og.addColorStop(1, "#061425")
        ctx.fillStyle = og; ctx.fillRect(0, 0, W, H)
        tt += step
        for (let i = 0; i < 5; i++) {
          const sx = 40 + i * 104 + Math.sin(tt * 0.4 + i) * 22, wd = 26 + (i % 2) * 18
          const sg = ctx.createLinearGradient(0, 0, 0, 240)
          sg.addColorStop(0, "rgba(140,220,255,0.16)"); sg.addColorStop(1, "rgba(140,220,255,0)")
          ctx.fillStyle = sg
          ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx + wd, 0); ctx.lineTo(sx + wd - 70, 250); ctx.lineTo(sx - 96, 250); ctx.fill()
        }
        for (let i = 0; i < 18; i++) {
          const bx = hash2(i, 1) * W + Math.sin(tt * 1.3 + i) * 5, by = H - ((tt * (14 + hash2(i, 2) * 16) + hash2(i, 3) * H) % (H + 20))
          ctx.strokeStyle = "rgba(190,235,255,0.35)"; ctx.lineWidth = 1
          ctx.beginPath(); ctx.arc(bx, by, 1.2 + hash2(i, 4) * 2, 0, TAU); ctx.stroke()
        }
        ctx.fillStyle = "#04101e"
        ctx.beginPath(); ctx.moveTo(0, H)
        for (let x = 0; x <= W; x += 12) ctx.lineTo(x, H - 10 - Math.sin(x * 0.02 + 1) * 6 - Math.sin(x * 0.071) * 3)
        ctx.lineTo(W, H); ctx.fill()
        ctx.lineCap = "round"
        for (let i = 0; i < 16; i++) {
          const kx = 14 + i * 30 + hash2(i, 5) * 14, kh = 22 + hash2(i, 6) * 30, sw = Math.sin(tt * 1.1 + i * 0.9) * 7
          ctx.strokeStyle = i % 2 ? "#0b3a3a" : "#0e4a40"; ctx.lineWidth = 3
          ctx.beginPath(); ctx.moveTo(kx, H - 6); ctx.quadraticCurveTo(kx - sw * 0.5, H - 6 - kh * 0.5, kx + sw, H - 6 - kh); ctx.stroke()
        }
        const p0 = B[0]
        ring(ctx, p0.x, p0.y, CS, alpha(C.gold, 0.5), 1)
        probeN = probeN.slice(0, 12)
        probeN.forEach((o) => line(ctx, p0.x, p0.y, B[o].x, B[o].y, alpha(C.gold, 0.4), 1))
        // fish: velocity wake, tapered body, wagging tail, counter-shaded belly
        B.forEach((b, i) => {
          const a = Math.atan2(b.vy, b.vx)
          const sp = hyp(b.vx, b.vy)
          const hue = (a / TAU + 0.5)
          const lead = i === 0
          const col = lead ? C.gold : `hsl(${178 + hue * 44}, 78%, ${60 + Math.sin(a) * 9}%)`
          const dark = lead ? "#b45309" : `hsl(${196 + hue * 40}, 70%, 34%)`
          const s = lead ? 8.5 : 6.2
          const wag = Math.sin(tt * (9 + sp * 0.06) + i * 1.7)
          ctx.save()
          ctx.translate(b.x, b.y)
          ctx.rotate(a)
          const wl = sp * 0.2
          ctx.strokeStyle = lead ? "rgba(251,191,36,0.3)" : "rgba(170,235,255,0.24)"; ctx.lineWidth = s * 0.5
          ctx.beginPath(); ctx.moveTo(-s * 1.1, 0); ctx.lineTo(-s * 1.1 - wl * 0.5, wag * 1.2); ctx.stroke()
          ctx.strokeStyle = lead ? "rgba(251,191,36,0.14)" : "rgba(170,235,255,0.11)"; ctx.lineWidth = s * 0.28
          ctx.beginPath(); ctx.moveTo(-s * 1.1 - wl * 0.5, wag * 1.2); ctx.lineTo(-s * 1.1 - wl, -wag * 1.4); ctx.stroke()
          ctx.fillStyle = dark
          ctx.beginPath(); ctx.moveTo(-s * 0.55, 0); ctx.lineTo(-s * 1.35, -s * 0.55 + wag * s * 0.3); ctx.lineTo(-s * 1.05, wag * s * 0.22); ctx.lineTo(-s * 1.35, s * 0.55 + wag * s * 0.3); ctx.fill()
          ctx.beginPath(); ctx.moveTo(s * 0.1, -s * 0.38); ctx.lineTo(-s * 0.35, -s * 0.78); ctx.lineTo(-s * 0.45, -s * 0.3); ctx.fill()
          ctx.fillStyle = col
          ctx.beginPath(); ctx.moveTo(s * 1.1, 0)
          ctx.quadraticCurveTo(s * 0.25, -s * 0.62, -s * 0.72, -s * 0.1)
          ctx.lineTo(-s * 0.72, s * 0.1)
          ctx.quadraticCurveTo(s * 0.25, s * 0.62, s * 1.1, 0); ctx.fill()
          ctx.fillStyle = "rgba(255,255,255,0.4)"
          ctx.beginPath(); ctx.moveTo(s * 0.9, s * 0.06); ctx.quadraticCurveTo(s * 0.2, s * 0.5, -s * 0.6, s * 0.1); ctx.quadraticCurveTo(s * 0.2, s * 0.22, s * 0.9, s * 0.06); ctx.fill()
          ctx.fillStyle = "#04101e"
          ctx.beginPath(); ctx.arc(s * 0.62, -s * 0.1, s * 0.13, 0, TAU); ctx.fill()
          ctx.restore()
        })
        if (ptr.inside) {
          // the shark
          const sa = Math.sin(tt * 3) * 0.12
          ctx.save()
          ctx.translate(ptr.x, ptr.y); ctx.rotate(sa)
          ctx.fillStyle = "#93a4b8"
          ctx.beginPath(); ctx.moveTo(30, 0); ctx.quadraticCurveTo(8, -14, -22, -3); ctx.lineTo(-38, -14); ctx.lineTo(-31, 0); ctx.lineTo(-38, 12); ctx.lineTo(-22, 3); ctx.quadraticCurveTo(8, 12, 30, 0); ctx.fill()
          ctx.beginPath(); ctx.moveTo(6, -9); ctx.lineTo(-6, -23); ctx.lineTo(-8, -8); ctx.fill()
          ctx.fillStyle = "#e2e8f0"
          ctx.beginPath(); ctx.moveTo(27, 1.5); ctx.quadraticCurveTo(8, 11, -20, 3); ctx.quadraticCurveTo(6, 5, 27, 1.5); ctx.fill()
          ctx.fillStyle = "#04101e"; ctx.beginPath(); ctx.arc(19, -3, 1.6, 0, TAU); ctx.fill()
          ctx.restore()
          ring(ctx, ptr.x, ptr.y, 80, alpha(C.bad, 0.25), 1)
        }
        pill(ctx, ptr.inside ? "your pointer is a shark" : "hover to scare the school", 12, 268, "plain", "left", 10)
        graphFrame(ctx, 352, 12, 116, 58)
        mono(ctx, `sep ${sep.toFixed(1)}`, 362, 28, C.cream, 9.5)
        mono(ctx, `ali ${ali.toFixed(1)}`, 362, 42, C.cream, 9.5)
        mono(ctx, `coh ${coh.toFixed(1)}`, 362, 56, C.cream, 9.5)
        state(ctx, ali < 0.2 && coh < 0.2 ? "No flocking: random gnats" : "Three local rules → one school", !(ali < 0.2 && coh < 0.2))
      },
    }
  },
}

export const procDemos = [noiseFields, warp, poisson, wfc, rocks, boids]
