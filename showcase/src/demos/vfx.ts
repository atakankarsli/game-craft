import {
  Buf, C, H, W, TAU, Spring, alpha, bird, blob, butterfly, caption, clamp, daySky, disc, easeOutBack, fbm2, fract, grassField, graphFrame,
  hash2, hero, layer, leafTree, lerp, line, mixHex, mono, noise1, perlin3, pill, ridge, rng, rr, smoothstep, stage, star, state, valueNoise2,
  hyp, type DemoSpec,
} from "./kit"

const seg = (key: string, label: string, opts: [string, string][], def: string) => ({
  kind: "segment" as const, key, label, options: opts.map(([value, l]) => ({ value, label: l })), default: def,
})
const sl = (key: string, label: string, min: number, max: number, step: number, def: number, unit = "") => ({
  kind: "slider" as const, key, label, min, max, step, default: def, unit,
})
const toS = (v: number) => (v <= 0 ? 0 : v >= 1 ? 255 : Math.pow(v, 1 / 2.2) * 255)

// ------------------------------------------------------------------ 46 dissolve + ember
const dissolve: DemoSpec = {
  id: "dissolve-ember",
  controls: [seg("mode", "Edge", [["cut", "Plain cut"], ["ember", "HDR ember edge"]], "ember"), sl("edge", "Edge width", 2, 20, 1, 10, "%")],
  create() {
    const BW = 240, BH = 150
    const buf = new Buf(BW, BH)
    const glow = new Buf(BW, BH)
    const small = layer(60, 38, 1)
    const N = new Float32Array(BW * BH)
    let nMin = 1e9, nMax = -1e9
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      const v = fbm2(x * 0.038, y * 0.038, 4)
      N[y * BW + x] = v
      if (v < nMin) nMin = v
      if (v > nMax) nMax = v
    }
    const nSpan = Math.max(nMax - nMin, 1e-4)
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      const i = y * BW + x
      const norm = (N[i] - nMin) / nSpan
      // Combine normalized fBm noise with upward burn gradient so flames lick up the shield
      N[i] = clamp(norm * 0.68 + (1 - y / BH) * 0.32)
    }
    const ash: { x: number; y: number; vy: number; vx: number; l: number; s: number }[] = []
    return {
      frame({ ctx, t, dt, p }) {
        const ember = p.mode === "ember"
        const ew = (p.edge as number) / 100
        // Keep threshold always dramatically mid-burn (0.20 .. 0.60) so 45-85% of the shield is crisp and burning
        const th = 0.20 + 0.40 * (0.5 - 0.5 * Math.cos(t * 0.9 + 1.1))
        const d = buf.d, gd = glow.d
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const i = y * BW + x, o = i * 4
            // Clean neutral shadcn obsidian studio backdrop with soft floor spot
            const rad = hyp((x - 120) / 110, (y - 74) / 80)
            const spot = Math.max(0, 1 - rad * 1.1) * 0.025
            let r = lerp(0.011, 0.024, y / BH) + spot * 0.9
            let g = lerp(0.013, 0.028, y / BH) + spot * 1.0
            let b = lerp(0.02, 0.04, y / BH) + spot * 1.4
            gd[o] = gd[o + 1] = gd[o + 2] = 0; gd[o + 3] = 255
            // Ornate Faceted Runic Kite Shield SDF
            const u = (x - 120) / 52, v = (y - 72) / 62
            const au = Math.abs(u)
            const topW = v < -0.55 ? 0.82 + (v + 0.95) * 0.45 : v < 0 ? 1.0 - (v + 0.55) * 0.18 : (1 - v) * 0.92
            const inside = v > -0.92 && v < 0.96 && au < topW
            if (inside) {
              const n = N[i]
              if (n >= th) {
                const edgeD = Math.min(topW - au, v + 0.92, (0.96 - v) * 0.85)
                const isRim = edgeD < 0.13
                const isRune = (au < 0.085 && v > -0.46 && v < 0.48) || (Math.abs(v + 0.08) < 0.08 && au < 0.36)
                const facet = u < 0 ? (v < -0.05 ? 1.08 : 0.78) : (v < -0.05 ? 0.68 : 0.44)
                if (isRim) {
                  // Brushed gold shield trim
                  r = 0.82 * facet; g = 0.58 * facet; b = 0.18 * facet
                } else if (isRune) {
                  // Arcane cyan center emblem
                  r = 0.22; g = 0.82; b = 1.05
                } else {
                  // Tempered cobalt-steel kite shield body
                  r = 0.14 * facet + 0.03; g = 0.38 * facet + 0.06; b = 0.78 * facet + 0.1
                }
                const e = n - th
                if (ember && e < ew * 1.4) {
                  if (e < ew) {
                    const k = 1 - e / ew
                    // White-hot core → molten gold → orange fire
                    const hr = 4.6 * k * k, hg = 2.6 * k * k * k, hb = 0.85 * Math.pow(k, 5)
                    r = lerp(r, hr, k); g = lerp(g, hg, k); b = lerp(b, hb, k)
                    gd[o] = toS(hr * 0.65); gd[o + 1] = toS(hg * 0.42); gd[o + 2] = toS(hb * 0.25)
                    if (Math.random() < 0.0014 * k) {
                      ash.push({
                        x: (x / BW) * W, y: (y / BH) * H,
                        vx: (Math.random() - 0.5) * 18, vy: -26 - Math.random() * 42,
                        l: 0.7 + Math.random() * 0.5, s: 1.2 + Math.random() * 1.6,
                      })
                    }
                  } else {
                    // Charred darkening band right before ignition
                    const char = 1 - (e - ew) / (ew * 0.4)
                    r *= 1 - char * 0.55; g *= 1 - char * 0.65; b *= 1 - char * 0.7
                  }
                }
              }
            }
            d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255
          }
        buf.draw(ctx)
        // Grounded pedestal shadow + ghost blueprint outline
        blob(ctx, 240, 278, 108, 12, 0.5)
        ctx.setLineDash([4, 5])
        ctx.strokeStyle = alpha(C.sky, 0.22)
        ctx.lineWidth = 1.2
        ctx.beginPath()
        ctx.moveTo(155, 42); ctx.lineTo(240, 30); ctx.lineTo(325, 42); ctx.lineTo(344, 144); ctx.lineTo(240, 268); ctx.lineTo(136, 144); ctx.closePath()
        ctx.stroke()
        ctx.setLineDash([])
        if (ember) {
          glow.put()
          small.c.drawImage(glow.canvas, 0, 0, 60, 38)
          ctx.save()
          ctx.globalCompositeOperation = "lighter"
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = "high"
          ctx.drawImage(small.canvas, 0, 0, W, H)
          ctx.restore()
        }
        for (let i = ash.length - 1; i >= 0; i--) {
          const a = ash[i]
          a.y += a.vy * dt; a.x += (a.vx + Math.sin(t * 4 + i) * 14) * dt; a.l -= dt * 0.75
          if (a.l <= 0) { ash.splice(i, 1); continue }
          disc(ctx, a.x, a.y, a.s * clamp(a.l), `rgba(255,${Math.round(145 + clamp(a.l) * 95)},70,${clamp(a.l)})`)
        }
        if (ash.length > 220) ash.splice(0, ash.length - 220)
        mono(ctx, `threshold ${th.toFixed(2)}`, 14, 286, C.cream, 10)
        state(ctx, ember ? "Ember edge: chars, glows, sheds ash" : "Plain cut: a hole punch", ember)
      },
    }
  },
}

