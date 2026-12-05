import {
  C, H, W, TAU, Spring, alpha, blob, caption, chest, clamp, coin, disc, easeInBack, easeInOutCubic, easeOutBack, easeOutCubic,
  flame, font, gameSlime, gem, glow, graphFrame, greatsword, ground, hash2, hero, lerp, line, mixHex, mono, noise1, perlin3, pill,
  punchText, ring, rng, rr, stage, star, state, stoneBlock, taperLimb, hyp, type DemoSpec,
} from "./kit"

const seg = (key: string, label: string, opts: [string, string][], def: string) => ({
  kind: "segment" as const, key, label, options: opts.map(([value, l]) => ({ value, label: l })), default: def,
})
const sl = (key: string, label: string, min: number, max: number, step: number, def: number, unit = "") => ({
  kind: "slider" as const, key, label, min, max, step, default: def, unit,
})

function slime(ctx: CanvasRenderingContext2D, x: number, y: number, sx = 1, sy = 1, flash = 0, col = C.teal) {
  gameSlime(ctx, x, y, sx, sy, flash, col, flash > 0.2 ? 1 : 0)
}

/** Torch-lit dungeon hall behind the side-view demos: arched alcoves, banners, wall sconces, bevelled floor. */
function arena(ctx: CanvasRenderingContext2D, t: number, gy: number) {
  stage(ctx)
  const wy = 58
  const wg = ctx.createLinearGradient(0, wy, 0, gy)
  wg.addColorStop(0, "rgba(19,24,39,0)"); wg.addColorStop(0.3, "#131827"); wg.addColorStop(1, "#1d2437")
  ctx.fillStyle = wg
  ctx.fillRect(0, wy, W, gy - wy)
  // masonry courses
  ctx.strokeStyle = "rgba(5,7,12,0.55)"; ctx.lineWidth = 1
  ctx.beginPath()
  let row = 0
  for (let y = gy - 20; y > wy + 36; y -= 20, row++) {
    ctx.moveTo(0, y); ctx.lineTo(W, y)
    for (let x = (row & 1) * 24; x < W; x += 48) { ctx.moveTo(x, y); ctx.lineTo(x, y + 20) }
  }
  ctx.stroke()
  // arched alcoves, the two outer ones dressed with banners
  ;[96, 240, 384].forEach((ax, i) => {
    const aw = 76, top = gy - 112
    ctx.beginPath()
    ctx.moveTo(ax - aw / 2, gy); ctx.lineTo(ax - aw / 2, top + aw / 2)
    ctx.arc(ax, top + aw / 2, aw / 2, Math.PI, 0)
    ctx.lineTo(ax + aw / 2, gy); ctx.closePath()
    const ag = ctx.createLinearGradient(0, top, 0, gy)
    ag.addColorStop(0, "#06080e"); ag.addColorStop(1, "#0f1422")
    ctx.fillStyle = ag; ctx.fill()
    ctx.strokeStyle = "rgba(148,163,184,0.22)"; ctx.lineWidth = 2; ctx.stroke()
    ctx.strokeStyle = "rgba(0,0,0,0.45)"; ctx.lineWidth = 5
    ctx.beginPath(); ctx.arc(ax, top + aw / 2, aw / 2 - 5, Math.PI, 0); ctx.stroke()
    ctx.fillStyle = "#333d55"
    ctx.beginPath(); ctx.moveTo(ax - 7, top - 6); ctx.lineTo(ax + 7, top - 6); ctx.lineTo(ax + 4.5, top + 8); ctx.lineTo(ax - 4.5, top + 8); ctx.closePath(); ctx.fill()
    if (i !== 1) {
      const bc = i ? C.teal : C.coral
      const sw = Math.sin(t * 1.3 + i * 2) * 2.4
      const bg = ctx.createLinearGradient(0, top + 12, 0, top + 74)
      bg.addColorStop(0, mixHex(bc, "#0f172a", 0.2)); bg.addColorStop(1, mixHex(bc, "#0f172a", 0.62))
      ctx.fillStyle = bg
      ctx.beginPath()
      ctx.moveTo(ax - 11, top + 12); ctx.lineTo(ax + 11, top + 12)
      ctx.lineTo(ax + 11 + sw, top + 62); ctx.lineTo(ax + sw, top + 74); ctx.lineTo(ax - 11 + sw, top + 62)
      ctx.closePath(); ctx.fill()
      ctx.fillStyle = alpha(C.gold, 0.8)
      ctx.fillRect(ax - 13, top + 10, 26, 3)
      star(ctx, ax + sw * 0.5, top + 36, 5.5, alpha(C.gold, 0.8))
    }
  })
  // wall sconces between the alcoves
  ;[168, 312].forEach((px, i) => {
    const fl = 0.82 + noise1(t * 8, i * 3 + 1) * 0.18
    glow(ctx, px, gy - 126, 76, "#f59e0b", 0.24 * fl)
    ctx.fillStyle = "#3a4560"
    ctx.beginPath(); ctx.moveTo(px - 7, gy - 118); ctx.lineTo(px + 7, gy - 118); ctx.lineTo(px + 3.5, gy - 106); ctx.lineTo(px - 3.5, gy - 106); ctx.closePath(); ctx.fill()
    ctx.fillRect(px - 1.5, gy - 106, 3, 12)
    flame(ctx, px, gy - 121, 0.72, t, i * 5)
  })
  ground(ctx, gy)
  for (const px of [168, 312]) blob(ctx, px, gy + 12, 78, 12, 0.07, "251,191,36")
}

/** Gold reward star: bevel gradient, dark outline, specular facet. */
function goldStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0, socket = false) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(rot)
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.47
    const a = (i / 10) * TAU - Math.PI / 2
    ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad)
  }
  ctx.closePath()
  ctx.lineJoin = "round"
  if (socket) {
    ctx.fillStyle = "rgba(4,6,12,0.7)"; ctx.fill()
    ctx.strokeStyle = "rgba(248,250,252,0.14)"; ctx.lineWidth = 1.4; ctx.stroke()
  } else {
    const g = ctx.createLinearGradient(-r * 0.6, -r, r * 0.6, r)
    g.addColorStop(0, "#fff7c2"); g.addColorStop(0.45, C.gold); g.addColorStop(1, "#d97706")
    ctx.fillStyle = g; ctx.fill()
    ctx.strokeStyle = "#7c2d12"; ctx.lineWidth = Math.max(1.2, r * 0.11); ctx.stroke()
    ctx.fillStyle = "rgba(255,255,240,0.75)"
    ctx.beginPath(); ctx.ellipse(-r * 0.2, -r * 0.3, r * 0.2, r * 0.09, -0.6, 0, TAU); ctx.fill()
  }
  ctx.restore()
}

// ------------------------------------------------------------------ 11 hitstop
const hitstop: DemoSpec = {
  id: "hitstop",
  controls: [sl("ms", "Hitstop", 0, 120, 5, 55, " ms"), { kind: "action", action: "strike", label: "Strike", icon: "zap" }],
  create() {
    let sim = 0, freezeUntil = -1, freezeStart = -1, lastC = 0
    let sparks: { x: number; y: number; vx: number; vy: number; l: number }[] = []
    const hist: number[] = []
    return {
      action() { sim = Math.floor(sim / 1.5) * 1.5 + 1.5 - 0.001 },
      frame({ ctx, t, dt, p }) {
        const HS = (p.ms as number) / 1000
        const frozen = t < freezeUntil
        if (!frozen) sim += dt
        const c = sim % 1.5
        if (lastC < 0.42 && c >= 0.42) {
          freezeStart = t
          freezeUntil = t + HS
          const r = rng(Math.floor(t * 100))
          sparks = Array.from({ length: 14 }, () => ({ x: 296, y: 196, vx: 80 + r() * 260, vy: -220 + r() * 300, l: 0.38 }))
        }
        lastC = c
        hist.push(frozen ? 1 : 0)
        if (hist.length > 90) hist.shift()
        arena(ctx, t, 232)
        // swing pose
        let ang: number
        if (c < 0.3) ang = lerp(0.4, -2.3, easeOutCubic(c / 0.3))
        else if (c < 0.42) ang = lerp(-2.3, 1.2, easeInBack((c - 0.3) / 0.12, 1.2))
        else ang = lerp(1.2, 0.4, easeInOutCubic(clamp((c - 0.42) / 0.6)))
        const hx = 190
        hero(ctx, hx, 232, 1.3, { lean: c > 0.3 && c < 0.6 ? 0.12 : -0.05 })
        // glowing slash crescent + bevelled greatsword
        if (c > 0.31 && c < 0.48) {
          const sa = clamp(1 - (c - 0.31) / 0.17)
          ctx.lineCap = "round"
          ctx.strokeStyle = alpha(C.coral, sa * 0.5)
          ctx.lineWidth = 16 * sa
          ctx.beginPath(); ctx.arc(hx + 10, 182, 74, -Math.PI * 0.5 - 1.9, -Math.PI * 0.5 + 1.15); ctx.stroke()
          ctx.strokeStyle = alpha("#fff7d6", sa * 0.95)
          ctx.lineWidth = 6 * sa
          ctx.beginPath(); ctx.arc(hx + 10, 182, 76, -Math.PI * 0.5 - 1.5, -Math.PI * 0.5 + 1.15); ctx.stroke()
        }
        greatsword(ctx, hx + 12, 182, 86, ang, frozen ? "#ffffff" : C.gold)
        // target slime with knockback
        const since = c - 0.42
        let kx = 0, sx = 1, sy = 1, flash = 0
        if (since > 0 && since < 0.7) {
          kx = easeOutCubic(since / 0.35) * 28 * (1 - clamp((since - 0.35) / 0.35))
          const w = Math.exp(-since * 9)
          sx = 1 + w * 0.3; sy = 1 - w * 0.25
        }
        if (frozen) {
          flash = (t - freezeStart) < 0.034 ? 1 : 0.35
          kx += (hash2(Math.floor(t * 120), 3) - 0.5) * 6
        }
        slime(ctx, 300 + kx, 232, sx, sy, flash)
        if (since > 0 && since < 0.3) ring(ctx, 292, 198, 14 + since * 170, alpha(C.cream, 0.75 * (1 - since / 0.3)), 2.5)
        if (frozen || (since > 0 && since < 0.12)) {
          glow(ctx, 292, 196, 52, "#fde68a", 0.5)
          star(ctx, 292, 196, 26, alpha(C.gold, 0.95), t * 3)
          star(ctx, 292, 196, 13, "#ffffff", -t * 3)
        }
        sparks.forEach((s) => {
          if (!frozen) { s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 700 * dt; s.l -= dt }
          if (s.l > 0) {
            line(ctx, s.x, s.y, s.x - s.vx * 0.035, s.y - s.vy * 0.035, alpha(C.coral, 0.85), 3.4)
            line(ctx, s.x, s.y, s.x - s.vx * 0.02, s.y - s.vy * 0.02, "#fff3b0", 1.6)
          }
        })
        if (since > 0.03 && since < 0.95) {
          const pop = easeOutBack(clamp((since - 0.03) / 0.16), 2.6)
          ctx.globalAlpha = clamp(1 - (since - 0.62) / 0.33)
          if (pop > 0.1) punchText(ctx, "128", 298 + since * 10, 162 - since * 24, 26 * pop, C.gold, "#3b1503")
          ctx.globalAlpha = 1
        }
        // freeze timeline
        graphFrame(ctx, 20, 252, 440, 36)
        caption(ctx, "real time →", 28, 262, C.dim, 9.5)
        hist.forEach((f, i) => {
          ctx.fillStyle = f ? C.coral : alpha(C.cream, 0.18)
          ctx.fillRect(28 + i * 4.75, 270, 3.5, f ? 12 : 5)
        })
        caption(ctx, HS > 0 ? `frozen ${Math.round(HS * 1000)} ms on contact` : "no pause on contact", 452, 262, HS > 0 ? C.coral : C.dim, 9.5, "right")
        state(ctx, HS === 0 ? "No hitstop: the hit reads as a whiff" : `Hitstop ${Math.round(HS * 1000)} ms: the hit lands`, HS > 0)
      },
    }
  },
}

