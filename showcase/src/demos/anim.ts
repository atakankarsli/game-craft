import {
  C, H, W, TAU, Spring, alpha, arrow, blob, caption, clamp, combatBoot, disc, easeInOutCubic, easeOutCubic, font,
  fract, gameSlime, graphFrame, greatsword, ground, hash2, hero, knightTorso, lerp, line, mixHex, mono, noise1, pill,
  ring, rr, smoothstep, stage, star, state, taperLimb, vignette, type DemoSpec,
} from "./kit"

const seg = (key: string, label: string, opts: [string, string][], def: string) => ({
  kind: "segment" as const, key, label, options: opts.map(([value, l]) => ({ value, label: l })), default: def,
})
const sl = (key: string, label: string, min: number, max: number, step: number, def: number, unit = "", fmt?: (v: number) => string) => ({
  kind: "slider" as const, key, label, min, max, step, default: def, unit, fmt,
})

// two-bone analytic IK: returns knee position, bending toward dir (+1 forward)
function ik2(hx: number, hy: number, fx: number, fy: number, l1: number, l2: number, dir = 1): [number, number] {
  const dx = fx - hx, dy = fy - hy
  const d = clamp(Math.hypot(dx, dy), 1, l1 + l2 - 0.01)
  const a = Math.atan2(dy, dx)
  const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)
  const off = Math.acos(c)
  const ang = a - off * dir
  return [hx + Math.cos(ang) * l1, hy + Math.sin(ang) * l1]
}

// ------------------------------------------------------------------ 1 IK & foot locking
const ik: DemoSpec = {
  id: "ik-foot-locking",
  controls: [seg("mode", "Solver", [["fk", "Canned FK"], ["ik", "IK + foot lock"]], "ik"), sl("rough", "Terrain", 0, 100, 1, 70, "%")],
  create() {
    const hipS = new Spring(3.2, 0.82, 0)
    let first = true
    return {
      frame({ ctx, t, dt, p }) {
        const on = p.mode === "ik"
        const R = (p.rough as number) / 100
        const speed = 58, S = 50, L1 = 36, L2 = 36
        const camX = t * speed
        const hipSX = 200
        const terrain = (wx: number) => {
          const k = Math.floor(wx / 72)
          const lvl = Math.floor(hash2(k, 3) * 4) - 1.2
          const lvl2 = Math.floor(hash2(k + 1, 3) * 4) - 1.2
          const f = smoothstep(56, 72, wx - k * 72)
          return 226 - R * (lerp(lvl, lvl2, f) * 13 + Math.sin(wx * 0.021) * 6)
        }
        stage(ctx)
        // layered obsidian mountain & ruin silhouettes
        ctx.fillStyle = "#131722"
        ctx.beginPath()
        ctx.moveTo(0, H)
        for (let x = 0; x <= W; x += 8) ctx.lineTo(x, 152 + Math.sin((x + camX * 0.22) * 0.014) * 18 + noise1((x + camX * 0.22) * 0.009) * 14)
        ctx.lineTo(W, H)
        ctx.fill()
        // distant monolith pillars
        for (let i = 0; i < 6; i++) {
          const rx = ((i * 115 - camX * 0.35) % (W + 120) + W + 120) % (W + 120) - 40
          const rh = 44 + hash2(i, 9) * 34
          ctx.fillStyle = "#181d2b"
          rr(ctx, rx, 200 - rh, 18, rh + 60, 2)
          ctx.fill()
        }

        const hipWX = camX + hipSX
        const feet: { x: number; y: number; planted: boolean }[] = []
        for (const o of [0, 0.5]) {
          const u = hipWX / (2 * S) + o
          const k = Math.floor(u)
          const ph = u - k
          const Pk = (k - o) * 2 * S + S / 2
          let fx: number, fy: number, planted: boolean
          if (on) {
            if (ph < 0.5) {
              fx = Pk; fy = terrain(Pk); planted = true
            } else {
              const s = (ph - 0.5) * 2
              fx = lerp(Pk, Pk + 2 * S, easeInOutCubic(s))
              fy = lerp(terrain(Pk), terrain(Pk + 2 * S), s) - Math.sin(s * Math.PI) * 15
              planted = false
            }
          } else {
            const base = 226
            if (ph < 0.5) {
              fx = hipWX + S / 2 - ph * 2 * S * 0.62; fy = base; planted = true
            } else {
              const s = (ph - 0.5) * 2
              fx = hipWX - (S / 2) * 0.62 + (S * 0.62 + S / 2) * easeInOutCubic(s)
              fy = base - Math.sin(s * Math.PI) * 15
              planted = false
            }
          }
          feet.push({ x: fx - camX, y: fy, planted })
        }

        let hipY: number
        if (on) {
          const target = Math.min(terrain(hipWX - 18), terrain(hipWX + 18)) - (L1 + L2) * 0.88
          if (first) { hipS.reset(target); first = false }
          hipY = hipS.update(dt || 0.016, target) + Math.sin((t * speed / S) * TAU) * 1.8
        } else {
          hipY = 226 - (L1 + L2) * 0.88
        }
        const hx = hipSX

        // IK vertical ground raycast probes
        if (on) {
          feet.forEach((f) => {
            const g = terrain(f.x + camX)
            ctx.setLineDash([2, 3])
            line(ctx, f.x, hipY, f.x, g, alpha(C.teal, 0.25), 1)
            ctx.setLineDash([])
          })
        }

        // Back leg + back arm
        const drawLeg = (f: { x: number; y: number; planted: boolean }, back: boolean) => {
          const [kx, ky] = ik2(hx, hipY, f.x, f.y - 5, L1, L2, 1)
          const thighCol = back ? "#334155" : "#475569"
          const shinCol = back ? "#64748b" : "#cbd5e1"
          taperLimb(ctx, hx, hipY, kx, ky, 11, 8.5, thighCol, undefined, 4.5)
          taperLimb(ctx, kx, ky, f.x, f.y - 5, 8.5, 6.5, shinCol)
          combatBoot(ctx, f.x, f.y, 1, back ? "#1e2433" : "#283044", back ? "#64748b" : C.sky)
        }
        drawLeg(feet[0], true)
        // Torso & head (Armored Ranger)
        const strideSw = Math.sin((t * speed / S) * Math.PI)
        taperLimb(ctx, hx, hipY - 36, hx - strideSw * 18, hipY - 12, 7.5, 5.5, "#334155")
        drawLeg(feet[1], false)
        knightTorso(ctx, hx, hipY + 2, { tilt: 0.08, body: C.coral, capeWave: Math.sin(t * 5.2) })
        // front arm
        taperLimb(ctx, hx + 2, hipY - 36, hx + strideSw * 18, hipY - 12, 8, 6, "#cbd5e1", undefined, 3.2)

        // Chiseled terraced stone steps drawn OVER feet so clipping is physically obvious
        const tg = ctx.createLinearGradient(0, 180, 0, H)
        tg.addColorStop(0, "#1e2434")
        tg.addColorStop(1, "#0d1018")
        ctx.fillStyle = tg
        ctx.beginPath()
        ctx.moveTo(0, H)
        for (let x = 0; x <= W; x += 3) ctx.lineTo(x, terrain(x + camX))
        ctx.lineTo(W, H)
        ctx.closePath()
        ctx.fill()
        // vertical stone masonry joints scrolling with world
        ctx.strokeStyle = "rgba(9,11,16,0.65)"
        ctx.lineWidth = 1.2
        const startBrick = Math.floor(camX / 36) * 36
        for (let wx = startBrick; wx < camX + W + 36; wx += 36) {
          const sx = wx - camX
          const sy = terrain(wx)
          ctx.beginPath(); ctx.moveTo(sx, sy + 4); ctx.lineTo(sx, H); ctx.stroke()
        }
        // top glowing slate/emerald rim highlight
        ctx.strokeStyle = on ? alpha(C.teal, 0.72) : alpha(C.dim, 0.55)
        ctx.lineWidth = 2.2
        ctx.beginPath()
        for (let x = 0; x <= W; x += 3) ctx.lineTo(x, terrain(x + camX))
        ctx.stroke()

        // Plant locks or FK errors
        feet.forEach((f) => {
          const g = terrain(f.x + camX)
          if (on) {
            if (f.planted) {
              ctx.strokeStyle = alpha(C.good, 0.92)
              ctx.lineWidth = 2
              ctx.beginPath()
              ctx.ellipse(f.x + 3, g + 1, 14, 3.8, 0, 0, TAU)
              ctx.stroke()
              disc(ctx, f.x + 3, g + 1, 2.4, C.good)
            }
          } else if (f.planted) {
            const gap = g - f.y
            if (gap > 3) {
              ctx.setLineDash([3, 3])
              line(ctx, f.x + 3, f.y, f.x + 3, g, C.bad, 2)
              ctx.setLineDash([])
              mono(ctx, `FLOAT +${Math.round(gap)}px`, f.x + 12, (f.y + g) / 2, C.bad, 9)
            } else if (gap < -3) {
              mono(ctx, "CLIP", f.x - 4, g - 12, C.bad, 9.5)
            }
            line(ctx, f.x - 16, Math.min(g, f.y) + 4, f.x + 2, Math.min(g, f.y) + 4, alpha(C.bad, 0.85), 2)
            line(ctx, f.x - 24, Math.min(g, f.y) + 8, f.x - 6, Math.min(g, f.y) + 8, alpha(C.bad, 0.45), 1.5)
          }
        })

        // Hip solver reticle
        if (on) {
          ring(ctx, hx, hipY, 7, alpha(C.sky, 0.75), 1.2)
          disc(ctx, hx, hipY, 2.2, C.sky)
        }
        state(ctx, on ? "IK · feet planted on steps" : "Canned FK · floats & skates", on)
        vignette(ctx, 0.25)
      },
    }
  },
}