// ------------------------------------------------------------------ 47 flow map + foam
const flow: DemoSpec = {
  id: "flow-map-foam",
  controls: [seg("mode", "Flow", [["single", "Single phase"], ["dual", "Dual phase"]], "dual"), sl("foam", "Shore foam", 0, 100, 1, 70, "%")],
  create() {
    const BW = 240, BH = 150
    const buf = new Buf(BW, BH)
    const TS = 64
    const tex = new Float32Array(TS * TS)
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
      const a = (x / TS) * TAU, b = (y / TS) * TAU
      tex[y * TS + x] = 0.5 + 0.24 * Math.sin(a * 3 + Math.sin(b * 2) * 1.4) * Math.sin(b * 4 + Math.cos(a * 2)) + 0.16 * Math.sin(a * 7 + b * 5)
    }
    const sample = (u: number, v: number) => {
      const x = ((u % 1) + 1) % 1 * TS, y = ((v % 1) + 1) % 1 * TS
      const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0
      const x1 = (x0 + 1) % TS, y1 = (y0 + 1) % TS
      return lerp(lerp(tex[y0 * TS + x0], tex[y0 * TS + x1], fx), lerp(tex[y1 * TS + x0], tex[y1 * TS + x1], fx), fy)
    }
    const rocks: [number, number, number, number][] = [[84, 78, 17, 0.4], [168, 56, 13.5, 2.1]]
    const rockR = (dx: number, dy: number, R: number, seed: number) => {
      const ang = Math.atan2(dy, dx)
      return R * (1 + 0.14 * Math.cos(ang * 3 + seed) + 0.09 * Math.sin(ang * 5 - seed * 1.4) + 0.06 * Math.cos(ang * 2 + 0.7))
    }
    const FX = new Float32Array(BW * BH), FY = new Float32Array(BW * BH), DEP = new Float32Array(BW * BH)
    for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
      const shoreTop = 21 + Math.sin(x * 0.04) * 3.5
      const shoreBot = 129 + Math.cos(x * 0.035) * 3.5
      let vx = 1, vy = 0, dep = Math.min(y - shoreTop, shoreBot - y) / 14
      for (const [cx, cy, R, seed] of rocks) {
        const dx = x - cx, dy = y - cy, r2 = dx * dx + dy * dy
        const rr2 = rockR(dx, dy, R, seed)
        const k = (R * R) / Math.max(r2, R * R * 0.55)
        vx -= k * (dx * dx - dy * dy) / Math.max(r2, 1)
        vy -= k * (2 * dx * dy) / Math.max(r2, 1)
        dep = Math.min(dep, (Math.sqrt(r2) - rr2) / 9)
      }
      vy += Math.sin(x * 0.035) * 0.14
      const i = y * BW + x
      FX[i] = vx; FY[i] = vy; DEP[i] = dep
    }
    return {
      frame({ ctx, t, p }) {
        const dual = p.mode === "dual"
        const foamK = (p.foam as number) / 100
        const speed = 0.35, str = 0.09
        const ph0 = fract(t * speed), ph1 = fract(t * speed + 0.5)
        const w0 = dual ? 1 - Math.abs(1 - 2 * ph0) : 1
        const d = buf.d
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const i = y * BW + x, o = i * 4
            const dep = DEP[i]
            let r: number, g: number, b: number
            if (dep < 0) {
              const n = valueNoise2(x * 0.24, y * 0.24)
              let hitRock: [number, number, number, number] | null = null
              let hitRad = 1
              for (const rk of rocks) {
                const rr2 = rockR(x - rk[0], y - rk[1], rk[2], rk[3])
                if ((x - rk[0]) ** 2 + (y - rk[1]) ** 2 < rr2 * rr2) { hitRock = rk; hitRad = rr2; break }
              }
              if (hitRock) {
                // Faceted angular river boulder with wet dark rim & mossy top ridge
                const [cx, cy] = hitRock
                const nx = (x - cx) / hitRad, ny = (y - cy) / hitRad
                const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
                // Quantize slight facet planes for sculpted stone feel
                const fnx = Math.round(nx * 3.5) / 3.5, fny = Math.round(ny * 3.5) / 3.5
                const lit = 0.22 + 0.92 * Math.max(0, -0.58 * fnx - 0.58 * fny + 0.58 * nz)
                const wet = smoothstep(0.0, 0.38, nz)
                const stone = (0.30 + n * 0.16) * lit * lerp(0.42, 1.0, wet)
                const moss = smoothstep(0.52, 0.82, n) * smoothstep(0.4, 0.8, nz) * 0.55
                r = lerp(stone * 0.94, 0.22 * lit, moss)
                g = lerp(stone * 0.98, 0.48 * lit, moss)
                b = lerp(stone * 1.06, 0.18 * lit, moss)
              } else {
                // Mossy meadow bank with wet dark stone edge
                const wetBand = smoothstep(-0.35, 0.0, dep)
                const grassR = 0.22 + n * 0.1, grassG = 0.46 + n * 0.14, grassB = 0.18 + n * 0.05
                r = lerp(grassR, 0.22 + n * 0.06, wetBand)
                g = lerp(grassG, 0.24 + n * 0.05, wetBand)
                b = lerp(grassB, 0.2 + n * 0.04, wetBand)
              }
            } else {
              const u = x / 54, v = y / 54
              const a = sample(u - FX[i] * ph0 * str * 8, v - FY[i] * ph0 * str * 8)
              const c2 = sample(u - FX[i] * ph1 * str * 8 + 0.37, v - FY[i] * ph1 * str * 8 + 0.21)
              const val = dual ? a * w0 + c2 * (1 - w0) : a
              const spec = smoothstep(0.68, 0.92, val) * 0.36
              const deep = clamp(dep / 2.6)
              r = lerp(0.14, 0.025, deep) + val * 0.12 + spec * 0.85
              g = lerp(0.62, 0.26, deep) + val * 0.2 + spec * 0.95
              b = lerp(0.68, 0.54, deep) + val * 0.22 + spec
              const foamN = valueNoise2(x * 0.28 - t * 3.2, y * 0.28) * 0.6 + valueNoise2(x * 0.65 - t * 5.2, y * 0.65) * 0.4
              const foam = smoothstep(0.95 * foamK, 0, dep) * smoothstep(0.32, 0.58, foamN + (1 - dep) * 0.32) * (foamK > 0 ? 1 : 0)
              r = lerp(r, 0.94, foam); g = lerp(g, 0.98, foam); b = lerp(b, 0.99, foam)
            }
            d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255
          }
        buf.draw(ctx)
        graphFrame(ctx, 330, 234, 138, 54, "PHASE WEIGHTS")
        rr(ctx, 340, 258, 118 * (dual ? w0 : 1), 8, 4); ctx.fillStyle = C.sky; ctx.fill()
        rr(ctx, 340, 272, 118 * (dual ? 1 - w0 : 0), 8, 4); ctx.fillStyle = C.teal; ctx.fill()
        state(ctx, dual ? "Dual phase: endless flow, no reset" : "Single phase: texture snaps back every loop", dual)
      },
    }
  },
}