// ------------------------------------------------------------------ 12 coyote time & jump buffering
const coyote: DemoSpec = {
  id: "coyote-jump-buffer",
  controls: [seg("mode", "Input", [["strict", "Strict"], ["forgive", "Coyote + buffer"]], "forgive"), sl("ms", "Coyote window", 0, 200, 10, 110, " ms")],
  create() {
    let x = 30, y = 200, vy = 0, grounded = true, simT = 0, leaveT = -1, pressed = false
    let dead = -1, bufPressT = -1, bufUsed = false, msg = "", msgT = -9
    const trail: [number, number][] = []
    const keys: { x: number; y: number; t: number; ok: boolean }[] = []
    const dust: { x: number; y: number; vx: number; vy: number; l: number }[] = []
    const puff = (px: number, py: number) => { for (let i = 0; i < 6; i++) dust.push({ x: px, y: py, vx: (i - 2.5) * 16, vy: -14 - (i % 3) * 9, l: 0.42 }) }
    const reset = () => { x = 30; y = 200; vy = 0; grounded = true; leaveT = -1; pressed = false; dead = -1; bufPressT = -1; bufUsed = false; trail.length = 0 }
    return {
      frame({ ctx, dt, t, p }) {
        const forgive = p.mode === "forgive"
        const win = forgive ? (p.ms as number) / 1000 : 0
        const step = Math.min(dt, 1 / 30)
        simT += step
        const onGround = (xx: number) => xx < 250 || (xx > 330 && xx < 395) || xx > 415
        if (dead < 0) {
          x += 150 * step
          if (grounded && !onGround(x)) { grounded = false; leaveT = simT; vy = 0 }
          // late press 70ms after leaving the ledge
          if (!pressed && leaveT > 0 && simT - leaveT >= 0.07 && x < 300) {
            pressed = true
            const ok = simT - leaveT <= win + 1e-6
            keys.push({ x, y: y - 70, t, ok })
            if (ok) { vy = -430; msg = "coyote jump"; msgT = t; puff(x, y) } else { msg = "press eaten"; msgT = t }
          }
          if (!grounded) {
            vy += 1250 * step
            y += vy * step
            // buffered press just before landing on the far side
            if (bufPressT < 0 && vy > 0 && x > 320 && y > 186) { bufPressT = simT; keys.push({ x, y: y - 60, t, ok: forgive }) }
            if (y >= 200 && onGround(x)) {
              y = 200; grounded = true; vy = 0
              puff(x, 200)
              if (bufPressT > 0 && !bufUsed) {
                bufUsed = true
                if (forgive && simT - bufPressT <= 0.15) { vy = -330; grounded = false; msg = "buffered hop"; msgT = t }
              }
            }
            if (y > 300) { dead = t; msg = "fell: unfair"; msgT = t }
          }
          if (x > 480) reset()
        } else if (t - dead > 0.9) reset()
        trail.push([x, y])
        if (trail.length > 60) trail.shift()
        stage(ctx)
        // cavern depth: distant columns and a hanging chain
        for (const [cx, cw, a] of [[58, 26, 0.5], [146, 18, 0.32], [286, 22, 0.4], [372, 16, 0.28], [452, 26, 0.5]] as const) {
          const cg = ctx.createLinearGradient(cx - cw / 2, 0, cx + cw / 2, 0)
          cg.addColorStop(0, `rgba(44,54,78,${a})`); cg.addColorStop(1, `rgba(16,20,32,${a})`)
          ctx.fillStyle = cg
          ctx.fillRect(cx - cw / 2, 78, cw, 222)
          ctx.fillStyle = `rgba(60,72,100,${a})`
          ctx.fillRect(cx - cw / 2 - 4, 96, cw + 8, 5)
        }
        // arches spring between the columns: a buried aqueduct, not loose posts
        const cols = [[-40, 26], [58, 26], [146, 18], [286, 22], [372, 16], [452, 26], [540, 26]]
        ctx.fillStyle = "rgba(30,38,58,0.5)"
        ctx.fillRect(0, 64, W, 14)
        ctx.fillStyle = "rgba(72,86,118,0.4)"
        ctx.fillRect(0, 62, W, 2.5)
        ctx.fillStyle = "rgba(30,38,58,0.5)"
        for (let i = 0; i < cols.length - 1; i++) {
          const x0 = cols[i][0] + cols[i][1] / 2, x1 = cols[i + 1][0] - cols[i + 1][1] / 2
          const half = (x1 - x0) / 2, rise = Math.min(half, 30)
          ctx.beginPath()
          ctx.moveTo(x0, 78); ctx.lineTo(x0, 78 + rise)
          ctx.ellipse(x0 + half, 78 + rise, half, rise, 0, Math.PI, TAU)
          ctx.lineTo(x1, 78); ctx.closePath(); ctx.fill()
        }
        // molten pit light in the gaps
        for (const [gx, gw] of [[250, 80], [395, 20]] as const) {
          const lg = ctx.createLinearGradient(0, 212, 0, H)
          lg.addColorStop(0, "rgba(249,115,22,0)"); lg.addColorStop(0.7, "rgba(249,115,22,0.42)"); lg.addColorStop(1, "rgba(253,224,71,0.8)")
          ctx.fillStyle = lg
          ctx.fillRect(gx, 212, gw, 88)
          for (let i = 0; i < 4; i++) {
            const ph = (t * (0.35 + hash2(i, gx) * 0.3) + hash2(gx, i)) % 1
            disc(ctx, gx + 6 + hash2(i, gx + 3) * (gw - 12), 298 - ph * 74, 1.6 * (1 - ph), alpha(C.gold, 0.9 * (1 - ph)))
          }
          ctx.fillStyle = "#0b0e16"
          for (let sx = gx + 5; sx < gx + gw - 4; sx += 12) { ctx.beginPath(); ctx.moveTo(sx - 5, H); ctx.lineTo(sx, H - 16); ctx.lineTo(sx + 5, H); ctx.fill() }
        }
        glow(ctx, 290, 300, 84, "#f97316", 0.2 + Math.sin(t * 2.2) * 0.04)
        // chiseled dungeon stone platforms with mossy caps
        stoneBlock(ctx, 0, 200, 250, 100, C.teal)
        stoneBlock(ctx, 330, 200, 65, 100, C.sky)
        stoneBlock(ctx, 415, 200, 65, 100, C.sky)
        ctx.strokeStyle = "#3f9a5c"; ctx.lineWidth = 1.6; ctx.lineCap = "round"
        ctx.beginPath()
        for (let i = 0; i < 22; i++) {
          const mx = [12, 30, 44, 71, 96, 118, 140, 163, 188, 206, 229, 243, 336, 352, 371, 388, 421, 436, 452, 466, 474, 82][i]
          ctx.moveTo(mx, 200); ctx.lineTo(mx - 2 + hash2(i, 1) * 4, 195 - hash2(i, 2) * 4)
        }
        ctx.stroke()
        // goal pennant
        line(ctx, 462, 200, 462, 158, "#94a3b8", 2)
        ctx.fillStyle = C.gold
        ctx.beginPath(); ctx.moveTo(462, 158); ctx.lineTo(444 + Math.sin(t * 5) * 2, 165); ctx.lineTo(462, 172); ctx.fill()
        // coyote zone
        if (win > 0) {
          const len = 150 * win
          const g = ctx.createLinearGradient(250, 0, 250 + len, 0)
          g.addColorStop(0, alpha(C.good, 0.75))
          g.addColorStop(1, alpha(C.good, 0))
          ctx.fillStyle = g
          ctx.fillRect(250, 193, len, 7)
          caption(ctx, `grace ${Math.round(win * 1000)} ms`, 254, 183, C.good, 10)
        }
        ctx.setLineDash([2, 4])
        line(ctx, 250, 120, 250, 200, alpha(C.cream, 0.25), 1)
        ctx.setLineDash([])
        trail.forEach(([tx, ty], i) => disc(ctx, tx, ty - 14, 1.6, alpha(C.gold, (i / trail.length) * 0.5)))
        for (let i = dust.length - 1; i >= 0; i--) {
          const d = dust[i]
          d.x += d.vx * dt; d.y += d.vy * dt; d.l -= dt
          if (d.l <= 0) { dust.splice(i, 1); continue }
          disc(ctx, d.x, d.y, 2 + (0.42 - d.l) * 12, alpha(C.cream, d.l * 0.6))
        }
        keys.forEach((k) => {
          const a = clamp(1 - (t - k.t) / 1.4)
          if (a <= 0) return
          ctx.globalAlpha = a
          pill(ctx, "JUMP", k.x, k.y - (1 - a) * 10, k.ok ? "good" : "bad", "center", 11)
          ctx.globalAlpha = 1
        })
        while (keys.length && t - keys[0].t > 1.5) keys.shift()
        hero(ctx, x, y, 0.62, { lean: grounded ? 0.1 : -0.15, squash: grounded ? 1 : 1.1 })
        if (t - msgT < 1.1) pill(ctx, msg, 300, 52, msg.includes("fell") || msg.includes("eaten") ? "bad" : "good", "center")
        caption(ctx, "player presses jump 70 ms after leaving the ledge", 14, 286, C.dim, 10)
        state(ctx, forgive ? "Forgiving: late press still jumps" : "Strict: frame-perfect or fall", forgive && win >= 0.07)
      },
    }
  },
}