// ------------------------------------------------------------------ 2 smear frames (Hero Greatsword Slash!)
const smear: DemoSpec = {
  id: "smear-frames",
  controls: [seg("mode", "Frames", [["strobe", "Strobe"], ["smear", "Smear"], ["multi", "Multiples"]], "smear"), sl("fps", "Anim rate", 8, 30, 1, 12, " fps")],
  create() {
    return {
      frame({ ctx, t, p }) {
        stage(ctx)
        ground(ctx, 242)
        const px = 215, py = 186, bladeLen = 114
        const fps = p.fps as number
        const angAt = (tt: number) => {
          const cyc = 1.45
          const u = fract(tt / cyc + 0.10)
          if (u < 0.34) return lerp(-2.35, 1.45, easeInOutCubic(u / 0.34))
          if (u < 0.46) return 1.45 + Math.sin((u - 0.34) * 34) * 0.03 * (1 - (u - 0.34) / 0.12)
          if (u < 0.82) return lerp(1.45, -2.35, easeInOutCubic((u - 0.46) / 0.36))
          return -2.35
        }
        const q = Math.floor(t * fps) / fps
        const a = angAt(q), a0 = angAt(q - 1 / fps)
        const mode = p.mode
        const tip = (ang: number, r = bladeLen): [number, number] => [px + Math.sin(ang) * r, py - Math.cos(ang) * r]

        // motion arc guide
        ctx.setLineDash([2, 6])
        ctx.strokeStyle = alpha(C.gold, 0.28)
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(px, py, bladeLen, -Math.PI / 2 - 2.38, -Math.PI / 2 + 1.48)
        ctx.stroke()
        ctx.setLineDash([])
        mono(ctx, "SWING ARC", px + 96, py - 94, alpha(C.gold, 0.75), 9)

        // ghost blade tips for spacing clarity
        for (let k = 1; k <= 3; k++) {
          const ak = angAt(q - k / fps)
          const [gx, gy] = tip(ak)
          ring(ctx, gx, gy, 5, alpha(C.cream, 0.14), 1)
        }

        // Hades-style multi-layered curved sword smear wedge
        const span = Math.abs(a - a0)
        if (mode === "smear" && span > 0.06) {
          const n = 22
          const outerR = bladeLen + 8, innerR = 46
          const grad = ctx.createRadialGradient(px, py, innerR, px, py, outerR)
          grad.addColorStop(0, "rgba(249,115,22,0.04)")
          grad.addColorStop(0.52, "rgba(249,115,22,0.58)")
          grad.addColorStop(0.84, "rgba(251,191,36,0.92)")
          grad.addColorStop(1, "rgba(255,255,255,0.98)")
          ctx.fillStyle = grad
          ctx.beginPath()
          for (let i = 0; i <= n; i++) {
            const k = i / n
            const ang = lerp(a0, a, k)
            const r = lerp(innerR + 28, outerR, Math.pow(k, 0.45))
            const [x, y] = tip(ang, r)
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
          }
          for (let i = n; i >= 0; i--) {
            const k = i / n
            const ang = lerp(a0, a, k)
            const r = lerp(outerR - 6, innerR, Math.pow(k, 0.65))
            const [x, y] = tip(ang, r)
            ctx.lineTo(x, y)
          }
          ctx.closePath()
          ctx.fill()
          // crisp drybrush speed arcs inside the crescent
          for (let s = 0; s < 5; s++) {
            const frac = 0.25 + hash2(s, Math.floor(q * 15)) * 0.6
            const rr2 = lerp(innerR + 18, outerR - 4, s / 4)
            ctx.strokeStyle = s === 4 ? "rgba(255,255,255,0.95)" : alpha(C.gold, 0.62)
            ctx.lineWidth = s === 4 ? 2.4 : 1.3
            ctx.beginPath()
            for (let i = 0; i <= 12; i++) {
              const k = 1 - frac + (i / 12) * frac
              const [x, y] = tip(lerp(a0, a, k), rr2)
              i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)
            }
            ctx.stroke()
          }
        }

        // multiples: crisp echo blades
        if (mode === "multi" && span > 0.06) {
          for (let k = 1; k <= 3; k++) {
            ctx.save()
            ctx.globalAlpha = 0.55 - k * 0.14
            greatsword(ctx, px, py, bladeLen, lerp(a, a0, k / 4), C.coral)
            ctx.restore()
          }
        }

        // Armored knight wielding the blade
        blob(ctx, px - 14, 244, 30, 6, 0.5, "4,6,12")
        taperLimb(ctx, px - 18, 212, px - 28, 240, 10, 7, "#334155")
        taperLimb(ctx, px - 8, 212, px + 6, 240, 10, 7, "#64748b")
        combatBoot(ctx, px - 28, 242, 1, "#1e2433", "#64748b")
        combatBoot(ctx, px + 6, 242, 1, "#283044", C.gold)
        const lean = clamp(a * 0.12, -0.2, 0.22)
        knightTorso(ctx, px - 14, 214, { tilt: lean, body: C.coral, capeWave: -a * 1.4, helm: true })
        // Armored forearm & gauntlet gripping the greatsword hilt cleanly
        taperLimb(ctx, px - 10, 178, px, py, 8.5, 6.2, "#cbd5e1", undefined, 3.2)
        disc(ctx, px, py, 4.5, "#334155")

        // Active Greatsword
        greatsword(ctx, px, py, bladeLen, a, mode === "smear" ? C.gold : C.sky)

        // Training dummy on the right reacts when slash sweeps through
        const hitDummy = a > 0.85 && span > 0.05
        const dX = 368
        const wob = hitDummy ? Math.sin(t * 70) * 6 : 0
        blob(ctx, dX, 244, 22, 5, 0.45, "4,6,12")
        ctx.fillStyle = "#451a03"
        ctx.fillRect(dX - 4, 206, 8, 36)
        ctx.save()
        ctx.translate(dX + wob, 186)
        ctx.rotate(hitDummy ? 0.12 : 0)
        rr(ctx, -15, -24, 30, 44, 9)
        ctx.fillStyle = hitDummy ? mixHex("#b45309", "#ffffff", 0.35) : "#78350f"
        ctx.fill()
        ctx.strokeStyle = hitDummy ? C.gold : "#92400e"
        ctx.lineWidth = 1.5
        ctx.stroke()
        ring(ctx, 0, -4, 9, hitDummy ? "#ffffff" : alpha(C.coral, 0.8), 2)
        disc(ctx, 0, -4, 3, hitDummy ? C.gold : C.coral)
        ctx.restore()
        if (hitDummy) star(ctx, dX - 18, 178, 18, C.gold, t * 4)

        // Spacing telemetry readout
        const gap = span * bladeLen
        graphFrame(ctx, 328, 232, 140, 56, "frame gap")
        mono(ctx, `${gap.toFixed(0)} px`, 338, 266, gap > 45 && mode === "strobe" ? C.bad : C.cream, 16)
        mono(ctx, `${fps} fps`, 458, 268, C.dim, 10, "right")
        state(ctx, mode === "strobe" ? "Strobing: blade teleports" : mode === "smear" ? "Smear: one crisp arc" : "Multiples: echo blades", mode !== "strobe")
      },
    }
  },
}