// ------------------------------------------------------------------ 48 ribbon trails & sparks
const ribbon: DemoSpec = {
  id: "ribbon-trails",
  controls: [seg("mode", "Trail", [["dots", "Particle dots"], ["ribbon", "Ribbon + stretched sparks"]], "ribbon"), sl("speed", "Speed", 30, 200, 1, 110, "%")],
  create() {
    const hist: [number, number][] = []
    const sparks: { x: number; y: number; vx: number; vy: number; l: number }[] = []
    let ph = 0, px = 0, py = 0
    return {
      frame({ ctx, dt, p }) {
        const rib = p.mode === "ribbon"
        const sp = (p.speed as number) / 100
        ph += dt * 1.4 * sp * (1 + 0.6 * Math.sin(ph * 2))
        const x = 240 + Math.sin(ph) * 180, y = 150 + Math.sin(ph * 2) * 85
        const vx = (x - px) / Math.max(dt, 1e-3), vy = (y - py) / Math.max(dt, 1e-3)
        px = x; py = y
        hist.push([x, y])
        if (hist.length > 56) hist.shift()
        stage(ctx)
        if (rib) {
          if (Math.random() < 0.9) for (let k = 0; k < 2; k++) sparks.push({ x, y, vx: vx * 0.25 + (Math.random() - 0.5) * 260, vy: vy * 0.25 + (Math.random() - 0.5) * 260, l: 0.5 })
          const n = hist.length
          ctx.save()
          ctx.globalCompositeOperation = "lighter"
          for (let i = 1; i < n; i++) {
            const [x0, y0] = hist[i - 1], [x1, y1] = hist[i]
            const k = i / n, k0 = (i - 1) / n
            const ang = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2
            // Outer fiery signal-orange aura ribbon
            const w0 = 18 * k0 ** 1.25, w1 = 18 * k ** 1.25
            ctx.fillStyle = `rgba(249,${Math.round(lerp(68, 175, k))},${Math.round(lerp(22, 70, k))},${k * 0.72})`
            ctx.beginPath()
            ctx.moveTo(x0 + Math.cos(ang) * w0, y0 + Math.sin(ang) * w0)
            ctx.lineTo(x1 + Math.cos(ang) * w1, y1 + Math.sin(ang) * w1)
            ctx.lineTo(x1 - Math.cos(ang) * w1, y1 - Math.sin(ang) * w1)
            ctx.lineTo(x0 - Math.cos(ang) * w0, y0 - Math.sin(ang) * w0)
            ctx.closePath(); ctx.fill()
            // Hot white-gold plasma core ribbon
            const c0 = 6.5 * k0 ** 1.4, c1 = 6.5 * k ** 1.4
            ctx.fillStyle = `rgba(255,${Math.round(lerp(210, 250, k))},${Math.round(lerp(130, 225, k))},${k * 0.92})`
            ctx.beginPath()
            ctx.moveTo(x0 + Math.cos(ang) * c0, y0 + Math.sin(ang) * c0)
            ctx.lineTo(x1 + Math.cos(ang) * c1, y1 + Math.sin(ang) * c1)
            ctx.lineTo(x1 - Math.cos(ang) * c1, y1 - Math.sin(ang) * c1)
            ctx.lineTo(x0 - Math.cos(ang) * c0, y0 - Math.sin(ang) * c0)
            ctx.closePath(); ctx.fill()
          }
          for (let i = sparks.length - 1; i >= 0; i--) {
            const s = sparks[i]
            s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 300 * dt; s.vx *= 0.98; s.l -= dt
            if (s.l <= 0) { sparks.splice(i, 1); continue }
            const sp2 = hyp(s.vx, s.vy)
            const L = clamp(sp2 * 0.038, 2, 20)
            line(ctx, s.x, s.y, s.x - (s.vx / sp2) * L, s.y - (s.vy / sp2) * L, `rgba(255,216,130,${s.l * 2})`, 2)
          }
          ctx.restore()
        } else {
          hist.forEach(([hx, hy], i) => {
            if (i % 3) return
            disc(ctx, hx, hy, 3 + (i / hist.length) * 3, `rgba(249,155,95,${i / hist.length})`)
          })
        }
        const g = ctx.createRadialGradient(x, y, 0, x, y, 22)
        g.addColorStop(0, "rgba(255,255,245,1)"); g.addColorStop(0.35, "rgba(251,191,36,0.65)"); g.addColorStop(1, "rgba(249,115,22,0)")
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill()
        star(ctx, x, y, 8, "#fffef5", ph * 0.8)
        state(ctx, rib ? "Tapered ribbon + velocity sparks" : "Dots: gaps at speed, no direction", rib)
      },
    }
  },
}