// ------------------------------------------------------------------ 13 telegraphing
const telegraph: DemoSpec = {
  id: "telegraphing",
  controls: [seg("mode", "Attack", [["none", "No tell"], ["tell", "Telegraphed"]], "tell"), sl("wind", "Windup", 200, 1000, 50, 600, " ms")],
  create() {
    return {
      frame({ ctx, t, p }) {
        const tell = p.mode === "tell"
        const Wd = tell ? (p.wind as number) / 1000 : 0.06
        const idle = 0.5, act = 0.14, rec = 0.9
        const cyc = idle + Wd + act + rec
        const c = t % cyc
        const phase = c < idle ? "idle" : c < idle + Wd ? "windup" : c < idle + Wd + act ? "active" : "recovery"
        const wu = clamp((c - idle) / Wd)
        const ac = clamp((c - idle - Wd) / act)
        const rc = clamp((c - idle - Wd - act) / rec)
        let shake = 0
        if (phase === "active" || (phase === "recovery" && rc < 0.15)) shake = (1 - rc * 6) * 4
        ctx.save()
        ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake)
        arena(ctx, t, 226)
        const tx = 170
        // danger zone decal: fills as the windup charges, rim dashes march
        if (tell && phase === "windup") {
          const zg = ctx.createRadialGradient(tx, 228, 4, tx, 228, 66)
          zg.addColorStop(0, "rgba(255,59,48,0.34)"); zg.addColorStop(1, "rgba(255,59,48,0.1)")
          ctx.save()
          ctx.translate(tx, 228); ctx.scale(1, 0.24)
          ctx.fillStyle = zg
          ctx.beginPath(); ctx.arc(0, 0, 66, 0, TAU); ctx.fill()
          ctx.fillStyle = "rgba(255,80,60,0.55)"
          ctx.beginPath(); ctx.arc(0, 0, 66 * wu, 0, TAU); ctx.fill()
          ctx.strokeStyle = "#ff5a4a"; ctx.lineWidth = 2.5
          ctx.beginPath(); ctx.arc(0, 0, 66, 0, TAU); ctx.stroke()
          ctx.setLineDash([10, 9]); ctx.lineDashOffset = -t * 60
          ctx.strokeStyle = alpha(C.gold, 0.8); ctx.lineWidth = 2
          ctx.beginPath(); ctx.arc(0, 0, 76, 0, TAU); ctx.stroke()
          ctx.setLineDash([])
          ctx.restore()
          // warning glyph
          const wb = 1 + Math.sin(t * 16) * 0.08
          ctx.save()
          ctx.translate(tx, 150 - wu * 6); ctx.scale(wb, wb)
          ctx.fillStyle = "#ff5a4a"
          ctx.beginPath(); ctx.moveTo(0, -15); ctx.lineTo(15, 11); ctx.lineTo(-15, 11); ctx.closePath(); ctx.fill()
          ctx.strokeStyle = "#450a0a"; ctx.lineWidth = 2; ctx.lineJoin = "round"; ctx.stroke()
          ctx.fillStyle = "#fff7ed"
          ctx.fillRect(-1.8, -6, 3.6, 9); ctx.fillRect(-1.8, 5, 3.6, 3.4)
          ctx.restore()
        }
        // impact: shock ring, floor cracks, dust and flung rubble
        if (phase === "active" || (phase === "recovery" && rc < 0.3)) {
          const r = (phase === "active" ? ac : 1 + rc * 3) * 70
          ctx.strokeStyle = alpha(C.cream, phase === "active" ? 0.85 : 0.85 - rc * 2.8)
          ctx.lineWidth = 3.5
          ctx.beginPath(); ctx.ellipse(tx, 228, r, r * 0.22, 0, 0, TAU); ctx.stroke()
        }
        if (phase === "recovery") {
          const ca = clamp(1 - rc * 1.25)
          ctx.strokeStyle = `rgba(4,6,12,${0.85 * ca})`; ctx.lineWidth = 2; ctx.lineCap = "round"
          ctx.beginPath()
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU + 0.4
            ctx.moveTo(tx + Math.cos(a) * 14, 229 + Math.sin(a) * 4)
            ctx.lineTo(tx + Math.cos(a + 0.2) * 38, 229 + Math.sin(a + 0.2) * 9)
            ctx.lineTo(tx + Math.cos(a - 0.1) * 60, 229 + Math.sin(a - 0.1) * 13)
          }
          ctx.stroke()
          if (rc < 0.45) {
            const u = rc / 0.45
            for (let i = 0; i < 8; i++) {
              const dir = i % 2 ? 1 : -1
              disc(ctx, tx + dir * (20 + u * (30 + i * 7)), 226 - Math.sin(u * Math.PI) * (6 + i * 2), 7 * (1 - u) + 2, alpha(C.dim, 0.35 * (1 - u)))
              const sx = tx + dir * u * (26 + i * 9), sy = 222 - Math.sin(u * Math.PI) * (26 + i * 5)
              ctx.fillStyle = "#475569"
              ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5)
            }
          }
        }
        // player: dodges out when telegraphed, returns to punish
        let px = tx, hit = false
        if (tell) {
          if (phase === "windup" && wu > 0.55) px = lerp(tx, 70, easeOutCubic((wu - 0.55) / 0.45))
          else if (phase === "active") px = 70
          else if (phase === "recovery") px = lerp(70, 300, easeInOutCubic(clamp(rc * 2.5)))
        } else if (phase === "active" || phase === "recovery") hit = true
        // chiseled Rune Stone Golem boss
        const gx = 330, gy = 226
        const lift = phase === "windup" ? easeOutCubic(wu) : phase === "active" ? 1 - ac : 0
        blob(ctx, gx, gy + 2, 66, 10, 0.6, "4,6,12")
        const glw = tell && phase === "windup" ? wu : 0
        const stone = (x0: number, y0: number, x1: number, y1: number) => {
          const g = ctx.createLinearGradient(x0, y0, x1, y1)
          g.addColorStop(0, "#56637c"); g.addColorStop(0.45, "#333e54"); g.addColorStop(1, "#151b29")
          return g
        }
        const edge = () => { ctx.strokeStyle = "rgba(4,6,12,0.75)"; ctx.lineWidth = 1.6; ctx.lineJoin = "round"; ctx.stroke() }
        // far arm rests at the side
        taperLimb(ctx, gx + 46, gy - 98, gx + 62, gy - 56, 22, 17, "#3a4660", "#131826")
        ctx.fillStyle = stone(gx + 46, gy - 60, gx + 80, gy - 26)
        rr(ctx, gx + 46, gy - 62, 34, 34, 9); ctx.fill(); edge()
        // legs
        for (const lx of [gx - 36, gx + 8]) {
          ctx.fillStyle = stone(lx, gy - 34, lx + 28, gy)
          rr(ctx, lx, gy - 34, 28, 34, 6); ctx.fill(); edge()
        }
        // torso monolith
        ctx.fillStyle = stone(gx - 52, gy - 126, gx + 52, gy - 22)
        ctx.beginPath()
        ctx.moveTo(gx - 40, gy - 24); ctx.lineTo(gx - 54, gy - 88); ctx.lineTo(gx - 30, gy - 126)
        ctx.lineTo(gx + 30, gy - 126); ctx.lineTo(gx + 54, gy - 88); ctx.lineTo(gx + 40, gy - 24); ctx.closePath()
        ctx.fill(); edge()
        ctx.fillStyle = "rgba(203,213,225,0.13)"
        ctx.beginPath()
        ctx.moveTo(gx - 54, gy - 88); ctx.lineTo(gx - 30, gy - 126); ctx.lineTo(gx - 6, gy - 126); ctx.lineTo(gx - 24, gy - 86); ctx.lineTo(gx - 28, gy - 24); ctx.lineTo(gx - 40, gy - 24)
        ctx.closePath(); ctx.fill()
        ctx.strokeStyle = "rgba(4,6,12,0.6)"; ctx.lineWidth = 1.3
        ctx.beginPath()
        ctx.moveTo(gx + 26, gy - 110); ctx.lineTo(gx + 16, gy - 92); ctx.lineTo(gx + 24, gy - 78)
        ctx.moveTo(gx - 30, gy - 54); ctx.lineTo(gx - 18, gy - 44); ctx.lineTo(gx - 24, gy - 30)
        ctx.stroke()
        // moss on the shoulders
        for (const [mx, my, mr] of [[gx - 34, gy - 122, 7], [gx - 22, gy - 126, 5], [gx + 30, gy - 124, 6]]) disc(ctx, mx, my, mr, "rgba(74,160,96,0.75)")
        // chest rune
        if (glw > 0) glow(ctx, gx, gy - 54, 34 * glw, "#f97316", 0.55 * glw)
        ctx.strokeStyle = glw > 0 ? mixHex("#f97316", "#fef08a", glw) : alpha(C.sky, 0.5)
        ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(gx, gy - 76); ctx.lineTo(gx - 13, gy - 54); ctx.lineTo(gx, gy - 34); ctx.lineTo(gx + 13, gy - 54); ctx.closePath()
        ctx.moveTo(gx, gy - 66); ctx.lineTo(gx, gy - 44)
        ctx.stroke()
        // head block + visor
        ctx.fillStyle = stone(gx - 26, gy - 152, gx + 26, gy - 118)
        rr(ctx, gx - 26, gy - 152, 52, 36, 9); ctx.fill(); edge()
        const eyeCol = glw > 0 ? mixHex("#f97316", "#fef08a", glw) : "#38bdf8"
        ctx.fillStyle = "#06080d"
        rr(ctx, gx - 21, gy - 140, 42, 13, 4); ctx.fill()
        ctx.fillStyle = eyeCol
        rr(ctx, gx - 16, gy - 136, 12, 5, 2); ctx.fill()
        rr(ctx, gx + 4, gy - 136, 12, 5, 2); ctx.fill()
        glow(ctx, gx - 10, gy - 133, 10 + 12 * glw, eyeCol, 0.4 + glw * 0.3)
        glow(ctx, gx + 10, gy - 133, 10 + 12 * glw, eyeCol, 0.4 + glw * 0.3)
        // striking arm: shoulder → elbow → rune gauntlet
        const fx = lerp(tx + 24, gx - 70, lift * 0.4), fy = lerp(gy - 22, gy - 150, lift)
        const shx = gx - 46, shy = gy - 100
        const elx = (shx + fx) / 2 - 8 - lift * 14, ely = (shy + fy) / 2 - 20 + lift * 6
        taperLimb(ctx, shx, shy, elx, ely, 26, 19, "#4b5873", "#151b29", 8)
        taperLimb(ctx, elx, ely, fx, fy, 19, 22, "#4b5873", "#151b29")
        ctx.fillStyle = stone(gx - 66, gy - 124, gx - 26, gy - 88)
        ctx.beginPath(); ctx.ellipse(gx - 48, gy - 106, 22, 18, -0.2, 0, TAU); ctx.fill(); edge()
        ctx.fillStyle = stone(gx + 26, gy - 124, gx + 66, gy - 88)
        ctx.beginPath(); ctx.ellipse(gx + 48, gy - 106, 22, 18, 0.2, 0, TAU); ctx.fill(); edge()
        if (glw > 0) glow(ctx, fx, fy, 40 * glw, "#fbbf24", 0.45 * glw)
        ctx.fillStyle = stone(fx - 24, fy - 20, fx + 24, fy + 20)
        rr(ctx, fx - 24, fy - 20, 48, 40, 11); ctx.fill()
        ctx.strokeStyle = glw > 0 ? alpha(C.gold, 0.5 + glw * 0.5) : "rgba(4,6,12,0.75)"; ctx.lineWidth = glw > 0 ? 2.4 : 1.6; ctx.stroke()
        ctx.strokeStyle = "rgba(4,6,12,0.55)"; ctx.lineWidth = 1.4
        ctx.beginPath()
        for (const kx of [-10, 1, 12]) { ctx.moveTo(fx + kx, fy + 6); ctx.lineTo(fx + kx, fy + 19) }
        ctx.stroke()
        if (phase === "recovery") {
          for (let i = 0; i < 3; i++) disc(ctx, gx + 30 + i * 6, gy - 152 - ((t * 60 + i * 20) % 30), 3, alpha(C.sky, 0.85))
          ctx.strokeStyle = alpha(C.good, 0.55 + Math.sin(t * 20) * 0.25)
          ctx.lineWidth = 2.5
          rr(ctx, gx - 62, gy - 158, 150, 164, 18)
          ctx.stroke()
        }
        hero(ctx, px, 226, 0.75, { face: px > tx + 10 ? 1 : -1, body: hit ? "#ffffff" : C.coral })
        ctx.restore()
        if (hit && phase === "active") pill(ctx, "hit · no warning", 120, 120, "bad", "center")
        if (tell && phase === "recovery" && rc > 0.3) pill(ctx, "punish window", 210, 56, "good", "center")
        // phase bar
        const bx = 20, bw = 440
        graphFrame(ctx, bx, 252, bw, 36)
        const segs: [number, string, string][] = [[idle, alpha(C.cream, 0.15), "idle"], [Wd, C.amber, "windup"], [act, C.bad, "active"], [rec, C.good, "recovery"]]
        let xx = bx + 8
        segs.forEach(([d, col, n]) => {
          const w = (d / cyc) * (bw - 16)
          ctx.fillStyle = col
          ctx.fillRect(xx, 270, w - 1, 10)
          if (w > 40) caption(ctx, n, xx + 2, 262, C.dim, 9.5)
          xx += w
        })
        ctx.fillStyle = C.cream
        ctx.fillRect(bx + 8 + (c / cyc) * (bw - 16) - 1, 266, 2.5, 18)
        state(ctx, tell ? `Telegraph ${Math.round(Wd * 1000)} ms: readable & fair` : "No tell: damage from nowhere", tell)
      },
    }
  },
}