// ------------------------------------------------------------------ 3 anticipation / overshoot
const antic: DemoSpec = {
  id: "anticipation-overshoot",
  controls: [sl("os", "Overshoot", 0, 20, 1, 10, "%"), sl("ant", "Anticipation", 0, 15, 1, 7, "%")],
  create() {
    return {
      frame({ ctx, t, p }) {
        stage(ctx)
        const os = (p.os as number) / 100
        const A = (p.ant as number) / 100
        const weighted = (u: number) => {
          if (u < 0.18) return -A * Math.sin((u / 0.18) * Math.PI * 0.5)
          const v = (u - 0.18) / 0.82
          if (os < 0.002) return lerp(-A, 1, easeOutCubic(v))
          const w = (-6 * Math.PI) / Math.log(os / (1 + A))
          return 1 - (1 + A) * Math.exp(-6 * v) * Math.cos(w * v)
        }
        const curves: [string, string, (u: number) => number, string][] = [
          ["LINEAR", "#71717a", (u) => u, "robotic"],
          ["EASE-OUT", C.sky, easeOutCubic, "smooth"],
          ["WEIGHTED", C.gold, weighted, "tactile"],
        ]
        const cyc = 2.8
        const ph = fract(t / cyc)
        const dir = ph < 0.5 ? 1 : -1
        const u = clamp((ph < 0.5 ? ph : ph - 0.5) / 0.36)
        const x0 = 84, x1 = 312

        // vertical target guides
        ctx.setLineDash([3, 4])
        line(ctx, x0, 32, x0, 206, "rgba(248,250,252,0.12)", 1)
        line(ctx, x1, 32, x1, 206, alpha(C.good, 0.3), 1)
        ctx.setLineDash([])

        curves.forEach(([name, col, f], i) => {
          const y = 58 + i * 58
          // track rail
          rr(ctx, x0 - 20, y + 12, x1 - x0 + 40, 6, 3)
          ctx.fillStyle = "rgba(255,255,255,0.04)"
          ctx.fill()
          mono(ctx, name, 14, y + 2, col, 9.5)
          const k = f(u)
          const pos = dir > 0 ? lerp(x0, x1, k) : lerp(x1, x0, k)
          let sx = 1, sy = 1
          if (i === 2) {
            const v = (f(clamp(u + 0.01)) - f(u)) / 0.01
            const s = clamp(Math.abs(v) * 0.1, 0, 0.35)
            sx = 1 + s; sy = 1 / (1 + s)
          }
          // motion streak behind weighted chest
          if (i === 2 && u > 0.16 && u < 0.55) {
            const prev = dir > 0 ? lerp(x0, x1, f(clamp(u - 0.05))) : lerp(x1, x0, f(clamp(u - 0.05)))
            const sg = ctx.createLinearGradient(prev, y, pos, y)
            sg.addColorStop(0, "rgba(251,191,36,0)")
            sg.addColorStop(1, "rgba(251,191,36,0.35)")
            ctx.fillStyle = sg
            rr(ctx, Math.min(prev, pos) - 6, y - 16, Math.abs(pos - prev) + 12, 28, 7)
            ctx.fill()
          }
          blob(ctx, pos, y + 17, 20 * sx, 3.5, 0.45, "4,6,12")
          ctx.save()
          ctx.translate(pos, y + 14)
          ctx.scale(sx, sy)
          // stylized RPG treasure/ability badge
          const g = ctx.createLinearGradient(0, -34, 0, 0)
          g.addColorStop(0, mixHex(col, "#ffffff", 0.28))
          g.addColorStop(1, mixHex(col, "#090b10", 0.38))
          ctx.fillStyle = g
          rr(ctx, -18, -32, 36, 32, 8)
          ctx.fill()
          ctx.strokeStyle = alpha(mixHex(col, "#ffffff", 0.5), 0.55)
          ctx.lineWidth = 1.2
          ctx.stroke()
          // metallic clasp detail
          ctx.fillStyle = "rgba(9,9,11,0.38)"
          ctx.fillRect(-18, -16, 36, 4)
          rr(ctx, -4, -19, 8, 9, 2)
          ctx.fillStyle = i === 2 ? "#fef08a" : "#e2e8f0"
          ctx.fill()
          ctx.restore()
          if (i === 2 && u > 0.36 && u < 0.52) {
            star(ctx, pos + dir * 20, y - 14, 7 * (1 - (u - 0.36) / 0.16), C.gold, t * 5)
          }
        })

        // oscilloscope graph
        const gx = 352, gy = 32, gw = 116, gh = 172
        graphFrame(ctx, gx, gy, gw, gh, "curve · 360 ms")
        const px0 = gx + 10, pw = gw - 20, py0 = gy + gh - 24, ph2 = gh - 64
        line(ctx, px0, py0 - ph2, px0 + pw, py0 - ph2, alpha(C.good, 0.25), 1)
        line(ctx, px0, py0, px0 + pw, py0, alpha(C.cream, 0.12), 1)
        curves.forEach(([, col, f]) => {
          ctx.strokeStyle = col
          ctx.lineWidth = 2
          ctx.beginPath()
          for (let i = 0; i <= 60; i++) {
            const uu = i / 60
            const yy = py0 - f(uu) * ph2
            i === 0 ? ctx.moveTo(px0 + uu * pw, yy) : ctx.lineTo(px0 + uu * pw, yy)
          }
          ctx.stroke()
          disc(ctx, px0 + u * pw, py0 - f(u) * ph2, 3.6, col)
        })
        mono(ctx, "+OVERSHOOT", px0 + pw * 0.18, py0 - ph2 - 10, alpha(C.gold, 0.9), 8)
        mono(ctx, "-COIL", px0 + 2, py0 + 11, alpha(C.gold, 0.9), 8)
        pill(ctx, "Same 360 ms · completely different mass", 14, 232, "warm")
        caption(ctx, "Linear stops dead. Weighted winds up, overshoots, and settles.", 14, 274, C.dim, 10.5)
      },
    }
  },
}