// ------------------------------------------------------------------ 49 soft particles
const soft: DemoSpec = {
  id: "soft-particles",
  controls: [seg("mode", "Particles", [["hard", "Hard"], ["soft", "Depth-faded"]], "soft"), sl("soft", "Softness", 5, 100, 1, 50, "%")],
  create() {
    const BW = 200, BH = 125
    const buf = new Buf(BW, BH)
    const hY = 38, k = 150, Zw = 8
    const seam = hY + k / Zw
    const parts = Array.from({ length: 11 }, (_, i) => ({ z: 2.2 + hash2(i, 1) * 5.4, x: 24 + hash2(i, 2) * 152, ph: hash2(i, 3) * TAU, r: 0 })).sort((a, b) => b.z - a.z)
    return {
      frame({ ctx, t, p }) {
        const softOn = p.mode === "soft"
        const sK = (p.soft as number) / 100 * 1.6
        const d = buf.d
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const o = (y * BW + x) * 4
            let sceneZ: number, r: number, g: number, b: number
            if (y < seam) {
              sceneZ = Zw
              const n = valueNoise2(x * 0.2, y * 0.2)
              // Chiseled slate dungeon masonry wall
              r = 0.14 + n * 0.06; g = 0.16 + n * 0.06; b = 0.21 + n * 0.08
              const brickRow = Math.floor(y / 11)
              if (fract((x + (brickRow & 1) * 9) / 18) < 0.07 || fract(y / 11) < 0.1) { r *= 0.65; g *= 0.65; b *= 0.7 }
            } else {
              sceneZ = k / (y - hY)
              const wx = (x - BW / 2) / 50 * sceneZ
              const ch = (Math.floor(wx * 1.2) + Math.floor(sceneZ * 1.2)) & 1
              r = ch ? 0.24 : 0.17; g = ch ? 0.22 : 0.16; b = ch ? 0.22 : 0.19
            }
            for (const pt of parts) {
              const z = pt.z
              const py = hY + k / z - 6 / z * 5 + Math.sin(t * 0.6 + pt.ph) * 4
              const px = pt.x + Math.sin(t * 0.4 + pt.ph) * 10
              const R = 88 / z
              const dx = x - px, dy = y - py
              const d2 = (dx * dx + dy * dy) / (R * R)
              if (d2 >= 1) continue
              let a = (1 - d2) * (1 - d2) * 0.62
              const diff = sceneZ - z
              if (diff <= 0) continue
              if (softOn) a *= clamp(diff / sK)
              r = lerp(r, 0.9, a); g = lerp(g, 0.92, a); b = lerp(b, 0.96, a)
            }
            d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255
          }
        buf.draw(ctx)
        parts.sort((a, b) => b.z - a.z)
        state(ctx, softOn ? "Soft: smoke melts into floor & wall" : "Hard: razor seams where sprites cut geometry", softOn)
      },
    }
  },
}