// ------------------------------------------------------------------ 14 trauma shake
const trauma: DemoSpec = {
  id: "trauma-shake",
  controls: [seg("mode", "Shake", [["random", "Random jitter"], ["trauma", "Trauma² Perlin"]], "trauma"), { kind: "action", action: "hit", label: "Impact", icon: "zap" }],
  create() {
    let tr = 0, lastAuto = 0
    const kick = [new Spring(5, 0.4, 0, 0), new Spring(5, 0.4, 0, 0)]
    const swing = new Spring(0.9, 0.1, 0, 0)
    let kx = 0, ky = 0, hitT = -9
    const hist: number[] = []
    let rubble: { x: number; y: number; vx: number; vy: number; l: number; s: number }[] = []
    const add = (a: number, t: number) => {
      tr = clamp(tr + a)
      const ang = Math.random() * TAU
      kx = Math.cos(ang) * 14; ky = Math.sin(ang) * 10
      swing.yd += (Math.cos(ang) >= 0 ? 1 : -1) * (2.2 + a * 3)
      hitT = t
      rubble = Array.from({ length: 10 }, (_, i) => ({ x: 300 + (hash2(i, 5) - 0.5) * 50, y: 214, vx: (hash2(i, 6) - 0.5) * 190, vy: -90 - hash2(i, 7) * 170, l: 0.9, s: 2 + hash2(i, 8) * 3.5 }))
    }
    let pend = false
    return {
      action() { pend = true },
      frame({ ctx, t, dt, p }) {
        if (pend) { pend = false; add(0.45, t) }
        if (t - lastAuto > 1.9) { lastAuto = t; add(0.3 + Math.random() * 0.3, t) }
        tr = Math.max(0, tr - dt * 0.85)
        const pt = p.mode === "trauma"
        const s = pt ? tr * tr : tr
        let ox: number, oy: number, rot: number
        if (pt) {
          ox = 22 * s * perlin3(t * 12, 1.3, 0) * 1.6
          oy = 16 * s * perlin3(t * 12, 7.7, 0) * 1.6
          rot = 0.05 * s * perlin3(t * 12, 3.1, 0) * 1.6
          kx = lerp(kx, 0, clamp(dt * 9)); ky = lerp(ky, 0, clamp(dt * 9))
          ox += kick[0].update(dt || 0.016, kx); oy += kick[1].update(dt || 0.016, ky)
        } else {
          ox = (Math.random() - 0.5) * 30 * s
          oy = (Math.random() - 0.5) * 24 * s
          rot = (Math.random() - 0.5) * 0.06 * s
        }
        const sw = swing.update(dt || 0.016, 0)
        hist.push(s)
        if (hist.length > 120) hist.shift()
        ctx.save()
        ctx.translate(W / 2 + ox, H / 2 + oy)
        ctx.rotate(rot)
        ctx.translate(-W / 2, -H / 2)
        // moonlit keep courtyard (painted wider than the frame so the shake never shows an edge)
        const sky = ctx.createLinearGradient(0, -20, 0, 240)
        sky.addColorStop(0, "#080b14"); sky.addColorStop(1, "#1b2540")
        ctx.fillStyle = sky
        ctx.fillRect(-40, -40, W + 80, H + 80)
        for (let i = 0; i < 26; i++) disc(ctx, hash2(i, 61) * W, 44 + hash2(i, 62) * 90, 0.6 + hash2(i, 63) * 0.7, alpha(C.cream, 0.25 + 0.3 * Math.abs(Math.sin(t * 1.5 + i))))
        glow(ctx, 116, 80, 52, "#c7d2fe", 0.2)
        disc(ctx, 116, 80, 14, "#e9edff")
        disc(ctx, 111, 76, 3, "#c9d2f2"); disc(ctx, 120, 85, 2.2, "#c9d2f2")
        // curtain wall with crenellations and two towers
        ctx.fillStyle = "#111728"
        ctx.fillRect(-40, 138, W + 80, 90)
        for (let x = -36; x < W + 40; x += 22) ctx.fillRect(x, 130, 12, 9)
        for (const [twx, tww, twy] of [[36, 50, 106], [262, 56, 84]]) {
          ctx.fillStyle = "#141b2e"
          ctx.fillRect(twx, twy, tww, 132)
          for (let k = 0; k < 4; k++) ctx.fillRect(twx - 3 + k * ((tww + 6 - 10) / 3), twy - 8, 10, 9)
          ctx.fillStyle = "#1f2942"
          ctx.beginPath(); ctx.moveTo(twx - 6, twy - 8); ctx.lineTo(twx + tww / 2, twy - 46); ctx.lineTo(twx + tww + 6, twy - 8); ctx.fill()
          ctx.fillStyle = "rgba(148,163,184,0.16)"
          ctx.beginPath(); ctx.moveTo(twx - 6, twy - 8); ctx.lineTo(twx + tww / 2, twy - 46); ctx.lineTo(twx + tww / 2 - 6, twy - 8); ctx.fill()
          ctx.fillStyle = alpha(C.gold, 0.75)
          rr(ctx, twx + tww / 2 - 3, twy + 18, 6, 13, 3); ctx.fill()
          line(ctx, twx + tww / 2, twy - 46, twx + tww / 2, twy - 60, "#94a3b8", 1.2)
          ctx.fillStyle = C.coral
          ctx.beginPath(); ctx.moveTo(twx + tww / 2, twy - 60); ctx.lineTo(twx + tww / 2 + 12 + Math.sin(t * 4 + twx) * 2, twy - 56); ctx.lineTo(twx + tww / 2, twy - 52); ctx.fill()
        }
        // town houses with pitched roofs and lit windows
        for (let i = 0; i < 8; i++) {
          const bx = -34 + i * 70, bw = 58, bh = 50 + hash2(i, 2) * 30
          const wg = ctx.createLinearGradient(bx, 0, bx + bw, 0)
          wg.addColorStop(0, "#2a3450"); wg.addColorStop(1, "#1a2136")
          ctx.fillStyle = wg
          ctx.fillRect(bx, 220 - bh, bw, bh)
          ctx.strokeStyle = "rgba(9,11,16,0.6)"; ctx.lineWidth = 2
          ctx.beginPath(); ctx.moveTo(bx, 220 - bh * 0.5); ctx.lineTo(bx + bw, 220 - bh * 0.5); ctx.moveTo(bx + bw / 2, 220 - bh); ctx.lineTo(bx + bw / 2, 220 - bh * 0.5); ctx.stroke()
          if (i % 3 === 1) { ctx.fillStyle = "#222b42"; ctx.fillRect(bx + bw - 18, 220 - bh - 30, 9, 22) }
          ctx.fillStyle = "#3b4868"
          ctx.beginPath(); ctx.moveTo(bx - 6, 220 - bh); ctx.lineTo(bx + bw / 2, 220 - bh - 26); ctx.lineTo(bx + bw + 6, 220 - bh); ctx.fill()
          ctx.fillStyle = "rgba(9,11,16,0.4)"
          ctx.beginPath(); ctx.moveTo(bx + bw / 2, 220 - bh - 26); ctx.lineTo(bx + bw + 6, 220 - bh); ctx.lineTo(bx + bw / 2, 220 - bh); ctx.fill()
          for (let w = 0; w < 2; w++) {
            const wx = bx + 10 + w * (bw - 32), wy = 220 - bh + 9
            const lit = hash2(i, w + 20) > 0.25
            if (lit) glow(ctx, wx + 6, wy + 7, 16, "#fbbf24", 0.18)
            ctx.fillStyle = lit ? alpha(C.gold, 0.72 + noise1(t * 3, i * 2 + w) * 0.12) : "#0f1524"
            rr(ctx, wx, wy, 12, 14, 2); ctx.fill()
            ctx.strokeStyle = "#141a2a"; ctx.lineWidth = 1.2
            ctx.beginPath(); ctx.moveTo(wx + 6, wy); ctx.lineTo(wx + 6, wy + 14); ctx.moveTo(wx, wy + 7); ctx.lineTo(wx + 12, wy + 7); ctx.stroke()
          }
          ctx.fillStyle = "#0e1320"
          ctx.beginPath(); ctx.moveTo(bx + bw / 2 - 7, 220); ctx.lineTo(bx + bw / 2 - 7, 206); ctx.arc(bx + bw / 2, 206, 7, Math.PI, 0); ctx.lineTo(bx + bw / 2 + 7, 220); ctx.fill()
        }
        // lantern line: secondary motion that keeps swinging after the shake has decayed
        ctx.strokeStyle = "rgba(148,163,184,0.5)"; ctx.lineWidth = 1.1
        ctx.beginPath()
        for (let x = -40; x <= W + 40; x += 20) { const yy = 116 + Math.sin(((x + 40) / (W + 80)) * Math.PI) * 26; x === -40 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy) }
        ctx.stroke()
        for (let i = 0; i < 6; i++) {
          const lx = 50 + i * 76, ly = 116 + Math.sin(((lx + 40) / (W + 80)) * Math.PI) * 26
          const a = sw * (0.75 + hash2(i, 9) * 0.5) + Math.sin(t * 1.2 + i) * 0.05
          const ex = lx + Math.sin(a) * 15, ey = ly + Math.cos(a) * 15
          line(ctx, lx, ly, ex, ey, "rgba(148,163,184,0.6)", 1)
          const lc = [C.coral, C.gold, C.teal][i % 3]
          glow(ctx, ex, ey + 4, 22, lc, 0.34)
          ctx.save()
          ctx.translate(ex, ey); ctx.rotate(-a)
          ctx.fillStyle = lc
          rr(ctx, -4.5, 0, 9, 11, 3); ctx.fill()
          ctx.fillStyle = "rgba(255,255,235,0.8)"
          rr(ctx, -2, 2.5, 4, 6, 2); ctx.fill()
          ctx.fillStyle = "#1f2937"
          ctx.fillRect(-3.5, -1.5, 7, 2.2)
          ctx.restore()
        }
        ctx.fillStyle = "#141925"
        ctx.fillRect(-40, 220, W + 80, 140)
        ground(ctx, 220, "#2b3449", "#141925")
        // impact rubble
        const he = t - hitT
        if (he < 0.5) ring(ctx, 300, 226, 10 + he * 150, alpha(C.cream, 0.5 * (1 - he / 0.5)), 2)
        rubble.forEach((r) => {
          r.vy += 520 * dt; r.x += r.vx * dt; r.y += r.vy * dt; r.l -= dt
          if (r.y > 228) { r.y = 228; r.vy *= -0.3; r.vx *= 0.6 }
          if (r.l > 0) { ctx.fillStyle = alpha("#64748b", clamp(r.l * 2)); ctx.fillRect(r.x - r.s / 2, r.y - r.s / 2, r.s, r.s) }
        })
        hero(ctx, 240, 232, 1.1)
        ctx.restore()
        // crosshair reference
        line(ctx, W / 2 - 8, H / 2, W / 2 + 8, H / 2, alpha(C.cream, 0.4), 1)
        line(ctx, W / 2, H / 2 - 8, W / 2, H / 2 + 8, alpha(C.cream, 0.4), 1)
        graphFrame(ctx, 330, 14, 138, 70)
        caption(ctx, pt ? "shake = trauma²" : "shake = trauma", 340, 26, C.dim, 9.5)
        rr(ctx, 340, 36, 118, 7, 3.5); ctx.fillStyle = alpha(C.cream, 0.1); ctx.fill()
        rr(ctx, 340, 36, 118 * tr, 7, 3.5); ctx.fillStyle = C.coral; ctx.fill()
        ctx.strokeStyle = C.gold; ctx.lineWidth = 1.6
        ctx.beginPath()
        hist.forEach((v, i) => { const xx = 340 + i * (118 / 120), yy = 78 - v * 26; i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy) })
        ctx.stroke()
        mono(ctx, `trauma ${tr.toFixed(2)}`, 340, 52, C.cream, 9.5)
        state(ctx, pt ? "Trauma² + Perlin: heavy, smooth decay" : "White noise: jittery, cheap", pt)
      },
    }
  },
}