// ------------------------------------------------------------------ 4 second-order springs (Fox-Ranger + Scarf + Lantern!)
const springDemo: DemoSpec = {
  id: "spring-follow-through",
  controls: [
    seg("mode", "Chain", [["rigid", "Rigid"], ["spring", "Spring"]], "spring"),
    sl("f", "Frequency", 0.5, 6, 0.1, 2.2, " Hz"),
    sl("z", "Damping ζ", 0.1, 1.2, 0.01, 0.32),
  ],
  create() {
    const body = [new Spring(2, 0.5, 2, 180), new Spring(2, 0.5, 2, 175)]
    const ears = [0, 1].map(() => Array.from({ length: 4 }, () => [new Spring(3, 0.3, 0, 0), new Spring(3, 0.3, 0, 0)]))
    const scarf = Array.from({ length: 7 }, () => [new Spring(3, 0.3, 0, 0), new Spring(3, 0.3, 0, 0)])
    const charm = [new Spring(2.6, 0.22, 0, 180), new Spring(2.6, 0.22, 0, 210)]
    let init = false
    return {
      frame({ ctx, t, dt, p, ptr }) {
        stage(ctx)
        ground(ctx, 250)
        const f = p.f as number, z = p.z as number
        const rigid = p.mode === "rigid"
        const k = Math.floor(t / 1.35)
        let tx = 100 + hash2(k, 1) * 200, ty = 132 + hash2(k, 2) * 72
        if (ptr.inside) { tx = clamp(ptr.x, 70, 310); ty = clamp(ptr.y, 90, 224) }
        body[0].set(f * 0.8, 0.55, 1.5); body[1].set(f * 0.8, 0.55, 1.5)
        if (!init) { body[0].reset(tx); body[1].reset(ty) }
        const bx = body[0].update(dt || 0.016, tx), by = body[1].update(dt || 0.016, ty)

        // target crosshair reticle
        ctx.setLineDash([3, 3])
        ring(ctx, tx, ty, 11, alpha(C.sky, 0.38), 1.2)
        ctx.setLineDash([])
        line(ctx, tx - 5, ty, tx + 5, ty, alpha(C.sky, 0.45), 1)
        line(ctx, tx, ty - 5, tx, ty + 5, alpha(C.sky, 0.45), 1)

        const solveChain = (springs: Spring[][], rootX: number, rootY: number, offX: number, offY: number) => {
          const pts: number[] = [rootX, rootY]
          let px = rootX, py = rootY
          springs.forEach((s, i) => {
            const gx = px + offX, gy = py + offY
            s[0].set(f * (1 + i * 0.05), z, 0); s[1].set(f * (1 + i * 0.05), z, 0)
            if (!init) { s[0].reset(gx); s[1].reset(gy) }
            let x = rigid ? gx : s[0].update(dt || 0.016, gx)
            let y = rigid ? gy : s[1].update(dt || 0.016, gy)
            if (rigid) { s[0].reset(gx); s[1].reset(gy) }
            const dx = x - px, dy = y - py
            const L = Math.hypot(offX, offY), d = Math.hypot(dx, dy) || 1
            x = px + (dx / d) * L; y = py + (dy / d) * L
            pts.push(x, y)
            px = x; py = y
          })
          return pts
        }

        const scarfPts = solveChain(scarf, bx - 6, by - 2, -13, 3)
        const earL = solveChain(ears[0], bx - 14, by - 42, -5, -10)
        const earR = solveChain(ears[1], bx + 14, by - 42, 5, -10)
        // dangling golden charm at waist
        charm[0].set(f * 0.9, Math.max(0.12, z * 0.8), 0); charm[1].set(f * 0.9, Math.max(0.12, z * 0.8), 0)
        const cRootX = bx + 12, cRootY = by + 6
        if (!init) { charm[0].reset(cRootX); charm[1].reset(cRootY + 24) }
        let cx = rigid ? cRootX : charm[0].update(dt || 0.016, cRootX)
        let cy = rigid ? cRootY + 24 : charm[1].update(dt || 0.016, cRootY + 24)
        if (rigid) { charm[0].reset(cRootX); charm[1].reset(cRootY + 24) }
        const cdx = cx - cRootX, cdy = cy - cRootY, cd = Math.hypot(cdx, cdy) || 1
        cx = cRootX + (cdx / cd) * 24; cy = cRootY + (cdy / cd) * 24
        init = true

        blob(ctx, bx, 252, 32, 6, 0.5, "4,6,12")

        // flowing crimson hero scarf ribbon with golden hem
        const sg = ctx.createLinearGradient(scarfPts[0], scarfPts[1], scarfPts[scarfPts.length - 2], scarfPts[scarfPts.length - 1])
        sg.addColorStop(0, C.coral)
        sg.addColorStop(1, "#991b1b")
        ctx.fillStyle = sg
        ctx.beginPath()
        for (let i = 0; i < scarfPts.length; i += 2) {
          const w = 7 + (i / 2) * 1.4
          i === 0 ? ctx.moveTo(scarfPts[i], scarfPts[i + 1] - w) : ctx.lineTo(scarfPts[i], scarfPts[i + 1] - w)
        }
        for (let i = scarfPts.length - 2; i >= 0; i -= 2) {
          const w = 7 + (i / 2) * 1.4
          ctx.lineTo(scarfPts[i], scarfPts[i + 1] + w)
        }
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = alpha(C.gold, 0.6)
        ctx.lineWidth = 1.4
        ctx.stroke()

        // sculpted pointed Fox-Ranger ears (spring chain)
        const drawFoxEar = (pts: number[]) => {
          ctx.fillStyle = "#ea580c"
          ctx.beginPath()
          const n = pts.length / 2
          for (let i = 0; i < n; i++) {
            const w = lerp(11, 2, i / (n - 1))
            const x = pts[i * 2], y = pts[i * 2 + 1]
            i === 0 ? ctx.moveTo(x - w, y) : ctx.lineTo(x - w, y)
          }
          for (let i = n - 1; i >= 0; i--) {
            const w = lerp(11, 2, i / (n - 1))
            const x = pts[i * 2], y = pts[i * 2 + 1]
            ctx.lineTo(x + w, y)
          }
          ctx.closePath()
          ctx.fill()
          ctx.strokeStyle = "rgba(9,9,11,0.55)"
          ctx.lineWidth = 1.2
          ctx.stroke()
          // dark ear tip + cream inner fur
          disc(ctx, pts[pts.length - 2], pts[pts.length - 1], 3.5, "#18181b")
          ctx.strokeStyle = "#fed7aa"
          ctx.lineWidth = 4
          ctx.lineCap = "round"
          ctx.beginPath()
          ctx.moveTo(pts[2], pts[3]); ctx.lineTo(pts[pts.length - 4], pts[pts.length - 3])
          ctx.stroke()
        }
        drawFoxEar(earL); drawFoxEar(earR)

        // armored dark collar & body bust
        const bg = ctx.createLinearGradient(bx - 22, by - 4, bx + 22, by + 24)
        bg.addColorStop(0, "#1e293b"); bg.addColorStop(1, "#0f172a")
        ctx.fillStyle = bg
        rr(ctx, bx - 20, by - 4, 40, 26, 11)
        ctx.fill()
        ctx.strokeStyle = "rgba(248,250,252,0.16)"
        ctx.lineWidth = 1.2
        ctx.stroke()
        // scarf neck wrap
        ctx.fillStyle = C.coral
        rr(ctx, bx - 22, by - 8, 44, 11, 5)
        ctx.fill()

        // sculpted Fox-Ranger head
        const hg = ctx.createRadialGradient(bx - 9, by - 36, 4, bx, by - 26, 30)
        hg.addColorStop(0, "#fb923c")
        hg.addColorStop(0.65, "#ea580c")
        hg.addColorStop(1, "#9a3412")
        ctx.fillStyle = hg
        ctx.beginPath()
        ctx.ellipse(bx, by - 26, 26, 22, 0, 0, TAU)
        ctx.fill()
        // cream fox cheek tufts
        ctx.fillStyle = "#fff7ed"
        ctx.beginPath()
        ctx.moveTo(bx - 24, by - 22)
        ctx.quadraticCurveTo(bx - 12, by - 12, bx, by - 15)
        ctx.quadraticCurveTo(bx + 12, by - 12, bx + 24, by - 22)
        ctx.quadraticCurveTo(bx + 18, by - 5, bx, by - 4)
        ctx.quadraticCurveTo(bx - 18, by - 5, bx - 24, by - 22)
        ctx.closePath()
        ctx.fill()
        // sharp eyes with amber glow + nose
        for (const s of [-1, 1]) {
          ctx.fillStyle = "#09090b"
          ctx.beginPath(); ctx.ellipse(bx + s * 9, by - 26, 3.6, 4.4, 0, 0, TAU); ctx.fill()
          disc(ctx, bx + s * 9 + 1.1, by - 27.5, 1.4, "#fef08a")
        }
        disc(ctx, bx, by - 17, 2.8, "#18181b")

        // swinging golden lantern charm
        line(ctx, cRootX, cRootY, cx, cy, C.gold, 1.5)
        const lg = ctx.createRadialGradient(cx, cy, 1, cx, cy, 14)
        lg.addColorStop(0, "rgba(251,191,36,0.95)")
        lg.addColorStop(1, "rgba(251,191,36,0)")
        ctx.fillStyle = lg; disc(ctx, cx, cy, 14, lg as unknown as string)
        disc(ctx, cx, cy, 4.5, "#fef08a")
        ring(ctx, cx, cy, 5.5, C.gold, 1.2)

        // step response telemetry graph
        const gx = 336, gy = 16, gw = 132, gh = 112
        graphFrame(ctx, gx, gy, gw, gh, "step response")
        const sp = new Spring(f, z, 0, 0)
        let peak = 0
        const baseY = gy + gh - 24
        const targetY = baseY - 38
        line(ctx, gx + 10, targetY, gx + gw - 10, targetY, alpha(C.cream, 0.16), 1)
        ctx.strokeStyle = C.gold
        ctx.lineWidth = 2
        ctx.beginPath()
        const T = 1 / 120
        for (let i = 0; i <= 180; i++) {
          const v = sp.update(T, 1)
          peak = Math.max(peak, v)
          const xx = gx + 10 + (i / 180) * (gw - 20)
          const yy = clamp(baseY - v * 38, gy + 26, baseY + 6)
          i === 0 ? ctx.moveTo(xx, yy) : ctx.lineTo(xx, yy)
        }
        ctx.stroke()
        mono(ctx, rigid ? "RIGID · 0%" : `OVERSHOOT ${Math.max(0, (peak - 1) * 100).toFixed(0)}%`, gx + 10, gy + gh - 9, C.cream, 9)
        caption(ctx, ptr.inside ? "following pointer" : "move pointer over stage to fling", 14, 286, C.dim, 10)
        state(ctx, rigid ? "Rigid: scarf, ears & charm frozen" : `Spring f=${f.toFixed(1)}Hz ζ=${z.toFixed(2)}`, !rigid)
      },
    }
  },
}

// ------------------------------------------------------------------ 5 squash & stretch (Glossy RPG Slime + Dust Puffs!)
const squash: DemoSpec = {
  id: "squash-stretch-volume",
  controls: [seg("mode", "Deform", [["none", "Rigid"], ["naive", "Naive Y"], ["vol", "Volume kept"]], "vol"), sl("e", "Bounciness", 40, 95, 1, 82, "%")],
  create() {
    let y = 72, vy = 0, x = 90, vx = 118, sq = 0
    const trail: [number, number, number, number][] = []
    const dust: { x: number; y: number; vx: number; vy: number; r: number; l: number }[] = []
    return {
      frame({ ctx, dt, p }) {
        stage(ctx)
        const floor = 232, r = 24
        const e = (p.e as number) / 100
        const step = Math.min(dt, 1 / 30)
        vy += 1500 * step
        y += vy * step
        x += vx * step
        if (x > 395 || x < 75) { vx *= -1; x = clamp(x, 75, 395) }
        if (y > floor - r) {
          y = floor - r
          if (vy > 80) {
            sq = 1
            for (let k = -1; k <= 1; k += 2) {
              for (let j = 0; j < 3; j++) {
                dust.push({ x: x + k * (14 + j * 5), y: floor - 2, vx: k * (38 + j * 24), vy: -18 - j * 14, r: 4 + j * 1.4, l: 0.4 })
              }
            }
          }
          vy = -Math.abs(vy) * e
          if (Math.abs(vy) < 390) vy = -720
        }
        sq = Math.max(0, sq - step / 0.12)
        let sy = 1 + clamp(Math.abs(vy) / 1380, 0, 0.44)
        if (sq > 0) sy = 1 - 0.42 * Math.sin(sq * Math.PI)
        let sx = 1
        if (p.mode === "none") sy = 1
        else if (p.mode === "vol") sx = 1 / sy
        trail.push([x, y, sx, sy])
        if (trail.length > 14) trail.shift()
        ground(ctx, floor)
        const alt = clamp((floor - r - y) / 170)
        blob(ctx, x, floor + 2, 34 * sx * (1 - alt * 0.45), 6.5 * (1 - alt * 0.4), 0.55 * (1 - alt * 0.55), "4,6,12")
        // ghost velocity trail
        trail.forEach(([tx, ty, a, b], i) => {
          ctx.save()
          ctx.translate(tx, ty + r)
          ctx.scale(a * 0.72, b * 0.72)
          ctx.fillStyle = alpha(C.teal, (i / trail.length) * 0.14)
          ctx.beginPath()
          ctx.moveTo(-34, 0); ctx.bezierCurveTo(-36, -30, -18, -46, 0, -46); ctx.bezierCurveTo(18, -46, 36, -30, 34, 0)
          ctx.closePath(); ctx.fill()
          ctx.restore()
        })
        // landing dust puffs
        for (let i = dust.length - 1; i >= 0; i--) {
          const d = dust[i]
          d.x += d.vx * step; d.y += d.vy * step; d.vx *= 0.92; d.l -= step
          if (d.l <= 0) { dust.splice(i, 1); continue }
          disc(ctx, d.x, d.y, d.r * (1.2 - d.l), `rgba(226,232,240,${d.l * 0.9})`)
        }
        // glossy RPG Slime hero
        gameSlime(ctx, x, y + r, sx * 0.78, sy * 0.78, sq * 0.25, C.teal, sq)

        const area = sx * sy
        graphFrame(ctx, 326, 18, 142, 76, "volume check")
        const ok = Math.abs(area - 1) < 0.02
        mono(ctx, `${sx.toFixed(2)}×${sy.toFixed(2)} = ${area.toFixed(2)}`, 336, 48, ok ? C.good : C.bad, 11)
        rr(ctx, 336, 66, 122, 8, 4)
        ctx.fillStyle = alpha(C.cream, 0.09); ctx.fill()
        rr(ctx, 336, 66, clamp(area / 1.6) * 122, 8, 4)
        ctx.fillStyle = ok ? C.good : C.bad; ctx.fill()
        line(ctx, 336 + 122 / 1.6, 62, 336 + 122 / 1.6, 78, C.cream, 1.5)
        state(ctx, p.mode === "vol" ? "Volume kept: sx = 1 / sy" : p.mode === "naive" ? "Naive: mass inflates & shrinks" : "Rigid: hard plastic bounce", p.mode === "vol")
      },
    }
  },
}