// ------------------------------------------------------------------ 50 wind field
const wind: DemoSpec = {
  id: "wind-field",
  controls: [seg("mode", "Wind", [["sync", "One sine"], ["field", "Gust field + phase"]], "field"), sl("gust", "Gust strength", 0, 100, 1, 70, "%")],
  create() {
    const blades = Array.from({ length: 380 }, (_, i) => {
      const row = hash2(i, 1)
      return { x: hash2(i, 2) * 500 - 10, y: 158 + row * row * 144, h: 14 + hash2(i, 3) * 16, ph: hash2(i, 4) * TAU, c: hash2(i, 5) }
    }).sort((a, b) => a.y - b.y)
    // branching oak: parent index, rest angle, length, width, depth, phase
    type Br = { p: number; a: number; len: number; w: number; d: number; ph: number }
    const br: Br[] = []
    const rnd = rng(21)
    const grow = (p: number, a: number, len: number, w: number, d: number) => {
      const i = br.push({ p, a, len, w, d, ph: rnd() * TAU }) - 1
      if (d < 4) {
        const n = d === 0 ? 3 : 2
        for (let k = 0; k < n; k++) grow(i, (k - (n - 1) / 2) * (d === 0 ? 0.62 : 0.74) + (rnd() - 0.5) * 0.3, len * 0.74, w * 0.6, d + 1)
      }
    }
    grow(-1, 0, 46, 12, 0)
    const ang = new Float32Array(br.length), ex = new Float32Array(br.length), ey = new Float32Array(br.length)
    const flowers = Array.from({ length: 16 }, (_, i) => ({ x: 14 + hash2(i, 21) * 452, y: 214 + hash2(i, 22) * 80, c: i % 3 }))
    return {
      frame({ ctx, t, p }) {
        const field = p.mode === "field"
        const G = (p.gust as number) / 100
        daySky(ctx, t, 152, { top: "#4f9be8", bottom: "#fbe9c4", sun: [84, 58], clouds: 4 })
        ridge(ctx, 150, 40, "#93b4d6", 2, 0, 0.006, 0.2)
        ridge(ctx, 158, 20, "#6aa56c", 5, 0, 0.012, 0.3)
        grassField(ctx, 152, "#94cc62", "#3f8136", 5)
        const gustAt = (x: number) => {
          const ph = x * 0.012 - t * 1.6
          return Math.max(0, Math.sin(ph)) ** 3 * G + perlin3(x * 0.01 - t * 0.6, 0.3, 0) * 0.3 * G
        }
        // gust light: a pale band sweeps the meadow where the blades lie flat
        if (field) for (let x = -20; x < W + 20; x += 20) {
          const g = gustAt(x)
          if (g > 0.08) { ctx.fillStyle = `rgba(245,250,190,${g * 0.2})`; ctx.fillRect(x, 156, 20, H - 156) }
        }
        // tree
        const TX = 384, TY = 204
        const tg = field ? gustAt(TX) : 0
        blob(ctx, TX + 14, TY + 3, 74, 11, 0.34, "16,44,18")
        br.forEach((b, i) => {
          const sway = field
            ? (Math.sin(t * 1.3 + b.ph) * 0.016 + tg * 0.055) * (0.5 + b.d * 0.55) + Math.sin(t * 3.1 + b.ph * 2) * 0.012 * b.d * (0.3 + G)
            : Math.sin(t * 2) * 0.05
          const pa = b.p < 0 ? 0 : ang[b.p], px = b.p < 0 ? TX : ex[b.p], py = b.p < 0 ? TY : ey[b.p]
          ang[i] = pa + b.a + sway
          ex[i] = px + Math.sin(ang[i]) * b.len; ey[i] = py - Math.cos(ang[i]) * b.len
        })
        // shadowed underside of the crown first, so branches read against it
        br.forEach((b, i) => { if (b.d >= 3) disc(ctx, ex[i] + 4, ey[i] + 7, b.d === 4 ? 17 : 20, "#1c5631") })
        ctx.lineCap = "round"
        br.forEach((b, i) => {
          const px = b.p < 0 ? TX : ex[b.p], py = b.p < 0 ? TY : ey[b.p]
          ctx.strokeStyle = "#4a2d1b"; ctx.lineWidth = b.w
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex[i], ey[i]); ctx.stroke()
          if (b.w > 2.4) {
            ctx.strokeStyle = "#8a5a36"; ctx.lineWidth = b.w * 0.28
            ctx.beginPath(); ctx.moveTo(px - b.w * 0.26, py); ctx.lineTo(ex[i] - b.w * 0.26, ey[i]); ctx.stroke()
          }
        })
        ctx.fillStyle = "#4a2d1b"
        ctx.beginPath(); ctx.moveTo(TX - 14, TY + 2); ctx.quadraticCurveTo(TX - 6, TY - 4, TX - 6, TY - 16); ctx.lineTo(TX + 6, TY - 16); ctx.quadraticCurveTo(TX + 6, TY - 4, TX + 15, TY + 2); ctx.fill()
        br.forEach((b, i) => { if (b.d >= 3) disc(ctx, ex[i], ey[i], b.d === 4 ? 15 : 17, i % 2 ? "#3c8a3a" : "#34803a") })
        br.forEach((b, i) => { if (b.d === 4) disc(ctx, ex[i] - 4, ey[i] - 5, 9.5, i % 3 ? "#7cc152" : "#93d45c") })
        br.forEach((b, i) => { if (b.d === 4 && i % 2 === 0) disc(ctx, ex[i] - 6.5, ey[i] - 8, 4, "#d6f08f") })
        // leaves torn loose by the gust
        if (field) for (let k = 0; k < 7; k++) {
          const u = (t * 0.3 + k * 0.143) % 1
          const lx = TX - 30 + u * 190 + Math.sin(u * 9 + k) * 12, ly = 96 + k * 9 + Math.sin(u * 12 + k * 2) * 14 + u * 40
          ctx.save(); ctx.translate(lx, ly); ctx.rotate(u * 14 + k)
          ctx.fillStyle = alpha(k % 2 ? "#a6d95f" : "#e9c46a", Math.min(1, (1 - u) * 3) * G)
          ctx.beginPath(); ctx.ellipse(0, 0, 4, 1.8, 0, 0, TAU); ctx.fill()
          ctx.restore()
        }
        blades.forEach((b) => {
          const s = 0.55 + (b.y - 158) / 144 * 0.9
          let bend: number, light = 0
          if (field) {
            const g = gustAt(b.x)
            bend = 0.25 + g * 0.9 + Math.sin(t * 3 + b.ph) * 0.12 * (0.4 + G)
            light = g
          } else bend = 0.3 + Math.sin(t * 2.2) * 0.35
          const h = b.h * s
          const tx = b.x + Math.sin(bend) * h, ty = b.y - Math.cos(bend) * h
          ctx.strokeStyle = mixHex(mixHex("#2f6f31", "#93cd58", b.c), "#f4f6a4", clamp(light * 0.85))
          ctx.lineWidth = 2.6 * s
          ctx.beginPath()
          ctx.moveTo(b.x, b.y)
          ctx.quadraticCurveTo(b.x + Math.sin(bend) * h * 0.3, b.y - h * 0.6, tx, ty)
          ctx.stroke()
        })
        // meadow flowers nod with the same field
        flowers.forEach((f, i) => {
          const s = 0.6 + (f.y - 214) / 80 * 0.7
          const bend = field ? 0.1 + gustAt(f.x) * 0.7 + Math.sin(t * 2.6 + i) * 0.08 : 0.15 + Math.sin(t * 2.2) * 0.3
          const hx = f.x + Math.sin(bend) * 20 * s, hy = f.y - Math.cos(bend) * 20 * s
          ctx.strokeStyle = "#2f6f31"; ctx.lineWidth = 1.6 * s
          ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.quadraticCurveTo(f.x + Math.sin(bend) * 6 * s, f.y - 12 * s, hx, hy); ctx.stroke()
          disc(ctx, hx, hy, 3.6 * s, ["#fff7d6", "#fda4af", "#fde047"][f.c]); disc(ctx, hx, hy, 1.5 * s, "#f59e0b")
        })
        // flowing wind ribbons ride the gust fronts
        if (field && G > 0.05) {
          ctx.lineCap = "round"
          for (let r = 0; r < 5; r++) {
            const head = ((t * 133 + r * 173) % (W + 300)) - 120
            const y0 = 84 + r * 37
            let px = 0, py = 0
            for (let i = 0; i < 30; i++) {
              const x = head - i * 7
              const curl = Math.exp(-((i - 5) ** 2) / 9)
              const y = y0 + Math.sin(x * 0.02 + r * 2) * 11 + Math.sin(x * 0.07 + t * 2) * 2 - curl * 9
              if (i > 0) {
                ctx.strokeStyle = `rgba(255,255,255,${(1 - i / 30) * 0.5 * G})`
                ctx.lineWidth = 2.2 * (1 - i / 34)
                ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke()
              }
              px = x; py = y
            }
          }
        }
        pill(ctx, field ? "gust front →" : "every blade on the same metronome", 12, 268, "plain", "left", 10)
        state(ctx, field ? "Gust bands roll across, blades out of phase" : "One sine: robotic metronome sway", field)
      },
    }
  },
}

