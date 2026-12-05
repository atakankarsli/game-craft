import {
  Buf, C, H, W, TAU, alpha, caption, clamp, disc, fract, glow, graphFrame, hash2, lerp, line, mono, pill, ring,
  rng, rr, smoothstep, stage, state, FONT, hyp, type DemoSpec,
} from "./kit"

const seg = (key: string, label: string, opts: [string, string][], def: string) => ({
  kind: "segment" as const, key, label, options: opts.map(([value, l]) => ({ value, label: l })), default: def,
})
const sl = (key: string, label: string, min: number, max: number, step: number, def: number, unit = "") => ({
  kind: "slider" as const, key, label, min, max, step, default: def, unit,
})
const toS = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.pow(v, 1 / 2.2) * 255)

// ------------------------------------------------------------------ 60 trim sheets
const STRIPS = ["timber", "stone", "roof tile", "shutters", "awning", "plaster"]
/** One horizontally tiling strip of the trim sheet. hue shifts it for the "unique textures" comparison. */
function paintStrip(c: CanvasRenderingContext2D, kind: number, x: number, y: number, w: number, h: number, hue = 0) {
  c.save()
  c.beginPath(); c.rect(x, y, w, h); c.clip()
  const sh = (col: [number, number, number], k = 1) => `rgb(${clamp(col[0] * k + hue * 40, 0, 255)},${clamp(col[1] * k - hue * 20, 0, 255)},${clamp(col[2] * k + hue * 60, 0, 255)})`
  if (kind === 0) {
    // oak planks: grain, bevelled edges, iron nails, dark sill beams
    for (let i = 0, n = 0; i < w; i += 9, n++) {
      const v = 0.86 + hash2(n, 3) * 0.26
      c.fillStyle = sh([156, 100, 58], v); c.fillRect(x + i, y, 9, h)
      c.fillStyle = sh([206, 150, 96], v); c.fillRect(x + i, y, 1.2, h)
      c.fillStyle = sh([92, 54, 30], v); c.fillRect(x + i + 7.8, y, 1.2, h)
      c.fillStyle = sh([104, 62, 36]); c.fillRect(x + i + 3.6, y + 2 + hash2(n, 5) * (h - 8), 1, 5)
      c.fillStyle = "#2a1a12"; c.fillRect(x + i + 3.8, y + 2.5, 1.5, 1.5); c.fillRect(x + i + 3.8, y + h - 4, 1.5, 1.5)
    }
    c.fillStyle = sh([84, 50, 28]); c.fillRect(x, y, w, 1.6); c.fillRect(x, y + h - 1.6, w, 1.6)
  }
  if (kind === 1) {
    // ashlar: staggered blocks, each with its own tone and a chiselled bevel
    c.fillStyle = sh([98, 92, 104]); c.fillRect(x, y, w, h)
    const bh = h > 16 ? h / 3 : h / 2
    for (let j = 0, r = 0; j < h; j += bh, r++)
      for (let i = r % 2 ? -7 : 0, n = 0; i < w; i += 14, n++) {
        const v = 0.86 + hash2(n + r * 7, 9) * 0.26
        c.fillStyle = sh([176, 168, 178], v); c.fillRect(x + i + 0.8, y + j + 0.8, 12.6, bh - 1.4)
        c.fillStyle = sh([222, 216, 224], v); c.fillRect(x + i + 0.8, y + j + 0.8, 12.6, 1.1); c.fillRect(x + i + 0.8, y + j + 0.8, 1.1, bh - 1.4)
        c.fillStyle = sh([128, 120, 134], v); c.fillRect(x + i + 0.8, y + j + bh - 1.8, 12.6, 1.2)
      }
  }
  if (kind === 2) {
    // terracotta pantiles: overlapping scallops with a sunlit lip
    c.fillStyle = sh([150, 52, 36]); c.fillRect(x, y, w, h)
    for (let j = -3, r = 0; j < h + 4; j += 5.5, r++)
      for (let i = r % 2 ? -4.5 : 0, n = 0; i < w + 9; i += 9, n++) {
        const v = 0.88 + hash2(n, r + 11) * 0.24
        c.fillStyle = sh([206, 84, 54], v)
        c.beginPath(); c.moveTo(x + i, y + j); c.lineTo(x + i + 9, y + j); c.lineTo(x + i + 9, y + j + 4); c.arc(x + i + 4.5, y + j + 4, 4.5, 0, Math.PI); c.closePath(); c.fill()
        c.strokeStyle = sh([248, 150, 104], v); c.lineWidth = 0.9
        c.beginPath(); c.arc(x + i + 4.5, y + j + 4, 3.6, Math.PI * 0.62, Math.PI * 0.95); c.stroke()
      }
  }
  if (kind === 3) {
    // window band: glazed casement, louvred shutters, flower box
    c.fillStyle = sh([240, 226, 202]); c.fillRect(x, y, w, h)
    for (let i = 3; i < w; i += 21) {
      c.fillStyle = sh([44, 92, 74]); c.fillRect(x + i, y + 1.5, 4.4, h - 5); c.fillRect(x + i + 13, y + 1.5, 4.4, h - 5)
      c.fillStyle = sh([28, 62, 50])
      for (let ly = y + 3; ly < y + h - 5; ly += 2.4) { c.fillRect(x + i + 0.6, ly, 3.2, 0.9); c.fillRect(x + i + 13.6, ly, 3.2, 0.9) }
      c.fillStyle = sh([70, 48, 34]); c.fillRect(x + i + 4.4, y + 1.5, 8.6, h - 5)
      c.fillStyle = sh([74, 116, 168]); c.fillRect(x + i + 5.3, y + 2.4, 6.8, h - 6.8)
      c.fillStyle = "rgba(255,255,255,0.6)"; c.fillRect(x + i + 5.3, y + 2.4, 2.2, h - 6.8)
      c.fillStyle = sh([70, 48, 34]); c.fillRect(x + i + 8.3, y + 2.4, 0.9, h - 6.8)
      c.fillStyle = sh([150, 86, 46]); c.fillRect(x + i + 3.6, y + h - 3.6, 10.2, 2.4)
      c.fillStyle = "#f43f5e"; c.fillRect(x + i + 4.6, y + h - 5, 1.6, 1.6); c.fillRect(x + i + 10.6, y + h - 5, 1.6, 1.6)
      c.fillStyle = "#fde047"; c.fillRect(x + i + 7.6, y + h - 5.2, 1.6, 1.6)
    }
  }
  if (kind === 4) {
    // striped canvas awning with a scalloped valance and under-shadow
    for (let i = 0, n = 0; i < w; i += 7, n++) {
      c.fillStyle = n % 2 ? sh([250, 240, 216]) : sh([226, 84, 60]); c.fillRect(x + i, y, 7, h - 4)
      c.beginPath(); c.arc(x + i + 3.5, y + h - 4, 3.5, 0, Math.PI); c.fill()
    }
    c.fillStyle = "rgba(255,255,255,0.28)"; c.fillRect(x, y, w, 1.4)
    c.fillStyle = "rgba(60,20,10,0.22)"; c.fillRect(x, y + h - 6.5, w, 2.5)
  }
  if (kind === 5) {
    // lime plaster with half-timber posts and braces
    c.fillStyle = sh([244, 230, 206]); c.fillRect(x, y, w, h)
    for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? "rgba(150,126,100,0.18)" : "rgba(255,255,255,0.3)"; c.fillRect(x + hash2(i, kind) * w, y + hash2(kind, i) * h, 3.4, 1.6) }
    c.strokeStyle = sh([96, 60, 36]); c.lineWidth = 2.6; c.lineCap = "butt"
    c.beginPath()
    for (let i = 1; i < w; i += 28) {
      c.moveTo(x + i, y - 1); c.lineTo(x + i, y + h + 1)
      c.moveTo(x + i, y + h); c.lineTo(x + i + 14, y); c.moveTo(x + i + 28, y + h); c.lineTo(x + i + 14, y)
    }
    c.moveTo(x, y + 1.3); c.lineTo(x + w, y + 1.3); c.moveTo(x, y + h - 1.3); c.lineTo(x + w, y + h - 1.3)
    c.stroke()
  }
  c.restore()
}
const trim: DemoSpec = {
  id: "trim-sheets",
  controls: [seg("mode", "Texturing", [["unique", "Unique textures"], ["trim", "One trim sheet"]], "trim")],
  create() {
    return {
      frame({ ctx, t, p }) {
        const on = p.mode === "trim"
        stage(ctx)
        const sx = 16, sy = 58, sw = 84, shh = 24
        const active = Math.floor(t / 1.2) % STRIPS.length
        if (on) {
          caption(ctx, "trim sheet (1 texture)", sx, 48, C.cream, 10)
          STRIPS.forEach((n, i) => {
            paintStrip(ctx, i, sx, sy + i * (shh + 6), sw, shh)
            ctx.strokeStyle = i === active ? C.gold : "rgba(248,250,252,0.18)"; ctx.lineWidth = i === active ? 2.5 : 1
            ctx.strokeRect(sx - (i === active ? 2 : 0.5), sy + i * (shh + 6) - (i === active ? 2 : 0.5), sw + (i === active ? 4 : 1), shh + (i === active ? 4 : 1))
            caption(ctx, n, sx + sw + 6, sy + i * (shh + 6) + shh / 2, i === active ? C.gold : C.dim, 9.5)
          })
        } else {
          caption(ctx, "24 unique textures", sx, 48, C.cream, 10)
          for (let i = 0; i < 24; i++) {
            const x = sx + (i % 4) * 30, y = sy + Math.floor(i / 4) * 30
            paintStrip(ctx, i % 6, x, y, 26, 28, (hash2(i, 3) - 0.5) * 1.2)
            ctx.strokeStyle = "rgba(248,250,252,0.18)"; ctx.lineWidth = 1; ctx.strokeRect(x - 0.5, y - 0.5, 27, 29)
          }
        }
        // street of facades, every surface cut from the six strips
        const base = 250
        ctx.fillStyle = "#1a2030"; ctx.fillRect(150, base, 320, 6)
        ctx.fillStyle = "rgba(248,250,252,0.14)"; ctx.fillRect(150, base, 320, 1.2)
        const houses: [number, number, number, number][] = [[186, 62, 92, 0], [252, 60, 116, 1], [316, 58, 84, 2], [382, 66, 108, 3], [444, 46, 88, 4]]
        const usage: { kind: number; x: number; y: number; w: number; h: number }[] = []
        houses.forEach(([hx, hw, hh, i]) => {
          const bx = hx - hw / 2, top = base - hh
          const hu = (k: number) => (on ? 0 : (hash2(i, k) - 0.5) * 1.1)
          const stoneHouse = i % 2 === 1
          const put = (kind: number, x: number, y: number, w: number, h: number, k: number) => { paintStrip(ctx, kind, x, y, w, h, hu(k)); usage.push({ kind, x, y, w, h }) }
          // upper storeys
          put(stoneHouse ? 1 : 5, bx, top, hw, hh - 36, 0)
          const floors = Math.max(1, Math.floor((hh - 44) / 26))
          for (let f = 0; f < floors; f++) put(3, bx + 4, top + 8 + f * 26, hw - 8, 17, 1 + f)
          // ground floor: stone plinth, timber shopfront, awning
          put(i % 2 ? 5 : 1, bx, base - 36, hw, 36, 5)
          put(0, bx + 5, base - 26, hw - 10, 26, 6)
          ctx.fillStyle = "#1c1420"
          ctx.beginPath(); ctx.moveTo(hx - 7, base); ctx.lineTo(hx - 7, base - 15); ctx.arc(hx, base - 15, 7, Math.PI, 0); ctx.lineTo(hx + 7, base); ctx.fill()
          ctx.fillStyle = alpha(C.gold, 0.7); ctx.fillRect(hx + 3.4, base - 10, 1.6, 1.6)
          if (i !== 2) put(4, bx - 3, base - 40, hw + 6, 13, 7)
          // jettied beam between storeys
          put(0, bx - 2, base - 38 - (i !== 2 ? 0 : 0), hw + 4, 3.4, 8)
          // gable roof cut from the tile strip
          ctx.save()
          ctx.beginPath(); ctx.moveTo(bx - 8, top + 1); ctx.lineTo(hx, top - 34); ctx.lineTo(bx + hw + 8, top + 1); ctx.closePath(); ctx.clip()
          paintStrip(ctx, 2, bx - 8, top - 36, hw + 16, 38, hu(9))
          ctx.fillStyle = "rgba(20,8,6,0.28)"
          ctx.beginPath(); ctx.moveTo(hx, top - 34); ctx.lineTo(bx + hw + 8, top + 1); ctx.lineTo(hx, top + 1); ctx.fill()
          ctx.restore()
          ctx.strokeStyle = "#5a2418"; ctx.lineWidth = 2; ctx.lineJoin = "round"
          ctx.beginPath(); ctx.moveTo(bx - 8, top + 1); ctx.lineTo(hx, top - 34); ctx.lineTo(bx + hw + 8, top + 1); ctx.stroke()
          usage.push({ kind: 2, x: hx - 12, y: top - 22, w: 24, h: 14 })
          // contact shadow where the wall meets the street
          ctx.fillStyle = "rgba(0,0,0,0.3)"; ctx.fillRect(bx, base - 1.5, hw, 1.5)
        })
        if (on) {
          usage.filter((u) => u.kind === active).forEach((u) => {
            ctx.strokeStyle = alpha(C.gold, 0.95); ctx.lineWidth = 2
            ctx.strokeRect(u.x, u.y, u.w, u.h)
            line(ctx, sx + sw + 50, sy + active * (shh + 6) + shh / 2, u.x, u.y + u.h / 2, alpha(C.gold, 0.22), 1)
          })
        }
        graphFrame(ctx, 152, 260, 316, 32)
        mono(ctx, on ? "materials 1 · texture 4 MB · batches 1" : "materials 24 · textures 96 MB · batches 24", 162, 276, on ? C.good : C.bad, 10.5)
        state(ctx, on ? "One sheet dresses the whole town" : "Unique textures: 24× memory & draws", on)
      },
    }
  },
}