// ------------------------------------------------------------------ 6 stepped / on twos (Neo-Castle Rooftop Sprint!)
const twos: DemoSpec = {
  id: "stepped-on-twos",
  controls: [seg("n", "Animate on", [["1", "1s"], ["2", "2s"], ["3", "3s"]], "2")],
  create() {
    return {
      frame({ ctx, t, p }) {
        const n = Number(p.n)
        stage(ctx, "#0b0e17", "#171d2c")
        // crescent moon glow
        const mg = ctx.createRadialGradient(386, 66, 4, 386, 66, 64)
        mg.addColorStop(0, "rgba(251,191,36,0.22)")
        mg.addColorStop(1, "rgba(251,191,36,0)")
        ctx.fillStyle = mg; disc(ctx, 386, 66, 64, mg as unknown as string)
        disc(ctx, 386, 66, 16, "#fef3c7")
        disc(ctx, 392, 62, 14, "#0d111c")

        // smooth 60fps parallax skyline with warm lit windows
        const layerCols = ["#111623", "#161d2e", "#1d2538"]
        for (let l = 0; l < 3; l++) {
          const sp = 36 + l * 58
          for (let i = -1; i < 9; i++) {
            const bw = 44 + hash2(i, l) * 32
            const x = ((i * 72 - t * sp) % 648 + 648) % 648 - 72
            const bh = 46 + hash2(i + 9, l) * 76 + l * 10
            const topY = 222 - bh - (2 - l) * 18
            ctx.fillStyle = layerCols[l]
            ctx.fillRect(x, topY, bw, bh + 80)
            // lit tower windows
            if (l >= 1) {
              ctx.fillStyle = l === 2 ? alpha(C.gold, 0.35) : alpha(C.sky, 0.22)
              for (let wy = topY + 10; wy < 208; wy += 16) {
                for (let wx = x + 7; wx < x + bw - 10; wx += 12) {
                  if (hash2(wx | 0, wy | 0) > 0.45) ctx.fillRect(wx, wy, 5, 8)
                }
              }
            }
          }
        }
        ground(ctx, 222, "#242c3f", "#121622")
        for (let i = 0; i < 12; i++) {
          const x = ((i * 48 - t * 220) % 576 + 576) % 576 - 48
          line(ctx, x, 234, x + 20, 234, alpha(C.sky, 0.25), 2)
        }

        // Quantized character pose (60/n fps) against silky 60fps world
        const ta = (Math.floor((t * 60) / n) * n) / 60
        const ph = ta * 2.35 * TAU
        const cx = 212, cy = 222
        const bob = Math.abs(Math.sin(ph)) * 8
        const hipY = cy - 46 - bob
        blob(ctx, cx, cy + 2, 28, 5, 0.45, "4,6,12")

        const legs = [0, Math.PI].map((o) => {
          const a = Math.sin(ph + o)
          const fx = cx + a * 28, fy = cy - Math.max(0, Math.cos(ph + o)) * 14
          return ik2(cx, hipY, fx, fy - 4, 25, 25, 1).concat([fx, fy])
        })
        // back leg & arm
        taperLimb(ctx, cx, hipY, legs[0][0], legs[0][1], 10, 8, "#334155")
        taperLimb(ctx, legs[0][0], legs[0][1], legs[0][2], legs[0][3] - 4, 8, 6, "#64748b")
        combatBoot(ctx, legs[0][2], legs[0][3], 1, "#1e2433", "#64748b")
        // front leg
        taperLimb(ctx, cx, hipY, legs[1][0], legs[1][1], 10.5, 8.5, "#475569")
        taperLimb(ctx, legs[1][0], legs[1][1], legs[1][2], legs[1][3] - 4, 8.5, 6.5, "#e2e8f0")
        combatBoot(ctx, legs[1][2], legs[1][3], 1, "#283044", C.coral)
        // Armored Ranger torso snapping on 2s
        knightTorso(ctx, cx, hipY + 2, { tilt: 0.22, body: C.coral, capeWave: Math.sin(ph) * 1.4 })
        const armA = Math.sin(ph) * 0.95
        taperLimb(ctx, cx + 6, hipY - 34, cx + 6 + Math.sin(armA) * 24, hipY - 34 + Math.cos(armA) * 22, 7.5, 5.5, "#f8fafc")

        // Dynamic anime speed lines
        for (let i = 0; i < 5; i++) {
          const lx = cx - 78 - ((i * 21 + t * 90) % 40)
          line(ctx, lx, hipY - 46 + i * 14, lx + 34, hipY - 46 + i * 14, alpha(C.sky, 0.28), 1.6)
        }

        // Sleek 24-frame dope-sheet strip
        const fr = Math.floor(t * 60)
        const x0 = 20, y0 = 264, cw = 440 / 24
        for (let i = 0; i < 24; i++) {
          const f = fr - 23 + i
          const held = Math.floor(f / n)
          ctx.fillStyle = held % 2 ? "#1e2433" : "#2a3347"
          ctx.fillRect(x0 + i * cw, y0, cw - 1, 14)
          if (f % n === 0) {
            ctx.fillStyle = C.gold
            ctx.fillRect(x0 + i * cw, y0, 2.2, 14)
          }
        }
        ctx.fillStyle = C.cream
        ctx.fillRect(x0 + 23 * cw, y0 - 3, cw - 1, 20)
        mono(ctx, `WORLD: 60 FPS  ·  POSE HOLD: ${n}f (${(60 / n).toFixed(0)} FPS)`, x0, y0 - 11, C.dim, 9.5)
        state(ctx, n === 1 ? "On 1s: smooth but floaty" : n === 2 ? "On 2s: crisp comic snap" : "On 3s: heavy stepped hold", n === 2)
      },
    }
  },
}