// ------------------------------------------------------------------ 51 SDF + smooth min
const smin: DemoSpec = {
  id: "sdf-smin",
  controls: [seg("mode", "Blend", [["min", "min (hard)"], ["smin", "smin (smooth)"]], "smin"), sl("k", "Smoothness k", 2, 40, 1, 18)],
  create() {
    const BW = 240, BH = 150
    const buf = new Buf(BW, BH)
    const sm = (a: number, b: number, k: number) => { const h = clamp(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h) }
    return {
      frame({ ctx, t, p }) {
        const smooth = p.mode === "smin"
        const k = (p.k as number) * 0.75
        const blobs: [number, number, number][] = [
          [120 + Math.cos(t * 0.9) * 44, 75 + Math.sin(t * 1.3) * 24, 21],
          [120 + Math.cos(t * 0.7 + 2) * 50, 75 + Math.sin(t * 0.9 + 1) * 30, 16.5],
          [120 + Math.cos(t * 1.1 + 4) * 38, 75 + Math.sin(t * 0.8 + 3) * 32, 13.5],
        ]
        const d = buf.d
        for (let y = 0; y < BH; y++)
          for (let x = 0; x < BW; x++) {
            const qx = Math.abs(x - 120) - 33, qy = Math.abs(y - 120) - 6
            let dist = hyp(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - 4.5
            for (const [cx, cy, R] of blobs) {
              const dd = hyp(x - cx, y - cy) - R
              dist = smooth ? sm(dist, dd, k) : Math.min(dist, dd)
            }
            let r: number, g: number, b: number
            if (dist < 0) {
              const dep = clamp(-dist / 22)
              // Glossy molten amber-orange core
              r = lerp(1.0, 0.85, dep); g = lerp(0.62, 0.2, dep); b = lerp(0.18, 0.08, dep)
            } else {
              const band = 0.5 + 0.5 * Math.cos(dist * 0.65)
              const fade = Math.exp(-dist * 0.028)
              r = 0.014 + band * 0.045 * fade; g = 0.018 + band * 0.085 * fade; b = 0.03 + band * 0.14 * fade
            }
            const edge = 1 - smoothstep(0, 1.5, Math.abs(dist))
            r = lerp(r, 1, edge); g = lerp(g, 0.94, edge); b = lerp(b, 0.82, edge)
            const o = (y * BW + x) * 4
            d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255
          }
        buf.draw(ctx)
        mono(ctx, smooth ? `smin(a, b, k = ${((p.k as number) / 2).toFixed(0)})` : "min(a, b)", 14, 286, C.cream, 11)
        state(ctx, smooth ? "smin: shapes melt like liquid" : "min: hard creases where shapes meet", smooth)
      },
    }
  },
}

// ------------------------------------------------------------------ 52 daylight impact backdrop
const backdrop: DemoSpec = {
  id: "daylight-impact-backdrop",
  controls: [seg("mode", "Spell", [["add", "Additive only"], ["backdrop", "Dark disc + additive"]], "backdrop"), { kind: "action", action: "cast", label: "Cast", icon: "sparkles" }],
  create() {
    let castT = -9, lastAuto = -9, pending = false
    const RUNES = 16
    return {
      action() { pending = true },
      frame({ ctx, t, p }) {
        if (pending || t - lastAuto > 2.2) { pending = false; castT = t; lastAuto = t }
        const on = p.mode === "backdrop"
        daySky(ctx, t, 168, { top: "#62adf2", bottom: "#fff0cf", sun: [404, 52], clouds: 3 })
        ridge(ctx, 166, 36, "#a3c2e0", 3, 0, 0.006, 0.2)
        ridge(ctx, 172, 18, "#7fb97a", 8, 0, 0.011, 0.3)
        grassField(ctx, 168, "#b4de84", "#6fb354", 2)
        for (const [tx, ty, ts] of [[52, 190, 0.8], [436, 186, 0.66]]) leafTree(ctx, tx, ty, ts, { sway: Math.sin(t * 1.2 + tx) * 1.4, seed: tx })
        const e = t - castT
        const cx = 240, cy = 214, SQ = 0.34
        const live = e >= 0 && e < 1.7
        const u = clamp(e / 1.7)
        const grow = easeOutBack(clamp(e / 0.3), 1.5)
        const fade = 1 - smoothstep(0.62, 1, u)
        if (live && on) {
          // the trick: darken the ground first so additive light has something to add to
          ctx.save()
          ctx.globalCompositeOperation = "multiply"
          const R = 150 * grow
          ctx.translate(cx, cy); ctx.scale(1, SQ * 1.5)
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, R)
          const a = 0.86 * fade
          g.addColorStop(0, `rgba(32,14,78,${a})`); g.addColorStop(0.62, `rgba(54,34,112,${a * 0.8})`); g.addColorStop(1, "rgba(120,100,170,0)")
          ctx.fillStyle = g
          ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill()
          ctx.restore()
          // and a dim column behind the pillar of light
          ctx.save()
          ctx.globalCompositeOperation = "multiply"
          const cg = ctx.createLinearGradient(cx - 70, 0, cx + 70, 0)
          cg.addColorStop(0, "rgba(255,255,255,1)"); cg.addColorStop(0.5, `rgba(${Math.round(255 - 170 * fade)},${Math.round(255 - 190 * fade)},${Math.round(255 - 120 * fade)},1)`); cg.addColorStop(1, "rgba(255,255,255,1)")
          ctx.fillStyle = cg
          ctx.fillRect(cx - 70, 30, 140, cy - 30)
          ctx.restore()
        }
        if (live) {
          // arcane circle laid on the ground plane
          ctx.save()
          ctx.globalCompositeOperation = "lighter"
          ctx.translate(cx, cy); ctx.scale(grow, grow * SQ)
          const A = fade
          const gold = (a: number) => `rgba(255,206,110,${a * A})`, cyan = (a: number) => `rgba(120,226,255,${a * A})`
          const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, 104)
          gg.addColorStop(0, gold(0.5)); gg.addColorStop(0.7, cyan(0.12)); gg.addColorStop(1, "rgba(120,226,255,0)")
          ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, 104, 0, TAU); ctx.fill()
          ctx.lineWidth = 3.4; ctx.strokeStyle = gold(1)
          ctx.beginPath(); ctx.arc(0, 0, 100, 0, TAU); ctx.stroke()
          ctx.lineWidth = 1.6; ctx.strokeStyle = cyan(0.9)
          ctx.beginPath(); ctx.arc(0, 0, 90, 0, TAU); ctx.stroke()
          ctx.lineWidth = 2.4; ctx.strokeStyle = gold(0.9)
          ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU); ctx.stroke()
          // rune band between the rings
          ctx.save(); ctx.rotate(t * 0.5)
          ctx.strokeStyle = cyan(1); ctx.lineWidth = 2.2; ctx.lineCap = "round"
          for (let k = 0; k < RUNES; k++) {
            const a = (k / RUNES) * TAU
            ctx.save(); ctx.rotate(a); ctx.translate(76, 0)
            ctx.beginPath()
            const v = k % 4
            if (v === 0) { ctx.moveTo(-7, -5); ctx.lineTo(7, 0); ctx.lineTo(-7, 5) }
            else if (v === 1) { ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.moveTo(0, -6); ctx.lineTo(0, 6) }
            else if (v === 2) { ctx.moveTo(-6, -6); ctx.lineTo(6, -6); ctx.lineTo(-6, 6); ctx.lineTo(6, 6) }
            else { ctx.moveTo(-7, 5); ctx.lineTo(0, -6); ctx.lineTo(7, 5) }
            ctx.stroke(); ctx.restore()
          }
          ctx.restore()
          // counter-rotating hexagram
          ctx.save(); ctx.rotate(-t * 0.8)
          ctx.strokeStyle = gold(0.95); ctx.lineWidth = 2.6; ctx.lineJoin = "round"
          for (let k = 0; k < 2; k++) {
            ctx.beginPath()
            for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + k * Math.PI / 3; i ? ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62) : ctx.moveTo(Math.cos(a) * 62, Math.sin(a) * 62) }
            ctx.closePath(); ctx.stroke()
          }
          ctx.restore()
          ctx.restore()
          // expanding shock rings
          ctx.save()
          ctx.globalCompositeOperation = "lighter"
          ctx.translate(cx, cy); ctx.scale(1, SQ)
          for (let k = 0; k < 2; k++) {
            const ru = clamp((e - 0.12 - k * 0.16) / 0.7)
            if (ru > 0 && ru < 1) { ctx.strokeStyle = `rgba(255,236,190,${(1 - ru) * 0.9})`; ctx.lineWidth = 5 * (1 - ru) + 1; ctx.beginPath(); ctx.arc(0, 0, 60 + ru * 150, 0, TAU); ctx.stroke() }
          }
          ctx.restore()
        }
        hero(ctx, cx, cy + 6, 0.9, { squash: live ? 1 + Math.sin(clamp(e / 0.4) * Math.PI) * 0.08 : 1 })
        if (live) {
          ctx.save()
          ctx.globalCompositeOperation = "lighter"
          // pillar of light
          const pu = clamp((e - 0.1) / 0.3), pf = fade * pu
          const pw = 26 + 22 * (1 - pu)
          const pg = ctx.createLinearGradient(cx - pw, 0, cx + pw, 0)
          pg.addColorStop(0, "rgba(255,190,90,0)"); pg.addColorStop(0.35, `rgba(255,206,110,${0.5 * pf})`); pg.addColorStop(0.5, `rgba(255,250,230,${0.85 * pf})`)
          pg.addColorStop(0.65, `rgba(255,206,110,${0.5 * pf})`); pg.addColorStop(1, "rgba(255,190,90,0)")
          ctx.fillStyle = pg
          ctx.fillRect(cx - pw, 26, pw * 2, cy - 22)
          // rune shards spiral up the pillar
          for (let i = 0; i < 12; i++) {
            const su = clamp((e - 0.15 - i * 0.03) / 1.1)
            if (su <= 0 || su >= 1) continue
            const a = i * 1.9 + su * 5, rad = 30 + i * 3 + su * 22
            const sx = cx + Math.cos(a) * rad, sy = cy - 6 - su * (120 + i * 6) + Math.sin(a) * rad * SQ
            ctx.save(); ctx.translate(sx, sy); ctx.rotate(a * 2)
            ctx.fillStyle = i % 2 ? `rgba(120,226,255,${(1 - su) * 0.95})` : `rgba(255,214,130,${(1 - su) * 0.95})`
            const s = 5.5 * (1 - su * 0.5)
            ctx.beginPath(); ctx.moveTo(0, -s * 1.5); ctx.lineTo(s * 0.7, 0); ctx.lineTo(0, s * 1.5); ctx.lineTo(-s * 0.7, 0); ctx.closePath(); ctx.fill()
            ctx.restore()
          }
          for (let i = 0; i < 14; i++) {
            const su = clamp((e - 0.1) / 0.9)
            const a = (i / 14) * TAU + castT
            const rr2 = 20 + su * 150 * (0.7 + hash2(i, 9) * 0.5)
            star(ctx, cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2 * SQ - su * 30, 6 * (1 - su), `rgba(255,224,150,${1 - su})`, a)
          }
          ctx.restore()
        }
        // contrast estimate
        const bgL = 0.8
        const glowL = on ? 0.8 * 0.35 + 0.5 : Math.min(1, 0.8 + 0.5)
        const cr = on ? (Math.min(1, glowL + 0.4) + 0.05) / (0.8 * 0.35 + 0.05) : (glowL + 0.05) / (bgL + 0.05)
        graphFrame(ctx, 330, 240, 138, 48)
        caption(ctx, "glow vs ground contrast", 340, 254, C.dim, 9.5)
        mono(ctx, `${cr.toFixed(1)} : 1`, 340, 272, on ? C.good : C.bad, 13)
        state(ctx, on ? "Dark disc first: the burst pops in daylight" : "Additive on bright grass: washes to nothing", on)
      },
    }
  },
}