// ------------------------------------------------------------------ 15 stagger + pitch ladder
const stagger: DemoSpec = {
  id: "stagger-pitch-ladder",
  controls: [sl("ms", "Stagger", 0, 120, 5, 55, " ms")],
  create() {
    return {
      frame({ ctx, t, p }) {
        const st = (p.ms as number) / 1000
        stage(ctx)
        const c = t % 2.6
        const N = 7
        const notes = ["C", "D", "E", "F", "G", "A", "C'"]
        // reward card: dark glass, gold frame, ribbon header, drifting confetti
        glow(ctx, 240, 100, 210, "#a78bfa", 0.1)
        const pg = ctx.createLinearGradient(0, 40, 0, 164)
        pg.addColorStop(0, "#1d1a38"); pg.addColorStop(1, "#141226")
        ctx.fillStyle = pg
        rr(ctx, 40, 44, 400, 118, 16); ctx.fill()
        ctx.strokeStyle = alpha(C.gold, 0.55); ctx.lineWidth = 1.6; ctx.stroke()
        ctx.strokeStyle = "rgba(248,250,252,0.07)"; ctx.lineWidth = 1
        rr(ctx, 45, 49, 390, 108, 12); ctx.stroke()
        ctx.save()
        rr(ctx, 41, 45, 398, 116, 15); ctx.clip()
        for (let k = 0; k < 28; k++) {
          const cx = 46 + ((hash2(k, 1) * 388 + t * (8 + hash2(k, 2) * 10)) % 388)
          const cy = 48 + ((hash2(k, 3) * 112 + t * (14 + hash2(k, 4) * 12)) % 112)
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * (1 + hash2(k, 5) * 3) + k)
          ctx.fillStyle = [C.coral, C.gold, C.teal, C.violet, C.rose, C.sky][k % 6]
          ctx.globalAlpha = 0.6
          ctx.fillRect(-3, -1.5, 6, 3)
          ctx.restore()
        }
        ctx.restore()
        // ribbon
        ctx.fillStyle = "#9a3412"
        ctx.beginPath(); ctx.moveTo(150, 40); ctx.lineTo(140, 51); ctx.lineTo(150, 62); ctx.lineTo(166, 62); ctx.lineTo(166, 40); ctx.fill()
        ctx.beginPath(); ctx.moveTo(330, 40); ctx.lineTo(340, 51); ctx.lineTo(330, 62); ctx.lineTo(314, 62); ctx.lineTo(314, 40); ctx.fill()
        const rg = ctx.createLinearGradient(0, 34, 0, 60)
        rg.addColorStop(0, "#fb923c"); rg.addColorStop(1, "#ea580c")
        ctx.fillStyle = rg
        rr(ctx, 160, 34, 160, 26, 6); ctx.fill()
        ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fillRect(164, 36, 152, 2)
        punchText(ctx, "LEVEL CLEAR", 240, 47.5, 13, "#fff7ed", "#7c2d12")
        for (let i = 0; i < N; i++) {
          const t0 = 0.25 + i * st
          const u = clamp((c - t0) / 0.32)
          const x = 84 + i * 52, y = 114
          goldStar(ctx, x, y, 20, 0, true)
          if (u <= 0) continue
          const s = easeOutBack(u, 2.2)
          if (u < 0.6) {
            glow(ctx, x, y, 34 * (1 - u), "#fde68a", 0.6 * (1 - u))
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * TAU + i
              const r = 18 + u * 46
              disc(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, 2.8 * (1 - u / 0.6), C.gold)
            }
          }
          goldStar(ctx, x, y, 21 * s * (1 + Math.sin(t * 3 + i) * 0.03), Math.sin(u * 3) * 0.2 + Math.sin(t * 1.7 + i * 0.9) * 0.08)
        }
        // piano roll ladder
        graphFrame(ctx, 40, 180, 400, 106, "sound: one note per star")
        for (let i = 0; i < N; i++) {
          const t0 = 0.25 + i * st
          const on = c >= t0 && c < t0 + 0.25
          const done = c >= t0
          const x = 70 + (st > 0 ? i * 52 : 3 * 52), y = 270 - (st > 0 ? i * 8 : 26)
          if (on) glow(ctx, x, y - 3, 22, "#fbbf24", 0.5)
          ctx.fillStyle = on ? "#fde68a" : done ? alpha(C.gold, 0.5) : alpha(C.cream, 0.08)
          rr(ctx, x - 16, y - 8, 32 + (st > 0 ? 0 : 6), 10, 4)
          ctx.fill()
          if (st > 0) mono(ctx, notes[i], x, y - 16, done ? C.cream : C.dim, 10, "center")
        }
        if (st === 0) caption(ctx, "all 7 at once → one muddy blast", 430, 190, C.bad, 10, "right")
        else caption(ctx, `+2 semitones each · ${Math.round(st * 1000)} ms apart`, 430, 190, C.good, 10, "right")
        state(ctx, st === 0 ? "All at once: no rhythm, no build" : st > 0.1 ? "Too slow: the queue drags" : "Choreographed cascade", st > 0 && st <= 0.1)
      },
    }
  },
}