// ------------------------------------------------------------------ 7 root motion + additive mask (Armored Blaster Recoil!)
const additive: DemoSpec = {
  id: "root-motion-additive",
  controls: [seg("mode", "Recoil layer", [["override", "Full-body override"], ["additive", "Additive mask"]], "additive"), { kind: "action", action: "fire", label: "Trigger Recoil", icon: "zap" }],
  create() {
    let fireT = -9
    let lastAuto = 0
    const shells: { x: number; y: number; vx: number; vy: number; a: number; l: number }[] = []
    return {
      action() { fireT = -1 },
      frame({ ctx, t, dt, p }) {
        if (fireT === -1) fireT = t
        if (t - lastAuto > 1.55) { lastAuto = t; if (t - fireT > 0.8) fireT = t }
        stage(ctx)
        ground(ctx, 236)
        const add = p.mode === "additive"
        const rec = t - fireT
        const recoil = rec >= 0 && rec < 0.48 ? Math.exp(-rec * 9.5) * Math.sin(Math.min(1, rec * 32) * (Math.PI / 2)) : 0
        const speed = 52, S = 44
        const camX = t * speed
        const hipWX = 118 + (camX % 235)
        const legPhaseX = !add && recoil > 0.02 ? ((fireT * speed) % 235) + 118 : hipWX
        const hx = hipWX
        const hipY = 236 - 64 - Math.abs(Math.sin((hipWX / S) * Math.PI)) * 2.5

        // spawn glowing shell casing right on shot
        if (rec >= 0 && rec < dt * 1.4) {
          shells.push({ x: hx + 20, y: hipY - 38, vx: -42 - Math.random() * 26, vy: -95 - Math.random() * 35, a: 0, l: 0.9 })
        }

        const feet = [0, 0.5].map((o) => {
          const u = legPhaseX / (2 * S) + o
          const k = Math.floor(u), ph = u - k
          const Pk = (k - o) * 2 * S + S / 2 - (legPhaseX - hipWX)
          if (ph < 0.5) return [Pk, 236, 1]
          const s = (ph - 0.5) * 2
          return [lerp(Pk, Pk + 2 * S, easeInOutCubic(s)), 236 - Math.sin(s * Math.PI) * 12, 0]
        })

        blob(ctx, hx, 238, 28, 5, 0.45, "4,6,12")
        feet.forEach(([fx, fy, planted], i) => {
          const [kx, ky] = ik2(hx, hipY, fx, fy - 4, 33, 33, 1)
          taperLimb(ctx, hx, hipY, kx, ky, 10, 8, i ? "#475569" : "#334155")
          taperLimb(ctx, kx, ky, fx, fy - 4, 8, 6, i ? "#cbd5e1" : "#64748b")
          combatBoot(ctx, fx, fy, 1, i ? "#283044" : "#1e2433", i ? C.sky : "#64748b")
          if (!add && recoil > 0.02 && planted) {
            line(ctx, fx - 20, 240, fx, 240, C.bad, 2)
            mono(ctx, "SKATING", fx - 24, 254, C.bad, 9)
          }
        })

        // upper body with additive recoil + avatar mask cage
        const pitch = -recoil * 0.48
        ctx.save()
        ctx.translate(hx, hipY)
        ctx.rotate(pitch + (add ? 0 : -recoil * 0.22))
        knightTorso(ctx, 0, 2, { body: C.coral, capeWave: recoil * 2.6, helm: true })
        if (add) {
          ctx.setLineDash([4, 3])
          ctx.strokeStyle = alpha(C.gold, 0.45 + recoil * 0.55)
          ctx.lineWidth = 1.4
          rr(ctx, -22, -82, 46, 86, 14)
          ctx.stroke()
          ctx.setLineDash([])
        }
        // gauntleted arm + tactical plasma carbine
        const armA = -0.06 - recoil * 0.78
        ctx.save()
        ctx.translate(4, -36)
        ctx.rotate(armA)
        taperLimb(ctx, 0, 0, 24, 0, 8, 6, "#cbd5e1")
        // rifle chassis
        ctx.fillStyle = "#1e293b"
        rr(ctx, 18, -7, 36, 12, 3)
        ctx.fill()
        ctx.strokeStyle = "rgba(248,250,252,0.22)"
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.fillStyle = C.sky
        ctx.fillRect(26, -4, 18, 3)
        // muzzle flash
        if (recoil > 0.32) {
          const mg = ctx.createRadialGradient(58, -1, 2, 58, -1, 26 * recoil)
          mg.addColorStop(0, "rgba(255,255,255,0.95)")
          mg.addColorStop(0.4, "rgba(251,191,36,0.85)")
          mg.addColorStop(1, "rgba(249,115,22,0)")
          ctx.fillStyle = mg; disc(ctx, 58, -1, 26 * recoil, mg as unknown as string)
          star(ctx, 64, -1, 14 * recoil, "#fffbeb", t * 10)
        }
        ctx.restore()
        ctx.restore()

        // bouncing brass shells
        for (let i = shells.length - 1; i >= 0; i--) {
          const s = shells[i]
          s.vy += 420 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += 12 * dt; s.l -= dt
          if (s.y > 234) { s.y = 234; s.vy *= -0.45; s.vx *= 0.7 }
          if (s.l <= 0) { shells.splice(i, 1); continue }
          ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.a)
          ctx.fillStyle = alpha(C.gold, clamp(s.l * 2))
          ctx.fillRect(-3, -1.5, 6, 3)
          ctx.restore()
        }

        // shadcn animator layers telemetry
        graphFrame(ctx, 294, 16, 174, 86, "animator layers")
        const rows: [string, number, string][] = add
          ? [["Base · Walk (root)", 1, C.sky], ["Additive · Recoil ↑", recoil, C.gold]]
          : [["Base · Walk", 1 - Math.min(1, recoil * 3), C.sky], ["Override · Recoil", Math.min(1, recoil * 3), C.bad]]
        rows.forEach(([nm, w, col], i) => {
          mono(ctx, nm, 304, 46 + i * 28, C.cream, 9.5)
          rr(ctx, 304, 55 + i * 28, 154, 5, 2.5)
          ctx.fillStyle = alpha(C.cream, 0.08); ctx.fill()
          rr(ctx, 304, 55 + i * 28, 154 * clamp(w), 5, 2.5)
          ctx.fillStyle = col; ctx.fill()
        })
        if (add) mono(ctx, "UPPER MASK", hx + 28, hipY - 72, alpha(C.gold, 0.9), 8.5)
        state(ctx, add ? "Additive: legs keep striding" : "Override: legs freeze, feet skate", add)
      },
    }
  },
}

// ------------------------------------------------------------------ 8 blend shapes & look-at (Illustrated Game Portrait!)
const morph: DemoSpec = {
  id: "blend-shapes-lookat",
  controls: [seg("mode", "Eyes", [["dead", "Static"], ["alive", "Look-at + blinks"]], "alive"), sl("expr", "Expression", 0, 100, 1, 70, "%")],
  create() {
    const look = [new Spring(3.5, 0.75, 0, 0), new Spring(3.5, 0.75, 0, 0)]
    let nextBlink = 1.2, blinkT = -1
    return {
      frame({ ctx, t, dt, p, ptr }) {
        stage(ctx)
        const alive = p.mode === "alive"
        const e = (p.expr as number) / 100
        let fx = 236 + Math.sin(t * 0.9) * 144 + Math.sin(t * 2.2) * 28
        let fy = 142 + Math.sin(t * 1.45) * 76
        if (ptr.inside) { fx = ptr.x; fy = ptr.y }
        const hx = 178, hy = 158

        // look vector
        let lx = 0, ly = 0
        if (alive) {
          const dx = fx - hx, dy = fy - hy, d = Math.hypot(dx, dy) || 1
          const m = Math.min(1, d / 160)
          lx = look[0].update(dt || 0.016, (dx / d) * m)
          ly = look[1].update(dt || 0.016, (dy / d) * m)
          lx += noise1(t * 2.7, 4) * 0.04
        } else { look[0].reset(0); look[1].reset(0) }
        if (alive && t > nextBlink) { blinkT = t; nextBlink = t + 2 + hash2(Math.floor(t), 9) * 3 }
        const bk = alive && t - blinkT < 0.14 ? Math.sin(((t - blinkT) / 0.14) * Math.PI) : 0

        const ox = lx * 12, oy = ly * 7

        // shoulders / tactical scarf collar
        ctx.fillStyle = "#181d2b"
        ctx.beginPath()
        ctx.ellipse(hx, hy + 108, 86, 44, 0, Math.PI, TAU)
        ctx.fill()
        ctx.fillStyle = C.coral
        rr(ctx, hx - 48, hy + 72, 96, 26, 12)
        ctx.fill()
        // neck + chin cast shadow
        ctx.fillStyle = "#c98b68"
        rr(ctx, hx - 18, hy + 58, 36, 32, 10)
        ctx.fill()
        ctx.fillStyle = "rgba(35,18,30,0.34)"
        ctx.beginPath(); ctx.ellipse(hx, hy + 74, 22, 9, 0, 0, TAU); ctx.fill()

        // back hair silhouette
        ctx.fillStyle = "#161a26"
        ctx.beginPath()
        ctx.ellipse(hx - ox * 0.2, hy - 8, 92, 96, 0, 0, TAU)
        ctx.fill()

        // ears
        for (const s of [-1, 1]) {
          ctx.fillStyle = "#e8b490"
          ctx.beginPath(); ctx.ellipse(hx + s * 78 - ox * 0.25, hy + 6 + oy * 0.2, 12, 18, s * 0.15, 0, TAU); ctx.fill()
        }

        // sculpted stylized game-hero face (tapered jaw, warm key + subtle rim light!)
        const hg = ctx.createRadialGradient(hx - 28 + ox, hy - 34, 12, hx, hy, 96)
        hg.addColorStop(0, "#fff0de")
        hg.addColorStop(0.62, "#f3c5a2")
        hg.addColorStop(1, "#c48466")
        ctx.fillStyle = hg
        ctx.beginPath()
        ctx.moveTo(hx - 76, hy - 14)
        ctx.bezierCurveTo(hx - 76, hy - 82, hx + 76, hy - 82, hx + 76, hy - 14)
        ctx.bezierCurveTo(hx + 76, hy + 48, hx + 36, hy + 84, hx, hy + 88)
        ctx.bezierCurveTo(hx - 36, hy + 84, hx - 76, hy + 48, hx - 76, hy - 14)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = "rgba(9,9,11,0.45)"
        ctx.lineWidth = 1.6
        ctx.stroke()

        // warm blush planes
        disc(ctx, hx - 42 + ox, hy + 22 + oy, 13, alpha("#fb7185", 0.12 + e * 0.26))
        disc(ctx, hx + 42 + ox, hy + 22 + oy, 13, alpha("#fb7185", 0.12 + e * 0.26))
        // nose bridge highlight & soft shadow
        ctx.fillStyle = "rgba(154,84,60,0.34)"
        ctx.beginPath(); ctx.ellipse(hx + ox * 1.15, hy + 18 + oy, 6, 3.2, 0, 0, TAU); ctx.fill()

        // detailed anime/Pixar eyes (sclera + radial iris + limbal ring + double specular catchlights + lashes!)
        for (const s of [-1, 1]) {
          const ex = hx + s * 30 + ox, ey = hy - 6 + oy
          ctx.save()
          ctx.beginPath(); ctx.ellipse(ex, ey, 17.5, 19.5, 0, 0, TAU); ctx.clip()
          // sclera + top lid ambient shadow
          ctx.fillStyle = "#f8fafc"
          ctx.fillRect(ex - 20, ey - 22, 40, 44)
          ctx.fillStyle = "rgba(30,41,59,0.14)"
          ctx.fillRect(ex - 20, ey - 22, 40, 9)
          // rich radial teal-sapphire iris
          const ix = ex + lx * 8, iy = ey + ly * 8.5
          const ig = ctx.createRadialGradient(ix, iy + 3, 1.5, ix, iy, 10.5)
          ig.addColorStop(0, "#38bdf8")
          ig.addColorStop(0.55, "#0369a1")
          ig.addColorStop(1, "#0f172a")
          disc(ctx, ix, iy, 10.5, ig as unknown as string)
          disc(ctx, ix, iy, 4.8, "#09090b")
          // crisp double catchlights
          disc(ctx, ix + 3.4, iy - 3.6, 3.2, "#ffffff")
          disc(ctx, ix - 3.2, iy + 3.4, 1.5, "rgba(255,255,255,0.7)")
          // upper eyelid descending cleanly during blink
          const lid = Math.max(bk, 0.08)
          ctx.fillStyle = "#e3af8c"
          ctx.fillRect(ex - 20, ey - 22, 40, lid * 42)
          // crisp dark lash line along lid edge
          ctx.strokeStyle = "#18181b"
          ctx.lineWidth = 3.2
          ctx.beginPath(); ctx.moveTo(ex - 19, ey - 21 + lid * 42); ctx.quadraticCurveTo(ex, ey - 25 + lid * 42, ex + 19, ey - 21 + lid * 42); ctx.stroke()
          ctx.restore()

          // sculpted arched eyebrows
          const browTilt = lerp(0.32, -0.18, e) * s
          ctx.save()
          ctx.translate(ex, ey - 28 - e * 4.5)
          ctx.rotate(browTilt)
          ctx.fillStyle = "#181c28"
          ctx.beginPath()
          ctx.moveTo(-15, 2); ctx.quadraticCurveTo(0, -4.5, 15, 1.5); ctx.lineTo(13, 5); ctx.quadraticCurveTo(0, 0.5, -13, 5); ctx.closePath()
          ctx.fill()
          ctx.restore()
        }

        // sculpted front bangs & rim highlight strands
        ctx.fillStyle = "#181c28"
        ctx.beginPath()
        ctx.moveTo(hx - 82, hy - 22)
        ctx.bezierCurveTo(hx - 76, hy - 96, hx + 76, hy - 96, hx + 82, hy - 22)
        ctx.quadraticCurveTo(hx + 60, hy - 54, hx + 44, hy - 34)
        ctx.quadraticCurveTo(hx + 28, hy - 64, hx + 6, hy - 38)
        ctx.quadraticCurveTo(hx - 18, hy - 68, hx - 46, hy - 34)
        ctx.quadraticCurveTo(hx - 64, hy - 54, hx - 82, hy - 22)
        ctx.closePath()
        ctx.fill()
        // warm golden hair rim gleam
        ctx.strokeStyle = alpha(C.gold, 0.45)
        ctx.lineWidth = 2.2
        ctx.beginPath(); ctx.arc(hx, hy - 24, 72, Math.PI * 1.18, Math.PI * 1.62); ctx.stroke()

        // expressive sculpted mouth (frown -> grin -> open cheer)
        const curve = lerp(-15, 24, e)
        const open = Math.max(0, e - 0.58) * 28
        const mx = hx + ox * 1.05, my = hy + 42 + oy
        ctx.fillStyle = "#6b1f32"
        ctx.beginPath()
        ctx.moveTo(mx - 23, my)
        ctx.quadraticCurveTo(mx, my + curve + open, mx + 23, my)
        ctx.quadraticCurveTo(mx, my + curve * 0.35, mx - 23, my)
        ctx.fill()
        if (open > 4) {
          // teeth flash on big smile
          ctx.fillStyle = "#fffaf2"
          ctx.beginPath()
          ctx.moveTo(mx - 15, my + 2); ctx.quadraticCurveTo(mx, my + 7, mx + 15, my + 2); ctx.lineTo(mx + 12, my + 8); ctx.quadraticCurveTo(mx, my + 11, mx - 12, my + 8); ctx.closePath()
          ctx.fill()
        }
        ctx.strokeStyle = "#4c1d24"
        ctx.lineWidth = 2.6
        ctx.lineCap = "round"
        ctx.beginPath()
        ctx.moveTo(mx - 23, my); ctx.quadraticCurveTo(mx, my + curve + open, mx + 23, my)
        ctx.stroke()

        // Glowing Arcane Wisp target (drawn on top!)
        const wg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 24)
        wg.addColorStop(0, "rgba(254,240,138,0.98)")
        wg.addColorStop(0.45, "rgba(251,191,36,0.45)")
        wg.addColorStop(1, "rgba(251,191,36,0)")
        ctx.fillStyle = wg; disc(ctx, fx, fy, 24, wg as unknown as string)
        star(ctx, fx, fy, 7, "#ffffff", t * 3)

        // Blend shape telemetry card
        graphFrame(ctx, 314, 22, 154, 134, "blend shape weights")
        const ws: [string, number][] = [
          ["mouthSmile", clamp((e - 0.5) * 2)],
          ["mouthFrown", clamp((0.5 - e) * 2)],
          ["jawOpen", clamp((e - 0.58) * 2.5)],
          ["eyeBlink", bk],
          ["eyeLookOut", Math.abs(lx)],
        ]
        ws.forEach(([nm, w], i) => {
          mono(ctx, nm, 324, 52 + i * 21, C.cream, 9.5)
          rr(ctx, 408, 48 + i * 21, 50, 7, 3.5)
          ctx.fillStyle = alpha(C.cream, 0.08); ctx.fill()
          rr(ctx, 408, 48 + i * 21, 50 * w, 7, 3.5)
          ctx.fillStyle = C.gold; ctx.fill()
        })
        state(ctx, alive ? "Alive: eyes track, blink every 2–5 s" : "Static: dead mannequin stare", alive)
      },
    }
  },
}