// ------------------------------------------------------------------ 53 ambient fauna & responsive detail
const fauna: DemoSpec = {
  id: "ambient-fauna",
  controls: [seg("mode", "World", [["static", "Static"], ["alive", "Responsive"]], "alive")],
  create() {
    const blades = Array.from({ length: 240 }, (_, i) => ({ x: hash2(i, 1) * W, y: 192 + hash2(i, 2) * 104, h: 12 + hash2(i, 3) * 14, bend: 0, ph: hash2(i, 4) * TAU, c: hash2(i, 9) })).sort((a, b) => a.y - b.y)
    const BC: [string, string][] = [["#5b4b8a", "#f6c8a0"], ["#b4451f", "#fde3c0"], ["#2f6fd0", "#eaf2ff"], ["#c08a12", "#fff0b8"], ["#3f8f6a", "#eaf7d8"], ["#7a5a3c", "#f1dcc0"]]
    const birds = Array.from({ length: 6 }, (_, i) => ({ hx: 60 + i * 70 + hash2(i, 5) * 20, hy: 222 + hash2(i, 6) * 50, x: 0, y: 0, vx: 0, vy: 0, flying: false, t: 0, face: i % 2 ? 1 : -1 }))
    birds.forEach((b) => { b.x = b.hx; b.y = b.hy })
    const flies = [0, 1, 2, 3]
    const FC = [C.coral, C.gold, C.violet, C.sky]
    const heroX = new Spring(0.6, 1, 0, 100)
    return {
      frame({ ctx, t, dt, p, ptr }) {
        const alive = p.mode === "alive"
        daySky(ctx, alive ? t : 0, 182, { top: "#58a4ee", bottom: "#fceacb", sun: [408, 54], clouds: 4 })
        ridge(ctx, 180, 34, "#9cbfe0", 4, 0, 0.006, 0.2)
        ridge(ctx, 186, 18, "#63a069", 9, 0, 0.014, 0.4)
        grassField(ctx, 182, "#98cf6c", "#3f8438", 7)
        leafTree(ctx, 66, 200, 0.82, { sway: alive ? Math.sin(t * 1.1) * 1.6 : 0, seed: 2 })
        leafTree(ctx, 428, 198, 0.64, { sway: alive ? Math.sin(t * 1.3 + 1) * 1.4 : 0, seed: 6 })
        const target = ptr.inside ? clamp(ptr.x, 30, 450) : 240 + Math.sin(t * 0.45) * 190
        const hx = heroX.update(dt || 0.016, target), hy = 248
        // birds
        birds.forEach((b, i) => {
          const dist = hyp(b.x - hx, b.y - hy)
          if (alive && !b.flying && dist < 80) { b.flying = true; b.t = t; b.vx = (b.x - hx) * 2 + (Math.random() - 0.5) * 60; b.vy = -160 - Math.random() * 80; b.face = b.vx >= 0 ? 1 : -1 }
          if (b.flying) {
            b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 40 * dt
            if (t - b.t > 2.6 && Math.abs(hx - b.hx) > 110) { b.flying = false; b.x = b.hx; b.y = b.hy }
          }
          const [col, belly] = BC[i]
          if (b.flying) {
            blob(ctx, b.x, b.hy + 2, 7, 2, 0.18 * clamp(1 - (b.hy - b.y) / 120), "16,44,18")
            bird(ctx, b.x, b.y, 1.15, { flap: Math.sin(t * 22 + i), col, belly, face: b.face })
          } else {
            const peck = alive ? Math.max(0, Math.sin(t * 3 + i * 2)) ** 8 : 0
            const hop = alive ? Math.max(0, Math.sin(t * 1.7 + i * 1.9)) ** 14 * 4 : 0
            blob(ctx, b.x, b.y + 1, 9, 2.6, 0.36, "16,44,18")
            bird(ctx, b.x, b.y - hop, 1.2, { flap: null, col, belly, face: b.face, peck })
          }
        })
        // grass parting
        let heroDrawn = false
        ctx.lineCap = "round"
        blades.forEach((b) => {
          if (!heroDrawn && b.y >= hy) { heroDrawn = true; hero(ctx, hx, hy, 0.9, { face: target > hx ? 1 : -1 }) }
          let push = 0
          if (alive) {
            const dx = b.x - hx, dy = (b.y - hy) * 2
            const dd = hyp(dx, dy)
            push = dd < 50 ? Math.sign(dx) * (1 - dd / 50) * 1.1 : 0
            b.bend = lerp(b.bend, push, clamp(dt * (push ? 14 : 3)))
          } else b.bend = 0
          const sway = alive ? Math.sin(t * 2 + b.ph + b.x * 0.02) * 0.12 : 0
          const a = b.bend + sway + 0.05
          const s = 0.65 + (b.y - 192) / 104 * 0.7
          const tx = b.x + Math.sin(a) * b.h * s, ty = b.y - Math.cos(a) * b.h * s
          ctx.strokeStyle = mixHex(mixHex("#2f7434", "#8ccb5c", b.c), "#f2f5a0", clamp(Math.abs(b.bend) * 0.7))
          ctx.lineWidth = 2.5 * s
          ctx.beginPath(); ctx.moveTo(b.x, b.y)
          ctx.quadraticCurveTo(b.x + Math.sin(a) * b.h * 0.4 * s, b.y - b.h * 0.6 * s, tx, ty)
          ctx.stroke()
        })
        if (!heroDrawn) hero(ctx, hx, hy, 0.9, { face: target > hx ? 1 : -1 })
        // butterflies and drifting pollen
        if (alive) {
          flies.forEach((i) => {
            const fx = 240 + noise1(t * 0.3, i) * 220, fy = 128 + noise1(t * 0.4, i + 7) * 64
            butterfly(ctx, fx, fy, 1.15, Math.abs(Math.sin(t * 16 + i)), FC[i], 0.9)
          })
          for (let i = 0; i < 14; i++) {
            const mx = (hash2(i, 81) * W + t * (10 + hash2(i, 82) * 14)) % W, my = 110 + hash2(i, 83) * 150 + Math.sin(t * 0.9 + i) * 8
            disc(ctx, mx, my, 1.1 + hash2(i, 84), `rgba(255,252,220,${0.35 + 0.3 * Math.sin(t * 2 + i)})`)
          }
        }
        pill(ctx, ptr.inside ? "you are steering the hero" : "move your pointer over the meadow", 12, 268, "plain", "left", 10)
        state(ctx, alive ? "Grass parts, birds scatter, life idles" : "Static: a painted backdrop", alive)
      },
    }
  },
}

export const vfxDemos = [dissolve, flow, ribbon, soft, wind, smin, backdrop, fauna]