// ------------------------------------------------------------------ 61 Hi-Z occlusion
const hiz: DemoSpec = {
  id: "hi-z-occlusion",
  controls: [seg("mode", "Culling", [["off", "Frustum only"], ["hiz", "Hi-Z occlusion"]], "hiz")],
  create() {
    const r = rng(5)
    const objs = Array.from({ length: 34 }, () => ({ x: 26 + r() * 250, y: 72 + r() * 150, rad: 5 + r() * 5 }))
    const occl: [number, number, number, number][] = [[70, 150, 70, 22], [170, 128, 60, 26], [118, 86, 50, 18]]
    const diamond = (ctx: CanvasRenderingContext2D, x: number, y: number, s: number) => { ctx.beginPath(); ctx.moveTo(x, y - s); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s); ctx.lineTo(x - s, y); ctx.closePath() }
    return {
      frame({ ctx, t, p }) {
        const on = p.mode === "hiz"
        stage(ctx)
        const camX = 150, camY = 268
        const yaw = -Math.PI / 2 + Math.sin(t * 0.4) * 0.35
        const fov = 1.1
        const N = 32
        // depth buffer
        const depth = new Float32Array(N).fill(320)
        for (let i = 0; i < N; i++) {
          const a = yaw - fov / 2 + ((i + 0.5) / N) * fov
          const dx = Math.cos(a), dy = Math.sin(a)
          for (const [ox, oy, ow, oh] of occl) {
            // slab test
            let t0 = 0, t1 = 1e9
            for (const [o, d, mn, mx] of [[camX, dx, ox, ox + ow], [camY, dy, oy, oy + oh]] as const) {
              if (Math.abs(d) < 1e-6) { if (o < mn || o > mx) { t0 = 1e9 } continue }
              let ta = (mn - o) / d, tb = (mx - o) / d
              if (ta > tb) [ta, tb] = [tb, ta]
              t0 = Math.max(t0, ta); t1 = Math.min(t1, tb)
            }
            if (t0 <= t1 && t0 > 0) depth[i] = Math.min(depth[i], t0)
          }
        }
        // pyramid (max = farthest, conservative)
        const pyr: Float32Array[] = [depth]
        while (pyr[pyr.length - 1].length > 1) {
          const prev = pyr[pyr.length - 1]
          const nx = new Float32Array(prev.length / 2)
          for (let i = 0; i < nx.length; i++) nx[i] = Math.max(prev[2 * i], prev[2 * i + 1])
          pyr.push(nx)
        }
        // tactical top view on dark glass: blueprint grid, frustum, depth rays
        graphFrame(ctx, 10, 44, 290, 246, "top view · camera frustum")
        ctx.save()
        ctx.beginPath(); ctx.rect(11, 63, 288, 226); ctx.clip()
        ctx.lineWidth = 1
        for (let gx = 22; gx < 300; gx += 12) line(ctx, gx, 63, gx, 290, `rgba(56,189,248,${(gx - 22) % 48 === 0 ? 0.11 : 0.04})`, 1)
        for (let gy = 64; gy < 290; gy += 12) line(ctx, 11, gy, 300, gy, `rgba(56,189,248,${(gy - 64) % 48 === 0 ? 0.11 : 0.04})`, 1)
        const fg = ctx.createRadialGradient(camX, camY, 10, camX, camY, 300)
        fg.addColorStop(0, alpha(C.gold, 0.2)); fg.addColorStop(1, alpha(C.gold, 0.02))
        ctx.fillStyle = fg
        ctx.beginPath(); ctx.moveTo(camX, camY)
        ctx.arc(camX, camY, 330, yaw - fov / 2, yaw + fov / 2); ctx.closePath(); ctx.fill()
        ctx.setLineDash([5, 4])
        for (const s of [-1, 1]) line(ctx, camX, camY, camX + Math.cos(yaw + s * fov / 2) * 330, camY + Math.sin(yaw + s * fov / 2) * 330, alpha(C.gold, 0.6), 1.1)
        ctx.setLineDash([])
        // one ray per depth texel, ending where it first hits a wall
        for (let i = 0; i < N; i++) {
          const a = yaw - fov / 2 + ((i + 0.5) / N) * fov
          const hx = camX + Math.cos(a) * depth[i], hy = camY + Math.sin(a) * depth[i]
          line(ctx, camX, camY, hx, hy, depth[i] < 320 ? "rgba(56,189,248,0.2)" : "rgba(56,189,248,0.05)", 1)
          if (depth[i] < 320) { ctx.fillStyle = C.sky; ctx.fillRect(hx - 1.4, hy - 1.4, 2.8, 2.8) }
        }
        occl.forEach(([x, y, w, h], oi) => {
          ctx.fillStyle = "rgba(56,189,248,0.1)"; rr(ctx, x, y, w, h, 2); ctx.fill()
          ctx.save()
          rr(ctx, x, y, w, h, 2); ctx.clip()
          ctx.strokeStyle = "rgba(56,189,248,0.26)"; ctx.lineWidth = 1
          ctx.beginPath()
          for (let k = -h; k < w; k += 6) { ctx.moveTo(x + k, y + h); ctx.lineTo(x + k + h, y) }
          ctx.stroke()
          ctx.restore()
          ctx.strokeStyle = alpha(C.sky, 0.85); ctx.lineWidth = 1.4
          rr(ctx, x, y, w, h, 2); ctx.stroke()
          mono(ctx, `WALL ${String.fromCharCode(65 + oi)}`, x + w / 2, y + h / 2 + 0.5, alpha(C.sky, 0.9), 7.5, "center")
        })
        let drawn = 0, culledOcc = 0, total = 0
        let probe: { i0: number; i1: number; lvl: number } | null = null
        objs.forEach((o, oi) => {
          const dx = o.x - camX, dy = o.y - camY
          const dist = hyp(dx, dy)
          let a = Math.atan2(dy, dx) - yaw
          a = Math.atan2(Math.sin(a), Math.cos(a))
          const half = Math.asin(clamp(o.rad / dist, 0, 1))
          const inFr = Math.abs(a) - half < fov / 2
          let vis = inFr
          if (inFr) {
            total++
            const s0 = clamp(Math.floor(((a - half + fov / 2) / fov) * N), 0, N - 1)
            const s1 = clamp(Math.floor(((a + half + fov / 2) / fov) * N), 0, N - 1)
            let lvl = 0
            while ((s1 >> lvl) - (s0 >> lvl) > 1) lvl++
            let maxD = 0
            for (let k = s0 >> lvl; k <= s1 >> lvl; k++) maxD = Math.max(maxD, pyr[lvl][k])
            if (on && dist - o.rad > maxD) { vis = false; culledOcc++ }
            if (oi === 3 || (!probe && !vis)) probe = { i0: s0 >> lvl, i1: s1 >> lvl, lvl }
          }
          if (vis) drawn++
          const s = o.rad * 0.95
          if (!inFr) {
            diamond(ctx, o.x, o.y, s); ctx.strokeStyle = "rgba(148,163,184,0.22)"; ctx.lineWidth = 1; ctx.stroke()
          } else if (vis) {
            glow(ctx, o.x, o.y, s * 2.6, "#34d399", 0.3)
            diamond(ctx, o.x, o.y, s); ctx.fillStyle = C.good; ctx.fill()
            ctx.strokeStyle = "#d1fae5"; ctx.lineWidth = 1; ctx.stroke()
          } else {
            ctx.setLineDash([2, 2])
            diamond(ctx, o.x, o.y, s); ctx.strokeStyle = alpha(C.bad, 0.85); ctx.lineWidth = 1.3; ctx.stroke()
            ctx.setLineDash([])
            line(ctx, o.x - 2.4, o.y - 2.4, o.x + 2.4, o.y + 2.4, alpha(C.bad, 0.85), 1.2); line(ctx, o.x + 2.4, o.y - 2.4, o.x - 2.4, o.y + 2.4, alpha(C.bad, 0.85), 1.2)
          }
        })
        // camera glyph
        ctx.save()
        ctx.translate(camX, camY); ctx.rotate(yaw)
        ctx.fillStyle = C.gold
        ctx.beginPath(); ctx.moveTo(11, 0); ctx.lineTo(-6, -7); ctx.lineTo(-2.5, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill()
        ctx.strokeStyle = "#1c1007"; ctx.lineWidth = 1; ctx.stroke()
        ctx.restore()
        ctx.restore()
        // pyramid view
        graphFrame(ctx, 308, 44, 160, 182, "depth pyramid (max)")
        pyr.slice(0, 5).forEach((lv, li) => {
          const y = 68 + li * 31
          const cw = 140 / lv.length
          for (let i = 0; i < lv.length; i++) {
            const v = clamp(lv[i] / 320)
            ctx.fillStyle = `rgb(${10 + v * 46},${44 + v * 145},${78 + v * 170})`
            ctx.fillRect(318 + i * cw, y, cw - 0.6, 18)
          }
          const pr = probe as { i0: number; i1: number; lvl: number } | null
          if (pr && pr.lvl === li) { ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.strokeRect(318 + pr.i0 * cw, y - 1, (pr.i1 - pr.i0 + 1) * cw, 20) }
          mono(ctx, `mip ${li} · ${lv.length}`, 318, y + 24.5, C.dim, 8)
        })
        graphFrame(ctx, 308, 232, 160, 58)
        mono(ctx, `drawn ${drawn} / ${total} in view`, 318, 252, C.cream, 10.5)
        mono(ctx, on ? `${culledOcc} hidden → skipped` : "hidden ones still drawn", 318, 272, on ? C.good : C.bad, 9.5)
        state(ctx, on ? "Hi-Z: hidden things never drawn" : "Frustum only: GPU draws the unseen", on)
      },
    }
  },
}