// ------------------------------------------------------------------ 9 motion matching & inertialization
const inert: DemoSpec = {
  id: "motion-matching-inertialization",
  controls: [seg("mode", "Transition", [["pop", "Pop"], ["xfade", "Crossfade"], ["inert", "Inertialize"]], "inert"), { kind: "action", action: "switch", label: "Switch clip", icon: "refresh" }],
  create() {
    const clipA = (t: number) => 0.55 * Math.sin(t * TAU * 0.7)
    const clipB = (t: number) => -0.35 + 0.42 * Math.sin(t * TAU * 1.15 + 1.3)
    let cur = 0, switchT = 0, prevOut = 0, prevVel = 0, x0 = 0, v0 = 0, lastAuto = 0
    let pending = false
    const hist: number[] = []
    const marks: number[] = []
    return {
      action() { pending = true },
      frame({ ctx, t, dt, p }) {
        const mode = p.mode as string
        const clips = [clipA, clipB]
        if (t - lastAuto > 2.1 || pending) {
          pending = false; lastAuto = t
          const next = 1 - cur
          const nv = (clips[next](t + 0.001) - clips[next](t)) / 0.001
          x0 = prevOut - clips[next](t)
          v0 = prevVel - nv
          cur = next; switchT = t
          marks.push(hist.length)
        }
        const tgt = clips[cur](t)
        let out = tgt
        const tau = t - switchT
        if (mode === "pop") out = tgt
        else if (mode === "xfade") {
          const w = clamp(tau / 0.3)
          out = lerp(clips[1 - cur](t), tgt, w)
        } else {
          const lam = 11
          out = tgt + (x0 + (v0 + lam * x0) * tau) * Math.exp(-lam * tau)
        }
        const vel = dt > 0 ? (out - prevOut) / dt : 0
        prevVel = vel; prevOut = out
        hist.push(out)
        if (hist.length > 220) { hist.shift(); for (let i = 0; i < marks.length; i++) marks[i]-- }
        while (marks.length && marks[0] < 0) marks.shift()

        stage(ctx)
        const sx = 98, sy = 120
        const a1 = out * 1.35 + 0.25, a2 = out * 0.85
        const ex = sx + Math.cos(a1) * 48, ey = sy + Math.sin(a1) * 48
        const hx = ex + Math.cos(a1 + a2) * 42, hy = ey + Math.sin(a1 + a2) * 42
        // holographic cyan target-clip ghost arm
        const g1 = tgt * 1.35 + 0.25, g2 = tgt * 0.85
        const gex = sx + Math.cos(g1) * 48, gey = sy + Math.sin(g1) * 48
        const ghx = gex + Math.cos(g1 + g2) * 42, ghy = gey + Math.sin(g1 + g2) * 42
        ctx.strokeStyle = alpha(C.sky, 0.32)
        ctx.lineWidth = 8
        ctx.lineCap = "round"
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(gex, gey); ctx.lineTo(ghx, ghy); ctx.stroke()
        ring(ctx, ghx, ghy, 7, alpha(C.sky, 0.55), 1.5)

        // Armored knight bust + articulated gauntlet arm
        knightTorso(ctx, sx - 16, sy + 42, { body: C.coral, capeWave: out * 2, helm: true })
        taperLimb(ctx, sx, sy, ex, ey, 11, 8.5, "#475569", undefined, 4.5)
        taperLimb(ctx, ex, ey, hx, hy, 8.5, 6.5, "#e2e8f0")
        disc(ctx, hx, hy, 6.5, C.gold)
        mono(ctx, "CYAN = TARGET POSE", 22, 206, alpha(C.sky, 0.85), 9)

        // shadcn oscilloscope angle graph
        const gx = 216, gy = 22, gw = 252, gh = 192
        graphFrame(ctx, gx, gy, gw, gh, "joint angle · last 3.5 s")
        const mid = gy + gh / 2 + 8
        const toY = (v: number) => mid - v * 86
        line(ctx, gx + 8, mid, gx + gw - 8, mid, alpha(C.cream, 0.08), 1)
        marks.forEach((m) => {
          const xx = gx + 8 + (m / 220) * (gw - 16)
          ctx.setLineDash([3, 3])
          line(ctx, xx, gy + 24, xx, gy + gh - 24, alpha(C.gold, 0.45), 1)
          ctx.setLineDash([])
          if (mode === "pop") mono(ctx, "POP", xx + 3, gy + 32, C.bad, 9)
        })
        ctx.strokeStyle = C.gold
        ctx.lineWidth = 2.4
        ctx.beginPath()
        hist.forEach((v, i) => {
          const xx = gx + 8 + (i / 220) * (gw - 16)
          i === 0 ? ctx.moveTo(xx, toY(v)) : ctx.lineTo(xx, toY(v))
        })
        ctx.stroke()
        caption(ctx, mode === "pop" ? "position jumps in 1 frame" : mode === "xfade" ? "both clips blend: mushy" : "offset decays, velocity kept", gx + 10, gy + gh - 12, mode === "pop" ? C.bad : mode === "xfade" ? C.amber : C.good, 10)

        // pose database bar
        graphFrame(ctx, 20, 226, 448, 60, "pose database · nearest pose + velocity")
        for (let i = 0; i < 48; i++) {
          const xx = 34 + i * 9.1
          const v = clips[i % 2](i * 0.13)
          const near = Math.abs(v - out) < 0.06 && i % 2 === cur
          disc(ctx, xx, 267 - v * 12, near ? 4.2 : 2.3, near ? C.gold : alpha(C.cream, 0.28))
        }
        state(ctx, mode === "inert" ? "Inertialized: zero pop" : mode === "pop" ? "Hard cut: visible pop" : "Crossfade: soft but mushy", mode === "inert")
      },
    }
  },
}