// ------------------------------------------------------------------ 16 magnet loot
const loot: DemoSpec = {
  id: "magnet-loot",
  controls: [seg("mode", "Collection", [["linear", "Linear slide"], ["magnet", "Pop · hover · zip"]], "magnet"), { kind: "action", action: "burst", label: "Burst Loot", icon: "sparkles" }],
  create() {
    let start = -9, count = 120, shown = 120, disp = 120
    const punch = new Spring(4, 0.35, 2, 1)
    let punchTarget = 1
    const N = 14
    const GEMS = [C.mint, C.rose, C.sky]
    let coins: { x: number; y: number; vx: number; vy: number; landed: boolean; got: boolean; delay: number; kind: number }[] = []
    const burst = (t: number) => {
      start = t
      const r = rng(Math.floor(t * 1000))
      coins = Array.from({ length: N }, (_, i) => ({ x: 130, y: 204, vx: -110 + r() * 260, vy: -420 + r() * 140, landed: false, got: false, delay: i * 0.035, kind: i % 4 === 3 ? 1 + ((i >> 2) % 3) : 0 }))
    }
    const item = (ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, r: number, spin: number) => {
      if (kind === 0) coin(ctx, x, y, r, spin)
      else gem(ctx, x, y, r * 1.15, GEMS[kind - 1], Math.sin(spin * 0.4) * 0.3)
    }
    let pending = false
    return {
      action() { pending = true },
      frame({ ctx, t, dt, p }) {
        if (pending || t - start > 3.2) { pending = false; burst(t); shown = count }
        const magnet = p.mode === "magnet"
        const e = t - start
        arena(ctx, t, 232)
        // chest
        const open = easeOutBack(clamp(e / 0.16), 2)
        blob(ctx, 130, 234, 50, 7, 0.55, "4,6,12")
        if (e < 0.5) glow(ctx, 130, 198, 70 * (1 - e / 0.5) + 20, "#fbbf24", 0.5 * (1 - e / 0.5))
        glow(ctx, 130, 202, 34, "#fbbf24", 0.22 + Math.sin(t * 5) * 0.04)
        chest(ctx, 130, 234, open, 1.05)
        // HUD counter: glass capsule, coin icon, rolling digits, spring punch on every pickup
        const cx = 400, cy = 36
        const ps = punch.update(dt || 0.016, punchTarget)
        punchTarget = 1
        disp = magnet ? (shown - disp < 0.03 ? shown : disp + (shown - disp) * clamp(dt * 14)) : shown
        ctx.save()
        ctx.translate(cx, cy)
        ctx.scale(ps, ps)
        ctx.fillStyle = "rgba(9,9,11,0.86)"
        rr(ctx, -56, -17, 112, 34, 17); ctx.fill()
        ctx.strokeStyle = alpha(C.gold, 0.5); ctx.lineWidth = 1.3; ctx.stroke()
        coin(ctx, -38, 0, 11, t * 2)
        const lo = Math.floor(disp), fr = disp - lo
        const a = String(lo), b = String(lo + 1).padStart(a.length, "0").slice(-a.length)
        font(ctx, 18, 800, true)
        const cw = ctx.measureText("0").width
        ctx.beginPath(); ctx.rect(-24, -13, 76, 26); ctx.clip()
        ctx.textAlign = "left"; ctx.textBaseline = "middle"
        for (let i = 0; i < a.length; i++) {
          const dx = -20 + i * cw
          if (a[i] === b[i] || fr <= 0) { ctx.fillStyle = C.cream; ctx.fillText(a[i], dx, 1) }
          else {
            const k = easeInOutCubic(fr)
            ctx.fillStyle = C.cream; ctx.fillText(a[i], dx, 1 - k * 22)
            ctx.fillStyle = C.gold; ctx.fillText(b[i], dx, 1 + (1 - k) * 22)
          }
        }
        ctx.restore()
        // loot
        coins.forEach((c, i) => {
          if (c.got) return
          if (magnet) {
            if (e < 0.75 + c.delay) {
              if (e > 0.05) {
                c.vy += 1100 * dt; c.x += c.vx * dt; c.y += c.vy * dt
                if (c.y > 222) { c.y = 222; c.vy *= -0.45; c.vx *= 0.6 }
              }
              const hov = e > 0.55 ? Math.sin((e - 0.55) * 20 + i) * 2 : 0
              blob(ctx, c.x, 232, 8, 2.4, 0.4 * clamp(1 - (222 - c.y) / 90), "4,6,12")
              item(ctx, c.kind, c.x, c.y + hov - (e > 0.55 ? 6 : 0), 8, t * 8 + i)
            } else {
              const u = clamp((e - 0.75 - c.delay) / 0.38)
              const k = easeInBack(u, 1.4)
              const x = lerp(c.x, cx - 38, k), y = lerp(c.y, cy, k) - Math.sin(u * Math.PI) * 30
              if (u > 0.3) {
                const k2 = easeInBack(u - 0.1, 1.4)
                ctx.lineCap = "round"
                line(ctx, x, y, lerp(c.x, cx - 38, k2), lerp(c.y, cy, k2) - Math.sin((u - 0.1) * Math.PI) * 30, alpha(c.kind ? GEMS[c.kind - 1] : C.gold, 0.55), 5 * (1 - u * 0.4))
              }
              item(ctx, c.kind, x, y, 8 * (1 - u * 0.3), t * 12 + i)
              if (u >= 1) { c.got = true; shown += 1; count = shown; punch.yd += 9; punchTarget = 1 }
            }
          } else {
            const u = clamp((e - 0.1) / 1.1)
            const x = lerp(130, cx - 38, u), y = lerp(205, cy, u)
            item(ctx, c.kind, x + (i % 4) * 4, y + (i % 3) * 4, 8, 0)
            if (u >= 1 && i === N - 1) { coins.forEach((cc) => (cc.got = true)); shown += N; count = shown }
          }
        })
        if (magnet) {
          if (e > 0.05 && e < 0.5) pill(ctx, "1 · pop", 60, 150, "warm", "center", 10)
          if (e > 0.55 && e < 0.8) pill(ctx, "2 · hover", 130, 132, "warm", "center", 10)
          if (e > 0.8 && e < 1.5) pill(ctx, "3 · zip", 290, 128, "warm", "center", 10)
          if (e > 1.1 && e < 1.9) pill(ctx, "4 · punch", 400, 64, "warm", "center", 10)
        }
        state(ctx, magnet ? "Pop → hover → zip → punch" : "Linear slide: a spreadsheet update", magnet)
      },
    }
  },
}