// ------------------------------------------------------------------ 62 MSDF / SDF typography
const msdf: DemoSpec = {
  id: "msdf-typography",
  controls: [sl("zoom", "Zoom", 100, 800, 10, 260, "%")],
  create() {
    const TW = 64, TH = 40, SS = 8
    const drawGlyph = (scale: number) => {
      const c = document.createElement("canvas")
      c.width = TW * scale; c.height = TH * scale
      const g = c.getContext("2d", { willReadFrequently: true })!
      g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height)
      g.fillStyle = "#fff"
      g.font = `800 ${30 * scale}px ${FONT}`
      g.textBaseline = "alphabetic"
      g.fillText("Ağ", 6 * scale, 31 * scale)
      return g.getImageData(0, 0, c.width, c.height).data
    }
    // bitmap atlas: the glyph rasterised at 64x40, as a bitmap font would store it
    const src = drawGlyph(1)
    const A = new Float32Array(TW * TH)
    for (let i = 0; i < TW * TH; i++) A[i] = src[i * 4] / 255
    // distance field: exact Euclidean distance transform (Felzenszwalb) on an 8x render, sampled down to 64x40
    const HW = TW * SS, HH = TH * SS
    const hi = drawGlyph(SS)
    const inside = new Uint8Array(HW * HH)
    for (let i = 0; i < HW * HH; i++) inside[i] = hi[i * 4] > 127 ? 1 : 0
    const INF = 1e20
    const edt = (feature: (i: number) => boolean) => {
      const n = Math.max(HW, HH)
      const f = new Float64Array(n), dd = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1)
      const grid = new Float64Array(HW * HH)
      for (let i = 0; i < HW * HH; i++) grid[i] = feature(i) ? 0 : INF
      const pass = (len: number, get: (q: number) => number, set: (q: number, val: number) => void) => {
        for (let q = 0; q < len; q++) f[q] = get(q)
        let k = 0
        v[0] = 0; z[0] = -INF; z[1] = INF
        for (let q = 1; q < len; q++) {
          let sv = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
          while (sv <= z[k]) { k--; sv = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]) }
          k++; v[k] = q; z[k] = sv; z[k + 1] = INF
        }
        k = 0
        for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; dd[q] = (q - v[k]) * (q - v[k]) + f[v[k]] }
        for (let q = 0; q < len; q++) set(q, dd[q])
      }
      for (let x = 0; x < HW; x++) pass(HH, (q) => grid[q * HW + x], (q, val) => { grid[q * HW + x] = val })
      for (let y = 0; y < HH; y++) pass(HW, (q) => grid[y * HW + q], (q, val) => { grid[y * HW + q] = val })
      return grid
    }
    const toOut = edt((i) => inside[i] === 0) // distance from each pixel to the nearest outside pixel
    const toIn = edt((i) => inside[i] === 1)
    const D = new Float32Array(TW * TH)
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const hx = x * SS + SS / 2, hy = y * SS + SS / 2
      const i = hy * HW + hx
      const sd = inside[i] ? Math.sqrt(toOut[i]) - 0.5 : -(Math.sqrt(toIn[i]) - 0.5)
      D[y * TW + x] = sd / SS
    }
    const bil = (arr: Float32Array, u: number, v: number) => {
      u = clamp(u, 0, TW - 1.001); v = clamp(v, 0, TH - 1.001)
      const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0
      return lerp(lerp(arr[y0 * TW + x0], arr[y0 * TW + x0 + 1], fx), lerp(arr[(y0 + 1) * TW + x0], arr[(y0 + 1) * TW + x0 + 1], fx), fy)
    }
    const buf = new Buf(240, 150)
    return {
      frame({ ctx, t, p }) {
        const z = (p.zoom as number) / 100
        const scale = 3.6 * z / 3.6 * 0.95
        const cx = 30 + Math.sin(t * 0.3) * 10 * (z / 8), cy = 22
        const d = buf.d
        for (let y = 0; y < 150; y++)
          for (let x = 0; x < 240; x++) {
            const half = x < 120
            const lx = half ? x : x - 120
            const u = cx + (lx - 60) / (scale * 1.6), v = cy + (y - 75) / (scale * 1.6)
            let a: number
            if (half) a = bil(A, u - 0.5, v - 0.5)
            else {
              const dist = bil(D, u - 0.5, v - 0.5)
              const w = 0.7 / (scale * 1.6)
              a = smoothstep(-w, w, dist)
            }
            const r = lerp(0.045, 0.98, a), gg = lerp(0.052, 0.96, a), b = lerp(0.072, 0.92, a)
            const o = (y * 240 + x) * 4
            d[o] = r * 255; d[o + 1] = gg * 255; d[o + 2] = b * 255; d[o + 3] = 255
          }
        buf.draw(ctx)
        line(ctx, W / 2, 0, W / 2, H, C.gold, 2)
        pill(ctx, "bitmap atlas", 12, 12, "bad")
        pill(ctx, "distance field", W / 2 + 12, 12, "good")
        pill(ctx, `${Math.round(z * 100)}% · same 64×40 texture`, 466, 234, "plain", "right", 10.5)
        pill(ctx, "SDF rounds corners → MSDF keeps them", 12, 262, "info", "left", 10.5)
      },
    }
  },
}