// ------------------------------------------------------------------ 10 line of action & contrapposto
const loa: DemoSpec = {
  id: "line-of-action",
  controls: [sl("k", "Line of action", 0, 100, 1, 75, "%"), seg("shape", "Curve", [["c", "C-curve"], ["s", "S-curve"]], "c")],
  create() {
    return {
      frame({ ctx, t, p }) {
        stage(ctx)
        ground(ctx, 262)
        const k = ((p.k as number) / 100) * (1 + Math.sin(t * 1.3) * 0.04)
        const sShape = p.shape === "s"
        const breathe = Math.sin(t * 2.2) * 1.5
        const footY = 262
        const pelvis: [number, number] = [240 + k * 16, 170]
        const tilt = k * 0.28
        const neck: [number, number] = [240 - k * 10, 84 + breathe * 0.4]
        const ctrl: [number, number] = [240 - k * (sShape ? -20 : 46), 126]
        const headTop: [number, number] = [neck[0] - k * 14, 42]
        const wf: [number, number] = [neck[0] + 4, footY]
        const ff: [number, number] = [pelvis[0] - 30 - k * 14, footY - k * 3]

        // plumb balance line
        ctx.setLineDash([3, 5])
        line(ctx, neck[0], neck[1], neck[0], footY, alpha(C.sky, 0.55), 1.5)
        ctx.setLineDash([])
        mono(ctx, "PLUMB", neck[0] - 8, 214, alpha(C.sky, 0.85), 9, "right")

        const hipL: [number, number] = [pelvis[0] - 22 * Math.cos(tilt), pelvis[1] + 22 * Math.sin(tilt)]
        const hipR: [number, number] = [pelvis[0] + 22 * Math.cos(tilt), pelvis[1] - 22 * Math.sin(tilt)]
        const shL: [number, number] = [neck[0] - 32 * Math.cos(tilt), neck[1] + 10 - 32 * Math.sin(tilt)]
        const shR: [number, number] = [neck[0] + 32 * Math.cos(tilt), neck[1] + 10 + 32 * Math.sin(tilt)]
        const [k1x, k1y] = ik2(hipR[0], hipR[1], wf[0], wf[1] - 4, 47, 47, 1)
        const [k2x, k2y] = ik2(hipL[0], hipL[1], ff[0], ff[1] - 4, 47, 47, 1)

        blob(ctx, (wf[0] + ff[0]) / 2, footY + 2, 54, 7, 0.5, "4,6,12")
        // flowing cape echoing the line of action
        ctx.fillStyle = alpha("#9a3412", 0.55)
        ctx.beginPath()
        ctx.moveTo(shL[0], shL[1])
        ctx.quadraticCurveTo(ctrl[0] - 40, 156, ff[0] - 26, footY - 18)
        ctx.lineTo(pelvis[0] - 6, footY - 26)
        ctx.lineTo(shR[0], shR[1])
        ctx.closePath()
        ctx.fill()

        // Armored sculpted legs & combat boots
        taperLimb(ctx, hipL[0], hipL[1], k2x, k2y, 14, 10, "#334155", undefined, 5)
        taperLimb(ctx, k2x, k2y, ff[0], ff[1] - 4, 10, 7.5, "#64748b")
        combatBoot(ctx, ff[0], ff[1], -1, "#1e2433", "#64748b")

        taperLimb(ctx, hipR[0], hipR[1], k1x, k1y, 15, 11, "#475569", undefined, 5.5)
        taperLimb(ctx, k1x, k1y, wf[0], wf[1] - 4, 11, 8, "#e2e8f0")
        combatBoot(ctx, wf[0], wf[1], 1, "#283044", C.gold)

        // back arm
        taperLimb(ctx, shL[0], shL[1], shL[0] - 8 - k * 4, shL[1] + 36, 9, 7, "#64748b")
        taperLimb(ctx, shL[0] - 8 - k * 4, shL[1] + 36, shL[0] - 2 - k * 10, shL[1] + 68, 7, 5.5, "#cbd5e1")

        // curved armored torso along spine spline
        const spineCtl: [number, number] = [ctrl[0], (pelvis[1] + neck[1]) / 2]
        ctx.strokeStyle = C.coral
        ctx.lineWidth = 36
        ctx.lineCap = "round"
        ctx.beginPath()
        ctx.moveTo(pelvis[0], pelvis[1] - 6)
        ctx.quadraticCurveTo(spineCtl[0], spineCtl[1], neck[0], neck[1] + 22)
        ctx.stroke()

        // belted hip armor + chest cuirass plates
        ctx.save(); ctx.translate(pelvis[0], pelvis[1]); ctx.rotate(-tilt)
        ctx.fillStyle = "#1e293b"; rr(ctx, -26, -11, 52, 22, 9); ctx.fill()
        ctx.fillStyle = C.gold; rr(ctx, -5, -8, 10, 14, 2); ctx.fill()
        ctx.restore()

        ctx.save(); ctx.translate(neck[0], neck[1] + 18); ctx.rotate(tilt)
        const cg = ctx.createLinearGradient(-30, -14, 30, 14)
        cg.addColorStop(0, mixHex(C.coral, "#fff7ed", 0.25))
        cg.addColorStop(1, mixHex(C.coral, "#7c2d12", 0.4))
        ctx.fillStyle = cg; rr(ctx, -32, -13, 64, 28, 12); ctx.fill()
        ctx.strokeStyle = "rgba(9,9,11,0.5)"; ctx.lineWidth = 1.2; ctx.stroke()
        ctx.restore()

        // front gauntleted arm
        taperLimb(ctx, shR[0], shR[1], shR[0] + 10, shR[1] + 34, 9.5, 7.5, "#475569")
        taperLimb(ctx, shR[0] + 10, shR[1] + 34, shR[0] + 4 + k * 12, shR[1] + 62 - k * 14, 7.5, 6, "#f8fafc")

        // stylized Ranger head with swept hair
        ctx.save()
        ctx.translate(neck[0] - k * 8, neck[1] - 16)
        ctx.rotate(-k * 0.22)
        const hgg = ctx.createRadialGradient(-5, -6, 2, 0, 0, 22)
        hgg.addColorStop(0, "#fff2e2"); hgg.addColorStop(1, "#c48466")
        disc(ctx, 0, 0, 19.5, hgg as unknown as string)
        ctx.fillStyle = "#181c28"
        ctx.beginPath(); ctx.arc(0, -3, 20.5, Math.PI * 0.88, Math.PI * 2.04); ctx.quadraticCurveTo(8, -10, -6, -4); ctx.closePath(); ctx.fill()
        disc(ctx, 7, -1, 2.6, C.ink)
        disc(ctx, 7.8, -2, 1, "#ffffff")
        ctx.restore()

        // emerald contrapposto shoulder/hip calipers
        line(ctx, shL[0] - 14, shL[1], shR[0] + 14, shR[1], alpha(C.good, 0.9), 2)
        line(ctx, hipL[0] - 14, hipL[1], hipR[0] + 14, hipR[1], alpha(C.good, 0.9), 2)
        mono(ctx, "SHOULDERS", shR[0] + 18, shR[1], C.good, 9)
        mono(ctx, "HIPS", hipR[0] + 18, hipR[1], C.good, 9)

        // glowing golden Line of Action spline on top
        ctx.save()
        ctx.shadowColor = C.gold
        ctx.shadowBlur = 10
        ctx.strokeStyle = alpha(C.gold, 0.95)
        ctx.lineWidth = 3.5
        ctx.beginPath()
        ctx.moveTo(headTop[0], headTop[1])
        if (sShape) ctx.bezierCurveTo(240 - k * 70, 110, 240 + k * 70, 190, wf[0], wf[1])
        else ctx.quadraticCurveTo(240 + k * 95, 150, wf[0], wf[1])
        ctx.stroke()
        ctx.restore()

        state(ctx, k < 0.2 ? "Stiff: vertical, weight centred" : "Dynamic: one curve, contrapposto", k >= 0.2)
        mono(ctx, "GOLD = LINE OF ACTION", 14, 286, alpha(C.gold, 0.85), 9.5)
      },
    }
  },
}

export const animDemos = [ik, smear, antic, springDemo, squash, twos, additive, morph, inert, loa]
void arrow
void font
void hero