// ------------------------------------------------------------------ 17 i-frames & target assist
const assist: DemoSpec = {
  id: "iframes-target-assist",
  controls: [seg("mode", "Assist", [["off", "Off"], ["on", "I-frames + assist"]], "on"), sl("cone", "Assist cone", 0, 60, 1, 35, "°")],
  create() {
    return {
      frame({ ctx, t, p }) {
        const on = p.mode === "on"
        const coneDeg = on ? (p.cone as number) : 0
        const c = t % 3.6
        stage(ctx)
        // sunken duelling floor: flagstone rings, rune inlay, raised rim
        ctx.save()
        ctx.translate(240, 162); ctx.scale(1, 0.59)
        const fg = ctx.createRadialGradient(0, 0, 20, 0, 0, 224)
        fg.addColorStop(0, "#283248"); fg.addColorStop(0.75, "#1a2133"); fg.addColorStop(1, "#111624")
        ctx.fillStyle = fg
        ctx.beginPath(); ctx.arc(0, 0, 224, 0, TAU); ctx.fill()
        ctx.strokeStyle = "rgba(4,6,12,0.55)"; ctx.lineWidth = 1.4
        for (const r of [62, 118, 172]) { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke() }
        ctx.beginPath()
        for (let ringI = 0; ringI < 3; ringI++) {
          const r0 = [62, 118, 172][ringI], r1 = [118, 172, 224][ringI], n = [8, 14, 20][ringI]
          for (let k = 0; k < n; k++) { const a = (k / n) * TAU + ringI * 0.2; ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1) }
        }
        ctx.stroke()
        ctx.strokeStyle = alpha(C.teal, 0.42); ctx.lineWidth = 2.4
        ctx.beginPath(); ctx.arc(0, 0, 54, 0, TAU); ctx.stroke()
        ctx.beginPath()
        for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + t * 0.08, b = a + TAU / 3; ctx.moveTo(Math.cos(a) * 54, Math.sin(a) * 54); ctx.lineTo(Math.cos(b) * 54, Math.sin(b) * 54) }
        ctx.stroke()
        ctx.strokeStyle = "#39445f"; ctx.lineWidth = 9
        ctx.beginPath(); ctx.arc(0, 0, 224, 0, TAU); ctx.stroke()
        ctx.strokeStyle = alpha(C.gold, 0.4); ctx.lineWidth = 1.6
        ctx.beginPath(); ctx.arc(0, 0, 219, 0, TAU); ctx.stroke()
        ctx.restore()
        // braziers
        for (const [bx, by, sd] of [[40, 66, 1], [440, 66, 2], [40, 262, 3], [440, 262, 4]]) {
          const fl = 0.8 + noise1(t * 8, sd) * 0.2
          glow(ctx, bx, by - 8, 58 * fl, "#f59e0b", 0.3)
          blob(ctx, bx, by + 6, 15, 4, 0.5, "4,6,12")
          ctx.fillStyle = "#2f3a52"
          ctx.beginPath(); ctx.moveTo(bx - 11, by - 6); ctx.lineTo(bx + 11, by - 6); ctx.lineTo(bx + 6, by + 5); ctx.lineTo(bx - 6, by + 5); ctx.closePath(); ctx.fill()
          ctx.fillStyle = "#4a5876"; ctx.fillRect(bx - 12, by - 8, 24, 3)
          flame(ctx, bx, by - 9, 0.7, t, sd * 7)
        }
        let px = 150, py = 160
        // phase A: dodge through a bolt
        let iframe = false, hurt = false, lean = 0
        const foes: { x: number; y: number; hit: boolean }[] = [{ x: 320, y: 112, hit: false }, { x: 330, y: 228, hit: false }, { x: 250, y: 70, hit: false }]
        let slash: { a: number; u: number } | null = null
        let badge: [string, boolean] | null = null
        if (c < 1.5) {
          const bx = lerp(470, -20, c / 1.3)
          const roll = clamp((c - 0.55) / 0.35)
          px = lerp(150, 190, easeInOutCubic(roll)); py = 160 - Math.sin(roll * Math.PI) * 6
          lean = Math.sin(roll * Math.PI) * 0.5
          iframe = on && roll > 0.05 && roll < 0.95
          const overlap = Math.abs(bx - px) < 18
          if (overlap && !iframe) hurt = true
          // fire bolt with tapered tail
          const tg = ctx.createLinearGradient(bx, 0, bx + 70, 0)
          tg.addColorStop(0, "rgba(251,113,133,0.85)"); tg.addColorStop(1, "rgba(251,113,133,0)")
          ctx.fillStyle = tg
          ctx.beginPath(); ctx.moveTo(bx, 152); ctx.lineTo(bx + 70, 159); ctx.lineTo(bx, 166); ctx.fill()
          glow(ctx, bx, 159, 30, "#fb7185", 0.6)
          disc(ctx, bx, 159, 8, C.rose); disc(ctx, bx - 1.5, 158, 4, "#fff1f2")
          if (iframe) {
            for (let g = 1; g <= 3; g++) {
              ctx.globalAlpha = 0.26 - g * 0.06
              hero(ctx, px - g * 11, py + 16, 0.55, { lean, shadow: false, body: C.sky })
            }
            ctx.globalAlpha = 1
            ring(ctx, px, py - 4, 26, alpha(C.cream, 0.8), 2)
            badge = ["i-frames", true]
          }
          if (hurt) badge = ["−1 HP", false]
        } else {
          // phase B: attack lunge
          px = 190
          const u = clamp((c - 1.8) / 0.45)
          const stickA = -0.32 // player aims slightly off the enemy
          let best: { x: number; y: number; hit: boolean } | null = null
          let bestA = 0
          for (const f of foes) {
            const a = Math.atan2(f.y - py, f.x - px)
            let d = Math.abs(a - stickA)
            d = Math.min(d, TAU - d)
            if (d < (coneDeg * Math.PI) / 180 && hyp(f.x - px, f.y - py) < 170 && (!best || d < Math.abs(bestA - stickA))) { best = f; bestA = a }
          }
          const aimA = best ? bestA : stickA
          // cone
          if (coneDeg > 0) {
            const cr = (coneDeg * Math.PI) / 180
            const cg = ctx.createRadialGradient(px, py, 10, px, py, 170)
            cg.addColorStop(0, alpha(C.gold, 0.3)); cg.addColorStop(1, alpha(C.gold, 0.04))
            ctx.fillStyle = cg
            ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, 170, stickA - cr, stickA + cr); ctx.closePath(); ctx.fill()
            ctx.strokeStyle = alpha(C.gold, 0.55); ctx.lineWidth = 1.2; ctx.stroke()
          }
          ctx.setLineDash([4, 4])
          line(ctx, px, py, px + Math.cos(stickA) * 120, py + Math.sin(stickA) * 120, alpha(C.cream, 0.6), 1.5)
          ctx.setLineDash([])
          caption(ctx, "stick", px + Math.cos(stickA) * 126, py + Math.sin(stickA) * 126, C.dim, 10)
          if (best) {
            // lock-on reticle
            ctx.strokeStyle = C.gold; ctx.lineWidth = 2
            for (let k = 0; k < 4; k++) {
              const a = (k / 4) * TAU + t * 1.5
              ctx.beginPath(); ctx.arc(best.x, best.y - 6, 22, a, a + 0.75); ctx.stroke()
            }
          }
          const lunge = best ? Math.max(0, hyp(best.x - px, best.y - py) - 34) : 40
          const k = easeOutCubic(u)
          px += Math.cos(aimA) * lunge * k; py += Math.sin(aimA) * lunge * k
          lean = 0.2 * Math.sin(u * Math.PI)
          if (best && u > 0.8) best.hit = true
          if (u > 0.5) slash = { a: aimA, u }
          if (u > 0.9) badge = [best ? "hit" : "whiff", !!best]
        }
        // depth-sorted sprites
        const sprites: [number, () => void][] = foes.map((f, i) => [f.y, () => {
          gameSlime(ctx, f.x, f.y + 12, 0.44, 0.44 * (1 + Math.sin(t * 3 + i) * 0.05), f.hit ? 0.8 : 0, C.violet, f.hit ? 1 : 0)
          if (f.hit) star(ctx, f.x - 8, f.y - 4, 14, C.gold, t * 4)
        }])
        sprites.push([py, () => {
          ctx.globalAlpha = iframe ? 0.5 + Math.sin(t * 50) * 0.25 : 1
          hero(ctx, px, py + 16, 0.55, { lean, body: hurt ? "#ffffff" : C.coral })
          ctx.globalAlpha = 1
        }])
        sprites.sort((a, b) => a[0] - b[0]).forEach((s) => s[1]())
        if (slash) {
          ctx.lineCap = "round"
          ctx.strokeStyle = alpha(C.coral, (1 - (slash.u - 0.5) * 2) * 0.6); ctx.lineWidth = 10
          ctx.beginPath(); ctx.arc(px, py - 6, 30, slash.a - 0.9, slash.a + 0.9); ctx.stroke()
          ctx.strokeStyle = alpha("#fff7d6", 1 - (slash.u - 0.5) * 2); ctx.lineWidth = 4
          ctx.beginPath(); ctx.arc(px, py - 6, 31, slash.a - 0.9, slash.a + 0.9); ctx.stroke()
        }
        if (badge) pill(ctx, badge[0], px, py - 58, badge[1] ? "good" : "bad", "center", 10)
        state(ctx, on ? `I-frames + ${coneDeg}° assist cone` : "No assist: hit by bolt, attack whiffs", on && coneDeg > 10)
      },
    }
  },
}

// ------------------------------------------------------------------ 18 hitbox forgiveness
const hitbox: DemoSpec = {
  id: "hitbox-forgiveness",
  controls: [seg("mode", "Boxes", [["strict", "Strict"], ["forgive", "Forgiving"]], "forgive"), sl("scale", "Attack hitbox", 80, 150, 1, 130, "%")],
  create() {
    const box = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, col: string, dash = false) => {
      ctx.fillStyle = alpha(col, 0.13)
      ctx.fillRect(x, y, w, h)
      ctx.strokeStyle = alpha(col, 0.9); ctx.lineWidth = 1.4
      if (dash) ctx.setLineDash([5, 3])
      ctx.strokeRect(x, y, w, h)
      ctx.setLineDash([])
      ctx.strokeStyle = col; ctx.lineWidth = 2.4
      ctx.beginPath()
      for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
        ctx.moveTo(cx + sx * 7, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * 7)
      }
      ctx.stroke()
    }
    return {
      frame({ ctx, t, p }) {
        const forgive = p.mode === "forgive"
        const hs = (forgive ? (p.scale as number) : 100) / 100
        const hurtS = forgive ? 0.68 : 1
        const c = t % 2.8
        arena(ctx, t, 232)
        const px = 150
        hero(ctx, px, 232, 1.2, { lean: c < 0.5 ? 0.08 : 0 })
        const swing = c < 0.5 ? easeOutCubic(c / 0.5) : 0
        // enemy
        const ex = 262
        // sword visual reach = 64px; hitbox width = 64 * hs
        const reach = 64
        const hbW = reach * hs, hbH = 30 * Math.max(1, hs * 0.9)
        const hbX = px + 18, hbY = 170 - hbH / 2
        const enemyBox = { x: ex - 26, y: 186, w: 52, h: 46 }
        const connects = hbX + hbW > enemyBox.x && c > 0.2 && c < 0.5
        const hitFlash = connects ? 1 : 0
        slime(ctx, ex, 232, 1 + hitFlash * 0.12, 1 - hitFlash * 0.1, hitFlash * 0.7, C.violet)
        if (c > 0.1 && c < 0.55) {
          const ang = Math.PI / 2 + lerp(-1.4, 0.15, swing)
          if (c > 0.2 && c < 0.5) {
            ctx.strokeStyle = alpha("#fff7d6", 0.55); ctx.lineWidth = 5; ctx.lineCap = "round"
            ctx.beginPath(); ctx.arc(px + 18, 172, reach - 6, ang - Math.PI / 2 - 0.7, ang - Math.PI / 2); ctx.stroke()
          }
          greatsword(ctx, px + 18, 172, reach, ang, C.gold)
          box(ctx, hbX, hbY, hbW, hbH, C.good, true)
          pill(ctx, "attack hitbox", hbX, hbY - 24, "good", "left", 9.5)
        } else greatsword(ctx, px + 26, 204, reach, 1.05, C.gold)
        if (connects) { glow(ctx, enemyBox.x + 4, 172, 30, "#fde68a", 0.5); star(ctx, enemyBox.x + 4, 172, 12, "#ffffff", t * 5) }
        box(ctx, enemyBox.x, enemyBox.y, enemyBox.w, enemyBox.h, C.violet)
        if (c > 0.2 && c < 0.6) pill(ctx, connects ? "hit" : "whiff (6 px short)", ex + 30, 100, connects ? "good" : "bad", "center", 11)
        // arrow grazing the player shoulder
        const ax = lerp(480, -40, clamp((c - 1.2) / 1.0))
        const ay = 176
        const hurt = { w: 26 * hurtS, h: 60 * hurtS }
        const hurtX = px - hurt.w / 2, hurtY = 232 - 62 + (62 - hurt.h) / 2 + 4
        box(ctx, hurtX, hurtY, hurt.w, hurt.h, C.sky)
        pill(ctx, "player hurtbox", hurtX - 16, hurtY + 20, "info", "right", 9.5)
        if (c > 1.2 && c < 2.2) {
          const yy = ay - 14
          const sg = ctx.createLinearGradient(ax, 0, ax + 86, 0)
          sg.addColorStop(0, "rgba(248,250,252,0.35)"); sg.addColorStop(1, "rgba(248,250,252,0)")
          ctx.fillStyle = sg; ctx.fillRect(ax + 30, yy - 1, 56, 2)
          line(ctx, ax, yy, ax + 32, yy, "#c8a878", 2.6)
          ctx.fillStyle = "#e2e8f0"
          ctx.beginPath(); ctx.moveTo(ax - 9, yy); ctx.lineTo(ax + 2, yy - 4.5); ctx.lineTo(ax + 2, yy + 4.5); ctx.fill()
          ctx.fillStyle = C.coral
          ctx.beginPath(); ctx.moveTo(ax + 24, yy); ctx.lineTo(ax + 34, yy - 5); ctx.lineTo(ax + 38, yy - 5); ctx.lineTo(ax + 30, yy); ctx.lineTo(ax + 38, yy + 5); ctx.lineTo(ax + 34, yy + 5); ctx.fill()
        }
        const arrowY = ay - 14
        const grazes = arrowY > hurtY && arrowY < hurtY + hurt.h
        if (c > 1.62 && c < 2.3) pill(ctx, grazes ? "hit by a pixel" : "near miss!", px, 84, grazes ? "bad" : "good", "center", 11)
        caption(ctx, "visual sword reach 64 px · arrow skims the shoulder", 14, 286, C.dim, 10)
        state(ctx, forgive ? "Generous attacks, tight hurtbox" : "Pixel-exact: whiffs & cheap hits", forgive && hs >= 1.1)
      },
    }
  },
}