// ------------------------------------------------------------------ 63 mipmapping & anisotropic
const mips: DemoSpec = {
  id: "mip-aniso",
  controls: [seg("mode", "Filtering", [["point", "No mips"], ["tri", "Trilinear"], ["aniso", "Anisotropic 16×"]], "aniso")],
  create() {
    const BW = 240, BH = 150, SC = W / BW
    const buf = new Buf(BW, BH)
    const filtered = (u: number, v: number, wu: number, wv: number) => {
      const fu = (x: number) => 2 * (Math.abs(fract(x * 0.5) - 0.5))
      wu = Math.max(wu, 1e-4); wv = Math.max(wv, 1e-4)
      const iu = (fu(u + 0.5 * wu) - fu(u - 0.5 * wu)) / wu
      const iv = (fu(v + 0.5 * wv) - fu(v - 0.5 * wv)) / wv
      return 0.5 - 0.5 * clamp(iu, -1, 1) * clamp(iv, -1, 1) * (wu > 2 ? 0 : 1) * (wv > 2 ? 0 : 1)
    }
    return {
      frame({ ctx, t, p }) {
        const mode = p.mode
        const hor = 36, f = 108, camH = 1
        const yaw = Math.sin(t * 0.25) * 0.25
        const cs = Math.cos(yaw), sn = Math.sin(yaw)
        const move = t * 1.2
        const d = buf.d
        const uvAt = (x: number, y: number): [number, number] => {
          const z = (camH * f) / (y - hor)
          const wx = ((x - BW / 2) / f) * z
          const u = wx * cs - z * sn, v = wx * sn + z * cs + move
          return [u * 1.4, v * 1.4]
        }
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const o = (y * BW + x) * 4
            if (y <= hor + 0.5) {
              // dawn sky behind the colonnade
              const v = y / hor
              d[o] = toS(lerp(0.2, 0.92, v * v)); d[o + 1] = toS(lerp(0.32, 0.72, v * v)); d[o + 2] = toS(lerp(0.74, 0.56, v)); d[o + 3] = 255
              continue
            }
            const [u, v] = uvAt(x, y)
            const [u1, v1] = uvAt(x + 1, y)
            const [u2, v2] = uvAt(x, y + 1)
            const dux = Math.abs(u1 - u), dvx = Math.abs(v1 - v), duy = Math.abs(u2 - u), dvy = Math.abs(v2 - v)
            let c: number
            if (mode === "point") c = (Math.floor(u) + Math.floor(v)) & 1 ? 1 : 0
            else if (mode === "tri") {
              const w = Math.max(dux + duy, dvx + dvy) * 1.3
              c = filtered(u, v, w, w)
            } else {
              c = filtered(u, v, (dux + duy) * 0.6, (dvx + dvy) * 0.6)
            }
            // temple floor: ivory and slate marble slabs, grout seams and a gilded processional inlay
            const fu2 = fract(u), fv2 = fract(v)
            const foot = dux + duy + dvx + dvy
            // grout seams, filtered by the pixel footprint so they fade out instead of aliasing
            const edge = Math.min(fu2, 1 - fu2, fv2, 1 - fv2)
            const seam = mode === "point" ? (edge < 0.03 ? 1 : 0) : (1 - smoothstep(0.012, 0.03 + foot * 0.9, edge)) * clamp(1 - foot * 2.2)
            // each slab has its own tone: large-scale variation that survives filtering
            const slab = (hash2(Math.floor(u), Math.floor(v)) - 0.5) * 0.1 * clamp(1 - foot * 1.6)
            let r = lerp(0.1, 0.84, c) + slab, g = lerp(0.14, 0.76, c) + slab, b = lerp(0.24, 0.6, c) + slab
            r *= 1 - seam * 0.5; g *= 1 - seam * 0.5; b *= 1 - seam * 0.45
            const inlay = Math.abs(fract(u * 0.125) - 0.5)
            if (inlay < 0.045) { const hi = inlay < 0.012 ? 1.25 : 1; r = 0.95 * hi; g = 0.68 * hi; b = 0.2 * hi }
            const fog = clamp((y - hor) / 12)
            r = lerp(0.9, r, fog); g = lerp(0.72, g, fog); b = lerp(0.58, b, fog)
            d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255
          }
        buf.draw(ctx)
        // distant colonnade on the horizon, drawn crisp in vector and panned with the camera yaw
        const hy = hor * SC + 1
        const pan = -yaw * f * SC
        const sunG = ctx.createRadialGradient(W / 2 + pan * 0.5 + 60, hy - 6, 2, W / 2 + pan * 0.5 + 60, hy - 6, 130)
        sunG.addColorStop(0, "rgba(255,244,214,0.95)"); sunG.addColorStop(0.2, "rgba(255,214,160,0.5)"); sunG.addColorStop(1, "rgba(255,200,150,0)")
        ctx.fillStyle = sunG; ctx.fillRect(0, 0, W, hy)
        ctx.save()
        ctx.beginPath(); ctx.rect(0, 0, W, hy); ctx.clip()
        const stoneL = "#e9d6c0", stoneD = "#b49a86"
        ctx.fillStyle = "#a995a8"
        ctx.beginPath(); ctx.moveTo(0, hy)
        for (let x = 0; x <= W; x += 10) ctx.lineTo(x, hy - 14 - Math.sin((x - pan * 0.3) * 0.012) * 9 - Math.sin((x - pan * 0.3) * 0.04) * 3)
        ctx.lineTo(W, hy); ctx.fill()
        const x0 = W / 2 + pan - 330
        for (let k = 0; k < 22; k++) {
          const cx = x0 + k * 30
          ctx.fillStyle = stoneL; ctx.fillRect(cx - 3.2, hy - 32, 6.4, 32)
          ctx.fillStyle = stoneD; ctx.fillRect(cx + 0.8, hy - 32, 2.4, 32)
          ctx.fillStyle = stoneL; ctx.fillRect(cx - 5, hy - 35, 10, 3.4)
          if (k < 21) {
            ctx.fillStyle = stoneL
            ctx.beginPath(); ctx.moveTo(cx + 3.2, hy - 32); ctx.lineTo(cx + 3.2, hy - 44); ctx.lineTo(cx + 26.8, hy - 44); ctx.lineTo(cx + 26.8, hy - 32)
            ctx.arc(cx + 15, hy - 32, 11.8, 0, Math.PI, true); ctx.closePath(); ctx.fill()
          }
        }
        ctx.fillStyle = stoneL; ctx.fillRect(x0 - 6, hy - 48, 642, 5)
        ctx.fillStyle = stoneD; ctx.fillRect(x0 - 6, hy - 43.4, 642, 1.4)
        // pedimented gate at the centre of the arcade
        const gx = W / 2 + pan
        ctx.fillStyle = stoneL
        ctx.beginPath(); ctx.moveTo(gx - 40, hy - 48); ctx.lineTo(gx, hy - 68); ctx.lineTo(gx + 40, hy - 48); ctx.fill()
        ctx.fillStyle = stoneD
        ctx.beginPath(); ctx.moveTo(gx, hy - 68); ctx.lineTo(gx + 40, hy - 48); ctx.lineTo(gx + 6, hy - 48); ctx.fill()
        ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(gx, hy - 55, 3.4, 0, TAU); ctx.fill()
        ctx.restore()
        // magnifier: a true 3× crop of the far floor, texel-exact
        graphFrame(ctx, 340, 110, 128, 84, "far ground ×3")
        ctx.save()
        ctx.beginPath(); rr(ctx, 346, 128, 116, 60, 6); ctx.clip()
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(buf.canvas, 110, hor + 5, 116 / (SC * 3), 60 / (SC * 3), 346, 128, 116, 60)
        ctx.restore()
        ctx.strokeStyle = C.gold; ctx.lineWidth = 1.2
        ctx.strokeRect(110 * SC, (hor + 5) * SC, 116 / 3, 60 / 3)
        const lbl = mode === "point" ? "No mips: far checkers crawl into moiré" : mode === "tri" ? "Trilinear: stable but mush in the distance" : "Anisotropic: stable AND crisp at grazing angles"
        state(ctx, lbl, mode === "aniso")
      },
    }
  },
}

// ------------------------------------------------------------------ 64 meshlets & cluster LOD
const meshlets: DemoSpec = {
  id: "meshlets-cluster-lod",
  controls: [seg("mode", "LOD", [["object", "Whole-object LOD"], ["cluster", "Cluster LOD"]], "cluster")],
  create() {
    let lastLod = -1, popT = -9
    return {
      frame({ ctx, t, p }) {
        const cluster = p.mode === "cluster"
        stage(ctx)
        const GX = 10, GY = 6, x0 = 30, y0 = 34, pw = 40, ph = 34
        const camX = x0 + GX * pw / 2 + Math.cos(t * 0.45) * 210, camY = y0 + GY * ph / 2 + Math.sin(t * 0.9) * 90
        const lodOf = (d: number) => clamp(Math.floor(Math.log2(Math.max(1, d / 34))), 0, 3)
        const objLod = lodOf(hyp(camX - (x0 + GX * pw / 2), camY - (y0 + GY * ph / 2)) * 0.9)
        if (objLod !== lastLod) { if (lastLod >= 0 && !cluster) popT = t; lastLod = objLod }
        let tris = 0
        for (let j = 0; j < GY; j++)
          for (let i = 0; i < GX; i++) {
            const px = x0 + i * pw, py = y0 + j * ph
            const d = hyp(camX - (px + pw / 2), camY - (py + ph / 2))
            const lod = cluster ? lodOf(d) : objLod
            const n = 1 << (3 - lod)
            tris += n * n * 2
            const hue = (hash2(i, j) * 360) | 0
            ctx.fillStyle = `hsla(${hue}, 45%, ${30 + (3 - lod) * 6}%, 0.9)`
            ctx.fillRect(px, py, pw, ph)
            ctx.strokeStyle = `hsla(${hue}, 70%, 78%, 0.55)`
            ctx.lineWidth = 0.7
            ctx.beginPath()
            for (let k = 0; k <= n; k++) {
              ctx.moveTo(px + (k / n) * pw, py); ctx.lineTo(px + (k / n) * pw, py + ph)
              ctx.moveTo(px, py + (k / n) * ph); ctx.lineTo(px + pw, py + (k / n) * ph)
            }
            for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { ctx.moveTo(px + (a / n) * pw, py + (b / n) * ph); ctx.lineTo(px + ((a + 1) / n) * pw, py + ((b + 1) / n) * ph) }
            ctx.stroke()
            ctx.strokeStyle = "rgba(9,11,16,0.92)"
            ctx.lineWidth = 1.5
            ctx.strokeRect(px, py, pw, ph)
          }
        // camera
        ctx.fillStyle = alpha(C.gold, 0.12)
        ctx.beginPath(); ctx.arc(camX, camY, 140, 0, TAU); ctx.fill()
        disc(ctx, camX, camY, 7, C.gold)
        ring(ctx, camX, camY, 34, alpha(C.gold, 0.6), 1)
        ring(ctx, camX, camY, 68, alpha(C.gold, 0.35), 1)
        if (!cluster && t - popT < 0.35) {
          ctx.fillStyle = `rgba(255,255,255,${0.35 * (1 - (t - popT) / 0.35)})`
          ctx.fillRect(x0, y0, GX * pw, GY * ph)
          pill(ctx, "POP: whole mesh swapped", 240, 258, "bad", "center")
        }
        mono(ctx, `${tris.toLocaleString()} triangles`, 466, 286, C.cream, 11, "right")
        caption(ctx, "each coloured tile = one meshlet (≈128 tris max)", 14, 286, C.dim, 10)
        state(ctx, cluster ? "Cluster LOD: detail only where the camera is" : "Object LOD: all-or-nothing, pops", cluster)
      },
    }
  },
}