// ------------------------------------------------------------------ 19 tactile state feedback
const tactile: DemoSpec = {
  id: "tactile-state-feedback",
  controls: [seg("mode", "Feedback", [["laggy", "Laggy"], ["tactile", "Tactile"], ["reduced", "Reduced motion"]], "tactile")],
  create() {
    const sc = new Spring(5, 0.45, 1.5, 1)
    return {
      frame({ ctx, t, dt, p }) {
        const mode = p.mode
        const c = t % 2.6
        stage(ctx)
        // menu plate
        glow(ctx, 160, 124, 150, "#f97316", 0.07)
        ctx.fillStyle = "rgba(17,21,32,0.9)"
        rr(ctx, 36, 62, 408, 134, 18); ctx.fill()
        ctx.strokeStyle = "rgba(248,250,252,0.1)"; ctx.lineWidth = 1; ctx.stroke()
        ctx.fillStyle = "rgba(248,250,252,0.05)"; ctx.fillRect(52, 63, 376, 1)
        mono(ctx, "MAIN MENU", 54, 78, C.dim, 8.5)
        // cursor path: approach → hover → press → release → move to locked
        const bx = 160, by = 136
        let cx: number, cy: number
        if (c < 0.5) { cx = lerp(60, bx + 10, easeInOutCubic(c / 0.5)); cy = lerp(260, by + 10, easeInOutCubic(c / 0.5)) }
        else if (c < 1.4) { cx = bx + 10; cy = by + 10 }
        else if (c < 1.8) { cx = lerp(bx + 10, 340, easeInOutCubic((c - 1.4) / 0.4)); cy = by + 10 }
        else { cx = 340; cy = by + 10 }
        const hover = c > 0.45 && c < 1.4
        const down = c > 0.75 && c < 0.95
        const lag = mode === "laggy" ? 0.32 : 0
        const shownDown = mode === "laggy" ? c > 0.75 + lag && c < 0.95 + lag : down
        const reduced = mode === "reduced"
        let target = 1
        if (mode !== "laggy" && hover) target = reduced ? 1.015 : 1.04
        if (shownDown) target = reduced ? 0.98 : 0.94
        const s = reduced ? lerp(sc.y, target, clamp(dt * 18)) : sc.update(dt || 0.016, target)
        if (reduced) sc.reset(s)
        const lit = mode !== "laggy" && hover
        const lift = lit && !shownDown ? (reduced ? 1 : 3) : 0
        // main button: lip, bevelled face, gloss, icon
        ctx.save()
        ctx.translate(bx, by - lift)
        ctx.scale(s, s)
        blob(ctx, 0, 34 + lift, 92, 10, shownDown ? 0.3 : 0.55, "4,6,12")
        if (lit) glow(ctx, 0, 0, 110, "#fb923c", 0.16)
        ctx.fillStyle = "#7c2d12"
        rr(ctx, -92, -24, 184, 60, 20); ctx.fill()
        const fy = shownDown ? -22 : -30
        const g = ctx.createLinearGradient(0, fy, 0, fy + 56)
        g.addColorStop(0, shownDown ? "#fb923c" : lit ? "#ffc38a" : "#fdba74")
        g.addColorStop(0.55, shownDown ? "#ea580c" : C.coral)
        g.addColorStop(1, shownDown ? "#c2410c" : "#ea580c")
        ctx.fillStyle = g
        rr(ctx, -92, fy, 184, 56, 20); ctx.fill()
        ctx.strokeStyle = "rgba(255,247,237,0.55)"; ctx.lineWidth = 1.4
        rr(ctx, -90.5, fy + 1.5, 181, 53, 18.5); ctx.stroke()
        const gl = ctx.createLinearGradient(0, fy + 3, 0, fy + 26)
        gl.addColorStop(0, "rgba(255,255,255,0.4)"); gl.addColorStop(1, "rgba(255,255,255,0)")
        ctx.fillStyle = gl
        rr(ctx, -86, fy + 4, 172, 22, 15); ctx.fill()
        ctx.fillStyle = "#fff7ed"
        ctx.beginPath(); ctx.moveTo(-46, fy + 17); ctx.lineTo(-27, fy + 28); ctx.lineTo(-46, fy + 39); ctx.closePath(); ctx.fill()
        punchText(ctx, "PLAY", 14, fy + 29, 23, "#fff7ed", "#9a3412")
        ctx.restore()
        // ripple
        if (mode === "tactile" && c > 0.75 && c < 1.2) {
          ring(ctx, bx, by, 30 + (c - 0.75) * 260, alpha(C.cream, 0.5 - (c - 0.75)), 2)
          for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU + 0.3, r = 70 + (c - 0.75) * 190; star(ctx, bx + Math.cos(a) * r, by + Math.sin(a) * r * 0.5, 5 * (1.2 - c), alpha(C.gold, 1.2 - c), a) }
        }
        // locked button
        const lockedPress = c > 2.0 && c < 2.25
        const shakeX = lockedPress && mode === "tactile" ? Math.sin((c - 2) * 70) * 5 * (1 - (c - 2) / 0.25) : 0
        ctx.save()
        ctx.translate(340 + shakeX, by)
        ctx.fillStyle = "#1a1f2e"
        rr(ctx, -70, -22, 140, 56, 20); ctx.fill()
        const lg = ctx.createLinearGradient(0, -28, 0, 26)
        lg.addColorStop(0, "#475069"); lg.addColorStop(1, "#2f364b")
        ctx.fillStyle = lg
        rr(ctx, -70, -28, 140, 54, 20); ctx.fill()
        ctx.strokeStyle = lockedPress && mode !== "laggy" ? alpha(C.gold, 0.8) : "rgba(248,250,252,0.16)"; ctx.lineWidth = 1.4
        rr(ctx, -68.5, -26.5, 137, 51, 18.5); ctx.stroke()
        // padlock
        ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2.6; ctx.lineCap = "round"
        ctx.beginPath(); ctx.arc(-42, -5, 5.5, Math.PI, 0); ctx.stroke()
        ctx.fillStyle = "#cbd5e1"
        rr(ctx, -50, -5, 16, 13, 3); ctx.fill()
        disc(ctx, -42, 1, 1.8, "#2f364b")
        font(ctx, 15, 800)
        ctx.fillStyle = "#aab4c8"
        ctx.textAlign = "left"; ctx.textBaseline = "middle"
        ctx.fillText("LOCKED", -26, 0)
        ctx.restore()
        if (lockedPress && mode !== "laggy") pill(ctx, "Reach level 5", 340, 170, "warm", "center", 10)
        // cursor
        ctx.fillStyle = "#ffffff"
        ctx.strokeStyle = C.ink
        ctx.lineWidth = 1.5; ctx.lineJoin = "round"
        ctx.beginPath()
        ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 20); ctx.lineTo(cx + 5, cy + 15); ctx.lineTo(cx + 13, cy + 15); ctx.closePath()
        ctx.fill(); ctx.stroke()
        if (down) ring(ctx, cx, cy, 8, alpha(C.cream, 0.8), 2)
        // latency bar
        graphFrame(ctx, 40, 222, 400, 62, "press → visible response")
        const resp = mode === "laggy" ? 320 : 16
        rr(ctx, 54, 252, 372, 10, 5); ctx.fillStyle = alpha(C.cream, 0.08); ctx.fill()
        rr(ctx, 54, 252, (resp / 400) * 372, 10, 5); ctx.fillStyle = resp < 100 ? C.good : C.bad; ctx.fill()
        line(ctx, 54 + (100 / 400) * 372, 246, 54 + (100 / 400) * 372, 268, C.cream, 1.5)
        caption(ctx, "100 ms", 54 + (100 / 400) * 372 + 4, 274, C.dim, 9)
        mono(ctx, `${resp} ms`, 426, 238, resp < 100 ? C.good : C.bad, 11, "right")
        state(ctx, mode === "laggy" ? "Laggy: did my tap count?" : mode === "tactile" ? "Tactile: hover, press, settle" : "Reduced: same beats, half distance", mode !== "laggy")
      },
    }
  },
}

export const feelDemos = [hitstop, coyote, telegraph, trauma, stagger, loot, assist, hitbox, tactile]