// ------------------------------------------------------------------ 65 spatial hash + fixed timestep
const hashGrid: DemoSpec = {
  id: "spatial-hash-fixed-timestep",
  controls: [seg("mode", "Collision", [["brute", "O(N²) pairs"], ["hash", "Spatial hash"]], "hash"), sl("hz", "Physics rate", 5, 60, 1, 12, " Hz")],
  create() {
    const N = 150
    const r = rng(11)
    const P = Array.from({ length: N }, () => ({ x: r() * W, y: 10 + r() * 190, vx: (r() - 0.5) * 70, vy: (r() - 0.5) * 70 }))
    let acc = 0, prevX = 40, curX = 40, simT = 0
    return {
      frame({ ctx, dt, p }) {
        const hashOn = p.mode === "hash"
        const hz = p.hz as number
        P.forEach((q) => { q.x += q.vx * dt; q.y += q.vy * dt; if (q.x < 0 || q.x > W) q.vx *= -1; if (q.y < 8 || q.y > 205) q.vy *= -1; q.x = clamp(q.x, 0, W); q.y = clamp(q.y, 8, 205) })
        const CS = 32
        const gw = Math.ceil(W / CS), gh = Math.ceil(216 / CS)
        const cells: number[][] = Array.from({ length: gw * gh }, () => [])
        P.forEach((q, i) => cells[clamp(Math.floor(q.y / CS), 0, gh - 1) * gw + clamp(Math.floor(q.x / CS), 0, gw - 1)].push(i))
        let checks = 0
        if (hashOn) for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
          const a = cells[j * gw + i].length
          for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 1]]) {
            const x = i + dx, y = j + dy
            if (x < 0 || y >= gh || x >= gw) continue
            const b = cells[y * gw + x].length
            checks += dx === 0 && dy === 0 ? (a * (a - 1)) / 2 : a * b
          }
        }
        else checks = (N * (N - 1)) / 2
        stage(ctx)
        if (hashOn) {
          for (let i = 0; i <= gw; i++) line(ctx, i * CS, 0, i * CS, 216, alpha(C.cream, 0.06), 1)
          for (let j = 0; j <= gh; j++) line(ctx, 0, j * CS, W, j * CS, alpha(C.cream, 0.06), 1)
        }
        const q0 = P[0]
        const gx = Math.floor(q0.x / CS), gy = Math.floor(q0.y / CS)
        if (hashOn) { ctx.fillStyle = alpha(C.sky, 0.12); ctx.fillRect((gx - 1) * CS, (gy - 1) * CS, CS * 3, CS * 3) }
        P.forEach((q, i) => {
          if (i === 0) return
          const near = hashOn ? Math.abs(Math.floor(q.x / CS) - gx) <= 1 && Math.abs(Math.floor(q.y / CS) - gy) <= 1 : true
          if (near && i % (hashOn ? 1 : 3) === 0) line(ctx, q0.x, q0.y, q.x, q.y, alpha(hashOn ? C.sky : C.bad, hashOn ? 0.5 : 0.08), 1)
        })
        P.forEach((q, i) => disc(ctx, q.x, q.y, i === 0 ? 5 : 3, i === 0 ? C.gold : "#94a3b8"))
        graphFrame(ctx, 300, 46, 168, 50)
        mono(ctx, `${checks.toLocaleString()} pair checks`, 310, 62, hashOn ? C.good : C.bad, 11)
        rr(ctx, 310, 74, 148, 8, 4); ctx.fillStyle = alpha(C.cream, 0.1); ctx.fill()
        rr(ctx, 310, 74, 148 * clamp(checks / 11175), 8, 4); ctx.fillStyle = hashOn ? C.good : C.bad; ctx.fill()
        // fixed timestep strip
        simT += dt
        acc += dt
        const step = 1 / hz
        while (acc >= step) { acc -= step; prevX = curX; curX += 150 * step; if (curX > 450) { curX = 40; prevX = 40 } }
        const alphaI = acc / step
        ctx.fillStyle = "#090b10"
        ctx.fillRect(0, 216, W, 84)
        line(ctx, 0, 216.5, W, 216.5, "rgba(255,255,255,0.1)", 1)
        for (const [lane, y, lbl] of [[0, 240, "raw physics"], [1, 274, "interpolated"]] as const) {
          line(ctx, 30, y, 460, y, alpha(C.cream, 0.1), 1)
          caption(ctx, lbl, 30, y - 13, lane ? C.good : C.bad, 9.5)
          const x = lane ? lerp(prevX, curX, alphaI) : curX
          disc(ctx, x, y, 7, lane ? C.good : C.bad)
        }
        mono(ctx, `physics ${hz} Hz · render 60 Hz`, 460, 227, C.dim, 9.5, "right")
        state(ctx, hashOn ? "Hash grid: only check your neighbours" : "Brute force: everyone vs everyone", hashOn)
        void simT
      },
    }
  },
}

export const renderDemos = [trim, hiz, msdf, mips, meshlets, hashGrid]
